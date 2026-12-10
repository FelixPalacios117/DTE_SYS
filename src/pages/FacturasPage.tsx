import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  fetchDtes,
  deleteDte,
  firmarDte,
  transmitirDte,
  downloadDtePdf,
  formatDteApiError,
} from "@/lib/api/dte";
import { isFirmaSimulada, isTransmisionSimulada } from "@/lib/dte/integracion-mh";
import { fetchEmisor } from "@/lib/api/emisor";
import type { EstadoDte } from "@/lib/api/types";
import { Input } from "@/components/ui/input";
import { StatusChip } from "@/components/ui/status-chip";
import { LoginBrandSpinner } from "@/components/login/login-brand-spinner";
import { useActionLoader } from "@/components/layout/navigation-progress";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  FileText,
  Plus,
  Search,
  KeyRound,
  Trash2,
  CheckCircle2,
  Clock,
  AlertCircle,
  X,
  Copy,
  Check,
  ChevronRight,
  Receipt,
  Send,
  Ban,
  Download,
  FileSpreadsheet,
  FileCode,
  RefreshCw,
} from "lucide-react";

export default function FacturasPage() {
  const queryClient = useQueryClient();
  const { startActionLoader } = useActionLoader();
  const [search, setSearch] = useState("");
  const [filtroEstado, setFiltroEstado] = useState<string>("TODOS");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const {
    data: facturas = [],
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ["facturas", search],
    queryFn: () => fetchDtes({ search }),
  });

  const facturasFiltradas = useMemo(() => {
    if (filtroEstado === "TODOS") return facturas;
    if (filtroEstado === "TRANSMITIDO") {
      return facturas.filter(
        (f) =>
          f.estado === "TRANSMITIDO" ||
          f.estado === "PROCESADO" ||
          f.estado === "OBSERVADO",
      );
    }
    return facturas.filter((f) => f.estado === filtroEstado);
  }, [facturas, filtroEstado]);

  const deleteMutation = useMutation({
    mutationFn: deleteDte,
    onSuccess: () => {
      toast.success("Factura borrador eliminada");
      queryClient.invalidateQueries({ queryKey: ["facturas"] });
    },
    onError: (err: unknown) => {
      toast.error(formatDteApiError(err));
    },
  });

  const firmarMutation = useMutation({
    mutationFn: firmarDte,
    onSuccess: (dteFirmado) => {
      if (dteFirmado.isMockKey || isFirmaSimulada(dteFirmado)) {
        toast.warning(
          `Factura ${dteFirmado.numeroControl} firmada con certificado de desarrollo.`,
        );
      } else {
        toast.success(`Factura ${dteFirmado.numeroControl} firmada correctamente`);
      }
      queryClient.invalidateQueries({ queryKey: ["facturas"] });
    },
    onError: (err: unknown) => {
      toast.error(formatDteApiError(err));
    },
  });

  const { data: emisor } = useQuery({
    queryKey: ["emisor"],
    queryFn: fetchEmisor,
  });

  const transmitirMutation = useMutation({
    mutationFn: transmitirDte,
    onSuccess: (actualizado) => {
      if (isTransmisionSimulada(actualizado)) {
        toast.warning(
          `Transmisión simulada para ${actualizado.numeroControl}. Activa MH_TRANSMISSION_ENABLED=true en el API para envío real al MH.`,
        );
      } else if (actualizado.estado === "RECHAZADO") {
        const obs = actualizado.respuestaMh?.observaciones?.[0];
        const msg = actualizado.respuestaMh?.descripcionMsg || "Documento rechazado por el Ministerio de Hacienda";
        toast.error(obs ? `Rechazado por MH: ${msg} — ${obs}` : `Rechazado por MH: ${msg}`);
      } else if (actualizado.estado === "OBSERVADO") {
        const obs = actualizado.respuestaMh?.observaciones?.[0];
        toast.warning(
          obs
            ? `Factura ${actualizado.numeroControl} observada por MH (sello: ${actualizado.selloRecibido || "OK"}): ${obs}`
            : `Factura ${actualizado.numeroControl} procesada con observaciones por MH.`,
        );
      } else {
        toast.success(
          `Factura ${actualizado.numeroControl} procesada por el Ministerio de Hacienda`,
        );
      }
      queryClient.invalidateQueries({ queryKey: ["facturas"] });
    },
    onError: (err: unknown) => {
      toast.error(formatDteApiError(err));
    },
  });

  const handleEliminar = (id: string, numeroControl: string) => {
    if (confirm(`¿Eliminar el borrador "${numeroControl}"?`)) {
      deleteMutation.mutate(id);
    }
  };

  const handleFirmar = (id: string, numeroControl: string) => {
    if (
      confirm(
        `¿Deseas firmar digitalmente la factura "${numeroControl}" con tu certificado .p12?`,
      )
    ) {
      firmarMutation.mutate(id);
    }
  };

  const handleTransmitir = (id: string, numeroControl: string) => {
    const isProd = emisor?.ambiente === "01";
    const credWarning =
      emisor && !emisor.mhCredentialsSet
        ? "\n\nAviso: Las credenciales API del MH aún no están configuradas en Ajustes."
        : "";
    const msg = isProd
      ? `ATENCIÓN — AMBIENTE DE PRODUCCIÓN (01):\n\n¿Confirmas transmitir "${numeroControl}" al Ministerio de Hacienda? Este documento tendrá validez tributaria oficial.${credWarning}`
      : `¿Deseas transmitir la factura "${numeroControl}" al Ministerio de Hacienda (Pruebas 00)?${credWarning}`;
    if (confirm(msg)) {
      transmitirMutation.mutate(id);
    }
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast.success("Número copiado al portapapeles");
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleExportCsv = () => {
    if (facturasFiltradas.length === 0) {
      toast.warning("No hay facturas para exportar");
      return;
    }
    const headers = [
      "Número de Control",
      "Código Generación",
      "Fecha Emisión",
      "Hora Emisión",
      "Estado",
      "Cliente / Receptor",
      "Doc Receptor",
      "Total USD",
      "Ítems",
    ];
    const rows = facturasFiltradas.map((f) => [
      `"${f.numeroControl || ""}"`,
      `"${f.codigoGeneracion || ""}"`,
      `"${f.fecEmi || ""}"`,
      `"${f.horEmi || ""}"`,
      `"${f.estado || ""}"`,
      `"${(f.receptor?.nombre || "Consumidor final").replace(/"/g, '""')}"`,
      `"${f.receptor?.numDocumento || ""}"`,
      (parseFloat(String(f.resumen?.totalPagar ?? f.totalPagar ?? 0)) || 0).toFixed(2),
      f.items?.length || 0,
    ]);
    const csvContent =
      "\uFEFF" + [headers.join(","), ...rows.map((r) => r.join(","))].join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `facturas_dte_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success(`${facturasFiltradas.length} facturas exportadas a CSV`);
  };

  const handleExportJson = () => {
    if (facturasFiltradas.length === 0) {
      toast.warning("No hay facturas para exportar");
      return;
    }
    const jsonStr = JSON.stringify(facturasFiltradas, null, 2);
    const blob = new Blob([jsonStr], { type: "application/json;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `dte_backup_${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success(`${facturasFiltradas.length} facturas exportadas a JSON`);
  };

  const getInitials = (nombre?: string) => {
    const clean = (nombre || "").trim();
    if (!clean || clean.toUpperCase() === "CONSUMIDOR FINAL") return "CF";
    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return clean.slice(0, 2).toUpperCase();
  };

  const avatarTone = (nombre: string) => {
    const tones = [
      "bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/25",
      "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
      "bg-violet-500/12 text-violet-700 dark:text-violet-300 border-violet-500/25",
      "bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25",
      "bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/25",
    ];
    let hash = 0;
    for (let i = 0; i < nombre.length; i += 1) {
      hash = (hash * 31 + nombre.charCodeAt(i)) | 0;
    }
    return tones[Math.abs(hash) % tones.length];
  };

  const formatPrecio = (precio: number | string) => {
    const num = typeof precio === "number" ? precio : parseFloat(String(precio)) || 0;
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
    }).format(!isNaN(num) ? num : 0);
  };

  const renderEstadoChip = (estado: EstadoDte) => {
    switch (estado) {
      case "BORRADOR":
        return <StatusChip label="Borrador" tone="warning" icon={Clock} />;
      case "FIRMADO":
        return <StatusChip label="Firmado JWS" tone="primary" icon={KeyRound} />;
      case "PROCESADO":
      case "TRANSMITIDO":
        return <StatusChip label="Procesado MH" tone="success" icon={CheckCircle2} pulse />;
      case "OBSERVADO":
        return <StatusChip label="Observado MH" tone="warning" icon={AlertCircle} />;
      case "RECHAZADO":
        return <StatusChip label="Rechazado" tone="error" icon={AlertCircle} />;
      case "INVALIDADO":
      case "ANULADO":
        return <StatusChip label="Invalidado" tone="error" icon={Ban} />;
      default:
        return <StatusChip label={estado} tone="default" />;
    }
  };

  const countTotal = facturas.length;
  const countBorradores = facturas.filter((f) => f.estado === "BORRADOR").length;
  const countFirmados = facturas.filter((f) => f.estado === "FIRMADO").length;
  const countTransmitidos = facturas.filter(
    (f) =>
      f.estado === "TRANSMITIDO" ||
      f.estado === "PROCESADO" ||
      f.estado === "OBSERVADO",
  ).length;

  const totalSumMonto = useMemo(() => {
    return facturasFiltradas.reduce(
      (acc, f) => acc + (parseFloat(String(f.resumen?.totalPagar ?? f.totalPagar ?? 0)) || 0),
      0,
    );
  }, [facturasFiltradas]);

  const tabs = [
    { id: "TODOS", label: "Todas", count: countTotal },
    { id: "BORRADOR", label: "Borradores", count: countBorradores },
    { id: "FIRMADO", label: "Firmadas", count: countFirmados },
    { id: "TRANSMITIDO", label: "Procesadas MH", count: countTransmitidos },
  ];

  const descargarPdf = async (id: string, numeroControl: string) => {
    const stopLoader = startActionLoader("Generando PDF oficial DTE…");
    try {
      await downloadDtePdf(id, numeroControl);
      toast.success("PDF descargado exitosamente");
    } catch (err: unknown) {
      toast.error(formatDteApiError(err));
    } finally {
      stopLoader();
    }
  };

  const acciones = (factura: (typeof facturas)[number], compact: boolean) => {
    const soloLectura = Boolean(factura._soloLecturaLocal);
    return (
      <div className="flex items-center gap-1.5">
        {factura.estado === "BORRADOR" ? (
          <>
            <button
              type="button"
              onClick={() => handleFirmar(factura.id, factura.numeroControl)}
              disabled={soloLectura || firmarMutation.isPending}
              className={cn(
                "inline-flex items-center justify-center gap-1.5 rounded-lg border border-primary/25 bg-primary/10 text-xs font-bold text-primary hover:bg-primary/20 transition-all disabled:opacity-50 cursor-pointer",
                compact ? "h-7.5 px-2.5" : "h-8 px-3",
              )}
            >
              <KeyRound className="size-3.5" />
              Firmar
            </button>
            <button
              type="button"
              onClick={() => handleEliminar(factura.id, factura.numeroControl)}
              disabled={soloLectura}
              className={cn(
                "flex items-center justify-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors cursor-pointer",
                compact ? "size-7.5" : "size-8",
              )}
              title="Eliminar borrador"
            >
              <Trash2 className="size-4" />
            </button>
          </>
        ) : null}
        {factura.estado === "FIRMADO" || factura.estado === "RECHAZADO" ? (
          <button
            type="button"
            onClick={() => handleTransmitir(factura.id, factura.numeroControl)}
            disabled={soloLectura || transmitirMutation.isPending}
            className={cn(
              "inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-500/25 bg-emerald-500/10 text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 transition-all disabled:opacity-50 cursor-pointer",
              compact ? "h-7.5 px-2.5" : "h-8 px-3",
            )}
          >
            <Send className="size-3.5" />
            {factura.estado === "RECHAZADO" ? "Reintentar" : "Transmitir"}
          </button>
        ) : null}
        {factura.estado !== "BORRADOR" ? (
          <button
            type="button"
            onClick={() => void descargarPdf(factura.id, factura.numeroControl)}
            className={cn(
              "flex items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer",
              compact ? "size-7.5" : "size-8",
            )}
            title="Descargar PDF oficial con sello MH"
          >
            <Download className="size-4" />
          </button>
        ) : null}
      </div>
    );
  };

  return (
    <div className="taller-shell pb-6">
      {/* Top Bar alineada al diseño de Taller y Catálogos */}
      <div className="taller-top-bar flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="size-9 shrink-0 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 border border-primary/20 flex items-center justify-center text-primary shadow-sm">
            <Receipt className="size-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-primary/90">
              Facturación Electrónica
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              <h1 className="text-[15px] font-bold text-foreground leading-tight tracking-tight">
                Facturas DTE
              </h1>
              <span className="taller-stat-pill taller-stat-pill--primary tabular-nums font-mono">
                {formatPrecio(totalSumMonto)}
              </span>
              <span className="taller-stat-pill taller-stat-pill--emerald tabular-nums">
                {countTransmitidos} MH
              </span>
              {countBorradores + countFirmados > 0 && (
                <span className="taller-stat-pill taller-stat-pill--amber tabular-nums">
                  {countBorradores + countFirmados} pend.
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          <div className="taller-seg-control flex items-center">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-card/80 transition-colors cursor-pointer"
              title="Exportar vista a CSV (Excel compatible)"
            >
              <FileSpreadsheet className="size-3.5 text-emerald-600 dark:text-emerald-400" />
              <span className="hidden sm:inline">CSV</span>
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-card/80 transition-colors cursor-pointer"
              title="Exportar respaldo JSON estructurado"
            >
              <FileCode className="size-3.5 text-amber-600 dark:text-amber-400" />
              <span className="hidden sm:inline">JSON</span>
            </button>
          </div>

          <Link
            to="/facturas/nueva"
            className="taller-btn-primary inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-[11px] font-semibold text-primary-foreground hover:bg-primary/92 transition-colors shrink-0"
          >
            <Plus className="size-3.5" />
            Nueva factura
            <kbd className="hidden sm:inline-flex items-center rounded bg-black/20 px-1.5 py-0.5 text-[9.5px] font-mono font-medium text-white/90">
              Ctrl N
            </kbd>
          </Link>
        </div>
      </div>

      {/* Filtros y búsqueda */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="taller-seg-control inline-flex flex-wrap self-start">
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

        <div className="taller-search-bar flex items-center w-full sm:w-80 md:w-96">
          <div className="taller-search-input-wrap relative flex-1 min-w-0">
            <Search className="size-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              type="search"
              placeholder="Buscar por cliente, número de control o código"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={cn(
                "pl-8 h-7 sm:h-7 py-0 text-xs border-0 bg-transparent dark:bg-transparent shadow-none focus-visible:ring-0",
                search ? "pr-7" : "pr-2.5",
              )}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-1.5 top-1/2 flex size-5 -translate-y-1/2 items-center justify-center rounded text-muted-foreground hover:text-foreground cursor-pointer"
                title="Limpiar búsqueda"
              >
                <X className="size-3" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => void refetch()}
            disabled={isFetching}
            className="taller-refresh-btn size-7 shrink-0 flex items-center justify-center cursor-pointer disabled:opacity-50"
            title="Actualizar facturas"
          >
            <RefreshCw className={cn("size-3.5", isFetching && "animate-spin")} />
          </button>
        </div>
      </div>

      {isError && (
        <div className="flex flex-col gap-3 rounded-xl border border-rose-500/25 bg-rose-500/[0.08] p-4 text-sm text-rose-900 dark:text-rose-200 sm:flex-row sm:items-center sm:justify-between">
          <span className="flex items-center gap-2">
            <AlertCircle className="size-4 shrink-0 text-rose-600 dark:text-rose-400" />
            {error instanceof Error ? error.message : "No se pudieron obtener las facturas."}
          </span>
          <button
            type="button"
            onClick={() => void refetch()}
            disabled={isFetching}
            className="px-3 py-1 rounded-lg border border-rose-300 dark:border-rose-500/30 text-xs font-semibold hover:bg-rose-50 dark:hover:bg-rose-950/20 cursor-pointer"
          >
            Reintentar
          </button>
        </div>
      )}

      {/* ── INVOICES TABLE (Stripe-grade Financial Polish) ── */}
      {isLoading ? (
        <div className="dte-surface flex min-h-[280px] items-center justify-center p-12">
          <LoginBrandSpinner />
        </div>
      ) : facturasFiltradas.length > 0 ? (
        <div className="dte-surface overflow-hidden">
          <div className="hidden grid-cols-12 gap-4 border-b border-border dte-table-header px-5 py-3 text-[11px] font-bold uppercase tracking-[0.08em] xl:grid">
            <div className="col-span-3">Cliente / Receptor</div>
            <div className="col-span-3">Número de Control</div>
            <div className="col-span-2">Fecha y Hora</div>
            <div className="col-span-2">Estado MH</div>
            <div className="col-span-2 text-right">Monto Total</div>
          </div>

          <ul className="divide-y divide-border/60">
            {facturasFiltradas.map((factura, idx) => {
              const nombre = factura.receptor?.nombre || "Consumidor final";
              const total = formatPrecio(factura.resumen?.totalPagar ?? factura.totalPagar ?? 0);
              const isCopied = copiedId === factura.id;
              const items = factura.items?.length || 0;

              return (
                <li
                  key={factura.id}
                  className={cn(
                    "group dte-hover-row transition-colors",
                    idx % 2 === 1 ? "bg-muted/[0.15]" : "",
                  )}
                >
                  {/* Mobile Card Row */}
                  <div className="space-y-3 p-4 sm:p-5 xl:hidden">
                    <Link to={`/facturas/${factura.id}`} className="flex items-start gap-3">
                      <span
                        className={cn(
                          "flex size-9 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold border transition-transform group-hover:scale-105",
                          avatarTone(nombre),
                        )}
                      >
                        {getInitials(nombre)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <p className="truncate text-[13px] font-bold text-foreground group-hover:text-primary transition-colors">
                            {nombre}
                          </p>
                          <p className="shrink-0 text-[13px] font-extrabold tabular-nums text-foreground font-mono">
                            {total}
                          </p>
                        </div>
                        <div className="mt-1 flex items-center justify-between gap-3">
                          <p className="truncate font-mono text-xs text-muted-foreground">
                            {factura.fecEmi} · …{factura.numeroControl.slice(-8)}
                          </p>
                          {renderEstadoChip(factura.estado)}
                        </div>
                      </div>
                    </Link>

                    {factura.estado === "BORRADOR" || factura.estado === "FIRMADO" ? (
                      <div className="flex items-center justify-between gap-2 border-t border-border/70 pt-2.5">
                        <span className="text-xs text-muted-foreground font-mono">
                          {items} {items === 1 ? "ítem" : "ítems"}
                        </span>
                        {acciones(factura, false)}
                      </div>
                    ) : null}
                  </div>

                  {/* Desktop Row */}
                  <div className="hidden grid-cols-12 items-center gap-4 px-5 py-3.5 xl:grid">
                    <Link
                      to={`/facturas/${factura.id}`}
                      className="col-span-3 flex min-w-0 items-center gap-3"
                    >
                      <span
                        className={cn(
                          "flex size-9 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold border transition-transform group-hover:scale-105",
                          avatarTone(nombre),
                        )}
                      >
                        {getInitials(nombre)}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] font-bold text-muted-foreground border border-border shrink-0">
                            {factura.tipoDte === "03"
                              ? "CCF 03"
                              : factura.tipoDte === "05"
                                ? "NC 05"
                                : "FE 01"}
                          </span>
                          <p className="truncate text-[13px] font-bold text-foreground group-hover:text-primary transition-colors">
                            {nombre}
                          </p>
                        </div>
                        <p className="truncate text-[11px] text-muted-foreground font-mono">
                          {factura.receptor?.numDocumento || "Consumidor final"} · {items}{" "}
                          {items === 1 ? "ítem" : "ítems"}
                        </p>
                      </div>
                    </Link>

                    <button
                      type="button"
                      onClick={() => handleCopy(factura.numeroControl, factura.id)}
                      className="col-span-3 flex min-w-0 items-center gap-1.5 text-left font-mono text-xs font-semibold text-muted-foreground hover:text-foreground cursor-pointer transition-colors rounded px-1.5 py-0.5 hover:bg-muted"
                      title="Copiar número de control"
                    >
                      <span className="truncate">{factura.numeroControl}</span>
                      {isCopied ? (
                        <Check className="size-3.5 shrink-0 text-emerald-500" />
                      ) : (
                        <Copy className="size-3 shrink-0 opacity-0 transition-opacity group-hover:opacity-70" />
                      )}
                    </button>

                    <div className="col-span-2 text-xs font-mono text-muted-foreground">
                      <span className="font-semibold text-foreground/85">{factura.fecEmi}</span>
                      <span className="ml-1.5 opacity-60">
                        {factura.horEmi?.slice(0, 5)}
                      </span>
                    </div>

                    <div className="col-span-2">{renderEstadoChip(factura.estado)}</div>

                    <div className="col-span-2 flex items-center justify-end gap-2.5">
                      <span className="text-[13px] font-extrabold tabular-nums text-foreground font-mono">
                        {total}
                      </span>
                      <div className="flex items-center gap-1">
                        {acciones(factura, true)}
                        <Link
                          to={`/facturas/${factura.id}`}
                          className="flex size-7.5 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer"
                          title="Ver detalle"
                        >
                          <ChevronRight className="size-4" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="border-t border-border px-5 py-3 text-xs text-muted-foreground bg-muted/20 flex items-center justify-between">
            <div>
              <span className="font-extrabold text-foreground font-mono">
                {facturasFiltradas.length}
              </span>{" "}
              {facturasFiltradas.length === 1 ? "documento emitido" : "documentos emitidos"}
            </div>
            <div className="font-mono text-[11px] flex items-center gap-2 text-muted-foreground">
              <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Ministerio de Hacienda · DTE 2.0</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="dte-surface px-6 py-16 text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-muted border border-border">
            <FileText className="size-6 text-muted-foreground" />
          </div>
          <p className="mt-4 text-sm font-bold text-foreground">
            {search
              ? "No encontramos resultados para tu búsqueda"
              : filtroEstado !== "TODOS"
                ? "No hay facturas en esta categoría"
                : "Aún no tienes facturas emitidas"}
          </p>
          <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">
            {search
              ? `Nada coincide con "${search}". Prueba buscando por número de control o nombre.`
              : filtroEstado !== "TODOS"
                ? "Cambia de filtro para visualizar el resto de comprobantes."
                : "Emite tu primera factura con cálculo automático de IVA y firma digital JWS."}
          </p>
          {!search && filtroEstado === "TODOS" && (
            <Link
              to="/facturas/nueva"
              className="mt-5 inline-flex h-9 items-center gap-2 rounded-xl bg-primary hover:bg-primary/90 px-4 text-xs font-bold text-white transition-all cursor-pointer shadow-xs"
            >
              <Plus className="size-4 stroke-[2.4]" />
              Emitir primera factura
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
