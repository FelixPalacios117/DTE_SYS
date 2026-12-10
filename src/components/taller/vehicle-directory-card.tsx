"use client";

import { Link } from "react-router-dom";
import {
  CarFront,
  Eye,
  Fuel,
  Gauge,
  History,
  Phone,
  Plus,
  User,
} from "lucide-react";
import { StatusChip } from "@/components/ui/status-chip";
import {
  COMBUSTIBLE_LABELS,
  ESTADO_ORDEN_META,
} from "@/components/taller/taller-constants";
import type { VehiculoTaller } from "@/lib/api/taller";
import { ordenVisitaEtiqueta } from "@/lib/taller/orden-visita-date";
import { cn } from "@/lib/utils";

function formatShortDate(iso?: string | null) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleString("es-SV", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function LicensePlate({ placa }: { placa: string }) {
  return (
    <span className="inline-flex flex-col overflow-hidden rounded-md border border-border bg-card shadow-2xs">
      <span className="bg-blue-700 px-1.5 py-[1px] text-[7px] font-black uppercase tracking-widest text-white text-center leading-none">
        EL SALVADOR
      </span>
      <span className="px-2.5 py-1 font-mono text-xs font-black tracking-wider text-foreground leading-tight">
        {placa}
      </span>
    </span>
  );
}

export function VehicleDirectoryCard({ vehiculo }: { vehiculo: VehiculoTaller }) {
  const visitas = vehiculo._count?.ordenes ?? 0;
  const ultima = vehiculo.ordenes?.[0];
  const ultimaMeta = ultima
    ? (ESTADO_ORDEN_META[ultima.estado] ?? ESTADO_ORDEN_META.EN_TALLER)
    : null;
  const combustibleLabel =
    COMBUSTIBLE_LABELS[vehiculo.tipoCombustible] ?? vehiculo.tipoCombustible;
  const fuel = ultima?.nivelCombustible ?? null;
  const activo =
    ultima &&
    ultima.estado !== "DESPACHADO" &&
    ultima.estado !== "CANCELADO";

  return (
    <article
      className={cn(
        "taller-order-card flex-col",
        activo && ultimaMeta && "border-l-[3px] border-l-primary/60",
      )}
    >
      <div className="space-y-2.5 flex-1">
        <div className="flex items-start justify-between gap-3 pt-0.5">
          <div className="space-y-2 min-w-0">
            <LicensePlate placa={vehiculo.placa} />
            <h3 className="text-sm font-semibold text-foreground leading-tight">
              {vehiculo.marca} {vehiculo.modelo}
              {vehiculo.anio ? (
                <span className="text-muted-foreground font-bold">
                  {" "}
                  · {vehiculo.anio}
                </span>
              ) : null}
            </h3>
          </div>
          <VisitBadges visitas={visitas} combustible={combustibleLabel} />
        </div>

        <div className="space-y-1.5 text-xs text-muted-foreground">
          <div className="flex items-start gap-2">
            <User className="size-3.5 text-muted-foreground shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="font-bold text-foreground truncate">
                {vehiculo.cliente?.nombre || "Sin cliente vinculado"}
              </p>
              {vehiculo.cliente?.telefono && (
                <p className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                  <Phone className="size-3" />
                  {vehiculo.cliente.telefono}
                </p>
              )}
            </div>
          </div>
          {vehiculo.color && (
            <p className="text-[11px] text-muted-foreground pl-5">
              Color:{" "}
              <span className="text-foreground font-medium">{vehiculo.color}</span>
            </p>
          )}
        </div>

        {ultima ? (
          <div className="rounded-xl border border-border/60 bg-card/80 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                <History className="size-3" />
                Última visita
              </span>
              {ultimaMeta && (
                <StatusChip label={ultimaMeta.label} tone={ultimaMeta.tone} />
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span className="font-mono font-bold text-primary">
                {ultima.numeroOrden}
              </span>
              <span className="text-muted-foreground">
                {(() => {
                  const v = ordenVisitaEtiqueta(ultima);
                  return v.iso
                    ? `${v.etiqueta} ${formatShortDate(v.iso)}`
                    : v.etiqueta;
                })()}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {ultima.kilometraje != null && (
                <span className="inline-flex items-center gap-1 rounded-md bg-muted/60 px-2 py-0.5 text-muted-foreground font-mono">
                  <Gauge className="size-3" />
                  {Number(ultima.kilometraje).toLocaleString("es-SV")} km
                </span>
              )}
              {fuel !== null && (
                <span className="inline-flex items-center gap-1 rounded-md bg-muted/60 px-2 py-0.5 text-muted-foreground">
                  <Fuel className="size-3" />
                  {fuel}%
                </span>
              )}
            </div>
            {fuel !== null && (
              <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                <div
                  className={cn(
                    "h-full rounded-full transition-all",
                    fuel <= 20
                      ? "bg-rose-500"
                      : fuel <= 50
                        ? "bg-amber-500"
                        : "bg-emerald-500",
                  )}
                  style={{ width: `${Math.min(100, Math.max(0, fuel))}%` }}
                />
              </div>
            )}
          </div>
        ) : (
          <EmptyVisitState />
        )}
      </div>

      <footer className="pt-2 flex flex-wrap items-center justify-end gap-1.5">
        <Link
          to={`/taller/vehiculo/${vehiculo.id}`}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-[11px] font-semibold text-foreground hover:bg-muted"
        >
          <History className="size-3.5" />
          Ver historial
        </Link>
        {ultima && (
          <Link
            to={`/taller/${ultima.id}`}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-[11px] font-semibold text-foreground hover:bg-muted"
          >
            <Eye className="size-3.5" />
            Ver ficha
          </Link>
        )}
        <Link
          to={`/taller/nueva?placa=${encodeURIComponent(vehiculo.placa)}`}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-[11px] font-semibold text-primary-foreground hover:bg-primary/90"
        >
          <Plus className="size-3.5" />
          Nueva ficha
        </Link>
      </footer>
    </article>
  );
}

function VisitBadges({
  visitas,
  combustible,
}: {
  visitas: number;
  combustible: string;
}) {
  return (
    <div className="flex flex-col items-end gap-1.5 shrink-0">
      <span className="inline-flex items-center gap-1 rounded-lg bg-primary/10 px-2 py-1 text-[10px] font-bold text-primary">
        <CarFront className="size-3" />
        {visitas} visita{visitas === 1 ? "" : "s"}
      </span>
      <span className="rounded-md border border-border bg-muted/40 px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
        {combustible}
      </span>
    </div>
  );
}

function EmptyVisitState() {
  return (
    <div className="rounded-xl border border-dashed border-border p-4 text-center space-y-1">
      <p className="text-xs font-semibold text-muted-foreground">
        Sin fichas registradas
      </p>
      <p className="text-[10.5px] text-muted-foreground/80">
        Crea la primera ficha para historial de ingresos.
      </p>
    </div>
  );
}