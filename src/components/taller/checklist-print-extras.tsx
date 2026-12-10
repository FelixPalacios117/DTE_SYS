"use client";

import type { OrdenTallerLinea } from "@/lib/api/taller";

type Props = {
  lineas?: OrdenTallerLinea[];
};

function lineTotal(l: OrdenTallerLinea) {
  const sub = l.cantidad * l.precioUni;
  const disc = Number(l.descuento ?? 0);
  return Math.max(0, sub - disc);
}

export function ChecklistPrintExtras({ lineas = [] }: Props) {
  const rows = lineas.filter((l) => l.descripcion?.trim());
  const total = rows.reduce((acc, l) => acc + lineTotal(l), 0);

  if (!rows.length) return null;

  return (
    <div className="hidden print:block text-[9pt] text-slate-900 space-y-3 mb-4">
      {rows.length > 0 && (
        <table className="print-check-table w-full">
          <thead>
            <tr>
              <th colSpan={5}>Repuestos y servicios</th>
            </tr>
            <tr>
              <th>Descripción</th>
              <th>Cant.</th>
              <th>P. unit.</th>
              <th>Desc.</th>
              <th>Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((l) => (
              <tr key={l.id}>
                <td>{l.descripcion}</td>
                <td className="text-right tabular-nums">{l.cantidad}</td>
                <td className="text-right tabular-nums">
                  ${l.precioUni.toFixed(2)}
                </td>
                <td className="text-right tabular-nums">
                  ${Number(l.descuento ?? 0).toFixed(2)}
                </td>
                <td className="text-right tabular-nums font-semibold">
                  ${lineTotal(l).toFixed(2)}
                </td>
              </tr>
            ))}
            <tr>
              <td colSpan={4} className="text-right font-bold">
                Total estimado
              </td>
              <td className="text-right font-bold tabular-nums">
                ${total.toFixed(2)}
              </td>
            </tr>
          </tbody>
        </table>
      )}
    </div>
  );
}