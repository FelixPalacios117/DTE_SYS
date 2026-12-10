"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Trash2, Package, Save } from "lucide-react";
import { fetchProductos } from "@/lib/api/productos";
import {
  replaceOrdenTallerLineas,
  type OrdenTallerLinea,
  type OrdenTallerLineaInput,
} from "@/lib/api/taller";
import type { Producto } from "@/lib/api/types";
import { formatDteApiError } from "@/lib/api/dte";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type DraftLinea = OrdenTallerLineaInput & { _key: string };

function nuevaLineaVacia(): DraftLinea {
  return {
    _key: crypto.randomUUID(),
    descripcion: "",
    cantidad: 1,
    precioUni: 0,
    descuento: 0,
  };
}

function lineSubtotal(l: Pick<DraftLinea, "cantidad" | "precioUni" | "descuento">) {
  const sub = (Number(l.cantidad) || 0) * (Number(l.precioUni) || 0);
  const disc = Number(l.descuento ?? 0) || 0;
  return Math.max(0, sub - disc);
}

function fromApi(lineas: OrdenTallerLinea[]): DraftLinea[] {
  if (!lineas.length) return [nuevaLineaVacia()];
  return lineas.map((l) => ({
    _key: l.id,
    productoId: l.productoId ?? undefined,
    descripcion: l.descripcion,
    cantidad: l.cantidad,
    precioUni: l.precioUni,
    descuento: l.descuento ?? 0,
  }));
}

type Props = {
  ordenId: string;
  initialLineas?: OrdenTallerLinea[];
  readOnly?: boolean;
};

export function OrdenLineasSection({
  ordenId,
  initialLineas = [],
  readOnly = false,
}: Props) {
  const queryClient = useQueryClient();
  const [lineas, setLineas] = useState<DraftLinea[]>(() => fromApi(initialLineas));
  const [buscar, setBuscar] = useState("");

  const { data: productos = [] } = useQuery({
    queryKey: ["productos", buscar],
    queryFn: () => fetchProductos(buscar),
    enabled: !readOnly && buscar.trim().length >= 2,
  });

  const total = useMemo(
    () =>
      lineas.reduce(
        (acc, l) => acc + (Number(l.cantidad) || 0) * (Number(l.precioUni) || 0),
        0,
      ),
    [lineas],
  );

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload = lineas
        .filter((l) => l.descripcion.trim())
        .map(({ _key, ...rest }) => ({
          productoId: rest.productoId,
          descripcion: rest.descripcion.trim(),
          cantidad: Number(rest.cantidad) || 1,
          precioUni: Number(rest.precioUni) || 0,
        }));
      return replaceOrdenTallerLineas(ordenId, payload);
    },
    onSuccess: (orden) => {
      setLineas(fromApi(orden.lineas ?? []));
      queryClient.setQueryData(["taller-orden", ordenId], orden);
      toast.success("Líneas guardadas");
    },
    onError: (err) => toast.error(formatDteApiError(err)),
  });

  const addFromProducto = (p: Producto) => {
    const nombre = p.nombre || p.descripcion;
    setLineas((prev) => [
      ...prev.filter((l) => l.descripcion.trim()),
      {
        _key: crypto.randomUUID(),
        productoId: p.id,
        descripcion: nombre,
        cantidad: 1,
        precioUni: Number(p.precioUni) || 0,
      },
      nuevaLineaVacia(),
    ]);
    setBuscar("");
    toast.message(`Agregado: ${nombre}`);
  };

  const updateLinea = (key: string, patch: Partial<DraftLinea>) => {
    setLineas((prev) =>
      prev.map((l) => (l._key === key ? { ...l, ...patch } : l)),
    );
  };

  const removeLinea = (key: string) => {
    setLineas((prev) => {
      const next = prev.filter((l) => l._key !== key);
      return next.length ? next : [nuevaLineaVacia()];
    });
  };

  return (
    <Card className="taller-soft-panel border-0 shadow-none">
      <CardHeader className="px-5 py-3 border-b border-border/40 flex flex-row items-center justify-between gap-2">
        <CardTitle className="text-sm font-semibold flex items-center gap-2">
          <Package className="size-4 text-primary/80" />
          Repuestos y servicios
        </CardTitle>
        {!readOnly && (
          <Button
            type="button"
            size="sm"
            variant="secondary"
            className="h-8 text-xs gap-1.5"
            disabled={saveMutation.isPending}
            onClick={() => saveMutation.mutate()}
          >
            <Save className="size-3.5" />
            Guardar líneas
          </Button>
        )}
      </CardHeader>
      <CardContent className="p-5 space-y-3">
        {!readOnly && (
          <div className="space-y-2">
            <Input
              placeholder="Buscar en catálogo (mín. 2 letras)…"
              value={buscar}
              onChange={(e) => setBuscar(e.target.value)}
              className="h-9 text-sm"
            />
            {productos.length > 0 && buscar.trim().length >= 2 && (
              <ul className="max-h-36 overflow-y-auto rounded-lg border border-border/60 divide-y text-xs">
                {productos.slice(0, 8).map((p) => {
                  const stock =
                    p.tipoItem === "1" && p.existencia != null
                      ? ` · stock ${p.existencia}`
                      : "";
                  return (
                    <li key={p.id}>
                      <button
                        type="button"
                        className="w-full px-3 py-2 text-left hover:bg-muted/60 cursor-pointer"
                        onClick={() => addFromProducto(p)}
                      >
                        <span className="font-medium">
                          {p.nombre || p.descripcion}
                        </span>
                        <span className="text-muted-foreground">
                          {" "}
                          — ${Number(p.precioUni).toFixed(2)}
                          {stock}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}

        <div className="space-y-2">
          {lineas.map((linea) => (
            <div
              key={linea._key}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end"
            >
              <div className="sm:col-span-6">
                <label className="text-[10px] text-muted-foreground uppercase font-semibold">
                  Descripción
                </label>
                <Input
                  value={linea.descripcion}
                  readOnly={readOnly}
                  onChange={(e) =>
                    updateLinea(linea._key, { descripcion: e.target.value })
                  }
                  className="h-9 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[10px] text-muted-foreground uppercase font-semibold">
                  Cant.
                </label>
                <Input
                  type="number"
                  min={0.01}
                  step="any"
                  value={linea.cantidad}
                  readOnly={readOnly}
                  onChange={(e) =>
                    updateLinea(linea._key, {
                      cantidad: parseFloat(e.target.value) || 0,
                    })
                  }
                  className="h-9 text-sm"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="text-[10px] text-muted-foreground uppercase font-semibold">
                  P. unit.
                </label>
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  value={linea.precioUni}
                  readOnly={readOnly}
                  onChange={(e) =>
                    updateLinea(linea._key, {
                      precioUni: parseFloat(e.target.value) || 0,
                    })
                  }
                  className="h-9 text-sm"
                />
              </div>
              {!readOnly && (
                <div className="sm:col-span-1 flex justify-end">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-9 text-muted-foreground hover:text-destructive"
                    onClick={() => removeLinea(linea._key)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>

        {!readOnly && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 text-xs gap-1"
            onClick={() =>
              setLineas((prev) => [...prev, nuevaLineaVacia()])
            }
          >
            <Plus className="size-3.5" />
            Línea manual
          </Button>
        )}

        <div className="flex justify-end pt-1 text-sm font-semibold tabular-nums">
          Total estimado: ${total.toFixed(2)}
        </div>
      </CardContent>
    </Card>
  );
}