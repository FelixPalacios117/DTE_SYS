import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  fetchOrdenesTaller,
  fetchVehiculosTaller,
  cambiarEstadoOrdenTaller,
  deleteOrdenTaller,
  type EstadoOrdenTaller,
  type OrdenIngresoTaller,
} from "@/lib/api/taller";
import { formatDteApiError } from "@/lib/api/dte";
import { StatusChip } from "@/components/ui/status-chip";
import { Input } from "@/components/ui/input";
import { LoginBrandSpinner } from "@/components/login/login-brand-spinner";
import {
  ESTADO_ORDEN_META,
  INSPECCION_ITEMS,
} from "@/components/taller/taller-constants";
import { VehicleDirectoryCard } from "@/components/taller/vehicle-directory-card";
import { AgendaDiaPanel } from "@/components/taller/agenda-dia-panel";
import {
  addAgendaDays,
  todayAgendaYmd,
} from "@/components/taller/taller-agenda-date-picker";
import {
  TallerViewTabs,
  type TallerVista,
} from "@/components/taller/taller-view-tabs";
import { cn } from "@/lib/utils";
import { ordenVisitaEtiqueta } from "@/lib/taller/orden-visita-date";
import { toast } from "sonner";
import {
  CarFront,
  Plus,
  Search,
  CalendarClock,
  Eye,
  Trash2,
  Fuel,
  Gauge,
  RefreshCw,
  Receipt,
  AlertTriangle,
  Columns3,
  LayoutGrid,
} from "lucide-react";

function formatShortDate(iso?: string | null) {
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

const FALLBACK_ORDEN_META = ESTADO_ORDEN_META.EN_TALLER;

const ESTADO_LEFT_BORDER: Record<EstadoOrdenTaller, string> = {
  CITA: "border-l-sky-500",
  EN_TALLER: "border-l-amber-500",
  LISTO: "border-l-primary",
  DESPACHADO: "border-l-emerald-500",
  CANCELADO: "border-l-rose-500",
};

function inspeccionMap(orden: OrdenIngresoTaller): Record<string, string> {
  const raw = orden.inspeccion;
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    return raw as Record<string, string>;
  }
  return {};
}

export default function TallerPage() {
  const queryClient = useQueryClient();
  const [vista, setVista] = useState<TallerVista>("AGENDA");
  const [search, setSearch] = useState("");
  const [filtroEstado, setFiltroEstado] = useState<string>("TODOS");
  const [fechaDesde, setFechaDesde] = useState("");
  const [fechaHasta, setFechaHasta] = useState("");

  const {
    data: ordenes = [],
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ["taller-ordenes", search, fechaDesde, fechaHasta],
    queryFn: () =>
      fetchOrdenesTaller({
        search,
        fechaDesde: fechaDesde || undefined,
        fechaHasta: fechaHasta || undefined,
      }),
    retry: 1,
  });

  const {
    data: vehiculos = [],
    isLoading: loadingVehiculos,
    isError: vehiculosError,
    error: vehiculosErrorDetail,
    refetch: refetchVehiculos,
  } = useQuery({
    queryKey: ["taller-vehiculos", search],
    queryFn: () => fetchVehiculosTaller(search),
    retry: 1,
  });

  const estadoMutation = useMutation({
    mutationFn: ({ id, estado }: { id: string; estado: EstadoOrdenTaller }) =>
      cambiarEstadoOrdenTaller(id, { estado }),
    onSuccess: (updated) => {
      toast.success(
        `Ficha ${updated.numeroOrden} actualizada a ${ESTADO_ORDEN_META[updated.estado].label}`,
      );
      updated.avisos?.forEach((msg) => toast.warning(msg));
      queryClient.invalidateQueries({ queryKey: ["taller-ordenes"] });
      queryClient.invalidateQueries({ queryKey: ["taller-vehiculos"] });
    },
    onError: (err: unknown) => toast.error(formatDteApiError(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteOrdenTaller,
    onSuccess: () => {
      toast.success("Ficha de ingreso eliminada");
      queryClient.invalidateQueries({ queryKey: ["taller-ordenes"] });
      queryClient.invalidateQueries({ queryKey: ["taller-vehiculos"] });
    },
    onError: (err: unknown) => toast.error(formatDteApiError(err)),
  });

  const countCitas = useMemo(
    () => ordenes.filter((o) => o.estado === "CITA").length,
    [ordenes],
  );
  const countEnTaller = useMemo(
    () => ordenes.filter((o) => o.estado === "EN_TALLER").length,
    [ordenes],
  );

  const [nowMs] = useState(() => Date.now());
  const ordenesConRetraso = useMemo(() => {
    return ordenes
      .filter((o) => {
        if (o.estado === "DESPACHADO" || o.estado === "CANCELADO") return false;
        const promesa = o.fechaPromesa || o.fechaTermino;
        if (!promesa) return false;
        const t = new Date(promesa).getTime();
        return !isNaN(t) && t < nowMs;
      })
      .sort(
        (a, b) =>
          new Date(a.fechaPromesa || a.fechaTermino || 0).getTime() -
          new Date(b.fechaPromesa || b.fechaTermino || 0).getTime(),
      );
  }, [ordenes, nowMs]);
  const countListos = useMemo(
    () => ordenes.filter((o) => o.estado === "LISTO").length,
    [ordenes],
  );
  const countDespachados = useMemo(
    () => ordenes.filter((o) => o.estado === "DESPACHADO").length,
    [ordenes],
  );

  const filtradas = useMemo(() => {
    if (filtroEstado === "TODOS") return ordenes;
    return ordenes.filter((o) => o.estado === filtroEstado);
  }, [ordenes, filtroEstado]);

  const tabs = [
    { id: "TODOS", label: "Todas", count: ordenes.length },
    { id: "CITA", label: "Citas", count: countCitas },
    { id: "EN_TALLER", label: "En Taller", count: countEnTaller },
    { id: "LISTO", label: "Listos", count: countListos },
    { id: "DESPACHADO", label: "Despachados", count: countDespachados },
  ];

  const renderOrderCard = (orden: OrdenIngresoTaller, compact = false) => {
    const meta = ESTADO_ORDEN_META[orden.estado] ?? FALLBACK_ORDEN_META;
    const inspeccion = inspeccionMap(orden);
    const noOkCount = INSPECCION_ITEMS.filter(
      (item) => inspeccion[item.key] === "NO_OK",
    ).length;
    const danosCount = Array.isArray(orden.danos) ? orden.danos.length : 0;

    return (
      <div
        key={orden.id}
        className={cn(
          "taller-order-card justify-between",
          !compact && "border-l-[3px]",
          !compact && ESTADO_LEFT_BORDER[orden.estado],
        )}
      >
        <div className="space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] text-muted-foreground font-mono">
                {orden.numeroOrden}
              </p>
              <h3 className="text-sm font-semibold text-foreground leading-snug truncate">
                {orden.marca} {orden.modelo}
                {orden.anio ? ` · ${orden.anio}` : ""}
              </h3>
              <p className="text-xs text-muted-foreground truncate mt-0.5">
                {orden.clienteNombre}
              </p>
            </div>
            {!compact && (
              <StatusChip label={meta.label} tone={meta.tone} />
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
            <span className="font-mono font-semibold text-foreground">
              {orden.placa}
            </span>
            {orden.kilometraje != null && (
              <span className="inline-flex items-center gap-1">
                <Gauge className="size-3 opacity-60" />
                {Number(orden.kilometraje).toLocaleString("es-SV")} km
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <Fuel className="size-3 opacity-60" />
              {orden.nivelCombustible ?? 0}%
            </span>
            {noOkCount > 0 ? (
              <span className="text-rose-600/90 dark:text-rose-400">
                {noOkCount} obs. inspección
              </span>
            ) : null}
            {danosCount > 0 ? (
              <span>{danosCount} daño(s)</span>
            ) : null}
          </div>

          {orden.motivoIngreso && (
            <p className="text-[11px] text-muted-foreground line-clamp-2 leading-relaxed">
              {orden.motivoIngreso}
            </p>
          )}

          <p className="text-[10.5px] text-muted-foreground/90">
            {(() => {
              const v = ordenVisitaEtiqueta(orden);
              return v.iso ? `${v.etiqueta} ${formatShortDate(v.iso)}` : v.etiqueta;
            })()}
            {orden.fechaDespacho
              ? ` · Despacho ${formatShortDate(orden.fechaDespacho)}`
              : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-1.5">
            {orden.estado === "CITA" && (
              <button
                type="button"
                disabled={estadoMutation.isPending}
                onClick={() =>
                  estadoMutation.mutate({ id: orden.id, estado: "EN_TALLER" })
                }
                className="h-7.5 px-2.5 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[11px] font-bold hover:bg-amber-500/25 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Recibir
              </button>
            )}
            {orden.estado === "EN_TALLER" && (
              <Link
                to={`/taller/${orden.id}`}
                className="h-7.5 px-2.5 rounded-lg bg-primary/15 text-primary text-[11px] font-bold hover:bg-primary/25 inline-flex items-center"
                title="Cierra el trabajo en la ficha (trabajo realizado y fecha)"
              >
                Cerrar en ficha
              </Link>
            )}
            {orden.estado === "LISTO" && (
              <Link
                to={`/taller/${orden.id}`}
                className="h-7.5 px-2.5 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold hover:bg-emerald-500/25 inline-flex items-center"
                title="Confirma despacho en la ficha"
              >
                Despachar en ficha
              </Link>
            )}
            {(orden.estado === "LISTO" || orden.estado === "DESPACHADO") && (
              <Link
                to="/facturas/nueva"
                className="inline-flex h-7.5 items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20"
                title="Emitir factura"
              >
                <Receipt className="size-3" />
                Facturar
              </Link>
            )}
          </div>

          <div className="flex items-center gap-1">
            <Link
              to={`/taller/${orden.id}`}
              className="inline-flex h-7.5 items-center gap-1 rounded-lg border border-border bg-card px-2.5 text-[11px] font-semibold text-foreground hover:bg-muted"
            >
              <Eye className="size-3.5" />
              Ficha
            </Link>
            <button
              type="button"
              disabled={deleteMutation.isPending}
              onClick={() => {
                if (confirm(`¿Eliminar la ficha ${orden.numeroOrden}?`)) {
                  deleteMutation.mutate(orden.id);
                }
              }}
              className="size-7.5 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-destructive/10 hover:text-destructive cursor-pointer disabled:opacity-50"
              title="Eliminar ficha"
            >
              <Trash2 className="size-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="taller-shell pb-6">
      <div className="taller-top-bar flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="size-9 shrink-0 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 border border-primary/20 flex items-center justify-center text-primary shadow-sm">
            <CarFront className="size-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-primary/90">
              Operaciones
            </p>
            <h1 className="text-[15px] font-bold text-foreground leading-tight tracking-tight">
              Taller
            </h1>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          <TallerViewTabs
            compact
            vista={vista}
            onVistaChange={setVista}
            tabs={[
              { id: "AGENDA", label: "Agenda", icon: CalendarClock },
              {
                id: "ORDENES",
                label: "Fichas",
                icon: LayoutGrid,
                badge: ordenes.length,
              },
              { id: "KANBAN", label: "Tablero", icon: Columns3 },
              {
                id: "VEHICULOS",
                label: "Vehículos",
                icon: CarFront,
                badge: vehiculos.length,
              },
            ]}
          />
          <Link
            to="/taller/nueva"
            className="taller-btn-primary inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-[11px] font-semibold text-primary-foreground hover:bg-primary/92 transition-colors shrink-0"
          >
            <Plus className="size-3.5" />
            Nueva ficha
          </Link>
        </div>
      </div>

      {vista !== "AGENDA" && ordenesConRetraso.length > 0 && (
        <div className="taller-alert-strip px-4 py-2.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <AlertTriangle className="size-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
          <span className="text-foreground font-medium">
            {ordenesConRetraso.length} con promesa vencida:
          </span>
          {ordenesConRetraso.slice(0, 4).map((o, i) => (
            <span key={o.id} className="inline-flex items-center gap-1">
              {i > 0 && <span className="text-border">·</span>}
              <Link
                to={`/taller/${o.id}`}
                className="font-mono text-primary hover:underline"
              >
                {o.placa}
              </Link>
            </span>
          ))}
          {ordenesConRetraso.length > 4 && (
            <span>+{ordenesConRetraso.length - 4} más</span>
          )}
        </div>
      )}

      {(vista === "ORDENES" || vista === "KANBAN") && (
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide">
            Rango
          </label>
          <Input
            type="date"
            value={fechaDesde}
            onChange={(e) => setFechaDesde(e.target.value)}
            className="h-8 w-[9.5rem] text-xs"
            aria-label="Desde"
          />
          <span className="text-muted-foreground text-xs">—</span>
          <Input
            type="date"
            value={fechaHasta}
            onChange={(e) => setFechaHasta(e.target.value)}
            className="h-8 w-[9.5rem] text-xs"
            aria-label="Hasta"
          />
          <button
            type="button"
            className="taller-filter-chip rounded-md border border-transparent px-2.5 py-1.5 text-[11px] font-semibold text-muted-foreground hover:text-foreground cursor-pointer"
            onClick={() => {
              const hoy = todayAgendaYmd();
              setFechaDesde(hoy);
              setFechaHasta(hoy);
            }}
          >
            Hoy
          </button>
          <button
            type="button"
            className="taller-filter-chip rounded-md border border-transparent px-2.5 py-1.5 text-[11px] font-semibold text-muted-foreground hover:text-foreground cursor-pointer"
            onClick={() => {
              const hoy = todayAgendaYmd();
              setFechaDesde(addAgendaDays(hoy, -6));
              setFechaHasta(hoy);
            }}
          >
            7 días
          </button>
          <button
            type="button"
            className="taller-filter-chip rounded-md border border-transparent px-2.5 py-1.5 text-[11px] font-semibold text-muted-foreground hover:text-foreground cursor-pointer"
            onClick={() => {
              setFechaDesde("");
              setFechaHasta("");
            }}
          >
            Limpiar
          </button>
        </div>
      )}

      {vista === "ORDENES" && (
        <div className="taller-seg-control inline-flex flex-wrap">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              data-active={filtroEstado === t.id}
              onClick={() => setFiltroEstado(t.id)}
              className={cn(
                "taller-filter-chip rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer border border-transparent",
                filtroEstado !== t.id &&
                  "text-muted-foreground hover:text-foreground",
              )}
            >
              {t.label}
              <span className="ml-1 tabular-nums opacity-70">{t.count}</span>
            </button>
          ))}
        </div>
      )}

      {vista !== "AGENDA" && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {vista === "KANBAN" && (
            <p className="text-xs text-muted-foreground">
              Flujo: Cita → En taller → Listo → Despachado
            </p>
          )}
          {vista === "VEHICULOS" && (
            <p className="text-xs text-muted-foreground">
              {vehiculos.length} vehículo{vehiculos.length === 1 ? "" : "s"} por placa
            </p>
          )}
          {vista === "ORDENES" && <div className="hidden sm:block flex-1" />}
          <div className="taller-search-bar flex items-center w-full sm:w-80 lg:w-96">
            <div className="taller-search-input-wrap relative flex-1 min-w-0">
              <Search className="size-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                placeholder="Buscar por placa, marca o cliente"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 pr-2.5 h-7 sm:h-7 py-0 text-xs border-0 bg-transparent dark:bg-transparent shadow-none focus-visible:ring-0"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                void refetch();
                void refetchVehiculos();
              }}
              disabled={isFetching}
              className="taller-refresh-btn size-7 shrink-0 flex items-center justify-center cursor-pointer disabled:opacity-50"
              title="Actualizar lista"
            >
              <RefreshCw
                className={cn("size-3.5", isFetching && "animate-spin")}
              />
            </button>
          </div>
        </div>
      )}

      {/* Contenido */}
      {vista === "AGENDA" ? (
        <AgendaDiaPanel />
      ) : vista === "VEHICULOS" ? (
        loadingVehiculos ? (
          <div className="dte-surface flex min-h-[240px] items-center justify-center">
            <LoginBrandSpinner />
          </div>
        ) : vehiculosError ? (
          <div className="dte-surface p-6 text-center text-xs text-destructive space-y-2">
            <p>
              {vehiculosErrorDetail instanceof Error
                ? vehiculosErrorDetail.message
                : "No se pudo cargar el directorio de vehículos."}
            </p>
            <p className="text-muted-foreground">
              Verifique que el backend esté en ejecución y `VITE_API_URL` sea correcto.
            </p>
          </div>
        ) : vehiculos.length === 0 ? (
          <div className="dte-surface p-10 text-center space-y-3">
            <CarFront className="size-10 mx-auto text-muted-foreground/50" />
            <p className="text-sm font-bold text-foreground">
              Aún no hay vehículos registrados
            </p>
            <p className="text-xs text-muted-foreground max-w-md mx-auto">
              Cada vehículo ingresado en una ficha o cita se guarda automáticamente aquí por su número de placa.
            </p>
            <Link
              to="/taller/nueva"
              className="inline-flex h-9 items-center gap-2 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground"
            >
              <Plus className="size-4" />
              Registrar primer vehículo
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {vehiculos.map((v) => (
              <VehicleDirectoryCard key={v.id} vehiculo={v} />
            ))}
          </div>
        )
      ) : isLoading ? (
        <div className="dte-surface flex min-h-[240px] items-center justify-center">
          <LoginBrandSpinner />
        </div>
      ) : isError ? (
        <div className="dte-surface p-6 text-center text-xs text-destructive">
          {error instanceof Error ? error.message : "Error al cargar fichas del taller"}
        </div>
      ) : vista === "KANBAN" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
          {(["CITA", "EN_TALLER", "LISTO", "DESPACHADO"] as const).map((col) => {
            const colMeta = ESTADO_ORDEN_META[col];
            const colItems = ordenes.filter((o) => o.estado === col);
            return (
              <div key={col} className="taller-kanban-col space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span className={cn("size-2.5 rounded-full", colMeta.accentBar)} />
                    <span className="text-xs font-extrabold uppercase tracking-wider text-foreground">
                      {colMeta.label}
                    </span>
                  </div>
                  <span className="rounded-md bg-card border border-border px-2 py-0.5 font-mono text-[11px] font-bold text-foreground">
                    {colItems.length}
                  </span>
                </div>
                <div className="space-y-3">
                  {colItems.length === 0 ? (
                    <p className="text-center text-[11px] text-muted-foreground py-8 border border-dashed border-border rounded-xl">
                      Sin vehículos
                    </p>
                  ) : (
                    colItems.map((orden) => renderOrderCard(orden, true))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : filtradas.length === 0 ? (
        <div className="dte-surface p-10 text-center space-y-3">
          <CarFront className="size-10 mx-auto text-muted-foreground/50" />
          <p className="text-sm font-bold text-foreground">
            No hay vehículos o citas en esta vista
          </p>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">
            Crea una ficha de ingreso para registrar cliente, vehículo, combustible, golpes/rayones y firmas.
          </p>
          <Link
            to="/taller/nueva"
            className="inline-flex h-9 items-center gap-2 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground"
          >
            <Plus className="size-4" />
            Crear primera ficha
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtradas.map((orden) => renderOrderCard(orden, false))}
        </div>
      )}
    </div>
  );
}
