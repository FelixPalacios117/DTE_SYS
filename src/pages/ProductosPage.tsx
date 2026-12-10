import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  fetchProductos,
  deleteProducto,
  ajustarStockProducto,
} from "@/lib/api/productos";
import type { Producto } from "@/lib/api/types";
import { ProductoDialog } from "@/components/productos/producto-dialog";
import { CAT_011_TIPOS_ITEM, getUnidadMedidaLabel } from "@/lib/catalogs/mh";
import { LoginBrandSpinner } from "@/components/login/login-brand-spinner";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  Package,
  Plus,
  Search,
  Pencil,
  Trash2,
  Tag,
  Wrench,
  X,
  AlertCircle,
  Boxes,
  RefreshCw,
  LayoutGrid,
  List,
  Receipt,
} from "lucide-react";

type CatalogoVista = "TARJETAS" | "LISTA";

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
});

function precioDesdeProducto(prod: Producto): number | null {
  const base = Number(prod.precioUni) || 0;
  const variantes = (prod.variantes ?? [])
    .map((v) => Number(v.precioUni) || 0)
    .filter((p) => p > 0);
  const candidatos = [base, ...variantes].filter((p) => p > 0);
  if (candidatos.length === 0) return null;
  return Math.min(...candidatos);
}

function tipoLabel(tipo: string) {
  if (tipo === "1") {
    return {
      label: "Inventario / Repuesto",
      shortLabel: "Inventario",
      icon: Package,
      tone: "text-primary bg-primary/10 border-primary/25",
      leftBorder: "border-l-primary",
    };
  }
  if (tipo === "2") {
    return {
      label: "Servicio / Mano de obra",
      shortLabel: "Servicio",
      icon: Wrench,
      tone: "text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/25",
      leftBorder: "border-l-amber-500",
    };
  }
  const cat = CAT_011_TIPOS_ITEM.find((i) => String(i.codigo) === String(tipo));
  return {
    label: cat?.valores ?? "Otro",
    shortLabel: cat?.valores ?? "Otro",
    icon: Tag,
    tone: "text-muted-foreground bg-muted border-border",
    leftBorder: "border-l-border",
  };
}

export default function ProductosPage() {
  const queryClient = useQueryClient();
  const [vista, setVista] = useState<CatalogoVista>("TARJETAS");
  const [search, setSearch] = useState("");
  const [filtroTipo, setFiltroTipo] = useState<string>("TODOS");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [productoAEditar, setProductoAEditar] = useState<Producto | null>(null);

  const {
    data: productos = [],
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ["productos", search],
    queryFn: () => fetchProductos(search),
  });

  const productosFiltrados = useMemo(() => {
    if (filtroTipo === "TODOS") return productos;
    return productos.filter((p) => p.tipoItem === filtroTipo);
  }, [productos, filtroTipo]);

  const inventarioItems = useMemo(
    () => productosFiltrados.filter((p) => p.tipoItem === "1"),
    [productosFiltrados],
  );
  const serviciosItems = useMemo(
    () => productosFiltrados.filter((p) => p.tipoItem === "2"),
    [productosFiltrados],
  );
  const otrosItems = useMemo(
    () => productosFiltrados.filter((p) => p.tipoItem !== "1" && p.tipoItem !== "2"),
    [productosFiltrados],
  );

  const deleteMutation = useMutation({
    mutationFn: deleteProducto,
    onSuccess: () => {
      toast.success("Ítem eliminado del catálogo exitosamente");
      queryClient.invalidateQueries({ queryKey: ["productos"] });
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : "Error al eliminar ítem");
    },
  });

  const stockMutation = useMutation({
    mutationFn: ({ id, cantidad }: { id: string; cantidad: number }) =>
      ajustarStockProducto(id, cantidad),
    onSuccess: (updated) => {
      toast.success(
        `Stock actualizado: ${updated.nombre || updated.descripcion} (${updated.existencia ?? 0})`,
      );
      queryClient.invalidateQueries({ queryKey: ["productos"] });
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : "Error al ajustar stock");
    },
  });

  const openNuevo = () => {
    setProductoAEditar(null);
    setDialogOpen(true);
  };

  const openEditar = (prod: Producto) => {
    setProductoAEditar(prod);
    setDialogOpen(true);
  };

  const countBienes = productos.filter((p) => p.tipoItem === "1").length;
  const countServicios = productos.filter((p) => p.tipoItem === "2").length;
  const countStockBajo = productos.filter(
    (p) =>
      p.tipoItem === "1" &&
      p.controlaStock &&
      Number(p.existencia ?? 0) <= Number(p.stockMinimo ?? 0),
  ).length;

  const filterTabs = [
    { id: "TODOS", label: "Todos", count: productos.length },
    { id: "1", label: "Inventario", count: countBienes },
    { id: "2", label: "Servicios", count: countServicios },
  ];

  const renderCard = (prod: Producto) => {
    const tipo = tipoLabel(prod.tipoItem);
    const TipoIcon = tipo.icon;
    const precio = usd.format(
      typeof prod.precioUni === "number"
        ? prod.precioUni
        : parseFloat(String(prod.precioUni)) || 0,
    );
    const tieneIva = prod.tributos?.includes("20");

    return (
      <article
        key={prod.id}
        className={cn(
          "taller-order-card justify-between border-l-[3px]",
          tipo.leftBorder,
        )}
      >
        <div className="space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 space-y-1">
              {prod.codigo ? (
                <span className="taller-placa-badge text-muted-foreground">
                  {prod.codigo}
                </span>
              ) : null}
              <h3 className="text-sm font-semibold text-foreground leading-snug line-clamp-1">
                {prod.nombre || prod.descripcion}
              </h3>
              {prod.nombre && prod.descripcion && prod.nombre !== prod.descripcion && (
                <p className="text-[11px] text-muted-foreground line-clamp-2 leading-relaxed">
                  {prod.descripcion}
                </p>
              )}
            </div>
            <span
              className={cn(
                "inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold",
                tipo.tone,
              )}
            >
              <TipoIcon className="size-3" />
              {tipo.shortLabel}
            </span>
          </div>

          <div className="flex items-baseline justify-between gap-2 pt-0.5">
            <span className="font-mono text-lg font-extrabold text-foreground tabular-nums">
              {prod.variantes && prod.variantes.length > 0 ? (
                (() => {
                  const desde = precioDesdeProducto(prod);
                  return desde != null ? (
                    <>
                      <span className="text-[10.5px] font-normal text-muted-foreground mr-1">
                        Desde
                      </span>
                      {usd.format(desde)}
                    </>
                  ) : (
                    precio
                  );
                })()
              ) : (
                precio
              )}
            </span>
            <span className="text-[11px] text-muted-foreground">
              {prod.costoCompra != null && Number(prod.costoCompra) > 0 && (
                <span className="font-mono mr-1.5">
                  Costo {usd.format(Number(prod.costoCompra))} ·
                </span>
              )}
              {getUnidadMedidaLabel(prod.uniMedida)} ·{" "}
              <span
                className={
                  tieneIva
                    ? "text-emerald-600 dark:text-emerald-400 font-medium"
                    : ""
                }
              >
                {tieneIva ? "IVA 13%" : "Exento"}
              </span>
            </span>
          </div>

          {prod.variantes && prod.variantes.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-0.5">
              {prod.variantes.slice(0, 3).map((v, i) => (
                <span
                  key={v.id ?? i}
                  className="inline-flex items-center gap-1 rounded-md border border-border/70 bg-muted/40 px-1.5 py-0.5 text-[10px] text-foreground/90"
                  title={
                    [
                      v.marcasCompatibles?.join(", "),
                      v.modelosCompatibles,
                    ]
                      .filter(Boolean)
                      .join(" · ") || v.etiqueta
                  }
                >
                  <span className="truncate max-w-[9rem] font-medium">
                    {v.etiqueta}
                  </span>
                  <span className="font-mono font-bold text-primary">
                    {usd.format(Number(v.precioUni) || 0)}
                  </span>
                </span>
              ))}
              {prod.variantes.length > 3 && (
                <span className="text-[10px] text-muted-foreground self-center px-1">
                  +{prod.variantes.length - 3} más
                </span>
              )}
            </div>
          )}

          {prod.tipoItem === "1" && prod.controlaStock && (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-border/60 bg-muted/30 px-2.5 py-1.5 text-[11px]">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <span
                  className={cn(
                    "size-1.5 rounded-full",
                    Number(prod.existencia ?? 0) <= 0
                      ? "bg-rose-500"
                      : Number(prod.existencia ?? 0) <= Number(prod.stockMinimo ?? 0)
                        ? "bg-amber-500"
                        : "bg-emerald-500",
                  )}
                />
                <span className="text-muted-foreground">Stock:</span>
                <strong
                  className={cn(
                    "font-mono tabular-nums",
                    Number(prod.existencia ?? 0) <= 0
                      ? "text-rose-600 dark:text-rose-400"
                      : Number(prod.existencia ?? 0) <= Number(prod.stockMinimo ?? 0)
                        ? "text-amber-600 dark:text-amber-400"
                        : "text-foreground",
                  )}
                >
                  {Number(prod.existencia ?? 0)}
                </strong>
                {Number(prod.existencia ?? 0) <= 0 && (
                  <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400">
                    (Agotado)
                  </span>
                )}
              </span>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={stockMutation.isPending || Number(prod.existencia ?? 0) <= 0}
                  onClick={() => stockMutation.mutate({ id: prod.id, cantidad: -1 })}
                  className="h-5.5 px-1.5 rounded border border-border bg-card font-mono text-[10px] font-bold hover:bg-muted cursor-pointer disabled:opacity-40"
                  title="Descontar 1 unidad"
                >
                  -1
                </button>
                <button
                  type="button"
                  disabled={stockMutation.isPending}
                  onClick={() => stockMutation.mutate({ id: prod.id, cantidad: 1 })}
                  className="h-5.5 px-1.5 rounded border border-border bg-card font-mono text-[10px] font-bold hover:bg-muted cursor-pointer disabled:opacity-40"
                  title="Agregar 1 unidad"
                >
                  +1
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 pt-1 border-t border-border/40">
          <Link
            to="/facturas/nueva"
            className="inline-flex h-7.5 items-center gap-1 rounded-lg bg-primary/12 px-2.5 text-[11px] font-bold text-primary hover:bg-primary hover:text-primary-foreground transition-colors"
          >
            <Receipt className="size-3" />
            Facturar
          </Link>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => openEditar(prod)}
              className="inline-flex h-7.5 items-center gap-1 rounded-lg border border-border bg-card px-2.5 text-[11px] font-semibold text-foreground hover:bg-muted cursor-pointer"
            >
              <Pencil className="size-3" />
              Editar
            </button>
            <button
              type="button"
              disabled={deleteMutation.isPending}
              onClick={() => {
                if (confirm(`¿Eliminar "${prod.descripcion}" del catálogo?`)) {
                  deleteMutation.mutate(prod.id);
                }
              }}
              className="size-7.5 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-destructive/10 hover:text-destructive cursor-pointer disabled:opacity-50"
              title="Eliminar ítem"
            >
              <Trash2 className="size-3.5" />
            </button>
          </div>
        </div>
      </article>
    );
  };

  const renderListPanel = (items: Producto[]) => (
    <div className="taller-soft-panel overflow-hidden">
      <div className="hidden grid-cols-12 gap-4 border-b border-border/60 bg-muted/25 px-4 py-2.5 text-[10px] font-bold uppercase tracking-[0.08em] text-muted-foreground lg:grid">
        <div className="col-span-5">Descripción</div>
        <div className="col-span-2">Código SKU</div>
        <div className="col-span-2">Tipo</div>
        <div className="col-span-2 text-right">Precio Unit.</div>
        <div className="col-span-1 text-right">Acciones</div>
      </div>

      <ul className="divide-y divide-border/50">
        {items.map((prod) => {
          const tipo = tipoLabel(prod.tipoItem);
          const TipoIcon = tipo.icon;
          const precio = usd.format(
            typeof prod.precioUni === "number"
              ? prod.precioUni
              : parseFloat(String(prod.precioUni)) || 0,
          );
          const tieneIva = prod.tributos?.includes("20");

          return (
            <li
              key={prod.id}
              className="group hover:bg-muted/35 transition-colors"
            >
              {/* Mobile */}
              <div className="flex items-start justify-between gap-3 p-3.5 lg:hidden">
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    {prod.codigo ? (
                      <span className="taller-placa-badge text-muted-foreground">
                        {prod.codigo}
                      </span>
                    ) : null}
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold",
                        tipo.tone,
                      )}
                    >
                      {tipo.shortLabel}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-foreground truncate">
                    {prod.nombre || prod.descripcion}
                  </p>
                  <p className="text-[11px] text-muted-foreground truncate">
                    {prod.nombre && prod.descripcion && prod.nombre !== prod.descripcion
                      ? `${prod.descripcion} · `
                      : ""}
                    {getUnidadMedidaLabel(prod.uniMedida)} ·{" "}
                    {tieneIva ? "IVA 13%" : "Exento"}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-2 shrink-0">
                  <span className="font-mono text-xs font-bold text-foreground tabular-nums">
                    {precio}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditar(prod)}
                      className="size-7 rounded-lg border border-border bg-card flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
                      title="Editar"
                    >
                      <Pencil className="size-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm(`¿Eliminar "${prod.descripcion}"?`)) {
                          deleteMutation.mutate(prod.id);
                        }
                      }}
                      disabled={deleteMutation.isPending}
                      className="size-7 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-destructive/10 hover:text-destructive cursor-pointer"
                      title="Eliminar"
                    >
                      <Trash2 className="size-3" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Desktop */}
              <div className="hidden grid-cols-12 items-center gap-4 px-4 py-2.5 lg:grid">
                <div className="col-span-5 flex min-w-0 items-center gap-2.5">
                  <span
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-lg border",
                      tipo.tone,
                    )}
                  >
                    <TipoIcon className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-foreground group-hover:text-primary transition-colors">
                      {prod.nombre || prod.descripcion}
                    </p>
                    <p className="truncate text-[10.5px] text-muted-foreground">
                      {prod.nombre && prod.descripcion && prod.nombre !== prod.descripcion
                        ? `${prod.descripcion} · `
                        : ""}
                      {getUnidadMedidaLabel(prod.uniMedida)} ·{" "}
                      {tieneIva ? "IVA 13%" : "Exento"}
                    </p>
                  </div>
                </div>

                <div className="col-span-2">
                  {prod.codigo ? (
                    <span className="taller-placa-badge text-foreground/85">
                      {prod.codigo}
                    </span>
                  ) : (
                    <span className="text-[11px] text-muted-foreground/60">—</span>
                  )}
                </div>

                <div className="col-span-2">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold",
                      tipo.tone,
                    )}
                  >
                    <TipoIcon className="size-3" />
                    {tipo.shortLabel}
                  </span>
                </div>

                <div className="col-span-2 text-right font-mono tabular-nums">
                  <span className="text-xs font-bold text-foreground block">
                    {precio}
                  </span>
                  {prod.costoCompra != null && Number(prod.costoCompra) > 0 && (
                    <span className="text-[10px] text-muted-foreground block">
                      Costo {usd.format(Number(prod.costoCompra))}
                    </span>
                  )}
                </div>

                <div className="col-span-1 flex items-center justify-end gap-1">
                  <button
                    type="button"
                    onClick={() => openEditar(prod)}
                    className="size-7.5 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                    title="Editar ítem"
                  >
                    <Pencil className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm(`¿Eliminar "${prod.descripcion}" del catálogo?`)) {
                        deleteMutation.mutate(prod.id);
                      }
                    }}
                    disabled={deleteMutation.isPending}
                    className="size-7.5 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-destructive/10 hover:text-destructive cursor-pointer disabled:opacity-50"
                    title="Eliminar ítem"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );

  const sections = [
    {
      key: "inventario",
      title: "Inventario · Repuestos e insumos",
      icon: Package,
      pillClass: "taller-stat-pill--primary",
      items: inventarioItems,
    },
    {
      key: "servicios",
      title: "Servicios · Mano de obra y taller",
      icon: Wrench,
      pillClass: "taller-stat-pill--amber",
      items: serviciosItems,
    },
    {
      key: "otros",
      title: "Otros ítems",
      icon: Tag,
      pillClass: "",
      items: otrosItems,
    },
  ].filter((sec) => sec.items.length > 0);

  return (
    <div className="taller-shell pb-6">
      {/* Top Bar alineada al diseño del Taller */}
      <div className="taller-top-bar flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="size-9 shrink-0 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 border border-primary/20 flex items-center justify-center text-primary shadow-sm">
            <Boxes className="size-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-primary/90">
              Gestión de Taller
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              <h1 className="text-[15px] font-bold text-foreground leading-tight tracking-tight">
                Inventario y Servicios
              </h1>
              <span className="taller-stat-pill taller-stat-pill--primary tabular-nums">
                {countBienes} repuesto{countBienes === 1 ? "" : "s"}
              </span>
              <span className="taller-stat-pill taller-stat-pill--amber tabular-nums">
                {countServicios} servicio{countServicios === 1 ? "" : "s"}
              </span>
              {countStockBajo > 0 && (
                <span className="taller-stat-pill border-rose-500/35 bg-rose-500/10 text-rose-600 dark:text-rose-400 tabular-nums">
                  {countStockBajo} stock bajo
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          <nav
            className="flex items-center taller-seg-control"
            aria-label="Vistas del catálogo"
          >
            {(
              [
                { id: "TARJETAS", label: "Tarjetas", icon: LayoutGrid },
                { id: "LISTA", label: "Lista", icon: List },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = vista === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  data-active={active}
                  onClick={() => setVista(tab.id)}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap transition-colors",
                    !active && "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Icon
                    className={cn(
                      "size-3.5 shrink-0",
                      active ? "text-primary" : "opacity-60",
                    )}
                  />
                  <span className="hidden sm:inline">{tab.label}</span>
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={openNuevo}
            className="taller-btn-primary inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-[11px] font-semibold text-primary-foreground hover:bg-primary/92 transition-colors shrink-0 cursor-pointer"
          >
            <Plus className="size-3.5" />
            Nuevo ítem
          </button>
        </div>
      </div>

      {/* Filtros y búsqueda */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="taller-seg-control inline-flex flex-wrap self-start">
          {filterTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              data-active={filtroTipo === t.id}
              onClick={() => setFiltroTipo(t.id)}
              className={cn(
                "taller-filter-chip rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer border border-transparent",
                filtroTipo !== t.id &&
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
              placeholder="Buscar por nombre, SKU o descripción"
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
            title="Actualizar inventario y servicios"
          >
            <RefreshCw className={cn("size-3.5", isFetching && "animate-spin")} />
          </button>
        </div>
      </div>

      {isError && (
        <div className="taller-soft-panel border-rose-500/30 px-4 py-3 flex flex-col gap-2 text-xs text-rose-700 dark:text-rose-300 sm:flex-row sm:items-center sm:justify-between">
          <span className="flex items-center gap-2">
            <AlertCircle className="size-4 shrink-0" />
            {error instanceof Error
              ? error.message
              : "No se pudo cargar el inventario y servicios."}
          </span>
          <button
            type="button"
            onClick={() => void refetch()}
            disabled={isFetching}
            className="h-7.5 px-3 rounded-lg border border-rose-500/30 text-[11px] font-semibold hover:bg-rose-500/10 cursor-pointer self-start sm:self-auto"
          >
            Reintentar
          </button>
        </div>
      )}

      {/* Contenido separado por Inventario / Servicios */}
      {isLoading ? (
        <div className="taller-soft-panel flex min-h-[240px] items-center justify-center">
          <LoginBrandSpinner />
        </div>
      ) : productosFiltrados.length === 0 ? (
        <div className="taller-soft-panel p-10 text-center space-y-3">
          <Package className="size-10 mx-auto text-muted-foreground/50" />
          <p className="text-sm font-bold text-foreground">
            {search ? "No se encontraron ítems" : "Sin inventario ni servicios"}
          </p>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">
            {search
              ? `No hay repuestos o servicios que coincidan con "${search}".`
              : "Registra repuestos, lubricantes y servicios de mano de obra homologados bajo CAT-011 para usarlos en el taller y facturación."}
          </p>
          {!search && (
            <button
              type="button"
              onClick={openNuevo}
              className="taller-btn-primary inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-[11px] font-semibold text-primary-foreground cursor-pointer"
            >
              <Plus className="size-3.5" />
              Crear primer ítem
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {sections.map((section) => {
            const SecIcon = section.icon;
            return (
              <section key={section.key} className="space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <SecIcon className="size-3.5 text-muted-foreground" />
                    <h2 className="text-xs font-bold uppercase tracking-[0.08em] text-foreground/90">
                      {section.title}
                    </h2>
                  </div>
                  <span
                    className={cn(
                      "taller-stat-pill tabular-nums",
                      section.pillClass,
                    )}
                  >
                    {section.items.length}
                  </span>
                </div>

                {vista === "TARJETAS" ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {section.items.map(renderCard)}
                  </div>
                ) : (
                  renderListPanel(section.items)
                )}
              </section>
            );
          })}
        </div>
      )}

      <ProductoDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        productoAEditar={productoAEditar}
      />
    </div>
  );
}
