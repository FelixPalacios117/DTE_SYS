"use client";

import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  fetchOrdenesTaller,
  updateOrdenTaller,
  type OrdenIngresoTaller,
} from "@/lib/api/taller";
import { formatDteApiError } from "@/lib/api/dte";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LoginBrandSpinner } from "@/components/login/login-brand-spinner";
import { ESTADO_ORDEN_META } from "@/components/taller/taller-constants";
import { StatusChip } from "@/components/ui/status-chip";
import { toast } from "sonner";
import {
  ordenVisitaEtiqueta,
  ordenVisitaTimestamp,
} from "@/lib/taller/orden-visita-date";
import { CarFront, Link2, Unlink } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  facturaDteId: string;
  numeroControl?: string;
  receptorNombre?: string;
};

function formatShort(iso?: string | null) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleString("es-SV", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function AsociarFichaTallerDialog({
  open,
  onOpenChange,
  facturaDteId,
  numeroControl,
  receptorNombre,
}: Props) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");

  const { data: ordenes = [], isLoading } = useQuery({
    queryKey: ["taller-ordenes", "asociar-factura"],
    queryFn: () => fetchOrdenesTaller({}),
    enabled: open,
  });

  const vinculada = useMemo(
    () => ordenes.find((o) => o.facturaDteId === facturaDteId) ?? null,
    [ordenes, facturaDteId],
  );

  const candidatas = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ordenes
      .filter((o) => o.estado !== "CANCELADO")
      .filter((o) => !o.facturaDteId || o.facturaDteId === facturaDteId)
      .filter((o) => {
        if (!q) return true;
        const blob = [
          o.numeroOrden,
          o.placa,
          o.clienteNombre,
          o.marca,
          o.modelo,
        ]
          .join(" ")
          .toLowerCase();
        return blob.includes(q);
      })
      .sort((a, b) => ordenVisitaTimestamp(b) - ordenVisitaTimestamp(a))
      .slice(0, 40);
  }, [ordenes, search, facturaDteId]);

  const linkMutation = useMutation({
    mutationFn: (ordenId: string) =>
      updateOrdenTaller(ordenId, { facturaDteId }),
    onSuccess: (orden) => {
      toast.success(`Ficha ${orden.numeroOrden} vinculada a la factura.`);
      queryClient.invalidateQueries({ queryKey: ["taller-ordenes"] });
      queryClient.invalidateQueries({ queryKey: ["taller-orden", orden.id] });
      queryClient.invalidateQueries({ queryKey: ["factura", facturaDteId] });
      onOpenChange(false);
    },
    onError: (err: unknown) => toast.error(formatDteApiError(err)),
  });

  const unlinkMutation = useMutation({
    mutationFn: (ordenId: string) =>
      updateOrdenTaller(ordenId, { facturaDteId: "" }),
    onSuccess: (orden) => {
      toast.success(`Se quitó el vínculo con ${orden.numeroOrden}.`);
      queryClient.invalidateQueries({ queryKey: ["taller-ordenes"] });
      queryClient.invalidateQueries({ queryKey: ["taller-orden", orden.id] });
    },
    onError: (err: unknown) => toast.error(formatDteApiError(err)),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Link2 className="size-4 text-primary" />
            Asociar a ficha de taller
          </DialogTitle>
          <DialogDescription>
            Vincula el DTE {numeroControl ?? ""} con una orden ING-…. El
            receptor de la factura es {receptorNombre ?? "—"}; busca por placa o
            cliente.
          </DialogDescription>
        </DialogHeader>

        {vinculada && (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2">
            <span>
              Vinculada a{" "}
              <strong className="font-mono">{vinculada.numeroOrden}</strong> ·{" "}
              {vinculada.placa}
            </span>
            <div className="flex items-center gap-1.5">
              <Link
                to={`/taller/${vinculada.id}`}
                className="text-primary font-semibold hover:underline"
              >
                Abrir ficha
              </Link>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 text-[11px] gap-1 text-muted-foreground"
                disabled={unlinkMutation.isPending}
                onClick={() => unlinkMutation.mutate(vinculada.id)}
              >
                <Unlink className="size-3" />
                Quitar vínculo
              </Button>
            </div>
          </div>
        )}

        <Input
          placeholder="Buscar ING, placa, cliente…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-9 text-xs"
        />

        <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar border border-border rounded-xl divide-y divide-border">
          {isLoading ? (
            <div className="flex justify-center py-10">
              <LoginBrandSpinner />
            </div>
          ) : candidatas.length === 0 ? (
            <p className="text-center text-xs text-muted-foreground py-8 px-4">
              No hay fichas disponibles. Crea una en Taller o ajusta la búsqueda.
            </p>
          ) : (
            candidatas.map((o) => (
              <OrdenRow
                key={o.id}
                orden={o}
                selected={vinculada?.id === o.id}
                busy={linkMutation.isPending}
                onSelect={() => linkMutation.mutate(o.id)}
              />
            ))
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Cerrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function OrdenRow({
  orden,
  selected,
  busy,
  onSelect,
}: {
  orden: OrdenIngresoTaller;
  selected: boolean;
  busy: boolean;
  onSelect: () => void;
}) {
  const meta = ESTADO_ORDEN_META[orden.estado];
  return (
    <button
      type="button"
      disabled={busy || selected}
      onClick={onSelect}
      className={cn(
        "w-full text-left px-3 py-2.5 flex items-start gap-3 hover:bg-muted/50 transition-colors cursor-pointer disabled:opacity-60",
        selected && "bg-emerald-500/10",
      )}
    >
      <span className="size-9 rounded-lg bg-muted border border-border flex items-center justify-center shrink-0">
        <CarFront className="size-4 text-muted-foreground" />
      </span>
      <span className="flex-1 min-w-0 space-y-0.5">
        <span className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs font-bold">{orden.numeroOrden}</span>
          <StatusChip label={meta.label} tone={meta.tone} />
        </span>
        <span className="text-[11px] text-foreground block truncate">
          {orden.placa} · {orden.marca} {orden.modelo} — {orden.clienteNombre}
        </span>
        <span className="text-[10px] text-muted-foreground">
          {(() => {
            const v = ordenVisitaEtiqueta(orden);
            return v.iso ? `${v.etiqueta} ${formatShort(v.iso)}` : v.etiqueta;
          })()}
          {orden.fechaPromesa
            ? ` · Promesa ${formatShort(orden.fechaPromesa)}`
            : ""}
        </span>
      </span>
      {!selected && (
        <span className="text-[10px] font-semibold text-primary shrink-0 self-center">
          Vincular
        </span>
      )}
    </button>
  );
}