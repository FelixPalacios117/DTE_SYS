"use client";

import { useEffect, useMemo, useState } from "react";
import { fetchTallerFotoObjectUrl, type OrdenIngresoFoto } from "@/lib/api/taller";

type Props = {
  ordenId: string;
  fotos: OrdenIngresoFoto[];
};

export function ChecklistPrintFotos({ ordenId, fotos }: Props) {
  const [urls, setUrls] = useState<Record<string, string>>({});
  const fotoIds = useMemo(
    () => fotos.map((f) => f.id).join(","),
    [fotos],
  );

  useEffect(() => {
    if (!fotoIds) return;
    let active = true;
    const objectUrls: string[] = [];

    Promise.all(
      fotos.map(async (f) => {
        try {
          const url = await fetchTallerFotoObjectUrl(ordenId, f.id);
          objectUrls.push(url);
          return [f.id, url] as const;
        } catch {
          return [f.id, ""] as const;
        }
      }),
    ).then((pairs) => {
      if (!active) {
        objectUrls.forEach((u) => URL.revokeObjectURL(u));
        return;
      }
      setUrls(Object.fromEntries(pairs.filter(([, u]) => u)));
    });

    return () => {
      active = false;
      objectUrls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [ordenId, fotoIds, fotos]);

  if (!fotos.length) return null;

  return (
    <div className="hidden print:block text-[9pt] text-slate-900 mb-4">
      <p className="font-bold uppercase text-[8pt] tracking-wide border-b border-slate-400 pb-1 mb-2">
        Fotos de recepción ({fotos.length})
      </p>
      <div className="grid grid-cols-3 gap-2">
        {fotos.map((f) => {
          const src = urls[f.id];
          return (
            <figure
              key={f.id}
              className="break-inside-avoid border border-slate-300 rounded overflow-hidden"
            >
              {src ? (
                <img
                  src={src}
                  alt={f.etiqueta || "Foto vehículo"}
                  className="w-full h-24 object-cover"
                />
              ) : (
                <div className="h-24 flex items-center justify-center text-[8pt] text-slate-500 bg-slate-100">
                  Imagen no disponible
                </div>
              )}
              <figcaption className="text-[7pt] px-1 py-0.5 text-center truncate bg-slate-50">
                {f.etiqueta || "Sin etiqueta"}
              </figcaption>
            </figure>
          );
        })}
      </div>
    </div>
  );
}