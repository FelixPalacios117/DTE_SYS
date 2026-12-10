import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchEmisor, probarAutenticacionMh } from "@/lib/api/emisor";
import { formatMhError } from "@/lib/dte/mh-errors";
import { useAuth } from "@/lib/auth/auth-context";
import { EmisorForm } from "@/components/emisor/emisor-form";
import { MhCredentialsForm } from "@/components/emisor/mh-credentials-form";
import { CertificateUpload } from "@/components/emisor/certificate-upload";
import { UsersPanel } from "@/components/users/users-panel";
import { StatusChip } from "@/components/ui/status-chip";
import { LoginBrandSpinner } from "@/components/login/login-brand-spinner";
import { useActionLoader } from "@/components/layout/navigation-progress";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  Building2,
  Key,
  Award,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  ShieldCheck,
  Database,
  Server,
  Activity,
  Lock,
  Users,
} from "lucide-react";

export default function ConfiguracionPage() {
  const auth = useAuth();
  const userRole = auth.status === "authenticated" ? (auth.user?.role || "").toUpperCase() : "";
  const isAdmin = auth.status === "authenticated" && (userRole === "ADMIN" || userRole === "SUPERADMIN");
  const [verificando, setVerificando] = useState(false);
  const [activeTab, setActiveTab] = useState("datos");
  const { startActionLoader } = useActionLoader();

  const {
    data: emisor,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ["emisor"],
    queryFn: fetchEmisor,
  });

  const isEmisorSet = Boolean(emisor && emisor.nit);
  const isMhSet = Boolean(emisor?.mhCredentialsSet);
  const isCertSet = Boolean(emisor?.certificateUploaded);

  const isReadyForDte = isEmisorSet && isMhSet && isCertSet;
  const completedSteps = [isEmisorSet, isMhSet, isCertSet].filter(Boolean).length;
  const readinessPct = Math.round((completedSteps / 3) * 100);

  const handleTestMhConnection = async () => {
    if (!isAdmin) {
      toast.warning("Solo un administrador puede probar la conexión con el MH.");
      return;
    }
    if (!isMhSet) {
      toast.warning("Credenciales MH pendientes. Ingresa tu usuario y clave en la pestaña API MH.");
      return;
    }
    setVerificando(true);
    const stopLoader = startActionLoader("Autenticando contra el Ministerio de Hacienda…");
    try {
      const result = await probarAutenticacionMh();
      toast.success(result.message);
    } catch (err) {
      toast.error(formatMhError(err, "No se pudo autenticar con el Ministerio de Hacienda."));
    } finally {
      setVerificando(false);
      stopLoader();
    }
  };

  return (
    <div className="taller-shell pb-8">
      {/* Top Bar alineada al diseño de Taller, Catálogos y Facturas */}
      <div className="taller-top-bar flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="size-9 shrink-0 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 border border-primary/20 flex items-center justify-center text-primary shadow-sm">
            <ShieldCheck className="size-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-primary/90">
              Sistema · Parámetros Fiscales
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              <h1 className="text-[15px] font-bold text-foreground leading-tight tracking-tight">
                Ajustes DTE 2.0
              </h1>
              <span
                className={cn(
                  "taller-stat-pill tabular-nums",
                  emisor?.ambiente === "01"
                    ? "taller-stat-pill--amber"
                    : "taller-stat-pill--primary",
                )}
              >
                {emisor?.ambiente === "01" ? "PROD · 01" : "TEST · 00"}
              </span>
              <span
                className={cn(
                  "taller-stat-pill tabular-nums",
                  isReadyForDte
                    ? "taller-stat-pill--emerald"
                    : "taller-stat-pill--amber",
                )}
              >
                {isReadyForDte ? "Listo MH" : `${completedSteps}/3 pasos`}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <nav
            className="taller-seg-control flex items-center overflow-x-auto [scrollbar-width:none]"
            aria-label="Secciones de configuración"
          >
            {[
              {
                value: "datos",
                icon: Building2,
                title: "Emisor",
                done: isEmisorSet,
              },
              {
                value: "credenciales",
                icon: Key,
                title: "API MH",
                done: isMhSet,
              },
              {
                value: "certificado",
                icon: Award,
                title: "Firma .p12",
                done: isCertSet,
              },
              {
                value: "usuarios",
                icon: Users,
                title: "Usuarios",
                done: true,
              },
            ].map(({ value, icon: Icon, title, done }) => {
              const active = activeTab === value;
              return (
                <button
                  key={value}
                  type="button"
                  data-active={active}
                  onClick={() => setActiveTab(value)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap transition-colors",
                    !active && "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Icon
                    className={cn(
                      "size-3.5 shrink-0",
                      active ? "text-primary" : "opacity-60",
                    )}
                  />
                  <span>{title}</span>
                  <span
                    className={cn(
                      "size-1.5 rounded-full shrink-0",
                      done ? "bg-emerald-500" : "bg-amber-500",
                    )}
                    title={done ? "Configurado" : "Pendiente"}
                  />
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => void refetch()}
            disabled={isFetching}
            className="taller-refresh-btn size-8 shrink-0 flex items-center justify-center cursor-pointer disabled:opacity-50"
            title="Sincronizar configuración"
          >
            <RefreshCw className={cn("size-3.5", isFetching && "animate-spin")} />
          </button>
        </div>
      </div>

      {isError && (
        <div className="taller-soft-panel border-rose-500/30 px-4 py-3 flex flex-col gap-2 text-xs text-rose-700 dark:text-rose-300 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="size-4 shrink-0" />
            <span>
              {error instanceof Error
                ? error.message
                : "No se pudo sincronizar la información del emisor con la API."}
            </span>
          </div>
          <button
            type="button"
            className="h-7.5 px-3 rounded-lg border border-rose-500/30 text-[11px] font-semibold hover:bg-rose-500/10 cursor-pointer flex items-center gap-1.5 shrink-0 self-start sm:self-auto"
            onClick={() => void refetch()}
            disabled={isFetching}
          >
            {isFetching ? <LoginBrandSpinner variant="compact" /> : <RefreshCw className="size-3.5" />}
            <span>Reintentar</span>
          </button>
        </div>
      )}

      {/* ── MH READINESS STEPPER (3 Executive Progress Cards) ── */}
      <div className="taller-soft-panel overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 px-5 py-3 bg-muted/20">
          <div>
            <h2 className="text-xs font-bold text-foreground">Habilitación Ministerio de Hacienda</h2>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Haz clic en cualquier paso para ir directo a su configuración ({completedSteps} de 3 completados)
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-extrabold text-foreground">{readinessPct}%</span>
            <StatusChip
              label={isReadyForDte ? "Habilitado Oficial" : "Pendiente"}
              tone={isReadyForDte ? "success" : "warning"}
            />
          </div>
        </div>
        <div className="h-1 w-full bg-muted">
          <div
            className={cn(
              "h-full transition-all duration-500",
              isReadyForDte ? "bg-emerald-500" : "bg-primary",
            )}
            style={{ width: `${readinessPct}%` }}
          />
        </div>

        <div className="grid grid-cols-1 divide-y divide-border/60 sm:grid-cols-3 sm:divide-y-0 sm:divide-x">
          {[
            {
              tab: "datos",
              step: "01",
              done: isEmisorSet,
              title: isEmisorSet ? emisor?.nombre || "Emisor registrado" : "Perfil fiscal",
              hint: isEmisorSet ? `NIT ${emisor?.nit || ""} validado` : "NIT, NRC y dirección requeridos",
            },
            {
              tab: "credenciales",
              step: "02",
              done: isMhSet,
              title: isMhSet ? "API MH autenticada" : "Credenciales MH",
              hint: isMhSet ? "Usuario y clave configurados" : "Usuario y clave de API requeridos",
            },
            {
              tab: "certificado",
              step: "03",
              done: isCertSet,
              title: isCertSet ? "Certificado .p12 activo" : "Certificado de firma",
              hint: isCertSet ? "Firma JWS RS512 lista" : "Archivo .p12 y clave requeridos",
            },
          ].map((item) => (
            <button
              key={item.step}
              type="button"
              onClick={() => setActiveTab(item.tab)}
              className={cn(
                "px-5 py-3.5 text-left transition-colors hover:bg-muted/30 cursor-pointer",
                activeTab === item.tab && "bg-primary/[0.04]",
              )}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10.5px] font-bold text-muted-foreground tracking-wider">
                  PASO {item.step}
                </span>
                {item.done ? (
                  <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400 stroke-[2.2]" />
                ) : (
                  <span className="size-2 rounded-full bg-amber-500 animate-pulse" />
                )}
              </div>
              <p className="mt-1.5 truncate text-xs font-bold text-foreground">{item.title}</p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">{item.hint}</p>
            </button>
          ))}
        </div>
      </div>

      {/* ── SETTINGS TABS ── */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full space-y-4">

        <TabsContent value="datos" className="pt-1">
          <Card className="dte-surface accent-top-line">
            <CardHeader className="border-b border-border px-6 py-4.5 bg-muted/20">
              <CardTitle className="text-sm font-bold text-foreground">
                Datos del Emisor y Taller
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Información fiscal que aparecerá en el encabezado de todas tus facturas electrónicas.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6">
              {isLoading && !emisor ? (
                <div className="flex min-h-[220px] items-center justify-center py-8">
                  <LoginBrandSpinner />
                </div>
              ) : (
                <EmisorForm initialData={emisor ?? null} isLoading={isLoading} isAdmin={isAdmin} />
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="credenciales" className="pt-1">
          <Card className="dte-surface accent-top-line">
            <CardHeader className="border-b border-border px-6 py-4.5 bg-muted/20">
              <CardTitle className="text-sm font-bold text-foreground">
                Credenciales de Acceso al Ministerio de Hacienda
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Usuario del API y clave secreta para autenticación y transmisión directa en el ambiente configurado (pruebas o producción).
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6">
              {!isAdmin ? (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-800 dark:text-amber-200 flex items-center gap-2.5">
                  <Lock className="size-4 shrink-0" />
                  <span>
                    Solo un usuario <strong>Administrador</strong> puede modificar las credenciales de Hacienda o el ambiente de producción.
                  </span>
                </div>
              ) : (
                <MhCredentialsForm isConfigured={isMhSet} />
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="certificado" className="pt-1">
          <Card className="dte-surface accent-top-line">
            <CardHeader className="border-b border-border px-6 py-4.5 bg-muted/20">
              <CardTitle className="text-sm font-bold text-foreground">
                Certificado Digital de Firma Electrónica (.p12)
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Llave privada criptográfica necesaria para firmar los documentos con el estándar oficial JWS RS512.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6">
              {!isAdmin ? (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-800 dark:text-amber-200 flex items-center gap-2.5">
                  <Lock className="size-4 shrink-0" />
                  <span>
                    Solo un usuario <strong>Administrador</strong> puede cargar o reemplazar el certificado digital (.p12).
                  </span>
                </div>
              ) : (
                <CertificateUpload isUploaded={isCertSet} />
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="usuarios" className="pt-1">
          <Card className="dte-surface accent-top-line">
            <CardHeader className="border-b border-border px-6 py-4.5 bg-muted/20">
              <CardTitle className="text-sm font-bold text-foreground">
                Usuarios y Roles de Acceso
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Crea cuentas para operadores/cajeros o administradores y controla su acceso al sistema.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6">
              <UsersPanel isAdmin={isAdmin} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* ── SYSTEM TELEMETRY ── */}
      <div className="dte-surface p-6 space-y-5">
        <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20">
              <Activity className="size-4.5 stroke-[2.2]" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-foreground">Telemetría del Sistema</h3>
              <p className="text-xs text-muted-foreground">
                {emisor?.ambiente === "01" ? "Ambiente de producción (01)" : "Ambiente de pruebas (00)"} · Normativa oficial Ministerio de Hacienda DTE 2.0
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleTestMhConnection}
            disabled={verificando}
            className="h-9 px-4 inline-flex items-center gap-2 rounded-xl border border-border bg-card text-xs font-bold text-foreground hover:bg-muted hover:border-foreground/20 transition-all cursor-pointer shadow-2xs disabled:opacity-50"
          >
            {verificando ? (
              <LoginBrandSpinner variant="compact" />
            ) : (
              <ShieldCheck className="size-4 text-emerald-600 dark:text-emerald-400" />
            )}
            Probar conexión MH
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          {[
            { label: "Base de datos", value: "PostgreSQL 16.6", hint: "Puerto 5433", icon: Database },
            { label: "Servidor API", value: "NestJS v10", hint: "Puerto 3001", icon: Server },
            { label: "Criptografía", value: "JWS RS512", hint: "SHA-512 MH", icon: Lock },
            {
              label: "Ambiente DGII",
              value: emisor?.ambiente === "01" ? "Producción 01" : "Sandbox 00",
              hint: emisor?.ambiente === "01" ? "Producción MH" : "Pruebas MH",
              icon: ShieldCheck,
            },
          ].map(({ label, value, hint, icon: Icon }) => (
            <div
              key={label}
              className="rounded-xl border border-border bg-muted/40 p-4"
            >
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-[10.5px] font-bold uppercase tracking-wider font-mono">{label}</span>
                <Icon className="size-4 text-emerald-600 dark:text-emerald-400" />
              </div>
              <p className="mt-2 font-extrabold text-foreground font-mono text-xs sm:text-sm">{value}</p>
              <p className="text-[11px] text-muted-foreground font-mono">{hint}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
