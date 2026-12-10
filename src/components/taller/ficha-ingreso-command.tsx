"use client";

import { Link } from "react-router-dom";
import type { ReactNode } from "react";
import { ArrowLeft, CarFront, Printer, Receipt, Save } from "lucide-react";
import { StatusChip } from "@/components/ui/status-chip";
import { LoginBrandSpinner } from "@/components/login/login-brand-spinner";
import { cn } from "@/lib/utils";
import { FichaIngresoWizardBar } from "./ficha-ingreso-wizard";
type StatusTone = "default" | "primary" | "info" | "success" | "warning" | "error";

type Props = {
  title: string;
  placa?: string;
  isEdit: boolean;
  estadoLabel: string;
  estadoTone: StatusTone;
  useWizard: boolean;
  wizardStep: number;
  onWizardStepChange: (n: number) => void;
  wizardCanNext: boolean;
  onWizardNext: () => void;
  onWizardPrev: () => void;
  wizardSummary?: ReactNode;
  onPrint: () => void;
  onSave: () => void;
  saving: boolean;
  facturaDteId?: string | null;
};

export function FichaIngresoCommand({
  title,
  placa,
  isEdit,
  estadoLabel,
  estadoTone,
  useWizard,
  wizardStep,
  onWizardStepChange,
  wizardCanNext,
  onWizardNext,
  onWizardPrev,
  wizardSummary,
  onPrint,
  onSave,
  saving,
  facturaDteId,
}: Props) {
  return (
    <div className="taller-ficha-command sticky top-0 z-20 -mx-1 mb-1 space-y-2 bg-background/92 backdrop-blur-lg pb-2 pt-0.5 print:hidden">
      <div className="taller-ficha-top-bar flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-2.5">
          <Link
            to="/taller"
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground hover:border-primary/30 transition-colors"
            title="Volver al taller"
          >
            <ArrowLeft className="size-4" />
          </Link>
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-gradient-to-br from-primary/15 to-transparent text-primary">
            <CarFront className="size-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-primary/90">
              Check list de ingreso
            </p>
            <h1 className="text-[15px] sm:text-base font-bold text-foreground leading-tight truncate">
              {title}
            </h1>
            {placa ? (
              <p className="text-[10px] font-mono font-semibold text-muted-foreground mt-0.5">
                {placa}
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2">
          <StatusChip label={estadoLabel} tone={estadoTone} />
          <button
            type="button"
            onClick={onPrint}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-card px-2.5 text-[11px] font-semibold text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <Printer className="size-3.5" />
            <span className="hidden sm:inline">Imprimir</span>
          </button>
          {isEdit && facturaDteId && (
            <Link
              to={`/facturas/${facturaDteId}`}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-sky-500/30 bg-sky-500/10 px-2.5 text-[11px] font-semibold text-sky-700 dark:text-sky-300"
            >
              <Receipt className="size-3.5" />
              <span className="hidden sm:inline">Factura</span>
            </Link>
          )}
          {isEdit && !facturaDteId && (
            <Link
              to="/facturas/nueva"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300"
            >
              <Receipt className="size-3.5" />
              <span className="hidden sm:inline">Facturar</span>
            </Link>
          )}
          <button
            type="button"
            onClick={onSave}
            disabled={saving}
            className={cn(
              "taller-btn-primary inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-[11px] font-semibold text-primary-foreground",
              "hover:bg-primary/92 disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed",
            )}
          >
            {saving ? (
              <LoginBrandSpinner variant="compact" />
            ) : (
              <Save className="size-3.5" />
            )}
            {isEdit ? "Guardar" : "Guardar ficha"}
          </button>
        </div>
      </div>

      {useWizard ? (
        <FichaIngresoWizardBar
          step={wizardStep}
          onStepChange={onWizardStepChange}
          canNext={wizardCanNext}
          onNext={onWizardNext}
          onPrev={onWizardPrev}
          summary={wizardSummary}
        />
      ) : (
        <p className="taller-ficha-edit-hint px-3 py-2 text-[11px] text-muted-foreground rounded-xl border border-dashed border-border/70 bg-muted/15">
          Ficha en edición: todas las secciones están visibles.
        </p>
      )}
    </div>
  );
}