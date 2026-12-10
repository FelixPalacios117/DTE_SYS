import { readEmisorDisplayFromCache } from "./emisor-display-cache";

const USER_CACHE_KEY = "dte_user_profile";

/** Nombre por defecto si no hay emisor ni variable de entorno (p. ej. primer arranque). */
export const FALLBACK_TALLER_DISPLAY_NAME = "Pro Express";

/** Subtítulo bajo el nombre (p. ej. segunda línea del splash). */
export const DEFAULT_TALLER_TAGLINE = "Taller Automotriz";

/** Rojo del wordmark original (PRO negro + EXPRESS rojo). */
export const BRAND_LOGO_RED = "#c02828";

function fromEnv(): string | undefined {
  const v = import.meta.env.VITE_TALLER_DISPLAY_NAME?.trim();
  return v || undefined;
}

function pickEmisorName(raw: unknown): string | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const e = raw as { nombreComercial?: string; nombre?: string };
  const comercial = e.nombreComercial?.trim();
  if (comercial) return comercial;
  const razon = e.nombre?.trim();
  if (razon) return razon;
  return undefined;
}

function pickOrgName(raw: unknown): string | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const name = (raw as { organizationName?: string }).organizationName?.trim();
  return name || undefined;
}

/** SSR / primer paint: solo env o fallback (sin localStorage). */
export function getTallerDisplayNameStatic(): string {
  return fromEnv() ?? FALLBACK_TALLER_DISPLAY_NAME;
}

/** Cliente: env → emisor en caché → org del último usuario → fallback. */
export function getTallerDisplayName(): string {
  const env = fromEnv();
  if (env) return env;

  if (typeof window === "undefined") {
    return FALLBACK_TALLER_DISPLAY_NAME;
  }

  const emisorCached = readEmisorDisplayFromCache();
  if (emisorCached) {
    const name = pickEmisorName(emisorCached);
    if (name) return name;
  }

  try {
    const userRaw = localStorage.getItem(USER_CACHE_KEY);
    if (userRaw) {
      const org = pickOrgName(JSON.parse(userRaw));
      if (org) return org;
    }
  } catch {
    /* ignore */
  }

  return FALLBACK_TALLER_DISPLAY_NAME;
}

/** Texto del spinner: mayúsculas, espacios colapsados (sin recortar el nombre legal). */
export function formatSpinnerLabel(name: string): string {
  return name.replace(/\s+/g, " ").trim().toUpperCase();
}

function taglineFromEnv(): string | undefined {
  const v = import.meta.env.VITE_TALLER_TAGLINE?.trim();
  if (v === "") return "";
  return v || undefined;
}

/** Subtítulo del spinner (env o «Taller Automotriz»). Cadena vacía = sin segunda fila. */
export function getTallerTaglineStatic(): string {
  const env = taglineFromEnv();
  if (env !== undefined) return env;
  return DEFAULT_TALLER_TAGLINE;
}

export function getTallerTagline(): string {
  return getTallerTaglineStatic();
}

/** Si el nombre es «Pro Express», separa PRO / EXPRESS como en el logo. */
export function splitProExpressSpinner(label: string): { pro: string; express: string } | null {
  const norm = label.replace(/\s+/g, " ").trim().toUpperCase();
  if (norm === "PRO EXPRESS" || norm === "PROEXPRESS") {
    return { pro: "PRO", express: "EXPRESS" };
  }
  return null;
}