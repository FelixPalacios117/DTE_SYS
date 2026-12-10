"use client";

import { useId, useMemo, useRef, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

const TZ = "America/El_Salvador";

export function todayAgendaYmd(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function addAgendaDays(ymd: string, delta: number): string {
  const anchor = new Date(`${ymd}T12:00:00-06:00`);
  if (isNaN(anchor.getTime())) return ymd;
  anchor.setDate(anchor.getDate() + delta);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(anchor);
}

function capitalizeEs(s: string): string {
  if (!s) return s;
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function formatCompactTitle(ymd: string): string {
  const dt = new Date(`${ymd}T12:00:00-06:00`);
  if (isNaN(dt.getTime())) return ymd;
  const wd = capitalizeEs(
    new Intl.DateTimeFormat("es-SV", { weekday: "long", timeZone: TZ }).format(
      dt,
    ),
  );
  const rest = new Intl.DateTimeFormat("es-SV", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: TZ,
  }).format(dt);
  return `${wd}, ${rest}`;
}

function weekdayShort(ymd: string): string {
  const dt = new Date(`${ymd}T12:00:00-06:00`);
  return new Intl.DateTimeFormat("es-SV", { weekday: "short", timeZone: TZ })
    .format(dt)
    .replace(/\.$/, "")
    .slice(0, 2)
    .toUpperCase();
}

function dayNumber(ymd: string): string {
  const dt = new Date(`${ymd}T12:00:00-06:00`);
  return new Intl.DateTimeFormat("es-SV", {
    day: "numeric",
    timeZone: TZ,
  }).format(dt);
}

function startOfWeekYmd(ymd: string): string {
  const dt = new Date(`${ymd}T12:00:00-06:00`);
  const day = dt.getDay();
  const mondayOffset = (day + 6) % 7;
  return addAgendaDays(ymd, -mondayOffset);
}

type Resumen = {
  citas: number;
  enTaller: number;
  entregasProgramadas: number;
};

type Props = {
  value: string;
  onChange: (ymd: string) => void;
  resumen?: Resumen | null;
  onRefresh?: () => void;
  className?: string;
};

function NavBtn({
  onClick,
  label,
  children,
}: {
  onClick: () => void;
  label: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className="size-8 rounded-lg border border-border/50 bg-card/80 flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-primary/25 hover:bg-muted/50 cursor-pointer shrink-0 transition-colors"
      onClick={onClick}
      aria-label={label}
    >
      {children}
    </button>
  );
}

export function TallerAgendaDatePicker({
  value,
  onChange,
  resumen,
  onRefresh,
  className,
}: Props) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const hoy = todayAgendaYmd();
  const isToday = value === hoy;

  const weekDays = useMemo(() => {
    const start = startOfWeekYmd(value);
    return Array.from({ length: 7 }, (_, i) => addAgendaDays(start, i));
  }, [value]);

  return (
    <div className={cn("taller-agenda-hero px-4 py-3.5 space-y-3.5", className)}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          className="min-w-0 flex-1 text-left cursor-pointer rounded-xl px-2 py-1 hover:bg-card/60 transition-colors"
          onClick={() =>
            inputRef.current?.showPicker?.() ?? inputRef.current?.click()
          }
        >
          <p className="text-sm sm:text-base font-bold text-foreground tracking-tight leading-snug truncate">
            {formatCompactTitle(value)}
          </p>
          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
            {isToday && (
              <span className="taller-stat-pill taller-stat-pill--primary">
                Hoy
              </span>
            )}
            {resumen && (
              <>
                <span className="taller-stat-pill taller-stat-pill--sky text-sky-800 dark:text-sky-200">
                  {resumen.citas} citas
                </span>
                <span className="taller-stat-pill taller-stat-pill--amber text-amber-900 dark:text-amber-100">
                  {resumen.enTaller} patio
                </span>
                <span className="taller-stat-pill taller-stat-pill--emerald text-emerald-900 dark:text-emerald-100">
                  {resumen.entregasProgramadas} entregas
                </span>
              </>
            )}
          </div>
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          <NavBtn onClick={() => onChange(addAgendaDays(value, -1))} label="Día anterior">
            <ChevronLeft className="size-4" />
          </NavBtn>
          {!isToday && (
            <button
              type="button"
              className="h-8 px-2.5 rounded-lg border border-primary/25 text-[11px] font-semibold text-primary bg-primary/5 hover:bg-primary/15 cursor-pointer transition-colors"
              onClick={() => onChange(hoy)}
            >
              Hoy
            </button>
          )}
          <NavBtn onClick={() => onChange(addAgendaDays(value, 1))} label="Día siguiente">
            <ChevronRight className="size-4" />
          </NavBtn>
          {onRefresh && (
            <button
              type="button"
              className="size-8 rounded-lg border border-border/50 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/50 cursor-pointer"
              onClick={onRefresh}
              aria-label="Actualizar agenda"
            >
              <RefreshCw className="size-3.5" />
            </button>
          )}
        </div>

        <input
          ref={inputRef}
          id={inputId}
          type="date"
          value={value}
          onChange={(e) => {
            if (e.target.value) onChange(e.target.value);
          }}
          className="sr-only"
          tabIndex={-1}
          aria-hidden
        />
      </div>

      <div className="taller-cal-strip" role="tablist" aria-label="Semana">
        <div className="grid grid-cols-7 gap-0.5">
          {weekDays.map((ymd) => {
            const selected = ymd === value;
            const todayMark = ymd === hoy;
            return (
              <button
                key={ymd}
                type="button"
                role="tab"
                aria-selected={selected}
                data-selected={selected}
                data-today={todayMark}
                onClick={() => onChange(ymd)}
                className="taller-cal-day flex flex-col items-center justify-center rounded-lg h-11 sm:h-12 transition-all cursor-pointer"
              >
                <span className="text-[8px] font-bold text-muted-foreground leading-none tracking-wide">
                  {weekdayShort(ymd)}
                </span>
                <span
                  className={cn(
                    "text-sm font-semibold tabular-nums leading-none mt-1",
                    selected ? "text-primary" : "text-foreground",
                  )}
                >
                  {dayNumber(ymd)}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}