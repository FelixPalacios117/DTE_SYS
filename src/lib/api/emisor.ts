import { apiFetch } from "./client";
import type {
  Emisor,
  EmisorUpsertRequest,
  MhCredentialsRequest,
} from "./types";
import { cacheEmisorDisplayProfile } from "@/lib/branding/emisor-display-cache";

export async function fetchEmisor(): Promise<Emisor | null> {
  try {
    const emisor = await apiFetch<Emisor | null>("/v1/emisor");
    if (emisor?.nombre) {
      cacheEmisorDisplayProfile(emisor);
    }
    return emisor ?? null;
  } catch (e: unknown) {
    if (
      e &&
      typeof e === "object" &&
      "status" in e &&
      (e as { status: number }).status === 404
    ) {
      return null;
    }
    throw e;
  }
}

export async function upsertEmisor(
  data: EmisorUpsertRequest,
): Promise<Emisor> {
  const emisor = await apiFetch<Emisor>("/v1/emisor", {
    method: "PUT",
    body: JSON.stringify(data),
  });
  cacheEmisorDisplayProfile(emisor);
  return emisor;
}

export async function saveMhCredentials(
  data: MhCredentialsRequest,
): Promise<void> {
  return apiFetch<void>("/v1/emisor/mh-credentials", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export type MhProbarAuthResult = {
  ok: boolean;
  ambiente: string;
  tokenExpiresAt: string;
  message: string;
};

/** Llama POST /seguridad/auth del MH con las credenciales guardadas (solo admin). */
export async function probarAutenticacionMh(): Promise<MhProbarAuthResult> {
  return apiFetch<MhProbarAuthResult>("/v1/mh/probar-auth", {
    method: "POST",
  });
}

export async function uploadCertificate(
  file: File,
  password: string,
): Promise<void> {
  const base64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  return apiFetch<void>("/v1/emisor/certificate", {
    method: "POST",
    body: JSON.stringify({
      certificateP12Base64: base64,
      certificatePassword: password,
    }),
  });
}