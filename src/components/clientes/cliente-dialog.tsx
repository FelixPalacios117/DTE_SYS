"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { createCliente, updateCliente } from "@/lib/api/clientes";
import type { Cliente, ClienteUpsertRequest, TipoDocumentoReceptor } from "@/lib/api/types";
import { CAT_022_TIPOS_DOCUMENTO, getDistritosPorMunicipio } from "@/lib/catalogs/mh";
import { DEPARTAMENTOS, getMunicipiosPorDepartamento } from "@/lib/catalogs/geografia";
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
import { Users2, MapPin, CarFront } from "lucide-react";
import { ClienteVehiculosPanel } from "@/components/clientes/cliente-vehiculos-panel";
import { cn } from "@/lib/utils";
import { LoginBrandSpinner } from "@/components/login/login-brand-spinner";

const clienteSchema = z.object({
  tipoDocumento: z.enum(["13", "36", "03", "02", "37"]),
  numDocumento: z.string().min(5, "El número de documento es requerido"),
  nombre: z.string().min(3, "El nombre o razón social es requerido"),
  nombreComercial: z.string().optional(),
  nrc: z.string().optional(),
  telefono: z.string().optional(),
  correo: z
    .string()
    .optional()
    .refine(
      (val) => !val || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim()),
      "Correo electrónico inválido",
    ),
  departamento: z.string().min(2, "Departamento requerido"),
  municipio: z.string().min(2, "Municipio requerido"),
  distrito: z.string().min(2, "Distrito requerido"),
  complemento: z.string().min(3, "Dirección requerida"),
});

type ClienteFormValues = z.infer<typeof clienteSchema>;

type ClienteDialogTab = "datos" | "vehiculos";

type ClienteDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  clienteAEditar?: Cliente | null;
  initialTab?: ClienteDialogTab;
};

export function ClienteDialog({
  open,
  onOpenChange,
  clienteAEditar,
  initialTab = "datos",
}: ClienteDialogProps) {
  const queryClient = useQueryClient();
  const isEditing = Boolean(clienteAEditar);
  const [dialogTab, setDialogTab] = useState<ClienteDialogTab>(initialTab);

  const {
    register,
    handleSubmit,
    reset,
    control,
    setValue,
    formState: { errors },
  } = useForm<ClienteFormValues>({
    resolver: zodResolver(clienteSchema),
    defaultValues: {
      tipoDocumento: "13", // DUI por defecto
      numDocumento: "",
      nombre: "",
      nombreComercial: "",
      nrc: "",
      telefono: "",
      correo: "",
      departamento: "06", // San Salvador
      municipio: "14", // San Salvador
      distrito: "01", // San Salvador
      complemento: "",
    },
  });

  const selectedDepto = useWatch({ control, name: "departamento" });
  const selectedMuni = useWatch({ control, name: "municipio" });

  const municipiosDisponibles = useMemo(() => {
    return getMunicipiosPorDepartamento(selectedDepto || "06");
  }, [selectedDepto]);

  const distritosDisponibles = useMemo(() => {
    return getDistritosPorMunicipio(selectedMuni || "14", selectedDepto || "06");
  }, [selectedMuni, selectedDepto]);

  useEffect(() => {
    if (clienteAEditar) {
      reset({
        tipoDocumento: clienteAEditar.tipoDocumento || "13",
        numDocumento: clienteAEditar.numDocumento || "",
        nombre: clienteAEditar.nombre || "",
        nombreComercial: clienteAEditar.nombreComercial || "",
        nrc: clienteAEditar.nrc || "",
        telefono: clienteAEditar.telefono || "",
        correo: clienteAEditar.correo || "",
        departamento: clienteAEditar.direccion?.departamento || "06",
        municipio: clienteAEditar.direccion?.municipio || "14",
        distrito:
          clienteAEditar.direccion?.distrito ||
          clienteAEditar.direccionDistrito ||
          "01",
        complemento: clienteAEditar.direccion?.complemento || "",
      });
    } else {
      reset({
        tipoDocumento: "13",
        numDocumento: "",
        nombre: "",
        nombreComercial: "",
        nrc: "",
        telefono: "",
        correo: "",
        departamento: "06",
        municipio: "14",
        distrito: "01",
        complemento: "",
      });
    }
  }, [clienteAEditar, reset, open]);

  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) setDialogTab(initialTab);
  }

  const mutation = useMutation({
    mutationFn: async (values: ClienteFormValues) => {
      // Limpiar documentos numéricos
      const isDuiOrNit = values.tipoDocumento === "13" || values.tipoDocumento === "36";
      const cleanNum = isDuiOrNit
        ? values.numDocumento.replace(/[^0-9]/g, "")
        : values.numDocumento.trim();

      const payload: ClienteUpsertRequest = {
        tipoDocumento: values.tipoDocumento as TipoDocumentoReceptor,
        numDocumento: cleanNum,
        nombre: values.nombre.trim(),
        nombreComercial: values.nombreComercial?.trim() || undefined,
        nrc: values.nrc ? values.nrc.replace(/[^0-9]/g, "") : undefined,
        telefono: values.telefono?.trim() || undefined,
        correo: values.correo?.trim() ? values.correo.trim().toLowerCase() : undefined,
        direccion: {
          departamento: values.departamento,
          municipio: values.municipio,
          distrito: values.distrito,
          complemento: values.complemento.trim(),
        },
      };

      if (isEditing && clienteAEditar) {
        return updateCliente(clienteAEditar.id, payload);
      }
      return createCliente(payload);
    },
    onSuccess: () => {
      toast.success(
        isEditing
          ? "Cliente actualizado correctamente"
          : "Cliente registrado correctamente",
      );
      queryClient.invalidateQueries({ queryKey: ["clientes"] });
      onOpenChange(false);
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : "Error al guardar cliente";
      toast.error(msg);
    },
  });

  const onSubmit = (values: ClienteFormValues) => {
    mutation.mutate(values);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90dvh] overflow-y-auto rounded-2xl border border-border bg-card text-foreground shadow-xl p-6 sm:p-7 scrollbar-thin">
        <DialogHeader className="pb-2">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0">
              <Users2 className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-black text-zinc-950 dark:text-white font-heading">
                {isEditing ? "Editar Receptor Tributario" : "Nuevo Receptor Tributario"}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Información del cliente para Facturas y Créditos Fiscales (Normativa 2.0).
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {isEditing && clienteAEditar && (
          <div className="flex gap-1 rounded-xl border border-border bg-muted/50 p-1">
            <button
              type="button"
              onClick={() => setDialogTab("datos")}
              className={cn(
                "flex-1 h-8 rounded-lg text-xs font-semibold transition-colors cursor-pointer",
                dialogTab === "datos"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Datos fiscales
            </button>
            <button
              type="button"
              onClick={() => setDialogTab("vehiculos")}
              className={cn(
                "flex-1 h-8 rounded-lg text-xs font-semibold gap-1.5 inline-flex items-center justify-center transition-colors cursor-pointer",
                dialogTab === "vehiculos"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <CarFront className="size-3.5" />
              Vehículos
            </button>
          </div>
        )}

        {dialogTab === "vehiculos" && isEditing && clienteAEditar ? (
          <ClienteVehiculosPanel
            clienteId={clienteAEditar.id}
            clienteNombre={clienteAEditar.nombre}
          />
        ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-2">
          {/* Tipo de Documento y Número */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="tipoDocumento" className="text-xs font-semibold text-foreground">
                Tipo Documento (CAT-022) *
              </Label>
              <select
                id="tipoDocumento"
                {...register("tipoDocumento")}
                className="w-full rounded-lg border border-border/80 bg-zinc-50 dark:bg-input px-2.5 py-2 text-xs text-zinc-950 dark:text-zinc-100 shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                {CAT_022_TIPOS_DOCUMENTO.map((t) => (
                  <option key={t.codigo} value={t.codigo}>
                    {t.valores}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="numDocumento" className="text-xs font-semibold text-foreground">
                N° Documento *
              </Label>
              <Input
                id="numDocumento"
                placeholder="Ej. 0614-010190-101-1"
                className="text-xs font-mono bg-zinc-50 dark:bg-input border-border/80 text-zinc-950 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus-visible:ring-2 focus-visible:ring-primary"
                {...register("numDocumento")}
              />
              {errors.numDocumento && (
                <p className="text-[10px] text-rose-500 dark:text-rose-400">
                  {errors.numDocumento.message}
                </p>
              )}
            </div>
          </div>

          {/* Nombre y Nombre comercial */}
          <div className="space-y-1.5">
            <Label htmlFor="nombre" className="text-xs font-semibold text-foreground">
              Nombre Completo o Razón Social *
            </Label>
            <Input
              id="nombre"
              placeholder="Ej. Juan Carlos Pérez o Repuestos Express S.A. de C.V."
              className="text-xs bg-zinc-50 dark:bg-input border-border/80 text-zinc-950 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus-visible:ring-2 focus-visible:ring-primary"
              {...register("nombre")}
            />
            {errors.nombre && (
              <p className="text-[10px] text-rose-500 dark:text-rose-400">
                {errors.nombre.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="nombreComercial" className="text-xs font-semibold text-foreground">
                Nombre Comercial (Opcional)
              </Label>
              <Input
                id="nombreComercial"
                placeholder="Ej. Taller El Rápido"
                className="text-xs bg-zinc-50 dark:bg-input border-border/80 text-zinc-950 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus-visible:ring-2 focus-visible:ring-primary"
                {...register("nombreComercial")}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="nrc" className="text-xs font-semibold text-foreground">
                NRC (Para Crédito Fiscal)
              </Label>
              <Input
                id="nrc"
                placeholder="Ej. 123456-7"
                className="text-xs font-mono bg-zinc-50 dark:bg-input border-border/80 text-zinc-950 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus-visible:ring-2 focus-visible:ring-primary"
                {...register("nrc")}
              />
            </div>
          </div>

          {/* Contacto */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="correo" className="text-xs font-semibold text-foreground">
                Correo Electrónico (Para envío DTE)
              </Label>
              <Input
                id="correo"
                type="email"
                placeholder="cliente@ejemplo.com"
                className="text-xs bg-zinc-50 dark:bg-input border-border/80 text-zinc-950 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus-visible:ring-2 focus-visible:ring-primary"
                {...register("correo")}
              />
              {errors.correo && (
                <p className="text-[10px] text-rose-500 dark:text-rose-400">
                  {errors.correo.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="telefono" className="text-xs font-semibold text-foreground">
                Teléfono de Contacto (Opcional)
              </Label>
              <Input
                id="telefono"
                placeholder="Ej. 7777-8888"
                className="text-xs font-mono bg-zinc-50 dark:bg-input border-border/80 text-zinc-950 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus-visible:ring-2 focus-visible:ring-primary"
                {...register("telefono")}
              />
            </div>
          </div>

          {/* Dirección Normativa 2.0 */}
          <div className="rounded-xl border border-border bg-zinc-50/70 dark:bg-input/80 p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-primary">
                <MapPin className="size-3.5" />
                <span>Ubicación Geográfica (Normativa DTE 2.0)</span>
              </div>
              <span className="text-[9.5px] font-mono bg-primary/10 dark:bg-primary/15 text-primary px-1.5 py-0.5 rounded border border-primary/25">
                CAT-012/013
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="space-y-1">
                <Label htmlFor="departamento" className="text-[11px] text-muted-foreground font-medium">
                  Departamento *
                </Label>
                <select
                  id="departamento"
                  {...register("departamento", {
                    onChange: (e) => {
                      const newDept = e.target.value;
                      const firstMuni = getMunicipiosPorDepartamento(newDept)[0];
                      if (firstMuni) {
                        setValue("municipio", firstMuni.codigo);
                        const firstDist = getDistritosPorMunicipio(firstMuni.codigo, newDept)[0];
                        if (firstDist) {
                          setValue("distrito", firstDist.codigo);
                        }
                      }
                    },
                  })}
                  className="w-full rounded-md border border-border/80 bg-white dark:bg-input px-2 py-1.5 text-xs text-zinc-950 dark:text-zinc-100 shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  {DEPARTAMENTOS.map((d) => (
                    <option key={d.codigo} value={d.codigo}>
                      {d.codigo} — {d.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <Label htmlFor="municipio" className="text-[11px] text-muted-foreground font-medium">
                  Municipio *
                </Label>
                <select
                  id="municipio"
                  {...register("municipio", {
                    onChange: (e) => {
                      const newMuni = e.target.value;
                      const firstDist = getDistritosPorMunicipio(newMuni, selectedDepto)[0];
                      if (firstDist) {
                        setValue("distrito", firstDist.codigo);
                      }
                    },
                  })}
                  className="w-full rounded-md border border-border/80 bg-white dark:bg-input px-2 py-1.5 text-xs text-zinc-950 dark:text-zinc-100 shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  {municipiosDisponibles.map((m) => (
                    <option key={m.codigo} value={m.codigo}>
                      {m.codigo} — {m.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <Label htmlFor="distrito" className="text-[11px] text-muted-foreground font-medium">
                  Distrito (2.0) *
                </Label>
                <select
                  id="distrito"
                  {...register("distrito")}
                  className="w-full rounded-md border border-border/80 bg-white dark:bg-input px-2 py-1.5 text-xs text-zinc-950 dark:text-zinc-100 shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  {distritosDisponibles.map((d) => (
                    <option key={d.codigo} value={d.codigo}>
                      {d.valores}
                    </option>
                  ))}
                </select>
                {errors.distrito && (
                  <p className="text-[10px] text-rose-500 dark:text-rose-400">
                    {errors.distrito.message}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-1 pt-1">
              <Label htmlFor="complemento" className="text-[11px] text-muted-foreground font-medium">
                Dirección Detallada (Calle, Pasaje, Número) *
              </Label>
              <Textarea
                id="complemento"
                rows={2}
                placeholder="Ej. Calle Los Almendros #12, Polígono B, Colonia Escalón"
                className="text-xs bg-white dark:bg-input border-border/80 text-zinc-950 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 rounded-lg focus-visible:ring-2 focus-visible:ring-primary"
                {...register("complemento")}
              />
              {errors.complemento && (
                <p className="text-[10px] text-rose-500 dark:text-rose-400">
                  {errors.complemento.message}
                </p>
              )}
            </div>
          </div>

          <DialogFooter className="pt-3 border-t border-border gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={mutation.isPending}
              className="rounded-xl border-slate-200 border-border bg-slate-100 dark:bg-muted hover:bg-slate-200/80 dark:hover:bg-muted text-foreground/90"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={mutation.isPending}
              className="rounded-xl bg-primary hover:bg-primary/90 px-5 text-xs font-semibold text-white shadow-xs transition-colors"
            >
              {mutation.isPending ? (
                <span className="inline-flex items-center gap-2">
                  <LoginBrandSpinner variant="compact" />
                  <span>Guardando…</span>
                </span>
              ) : isEditing ? (
                "Guardar Cambios"
              ) : (
                "Registrar Cliente"
              )}
            </Button>
          </DialogFooter>
        </form>
        )}

        {dialogTab === "vehiculos" && isEditing && (
          <DialogFooter className="pt-3 border-t border-border">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="rounded-xl"
            >
              Cerrar
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
