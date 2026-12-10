import { apiFetch } from "./client";
import type { Producto, ProductoUpsertRequest } from "./types";

export async function fetchProductos(search?: string): Promise<Producto[]> {
  const query = search && search.trim() ? `?search=${encodeURIComponent(search.trim())}` : "";
  return apiFetch<Producto[]>(`/v1/productos${query}`);
}

export async function fetchProductoById(id: string): Promise<Producto> {
  return apiFetch<Producto>(`/v1/productos/${id}`);
}

export async function createProducto(data: ProductoUpsertRequest): Promise<Producto> {
  return apiFetch<Producto>("/v1/productos", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateProducto(
  id: string,
  data: ProductoUpsertRequest,
): Promise<Producto> {
  return apiFetch<Producto>(`/v1/productos/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteProducto(id: string): Promise<void> {
  await apiFetch<void>(`/v1/productos/${id}`, {
    method: "DELETE",
  });
}

export async function ajustarStockProducto(
  id: string,
  cantidad: number,
): Promise<Producto> {
  return apiFetch<Producto>(`/v1/productos/${id}/stock`, {
    method: "PATCH",
    body: JSON.stringify({ cantidad }),
  });
}