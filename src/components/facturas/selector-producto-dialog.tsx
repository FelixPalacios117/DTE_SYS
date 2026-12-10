"use client";

import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchProductos } from "@/lib/api/productos";
import type { Producto } from "@/lib/api/types";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Search, Package, Wrench, Plus, Sparkles } from "lucide-react";
import { getUnidadMedidaLabel } from "@/lib/catalogs/mh";
import { LoginBrandSpinner } from "@/components/login/login-brand-spinner";

type SelectorProductoDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelectProducto: (producto: Producto) => void;
};

export function SelectorProductoDialog({
  open,
  onOpenChange,
  onSelectProducto,
}: SelectorProductoDialogProps) {
  const [search, setSearch] = useState("");
  const [categoria, setCategoria] = useState<"TODOS" | "1" | "2">("TODOS");
  const [prevOpen, setPrevOpen] = useState(open);

  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setSearch("");
      setCategoria("TODOS");
    }
  }

  const { data: productos = [], isLoading } = useQuery({
    queryKey: ["productos", search],
    queryFn: () => fetchProductos(search),
    enabled: open,
  });

  const productosFiltrados = useMemo(() => {
    if (categoria === "TODOS") return productos;
    return productos.filter((p) => p.tipoItem === categoria);
  }, [productos, categoria]);

  const formatPrecio = (precio: number | string) => {
    const num = typeof precio === "number" ? precio : parseFloat(String(precio)) || 0;
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
    }).format(!isNaN(num) ? num : 0);
  };

  const handleSelect = (prod: Producto) => {
    onSelectProducto(prod);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl max-h-[88dvh] flex flex-col p-6 rounded-2xl border border-border bg-card text-foreground shadow-xl">
        <DialogHeader className="pb-2">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-base font-bold flex items-center gap-2 text-foreground">
              <span className="flex size-7 items-center justify-center rounded-lg bg-primary/10 border border-primary/20 text-primary shadow-xs">
                <Sparkles className="size-4 text-primary" />
              </span>
              <span>Catálogo de Productos & Servicios</span>
            </DialogTitle>
            <span className="text-[10px] font-mono bg-primary/10 text-primary px-2.5 py-0.5 rounded-md border border-primary/20 font-semibold">
              {productosFiltrados.length} {productosFiltrados.length === 1 ? "ítem" : "ítems"}
            </span>
          </div>
          <DialogDescription className="text-xs text-muted-foreground">
            Haz clic en cualquier ítem para insertarlo automáticamente en tu factura.
          </DialogDescription>
        </DialogHeader>

        {/* Barra de Búsqueda y Filtros de Categoría */}
        <div className="space-y-2.5 my-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
            <Input
              type="search"
              placeholder="Buscar por código SKU o descripción…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 text-xs h-9.5 bg-zinc-50 dark:bg-input border-border/80 text-zinc-950 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary rounded-lg shadow-xs"
              autoFocus
            />
          </div>

          {/* Segmented Filter Pills */}
          <div className="flex items-center gap-1.5 p-1 rounded-lg bg-zinc-100 dark:bg-input border border-border/80 text-xs">
            <button
              type="button"
              onClick={() => setCategoria("TODOS")}
              className={`flex-1 py-1 px-2.5 rounded-md text-[11px] font-medium transition-all flex items-center justify-center gap-1.5 ${
                categoria === "TODOS"
                  ? "bg-primary text-white font-semibold shadow-xs"
                  : "text-muted-foreground hover:text-zinc-950 dark:hover:text-zinc-200 hover:bg-zinc-200/60 dark:hover:bg-zinc-800/50"
              }`}
            >
              <span>Todos</span>
              <span className="text-[9px] opacity-75 font-mono">({productos.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setCategoria("1")}
              className={`flex-1 py-1 px-2.5 rounded-md text-[11px] font-medium transition-all flex items-center justify-center gap-1.5 ${
                categoria === "1"
                  ? "bg-primary text-white font-semibold shadow-xs"
                  : "text-muted-foreground hover:text-zinc-950 dark:hover:text-zinc-200 hover:bg-zinc-200/60 dark:hover:bg-zinc-800/50"
              }`}
            >
              <Package className="size-3" />
              <span>Bienes</span>
              <span className="text-[9px] opacity-75 font-mono">
                ({productos.filter((p) => p.tipoItem === "1").length})
              </span>
            </button>
            <button
              type="button"
              onClick={() => setCategoria("2")}
              className={`flex-1 py-1 px-2.5 rounded-md text-[11px] font-medium transition-all flex items-center justify-center gap-1.5 ${
                categoria === "2"
                  ? "bg-primary text-white font-semibold shadow-xs"
                  : "text-muted-foreground hover:text-zinc-950 dark:hover:text-zinc-200 hover:bg-zinc-200/60 dark:hover:bg-zinc-800/50"
              }`}
            >
              <Wrench className="size-3" />
              <span>Servicios</span>
              <span className="text-[9px] opacity-75 font-mono">
                ({productos.filter((p) => p.tipoItem === "2").length})
              </span>
            </button>
          </div>
        </div>

        {/* Lista de Productos Scrolleable */}
        <div className="flex-1 overflow-y-auto space-y-2 py-2 pr-1 min-h-[220px] max-h-[380px] scrollbar-thin">
          {isLoading && (
            <div className="flex flex-col items-center justify-center py-12">
              <LoginBrandSpinner />
            </div>
          )}

          {!isLoading && productosFiltrados.length === 0 && (
            <div className="text-center py-12 text-muted-foreground space-y-2">
              <Package className="size-9 mx-auto opacity-30 text-zinc-400" />
              <p className="text-xs text-foreground font-medium">
                {search
                  ? `No hay coincidencias para "${search}".`
                  : "No hay productos o servicios registrados en esta categoría."}
              </p>
              <p className="text-[11px] text-zinc-500">
                Puedes registrar nuevos ítems desde el módulo Catálogo.
              </p>
            </div>
          )}

          {!isLoading &&
            productosFiltrados.map((prod) => (
              <div
                key={prod.id}
                className="rounded-2xl border border-border bg-zinc-50/70 dark:bg-muted p-3.5 space-y-2.5 shadow-xs transition-all hover:border-primary/40"
              >
                <div
                  onClick={() => handleSelect(prod)}
                  className="group flex items-center justify-between cursor-pointer"
                >
                  <div className="space-y-1 flex-1 min-w-0 pr-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-xs text-zinc-900 dark:text-zinc-100 group-hover:text-primary transition-colors truncate">
                        {prod.nombre || prod.descripcion}
                      </span>
                      <Badge
                        variant="outline"
                        className="text-[9.5px] px-1.5 py-0 shrink-0 font-mono bg-zinc-100 dark:bg-card/80 text-zinc-700 dark:text-primary border-border/80"
                      >
                        {prod.tipoItem === "1" ? (
                          <Package className="size-2.5 mr-1 inline text-primary dark:text-primary" />
                        ) : (
                          <Wrench className="size-2.5 mr-1 inline text-amber-500 dark:text-amber-400" />
                        )}
                        {prod.codigo ? `SKU: ${prod.codigo}` : prod.tipoItem === "2" ? "Servicio" : "Sin SKU"}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                      <span>{getUnidadMedidaLabel(prod.uniMedida)}</span>
                      <span>•</span>
                      <span className={prod.tributos?.includes("20") ? "text-emerald-600 dark:text-emerald-400 font-medium" : "text-muted-foreground"}>
                        {prod.tributos?.includes("20") ? "IVA 13% Incluido" : "Sin IVA"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <div className="text-right">
                      <span className="font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                        {formatPrecio(prod.precioUni)}
                      </span>
                      <span className="block text-[9.5px] text-zinc-500 font-mono">base</span>
                    </div>
                    <Button
                      size="icon-sm"
                      variant="outline"
                      className="size-7.5 rounded-lg border-primary/30 bg-primary/10 text-primary group-hover:bg-primary group-hover:text-white group-hover:border-primary transition-all shrink-0"
                      title="Añadir precio base"
                    >
                      <Plus className="size-3.5 stroke-[2.5]" />
                    </Button>
                  </div>
                </div>

                {prod.variantes && prod.variantes.length > 0 && (
                  <div className="pt-2 border-t border-border/60 flex flex-wrap gap-1.5">
                    {prod.variantes.map((v, idx) => (
                      <button
                        key={v.id ?? idx}
                        type="button"
                        onClick={() =>
                          handleSelect({
                            ...prod,
                            precioUni: Number(v.precioUni),
                            nombre: `${prod.nombre || prod.descripcion} (${v.etiqueta})`,
                            descripcion: `${prod.descripcion} — ${v.etiqueta}${
                              v.marcasCompatibles?.length
                                ? ` [${v.marcasCompatibles.join(", ")}]`
                                : ""
                            }`,
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1 text-[11px] hover:border-primary/50 hover:bg-primary/8 transition-colors cursor-pointer"
                      >
                        <span className="font-semibold text-foreground">
                          {v.etiqueta}
                        </span>
                        {v.marcasCompatibles && v.marcasCompatibles.length > 0 && (
                          <span className="text-[10px] text-muted-foreground">
                            ({v.marcasCompatibles.join(", ")})
                          </span>
                        )}
                        <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                          {formatPrecio(v.precioUni)}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
        </div>

        {/* Footer con atajos de teclado y ayuda */}
        <div className="pt-2 border-t border-border/80 flex items-center justify-between text-[11px] text-muted-foreground">
          <span>Selecciona un ítem para cargarlo directamente</span>
          <kbd className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-card border border-border text-[10px] font-mono text-foreground">
            ESC
          </kbd>
        </div>
      </DialogContent>
    </Dialog>
  );
}
