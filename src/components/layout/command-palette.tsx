"use client";

import { useState, useMemo, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useTheme } from "next-themes";
import { useQuery } from "@tanstack/react-query";
import { fetchClientes } from "@/lib/api/clientes";
import { fetchProductos } from "@/lib/api/productos";
import { fetchDtes } from "@/lib/api/dte";
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";
import {
  Search,
  LayoutDashboard,
  Receipt,
  Users2,
  Boxes,
  Sliders,
  Plus,
  Moon,
  Sun,
  Package,
  User,
  CornerDownLeft,
  Sparkles,
  Zap,
  CarFront,
} from "lucide-react";

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface CommandItem {
  id: string;
  category: "ACCIONES" | "NAVEGACIÓN" | "CLIENTES" | "PRODUCTOS" | "FACTURAS";
  title: string;
  subtitle?: string;
  icon: typeof Search;
  badge?: string;
  shortcut?: string;
  perform: () => void;
}

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const listRef = useRef<HTMLDivElement | null>(null);

  // Queries para búsqueda en vivo
  const { data: clientes = [] } = useQuery({
    queryKey: ["clientes"],
    queryFn: () => fetchClientes(),
    enabled: open,
  });

  const { data: productos = [] } = useQuery({
    queryKey: ["productos"],
    queryFn: () => fetchProductos(),
    enabled: open,
  });

  const { data: facturas = [] } = useQuery({
    queryKey: ["facturas"],
    queryFn: () => fetchDtes(),
    enabled: open,
  });

  // Reset al abrir
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setQuery("");
      setSelectedIndex(0);
    }
  }

  // Lista de items dinámicos
  const items: CommandItem[] = useMemo(() => {
    const q = query.trim().toLowerCase();
    const result: CommandItem[] = [];

    // 1. ACCIONES RÁPIDAS
    const quickActions: CommandItem[] = [
      {
        id: "action-nueva-factura",
        category: "ACCIONES",
        title: "Emitir Nueva Factura DTE",
        subtitle: "Crear borrador y firmar electrónicamente con .p12",
        icon: Plus,
        shortcut: "Ctrl+N",
        badge: "DTE 2.0",
        perform: () => {
          onOpenChange(false);
          navigate("/facturas/nueva");
        },
      },
      {
        id: "action-nuevo-cliente",
        category: "ACCIONES",
        title: "Registrar Nuevo Cliente",
        subtitle: "Añadir cliente con DUI, NIT o NRC al directorio",
        icon: Users2,
        perform: () => {
          onOpenChange(false);
          navigate("/clientes");
        },
      },
      {
        id: "action-nuevo-producto",
        category: "ACCIONES",
        title: "Agregar Ítem al Catálogo",
        subtitle: "Crear nuevo repuesto, servicio o producto",
        icon: Boxes,
        perform: () => {
          onOpenChange(false);
          navigate("/productos");
        },
      },
      {
        id: "action-toggle-theme",
        category: "ACCIONES",
        title: `Cambiar a Modo ${theme === "dark" ? "Claro" : "Oscuro"}`,
        subtitle: "Alternar paleta visual entre Modo Claro y Oscuro",
        icon: theme === "dark" ? Sun : Moon,
        perform: () => {
          setTheme(theme === "dark" ? "light" : "dark");
          onOpenChange(false);
        },
      },
    ];

    // 2. NAVEGACIÓN
    const navigationItems: CommandItem[] = [
      {
        id: "nav-dashboard",
        category: "NAVEGACIÓN",
        title: "Inicio / Dashboard",
        subtitle: "Panel principal de métricas y gráficos de facturación",
        icon: LayoutDashboard,
        perform: () => {
          onOpenChange(false);
          navigate("/");
        },
      },
      {
        id: "nav-facturas",
        category: "NAVEGACIÓN",
        title: "Comprobantes y Facturas DTE",
        subtitle: "Historial de documentos emitidos, firmados y transmitidos",
        icon: Receipt,
        perform: () => {
          onOpenChange(false);
          navigate("/facturas");
        },
      },
      {
        id: "nav-taller",
        category: "NAVEGACIÓN",
        title: "Taller, Citas y Check List",
        subtitle: "Fichas de ingreso, vehículos, inspección y despacho",
        icon: CarFront,
        perform: () => {
          onOpenChange(false);
          navigate("/taller");
        },
      },
      {
        id: "nav-clientes",
        category: "NAVEGACIÓN",
        title: "Directorio de Clientes",
        subtitle: "Gestión de receptores tributarios y datos de contacto",
        icon: Users2,
        perform: () => {
          onOpenChange(false);
          navigate("/clientes");
        },
      },
      {
        id: "nav-productos",
        category: "NAVEGACIÓN",
        title: "Catálogo de Productos y Servicios",
        subtitle: "Gestión de precios, SKU y tributos aplicables",
        icon: Boxes,
        perform: () => {
          onOpenChange(false);
          navigate("/productos");
        },
      },
      {
        id: "nav-configuracion",
        category: "NAVEGACIÓN",
        title: "Ajustes DTE 2.0 & Hacienda",
        subtitle: "Datos del emisor, llaves de API MH y certificado .p12",
        icon: Sliders,
        badge: "MH",
        perform: () => {
          onOpenChange(false);
          navigate("/configuracion");
        },
      },
    ];

    // Si hay búsqueda, filtrar acciones y navegación
    if (q) {
      result.push(
        ...quickActions.filter(
          (a) =>
            a.title.toLowerCase().includes(q) ||
            a.subtitle?.toLowerCase().includes(q),
        ),
      );
      result.push(
        ...navigationItems.filter(
          (n) =>
            n.title.toLowerCase().includes(q) ||
            n.subtitle?.toLowerCase().includes(q),
        ),
      );

      // Búsqueda en Facturas
      const matchingFacturas = facturas
        .filter(
          (f) =>
            f.numeroControl?.toLowerCase().includes(q) ||
            f.codigoGeneracion?.toLowerCase().includes(q) ||
            f.receptor?.nombre?.toLowerCase().includes(q),
        )
        .slice(0, 4)
        .map(
          (f) =>
            ({
              id: `factura-${f.id}`,
              category: "FACTURAS" as const,
              title: f.receptor?.nombre || "Consumidor Final",
              subtitle: `${f.numeroControl} · $${Number(f.resumen?.totalPagar ?? f.totalPagar ?? 0).toFixed(2)} · ${f.estado}`,
              icon: Receipt,
              badge: f.estado,
              perform: () => {
                onOpenChange(false);
                navigate(`/facturas/${f.id}`);
              },
            }) satisfies CommandItem,
        );
      result.push(...matchingFacturas);

      // Búsqueda en Clientes
      const matchingClientes = clientes
        .filter(
          (c) =>
            c.nombre.toLowerCase().includes(q) ||
            c.numDocumento.toLowerCase().includes(q) ||
            c.correo?.toLowerCase().includes(q),
        )
        .slice(0, 4)
        .map(
          (c) =>
            ({
              id: `cliente-${c.id}`,
              category: "CLIENTES" as const,
              title: c.nombre,
              subtitle: `${c.numDocumento}${c.correo ? ` · ${c.correo}` : ""}`,
              icon: User,
              perform: () => {
                onOpenChange(false);
                navigate("/clientes");
              },
            }) satisfies CommandItem,
        );
      result.push(...matchingClientes);

      // Búsqueda en Productos
      const matchingProductos = productos
        .filter(
          (p) =>
            (p.nombre ?? "").toLowerCase().includes(q) ||
            p.descripcion.toLowerCase().includes(q) ||
            (p.codigo ?? "").toLowerCase().includes(q),
        )
        .slice(0, 4)
        .map(
          (p) =>
            ({
              id: `producto-${p.id}`,
              category: "PRODUCTOS" as const,
              title: p.nombre || p.descripcion,
              subtitle: `${p.codigo ? `SKU: ${p.codigo} · ` : ""}$${Number(p.precioUni).toFixed(2)}`,
              icon: Package,
              perform: () => {
                onOpenChange(false);
                navigate("/productos");
              },
            }) satisfies CommandItem,
        );
      result.push(...matchingProductos);
    } else {
      // Sin búsqueda: mostrar acciones y navegación completas
      result.push(...quickActions, ...navigationItems);
    }

    return result;
  }, [query, theme, navigate, onOpenChange, setTheme, facturas, clientes, productos]);

  // Selección segura
  const clampedIndex = Math.min(Math.max(0, selectedIndex), Math.max(0, items.length - 1));

  // Manejo de teclado
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % items.length);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + items.length) % items.length);
      } else if (e.key === "Enter" && items[clampedIndex]) {
        e.preventDefault();
        items[clampedIndex].perform();
      }
    },
    [items, clampedIndex],
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="sm:max-w-xl max-h-[85dvh] flex flex-col p-0 overflow-hidden rounded-2xl border border-border bg-popover shadow-2xl text-popover-foreground"
      >
        <h2 className="sr-only">Búsqueda rápida y paleta de comandos</h2>

        {/* Search Header */}
        <div className="relative flex items-center border-b border-border bg-muted/40 px-4 pt-3.5 pb-3">
          <Search className="size-5 text-primary shrink-0 mr-3" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Buscar comprobantes, clientes, catálogo o acciones… (o escribe para filtrar)"
            className="w-full bg-transparent text-sm sm:text-base font-medium text-foreground placeholder:text-muted-foreground focus:outline-none"
            autoFocus
          />
          <kbd className="hidden sm:inline-flex items-center gap-1 rounded-md border border-border bg-muted px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
            ESC
          </kbd>
        </div>

        {/* Results List */}
        <div
          ref={listRef}
          className="max-h-[380px] overflow-y-auto p-2 space-y-1 custom-scrollbar text-xs"
        >
          {items.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground space-y-2">
              <Sparkles className="size-8 mx-auto text-primary opacity-40 animate-pulse" />
              <p className="text-xs font-semibold text-foreground">
                No se encontraron resultados para &quot;{query}&quot;
              </p>
              <p className="text-[11px] text-muted-foreground">
                Prueba buscando por nombre de cliente, SKU, número de control o una acción.
              </p>
            </div>
          ) : (
            (() => {
              let currentCat = "";
              return items.map((item, idx) => {
                const isSelected = idx === clampedIndex;
                const showCat = item.category !== currentCat;
                if (showCat) currentCat = item.category;
                const Icon = item.icon;

                return (
                  <div key={item.id}>
                    {showCat && (
                      <div className="px-3 pt-2.5 pb-1 text-[9.5px] font-bold uppercase tracking-wider text-muted-foreground">
                        {item.category}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => item.perform()}
                      onMouseEnter={() => setSelectedIndex(idx)}
                      className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-lg text-left transition-colors cursor-pointer ${isSelected
                          ? "bg-primary/10 text-foreground"
                          : "text-muted-foreground hover:bg-muted/70"
                        }`}
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div
                          className={`size-8 rounded-lg flex items-center justify-center shrink-0 transition-transform ${isSelected
                              ? "bg-primary/15 text-primary scale-105"
                              : "bg-muted text-muted-foreground"
                            }`}
                        >
                          <Icon className="size-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p
                            className={`truncate text-xs font-semibold ${isSelected
                                ? "text-zinc-950 dark:text-white"
                                : "text-foreground"
                              }`}
                          >
                            {item.title}
                          </p>
                          {item.subtitle && (
                            <p className="truncate text-[10.5px] text-muted-foreground">
                              {item.subtitle}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {item.badge && (
                          <span className="font-mono text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-muted text-muted-foreground border border-border">
                            {item.badge}
                          </span>
                        )}
                        {item.shortcut && (
                          <kbd className="hidden sm:inline-flex font-mono text-[9.5px] font-semibold px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                            {item.shortcut}
                          </kbd>
                        )}
                        {isSelected && (
                          <CornerDownLeft className="size-3.5 text-primary" />
                        )}
                      </div>
                    </button>
                  </div>
                );
              });
            })()
          )}
        </div>

        {/* Command Palette Footer */}
        <div className="border-t border-border px-4 py-2.5 bg-muted/50 flex items-center justify-between text-[11px] text-muted-foreground">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded border border-border bg-card px-1 font-mono text-[10px]">
                ↑
              </kbd>
              <kbd className="rounded border border-border bg-card px-1 font-mono text-[10px]">
                ↓
              </kbd>
              <span>Navegar</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded border border-border bg-card px-1.5 font-mono text-[10px]">
                ↵
              </kbd>
              <span>Ejecutar</span>
            </span>
          </div>

          <div className="flex items-center gap-1 text-[10.5px] text-primary font-semibold">
            <Zap className="size-3 text-primary" />
            <span>Spotlight DTE Pro</span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
