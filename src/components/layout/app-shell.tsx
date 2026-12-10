"use client";

import { Link } from "react-router-dom";
import { useNavigate, useLocation } from "react-router-dom";
import { useState, useEffect, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchEmisor } from "@/lib/api/emisor";
import {
  LayoutDashboard,
  Receipt,
  Users2,
  Boxes,
  Sliders,
  LogOut,
  Plus,
  Search,
  PanelLeftClose,
  PanelLeft,
  ShieldCheck,
  CarFront,
  Calculator,
} from "lucide-react";
import { useAuth } from "@/lib/auth/auth-context";
import { usePendingHref } from "@/components/layout/navigation-progress";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { CommandPalette } from "@/components/layout/command-palette";
import { ProExpressWordmark } from "@/components/ui/pro-express-wordmark";
import { cn } from "@/lib/utils";
import { purgeLegacyNormativaV1Storage } from "@/lib/storage/purge-legacy-normativa-v1";

type AppShellProps = { children: ReactNode };

interface NavItemDef {
  href: string;
  label: string;
  shortLabel: string;
  icon: typeof LayoutDashboard;
  badge?: string;
}

interface NavSectionDef {
  title: string;
  items: NavItemDef[];
}

const NAV_SECTIONS: NavSectionDef[] = [
  {
    title: "Operaciones",
    items: [
      { href: "/", label: "Inicio", shortLabel: "Inicio", icon: LayoutDashboard },
      { href: "/taller", label: "Taller / Citas", shortLabel: "Taller", icon: CarFront },
      { href: "/facturas", label: "Facturas", shortLabel: "Facturas", icon: Receipt, badge: "MH" },
    ],
  },
  {
    title: "Gestión",
    items: [
      { href: "/clientes", label: "Clientes", shortLabel: "Clientes", icon: Users2 },
      { href: "/productos", label: "Inventario y Servicios", shortLabel: "Inventario", icon: Boxes },
      { href: "/calculadora", label: "Calculadora", shortLabel: "Calculadora", icon: Calculator },
    ],
  },
  {
    title: "Sistema",
    items: [
      { href: "/configuracion", label: "Ajustes", shortLabel: "Ajustes", icon: Sliders },
    ],
  },
];

const ALL_NAV_ITEMS = NAV_SECTIONS.flatMap((s) => s.items);

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  if (href === "/facturas") {
    return pathname.startsWith("/facturas") && pathname !== "/facturas/nueva";
  }
  return pathname.startsWith(href);
}

function currentTitle(pathname: string) {
  if (pathname === "/facturas/nueva") return "Nueva Factura";
  return ALL_NAV_ITEMS.find((n) => isActive(pathname, n.href))?.label ?? "DTE 2.0";
}

const SIDEBAR_STORAGE_KEY = "dte-sidebar-collapsed";

export function AppShell({ children }: AppShellProps) {
  const navigate = useNavigate();
  const { pathname: realPathname } = useLocation();
  const pathname = usePendingHref() ?? realPathname;
  const auth = useAuth();
  const user = auth.status === "authenticated" ? auth.user : null;
  const { data: emisor } = useQuery({
    queryKey: ["emisor"],
    queryFn: fetchEmisor,
    staleTime: 60_000,
    enabled: auth.status === "authenticated",
  });
  const isProd = emisor?.ambiente === "01";
  const [commandOpen, setCommandOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_STORAGE_KEY) === "true";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    purgeLegacyNormativaV1Storage();
  }, []);

  const toggleSidebar = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        toggleSidebar();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "n") {
        const target = e.target as HTMLElement | null;
        const isInput =
          target &&
          (target.tagName === "INPUT" ||
            target.tagName === "TEXTAREA" ||
            target.isContentEditable);
        if (!isInput) {
          e.preventDefault();
          navigate("/facturas/nueva");
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [navigate]);

  const initials = (() => {
    if (!user) return "PE";
    const source = user.name?.trim() || user.email;
    const parts = source.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return source.slice(0, 2).toUpperCase();
  })();

  const handleLogout = () => {
    auth.logout();
    navigate("/login", { replace: true });
  };

  const isNueva = pathname === "/facturas/nueva";

  return (
    <div className="app-workspace app-ambient flex h-dvh overflow-hidden bg-background text-foreground">
      {/* ── SIDEBAR: rail de navegación clásico ── */}
      <aside
        className={cn(
          "app-sidebar-rail relative z-30 hidden h-dvh shrink-0 flex-col border-r border-sidebar-border/90 md:flex print:hidden",
          "transition-[width] duration-300 ease-[cubic-bezier(0.4,0,0.2,1)]",
          collapsed ? "w-[4.25rem]" : "w-[13.5rem]",
        )}
        aria-label="Menú de navegación"
      >
        <div
          className={cn(
            "shrink-0 flex items-center",
            collapsed ? "flex-col gap-1.5 px-2.5 py-2.5" : "justify-between gap-2 px-4 py-2.5",
          )}
        >
          <Link
            to="/"
            className={cn(
              "flex min-w-0 items-center transition-opacity hover:opacity-90",
              collapsed ? "justify-center" : "flex-1 gap-2.5",
            )}
            title="Pro Express - Taller Automotriz"
          >
            {collapsed ? (
              <div className="flex size-9 items-center justify-center rounded-xl border border-border/80 bg-muted/50 font-black italic tracking-tighter text-xs text-foreground">
                <span>P</span>
                <span className="ml-0.5 text-primary">X</span>
              </div>
            ) : (
              <div className="min-w-0 flex-1">
                <ProExpressWordmark size="xs" align="left" />
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={toggleSidebar}
            className={cn(
              "flex size-8 shrink-0 items-center justify-center rounded-lg border border-border/70 bg-muted/30 text-muted-foreground transition-all",
              "hover:border-primary/30 hover:bg-primary/10 hover:text-primary cursor-pointer",
            )}
            title={collapsed ? "Mostrar menú (Ctrl+B)" : "Ocultar menú (Ctrl+B)"}
            aria-label={collapsed ? "Expandir barra lateral" : "Colapsar barra lateral"}
            aria-expanded={!collapsed}
          >
            {collapsed ? <PanelLeft className="size-4" /> : <PanelLeftClose className="size-4" />}
          </button>
        </div>

        <div className={cn("shrink-0 space-y-1.5", collapsed ? "px-2.5 pb-2" : "px-3 pb-2.5")}>
          {collapsed ? (
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="mx-auto flex size-9 items-center justify-center rounded-xl border border-border/70 bg-card text-muted-foreground hover:border-primary/25 hover:bg-primary/5 hover:text-primary cursor-pointer transition-colors"
              title="Buscar o comandos (Ctrl+K)"
              aria-label="Buscar"
            >
              <Search className="size-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="flex w-full items-center gap-2 h-8.5 px-2.5 rounded-xl border border-border/70 bg-muted/25 text-xs text-muted-foreground hover:border-primary/25 hover:bg-muted/50 hover:text-foreground transition-colors group cursor-pointer"
              title="Buscar o comandos (Ctrl+K)"
            >
              <Search className="size-3.5 shrink-0 text-muted-foreground group-hover:text-primary transition-colors" />
              <span className="truncate font-medium text-[11.5px]">Buscar…</span>
              <kbd className="ml-auto hidden lg:inline-flex rounded border border-border bg-background/70 px-1.5 py-0.5 font-mono text-[9px] font-bold text-muted-foreground">
                ⌃K
              </kbd>
            </button>
          )}

          <Link
            to="/facturas/nueva"
            title="Nueva factura (Ctrl+N)"
            className={cn(
              "flex items-center justify-center gap-2 rounded-xl border font-semibold",
              "border-primary/25 bg-primary/[0.07] text-primary",
              "transition-all hover:bg-primary/[0.12] hover:border-primary/35 active:scale-[0.99]",
              "dark:bg-primary/10 dark:hover:bg-primary/[0.16]",
              collapsed ? "mx-auto size-9" : "h-8.5 w-full px-3 text-[12.5px]",
              isNueva && "ring-1 ring-primary/35 border-primary/40 bg-primary/[0.12]",
            )}
          >
            <Plus className="size-4 stroke-[2.25]" />
            {!collapsed && (
              <>
                <span className="flex-1 text-left">Nueva factura</span>
                <kbd className="hidden rounded border border-border/80 bg-muted/60 px-1.5 py-0.5 font-mono text-[9px] text-muted-foreground lg:inline">
                  ⌃N
                </kbd>
              </>
            )}
          </Link>
        </div>

        <nav
          className={cn(
            "min-h-0 flex-1 overflow-y-auto overflow-x-hidden custom-scrollbar",
            collapsed ? "px-2 py-1" : "px-3 py-1",
          )}
          aria-label="Secciones"
        >
          <div className="space-y-2">
            {NAV_SECTIONS.map((section, sectionIndex) => (
              <div key={section.title} className="space-y-0.5">
                {sectionIndex > 0 && (
                  <div
                    className={cn(
                      "my-1.5 h-px bg-border/50",
                      collapsed ? "mx-auto w-6" : "mx-2",
                    )}
                    aria-hidden
                  />
                )}

                <ul className="space-y-0.5" role="list">
                  {section.items.map((item) => {
                    const Icon = item.icon;
                    const active = isActive(pathname, item.href);

                    return (
                      <li key={item.href}>
                        <Link
                          to={item.href}
                          title={collapsed ? item.label : undefined}
                          aria-current={active ? "page" : undefined}
                          className={cn(
                            "group/nav flex w-full items-center font-medium transition-colors duration-150",
                            collapsed
                              ? "mx-auto size-9 justify-center rounded-xl"
                              : "h-8.5 gap-2.5 rounded-lg pl-2 pr-2.5 text-[13px]",
                            active
                              ? collapsed
                                ? "bg-primary/10 text-primary"
                                : "sidebar-nav-active text-foreground font-semibold"
                              : "text-muted-foreground hover:bg-muted/55 hover:text-foreground",
                          )}
                        >
                          <Icon
                            className={cn(
                              "shrink-0 transition-colors",
                              collapsed ? "size-[19px]" : "size-[17px]",
                              active ? "text-primary" : "text-muted-foreground/80 group-hover/nav:text-foreground",
                            )}
                            strokeWidth={active ? 2.15 : 1.85}
                          />

                          {!collapsed && (
                            <>
                              <span className="min-w-0 flex-1 truncate">{item.label}</span>
                              {item.badge && (
                                <span
                                  className={cn(
                                    "rounded-md border px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wide",
                                    active
                                      ? "border-primary/20 bg-primary/10 text-primary"
                                      : "border-transparent bg-muted/50 text-muted-foreground",
                                  )}
                                >
                                  {item.badge}
                                </span>
                              )}
                            </>
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </nav>

        <div className={cn("mt-auto shrink-0 border-t border-border/40 pt-2", collapsed ? "px-2.5 pb-2" : "px-3 pb-2")}>
          {!collapsed ? (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-border/70 bg-muted/20 px-2.5 py-1.5 text-[11px]">
              <span className="flex items-center gap-1.5 font-semibold text-foreground">
                <ShieldCheck className={cn("size-3.5 shrink-0", isProd ? "text-rose-500" : "text-emerald-500")} />
                <span>MH 2.0</span>
                <span className="text-[10px] font-normal text-muted-foreground">· RS512</span>
              </span>
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md border px-1.5 py-0.5 font-mono text-[9.5px] font-bold uppercase",
                  isProd
                    ? "border-rose-500/30 bg-rose-500/10 text-rose-500"
                    : "border-emerald-500/30 bg-emerald-500/10 text-emerald-500",
                )}
              >
                <span
                  className={cn(
                    "size-1.5 rounded-full animate-pulse",
                    isProd ? "bg-rose-500" : "bg-emerald-500",
                  )}
                  aria-hidden
                />
                {isProd ? "01 · PROD" : "00 · TEST"}
              </span>
            </div>
          ) : (
            <div
              className="mx-auto flex size-10 items-center justify-center rounded-xl border border-border/70 bg-muted/25"
              title={isProd ? "MH · ambiente producción (01)" : "MH · ambiente pruebas (00)"}
            >
              <span className="relative flex items-center justify-center">
                <ShieldCheck className="size-4 text-muted-foreground" />
                <span
                  className={cn(
                    "absolute -right-0.5 -top-0.5 size-2 rounded-full ring-2 ring-sidebar",
                    isProd ? "bg-rose-500" : "bg-emerald-500",
                  )}
                />
              </span>
            </div>
          )}
        </div>

        <div className="mt-auto shrink-0 border-t border-border/50 p-3">
          {collapsed ? (
            <div className="flex flex-col items-center gap-2">
              <div
                className="flex size-9 items-center justify-center rounded-full bg-gradient-to-br from-primary/20 to-primary/5 border border-primary/25 text-[10px] font-extrabold text-primary shadow-sm"
                title={user?.name || user?.email || "Operador"}
              >
                {initials}
              </div>
              <ThemeToggle variant="icon" size="sm" />
              <button
                type="button"
                onClick={handleLogout}
                className="flex size-9 items-center justify-center rounded-lg border border-transparent text-muted-foreground hover:border-destructive/25 hover:bg-destructive/10 hover:text-destructive cursor-pointer transition-colors"
                title="Cerrar sesión"
              >
                <LogOut className="size-4" />
              </button>
            </div>
          ) : (
            <div className="sidebar-user-card rounded-xl border border-border/60 bg-gradient-to-b from-card to-muted/20 p-2.5 shadow-sm space-y-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary/22 to-primary/5 border border-primary/25 text-[11px] font-extrabold text-primary shadow-inner">
                  {initials}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12px] font-bold text-foreground leading-tight">
                    {user?.name || user?.email || "Operador"}
                  </p>
                  <span
                    className={cn(
                      "inline-flex mt-1 rounded-md border px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide",
                      (user?.role || "").toUpperCase() === "ADMIN"
                        ? "border-primary/25 bg-primary/10 text-primary"
                        : "border-border/60 bg-muted/40 text-muted-foreground",
                    )}
                  >
                    {(user?.role || "").toUpperCase() === "ADMIN"
                      ? "Administrador"
                      : "Operador"}
                  </span>
                </div>
              </div>

              <ThemeToggle variant="sidebar" size="sm" />

              <button
                type="button"
                onClick={handleLogout}
                className="sidebar-logout-btn flex w-full items-center justify-center gap-1.5 rounded-lg border border-border/60 bg-background/50 px-2 py-1.5 text-[11px] font-semibold text-muted-foreground hover:border-destructive/35 hover:bg-destructive/10 hover:text-destructive cursor-pointer transition-colors"
                title="Cerrar sesión"
              >
                <LogOut className="size-3.5 shrink-0" />
                Salir
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* ── MAIN WORKSPACE CONTENT ── */}
      <div className="app-workspace-main flex h-dvh min-w-0 flex-1 flex-col overflow-y-auto bg-background">
        {/* Sticky Top Header (Mobile only) */}
        <header className="sticky top-0 z-20 border-b border-border bg-background/80 backdrop-blur-xl pt-[env(safe-area-inset-top)] md:hidden print:hidden transition-colors duration-200">
          <div className="flex h-13 items-center justify-between gap-3 px-4 sm:px-6">
            {/* Mobile / Collapsed Toggle & Brand */}
            <div className="flex min-w-0 items-center gap-2">
              <Link to="/" className="flex min-w-0 items-center gap-2 md:hidden">
                <ProExpressWordmark size="xs" align="left" />
              </Link>
              <p className="truncate text-sm font-semibold text-foreground md:hidden max-w-[42vw]">
                {currentTitle(pathname)}
              </p>

              {/* Desktop: menú + migas */}
              <div className="hidden min-w-0 items-center gap-2 md:flex">
                <button
                  type="button"
                  onClick={toggleSidebar}
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground shadow-2xs transition-all",
                    "hover:border-primary/30 hover:bg-primary/5 hover:text-primary cursor-pointer",
                    collapsed && "text-primary border-primary/25 bg-primary/10",
                  )}
                  title={collapsed ? "Mostrar menú (Ctrl+B)" : "Ocultar menú (Ctrl+B)"}
                  aria-label={collapsed ? "Expandir barra lateral" : "Colapsar barra lateral"}
                  aria-expanded={!collapsed}
                >
                  {collapsed ? (
                    <PanelLeft className="size-4" />
                  ) : (
                    <PanelLeftClose className="size-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Móvil: búsqueda y tema (en escritorio están en la barra lateral) */}
            <div className="ml-auto flex items-center gap-2 md:hidden">
              <button
                type="button"
                onClick={() => setCommandOpen(true)}
                className="flex size-8.5 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground hover:text-primary transition-colors cursor-pointer"
                aria-label="Buscar"
                title="Buscar (Ctrl+K)"
              >
                <Search className="size-4" />
              </button>
              <ThemeToggle variant="icon" size="sm" />
              <Link
                to="/facturas/nueva"
                className="inline-flex h-8.5 items-center gap-1.5 rounded-xl bg-primary hover:bg-primary/90 px-3 text-xs font-semibold text-primary-foreground shadow-xs transition-colors"
              >
                <Plus className="size-3.5 stroke-[2.5]" />
                Nueva
              </Link>
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="app-workspace-main flex-1 bg-background px-4 py-4 sm:px-6 sm:py-6 pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-8 print:p-0">
          <div key={realPathname} className="page-enter w-full">
            {children}
          </div>
        </main>
      </div>

      {/* ── MOBILE FLOATING DOCK (App Navigation on phones) ── */}
      <nav
        className="dock-floating fixed inset-x-3 bottom-[max(0.65rem,env(safe-area-inset-bottom))] z-50 mx-auto flex max-w-lg items-stretch gap-0.5 rounded-2xl border border-border bg-card/95 p-1 md:hidden print:hidden backdrop-blur-2xl shadow-lg"
        aria-label="Navegación móvil"
      >
        {ALL_NAV_ITEMS.slice(0, 4).map((item) => {
          const Icon = item.icon;
          const active = isActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              to={item.href}
              className={cn(
                "flex min-h-[48px] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl text-[10.5px] font-medium transition-colors",
                active
                  ? "bg-primary/10 text-primary font-semibold"
                  : "text-muted-foreground"
              )}
            >
              <Icon className="size-5" />
              <span>{item.shortLabel}</span>
            </Link>
          );
        })}
        <Link
          to="/configuracion"
          className={cn(
            "flex min-h-[48px] w-12 flex-col items-center justify-center rounded-xl text-[10.5px] font-medium transition-colors",
            pathname.startsWith("/configuracion")
              ? "bg-primary/10 text-primary font-semibold"
              : "text-muted-foreground"
          )}
        >
          <Sliders className="size-5" />
          <span>Ajustes</span>
        </Link>
      </nav>

      {/* Global Spotlight Command Palette (Ctrl+K / ⌘K) */}
      <CommandPalette open={commandOpen} onOpenChange={setCommandOpen} />
    </div>
  );
}
