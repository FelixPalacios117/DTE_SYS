"use client";

import { useState, useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { uploadCertificate } from "@/lib/api/emisor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  FileCheck2,
  FileQuestion,
  Lock,
  UploadCloud,
  FileCode,
  X,
} from "lucide-react";
import { LoginBrandSpinner } from "@/components/login/login-brand-spinner";

type CertificateUploadProps = {
  isUploaded: boolean;
};

export function CertificateUpload({ isUploaded }: CertificateUploadProps) {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState("");

  const mutation = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error("Debes seleccionar un archivo .p12");
      if (!password)
        throw new Error("Ingresa la contraseña del certificado de firma");
      return uploadCertificate(file, password);
    },
    onSuccess: () => {
      toast.success("Certificado de firma cargado y verificado correctamente");
      setFile(null);
      setPassword("");
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      queryClient.invalidateQueries({ queryKey: ["emisor"] });
    },
    onError: (err: unknown) => {
      const msg =
        err instanceof Error ? err.message : "Error al subir el certificado";
      toast.error(msg);
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;

    if (!selected.name.toLowerCase().endsWith(".p12")) {
      toast.error("El archivo debe tener extensión .p12 (PKCS#12)");
      e.target.value = "";
      return;
    }

    if (selected.size > 5 * 1024 * 1024) {
      toast.error("El archivo excede el tamaño máximo permitido (5 MB)");
      e.target.value = "";
      return;
    }

    setFile(selected);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutation.mutate();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Estado actual del certificado */}
      <div className="flex items-center justify-between rounded-lg border p-3.5 bg-muted/20">
        <div className="space-y-0.5">
          <p className="text-xs font-semibold">Certificado de Firma Electrónica</p>
          <p className="text-[11px] text-muted-foreground">
            Formato PKCS#12 (.p12) emitido por la autoridad certificadora del MH.
          </p>
        </div>
        {isUploaded ? (
          <Badge className="bg-emerald-600 gap-1 text-[11px]">
            <FileCheck2 className="size-3.5" />
            Certificado listo
          </Badge>
        ) : (
          <Badge
            variant="outline"
            className="gap-1 text-[11px] text-amber-600 border-amber-500/30"
          >
            <FileQuestion className="size-3.5" />
            Sin certificado
          </Badge>
        )}
      </div>

      <div className="rounded-lg border border-primary/20 bg-primary/5 p-3 text-xs text-muted-foreground">
        <div className="flex items-start gap-2">
          <Lock className="size-4 text-primary shrink-0 mt-0.5" />
          <p>
            <strong>Firma digital JWS (Fase 4):</strong> El certificado se usa en el
            backend para generar la firma electrónica compacta RS512 de cada DTE.
            Se almacena cifrado en el servidor; nunca en el navegador o
            localStorage.
          </p>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="cert-file" className="text-xs">
          Archivo del Certificado (.p12) *
        </Label>
        <div className="relative">
          <Input
            id="cert-file"
            ref={fileInputRef}
            type="file"
            accept=".p12"
            onChange={handleFileChange}
            className="cursor-pointer file:cursor-pointer"
          />
        </div>
        {file && (
          <div className="flex items-center justify-between rounded-md bg-emerald-500/10 px-2.5 py-1.5 text-[11px] text-emerald-700 dark:text-emerald-400">
            <div className="flex items-center gap-1.5 truncate">
              <FileCode className="size-3.5 shrink-0" />
              <span className="truncate">
                {file.name} ({(file.size / 1024).toFixed(1)} KB)
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setFile(null);
                if (fileInputRef.current) fileInputRef.current.value = "";
              }}
              className="ml-2 inline-flex items-center gap-1 text-muted-foreground hover:text-foreground shrink-0"
              title="Quitar archivo"
            >
              <X className="size-3.5" />
              <span className="text-[10px]">Quitar</span>
            </button>
          </div>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="cert-password" className="text-xs">
          Contraseña del Certificado *
        </Label>
        <Input
          id="cert-password"
          type="password"
          placeholder="Contraseña con la que se exportó el archivo .p12"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
        />
      </div>

      <Button
        type="submit"
        className="w-full gap-2 mt-4"
        disabled={!file || !password || mutation.isPending}
      >
        {mutation.isPending ? (
          <span className="inline-flex items-center gap-2">
            <LoginBrandSpinner variant="compact" />
            <span>Subiendo y validando certificado…</span>
          </span>
        ) : (
          <>
            <UploadCloud className="size-4" />
            Subir certificado de firma
          </>
        )}
      </Button>
    </form>
  );
}

