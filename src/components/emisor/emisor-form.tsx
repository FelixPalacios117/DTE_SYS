"use client";

import { useEffect, useMemo } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { upsertEmisor } from "@/lib/api/emisor";
import type { Emisor, EmisorUpsertRequest } from "@/lib/api/types";
import { DEPARTAMENTOS, getMunicipiosPorDepartamento } from "@/lib/catalogs/geografia";
import { getDistritosPorMunicipio } from "@/lib/catalogs/mh";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CheckCircle2 } from "lucide-react";
import { LoginBrandSpinner } from "@/components/login/login-brand-spinner";

const emisorSchema = z.object({
  nit: z
    .string()
    .min(9, "El NIT debe tener al menos 9 caracteres")
    .refine((val) => {
      const digits = val.replace(/[^0-9]/g, "");
      return digits.length === 9 || digits.length === 14;
    }, "El NIT debe tener 9 dígitos (DUI homologado) o 14 dígitos (NIT jurídico)"),
  nrc: z
    .string()
    .min(2, "El NRC es requerido")
    .refine((val) => {
      const digits = val.replace(/[^0-9]/g, "");
      return digits.length >= 2 && digits.length <= 8;
    }, "El NRC debe contener entre 2 y 8 dígitos numéricos"),
  nombre: z.string().min(3, "La razón social es requerida"),
  nombreComercial: z.string().optional(),
  telefono: z.string().min(8, "El teléfono debe tener al menos 8 dígitos"),
  correo: z.string().email("Correo electrónico inválido"),
  codActividad: z.string().min(1, "El código de actividad económica es requerido"),
  descActividad: z.string().min(3, "La descripción de actividad es requerida"),
  tipoEstablecimiento: z.string().min(2, "Selecciona el tipo de establecimiento"),
  ambiente: z.enum(["00", "01"]),
  departamento: z.string().min(2, "Código departamento requerido (ej. 06)"),
  municipio: z.string().min(2, "Código municipio requerido (ej. 14)"),
  distrito: z.string().min(2, "Código distrito requerido (ej. 01)"),
  complemento: z.string().min(5, "Dirección detallada requerida"),
});

type EmisorFormValues = z.infer<typeof emisorSchema>;

type EmisorFormProps = {
  initialData: Emisor | null;
  isLoading: boolean;
  isAdmin?: boolean;
};

export function EmisorForm({ initialData, isLoading, isAdmin = true }: EmisorFormProps) {
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    reset,
    control,
    setValue,
    formState: { errors },
  } = useForm<EmisorFormValues>({
    resolver: zodResolver(emisorSchema),
    defaultValues: {
      nit: "",
      nrc: "",
      nombre: "",
      nombreComercial: "",
      telefono: "",
      correo: "",
      codActividad: "45201", // Default: Mantenimiento y reparación de vehículos (taller)
      descActividad: "Mantenimiento y reparación de vehículos automotores",
      tipoEstablecimiento: "01", // Casa matriz
      ambiente: "00", // Pruebas por defecto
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
    if (initialData) {
      reset({
        nit: initialData.nit || "",
        nrc: initialData.nrc || "",
        nombre: initialData.nombre || "",
        nombreComercial: initialData.nombreComercial || "",
        telefono: initialData.telefono || "",
        correo: initialData.correo || "",
        codActividad: initialData.codActividad || "45201",
        descActividad: initialData.descActividad || "",
        tipoEstablecimiento: initialData.tipoEstablecimiento || "01",
        ambiente: initialData.ambiente || "00",
        departamento: initialData.direccion?.departamento || "06",
        municipio: initialData.direccion?.municipio || "14",
        distrito: initialData.direccion?.distrito || "01",
        complemento: initialData.direccion?.complemento || "",
      });
    }
  }, [initialData, reset]);

  const mutation = useMutation({
    mutationFn: async (values: EmisorFormValues) => {
      const payload: EmisorUpsertRequest = {
        nit: values.nit.replace(/[^0-9]/g, ""),
        nrc: values.nrc.replace(/[^0-9]/g, ""),
        nombre: values.nombre.trim(),
        nombreComercial: values.nombreComercial?.trim() || undefined,
        telefono: values.telefono.trim(),
        correo: values.correo.trim(),
        codActividad: values.codActividad.trim(),
        descActividad: values.descActividad.trim(),
        tipoEstablecimiento: values.tipoEstablecimiento,
        ambiente: values.ambiente,
        direccion: {
          departamento: values.departamento,
          municipio: values.municipio,
          distrito: values.distrito,
          complemento: values.complemento.trim(),
        },
      };
      return upsertEmisor(payload);
    },
    onSuccess: () => {
      toast.success("Datos fiscales del emisor guardados correctamente");
      queryClient.invalidateQueries({ queryKey: ["emisor"] });
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : "Error al guardar el emisor";
      toast.error(msg);
    },
  });

  const onSubmit = (values: EmisorFormValues) => {
    mutation.mutate(values);
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-10">
        <LoginBrandSpinner />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {initialData && (
        <div className="flex items-center gap-2 rounded-lg bg-emerald-500/10 p-3 text-emerald-700 dark:text-emerald-400 text-xs">
          <CheckCircle2 className="size-4 shrink-0" />
          <span>Emisor registrado en el sistema. Puedes actualizar los datos abajo.</span>
        </div>
      )}

      {/* Ambiente de operación */}
      <div className="space-y-1.5 rounded-lg border p-3 bg-muted/20">
        <Label htmlFor="ambiente" className="text-xs font-semibold">
          Ambiente Ministerio de Hacienda
        </Label>
        <select
          id="ambiente"
          disabled={!isAdmin}
          {...register("ambiente")}
          className="w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60"
        >
          <option value="00">00 — Pruebas (apitest.dtes.mh.gob.sv)</option>
          <option value="01">01 — Producción (api.dtes.mh.gob.sv)</option>
        </select>
        <p className="text-[11px] text-muted-foreground">
          {!isAdmin ? (
            <>Solo un usuario <strong>Administrador</strong> puede cambiar el ambiente o actualizar los datos fiscales del emisor.</>
          ) : (
            <>En Fase 1 debe mantenerse en <strong>00 (Pruebas)</strong> hasta completar las fases de validación.</>
          )}
        </p>
      </div>

      {/* Identificación fiscal */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label htmlFor="nit" className="text-xs">
            NIT del Emisor *
          </Label>
          <Input
            id="nit"
            placeholder="0614-XXXXXX-XXX-X"
            {...register("nit")}
          />
          {errors.nit && (
            <p className="text-[11px] text-destructive">{errors.nit.message}</p>
          )}
        </div>

        <div className="space-y-1">
          <Label htmlFor="nrc" className="text-xs">
            NRC (Registro Contribuyente) *
          </Label>
          <Input id="nrc" placeholder="Ej. 123456-7" {...register("nrc")} />
          {errors.nrc && (
            <p className="text-[11px] text-destructive">{errors.nrc.message}</p>
          )}
        </div>
      </div>

      {/* Nombres */}
      <div className="space-y-1">
        <Label htmlFor="nombre" className="text-xs">
          Nombre o Razón Social *
        </Label>
        <Input
          id="nombre"
          placeholder="Ej. Taller Mecánico San Salvador S.A. de C.V."
          {...register("nombre")}
        />
        {errors.nombre && (
          <p className="text-[11px] text-destructive">{errors.nombre.message}</p>
        )}
      </div>

      <div className="space-y-1">
        <Label htmlFor="nombreComercial" className="text-xs">
          Nombre Comercial (Opcional)
        </Label>
        <Input
          id="nombreComercial"
          placeholder="Ej. Taller El Rápido"
          {...register("nombreComercial")}
        />
      </div>

      {/* Contacto */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label htmlFor="telefono" className="text-xs">
            Teléfono *
          </Label>
          <Input
            id="telefono"
            placeholder="2222-0000 o 7777-0000"
            {...register("telefono")}
          />
          {errors.telefono && (
            <p className="text-[11px] text-destructive">
              {errors.telefono.message}
            </p>
          )}
        </div>

        <div className="space-y-1">
          <Label htmlFor="correo" className="text-xs">
            Correo de Notificaciones *
          </Label>
          <Input
            id="correo"
            type="email"
            placeholder="facturacion@empresa.com"
            {...register("correo")}
          />
          {errors.correo && (
            <p className="text-[11px] text-destructive">
              {errors.correo.message}
            </p>
          )}
        </div>
      </div>

      {/* Actividad económica y tipo establecimiento */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label htmlFor="codActividad" className="text-xs">
            Cód. Actividad Económica (CAT-019) *
          </Label>
          <Input
            id="codActividad"
            placeholder="45201"
            {...register("codActividad")}
          />
          {errors.codActividad && (
            <p className="text-[11px] text-destructive">
              {errors.codActividad.message}
            </p>
          )}
        </div>

        <div className="space-y-1">
          <Label htmlFor="tipoEstablecimiento" className="text-xs">
            Tipo Establecimiento (CAT-009) *
          </Label>
          <select
            id="tipoEstablecimiento"
            {...register("tipoEstablecimiento")}
            className="w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="01">01 — Casa Matriz</option>
            <option value="02">02 — Sucursal / Agencia</option>
            <option value="04">04 — Bodega</option>
            <option value="07">07 — Otro</option>
          </select>
        </div>
      </div>

      <div className="space-y-1">
        <Label htmlFor="descActividad" className="text-xs">
          Descripción de Actividad Económica *
        </Label>
        <Input
          id="descActividad"
          placeholder="Mantenimiento y reparación de vehículos automotores"
          {...register("descActividad")}
        />
        {errors.descActividad && (
          <p className="text-[11px] text-destructive">
            {errors.descActividad.message}
          </p>
        )}
      </div>

      {/* Dirección */}
      <div className="space-y-2 pt-2 border-t">
        <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Dirección del Establecimiento
        </h4>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1">
            <Label htmlFor="departamento" className="text-xs">
              Depto. (CAT-012) *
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
              className="w-full rounded-md border border-input bg-background px-2.5 py-1.5 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {DEPARTAMENTOS.map((d) => (
                <option key={d.codigo} value={d.codigo}>
                  {d.codigo} — {d.nombre}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <Label htmlFor="municipio" className="text-xs">
              Municipio (CAT-013) *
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
              className="w-full rounded-md border border-input bg-background px-2.5 py-1.5 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {municipiosDisponibles.map((m) => (
                <option key={m.codigo} value={m.codigo}>
                  {m.codigo} — {m.nombre}
                </option>
              ))}
            </select>
            {errors.municipio && (
              <p className="text-[11px] text-destructive">
                {errors.municipio.message}
              </p>
            )}
          </div>

          <div className="space-y-1">
            <Label htmlFor="distrito" className="text-xs">
              Distrito (Normativa 2.0) *
            </Label>
            <select
              id="distrito"
              {...register("distrito")}
              className="w-full rounded-md border border-input bg-background px-2.5 py-1.5 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {distritosDisponibles.map((d) => (
                <option key={d.codigo} value={d.codigo}>
                  {d.valores}
                </option>
              ))}
            </select>
            {errors.distrito && (
              <p className="text-[11px] text-destructive">
                {errors.distrito.message}
              </p>
            )}
          </div>
        </div>

        <div className="space-y-1">
          <Label htmlFor="complemento" className="text-xs">
            Dirección Detallada (Calle, Número, Colonia) *
          </Label>
          <Textarea
            id="complemento"
            rows={2}
            placeholder="Calle principal #123, Colonia Escalón"
            {...register("complemento")}
          />
          {errors.complemento && (
            <p className="text-[11px] text-destructive">
              {errors.complemento.message}
            </p>
          )}
        </div>
      </div>

      <Button
        type="submit"
        className="w-full gap-2 mt-4"
        disabled={!isAdmin || mutation.isPending}
      >
        {mutation.isPending ? (
          <span className="inline-flex items-center gap-2">
            <LoginBrandSpinner variant="compact" />
            <span>Guardando datos fiscales…</span>
          </span>
        ) : (
          "Guardar datos fiscales"
        )}
      </Button>
    </form>
  );
}
