import { useMemo, useState, type ComponentType } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { fetchDtes, downloadDtePdf, formatDteApiError } from "@/lib/api/dte";
import { fetchClientes } from "@/lib/api/clientes";
import { fetchProductos } from "@/lib/api/productos";
import { fetchEmisor } from "@/lib/api/emisor";
import { useAuth } from "@/lib/auth/auth-context";
import { StatusChip } from "@/components/ui/status-chip";
import { LoginBrandSpinner } from "@/components/login/login-brand-spinner";
import { useActionLoader } from "@/components/layout/navigation-progress";
import type { DteFactura, EstadoDte } from "@/lib/api/types";
import { toast } from "sonner";
import {
  Receipt,
  Plus,
  ArrowRight,
  Clock,
  CheckCircle2,
  KeyRound,
  AlertCircle,
  Ban,
  Settings2,
  Wallet,
  CalendarDays,
  Layers,
  Check,
  Copy,
  TrendingUp,
  ChevronRight,
  Users2,
  Package,
  ShieldCheck,
  Download,
  FilePlus2,
  ArrowUpRight,
  CarFront,
  type LucideProps,
} from "lucide-react";
import { cn } from "@/lib/utils";

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
});

const totalDe = (d: DteFactura) =>
  parseFloat(String(d.resumen?.totalPagar ?? d.totalPagar ?? 0)) || 0;
const esProcesado = (e: string) =>
  e === "TRANSMITIDO" || e === "PROCESADO" || e === "OBSERVADO";
const esEmitido = (e: string) => e === "FIRMADO" || esProcesado(e);

function fechaSV(offsetDays = 0) {
  const d = new Date(Date.now() - offsetDays * 86_400_000);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/El_Salvador",
  }).format(d);
}

function saludo() {
  const h = Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "America/El_Salvador",
      hour: "numeric",
      hourCycle: "h23",
    }).format(new Date()),
  );
  if (h < 12) return "Buenos días";
  if (h < 19) return "Buenas tardes";
  return "Buenas noches";
}

function initials(nombre: string) {
  const clean = (nombre || "").trim();
  if (!clean || clean.toUpperCase() === "CONSUMIDOR FINAL") return "CF";
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return clean.slice(0, 2).toUpperCase();
}

function MiniSparkline({ values }: { values: number[] }) {
  const w = 88;
  const h = 28;
  const max = Math.max(...values, 1);
  const pts = values.map((v, i) => {
    const x = values.length > 1 ? (i / (values.length - 1)) * w : w / 2;
    const y = h - 3 - (v / max) * (h - 7);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const line = pts.join(" ");
  const area = `0,${h} ${line} ${w},${h}`;

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="overflow-visible shrink-0" aria-hidden>
      <defs>
        <linearGradient id="kpi-spark-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.28" />
          <stop offset="100%" stopColor="var(--primary)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={area} fill="url(#kpi-spark-fill)" />
      <polyline
        points={line}
        fill="none"
        stroke="var(--primary)"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

interface KpiProps {
  label: string;
  value: string | number;
  hint: string;
  icon: ComponentType<LucideProps>;
  accent?: "primary" | "emerald" | "amber" | "blue";
  badge?: string;
  href?: string;
  sparkline?: number[];
}

  function KpiCard({
    label,
    value,
    hint,
    icon: Icon,
    accent = "primary",
    badge,
    href,
    sparkline,
  }: KpiProps) {
    const accentClass = {
      primary: "accent-top-line",
      emerald: "accent-top-emerald",
      amber: "accent-top-amber",
      blue: "accent-top-blue",
    }[accent];

      const iconTone = {
        primary: "bg-primary/10 text-primary border-primary/20",
        emerald: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
        amber: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
        blue: "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20",
      }[accent];

  const inner = (
          <div
            className={cn(
              "dte-surface p-5 flex flex-col justify-between h-full group transition-all duration-200 hover:-translate-y-0.5 hover:border-foreground/20",
              accentClass,
              href && "cursor-pointer",
            )}
          >
            <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground font-mono">
                  {label}
                </span>
                  <div className={cn("flex size-8 items-center justify-center rounded-lg border shrink-0 transition-transform duration-200 group-hover:scale-105", iconTone)}>
                    <Icon className="size-4 stroke-[2]" />
                  </div>
                </div>

                      <div className="mt-3.5 flex items-end justify-between gap-2">
                        <div className="min-w-0">
                          <span className="block text-2xl sm:text-[27px] font-extrabold font-mono text-foreground tracking-tight tabular-nums leading-none">
                            {value}
                          </span>
                        </div>

                        {sparkline ? (
                          <MiniSparkline values={sparkline} />
                        ) : badge ? (
                          <span className="rounded-md border border-border bg-muted/60 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-muted-foreground shrink-0">
                            {badge}
                          </span>
        ) : null}
                      </div>

                        <div className="mt-3.5 pt-2.5 border-t border-border/60 flex items-center justify-between gap-2 text-xs text-muted-foreground">
                          <span className="truncate font-medium">{hint}</span>
                          {href && (
          <ArrowUpRight className="size-3.5 text-muted-foreground/50 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground shrink-0" />
                          )}
                        </div>
                      </div>
                      );

                      if (href) {
    return (
                      <Link to={href} className="block h-full">
                        {inner}
                      </Link>
                      );
  }
                      return inner;
}

                      function RevenueChart({dtes}: {dtes: DteFactura[] }) {
  const days = useMemo(() => {
    const out = Array.from({length: 7 }, (_, i) => {
      const key = fechaSV(6 - i);
                      const [y, m, d] = key.split("-").map(Number);
                      const label = new Intl.DateTimeFormat("es-SV", {
                        weekday: "short",
                      timeZone: "UTC",
      })
                      .format(new Date(Date.UTC(y, m - 1, d)))
                      .replace(".", "");
                      return {key, label, total: 0, count: 0 };
    });
                      for (const dte of dtes) {
      if (!esEmitido(dte.estado)) continue;
      const day = out.find((o) => o.key === dte.fecEmi);
                      if (day) {
                        day.total += totalDe(dte);
                      day.count += 1;
      }
    }
                      return out;
  }, [dtes]);

  const max = Math.max(...days.map((d) => d.total), 1);
  const semana = days.reduce((a, d) => a + d.total, 0);
  const totalDocsSemana = days.reduce((a, d) => a + d.count, 0);
  const promedio = totalDocsSemana > 0 ? semana / totalDocsSemana : 0;

                      return (
                      <div className="dte-surface p-5 sm:p-6 flex flex-col justify-between h-full">
                          <div className="flex flex-wrap items-start justify-between gap-4">
                            <div>
                              <div className="flex items-center gap-2">
                                  <span className="text-[11px] font-bold uppercase tracking-[0.09em] text-primary font-mono">
                                    Rendimiento 7 días
                                  </span>
                                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-600 dark:text-emerald-400">
                                      <TrendingUp className="size-3" />
                                      DTE Emitidos
                                    </span>
                                  </div>
                                  <div className="mt-2 flex items-baseline gap-3 flex-wrap">
                                    <p className="text-2xl sm:text-[30px] font-extrabold font-mono text-foreground tracking-tight tabular-nums leading-none">
                                      {usd.format(semana)}
                                    </p>
                                    <span className="text-xs font-mono text-muted-foreground">
                                      Ticket prom. <strong className="text-foreground">{usd.format(promedio)}</strong>
                                    </span>
                                  </div>
                              </div>

                              <div className="flex items-center gap-2">
                                <span className="rounded-lg border border-border bg-muted/60 px-2.5 py-1 font-mono text-xs font-semibold tabular-nums text-foreground">
                                  {totalDocsSemana} {totalDocsSemana === 1 ? "DTE" : "DTEs"}
                                </span>
                              </div>
                            </div>

                            <div className="mt-6 flex items-stretch gap-3 pt-5 border-t border-border/70">
                                <div className="hidden sm:flex flex-col justify-between pb-6 font-mono text-[10.5px] font-medium tabular-nums text-muted-foreground/80 text-right shrink-0 w-14">
                                  <span>{usd.format(max)}</span>
                                  <span>{usd.format(max / 2)}</span>
                                  <span>$0.00</span>
                                </div>

                                  <div className="relative flex flex-1 h-48 items-end gap-2 sm:gap-3.5">
                                    <div className="pointer-events-none absolute inset-x-0 top-0 bottom-6 flex flex-col justify-between">
                                      <div className="border-b border-dashed border-border/60" />
                                      <div className="border-b border-dashed border-border/60" />
                                      <div className="border-b border-border" />
                                    </div>

                                    {days.map((d, i) => {
                                      const pct = d.total > 0 ? Math.max((d.total / max) * 100, 12) : 6;
                                      const hoy = i === days.length - 1;
                                      return (
                                        <div
                                          key={d.key}
                                          className="group relative z-10 flex h-full flex-1 flex-col items-center justify-end gap-2"
                                        >
                                            <div className="absolute -top-10 opacity-0 group-hover:opacity-100 transition-all duration-150 pointer-events-none z-30 whitespace-nowrap rounded-lg border border-border bg-popover px-2.5 py-1 text-[11px] font-mono font-bold tabular-nums text-popover-foreground shadow-lg">
                                              {usd.format(d.total)} · {d.count} {d.count === 1 ? "doc" : "docs"}
                                            </div>
                                            <div
                                              className={cn(
                                                "w-full max-w-10 rounded-t-md transition-all duration-200",
                                                hoy
                                                    ? "bg-gradient-to-t from-primary to-primary/70 shadow-sm shadow-primary/25 ring-1 ring-primary/40"
                                                    : d.total > 0
                                                        ? "bg-slate-400/35 dark:bg-slate-600/45 group-hover:bg-primary/80"
                                                        : "bg-muted/80",
                                              )}
                                              style={{ height: `${pct}%` }}
                                            />
                                            <span
                                              className={cn(
                                                "font-mono text-[11px] capitalize tabular-nums",
                                                hoy ? "text-primary font-bold" : "text-muted-foreground font-medium",
                                              )}
                                            >
                                              {hoy ? "Hoy" : d.label}
                                            </span>
                                          </div>
                                          );
          })}
                                        </div>
      </div>
                                </div>
                                );
}

                                  function StatusPipeline({ dtes }: { dtes: DteFactura[] }) {
                                    const rows = [
                                      {
                                        label: "Procesados MH",
                                        count: dtes.filter((d) => esProcesado(d.estado)).length,
                                        color: "bg-emerald-500",
                                      },
                                      {
                                        label: "Firmados JWS",
                                        count: dtes.filter((d) => d.estado === "FIRMADO").length,
                                        color: "bg-sky-500",
                                      },
                                      {
                                        label: "Borradores",
                                        count: dtes.filter((d) => d.estado === "BORRADOR").length,
                                        color: "bg-amber-500",
                                      },
                                      {
                                        label: "Invalidados / Anulados",
                                        count: dtes.filter((d) =>
                                          ["INVALIDADO", "ANULADO", "RECHAZADO"].includes(d.estado),
                                        ).length,
                                        color: "bg-rose-500",
                                      },
                                    ];
                                    const total = Math.max(dtes.length, 1);

                                    return (
                                        <div className="dte-surface p-5 flex flex-col justify-between">
                                          <div>
                                            <div className="flex items-center justify-between">
                                                <span className="text-[11px] font-bold uppercase tracking-[0.09em] text-muted-foreground font-mono">
                                                  Pipeline DTE 2.0
                                                </span>
                                                <Link
                                                  to="/facturas"
                                                  className="font-mono text-[11px] font-semibold text-primary hover:underline"
                                                >
                                                  Ver todo →
                                                </Link>
                                            </div>

                                                <div className="mt-2.5 flex items-baseline gap-2">
                                                  <span className="text-2xl font-extrabold font-mono text-foreground tracking-tight tabular-nums leading-none">
                                                    {dtes.length}
                                                  </span>
                                                  <span className="text-xs text-muted-foreground">documentos totales</span>
                                                </div>

                                                  <div className="mt-4 flex h-2 gap-0.5 overflow-hidden rounded-full bg-muted">
                                                    {rows.map((r) => {
                                                      const pct = (r.count / total) * 100;
                                                      if (pct <= 0) return null;
                                                      return (
                                                        <div
                                                          key={r.label}
                                                          className={cn(r.color, "transition-all duration-300 first:rounded-l-full last:rounded-r-full")}
                                                          style={{ width: `${pct}%` }}
                                                          title={`${r.label}: ${r.count}`}
                                                        />
                                                      );
                                                    })}
                                                  </div>

                                                    <div className="mt-4 space-y-2">
                                                      {rows.map((r) => {
                                                        const share = dtes.length > 0 ? Math.round((r.count / total) * 100) : 0;
                                                        return (
                                                          <div
                                                            key={r.label}
                                                            className="flex items-center justify-between text-xs py-0.5"
                                                          >
                                                              <div className="flex items-center gap-2 text-foreground/90 font-medium">
                                                                <span className={cn("size-2 rounded-full shrink-0", r.color)} />
                                                                <span>{r.label}</span>
                                                              </div>
                                                                <div className="flex items-center gap-2.5 font-mono tabular-nums">
                                                                  <span className="text-[11px] text-muted-foreground">{share}%</span>
                                                                  <span className="font-bold text-foreground w-6 text-right">{r.count}</span>
                                                                </div>
                                                              </div>
                                                              );
          })}
                                                            </div>
                                                          </div>
    </div>
                                                    );
}

                                                        function QuickActionsPanel() {
  const actions = [
                                                        {
                                                          href: "/facturas/nueva",
                                                        title: "Emitir Factura",
                                                        hint: "DTE-01 rápido",
                                                        icon: FilePlus2,
                                                        tone: "text-primary bg-primary/10 border-primary/20",
    },
                                                        {
                                                          href: "/clientes",
                                                        title: "Clientes",
                                                        hint: "DUI / NIT / NRC",
                                                        icon: Users2,
                                                        tone: "text-sky-600 dark:text-sky-400 bg-sky-500/10 border-sky-500/20",
    },
                                                        {
                                                          href: "/productos",
                                                        title: "Catálogo",
                                                        hint: "Repuestos y taller",
                                                        icon: Package,
                                                        tone: "text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20",
    },
                                                        {
                                                          href: "/configuracion",
                                                        title: "Certificado .p12",
                                                        hint: "Firma JWS & MH",
                                                        icon: ShieldCheck,
                                                        tone: "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
    },
                                                        ];

                                                        return (
                                                        <div className="dte-surface p-5">
                                                          <div className="flex items-center justify-between mb-3.5">
                                                            <span className="text-[11px] font-bold uppercase tracking-[0.09em] text-muted-foreground font-mono">
                                                              Accesos Directos
                                                            </span>
                                                            <span className="font-mono text-[10px] text-muted-foreground">PROEXPRESS</span>
                                                          </div>

                                                          <div className="grid grid-cols-2 gap-2.5">
                                                            {actions.map((item) => {
                                                              const Icon = item.icon;
                                                              return (
                                                                <Link
                                                                  key={item.href}
                                                                  to={item.href}
                                                                  className="group flex flex-col justify-between rounded-xl border border-border bg-muted/35 p-3 transition-all hover:bg-muted/75 hover:border-foreground/20 hover:-translate-y-0.5"
                                                                >
                                                                  <div className="flex items-center justify-between">
                                                                    <span className={cn("flex size-7 items-center justify-center rounded-lg border", item.tone)}>
                                                                      <Icon className="size-3.5 stroke-[2.2]" />
                                                                    </span>
                                                                    <ArrowUpRight className="size-3.5 text-muted-foreground/40 group-hover:text-foreground transition-colors" />
                                                                  </div>
                                                                  <div className="mt-2.5">
                                                                    <p className="text-xs font-bold text-foreground truncate">{item.title}</p>
                                                                    <p className="text-[10.5px] text-muted-foreground truncate">{item.hint}</p>
                                                                  </div>
                                                                </Link>
                                                              );
                                                            })}
                                                          </div>
                                                        </div>
                                                        );
}

                                                        const FILTERS = [
                                                        {id: "TODOS", label: "Todos" },
                                                        {id: "TRANSMITIDO", label: "Procesados" },
                                                        {id: "FIRMADO", label: "Firmados" },
                                                        {id: "BORRADOR", label: "Borradores" },
                                                        ];

                                                        export default function DashboardPage() {
  const auth = useAuth();
                                                        const {startActionLoader} = useActionLoader();
                                                        const userName = auth.status === "authenticated" ? auth.user?.name : null;
                                                        const [filter, setFilter] = useState<string>("TODOS");
                                                          const [copiedId, setCopiedId] = useState<string | null>(null);

                                                          const {data: dtes = [], isLoading: loadingDtes } = useQuery({
                                                            queryKey: ["facturas"],
    queryFn: () => fetchDtes(),
  });

                                                          const {data: clientes = [] } = useQuery({
                                                            queryKey: ["clientes"],
    queryFn: () => fetchClientes(),
  });

                                                          const {data: productos = [] } = useQuery({
                                                            queryKey: ["productos"],
    queryFn: () => fetchProductos(),
  });

                                                          const {data: emisor } = useQuery({
                                                            queryKey: ["emisor"],
                                                          queryFn: fetchEmisor,
  });

  const fechaLarga = useMemo(() => {
    return new Intl.DateTimeFormat("es-SV", {
                                                            timeZone: "America/El_Salvador",
                                                          weekday: "long",
                                                          year: "numeric",
                                                          month: "long",
                                                          day: "numeric",
    }).format(new Date());
  }, []);

  const totalFacturado = useMemo(() => {
    return dtes
      .filter((d) => esEmitido(d.estado))
      .reduce((acc, d) => acc + totalDe(d), 0);
  }, [dtes]);

  const totalIva = useMemo(() => {
    return dtes
      .filter((d) => esEmitido(d.estado))
      .reduce((acc, d) => {
        const resumenIva = parseFloat(String(d.resumen?.totalIva ?? 0));
        return acc + (!isNaN(resumenIva) && resumenIva > 0 ? resumenIva : totalDe(d) * 0.13);
      }, 0);
  }, [dtes]);

  const hoyTotal = useMemo(() => {
    const hoyStr = fechaSV(0);
                                                          return dtes
      .filter((d) => d.fecEmi === hoyStr && esEmitido(d.estado))
      .reduce((acc, d) => acc + totalDe(d), 0);
  }, [dtes]);

  const hoyCount = useMemo(() => {
    const hoyStr = fechaSV(0);
    return dtes.filter((d) => d.fecEmi === hoyStr && esEmitido(d.estado)).length;
  }, [dtes]);

  const sparkValues = useMemo(() => {
    return Array.from({length: 7 }, (_, i) => {
      const key = fechaSV(6 - i);
                                                          return dtes
        .filter((d) => d.fecEmi === key && esEmitido(d.estado))
        .reduce((acc, d) => acc + totalDe(d), 0);
    });
  }, [dtes]);

                                                          const borradores = useMemo(
    () => dtes.filter((d) => d.estado === "BORRADOR").length,
                                                          [dtes],
                                                          );

                                                          const firmadosSinTransmitir = useMemo(
    () => dtes.filter((d) => d.estado === "FIRMADO").length,
                                                          [dtes],
                                                          );

  const lista = dtes.filter((d) =>
                                                          filter === "TODOS"
                                                          ? true
                                                          : filter === "TRANSMITIDO"
                                                          ? esProcesado(d.estado)
                                                          : d.estado === filter,
                                                          );

                                                          const isConfigComplete = Boolean(
                                                          emisor?.nit && emisor?.mhCredentialsSet && emisor?.certificateUploaded,
                                                          );

  const handleCopyControl = (control: string, id: string, e: React.MouseEvent) => {
                                                            e.preventDefault();
                                                          e.stopPropagation();
                                                          navigator.clipboard.writeText(control);
                                                          setCopiedId(id);
                                                          toast.success("Número de control copiado");
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleQuickPdf = async (id: string, control: string, e: React.MouseEvent) => {
                                                            e.preventDefault();
                                                          e.stopPropagation();
                                                          const stop = startActionLoader("Generando PDF oficial DTE…");
                                                          try {
                                                            await downloadDtePdf(id, control);
                                                          toast.success("PDF descargado");
    } catch (err: unknown) {
                                                            toast.error(formatDteApiError(err));
    } finally {
                                                            stop();
    }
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

                                                          return (
                                                          <div className="space-y-6">
                                                              {/* ── EXECUTIVE UNBOXED HEADER (Linear / Stripe Style) ── */}
                                                              <header className="flex flex-col gap-4 pb-5 border-b border-border/80 sm:flex-row sm:items-end sm:justify-between">
                                                                <div className="min-w-0 space-y-1.5">
                                                                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                                                                    <span
                                                                      className={cn(
                                                                        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                                                                        emisor?.ambiente === "01"
                                                                          ? "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-400"
                                                                          : "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
                                                                      )}
                                                                    >
                                                                      <span
                                                                        className={cn(
                                                                          "size-1.5 rounded-full animate-pulse",
                                                                          emisor?.ambiente === "01" ? "bg-rose-500" : "bg-emerald-500",
                                                                        )}
                                                                      />
                                                                      {emisor?.ambiente === "01" ? "MH Producción 01 · DTE 2.0" : "MH Sandbox 00 · DTE 2.0"}
                                                                    </span>
                                                                    <span className="text-muted-foreground capitalize">{fechaLarga}</span>
                                                                  </div>

                                                                      <h1 className="text-2xl sm:text-[30px] font-extrabold tracking-tight text-foreground leading-tight">
                                                                        {saludo()}
                                                                        {userName ? `, ${userName}` : ""}
                                                                      </h1>

                                                                          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                                                            <span className="font-semibold text-foreground/90">
                                                                              Pro Express · Taller Automotriz
                                                                            </span>
                                                                            {emisor?.nit ? (
                                                                              <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px]">
                                                                                NIT {emisor.nit}
                                                                              </span>
            ) : null}
                                                                          {emisor?.nrc ? (
                                                                            <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px]">
                                                                              NRC {emisor.nrc}
                                                                            </span>
                                                                          ) : null}
                                                                        </div>
                                                                    </div>

                                                                    <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
                                                                      <Link
                                                                        to="/taller"
                                                                        className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-xs sm:text-[13px] font-semibold text-foreground transition-all hover:bg-muted hover:border-foreground/20 cursor-pointer shadow-2xs"
                                                                      >
                                                                        <CarFront className="size-4 text-primary" />
                                                                        Taller / Citas
                                                                      </Link>
                                                                      <Link
                                                                        to="/facturas"
                                                                        className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-xs sm:text-[13px] font-semibold text-foreground transition-all hover:bg-muted hover:border-foreground/20 cursor-pointer shadow-2xs"
                                                                      >
                                                                        <Receipt className="size-4 text-muted-foreground" />
                                                                        Ver facturas
                                                                      </Link>
                                                                      <Link
                                                                        to="/facturas/nueva"
                                                                        className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-600 via-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white px-5 text-xs sm:text-[13px] font-bold transition-all shadow-md shadow-red-600/20 cursor-pointer active:scale-[0.98]"
                                                                      >
                                                                        <Plus className="size-4 stroke-[2.5]" />
                                                                        Nueva factura
                                                                        <kbd className="hidden sm:inline-flex items-center rounded bg-black/25 px-1.5 py-0.5 text-[10px] font-mono font-medium text-white/90">
                                                                          Ctrl N
                                                                        </kbd>
                                                                      </Link>
                                                                    </div>
                                                                  </header>

                                                                    {/* Setup readiness callout only when incomplete */ }
      {!isConfigComplete && (
                                                                    <Link
                                                                      to="/configuracion"
                                                                      className="group flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/[0.07] px-4 py-3.5 text-xs transition-colors hover:border-amber-500/50 cursor-pointer"
                                                                    >
                                                                      <div className="flex items-center gap-3 min-w-0">
                                                                        <div className="flex size-8 items-center justify-center rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400 shrink-0">
                                                                          <Settings2 className="size-4 stroke-[2.2]" />
                                                                        </div>
                                                                          <div className="min-w-0">
                                                                            <p className="font-bold text-foreground">Habilitación DTE 2.0 pendiente</p>
                                                                            <p className="text-muted-foreground truncate">
                                                                              Completa emisor, credenciales API MH y certificado .p12 para firma oficial.
                                                                            </p>
                                                                          </div>
                                                                        </div>
                                                                        <span className="inline-flex items-center gap-1 font-bold text-amber-600 dark:text-amber-400 shrink-0">
                                                                          Ir a configuración
                                                                          <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                                                                        </span>
                                                                    </Link>
                                                                  )}

                                                                  {/* ── 4 EXECUTIVE KPI CARDS ── */}
                                                                  <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                                                                      <KpiCard
          label="Facturado total"
                                                                      value={usd.format(totalFacturado)}
                                                                      hint={`IVA 13%: ${usd.format(totalIva)}`}
                                                                      icon={Wallet}
                                                                      accent="primary"
                                                                      sparkline={sparkValues}
                                                                      href="/facturas"
                                                                    />
                                                                      <KpiCard
          label="Ventas de hoy"
                                                                      value={usd.format(hoyTotal)}
                                                                      hint={
                                                                        hoyCount > 0
                                                                          ? `${hoyCount} ${hoyCount === 1 ? "comprobante emitido" : "comprobantes emitidos"} hoy`
                                                                          : "Sin emisiones en la jornada actual"
                                                                      }
                                                                      icon={CalendarDays}
                                                                      accent="emerald"
                                                                      badge={hoyCount > 0 ? `${hoyCount} hoy` : "Jornada"}
                                                                      href="/facturas"
                                                                    />
        <KpiCard
                                                                      label="En flujo / Pendientes"
                                                                      value={borradores + firmadosSinTransmitir}
                                                                      hint={`${borradores} borradores · ${firmadosSinTransmitir} por transmitir`}
                                                                      icon={Clock}
                                                                      accent="amber"
                                                                      badge={borradores + firmadosSinTransmitir > 0 ? "Acción" : "Al día"}
                                                                      href="/facturas"
                                                                    />
        <KpiCard
                                                                      label="Catálogo y Clientes"
                                                                      value={productos.length}
                                                                      hint={`${clientes.length} ${clientes.length === 1 ? "cliente registrado" : "clientes registrados"}`}
                                                                      icon={Layers}
                                                                      accent="blue"
                                                                      badge={`${clientes.length} clientes`}
                                                                      href="/productos"
                                                                    />
                                                                  </section>

                                                                    {/* ── BENTO ANALYTICS: CHART (2/3) + PIPELINE & QUICK ACTIONS (1/3) ── */}
                                                                    <section className="grid gap-5 lg:grid-cols-3 items-stretch">
                                                                      <div className="lg:col-span-2">
                                                                        <RevenueChart dtes={dtes} />
                                                                      </div>
                                                                      <div className="flex flex-col gap-5">
                                                                        <StatusPipeline dtes={dtes} />
                                                                        <QuickActionsPanel />
                                                                      </div>
                                                                    </section>

                                                                    {/* ── RECENT DOCUMENTS TABLE ── */}
                                                                    <section className="dte-surface overflow-hidden">
                                                                      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between border-b border-border">
                                                                        <div className="flex items-center gap-3">
                                                                          <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary border border-primary/20">
                                                                            <Receipt className="size-4 stroke-[2]" />
                                                                          </div>
                                                                          <div>
                                                                            <div className="flex items-center gap-2">
                                                                              <h2 className="text-sm font-bold text-foreground">
                                                                                Actividad Reciente
                                                                              </h2>
                                                                              <span className="rounded-md border border-border bg-muted/60 px-2 py-0.5 font-mono text-[11px] font-bold text-muted-foreground">
                                                                                {lista.length}
                                                                              </span>
                                                                            </div>
                                                                            <p className="text-xs text-muted-foreground">
                                                                              Últimos DTE generados con verificación del Ministerio de Hacienda
                                                                            </p>
                                                                          </div>
                                                                        </div>

                                                                        <div className="flex items-center justify-between gap-3 flex-wrap">
                                                                          <div className="dte-segment">
                                                                            {FILTERS.map((f) => (
                                                                              <button
                                                                                key={f.id}
                                                                                type="button"
                                                                                onClick={() => setFilter(f.id)}
                                                                                className={cn(
                                                                                  "h-7 rounded-md px-2.5 text-xs font-semibold transition-all cursor-pointer",
                                                                                  filter === f.id
                                                                                    ? "bg-card text-foreground shadow-xs font-bold"
                                                                                    : "text-muted-foreground hover:text-foreground",
                                                                                )}
                                                                              >
                                                                                {f.label}
                                                                              </button>
                                                                            ))}
                                                                          </div>
                                                                          <Link
                                                                            to="/facturas"
                                                                            className="inline-flex shrink-0 items-center gap-1.5 text-xs font-bold text-primary hover:underline cursor-pointer"
                                                                          >
                                                                            Explorar todas
                                                                            <ArrowRight className="size-3.5" />
                                                                          </Link>
                                                                        </div>
                                                                      </div>

                                                                      {loadingDtes ? (
                                                                        <div className="flex min-h-[220px] items-center justify-center p-12">
                                                                          <LoginBrandSpinner />
                                                                        </div>
                                                                      ) : lista.length === 0 ? (
                                                                            <div className="px-6 py-14 text-center">
                                                                              <div className="mx-auto flex size-11 items-center justify-center rounded-2xl bg-muted border border-border">
                                                                                <Receipt className="size-5 text-muted-foreground" />
                                                                              </div>
                                                                                <p className="mt-3.5 text-sm font-bold text-foreground">
                                                                                  Sin comprobantes en esta vista
                                                                                </p>
                                                                                <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">
                                                                                  Emite una nueva factura electrónica para visualizarla aquí con sello y trazabilidad DTE 2.0.
                                                                                </p>
                                                                                <Link
                                                                                  to="/facturas/nueva"
                                                                                  className="mt-4 inline-flex h-9 items-center gap-2 rounded-xl bg-primary hover:bg-primary/90 px-4 text-xs font-bold text-white transition-all cursor-pointer shadow-xs"
                                                                                >
                                                                                  <Plus className="size-4 stroke-[2.4]" />
                                                                                  Nueva factura
                                                                                </Link>
                                                                            </div>
                                                                            ) : (
                                                                            <div className="overflow-x-auto">
                                                                                <div className="hidden grid-cols-12 gap-4 dte-table-header px-5 py-2.5 text-[11px] font-bold uppercase tracking-[0.08em] lg:grid border-b border-border">
                                                                                  <div className="col-span-4">Receptor / Cliente</div>
                                                                                  <div className="col-span-3">Número de Control</div>
                                                                                  <div className="col-span-2">Fecha</div>
                                                                                  <div className="col-span-2">Estado</div>
                                                                                  <div className="col-span-1 text-right">Total</div>
                                                                                </div>

                                                                                <ul className="divide-y divide-border/60">
                                                                                  {lista.slice(0, 8).map((dte, idx) => {
                                                                                    const nombre = dte.receptor?.nombre || "Consumidor final";

                                                                                    return (
                                                                                      <li key={dte.id} className={cn(idx % 2 === 1 ? "bg-muted/[0.15]" : "")}>
                                                                                        <Link
                                                                                          to={`/facturas/${dte.id}`}
                                                                                          className="group dte-hover-row flex items-center gap-3 px-4 py-3.5 sm:px-5 lg:grid lg:grid-cols-12 lg:gap-4 transition-colors hover:bg-muted/40 cursor-pointer"
                                                                                        >
                                                                                          <div className="flex min-w-0 flex-1 items-center gap-3 lg:col-span-4">
                                                                                              <span className="flex size-8.5 shrink-0 items-center justify-center rounded-xl bg-muted/80 text-xs font-extrabold text-foreground border border-border group-hover:border-primary/40 group-hover:text-primary transition-all">
                                                                                                {initials(nombre)}
                                                                                              </span>
                                                                                              <div className="min-w-0">
                                                                                                  <p className="truncate text-[13px] font-bold text-foreground group-hover:text-primary transition-colors">
                                                                                                    {nombre}
                                                                                                  </p>
                                                                                                  <p className="truncate font-mono text-[11px] text-muted-foreground">
                                                                                                    {dte.receptor?.numDocumento || "Consumidor final"}
                                                                                                  </p>
                                                                                              </div>
                                                                                          </div>

                                                                                          <div className="hidden lg:col-span-3 lg:flex items-center gap-2">
                                                                                            <button
                                                                                              type="button"
                                                                                              onClick={(e) => handleCopyControl(dte.numeroControl, dte.id, e)}
                                                                                              className="font-mono text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors inline-flex items-center gap-1.5 truncate cursor-pointer rounded px-1.5 py-0.5 hover:bg-muted"
                                                                                              title="Copiar número de control"
                                                                                            >
                                                                                              <span className="truncate">{dte.numeroControl}</span>
                                                                                              {copiedId === dte.id ? (
                                                                                                <Check className="size-3 text-emerald-500 shrink-0" />
                                                                                              ) : (
                                                                                                <Copy className="size-3 opacity-0 group-hover:opacity-70 transition-opacity shrink-0" />
                                                                                              )}
                                                                                            </button>
                                                                                          </div>

                                                                                          <div className="hidden lg:col-span-2 lg:block font-mono text-xs text-muted-foreground">
                                                                                            <span className="font-semibold text-foreground/85">{dte.fecEmi}</span>
                                                                                            <span className="ml-1.5 opacity-60">
                                                                                              {dte.horEmi?.slice(0, 5)}
                                                                                            </span>
                                                                                          </div>

                                                                                          <div className="lg:col-span-2">
                                                                                            {renderEstadoChip(dte.estado)}
                                                                                          </div>

                                                                                            <div className="lg:col-span-1 flex items-center justify-end gap-2">
                                                                                              {dte.estado !== "BORRADOR" && (
                                                                                                <button
                                                                                                  type="button"
                                                                                                  onClick={(e) => void handleQuickPdf(dte.id, dte.numeroControl, e)}
                                                                                                  className="hidden xl:flex size-7 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground opacity-0 group-hover:opacity-100 transition-all cursor-pointer"
                                                                                                  title="Descargar PDF"
                                                                                                >
                                                                                                  <Download className="size-3.5" />
                                                                                                </button>
                                                                                              )}
                                                                                              <span className="font-mono text-[13px] font-extrabold text-foreground tabular-nums">
                                                                                                {usd.format(totalDe(dte))}
                                                                                              </span>
                                                                                            </div>
                                                                                        </Link>
                                                                                      </li>
                                                                                    );
                                                                                  })}
                                                                                </ul>
                                                                              </div>
        )}
                                                                            </section>
                                                                          </div>
                                                                          );
}
