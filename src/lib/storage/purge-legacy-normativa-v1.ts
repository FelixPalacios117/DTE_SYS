/** Claves del MVP / normativa anterior; eliminar en arranque (solo Normativa DTE 2.0). */
const LEGACY_STORAGE_KEYS = [
  "dte_local_facturas_v1",
  "dte_local_emisor_v1",
  "dte_local_clientes_v1",
  "dte_local_productos_v1",
] as const;

let purged = false;

export function purgeLegacyNormativaV1Storage(): void {
  if (purged || typeof window === "undefined") return;
  purged = true;
  for (const key of LEGACY_STORAGE_KEYS) {
    try {
      localStorage.removeItem(key);
    } catch {
      /* ignore */
    }
  }
}