"use client";

import { useQuery } from "@tanstack/react-query";
import { getApiBaseUrl } from "@/lib/api/config";
import { fetchHealth } from "@/lib/api/health";
import { Activity, RefreshCw, CheckCircle2, AlertTriangle } from "lucide-react";
import { LoginBrandSpinner } from "@/components/login/login-brand-spinner";

export function ApiHealthCard() {
  const apiBase = getApiBaseUrl();

  const query = useQuery({
    queryKey: ["health", apiBase],
    queryFn: fetchHealth,
    refetchInterval: 30000,
  });

  const isUp = query.isSuccess && query.data?.status === "ok";

  return (
    <div className="rounded-xl border border-border bg-card p-4 sm:p-5 shadow-xs">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span
            className={`flex size-9 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ${
              isUp
                ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 ring-emerald-500/30"
                : query.isError
                  ? "bg-rose-500/10 text-rose-600 dark:text-rose-300 ring-rose-500/30"
                  : "bg-amber-500/10 text-amber-600 dark:text-amber-300 ring-amber-500/30"
            }`}
          >
            {isUp ? (
              <CheckCircle2 className="size-4" />
            ) : query.isError ? (
              <AlertTriangle className="size-4" />
            ) : (
              <Activity className="size-4 animate-pulse" />
            )}
          </span>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-zinc-950 dark:text-white">Servicio de facturación</span>
              {isUp ? (
                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 ring-1 ring-inset ring-emerald-500/30">
                  Operativo
                </span>
              ) : query.isError ? (
                <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300 ring-1 ring-inset ring-amber-500/30">
                  Modo local
                </span>
              ) : query.isPending ? (
                <span className="text-[11px] text-zinc-500">Verificando…</span>
              ) : null}
            </div>
            <p className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground">{apiBase}/v1</p>
          </div>
        </div>

        <button
          type="button"
          disabled={query.isFetching}
          onClick={() => void query.refetch()}
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-border bg-muted px-3 text-xs font-semibold text-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-60 shadow-xs"
        >
          {query.isFetching ? (
            <LoginBrandSpinner variant="compact" />
          ) : (
            <RefreshCw className="size-3.5" />
          )}
          {query.isFetching ? "Comprobando…" : "Verificar"}
        </button>
      </div>

      {query.isError ? (
        <p className="mt-3 rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-800 dark:text-amber-200">
          Sin conexión con el servidor. Los borradores y el catálogo se guardan en este dispositivo.
        </p>
      ) : null}
    </div>
  );
}
