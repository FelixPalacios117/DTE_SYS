"use client";

import { useState, type MouseEvent, type ReactNode } from "react";
import { Trash2, CarFront, MapPin, PenLine } from "lucide-react";
import type { DanoVehiculo } from "@/lib/api/taller";
import { cn } from "@/lib/utils";

type VistaKey = DanoVehiculo["vista"];
type TipoDano = DanoVehiculo["tipo"];

const VISTAS: Array<{
  key: VistaKey;
  label: string;
  short: string;
  viewBox: string;
  paperClass: string;
}> = [
  {
    key: "superior",
    label: "Vista superior",
    short: "Sup.",
    viewBox: "0 0 280 118",
    paperClass: "sm:col-span-2",
  },
  {
    key: "izquierdo",
    label: "Lateral izquierdo",
    short: "Izq.",
    viewBox: "0 0 280 100",
    paperClass: "",
  },
  {
    key: "derecho",
    label: "Lateral derecho",
    short: "Der.",
    viewBox: "0 0 280 100",
    paperClass: "",
  },
  {
    key: "frente",
    label: "Frente",
    short: "Fte.",
    viewBox: "0 0 160 100",
    paperClass: "",
  },
  {
    key: "posterior",
    label: "Posterior",
    short: "Pos.",
    viewBox: "0 0 160 100",
    paperClass: "",
  },
];

const TIPO_BADGE: Record<
  TipoDano,
  { label: string; dot: string; pill: string; ring: string }
> = {
  GOLPE: {
    label: "Golpe",
    dot: "bg-rose-500 border-white text-white shadow-rose-500/40",
    pill: "bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/35",
    ring: "ring-rose-500/40",
  },
  RAYON: {
    label: "Rayón",
    dot: "bg-amber-500 border-white text-white shadow-amber-500/40",
    pill: "bg-amber-500/12 text-amber-800 dark:text-amber-200 border-amber-500/35",
    ring: "ring-amber-500/40",
  },
  ABOLLADURA: {
    label: "Abolladura",
    dot: "bg-sky-500 border-white text-white shadow-sky-500/40",
    pill: "bg-sky-500/12 text-sky-800 dark:text-sky-200 border-sky-500/35",
    ring: "ring-sky-500/40",
  },
  OTRO: {
    label: "Detalle",
    dot: "bg-violet-500 border-white text-white shadow-violet-500/40",
    pill: "bg-violet-500/12 text-violet-800 dark:text-violet-200 border-violet-500/35",
    ring: "ring-violet-500/40",
  },
};

interface VehicleDamageDiagramProps {
  danos: DanoVehiculo[];
  onChange: (next: DanoVehiculo[]) => void;
  disabled?: boolean;
  className?: string;
}

function renderCarSvg(vista: VistaKey) {
  const body = "stroke-foreground/75";
  const panel = "fill-muted/50 stroke-foreground/60";
  const glass = "fill-background/80";

  switch (vista) {
    case "superior":
      return (
        <g className={body} strokeWidth="1.75" fill="none">
          <rect x="24" y="20" width="232" height="78" rx="28" className={panel} />
          <path d="M 70 26 L 98 36 L 182 36 L 206 26" strokeWidth="2" />
          <path d="M 70 92 L 98 82 L 182 82 L 206 92" strokeWidth="2" />
          <rect x="98" y="38" width="84" height="42" rx="11" className={glass} />
          <line x1="140" y1="38" x2="140" y2="80" strokeDasharray="4 4" />
          <circle cx="52" cy="20" r="4" className="fill-foreground/25" />
          <circle cx="228" cy="20" r="4" className="fill-foreground/25" />
          <circle cx="52" cy="98" r="4" className="fill-foreground/25" />
          <circle cx="228" cy="98" r="4" className="fill-foreground/25" />
        </g>
      );
    case "izquierdo":
      return (
        <g className={body} strokeWidth="1.75" fill="none">
          <path
            d="M 20 68 L 26 48 L 68 40 L 102 18 L 178 18 L 214 40 L 254 48 L 260 68 L 232 72 A 18 18 0 0 1 198 72 L 84 72 A 18 18 0 0 1 50 72 Z"
            className={panel}
          />
          <path d="M 104 24 L 138 24 L 138 42 L 76 42 Z" className={glass} />
          <path d="M 144 24 L 172 24 L 202 42 L 144 42 Z" className={glass} />
          <circle cx="62" cy="72" r="16" className="fill-card stroke-foreground/50" />
          <circle cx="62" cy="72" r="7" />
          <circle cx="212" cy="72" r="16" className="fill-card stroke-foreground/50" />
          <circle cx="212" cy="72" r="7" />
        </g>
      );
    case "derecho":
      return (
        <g className={body} strokeWidth="1.75" fill="none">
          <path
            d="M 260 68 L 254 48 L 212 40 L 178 18 L 102 18 L 66 40 L 26 48 L 20 68 L 48 72 A 18 18 0 0 1 82 72 L 196 72 A 18 18 0 0 1 230 72 Z"
            className={panel}
          />
          <path d="M 176 24 L 142 24 L 142 42 L 204 42 Z" className={glass} />
          <path d="M 136 24 L 108 24 L 78 42 L 136 42 Z" className={glass} />
          <circle cx="218" cy="72" r="16" className="fill-card stroke-foreground/50" />
          <circle cx="218" cy="72" r="7" />
          <circle cx="68" cy="72" r="16" className="fill-card stroke-foreground/50" />
          <circle cx="68" cy="72" r="7" />
        </g>
      );
    case "frente":
      return (
        <g className={body} strokeWidth="1.75" fill="none">
          <path d="M 28 74 L 28 46 L 46 20 L 114 20 L 132 46 L 132 74 Z" className={panel} />
          <path d="M 50 26 L 110 26 L 122 44 L 38 44 Z" className={glass} />
          <rect x="36" y="52" width="24" height="11" rx="3" className="fill-amber-400/35" />
          <rect x="100" y="52" width="24" height="11" rx="3" className="fill-amber-400/35" />
          <rect x="62" y="56" width="36" height="10" rx="2" />
        </g>
      );
    case "posterior":
      return (
        <g className={body} strokeWidth="1.75" fill="none">
          <path d="M 28 74 L 28 46 L 46 20 L 114 20 L 132 46 L 132 74 Z" className={panel} />
          <path d="M 50 26 L 110 26 L 120 44 L 40 44 Z" className={glass} />
          <rect x="34" y="50" width="26" height="12" rx="3" className="fill-rose-500/30" />
          <rect x="100" y="50" width="26" height="12" rx="3" className="fill-rose-500/30" />
          <rect x="64" y="56" width="32" height="9" rx="2" />
        </g>
      );
  }
}

function VistaPanel({
  vista,
  danos,
  allDanos,
  disabled,
  tipoActivo,
  onAdd,
  onRemove,
}: {
  vista: (typeof VISTAS)[number];
  danos: DanoVehiculo[];
  allDanos: DanoVehiculo[];
  disabled?: boolean;
  tipoActivo: TipoDano;
  onAdd: (vista: VistaKey, e: MouseEvent<HTMLDivElement>) => void;
  onRemove: (id: string) => void;
}) {
  const tall = vista.key === "superior";

  return (
    <div
      className={cn(
        "taller-damage-vista group rounded-xl border border-border/70 bg-gradient-to-b from-card to-muted/15 p-2",
        "shadow-sm transition-colors hover:border-primary/25",
        vista.paperClass,
      )}
    >
      <div className="flex items-center justify-between gap-2 px-1 pb-1.5">
        <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
          {vista.label}
        </span>
        {danos.length > 0 && (
          <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[9px] font-bold text-primary tabular-nums">
            {danos.length}
          </span>
        )}
      </div>

      <div
        onClick={(e) => onAdd(vista.key, e)}
        className={cn(
          "relative mx-auto flex items-center justify-center rounded-lg border border-dashed border-border/80 bg-background/90 p-2",
          tall ? "min-h-[7.5rem]" : "min-h-[6.25rem]",
          !disabled && "cursor-crosshair hover:border-primary/45 hover:bg-primary/[0.02]",
        )}
      >
        <svg
          viewBox={vista.viewBox}
          className="h-full w-full max-h-28 text-foreground/85"
          aria-hidden
        >
          {renderCarSvg(vista.key)}
        </svg>

        {danos.map((m) => {
          const globalIdx = allDanos.findIndex((d) => d.id === m.id) + 1;
          return (
            <button
              key={m.id}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (!disabled) onRemove(m.id);
              }}
              title={`${TIPO_BADGE[m.tipo].label}${m.nota ? `: ${m.nota}` : ""} (clic para quitar)`}
              style={{ left: `${m.x}%`, top: `${m.y}%` }}
              className={cn(
                "absolute z-10 flex size-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center",
                "rounded-full border-2 text-[10px] font-bold shadow-md transition-transform",
                "hover:scale-110 cursor-pointer print:pointer-events-none",
                TIPO_BADGE[m.tipo].dot,
              )}
            >
              {globalIdx}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function VehicleDamageDiagram({
  danos,
  onChange,
  disabled,
  className,
}: VehicleDamageDiagramProps) {
  const [tipoActivo, setTipoActivo] = useState<TipoDano>("GOLPE");
  const [vistaMovil, setVistaMovil] = useState<VistaKey>("superior");

  const handleClickVista = (vista: VistaKey, e: MouseEvent<HTMLDivElement>) => {
    if (disabled) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);

    const nuevo: DanoVehiculo = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      vista,
      x: Math.max(4, Math.min(96, x)),
      y: Math.max(6, Math.min(94, y)),
      tipo: tipoActivo,
      nota: "",
    };
    onChange([...danos, nuevo]);
  };

  const handleRemove = (id: string) => {
    onChange(danos.filter((d) => d.id !== id));
  };

  const handleNotaChange = (id: string, nota: string) => {
    onChange(danos.map((d) => (d.id === id ? { ...d, nota } : d)));
  };

  const tipoToolbar = (
    <div className="flex flex-wrap items-center gap-1.5 print:hidden">
      {(Object.keys(TIPO_BADGE) as TipoDano[]).map((t) => (
        <button
          key={t}
          type="button"
          onClick={() => setTipoActivo(t)}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-all cursor-pointer",
            tipoActivo === t
              ? cn(TIPO_BADGE[t].pill, "ring-2 ring-primary/25 shadow-sm")
              : "border-border bg-card text-muted-foreground hover:text-foreground",
          )}
        >
          <span className={cn("size-2 rounded-full", TIPO_BADGE[t].dot.split(" ")[0])} />
          {TIPO_BADGE[t].label}
        </button>
      ))}
    </div>
  );

  const paperGrid = (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {VISTAS.map((v) => (
        <div
          key={v.key}
          className={cn(v.key !== vistaMovil && "hidden sm:block", v.paperClass)}
        >
          <VistaPanel
            vista={v}
            danos={danos.filter((d) => d.vista === v.key)}
            allDanos={danos}
            disabled={disabled}
            tipoActivo={tipoActivo}
            onAdd={handleClickVista}
            onRemove={handleRemove}
          />
        </div>
      ))}
    </div>
  );

  return (
    <div className={cn("taller-damage-sheet space-y-3", className)}>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2 text-xs text-muted-foreground">
          <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
            <PenLine className="size-3.5" />
          </span>
          <p className="leading-relaxed">
            <span className="font-semibold text-foreground">Como en el checklist en papel:</span>{" "}
            elige el tipo de marca, luego toca la vista del vehículo. Cada punto se guarda con vista,
            coordenadas y tipo en la ficha (JSON en base de datos).
          </p>
        </div>
        {!disabled && tipoToolbar}
      </div>

      <div
        className="flex flex-wrap items-center gap-2 text-[10px]"
        aria-label="Leyenda de tipos de daño"
      >
        {(Object.keys(TIPO_BADGE) as TipoDano[]).map((t) => (
          <span
            key={t}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-semibold",
              TIPO_BADGE[t].pill,
            )}
          >
            <span
              className={cn(
                "size-2.5 shrink-0 rounded-full border",
                TIPO_BADGE[t].dot,
              )}
            />
            {TIPO_BADGE[t].label}
          </span>
        ))}
      </div>

      <div className="flex gap-1 overflow-x-auto pb-0.5 sm:hidden print:hidden [scrollbar-width:none]">
        {VISTAS.map((v) => (
          <button
            key={v.key}
            type="button"
            onClick={() => setVistaMovil(v.key)}
            className={cn(
              "shrink-0 rounded-lg border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide cursor-pointer",
              vistaMovil === v.key
                ? "border-primary/40 bg-primary/10 text-primary"
                : "border-border text-muted-foreground",
            )}
          >
            {v.short}
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-dashed border-border/60 bg-muted/10 p-2 sm:p-3">
        {paperGrid}
      </div>

      <DamageList
        danos={danos}
        disabled={disabled}
        onNotaChange={handleNotaChange}
        onRemove={handleRemove}
      />
    </div>
  );
}

const VISTA_PRINT_LABEL: Record<VistaKey, string> = {
  superior: "Vista superior",
  izquierdo: "Lateral izquierdo",
  derecho: "Lateral derecho",
  frente: "Frente",
  posterior: "Posterior",
};

/** Solo impresión: 5 vistas con marcas (checklist en papel). */
export function VehicleDamagePrintSheet({ danos }: { danos: DanoVehiculo[] }) {
  return (
    <div className="hidden print:block print-damage-sheet mt-4 break-inside-avoid">
      <p className="text-[10px] font-black uppercase tracking-wide border-b border-slate-800 pb-1 mb-2">
        Marque golpes, rayones o detalles
      </p>
      <div className="grid grid-cols-2 gap-2">
        {VISTAS.map((v) => {
          const marks = danos.filter((d) => d.vista === v.key);
          const tall = v.key === "superior";
          return (
            <div
              key={v.key}
              className={cn(
                "border border-slate-400 rounded p-1.5",
                tall && "col-span-2",
              )}
            >
              <p className="text-[8px] font-bold uppercase text-slate-700 mb-1">
                {VISTA_PRINT_LABEL[v.key]}
              </p>
              <div className="relative border border-dashed border-slate-400 bg-white min-h-[4.5rem]">
                <svg viewBox={v.viewBox} className="w-full h-16 text-slate-700">
                  {renderCarSvg(v.key)}
                </svg>
                {marks.map((m) => {
                  const idx = danos.findIndex((d) => d.id === m.id) + 1;
                  return (
                    <span
                      key={m.id}
                      style={{ left: `${m.x}%`, top: `${m.y}%` }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 flex size-4 items-center justify-center rounded-full border border-slate-800 bg-white text-[7px] font-bold text-slate-900"
                    >
                      {idx}
                    </span>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      {danos.length > 0 && (
        <table className="print-check-table mt-2 w-full">
          <thead>
            <tr>
              <th>#</th>
              <th>Tipo</th>
              <th>Vista</th>
              <th>Nota</th>
            </tr>
          </thead>
          <tbody>
            {danos.map((d, i) => (
              <tr key={d.id}>
                <td>{i + 1}</td>
                <td>{TIPO_BADGE[d.tipo].label}</td>
                <td>{d.vista}</td>
                <td>{d.nota || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function DamageList({
  danos,
  disabled,
  onNotaChange,
  onRemove,
}: {
  danos: DanoVehiculo[];
  disabled?: boolean;
  onNotaChange: (id: string, nota: string) => void;
  onRemove: (id: string) => void;
}) {
  if (danos.length === 0) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-dashed border-border/60 bg-muted/15 px-4 py-5 text-xs text-muted-foreground">
        <CarFront className="size-8 shrink-0 opacity-35" strokeWidth={1.25} />
        <p>Sin marcas registradas. Si el vehículo llega sin daños, deja las vistas en blanco.</p>
      </div>
    );
  }

  let body: ReactNode;

  body = (
    <div className="space-y-1.5">
      {danos.map((d, idx) => (
        <div
          key={d.id}
          className="flex flex-wrap items-center gap-2 rounded-xl border border-border/60 bg-card/80 px-2.5 py-2 text-xs shadow-sm"
        >
          <span
            className={cn(
              "flex size-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold",
              TIPO_BADGE[d.tipo].dot,
            )}
          >
            {idx + 1}
          </span>
          <span className="font-semibold text-foreground">{TIPO_BADGE[d.tipo].label}</span>
          <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground capitalize">
            <MapPin className="size-3 opacity-60" />
            {d.vista}
          </span>
          <input
            type="text"
            disabled={disabled}
            value={d.nota || ""}
            onChange={(e) => onNotaChange(d.id, e.target.value)}
            placeholder="Nota (ej. puerta trasera)"
            className="min-w-[140px] flex-1 rounded-lg border border-border bg-background px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-primary print:hidden"
          />
          <span className="hidden print:inline text-[10px] font-mono text-foreground">
            {d.nota || "—"}
          </span>
          {!disabled && (
            <button
              type="button"
              onClick={() => onRemove(d.id)}
              className="cursor-pointer p-1 text-muted-foreground hover:text-destructive print:hidden"
              title="Eliminar marca"
            >
              <Trash2 className="size-3.5" />
            </button>
          )}
        </div>
      ))}
    </div>
  );

  return (
    <div className="rounded-xl border border-border bg-gradient-to-br from-card to-muted/20 p-3">
      <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-foreground">
        <span className="rounded-md bg-amber-500/15 px-1.5 py-0.5 text-[10px] text-amber-800 dark:text-amber-200 tabular-nums">
          {danos.length}
        </span>
        Detalle registrado
      </p>
      {body}
    </div>
  );
}