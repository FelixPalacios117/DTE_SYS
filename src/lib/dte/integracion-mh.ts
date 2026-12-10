import type { DteFactura, RespuestaMh } from "@/lib/api/types";

export type IntegracionMhMeta = {
  firmaSimulada?: boolean;
  transmisionSimulada?: boolean;
};

export function getIntegracionMhMeta(
  respuestaMh?: RespuestaMh | null,
): IntegracionMhMeta | null {
  if (!respuestaMh) return null;
  const raw = respuestaMh._integracion;
  if (!raw || typeof raw !== "object") return null;
  return raw as IntegracionMhMeta;
}

export function isFirmaSimulada(factura: Pick<DteFactura, "respuestaMh" | "firmaJws">): boolean {
  return Boolean(
    getIntegracionMhMeta(factura.respuestaMh)?.firmaSimulada ||
      factura.firmaJws?.includes(".mock_signature_hash"),
  );
}

export function isTransmisionSimulada(
  factura: Pick<DteFactura, "respuestaMh">,
): boolean {
  return Boolean(getIntegracionMhMeta(factura.respuestaMh)?.transmisionSimulada);
}