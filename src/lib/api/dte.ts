import { apiFetch, apiFetchResponse, ApiError } from "./client";
import { formatMhError } from "../dte/mh-errors";
import type {
  DteFactura,
  CreateDteDraftRequest,
} from "./types";

export function formatDteApiError(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.validationErrors?.length) {
      const lines = err.validationErrors
        .slice(0, 6)
        .map((e) => (e.path ? `${e.path}: ${e.message}` : e.message));
      const extra =
        err.validationErrors.length > 6
          ? ` (+${err.validationErrors.length - 6} más)`
          : "";
      return `Validación DTE: ${lines.join(" · ")}${extra}`;
    }
    return formatMhError(err.message);
  }
  return formatMhError(err, "Error desconocido");
}

export async function fetchDtes(filters?: {
  estado?: string;
  search?: string;
}): Promise<DteFactura[]> {
  const params = new URLSearchParams();
  if (filters?.estado && filters.estado !== "TODOS") params.append("estado", filters.estado);
  if (filters?.search) params.append("search", filters.search);
  const query = params.toString() ? `?${params.toString()}` : "";
  return apiFetch<DteFactura[]>(`/v1/dte${query}`);
}

export async function fetchDteById(id: string): Promise<DteFactura> {
  return apiFetch<DteFactura>(`/v1/dte/${id}`);
}

export async function createDteDraft(data: CreateDteDraftRequest): Promise<DteFactura> {
  return apiFetch<DteFactura>("/v1/dte/borrador", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function firmarDte(id: string): Promise<DteFactura> {
  return apiFetch<DteFactura>(`/v1/dte/${id}/firmar`, {
    method: "POST",
  });
}

export async function sincronizarDteMh(id: string): Promise<DteFactura> {
  return apiFetch<DteFactura>(`/v1/dte/${id}/sincronizar-mh`, {
    method: "POST",
  });
}

export async function transmitirDte(id: string): Promise<DteFactura> {
  return apiFetch<DteFactura>(`/v1/dte/${id}/transmitir`, {
    method: "POST",
  });
}

export async function invalidarDte(id: string, motivo?: string): Promise<DteFactura> {
  return apiFetch<DteFactura>(`/v1/dte/${id}/invalidar`, {
    method: "POST",
    body: JSON.stringify({ motivo }),
  });
}

export async function deleteDte(id: string): Promise<void> {
  await apiFetch<void>(`/v1/dte/${id}`, {
    method: "DELETE",
  });
}

export async function downloadDtePdf(id: string, numeroControl?: string): Promise<void> {
  const res = await apiFetchResponse(`/v1/dte/${id}/pdf`);
  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = `Factura-${numeroControl || id}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

export async function enviarDteCorreo(
  id: string,
  email?: string,
): Promise<{ sent: boolean; to: string; messageId?: string }> {
  return apiFetch<{ sent: boolean; to: string; messageId?: string }>(
    `/v1/dte/${id}/enviar-correo`,
    {
      method: "POST",
      body: JSON.stringify(email ? { email } : {}),
    },
  );
}