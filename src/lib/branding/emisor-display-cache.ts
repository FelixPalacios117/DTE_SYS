import type { Emisor } from "@/lib/api/types";

/** Solo nombre comercial / razón social para wordmark (sin datos fiscales mock). */
export const EMISOR_DISPLAY_CACHE_KEY = "dte_emisor_display_v2";

type EmisorDisplaySlice = Pick<Emisor, "nombre" | "nombreComercial">;

export function cacheEmisorDisplayProfile(emisor: Emisor | null | undefined): void {
  if (typeof window === "undefined" || !emisor?.nombre) return;
  const slice: EmisorDisplaySlice = {
    nombre: emisor.nombre,
    nombreComercial: emisor.nombreComercial,
  };
  try {
    localStorage.setItem(EMISOR_DISPLAY_CACHE_KEY, JSON.stringify(slice));
  } catch {
    /* ignore */
  }
}

export function readEmisorDisplayFromCache(): EmisorDisplaySlice | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(EMISOR_DISPLAY_CACHE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as EmisorDisplaySlice;
  } catch {
    return null;
  }
}