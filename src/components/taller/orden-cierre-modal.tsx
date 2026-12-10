"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { EstadoOrdenTaller } from "@/lib/api/taller";

export type OrdenCierreValues = {
  fechaTermino: string;
  trabajoRealizado: string;
};

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  targetEstado: EstadoOrdenTaller;
  initialFechaTermino?: string;
  initialTrabajo?: string;
  firmaClientePresent?: boolean;
  onConfirm: (values: OrdenCierreValues) => void;
};

function toLocalInput(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function OrdenCierreModal({
  open,
  onOpenChange,
  targetEstado,
  initialFechaTermino,
  initialTrabajo,
  firmaClientePresent = true,
  onConfirm,
}: Props) {
  const [fechaTermino, setFechaTermino] = useState("");
  const [trabajoRealizado, setTrabajoRealizado] = useState("");
  const [prevOpen, setPrevOpen] = useState(open);

  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setFechaTermino(
        toLocalInput(initialFechaTermino) ||
          toLocalInput(new Date().toISOString()),
      );
      setTrabajoRealizado(initialTrabajo ?? "");
    }
  }

  const titulo =
    targetEstado === "DESPACHADO"
      ? "Confirmar despacho del vehículo"
      : "Cerrar trabajo — listo para entrega";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{titulo}</DialogTitle>
          <DialogDescription>
            Indica cuándo entregás el vehículo y qué trabajo se realizó. Son
            datos obligatorios para el historial del cliente.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          {targetEstado === "DESPACHADO" && !firmaClientePresent && (
            <p className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs text-amber-900 dark:text-amber-100">
              No hay firma del cliente guardada. Puedes despachar igual, pero conviene
              capturarla en la ficha antes de entregar el vehículo.
            </p>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="cierre-fecha">Fecha y hora de entrega / término</Label>
            <Input
              id="cierre-fecha"
              type="datetime-local"
              value={fechaTermino}
              onChange={(e) => setFechaTermino(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cierre-trabajo">Trabajo realizado</Label>
            <Textarea
              id="cierre-trabajo"
              rows={4}
              placeholder="Ej.: Cambio de aceite 5W-30, filtro de aceite y aire, revisión de frenos."
              value={trabajoRealizado}
              onChange={(e) => setTrabajoRealizado(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter className="gap-2 sm:gap-0">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            type="button"
            onClick={() => {
              if (!fechaTermino) return;
              if (trabajoRealizado.trim().length < 10) return;
              onConfirm({
                fechaTermino,
                trabajoRealizado: trabajoRealizado.trim(),
              });
              onOpenChange(false);
            }}
            disabled={!fechaTermino || trabajoRealizado.trim().length < 10}
          >
            Confirmar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}