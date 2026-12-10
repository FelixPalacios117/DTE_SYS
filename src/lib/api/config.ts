const DEFAULT_API_URL = "http://localhost:3001";

export function getApiBaseUrl(): string {
  const fromEnv = import.meta.env.VITE_API_URL?.trim();
  const base = fromEnv && fromEnv.length > 0 ? fromEnv : DEFAULT_API_URL;
  return base.replace(/\/$/, "");
}
