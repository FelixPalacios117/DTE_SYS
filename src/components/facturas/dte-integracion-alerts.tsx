import { AlertTriangle, Info } from "lucide-react";
import type { DteFactura } from "@/lib/api/types";
import {
  isFirmaSimulada,
  isTransmisionSimulada,
} from "@/lib/dte/integracion-mh";

export function DteIntegracionAlerts({
  factura,
  className = "",
}: {
  factura: Pick<DteFactura, "respuestaMh" | "firmaJws" | "selloRecibido" | "_soloLecturaLocal">;
  className?: string;
}) {
  const firmaSim = isFirmaSimulada(factura);
  const txSim = isTransmisionSimulada(factura);
  const invalidacionSim = Boolean(
    factura.respuestaMh?._integracion?.invalidacionSimulada,
  );

  if (!firmaSim && !txSim && !invalidacionSim) return null;

  return (
    <div className={`space-y-2 ${className}`}>
      {firmaSim ? (
        <div className="flex gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-foreground">
          <AlertTriangle className="size-4 shrink-0 text-primary mt-0.5" />
          <p>
            Firma generada con <strong>certificado de desarrollo</strong> (P12 inválido o ausente).
            No es aceptable para transmisión real al MH hasta subir el certificado fiscal correcto.
          </p>
        </div>
      ) : null}
      {txSim ? (
        <div className="flex gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-foreground">
          <AlertTriangle className="size-4 shrink-0 text-primary mt-0.5" />
          <p>
            El <strong>sello mostrado es simulado</strong> (Fase 5 pendiente). Aún no hay recepción
            real en el Sistema de Transmisión 2.0 de Hacienda.
          </p>
        </div>
      ) : null}
      {invalidacionSim ? (
        <div className="flex gap-2.5 rounded-xl border border-border bg-muted/60 px-3.5 py-2.5 text-xs text-muted-foreground">
          <Info className="size-4 shrink-0 mt-0.5" />
          <p>Invalidación registrada solo en este sistema; evento MH EVT-INVALIDACION-v3 pendiente.</p>
        </div>
      ) : null}
    </div>
  );
}