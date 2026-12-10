import Cookies from "js-cookie";

const TOKEN_COOKIE = "dte_access_token";
const REFRESH_COOKIE = "dte_refresh_token";

let memoryAccessToken: string | null = null;
let memoryRefreshToken: string | null = null;

export function getAccessToken(): string | null {
  return memoryAccessToken ?? Cookies.get(TOKEN_COOKIE) ?? null;
}

export function getRefreshToken(): string | null {
  return memoryRefreshToken ?? Cookies.get(REFRESH_COOKIE) ?? null;
}

export function setTokens(access: string, refresh: string): void {
  memoryAccessToken = access;
  memoryRefreshToken = refresh;
  // Cookie for middleware route protection (httpOnly would be better with BFF, but this is client-side)
  const isHttps =
    typeof window !== "undefined" && window.location.protocol === "https:";
  Cookies.set(TOKEN_COOKIE, access, {
    path: "/",
    sameSite: "lax",
    secure: isHttps,
    expires: 7, // 7 días
  });
  Cookies.set(REFRESH_COOKIE, refresh, {
    path: "/",
    sameSite: "lax",
    secure: isHttps,
    expires: 30, // 30 días
  });
}

export function clearTokens(): void {
  memoryAccessToken = null;
  memoryRefreshToken = null;
  Cookies.remove(TOKEN_COOKIE, { path: "/" });
  Cookies.remove(REFRESH_COOKIE, { path: "/" });
}
