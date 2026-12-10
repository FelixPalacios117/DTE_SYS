import { apiFetch } from "./client";
import type {
  LoginRequest,
  RegisterRequest,
  AuthResponse,
  RefreshRequest,
  UserProfile,
} from "./types";

export async function login(data: LoginRequest): Promise<AuthResponse> {
  return apiFetch<AuthResponse>("/v1/auth/login", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function register(data: RegisterRequest): Promise<AuthResponse> {
  return apiFetch<AuthResponse>("/v1/auth/register", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function refreshToken(
  data: RefreshRequest,
): Promise<AuthResponse> {
  return apiFetch<AuthResponse>("/v1/auth/refresh", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function fetchMe(): Promise<UserProfile> {
  return apiFetch<UserProfile>("/v1/auth/me");
}
