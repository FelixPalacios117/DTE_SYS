"use client";

import { useState } from "react";
import { Link } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  fetchAgendaTaller,
  cambiarEstadoOrdenTaller,
  type OrdenIngresoTaller,
} from "@/lib/api/taller";
import { formatDteApiError } from "@/lib/api/dte";
import { Button } from "@/components/ui/button";
import { LoginBrandSpinner } from "@/components/login/login-brand-spinner";
import { toast } from "sonner";
import { CalendarClock, Wrench, PackageCheck, LogIn } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  TallerAgendaDatePicker,
  todayAgendaYmd,
} from "@/components/taller/taller-agenda-date-picker";

function formatHora(iso?: string | null) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleString("es-SV", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function AgendaColumn({
  title,
  icon: Icon,
  dotClass,
  colClass,
  items,
  onRecibir,
  showRecibir,
  className,
}: {
  title: string;
  icon: LucideIcon;
  dotClass: string;
  colClass: string;
  items: OrdenIngresoTaller[];
  onRecibir?: (id: string) => void;
  showRecibir?: boolean;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "taller-agenda-col min-h-[8rem] flex flex-col",
        colClass,
        className,
      )}
    >
      <header className="flex items-center gap-2 pb-2 mb-2">
        <span
          className={cn("size-2 rounded-full shrink-0 shadow-sm", dotClass)}
        />
        <Icon className="size-3.5 text-muted-foreground" />
        <h3 className="text-xs font-semibold text-foreground tracking-tight">
          {title}
        </h3>
        <span className="ml-auto text-[10px] font-bold tabular-nums text-muted-foreground bg-muted/60 rounded-full px-2 py-0.5">
          {items.length}
        </span>
      </header>
      {items.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-1.5 py-6 text-center">
          <Icon className="size-5 text-muted-foreground/30" strokeWidth={1.5} />
          <p className="text-[11px] text-muted-foreground/75">Sin actividad</p>
        </div>
      ) : (
        <ul className="space-y-1 flex-1">
          {items.map((o) => {
            const hora = o.fechaCita
              ? formatHora(o.fechaCita)
              : formatHora(o.fechaIngreso);
            return (
              <li key={o.id} className="taller-agenda-row px-2 py-2">
                <div className="flex items-start gap-2.5">
                  <span className="text-[11px] font-mono font-semibold text-primary tabular-nums w-11 shrink-0 pt-0.5">
                    {hora}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-foreground truncate flex flex-wrap items-center gap-1.5">
                      <span className="taller-placa-badge">{o.placa}</span>
                      <span className="text-muted-foreground font-normal truncate">
                        {o.marca} {o.modelo}
                      </span>
                    </p>
                    <p className="text-[10px] text-muted-foreground truncate">
                      {o.clienteNombre}
                    </p>
                    <p className="text-[9px] font-mono text-muted-foreground/70 mt-0.5">
                      {o.numeroOrden}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    {showRecibir && o.estado === "CITA" && onRecibir && (
                      <Button
                        type="button"
                        size="sm"
                        className="h-7 text-[10px] gap-1 rounded-lg"
                        onClick={() => onRecibir(o.id)}
                      >
                        <LogIn className="size-3" />
                        Recibir
                      </Button>
                    )}
                    <Link
                      to={`/taller/${o.id}`}
                      className="text-[10px] font-semibold text-primary hover:underline"
                    >
                      Abrir
                    </Link>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export function AgendaDiaPanel() {
  const queryClient = useQueryClient();
  const [fecha, setFecha] = useState(todayAgendaYmd);
  const [incluirDespachados, setIncluirDespachados] = useState(false);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["taller-agenda", fecha, incluirDespachados],
    queryFn: () => fetchAgendaTaller(fecha, incluirDespachados),
  });

  const recibirCita = async (id: string) => {
    try {
      await cambiarEstadoOrdenTaller(id, { estado: "EN_TALLER" });
      toast.success("Vehículo recibido en taller");
      void refetch();
      queryClient.invalidateQueries({ queryKey: ["taller-ordenes"] });
    } catch (e) {
      toast.error(formatDteApiError(e));
    }
  };

  const resumen = data?.resumen;

  return (
    <div className="space-y-2">
      <TallerAgendaDatePicker
        value={fecha}
        onChange={setFecha}
        resumen={resumen}
        onRefresh={() => void refetch()}
      />

      <label className="flex items-center gap-2 px-1 text-[11px] text-muted-foreground cursor-pointer print:hidden w-fit">
        <input
          type="checkbox"
          checked={incluirDespachados}
          onChange={(e) => setIncluirDespachados(e.target.checked)}
          className="rounded border-border accent-primary"
        />
        Incluir entregados / despachados del día
      </label>

      <div className="taller-soft-panel overflow-hidden mt-0.5">

      {isLoading && (
        <div className="flex justify-center py-20">
          <LoginBrandSpinner />
        </div>
      )}
      {isError && (
        <p className="text-sm text-rose-600 px-4 py-8 text-center">
          {error instanceof Error ? error.message : "Error al cargar agenda"}
        </p>
      )}
      {data && !isLoading && (
        <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-border/40 px-2 lg:px-0">
          <AgendaColumn
            className="px-3 py-4 pt-5"
            title="Por llegar"
            icon={CalendarClock}
            dotClass="bg-sky-500"
            colClass="taller-agenda-col--citas"
            items={data.citas}
            showRecibir
            onRecibir={recibirCita}
          />
          <AgendaColumn
            className="px-3 py-4 pt-5"
            title="En taller"
            icon={Wrench}
            dotClass="bg-amber-500"
            colClass="taller-agenda-col--patio"
            items={data.enTaller}
          />
          <AgendaColumn
            className="px-3 py-4 pt-5"
            title="Entregas"
            icon={PackageCheck}
            dotClass="bg-emerald-500"
            colClass="taller-agenda-col--entrega"
            items={data.entregasProgramadas}
          />
        </div>
      )}
      </div>
    </div>
  );
}