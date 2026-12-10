"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { saveMhCredentials } from "@/lib/api/emisor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ShieldCheck, ShieldAlert, KeyRound, Eye, EyeOff } from "lucide-react";
import { LoginBrandSpinner } from "@/components/login/login-brand-spinner";

const mhSchema = z.object({
  mhUser: z.string().min(4, "El usuario o NIT para MH es requerido"),
  mhPassword: z.string().min(4, "La clave de API MH es requerida"),
});

type MhFormValues = z.infer<typeof mhSchema>;

type MhCredentialsFormProps = {
  isConfigured: boolean;
};

export function MhCredentialsForm({ isConfigured }: MhCredentialsFormProps) {
  const queryClient = useQueryClient();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<MhFormValues>({
    resolver: zodResolver(mhSchema),
    defaultValues: {
      mhUser: "",
      mhPassword: "",
    },
  });

  const mutation = useMutation({
    mutationFn: saveMhCredentials,
    onSuccess: () => {
      toast.success("Credenciales de Hacienda guardadas y cifradas");
      reset();
      queryClient.invalidateQueries({ queryKey: ["emisor"] });
    },
    onError: (err: unknown) => {
      const msg =
        err instanceof Error ? err.message : "Error al guardar credenciales MH";
      toast.error(msg);
    },
  });

  const onSubmit = (values: MhFormValues) => {
    mutation.mutate({
      mhUser: values.mhUser.trim(),
      mhPassword: values.mhPassword.trim(),
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {/* Estado actual de credenciales */}
      <div className="flex items-center justify-between rounded-lg border p-3.5 bg-muted/20">
        <div className="space-y-0.5">
          <p className="text-xs font-semibold">Credenciales del Ministerio</p>
          <p className="text-[11px] text-muted-foreground">
            Acceso a /seguridad/auth para obtener el token de transmisión DTE.
          </p>
        </div>
        {isConfigured ? (
          <Badge className="bg-emerald-600 gap-1 text-[11px]">
            <ShieldCheck className="size-3.5" />
            Configuradas
          </Badge>
        ) : (
          <Badge variant="outline" className="gap-1 text-[11px] text-amber-600 border-amber-500/30">
            <ShieldAlert className="size-3.5" />
            Pendiente
          </Badge>
        )}
      </div>

      <div className="rounded-lg border border-primary/20 bg-primary/5 p-3 text-xs text-muted-foreground">
        <div className="flex items-start gap-2">
          <KeyRound className="size-4 text-primary shrink-0 mt-0.5" />
          <p>
            <strong>Seguridad fiscal:</strong> Las credenciales se almacenan
            cifradas con algoritmo AES en la base de datos de la API. Nunca se
            devuelven en texto claro ni se guardan en el navegador.
          </p>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="mhUser" className="text-xs">
          Usuario API Hacienda *
        </Label>
        <Input
          id="mhUser"
          placeholder="NIT del emisor sin guiones o código asignado"
          autoComplete="off"
          {...register("mhUser")}
        />
        {errors.mhUser && (
          <p className="text-[11px] text-destructive">{errors.mhUser.message}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="mhPassword" className="text-xs">
          Clave API Hacienda *
        </Label>
        <div className="relative">
          <Input
            id="mhPassword"
            type={showPassword ? "text" : "password"}
            placeholder="Clave de acceso al servicio de recepción DTE"
            autoComplete="new-password"
            className="pr-9"
            {...register("mhPassword")}
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            tabIndex={-1}
          >
            {showPassword ? (
              <EyeOff className="size-4" />
            ) : (
              <Eye className="size-4" />
            )}
          </button>
        </div>
        {errors.mhPassword && (
          <p className="text-[11px] text-destructive">
            {errors.mhPassword.message}
          </p>
        )}
      </div>

      <Button
        type="submit"
        className="w-full gap-2 mt-4"
        disabled={mutation.isPending}
      >
        {mutation.isPending ? (
          <span className="inline-flex items-center gap-2">
            <LoginBrandSpinner variant="compact" />
            <span>Guardando credenciales…</span>
          </span>
        ) : (
          "Guardar credenciales MH"
        )}
      </Button>
    </form>
  );
}

