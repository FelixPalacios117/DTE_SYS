import { useState, useEffect, Suspense } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/lib/auth/auth-context";
import { toast } from "sonner";
import {
  Loader2,
  Mail,
  Lock,
  ArrowRight,
  Eye,
  EyeOff,
  Zap,
  HelpCircle,
  FileCheck2,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { ProExpressWordmark } from "@/components/ui/pro-express-wordmark";
import { SupernovaWaveField } from "@/components/ui/supernova-wave-field";
import { LoginBrandSpinner } from "@/components/login/login-brand-spinner";
import { useLoginSplash } from "@/components/login/use-login-splash";

const BRAND_FEATURES = [
  {
    icon: FileCheck2,
    label: "Emisión y firma digital RS512 homologada MH",
  },
  {
    icon: Zap,
    label: "Transmisión directa en tiempo real < 1.2s",
  },
  {
    icon: CheckCircle2,
    label: "Formatos oficiales DTE 01, 03 y 05 certificados",
  },
] as const;

function BrandPanel() {
  return (
    <div className="relative z-10 hidden min-h-screen lg:flex lg:flex-col lg:justify-between px-10 xl:px-14 py-12 text-foreground select-none">
      <div className="w-full max-w-lg">
        <ProExpressWordmark size="hero" align="left" />

        <p className="mt-6 text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Ministerio de Hacienda · DTE 2.0
        </p>

        <h1 className="mt-3 text-[clamp(1.75rem,2.5vw,2.35rem)] font-semibold tracking-tight leading-snug text-foreground">
          Facturación electrónica
          <span className="text-primary"> para tu taller</span>
        </h1>

        <p className="mt-3 text-sm text-muted-foreground max-w-md leading-relaxed">
          Emisión, firma RS512 y transmisión al MH desde un solo lugar.
        </p>
      </div>

      {/* Middle Section: 3 feature chips */}
      <ul className="w-full max-w-md flex flex-col gap-2 my-8">
        {BRAND_FEATURES.map((feature) => {
          const Icon = feature.icon;
          return (
            <li
              key={feature.label}
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg border border-border bg-card/80 text-sm"
            >
              <div className="flex size-8 items-center justify-center rounded-md bg-muted text-primary shrink-0">
                <Icon className="size-4" />
              </div>
              <span className="text-muted-foreground leading-snug">{feature.label}</span>
            </li>
          );
        })}
      </ul>

      <footer className="flex items-center justify-between text-xs text-muted-foreground w-full max-w-md">
        <span>Pro Express SV · {new Date().getFullYear()}</span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-1.5 rounded-full bg-emerald-500" />
          MH disponible
        </span>
      </footer>
    </div>
  );
}

function MobileHeader() {
  return (
    <div className="px-4 sm:px-6 pt-[max(14px,env(safe-area-inset-top))] pb-3 flex items-center justify-between border-b border-border bg-background lg:hidden shrink-0 z-20">
      <div className="flex items-center gap-2.5 min-w-0">
        <ProExpressWordmark size="sm" align="left" />
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <ThemeToggle variant="icon" size="sm" />
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-medium text-muted-foreground border border-border bg-muted/50">
          DTE 2.0
        </span>
      </div>
    </div>
  );
}

function LoginForm() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const rawRedirect = searchParams.get("redirect") || "/";
  const isValidInternalRedirect =
    rawRedirect.startsWith("/") &&
    !rawRedirect.startsWith("//") &&
    !rawRedirect.startsWith("/login") &&
    !rawRedirect.startsWith("/registro");
  const redirectPath = isValidInternalRedirect ? rawRedirect : "/";
  const { status, login, register } = useAuth();
  const { splashVisible, extendSplash } = useLoginSplash();

  useEffect(() => {
    if (status === "authenticated" && !splashVisible) {
      navigate(redirectPath, { replace: true });
    }
  }, [status, splashVisible, navigate, redirectPath]);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const busy = loading || demoLoading;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      toast.error("Ingresa correo y contraseña");
      return;
    }

    setLoading(true);
    try {
      const result = await login({ email: cleanEmail, password });
      extendSplash();
      toast.success(
        result === "offline"
          ? "Sesión local sin conexión"
          : "Sesión iniciada correctamente",
      );
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Credenciales incorrectas",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = async () => {
    setDemoLoading(true);
    const demo = { email: "cajero@taller.sv", password: "Admin1234!" };
    try {
      try {
        await login(demo);
      } catch (err: unknown) {
        const s =
          err && typeof err === "object" && "status" in err
            ? (err as { status?: number }).status
            : undefined;
        if (s !== 401) throw err;
        await register({ name: "Cajero Principal", ...demo });
      }
      extendSplash();
      toast.success("Acceso concedido como usuario demo");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "No se pudo iniciar la sesión demo");
    } finally {
      setDemoLoading(false);
    }
  };

  if (
    splashVisible ||
    busy ||
    status === "loading" ||
    status === "authenticated"
  ) {
    return <FullScreenLoader />;
  }

  return (
    <div className="relative min-h-dvh w-full overflow-x-hidden overflow-y-auto lg:overflow-hidden lg:h-dvh bg-background text-foreground flex flex-col login-shell">
      <div className="pointer-events-none fixed inset-0 login-shell__backdrop" aria-hidden />
      <SupernovaWaveField className="z-[1]" density={1} />
      <div
        className="pointer-events-none fixed inset-0 z-[2] login-grid opacity-100 dark:opacity-0 transition-opacity duration-300"
        aria-hidden
      />

      <MobileHeader />

      <div className="relative z-10 flex-1 flex flex-col lg:grid lg:grid-cols-[1.05fr_0.95fr] lg:h-full w-full lg:overflow-hidden">
        <BrandPanel />

        <div className="relative z-10 flex-1 flex flex-col justify-start lg:justify-center overflow-x-hidden px-4 sm:px-6 lg:px-10 py-4 sm:py-8 lg:py-6 border-l border-border/0 lg:border-border bg-muted/40 dark:bg-black/20 backdrop-blur-[2px]">
          <div className="relative w-full max-w-[400px] mx-auto dte-surface login-card-glow p-5 sm:p-6 space-y-4 pb-[max(20px,env(safe-area-inset-bottom))]">
            <div className="hidden lg:flex items-center justify-between pb-3 border-b border-border">
              <ProExpressWordmark size="xs" align="left" />
              <ThemeToggle variant="icon" size="sm" />
            </div>

            {/* Mobile Brand Banner */}
            <div className="flex lg:hidden justify-center pb-2 pt-0.5">
              <ProExpressWordmark size="md" align="center" />
            </div>

            {/* Greeting & subtitle */}
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Iniciar sesión
              </p>
              <h2 className="mt-1 text-xl font-semibold tracking-tight leading-tight">
                Bienvenido
              </h2>
              <p className="mt-1 text-sm text-muted-foreground leading-normal">
                Credenciales del facturador electrónico.
              </p>
            </div>

            <div className="space-y-3">
              <form onSubmit={handleSubmit} className="space-y-2">
                <div className="space-y-0.5">
                  <label className="text-[10.5px] font-semibold text-zinc-700">
                    Correo
                  </label>
                  <div className="relative flex items-center">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400">
                      <Mail className="size-4" />
                    </span>
                    <input
                      type="email"
                      inputMode="email"
                      autoCapitalize="none"
                      autoCorrect="off"
                      autoComplete="username"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="operador@taller.sv"
                      required
                      disabled={busy}
                      className="h-10 w-full rounded-lg border border-input bg-background pl-9.5 pr-3 text-sm text-foreground placeholder:text-muted-foreground outline-none transition-colors hover:border-border focus:border-ring focus:ring-2 focus:ring-ring/30"
                    />
                  </div>
                </div>

                <div className="space-y-0.5">
                  <label className="text-[10.5px] font-semibold text-zinc-700">
                    Contraseña
                  </label>
                  <div className="relative flex items-center">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400">
                      <Lock className="size-4" />
                    </span>
                    <input
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      autoCorrect="off"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      required
                      disabled={busy}
                      className="h-10 w-full rounded-lg border border-input bg-background pl-9.5 pr-10 text-sm text-foreground placeholder:text-muted-foreground outline-none transition-colors hover:border-border focus:border-ring focus:ring-2 focus:ring-ring/30"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 p-1.5 rounded-md active:scale-95 cursor-pointer"
                      aria-label={showPassword ? "Ocultar contraseña" : "Ver contraseña"}
                    >
                      {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs sm:text-[10.5px] text-zinc-500 pt-0.5">
                  <label className="flex items-center gap-1.5 cursor-pointer select-none py-0.5">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="size-3.5 rounded border-zinc-300 dark:border-white/20 accent-red-600 cursor-pointer"
                    />
                    <span>Recordar sesión</span>
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      toast.info("Acceso demo listo con 1 clic usando el botón inferior.")
                    }
                    className="text-red-600 dark:text-red-400 hover:underline inline-flex items-center gap-1 cursor-pointer font-medium py-0.5"
                  >
                    <HelpCircle className="size-3" />
                    <span>¿Ayuda?</span>
                  </button>
                </div>

                {/* Primary Button */}
                <button
                  type="submit"
                  disabled={busy}
                  className="mt-2 flex h-10 w-full items-center justify-between rounded-lg bg-primary hover:bg-primary/90 px-4 text-sm font-medium text-primary-foreground transition-colors active:scale-[0.98] disabled:opacity-55 cursor-pointer group"
                >
                  <span>{loading ? "Ingresando…" : "Iniciar sesión"}</span>
                  {loading ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <ArrowRight className="size-4 transition-transform duration-150 group-hover:translate-x-1" />
                  )}
                </button>
              </form>

              {/* Fast-Track Demo Button */}
              <button
                type="button"
                onClick={handleDemo}
                disabled={busy}
                className="flex h-9 w-full items-center justify-between px-3 rounded-lg border border-border bg-muted/50 hover:bg-muted text-xs font-medium text-foreground transition-colors active:scale-[0.98] disabled:opacity-60 cursor-pointer"
              >
                <div className="flex items-center gap-1.5">
                  <Zap className="size-3 text-red-600 dark:text-red-400 fill-current" />
                  <span>Acceso rápido demo</span>
                </div>
                <span className="rounded bg-red-600/10 dark:bg-red-600/20 px-1.5 py-0.5 text-[9.5px] font-bold text-red-600 dark:text-red-400">
                  cajero@taller.sv
                </span>
              </button>
            </div>

            {/* Bottom Shield Divider */}
            <p className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground pt-1">
              <ShieldCheck className="size-3.5 text-emerald-600" />
              Acceso autorizado · DTE 2.0
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function FullScreenLoader() {
  return (
    <div className="login-shell relative flex min-h-dvh flex-col items-center justify-center overflow-hidden">
      <div className="pointer-events-none fixed inset-0 login-shell__backdrop" aria-hidden />
      <SupernovaWaveField className="z-[1]" density={0.65} performance="lite" />
      <div
        className="pointer-events-none fixed inset-0 z-[2] login-grid opacity-100 dark:opacity-0 transition-opacity duration-300"
        aria-hidden
      />

      <div className="relative z-10 flex w-full flex-col items-center px-6 text-center">
        <LoginBrandSpinner variant="hero" />
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<FullScreenLoader />}>
      <LoginForm />
    </Suspense>
  );
}
