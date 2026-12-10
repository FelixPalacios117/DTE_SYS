"use client";

import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Camera, Trash2, ImagePlus } from "lucide-react";
import {
  deleteOrdenTallerFoto,
  fetchTallerFotoObjectUrl,
  uploadOrdenTallerFoto,
  type OrdenIngresoFoto,
} from "@/lib/api/taller";
import { formatDteApiError } from "@/lib/api/dte";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const ETIQUETAS = ["Frente", "Posterior", "Lateral", "Daño", "Interior", "Otro"];

type Props = {
  ordenId: string;
  initialFotos?: OrdenIngresoFoto[];
  readOnly?: boolean;
};

function FotoThumb({
  ordenId,
  foto,
  onRemove,
  readOnly,
}: {
  ordenId: string;
  foto: OrdenIngresoFoto;
  onRemove?: () => void;
  readOnly?: boolean;
}) {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;
    fetchTallerFotoObjectUrl(ordenId, foto.id)
      .then((url) => {
        if (!active) {
          URL.revokeObjectURL(url);
          return;
        }
        objectUrl = url;
        setSrc(url);
      })
      .catch(() => setSrc(null));
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [ordenId, foto.id]);

  return (
    <div className="relative aspect-square rounded-lg overflow-hidden border border-border/60 bg-muted/30">
      {src ? (
        <img src={src} alt={foto.etiqueta || "Foto vehículo"} className="size-full object-cover" />
      ) : (
        <div className="size-full flex items-center justify-center text-[10px] text-muted-foreground">
          Cargando…
        </div>
      )}
      {foto.etiqueta && (
        <span className="absolute bottom-0 inset-x-0 bg-black/55 text-white text-[10px] px-1.5 py-0.5 truncate">
          {foto.etiqueta}
        </span>
      )}
      {!readOnly && onRemove && (
        <button
          type="button"
          className="absolute top-1 right-1 rounded-md bg-black/50 p-1 text-white hover:bg-destructive cursor-pointer"
          onClick={onRemove}
        >
          <Trash2 className="size-3.5" />
        </button>
      )}
    </div>
  );
}

export function OrdenFotosSection({
  ordenId,
  initialFotos = [],
  readOnly = false,
}: Props) {
  const queryClient = useQueryClient();
  const [fotos, setFotos] = useState(initialFotos);
  const [prevInitialFotos, setPrevInitialFotos] = useState(initialFotos);
  const [etiqueta, setEtiqueta] = useState("Frente");

  if (initialFotos !== prevInitialFotos) {
    setPrevInitialFotos(initialFotos);
    setFotos(initialFotos);
  }

  const uploadMutation = useMutation({
    mutationFn: (file: File) =>
      uploadOrdenTallerFoto(ordenId, file, etiqueta),
    onSuccess: (orden) => {
      setFotos(orden.fotos ?? []);
      queryClient.setQueryData(["taller-orden", ordenId], orden);
      toast.success("Foto guardada");
    },
    onError: (err) => toast.error(formatDteApiError(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: (fotoId: string) => deleteOrdenTallerFoto(ordenId, fotoId),
    onSuccess: (orden) => {
      setFotos(orden.fotos ?? []);
      queryClient.setQueryData(["taller-orden", ordenId], orden);
      toast.success("Foto eliminada");
    },
    onError: (err) => toast.error(formatDteApiError(err)),
  });

  const onPickFile = (file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Solo imágenes");
      return;
    }
    uploadMutation.mutate(file);
  };

  return (
    <Card className="taller-soft-panel border-0 shadow-none">
      <CardHeader className="px-5 py-3 border-b border-border/40">
        <CardTitle className="text-sm font-semibold flex items-center gap-2">
          <Camera className="size-4 text-primary/80" />
          Fotos del vehículo
          <span className="text-muted-foreground font-normal text-xs">
            ({fotos.length}/12)
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-5 space-y-3">
        {!readOnly && fotos.length < 12 && (
          <div className="flex flex-wrap items-end gap-2">
            <div className="space-y-1">
              <label className="text-[10px] text-muted-foreground uppercase font-semibold">
                Etiqueta
              </label>
              <Input
                list="foto-etiquetas-taller"
                value={etiqueta}
                onChange={(e) => setEtiqueta(e.target.value)}
                className="h-9 w-36 text-sm"
              />
              <datalist id="foto-etiquetas-taller">
                {ETIQUETAS.map((e) => (
                  <option key={e} value={e} />
                ))}
              </datalist>
            </div>
            <label
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-input bg-secondary px-3 text-xs font-medium shadow-xs hover:bg-secondary/80"
            >
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                capture="environment"
                className="sr-only"
                disabled={uploadMutation.isPending}
                onChange={(e) => {
                  onPickFile(e.target.files?.[0] ?? null);
                  e.target.value = "";
                }}
              />
              <ImagePlus className="size-4" />
              {uploadMutation.isPending ? "Subiendo…" : "Tomar / subir"}
            </label>
          </div>
        )}

        {fotos.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Sin fotos. Guarde la ficha primero y agregue imágenes de recepción.
          </p>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
            {fotos.map((f) => (
              <FotoThumb
                key={f.id}
                ordenId={ordenId}
                foto={f}
                readOnly={readOnly}
                onRemove={() => deleteMutation.mutate(f.id)}
              />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}