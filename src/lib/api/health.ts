import { apiFetch } from "./client";

export type HealthResponse = {
  status: string;
  database?: string;
  timestamp?: string;
};

export async function fetchHealth(): Promise<HealthResponse> {
  return apiFetch<HealthResponse>("/v1/health", { cache: "no-store" });
}