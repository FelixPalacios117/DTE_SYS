"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight } from "lucide-react";

export const FICHA_WIZARD_STEPS = [
  {
    id: 0,
    title: "Cliente y vehículo",
    hint: "Recepción, placa y combustible",
  },
  {
    id: 1,
    title: "Inspección",
    hint: "Check list y diagrama de daños",
  },
  {
    id: 2,
    title: "Accesorios",
    hint: "Equipamiento y observaciones",
  },
  {
    id: 3,
    title: "Repuestos y fotos",
    hint: "Catálogo, stock y cámara",
  },
  {
    id: 4,
    title: "Cierre",
    hint: "Fechas, firmas y estado",
  },
] as const;

type Props = {
  step: number;
  onStepChange: (step: number) => void;
  canNext: boolean;
  onNext: () => void;
  onPrev: () => void;
  summary?: ReactNode;
};

export function FichaIngresoWizardBar({
  step,
  onStepChange,
  canNext,
  onNext,
  onPrev,
  summary,
}: Props) {
  const current = FICHA_WIZARD_STEPS[step];
  const progress = ((step + 1) / FICHA_WIZARD_STEPS.length) * 100;

  return (
    <div className="taller-ficha-wizard px-3 py-2.5 sm:px-4">
      <div className="mb-2.5 hidden sm:flex items-center justify-between gap-2">
        {FICHA_WIZARD_STEPS.map((s, idx) => {
          const active = idx === step;
          const done = idx < step;
          const last = idx === FICHA_WIZARD_STEPS.length - 1;
          return (
            <div key={s.id} className="flex min-w-0 flex-1 items-center gap-1">
              <button
                type="button"
                onClick={() => onStepChange(idx)}
                className={cn(
                  "group flex min-w-0 flex-1 items-center gap-2 rounded-lg py-1 pr-1 text-left transition-colors cursor-pointer",
                  !done && !active && "opacity-75 hover:opacity-100",
                )}
              >
                <span
                  className={cn(
                    "flex size-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold border-2 transition-colors",
                    active &&
                      "border-primary bg-primary text-primary-foreground shadow-sm",
                    done &&
                      !active &&
                      "border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
                    !active &&
                      !done &&
                      "border-border bg-muted/50 text-muted-foreground",
                  )}
                >
                  {done && !active ? "✓" : idx + 1}
                </span>
                <span
                  className={cn(
                    "min-w-0 truncate text-[11px] font-semibold",
                    active ? "text-foreground" : "text-muted-foreground",
                  )}
                >
                  {s.title}
                </span>
              </button>
              {!last && (
                <StepConnector
                  className={cn(
                    "h-px min-w-[0.75rem] flex-1 max-w-8",
                    done ? "bg-emerald-500/40" : "bg-border",
                  )}
                />
              )}
            </div>
          );
        })}
      </div>

      <div className="sm:hidden mb-2">
        <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
          <span>
            Paso {step + 1} de {FICHA_WIZARD_STEPS.length}
          </span>
          <span>{Math.round(progress)}%</span>
        </div>
        <div className="h-1.5 rounded-full bg-muted overflow-hidden">
          <div
            className="h-full rounded-full bg-primary transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <div className="hidden sm:block h-1 rounded-full bg-muted overflow-hidden mb-2.5">
        <div
          className="h-full rounded-full bg-gradient-to-r from-primary/80 to-primary transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-foreground leading-tight">
            {current.title}
          </p>
          <p className="text-[11px] text-muted-foreground">{current.hint}</p>
          {summary ? (
            <div className="mt-1.5 flex flex-wrap gap-1.5">{summary}</div>
          ) : null}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            disabled={step === 0}
            onClick={onPrev}
            className={cn(
              "inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition-colors cursor-pointer",
              step === 0
                ? "border-transparent text-muted-foreground/40 cursor-not-allowed"
                : "border-border bg-card text-foreground hover:bg-muted",
            )}
          >
            <ChevronLeft className="size-3.5" />
            <span className="hidden min-[400px]:inline">Anterior</span>
          </button>
          {step < FICHA_WIZARD_STEPS.length - 1 ? (
            <button
              type="button"
              disabled={!canNext}
              onClick={onNext}
              className={cn(
                "taller-btn-primary inline-flex h-8 items-center gap-1 rounded-lg px-3 text-xs font-semibold transition-colors cursor-pointer",
                !canNext && "opacity-45 cursor-not-allowed",
              )}
            >
              Siguiente
              <ChevronRight className="size-3.5" />
            </button>
          ) : (
            <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 px-1">
              Listo para guardar
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function StepConnector({ className }: { className?: string }) {
  return <span aria-hidden className={className} />;
}