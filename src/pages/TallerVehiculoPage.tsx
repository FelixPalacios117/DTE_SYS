import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  fetchHistorialVehiculo,
  fetchVehiculoTaller,
} from "@/lib/api/taller";
import { AppPageHeader } from "@/components/layout/app-page-header";
import { LoginBrandSpinner } from "@/components/login/login-brand-spinner";
import { StatusChip } from "@/components/ui/status-chip";
import { ESTADO_ORDEN_META, COMBUSTIBLE_LABELS } from "@/components/taller/taller-constants";
import { ordenVisitaEtiqueta } from "@/lib/taller/orden-visita-date";
import { CarFront, ArrowLeft, History, Plus, Gauge } from "lucide-react";

function formatWhen(iso?: string | null) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleString("es-SV", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function TallerVehiculoPage() {
  const { vehiculoId = "" } = useParams<{ vehiculoId: string }>();

  const vehiculoQuery = useQuery({
    queryKey: ["taller-vehiculo", vehiculoId],
    queryFn: () => fetchVehiculoTaller(vehiculoId),
    enabled: Boolean(vehiculoId),
  });

  const historialQuery = useQuery({
    queryKey: ["taller-historial", vehiculoId],
    queryFn: () => fetchHistorialVehiculo(vehiculoId),
    enabled: Boolean(vehiculoId),
  });

  const v = vehiculoQuery.data;
  const historial = historialQuery.data?.ordenes ?? [];

  const isLoading = vehiculoQuery.isLoading || historialQuery.isLoading;

  return (
    <div className="taller-shell max-w-3xl pb-12">
      <AppPageHeader
        section="Taller · Historial"
        title={v ? `${v.marca} ${v.modelo} · ${v.placa}` : "Vehículo"}
        subtitle={
          v
            ? `${COMBUSTIBLE_LABELS[v.tipoCombustible] ?? v.tipoCombustible}${
                v.cliente ? ` · ${v.cliente.nombre}` : ""
              }`
            : "Cargando…"
        }
        icon={CarFront}
        extraChip={
          v?._count?.ordenes != null ? (
            <StatusChip
              label={`${v._count.ordenes} visita${v._count.ordenes === 1 ? "" : "s"}`}
              tone="primary"
            />
          ) : undefined
        }
      />

      <div className="flex flex-wrap gap-2">
        <Link
          to="/taller"
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-border px-3 text-xs font-semibold hover:bg-muted"
        >
          <ArrowLeft className="size-3.5" />
          Volver al taller
        </Link>
        {v && (
          <Link
            to={`/taller/nueva?placa=${encodeURIComponent(v.placa)}`}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground"
          >
            <Plus className="size-3.5" />
            Nueva ficha
          </Link>
        )}
      </div>

      {isLoading && (
        <div className="flex justify-center py-20">
          <LoginBrandSpinner />
        </div>
      )}

      {!isLoading && (
        <div className="taller-soft-panel p-5 space-y-4">
          <h2 className="text-sm font-semibold flex items-center gap-2 text-foreground">
            <History className="size-4 text-primary/80" />
            Historial de visitas
          </h2>
          {historial.length === 0 ? (
            <p className="text-sm text-muted-foreground">Sin fichas registradas.</p>
          ) : (
            <ol className="relative border-l border-border ml-2 space-y-6 pl-6">
              {historial.map((orden, idx) => {
                const meta =
                  ESTADO_ORDEN_META[orden.estado] ?? ESTADO_ORDEN_META.EN_TALLER;
                const prev = historial[idx + 1];
                const kmDelta =
                  orden.kilometraje != null &&
                  prev?.kilometraje != null
                    ? orden.kilometraje - prev.kilometraje
                    : null;

                return (
                  <li key={orden.id} className="relative">
                    <span
                      className={`absolute -left-[1.65rem] top-1 size-3 rounded-full ${meta.accentBar}`}
                    />
                    <div className="rounded-xl border border-border bg-muted/15 p-4 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Link
                          to={`/taller/${orden.id}`}
                          className="font-mono text-sm font-bold text-primary hover:underline"
                        >
                          {orden.numeroOrden}
                        </Link>
                        <StatusChip label={meta.label} tone={meta.tone} />
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        {(() => {
                          const v = ordenVisitaEtiqueta(orden);
                          return v.iso
                            ? `${v.etiqueta}: ${formatWhen(v.iso)}`
                            : v.etiqueta;
                        })()}
                        {orden.fechaTermino
                          ? ` · Término: ${formatWhen(orden.fechaTermino)}`
                          : orden.fechaPromesa
                            ? ` · Promesa: ${formatWhen(orden.fechaPromesa)}`
                            : ""}
                      </p>
                      {(orden.trabajoSolicitado || orden.motivoIngreso) && (
                        <p className="text-xs">
                          <span className="font-semibold text-muted-foreground">
                            Solicitado:{" "}
                          </span>
                          {orden.trabajoSolicitado || orden.motivoIngreso}
                        </p>
                      )}
                      {orden.trabajoRealizado && (
                        <p className="text-xs">
                          <span className="font-semibold text-muted-foreground">
                            Realizado:{" "}
                          </span>
                          {orden.trabajoRealizado}
                        </p>
                      )}
                      {orden.kilometraje != null && (
                        <p className="text-[11px] flex items-center gap-1 text-muted-foreground">
                          <Gauge className="size-3" />
                          {orden.kilometraje.toLocaleString("es-SV")} km
                          {kmDelta != null && kmDelta > 0
                            ? ` (+${kmDelta.toLocaleString("es-SV")} km)`
                            : ""}
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      )}
    </div>
  );
}