"use client";

import { ACCESORIOS_ITEMS, COMBUSTIBLE_LABELS } from "./taller-constants";

type Props = {
  numeroOrden?: string | null;
  clienteNombre: string;
  clienteTelefono?: string;
  asesorServicio?: string;
  placa: string;
  marca: string;
  modelo: string;
  anio?: string;
  kilometraje?: string;
  color?: string;
  tipoCombustible: string;
  nivelCombustible: number;
  motivoIngreso?: string;
  observacionesAsesor?: string;
  accesorios: Record<string, boolean | string>;
  fechaCita?: string;
  fechaIngreso?: string;
  firmaCliente?: string;
  firmaAsesor?: string;
};

function fmtLocal(iso?: string) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleString("es-SV", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function ChecklistPrintSummary({
  numeroOrden,
  clienteNombre,
  clienteTelefono,
  asesorServicio,
  placa,
  marca,
  modelo,
  anio,
  kilometraje,
  color,
  tipoCombustible,
  nivelCombustible,
  motivoIngreso,
  observacionesAsesor,
  accesorios,
  fechaCita,
  fechaIngreso,
  firmaCliente,
  firmaAsesor,
}: Props) {
  const fuelLabel = COMBUSTIBLE_LABELS[tipoCombustible] ?? tipoCombustible;

  return (
    <div className="hidden print:block text-[9pt] text-slate-900 space-y-3 mb-4">
      <table className="print-check-table w-full">
        <thead>
          <tr>
            <th colSpan={4}>Datos del cliente y vehículo</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <strong>Cliente</strong>
              <br />
              {clienteNombre || "—"}
            </td>
            <td>
              <strong>Teléfono</strong>
              <br />
              {clienteTelefono || "—"}
            </td>
            <td>
              <strong>Asesor</strong>
              <br />
              {asesorServicio || "—"}
            </td>
            <td>
              <strong>Placa</strong>
              <br />
              {placa || "—"}
            </td>
          </tr>
          <tr>
            <td>
              <strong>Vehículo</strong>
              <br />
              {marca} {modelo} {anio ? `(${anio})` : ""}
            </td>
            <td>
              <strong>Km</strong>
              <br />
              {kilometraje ? Number(kilometraje).toLocaleString("es-SV") : "—"}
            </td>
            <td>
              <strong>Color</strong>
              <br />
              {color || "—"}
            </td>
            <td>
              <strong>Combustible</strong>
              <br />
              {fuelLabel} · {nivelCombustible}%
            </td>
          </tr>
          <tr>
            <td colSpan={2}>
              <strong>Cita</strong>
              <br />
              {fmtLocal(fechaCita)}
            </td>
            <td colSpan={2}>
              <strong>Ingreso</strong>
              <br />
              {fmtLocal(fechaIngreso)}
            </td>
          </tr>
          {motivoIngreso ? (
            <tr>
              <td colSpan={4}>
                <strong>Servicio solicitado / motivo</strong>
                <br />
                {motivoIngreso}
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>

      <table className="print-check-table w-full">
        <thead>
          <tr>
            <th colSpan={3}>Accesorios y equipamiento</th>
          </tr>
          <tr>
            <th>Ítem</th>
            <th>Sí / No</th>
            <th>Notas</th>
          </tr>
        </thead>
        <tbody>
          {ACCESORIOS_ITEMS.map((item) => (
            <tr key={item.key}>
              <td>{item.label}</td>
              <td className="font-mono font-bold">
                {accesorios[item.key] ? "SÍ" : "NO"}
              </td>
              <td />
            </tr>
          ))}
          {typeof accesorios.otros === "string" && accesorios.otros.trim() ? (
            <tr>
              <td>Otros</td>
              <td colSpan={2}>{accesorios.otros}</td>
            </tr>
          ) : null}
        </tbody>
      </table>

      {observacionesAsesor?.trim() ? (
        <div className="border border-slate-400 rounded p-2">
          <p className="font-bold uppercase text-[8pt] mb-1">Observaciones del asesor</p>
          <p className="whitespace-pre-wrap">{observacionesAsesor}</p>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-4 pt-2 break-inside-avoid">
        <div className="border border-slate-400 rounded p-2 min-h-[5rem]">
          <p className="text-[8pt] font-bold uppercase mb-1">Firma del cliente</p>
          {firmaCliente ? (
            <img
              src={firmaCliente}
              alt="Firma cliente"
              className="max-h-16 object-contain"
            />
          ) : (
            <div className="border-b border-slate-500 mt-8" />
          )}
          <p className="text-[8pt] mt-1">{clienteNombre}</p>
        </div>
        <div className="border border-slate-400 rounded p-2 min-h-[5rem]">
          <p className="text-[8pt] font-bold uppercase mb-1">Firma del asesor</p>
          {firmaAsesor ? (
            <img
              src={firmaAsesor}
              alt="Firma asesor"
              className="max-h-16 object-contain"
            />
          ) : (
            <div className="border-b border-slate-500 mt-8" />
          )}
          <p className="text-[8pt] mt-1">{asesorServicio || "Asesor de servicio"}</p>
        </div>
      </div>

      <p className="text-[7.5pt] text-center text-slate-600 pt-1">
        {numeroOrden ? `Ficha ${numeroOrden}` : "Borrador"} · Check list de ingreso Pro Express
      </p>
    </div>
  );
}
