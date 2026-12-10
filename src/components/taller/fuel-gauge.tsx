"use client";

import {
  useCallback,
  useId,
  useRef,
  type MutableRefObject,
  type PointerEvent,
  type RefObject,
} from "react";
import { Droplets, Fuel, Leaf, PlugZap } from "lucide-react";
import { cn } from "@/lib/utils";
import { COMBUSTIBLE_LABELS, FUEL_PRESETS } from "./taller-constants";
import { Label } from "@/components/ui/label";

interface FuelGaugeProps {
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  fuelType?: string | null;
  className?: string;
}

const FUEL_TYPES = [
  { id: "GASOLINA", label: "Gasolina", icon: Fuel },
  { id: "DIESEL", label: "Diésel", icon: Droplets },
  { id: "HIBRIDO", label: "Híbrido", icon: Leaf },
  { id: "ELECTRICO", label: "Eléctrico", icon: PlugZap },
] as const;

type FuelAccent = {
  shell: string;
  chipActive: string;
  iconWrap: string;
  arcFrom: string;
  arcTo: string;
  arcEmpty: string;
  needle: string;
  hub: string;
  presetActive: string;
  efLabel: { e: string; f: string };
};

function accentForType(type: string | null | undefined): FuelAccent {
  switch (type) {
    case "DIESEL":
      return {
        shell: "taller-fuel-shell taller-fuel-shell--diesel",
        chipActive: "taller-fuel-chip-active taller-fuel-chip-active--diesel",
        iconWrap: "text-stone-700 dark:text-stone-300 border-stone-500/25 bg-stone-500/10",
        arcFrom: "#78716c",
        arcTo: "#a8a29e",
        arcEmpty: "#57534e",
        needle: "#44403c",
        hub: "#78716c",
        presetActive: "taller-fuel-preset-active taller-fuel-preset-active--diesel",
        efLabel: { e: "#78716c", f: "#57534e" },
      };
    case "HIBRIDO":
      return {
        shell: "taller-fuel-shell taller-fuel-shell--hibrido",
        chipActive: "taller-fuel-chip-active taller-fuel-chip-active--hibrido",
        iconWrap: "text-teal-800 dark:text-teal-200 border-teal-500/25 bg-teal-500/10",
        arcFrom: "#0d9488",
        arcTo: "#f59e0b",
        arcEmpty: "#115e59",
        needle: "#0f766e",
        hub: "#14b8a6",
        presetActive: "taller-fuel-preset-active taller-fuel-preset-active--hibrido",
        efLabel: { e: "#0f766e", f: "#d97706" },
      };
    case "ELECTRICO":
      return {
        shell: "taller-fuel-shell taller-fuel-shell--electrico",
        chipActive: "taller-fuel-chip-active taller-fuel-chip-active--electrico",
        iconWrap: "text-sky-800 dark:text-sky-200 border-sky-500/25 bg-sky-500/10",
        arcFrom: "#0284c7",
        arcTo: "#38bdf8",
        arcEmpty: "#0369a1",
        needle: "#0369a1",
        hub: "#0ea5e9",
        presetActive: "taller-fuel-preset-active taller-fuel-preset-active--electrico",
        efLabel: { e: "#0369a1", f: "#0284c7" },
      };
    default:
      return {
        shell: "taller-fuel-shell",
        chipActive: "taller-fuel-chip-active",
        iconWrap: "text-amber-900 dark:text-amber-100 border-amber-500/30 bg-amber-500/12",
        arcFrom: "#ea580c",
        arcTo: "#fbbf24",
        arcEmpty: "#b45309",
        needle: "#c2410c",
        hub: "#f59e0b",
        presetActive: "taller-fuel-preset-active",
        efLabel: { e: "#c2410c", f: "#d97706" },
      };
  }
}

function clampFuel(n: number) {
  return Math.max(0, Math.min(100, Math.round(n / 5) * 5));
}

function percentFromPointer(svg: SVGSVGElement, clientX: number, clientY: number) {
  const pt = svg.createSVGPoint();
  pt.x = clientX;
  pt.y = clientY;
  const ctm = svg.getScreenCTM();
  if (!ctm) return null;
  const loc = pt.matrixTransform(ctm.inverse());
  const cx = 100;
  const cy = 94;
  const dx = loc.x - cx;
  const dy = cy - loc.y;
  if (dy < 0) return null;
  let angleDeg = (Math.atan2(dx, dy) * 180) / Math.PI;
  angleDeg = Math.max(-90, Math.min(90, angleDeg));
  return clampFuel(((angleDeg + 90) / 180) * 100);
}

function statusForLevel(
  clamped: number,
  isElectric: boolean,
): { label: string; badge: string } {
  if (isElectric) {
    if (clamped <= 15) return { label: "Crítico", badge: "taller-fuel-badge taller-fuel-badge--low" };
    if (clamped <= 40) return { label: "Bajo", badge: "taller-fuel-badge taller-fuel-badge--mid" };
    if (clamped <= 75) return { label: "Medio", badge: "taller-fuel-badge" };
    return { label: "Cargado", badge: "taller-fuel-badge taller-fuel-badge--full" };
  }
  if (clamped <= 15) return { label: "Reserva", badge: "taller-fuel-badge taller-fuel-badge--low" };
  if (clamped <= 40) return { label: "Bajo", badge: "taller-fuel-badge taller-fuel-badge--mid" };
  if (clamped <= 75) return { label: "Medio", badge: "taller-fuel-badge" };
  return { label: "Lleno", badge: "taller-fuel-badge taller-fuel-badge--full" };
}

export function FuelGauge({
  value,
  onChange,
  disabled,
  fuelType,
  className,
}: FuelGaugeProps) {
  const clamped = clampFuel(value);
  const angle = -90 + (clamped / 100) * 180;
  const svgRef = useRef<SVGSVGElement>(null);
  const uid = useId().replace(/:/g, "");
  const labelId = useId();
  const dragging = useRef(false);

  const accent = accentForType(fuelType);
  const isElectric = fuelType === "ELECTRICO";
  const { label: statusLabel, badge: statusBadge } = statusForLevel(clamped, isElectric);

  const fuelLabel =
    fuelType && COMBUSTIBLE_LABELS[fuelType]
      ? COMBUSTIBLE_LABELS[fuelType]
      : fuelType ?? null;

  const setFromPointer = useCallback(
    (e: PointerEvent<SVGSVGElement>) => {
      if (disabled || !svgRef.current) return;
      const pct = percentFromPointer(svgRef.current, e.clientX, e.clientY);
      if (pct != null) onChange(pct);
    },
    [disabled, onChange],
  );

  const gradId = `fuel-arc-${uid}`;
  const shadowId = `fuel-shadow-${uid}`;

  return (
    <div className={cn("taller-fuel-gauge flex flex-col", className)}>
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p
            id={labelId}
            className="flex items-center gap-2 text-xs font-bold text-foreground"
          >
            <span
              className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-xl border",
                accent.iconWrap,
              )}
            >
              {isElectric ? (
                <PlugZap className="size-4" strokeWidth={2.1} />
              ) : (
                <Fuel className="size-4" strokeWidth={2.1} />
              )}
            </span>
            <span>
              {isElectric ? "Nivel de carga" : "Nivel de combustible"}
              {fuelLabel && (
                <span className="mt-0.5 block text-[10px] font-semibold text-muted-foreground">
                  {fuelLabel}
                </span>
              )}
            </span>
          </p>
        </div>
        <div className="flex flex-col items-end gap-1 shrink-0">
          <span className={cn("rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide", statusBadge)}>
            {statusLabel}
          </span>
          <p className="font-mono text-xl font-extrabold tabular-nums leading-none text-foreground">
            {clamped}
            <span className="text-xs font-bold text-muted-foreground">%</span>
          </p>
        </div>
      </div>

      <FuelGaugeDial
        svgRef={svgRef}
        disabled={disabled}
        clamped={clamped}
        angle={angle}
        labelId={labelId}
        statusLabel={statusLabel}
        accent={accent}
        gradId={gradId}
        shadowId={shadowId}
        isElectric={isElectric}
        setFromPointer={setFromPointer}
        draggingRef={dragging}
        onChange={onChange}
      />
    </div>
  );
}

function FuelGaugeDial({
  svgRef,
  disabled,
  clamped,
  angle,
  labelId,
  statusLabel,
  accent,
  gradId,
  shadowId,
  isElectric,
  setFromPointer,
  draggingRef,
  onChange,
}: {
  svgRef: RefObject<SVGSVGElement | null>;
  disabled?: boolean;
  clamped: number;
  angle: number;
  labelId: string;
  statusLabel: string;
  accent: FuelAccent;
  gradId: string;
  shadowId: string;
  isElectric: boolean;
  setFromPointer: (e: PointerEvent<SVGSVGElement>) => void;
  draggingRef: MutableRefObject<boolean>;
  onChange: (n: number) => void;
}) {
  return (
    <>
      <div className="taller-fuel-dial mx-auto flex w-full max-w-[17rem] flex-col items-center">
        <svg
          ref={svgRef}
          viewBox="-8 -8 216 132"
          className={cn(
            "h-[7.5rem] w-full touch-none select-none",
            !disabled && "cursor-pointer",
          )}
          role="slider"
          aria-labelledby={labelId}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={clamped}
          aria-valuetext={`${clamped} por ciento, ${statusLabel}`}
          onPointerDown={(e) => {
            if (disabled) return;
            draggingRef.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            setFromPointer(e);
          }}
          onPointerMove={(e) => {
            if (!draggingRef.current || disabled) return;
            setFromPointer(e);
          }}
          onPointerUp={() => {
            draggingRef.current = false;
          }}
          onPointerCancel={() => {
            draggingRef.current = false;
          }}
        >
          <defs>
            <linearGradient id={gradId} x1="0%" y1="50%" x2="100%" y2="50%">
              <stop offset="0%" stopColor={accent.arcEmpty} />
              <stop offset="35%" stopColor={accent.arcFrom} />
              <stop offset="100%" stopColor={accent.arcTo} />
            </linearGradient>
            <filter id={shadowId} x="-25%" y="-25%" width="150%" height="150%">
              <feDropShadow dx="0" dy="2" stdDeviation="2" floodOpacity="0.12" />
            </filter>
          </defs>

          <ellipse cx="100" cy="99" rx="76" ry="9" className="fill-muted/35" />

          <path
            d="M 22 94 A 78 78 0 0 1 178 94"
            fill="none"
            stroke="currentColor"
            className="text-border"
            strokeWidth="13"
            strokeLinecap="round"
            opacity={0.85}
          />

          <path
            d="M 22 94 A 78 78 0 0 1 178 94"
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth="13"
            strokeLinecap="round"
            strokeDasharray="245"
            strokeDashoffset={245 - (245 * clamped) / 100}
            className="transition-[stroke-dashoffset] duration-300 ease-out"
          />

          {[0, 25, 50, 75, 100].map((pct) => {
            const tickAngle = (-90 + (pct / 100) * 180) * (Math.PI / 180);
            const x1 = 100 + Math.sin(tickAngle) * 51;
            const y1 = 94 - Math.cos(tickAngle) * 51;
            const x2 = 100 + Math.sin(tickAngle) * 58;
            const y2 = 94 - Math.cos(tickAngle) * 58;
            return (
              <line
                key={pct}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="currentColor"
                className="text-muted-foreground/45"
                strokeWidth={pct === 50 ? 2.25 : 1.5}
                strokeLinecap="round"
              />
            );
          })}

          <text
            x="2"
            y="114"
            fill={accent.efLabel.e}
            style={{ fontSize: 11, fontWeight: 800, fontFamily: "ui-monospace, monospace" }}
          >
            E
          </text>
          <text
            x="100"
            y="2"
            textAnchor="middle"
            className="fill-muted-foreground"
            style={{ fontSize: 10, fontWeight: 700, fontFamily: "ui-monospace, monospace" }}
          >
            1/2
          </text>
          <text
            x="198"
            y="114"
            textAnchor="end"
            fill={accent.efLabel.f}
            style={{ fontSize: 11, fontWeight: 800, fontFamily: "ui-monospace, monospace" }}
          >
            F
          </text>

          <g transform="translate(100, 94)" filter={`url(#${shadowId})`}>
            <circle r="19" className="fill-card stroke-border/80" strokeWidth="2" />
            <g transform={`rotate(${angle})`} className="transition-transform duration-300 ease-out">
              <line
                x1="0"
                y1="6"
                x2="0"
                y2="-50"
                stroke={accent.needle}
                strokeWidth="3.25"
                strokeLinecap="round"
              />
            </g>
            <circle r="5.5" fill={accent.hub} />
            <circle r="2" className="fill-background" />
          </g>

          <g transform="translate(100, 77)" opacity={0.9}>
            {isElectric ? (
              <path
                d="M -5 -4 L 2 -4 L -1 2 L 5 2 L -2 10 L -1 3 L -5 3 Z"
                fill={accent.hub}
                opacity={0.85}
              />
            ) : (
              <>
                <rect
                  x="-7.5"
                  y="-9"
                  width="15"
                  height="16"
                  rx="3.5"
                  fill={accent.hub}
                  fillOpacity={0.14}
                  stroke={accent.hub}
                  strokeWidth="1.25"
                  strokeOpacity={0.45}
                />
                <path
                  d="M -3.5 7 L -3.5 11 L 3.5 11 L 3.5 7 M -5.5 -3 L 5.5 -3"
                  fill="none"
                  stroke={accent.hub}
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeOpacity={0.9}
                />
              </>
            )}
          </g>
        </svg>

        <p className="-mt-0.5 text-center text-[10px] text-muted-foreground print:hidden">
          Arrastra la aguja o toca E · 1/2 · F
        </p>
      </div>

      <div className="taller-fuel-presets mt-2 print:hidden">
        {FUEL_PRESETS.map((p) => {
          const active = clamped === p.value;
          return (
            <button
              key={p.label}
              type="button"
              disabled={disabled}
              onClick={() => onChange(p.value)}
              data-active={active}
              className={cn(
                "taller-fuel-preset flex-1 rounded-lg py-1.5 text-[11px] font-mono font-bold transition-all cursor-pointer",
                active && accent.presetActive,
              )}
              title={`Marcar ${p.label}`}
            >
              {p.label}
            </button>
          );
        })}
      </div>
    </>
  );
}

export function FuelCombustibleSection({
  tipoCombustible,
  onTipoCombustibleChange,
  nivelCombustible,
  onNivelCombustibleChange,
  disabled,
}: {
  tipoCombustible: string;
  onTipoCombustibleChange: (v: string) => void;
  nivelCombustible: number;
  onNivelCombustibleChange: (v: number) => void;
  disabled?: boolean;
}) {
  const accent = accentForType(tipoCombustible);

  return (
    <section className={cn("rounded-2xl border p-3 sm:p-4", accent.shell)}>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr),minmax(12.5rem,17rem)] lg:items-center">
        <div className="space-y-2">
          <Label className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
            Tipo de combustible
          </Label>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {FUEL_TYPES.map((opt) => {
              const Icon = opt.icon;
              const active = tipoCombustible === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-active={active}
                  disabled={disabled}
                  onClick={() => onTipoCombustibleChange(opt.id)}
                  className={cn(
                    "taller-fuel-chip flex h-9 items-center justify-center gap-1.5 rounded-xl border text-[11px] font-semibold transition-all cursor-pointer",
                    active && accent.chipActive,
                  )}
                >
                  <Icon className="size-3.5 shrink-0 opacity-80" strokeWidth={2.1} />
                  <span className="truncate">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <FuelGauge
          fuelType={tipoCombustible}
          value={nivelCombustible}
          onChange={onNivelCombustibleChange}
          disabled={disabled}
          className="taller-fuel-gauge--inset rounded-xl border border-border/40 bg-card/70 p-3 shadow-inner"
        />
      </div>
    </section>
  );
}