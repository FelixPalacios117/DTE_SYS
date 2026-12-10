import { apiFetch } from "./client";
import type { Cliente, ClienteUpsertRequest } from "./types";

export async function fetchClientes(search?: string): Promise<Cliente[]> {
  const query = search && search.trim() ? `?search=${encodeURIComponent(search.trim())}` : "";
  return apiFetch<Cliente[]>(`/v1/clientes${query}`);
}

export async function fetchClienteById(id: string): Promise<Cliente> {
  return apiFetch<Cliente>(`/v1/clientes/${id}`);
}

export async function createCliente(data: ClienteUpsertRequest): Promise<Cliente> {
  return apiFetch<Cliente>("/v1/clientes", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateCliente(
  id: string,
  data: ClienteUpsertRequest,
): Promise<Cliente> {
  return apiFetch<Cliente>(`/v1/clientes/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteCliente(id: string): Promise<void> {
  await apiFetch<void>(`/v1/clientes/${id}`, {
    method: "DELETE",
  });
}