"use client";

import { CalendarClock, CarFront } from "lucide-react";
import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";

export type RecepcionTipo = "INGRESO" | "CITA";

type Props = {
  value: RecepcionTipo;
  onChange: (next: RecepcionTipo) => void;
  fechaCita: string;
  onFechaCitaChange: (v: string) => void;
  fechaIngreso: string;
  onFechaIngresoChange: (v: string) => void;
  disabled?: boolean;
};

export function FichaRecepcionTipo({
  value,
  onChange,
  fechaCita,
  onFechaCitaChange,
  fechaIngreso,
  onFechaIngresoChange,
  disabled,
}: Props) {
  return (
    <div className="taller-recepcion-block rounded-2xl border border-dashed border-primary/25 bg-primary/[0.04] p-3.5 sm:p-4 space-y-3 print:hidden">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-primary">
          ¿Cómo llega el vehículo?
        </p>
        <p className="text-[11px] text-muted-foreground mt-0.5">
          Elige <strong className="text-foreground font-semibold">cita</strong> si aún no está en
          patio; <strong className="text-foreground font-semibold">ingreso hoy</strong> si ya lo
          recibes en taller.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <button
          type="button"
          disabled={disabled}
          onClick={() => onChange("INGRESO")}
          className={cn(
            "flex items-start gap-2.5 rounded-xl border p-3 text-left transition-all cursor-pointer",
            value === "INGRESO"
              ? "border-primary/40 bg-card shadow-sm ring-1 ring-primary/20"
              : "border-border/70 bg-card/60 hover:border-primary/25",
          )}
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300">
            <CarFront className="size-4" />
          </span>
          <span>
            <span className="block text-xs font-bold text-foreground">Ingreso hoy</span>
            <span className="block text-[10px] text-muted-foreground mt-0.5">
              Estado En taller · hora de recepción
            </span>
          </span>
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onChange("CITA")}
          className={cn(
            "flex items-start gap-2.5 rounded-xl border p-3 text-left transition-all cursor-pointer",
            value === "CITA"
              ? "border-sky-500/40 bg-card shadow-sm ring-1 ring-sky-500/25"
              : "border-border/70 bg-card/60 hover:border-sky-500/25",
          )}
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-sky-500/15 text-sky-700 dark:text-sky-300">
            <CalendarClock className="size-4" />
          </span>
          <span>
            <span className="block text-xs font-bold text-foreground">Solo cita</span>
            <span className="block text-[10px] text-muted-foreground mt-0.5">
              Agenda del día · sin ingreso hasta Recibir
            </span>
          </span>
        </button>
      </div>

      {value === "CITA" ? (
        <div className="space-y-1">
          <Label htmlFor="fecha-cita-wizard" className="text-xs">
            Fecha y hora de la cita *
          </Label>
          <Input
            id="fecha-cita-wizard"
            type="datetime-local"
            value={fechaCita}
            onChange={(e) => onFechaCitaChange(e.target.value)}
            className="h-9 text-xs"
            disabled={disabled}
          />
        </div>
      ) : (
        <div className="space-y-1">
          <Label htmlFor="fecha-ingreso-wizard" className="text-xs">
            Fecha y hora de ingreso *
          </Label>
          <Input
            id="fecha-ingreso-wizard"
            type="datetime-local"
            value={fechaIngreso}
            onChange={(e) => onFechaIngresoChange(e.target.value)}
            className="h-9 text-xs"
            disabled={disabled}
          />
        </div>
      )}
    </div>
  );
}