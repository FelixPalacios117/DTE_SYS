import { getApiBaseUrl } from "./config";
import {
  getAccessToken,
  getRefreshToken,
  setTokens,
  clearTokens,
} from "../auth/token-storage";

export type ApiValidationIssue = {
  path: string;
  message: string;
};

export class ApiError extends Error {
  readonly status?: number;
  readonly validationErrors?: ApiValidationIssue[];

  constructor(
    message: string,
    status?: number,
    validationErrors?: ApiValidationIssue[],
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.validationErrors = validationErrors;
  }
}

export type ApiFetchOptions = RequestInit;

/** Sin límite, un API colgado deja login y arranque de sesión esperando indefinidamente. */
const REQUEST_TIMEOUT_MS = 12_000;

function normalizeFetchFailure(cause: unknown): ApiError {
  if (cause instanceof ApiError) return cause;
  if (cause instanceof Error) {
    if (cause.name === "AbortError" || cause.name === "TimeoutError") {
      return new ApiError(
        "La solicitud tardó demasiado o fue cancelada. Verifique que el API esté en ejecución.",
      );
    }
    return new ApiError(cause.message);
  }
  return new ApiError("No se pudo conectar con el API");
}

function withTimeout(init: RequestInit): RequestInit {
  if (init.signal || typeof AbortSignal === "undefined" || !("timeout" in AbortSignal)) {
    return init;
  }
  return { ...init, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) };
}

let refreshPromise: Promise<boolean> | null = null;

async function tryRefresh(): Promise<boolean> {
  const rt = getRefreshToken();
  if (!rt) return false;

  // Si ya hay una renovación en curso por peticiones simultáneas, reutilizar la misma promesa
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    try {
      const url = `${getApiBaseUrl()}/v1/auth/refresh`;
      const res = await fetch(
        url,
        withTimeout({
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refreshToken: rt }),
        }),
      );
      if (!res.ok) return false;
      const data = await res.json();
      setTokens(data.accessToken, data.refreshToken);
      return true;
    } catch {
      return false;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

export async function apiFetchResponse(
  path: string,
  options: ApiFetchOptions = {},
): Promise<Response> {
  const init = { ...options };
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${getApiBaseUrl()}${normalizedPath}`;

  const headers = new Headers(init.headers);

  // Auto-inject auth token
  const token = getAccessToken();
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  // Auto-set JSON content type for non-FormData bodies
  if (
    init.body &&
    !(init.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(url, withTimeout({ ...init, headers }));
  } catch (cause) {
    throw normalizeFetchFailure(cause);
  }

  const isAuthEndpoint =
    normalizedPath.includes("/auth/login") ||
    normalizedPath.includes("/auth/register") ||
    normalizedPath.includes("/auth/refresh");

  // 401 → intentar renovar token una vez (solo para endpoints protegidos, no login/register)
  if (response.status === 401 && token && !isAuthEndpoint) {
    const refreshed = await tryRefresh();
    if (refreshed) {
      const retryHeaders = new Headers(init.headers);
      const newToken = getAccessToken();
      if (newToken) retryHeaders.set("Authorization", `Bearer ${newToken}`);
      if (
        init.body &&
        !(init.body instanceof FormData) &&
        !retryHeaders.has("Content-Type")
      ) {
        retryHeaders.set("Content-Type", "application/json");
      }
      try {
        response = await fetch(url, withTimeout({ ...init, headers: retryHeaders }));
      } catch (cause) {
        throw normalizeFetchFailure(cause);
      }
    }
    if (response.status === 401) {
      clearTokens();
      throw new ApiError("Sesión expirada", 401);
    }
  }

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    let errorMessage = text || `Error HTTP ${response.status}`;
    let validationErrors: ApiValidationIssue[] | undefined;
    try {
      const parsed = JSON.parse(text);
      const msg = parsed?.message;
      if (typeof msg === "string") {
        errorMessage = msg;
      } else if (Array.isArray(msg)) {
        errorMessage = msg.join(", ");
      } else if (msg && typeof msg === "object") {
        if (typeof msg.message === "string") {
          errorMessage = msg.message;
        }
        if (Array.isArray(msg.validationErrors)) {
          validationErrors = msg.validationErrors as ApiValidationIssue[];
        }
      }
      if (!validationErrors && Array.isArray(parsed?.validationErrors)) {
        validationErrors = parsed.validationErrors as ApiValidationIssue[];
      }
      if (typeof parsed?.error === "string" && errorMessage === text) {
        errorMessage = parsed.error;
      }
    } catch {
      // no es JSON, se conserva text
    }
    throw new ApiError(errorMessage, response.status, validationErrors);
  }

  return response;
}

export async function apiFetch<T>(
  path: string,
  options: ApiFetchOptions = {},
): Promise<T> {
  const response = await apiFetchResponse(path, options);

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  if (!text || text.trim() === "") {
    return undefined as T;
  }

  try {
    return JSON.parse(text) as T;
  } catch {
    const contentType = response.headers.get("content-type") ?? "";
    if (!contentType.includes("application/json")) {
      throw new ApiError(
        "El servidor respondió con un formato inesperado. Confirme VITE_API_URL y que el backend esté activo.",
        response.status,
      );
    }
    throw new ApiError("Respuesta JSON inválida del servidor", response.status);
  }
}
