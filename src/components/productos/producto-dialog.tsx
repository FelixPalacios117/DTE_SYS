"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { createProducto, updateProducto } from "@/lib/api/productos";
import type { Producto, ProductoUpsertRequest, TipoItem } from "@/lib/api/types";
import { CAT_014_UNIDADES_MEDIDA } from "@/lib/catalogs/mh";
import {
  MARCAS_VEHICULOS,
  TIPOS_CAJA_VARIANTES,
} from "@/lib/catalogs/vehiculos";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Wrench, Boxes, Package, Plus, Trash2, CarFront, X } from "lucide-react";
import { LoginBrandSpinner } from "@/components/login/login-brand-spinner";
import { cn } from "@/lib/utils";

const productoSchema = z.object({
  codigo: z.string().optional(),
  nombre: z.string().min(2, "El nombre es requerido"),
  descripcion: z.string().optional(),
  tipoItem: z.enum(["1", "2", "3", "4"]),
  precioUni: z
    .string()
    .min(1, "Precio requerido")
    .refine(
      (val) => {
        const clean = val.replace(/[$ ]/g, "").replace(",", ".");
        const num = parseFloat(clean);
        return !isNaN(num) && num > 0;
      },
      {
        message: "El precio unitario debe ser mayor a $0.00",
      },
    ),
  costoCompra: z.string().optional(),
  uniMedida: z.string().min(1, "Unidad de medida requerida"),
  tributoIva: z.boolean(),
  controlaStock: z.boolean(),
  existencia: z.string().optional(),
  stockMinimo: z.string().optional(),
});

type ProductoFormValues = z.infer<typeof productoSchema>;

type ProductoDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  productoAEditar?: Producto | null;
};

export function ProductoDialog({
  open,
  onOpenChange,
  productoAEditar,
}: ProductoDialogProps) {
  const queryClient = useQueryClient();
  const isEditing = Boolean(productoAEditar);

  type VarianteDraft = {
    etiqueta: string;
    customEtiqueta?: boolean;
    marcas: string[];
    modelosCompatibles: string;
    precioUni: string;
  };
  const [variantes, setVariantes] = useState<VarianteDraft[]>([]);
  const [showVariantes, setShowVariantes] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<ProductoFormValues>({
    resolver: zodResolver(productoSchema),
    defaultValues: {
      codigo: "",
      nombre: "",
      descripcion: "",
      tipoItem: "1", // Bien por defecto
      precioUni: "",
      costoCompra: "",
      uniMedida: "59", // Unidad por defecto
      tributoIva: true, // IVA 13% por defecto
      controlaStock: false,
      existencia: "0",
      stockMinimo: "0",
    },
  });

  const currentTipoItem = watch("tipoItem");
  const currentPrecioUni = watch("precioUni");
  const currentCostoCompra = watch("costoCompra");
  const currentTributoIva = watch("tributoIva");
  const currentControlaStock = watch("controlaStock");

  const parsedPrecio = parseFloat(
    (currentPrecioUni || "0").replace(/[$ ]/g, "").replace(",", "."),
  );
  const parsedCosto = parseFloat(
    (currentCostoCompra || "").replace(/[$ ]/g, "").replace(",", "."),
  );
  const precioValido = !isNaN(parsedPrecio) && parsedPrecio > 0;
  const costoValido = !isNaN(parsedCosto) && parsedCosto >= 0 && (currentCostoCompra || "").trim() !== "";
  const margenBrutoUsd = precioValido && costoValido ? parsedPrecio - parsedCosto : null;
  const precioConIva = precioValido
    ? (currentTributoIva ? parsedPrecio * 1.13 : parsedPrecio).toFixed(2)
    : null;

  useEffect(() => {
    if (productoAEditar) {
      const nombreVal = productoAEditar.nombre || productoAEditar.descripcion || "";
      const descVal =
        productoAEditar.descripcion && productoAEditar.descripcion !== nombreVal
          ? productoAEditar.descripcion
          : "";
      reset({
        codigo: productoAEditar.codigo || "",
        nombre: nombreVal,
        descripcion: descVal,
        tipoItem: productoAEditar.tipoItem || "1",
        precioUni:
          productoAEditar.precioUni != null
            ? Number(productoAEditar.precioUni).toFixed(2)
            : "",
        costoCompra:
          productoAEditar.costoCompra != null
            ? Number(productoAEditar.costoCompra).toFixed(2)
            : "",
        uniMedida: productoAEditar.uniMedida || "59",
        tributoIva: productoAEditar.tributos?.includes("20") ?? true,
        controlaStock: Boolean(productoAEditar.controlaStock),
        existencia:
          productoAEditar.existencia != null
            ? String(productoAEditar.existencia)
            : "0",
        stockMinimo:
          productoAEditar.stockMinimo != null
            ? String(productoAEditar.stockMinimo)
            : "0",
      });
      const existingVars = Array.isArray(productoAEditar.variantes)
        ? productoAEditar.variantes.map((v) => {
            const label = v.etiqueta || "";
            const isPreset = (TIPOS_CAJA_VARIANTES as readonly string[]).includes(label);
            return {
              etiqueta: label,
              customEtiqueta: Boolean(label) && !isPreset,
              marcas: Array.isArray(v.marcasCompatibles)
                ? v.marcasCompatibles
                : [],
              modelosCompatibles: v.modelosCompatibles || "",
              precioUni:
                v.precioUni != null ? Number(v.precioUni).toFixed(2) : "",
            };
          })
        : [];
      setVariantes(existingVars);
      setShowVariantes(existingVars.length > 0);
    } else {
      reset({
        codigo: "",
        nombre: "",
        descripcion: "",
        tipoItem: "1",
        precioUni: "",
        costoCompra: "",
        uniMedida: "59",
        tributoIva: true,
        controlaStock: false,
        existencia: "0",
        stockMinimo: "0",
      });
      setVariantes([]);
      setShowVariantes(false);
    }
  }, [productoAEditar, reset, open]);

  const mutation = useMutation({
    mutationFn: async (values: ProductoFormValues) => {
      const tributos: string[] = [];
      if (values.tributoIva) {
        tributos.push("20"); // Código CAT-015 para IVA 13%
      }

      const cleanPrice = parseFloat(values.precioUni.replace(/[$ ]/g, "").replace(",", "."));
      const rawCostoStr = (values.costoCompra || "").replace(/[$ ]/g, "").replace(",", ".").trim();
      const parsedCostoVal = rawCostoStr ? parseFloat(rawCostoStr) : NaN;
      const cleanCosto =
        !isNaN(parsedCostoVal) && parsedCostoVal >= 0
          ? Math.round(parsedCostoVal * 100) / 100
          : null;

      const stockRaw = parseFloat(
        (values.existencia || "0").replace(",", "."),
      );
      const minRaw = parseFloat(
        (values.stockMinimo || "0").replace(",", "."),
      );
      const controlaStock = values.tipoItem === "1" && values.controlaStock;
      const existencia =
        controlaStock && !isNaN(stockRaw) && stockRaw >= 0
          ? Math.trunc(stockRaw)
          : 0;
      const stockMinimo =
        controlaStock && !isNaN(minRaw) && minRaw >= 0
          ? Math.trunc(minRaw)
          : 0;

      const variantesPayload = variantes
        .map((v) => ({
          etiqueta: v.etiqueta.trim(),
          marcasCompatibles: v.marcas,
          modelosCompatibles: v.modelosCompatibles.trim() || null,
          precioUni: parseFloat(v.precioUni.replace(/[$ ,]/g, "")) || 0,
        }))
        .filter((v) => v.etiqueta && v.precioUni > 0);

      const payload: ProductoUpsertRequest = {
        codigo: values.codigo?.trim()
          ? values.codigo.trim().toUpperCase()
          : null,
        nombre: values.nombre.trim(),
        descripcion: values.descripcion?.trim() || values.nombre.trim(),
        tipoItem: values.tipoItem as TipoItem,
        precioUni: isNaN(cleanPrice) ? 0 : Math.round(cleanPrice * 100) / 100,
        costoCompra: cleanCosto,
        uniMedida: values.uniMedida,
        tributos,
        controlaStock,
        existencia,
        stockMinimo,
        variantes: variantesPayload,
      };

      if (isEditing && productoAEditar) {
        return updateProducto(productoAEditar.id, payload);
      }
      return createProducto(payload);
    },
    onSuccess: () => {
      toast.success(
        isEditing
          ? "Producto o servicio actualizado"
          : "Producto o servicio registrado",
      );
      queryClient.invalidateQueries({ queryKey: ["productos"] });
      onOpenChange(false);
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : "Error al guardar producto";
      toast.error(msg);
    },
  });

  const onSubmit = (values: ProductoFormValues) => {
    mutation.mutate(values);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          "sm:max-w-4xl lg:max-w-5xl rounded-2xl border border-border/80 bg-card text-foreground shadow-2xl p-5 sm:p-6",
          showVariantes
            ? "sm:max-h-[92dvh] sm:overflow-y-auto scrollbar-thin"
            : "sm:max-h-none sm:overflow-visible",
        )}
      >
        <DialogHeader className="pb-2.5 border-b border-border/50 pr-8">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={cn(
                  "size-9 rounded-xl border flex items-center justify-center shrink-0 transition-colors",
                  currentTipoItem === "2"
                    ? "bg-amber-500/12 border-amber-500/25 text-amber-500 dark:text-amber-400"
                    : "bg-primary/12 border-primary/25 text-primary",
                )}
              >
                {currentTipoItem === "2" ? (
                  <Wrench className="size-4.5" />
                ) : (
                  <Boxes className="size-4.5" />
                )}
              </div>
              <div className="min-w-0">
                <DialogTitle className="text-base font-bold text-foreground font-heading">
                  {isEditing
                    ? "Editar Ítem · Inventario / Servicios"
                    : "Nuevo Ítem · Inventario / Servicios"}
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  Define categoría, nombre, código SKU opcional y precio.
                </DialogDescription>
              </div>
            </div>

            <div
              className="taller-seg-control inline-flex items-center shrink-0 self-start sm:self-auto"
              role="group"
              aria-label="Categoría CAT-011"
            >
              {(
                [
                  {
                    codigo: "1" as const,
                    label: "Inventario / Repuesto",
                    icon: Package,
                  },
                  {
                    codigo: "2" as const,
                    label: "Servicio / Mano de obra",
                    icon: Wrench,
                  },
                ] as const
              ).map((opt) => {
                const Icon = opt.icon;
                const active = currentTipoItem === opt.codigo;
                return (
                  <button
                    key={opt.codigo}
                    type="button"
                    data-active={active}
                    onClick={() =>
                      setValue("tipoItem", opt.codigo, { shouldValidate: true })
                    }
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap transition-colors",
                      !active && "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <Icon
                      className={cn(
                        "size-3.5 shrink-0",
                        active
                          ? opt.codigo === "2"
                            ? "text-amber-500"
                            : "text-primary"
                          : "opacity-60",
                      )}
                    />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5 pt-1">
          {/* Fila 1: Nombre + Código SKU + Costo + Precio */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-4 space-y-1.5">
              <Label htmlFor="nombre" className="text-xs font-semibold text-foreground">
                Nombre del {currentTipoItem === "2" ? "Servicio" : "Repuesto / Bien"} *
              </Label>
              <Input
                id="nombre"
                placeholder={
                  currentTipoItem === "2"
                    ? "Ej. Cambio de pastillas de freno"
                    : "Ej. Filtro de aceite sintético 5W-30"
                }
                className="h-9 text-xs bg-white dark:bg-muted/30 border-[#cfd5e0] dark:border-border/80 text-foreground placeholder:text-[#7b8393] dark:placeholder:text-muted-foreground/60 focus-visible:ring-2 focus-visible:ring-primary"
                {...register("nombre")}
              />
              {errors.nombre && (
                <p className="text-[10px] text-rose-500 dark:text-rose-400">
                  {errors.nombre.message}
                </p>
              )}
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <Label htmlFor="codigo" className="text-xs font-semibold text-foreground">
                SKU <span className="text-muted-foreground font-normal">(opc.)</span>
              </Label>
              <Input
                id="codigo"
                placeholder={
                  currentTipoItem === "2" ? "Opcional" : "REP-001"
                }
                className="h-9 text-xs font-mono uppercase bg-white dark:bg-muted/30 border-[#cfd5e0] dark:border-border/80 text-foreground placeholder:text-[#7b8393] dark:placeholder:text-muted-foreground/60 focus-visible:ring-2 focus-visible:ring-primary"
                {...register("codigo")}
              />
            </div>

            <div className="sm:col-span-3 space-y-1.5">
              <div className="flex items-center justify-between gap-1">
                <Label htmlFor="costoCompra" className="text-xs font-semibold text-foreground">
                  {currentTipoItem === "2" ? "Costo int." : "Costo compra"}{" "}
                  <span className="text-muted-foreground font-normal">(opc.)</span>
                </Label>
                {margenBrutoUsd !== null && (
                  <span
                    className={cn(
                      "text-[10px] font-mono font-semibold truncate",
                      margenBrutoUsd >= 0
                        ? "text-sky-600 dark:text-sky-400"
                        : "text-rose-500 dark:text-rose-400",
                    )}
                  >
                    {margenBrutoUsd >= 0 ? `+$${margenBrutoUsd.toFixed(2)}` : `-$${Math.abs(margenBrutoUsd).toFixed(2)}`}
                  </span>
                )}
              </div>
              <div className="relative">
                <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 font-mono text-xs font-bold text-muted-foreground">
                  $
                </span>
                <Input
                  id="costoCompra"
                  type="text"
                  inputMode="decimal"
                  placeholder="0.00"
                  className="h-9 pl-7 text-xs font-mono tabular-nums bg-white dark:bg-muted/30 border-[#cfd5e0] dark:border-border/80 text-foreground placeholder:text-[#7b8393] dark:placeholder:text-muted-foreground/60 focus-visible:ring-2 focus-visible:ring-primary"
                  {...register("costoCompra", {
                    onChange: (e) => {
                      const raw = e.target.value
                        .replace(/,/g, ".")
                        .replace(/[^0-9.]/g, "");
                      const parts = raw.split(".");
                      const normalized =
                        parts.length > 2
                          ? `${parts[0]}.${parts.slice(1).join("")}`
                          : raw;
                      setValue("costoCompra", normalized);
                    },
                    onBlur: (e) => {
                      const n = parseFloat(e.target.value);
                      if (!isNaN(n) && n >= 0) {
                        setValue("costoCompra", n.toFixed(2));
                      }
                    },
                  })}
                  onFocus={(e) => e.currentTarget.select()}
                />
              </div>
            </div>

            <div className="sm:col-span-3 space-y-1.5">
              <div className="flex items-center justify-between gap-1">
                <Label htmlFor="precioUni" className="text-xs font-semibold text-foreground">
                  Precio venta *
                </Label>
                {precioConIva && (
                  <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 font-semibold truncate">
                    {currentTributoIva ? `c/IVA $${precioConIva}` : "Exento"}
                  </span>
                )}
              </div>
              <div className="relative">
                <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 font-mono text-xs font-bold text-muted-foreground">
                  $
                </span>
                <Input
                  id="precioUni"
                  type="text"
                  inputMode="decimal"
                  placeholder="0.00"
                  className="h-9 pl-7 text-xs font-mono tabular-nums bg-white dark:bg-muted/30 border-[#cfd5e0] dark:border-border/80 text-foreground font-semibold placeholder:text-[#7b8393] dark:placeholder:text-muted-foreground/60 focus-visible:ring-2 focus-visible:ring-primary"
                  {...register("precioUni", {
                    onChange: (e) => {
                      const raw = e.target.value
                        .replace(/,/g, ".")
                        .replace(/[^0-9.]/g, "");
                      const parts = raw.split(".");
                      const normalized =
                        parts.length > 2
                          ? `${parts[0]}.${parts.slice(1).join("")}`
                          : raw;
                      setValue("precioUni", normalized, {
                        shouldValidate: Boolean(errors.precioUni),
                      });
                    },
                    onBlur: (e) => {
                      const num = parseFloat(e.target.value);
                      if (!isNaN(num) && num > 0) {
                        setValue("precioUni", num.toFixed(2), {
                          shouldValidate: true,
                        });
                      }
                    },
                  })}
                  onFocus={(e) => e.currentTarget.select()}
                />
              </div>
              {errors.precioUni && (
                <p className="text-[10px] text-rose-500 dark:text-rose-400">
                  {errors.precioUni.message}
                </p>
              )}
            </div>
          </div>

          {/* Fila 3: Descripción + Unidad & IVA */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
            <div className="sm:col-span-7 space-y-1.5">
              <Label htmlFor="descripcion" className="text-xs font-semibold text-foreground">
                Descripción / Detalle para factura{" "}
                <span className="text-muted-foreground font-normal">(opcional)</span>
              </Label>
              <Textarea
                id="descripcion"
                rows={3}
                placeholder={
                  currentTipoItem === "2"
                    ? "Opcional · Ej. Mano de obra cambio de pastillas + revisión de discos"
                    : "Opcional · Ej. Filtro de aceite original para motor 4 cilindros"
                }
                className="h-[88px] resize-none text-xs bg-white dark:bg-muted/30 border-[#cfd5e0] dark:border-border/80 text-foreground placeholder:text-[#7b8393] dark:placeholder:text-muted-foreground/60 rounded-lg focus-visible:ring-2 focus-visible:ring-primary"
                {...register("descripcion")}
              />
            </div>

            <div className="sm:col-span-5 space-y-2.5">
              <div className="space-y-1.5">
                <Label htmlFor="uniMedida" className="text-xs font-semibold text-foreground">
                  Unidad (CAT-014) *
                </Label>
                <select
                  id="uniMedida"
                  {...register("uniMedida")}
                  className="w-full h-9 rounded-lg border border-[#cfd5e0] dark:border-border/80 bg-white dark:bg-muted/30 px-2.5 text-xs text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  {CAT_014_UNIDADES_MEDIDA.map((u) => (
                    <option key={u.codigo} value={u.codigo}>
                      {u.valores}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() =>
                  setValue("tributoIva", !currentTributoIva, { shouldDirty: true })
                }
                className={cn(
                  "w-full h-[46px] rounded-xl border px-3 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer",
                  currentTributoIva
                    ? "border-emerald-500/35 bg-emerald-500/8"
                    : "border-border/70 bg-muted/25",
                )}
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-foreground leading-tight">
                    IVA 13% (CAT-015)
                  </p>
                  <p className="text-[10.5px] text-muted-foreground truncate">
                    {currentTributoIva ? "Gravado al facturar" : "Ítem exento"}
                  </p>
                </div>
                <span
                  className={cn(
                    "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors",
                    currentTributoIva ? "bg-emerald-500" : "bg-muted-foreground/30",
                  )}
                >
                  <span
                    className={cn(
                      "inline-block size-3.5 rounded-full bg-white shadow-sm transition-transform",
                      currentTributoIva ? "translate-x-4.5" : "translate-x-1",
                    )}
                  />
                </span>
              </button>
            </div>
          </div>

          {currentTipoItem === "1" && (
            <div className="rounded-xl border border-border/70 bg-muted/20 p-3 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={() =>
                  setValue("controlaStock", !currentControlaStock, {
                    shouldDirty: true,
                  })
                }
                className="flex items-center gap-2.5 text-left cursor-pointer"
              >
                <span
                  className={cn(
                    "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors",
                    currentControlaStock
                      ? "bg-primary"
                      : "bg-muted-foreground/30",
                  )}
                >
                  <span
                    className={cn(
                      "inline-block size-3.5 rounded-full bg-white shadow-sm transition-transform",
                      currentControlaStock ? "translate-x-4.5" : "translate-x-1",
                    )}
                  />
                </span>
                <div>
                  <p className="text-xs font-semibold text-foreground leading-tight">
                    Controlar existencias (Stock)
                  </p>
                  <p className="text-[10.5px] text-muted-foreground">
                    Descuenta automáticamente al transmitir facturas DTE
                  </p>
                </div>
              </button>

              {currentControlaStock && (
                <div className="flex items-center gap-2 shrink-0">
                  <div className="w-24 space-y-1">
                    <Label
                      htmlFor="existencia"
                      className="text-[10.5px] font-semibold text-muted-foreground"
                    >
                      Stock actual
                    </Label>
                    <Input
                      id="existencia"
                      type="number"
                      min={0}
                      placeholder="0"
                      className="h-8 text-xs font-mono bg-white dark:bg-muted/30 border-[#cfd5e0] dark:border-border/80"
                      {...register("existencia")}
                    />
                  </div>
                  <div className="w-24 space-y-1">
                    <Label
                      htmlFor="stockMinimo"
                      className="text-[10.5px] font-semibold text-muted-foreground"
                    >
                      Stock mín.
                    </Label>
                    <Input
                      id="stockMinimo"
                      type="number"
                      min={0}
                      placeholder="0"
                      className="h-8 text-xs font-mono bg-white dark:bg-muted/30 border-[#cfd5e0] dark:border-border/80"
                      {...register("stockMinimo")}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Precios variables / Compatibilidad por vehículo o caja */}
          <div className="rounded-xl border border-border/70 bg-muted/20 p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CarFront className="size-4 text-primary shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-foreground leading-tight">
                    Precios variables por marca, vehículo o caja{" "}
                    <span className="text-muted-foreground font-normal">
                      (opcional)
                    </span>
                  </p>
                  <p className="text-[10.5px] text-muted-foreground">
                    Ej. Automática $45 · Mecánica $35 · Toyota/Honda Hilux
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowVariantes(true);
                  setVariantes((prev) => [
                    ...prev,
                    {
                      etiqueta: TIPOS_CAJA_VARIANTES[0],
                      customEtiqueta: false,
                      marcas: [],
                      modelosCompatibles: "",
                      precioUni: currentPrecioUni || "",
                    },
                  ]);
                }}
                className="inline-flex h-7 items-center gap-1 rounded-lg border border-primary/30 bg-primary/10 px-2.5 text-[11px] font-semibold text-primary hover:bg-primary hover:text-primary-foreground transition-colors cursor-pointer"
              >
                <Plus className="size-3" />
                Agregar opción
              </button>
            </div>

            {showVariantes && variantes.length > 0 && (
              <div className="space-y-2 pt-1">
                {variantes.map((v, idx) => (
                  <div
                    key={idx}
                    className="space-y-2 rounded-lg border border-border/60 bg-card/80 p-2.5"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                      {/* Tipo de caja / variante */}
                      <div className="sm:col-span-4">
                        {v.customEtiqueta ? (
                          <div className="flex items-center gap-1">
                            <Input
                              placeholder="Escribe variante..."
                              value={v.etiqueta}
                              onChange={(e) => {
                                const val = e.target.value;
                                setVariantes((prev) =>
                                  prev.map((item, i) =>
                                    i === idx ? { ...item, etiqueta: val } : item,
                                  ),
                                );
                              }}
                              className="h-8 text-xs bg-white dark:bg-muted/30 border-[#cfd5e0] dark:border-border/80"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setVariantes((prev) =>
                                  prev.map((item, i) =>
                                    i === idx
                                      ? {
                                          ...item,
                                          customEtiqueta: false,
                                          etiqueta: TIPOS_CAJA_VARIANTES[0],
                                        }
                                      : item,
                                  ),
                                )
                              }
                              className="size-8 shrink-0 rounded-lg border border-border text-muted-foreground hover:text-foreground flex items-center justify-center cursor-pointer"
                              title="Volver a lista de cajas"
                            >
                              <X className="size-3.5" />
                            </button>
                          </div>
                        ) : (
                          <select
                            value={v.etiqueta}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val === "__CUSTOM__") {
                                setVariantes((prev) =>
                                  prev.map((item, i) =>
                                    i === idx
                                      ? {
                                          ...item,
                                          customEtiqueta: true,
                                          etiqueta: "",
                                        }
                                      : item,
                                  ),
                                );
                              } else {
                                setVariantes((prev) =>
                                  prev.map((item, i) =>
                                    i === idx ? { ...item, etiqueta: val } : item,
                                  ),
                                );
                              }
                            }}
                            className="w-full h-8 rounded-lg border border-[#cfd5e0] dark:border-border/80 bg-white dark:bg-muted/30 px-2 text-xs text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                          >
                            {TIPOS_CAJA_VARIANTES.map((tipo) => (
                              <option key={tipo} value={tipo}>
                                {tipo}
                              </option>
                            ))}
                            <option value="__CUSTOM__">Otro (escribir)…</option>
                          </select>
                        )}
                      </div>

                      {/* Dropdown para agregar marcas */}
                      <div className="sm:col-span-3">
                        <select
                          value=""
                          onChange={(e) => {
                            const marca = e.target.value;
                            if (!marca) return;
                            setVariantes((prev) =>
                              prev.map((item, i) =>
                                i === idx && !item.marcas.includes(marca)
                                  ? {
                                      ...item,
                                      marcas: [...item.marcas, marca],
                                    }
                                  : item,
                              ),
                            );
                          }}
                          className="w-full h-8 rounded-lg border border-[#cfd5e0] dark:border-border/80 bg-white dark:bg-muted/30 px-2 text-xs text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                          <option value="">
                            {v.marcas.length === 0
                              ? "Marca: Todas (+ agregar)"
                              : "+ Agregar marca"}
                          </option>
                          {MARCAS_VEHICULOS.filter(
                            (m) => !v.marcas.includes(m),
                          ).map((marca) => (
                            <option key={marca} value={marca}>
                              {marca}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Modelos / Nota */}
                      <Input
                        placeholder="Modelos / Nota"
                        value={v.modelosCompatibles}
                        onChange={(e) => {
                          const val = e.target.value;
                          setVariantes((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, modelosCompatibles: val }
                                : item,
                            ),
                          );
                        }}
                        className="sm:col-span-2 h-8 text-xs bg-white dark:bg-muted/30 border-[#cfd5e0] dark:border-border/80"
                      />

                      {/* Precio */}
                      <div className="sm:col-span-2 relative">
                        <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 font-mono text-[11px] font-bold text-muted-foreground">
                          $
                        </span>
                        <Input
                          type="text"
                          inputMode="decimal"
                          placeholder="0.00"
                          value={v.precioUni}
                          onChange={(e) => {
                            const val = e.target.value.replace(/[^0-9.]/g, "");
                            setVariantes((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, precioUni: val } : item,
                              ),
                            );
                          }}
                          className="h-8 pl-5 text-xs font-mono bg-white dark:bg-muted/30 border-[#cfd5e0] dark:border-border/80"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setVariantes((prev) => {
                            const next = prev.filter((_, i) => i !== idx);
                            if (next.length === 0) setShowVariantes(false);
                            return next;
                          });
                        }}
                        className="sm:col-span-1 size-8 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-destructive/10 hover:text-destructive cursor-pointer justify-self-end"
                        title="Quitar variante"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>

                    {v.marcas.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1">
                        {v.marcas.map((marca) => (
                          <button
                            key={marca}
                            type="button"
                            onClick={() =>
                              setVariantes((prev) =>
                                prev.map((item, i) =>
                                  i === idx
                                    ? {
                                        ...item,
                                        marcas: item.marcas.filter(
                                          (m) => m !== marca,
                                        ),
                                      }
                                    : item,
                                ),
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-md border border-primary/25 bg-primary/10 px-2 py-0.5 text-[10.5px] font-semibold text-primary hover:bg-primary/20 cursor-pointer"
                            title="Quitar marca"
                          >
                            <span>{marca}</span>
                            <X className="size-2.5" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <DialogFooter className="static mx-0 px-0 pb-0 pt-3 bg-transparent backdrop-blur-none border-t border-border/60 gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={mutation.isPending}
              className="rounded-xl border-border bg-muted/50 hover:bg-muted text-foreground/90"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={mutation.isPending}
              className="taller-btn-primary rounded-xl bg-primary hover:bg-primary/90 px-5 text-xs font-semibold text-primary-foreground transition-colors"
            >
              {mutation.isPending ? (
                <span className="inline-flex items-center gap-2">
                  <LoginBrandSpinner variant="compact" />
                  <span>Guardando…</span>
                </span>
              ) : isEditing ? (
                "Guardar Cambios"
              ) : (
                "Registrar Ítem"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
