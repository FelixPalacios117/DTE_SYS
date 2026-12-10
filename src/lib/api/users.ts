import { apiFetch } from "./client";

export type UserRole = "ADMIN" | "OPERADOR";
export type UserStatus = "ACTIVO" | "INACTIVO";

export type OrgUser = {
  id: string;
  email: string;
  name: string | null;
  role: UserRole;
  status: UserStatus;
  organizationId: string;
  createdAt: string;
  updatedAt: string;
};

export type CreateUserPayload = {
  email: string;
  name: string;
  password: string;
  role: UserRole;
};

export type UpdateUserPayload = {
  name?: string;
  role?: UserRole;
  status?: UserStatus;
  password?: string;
};

export function fetchUsers(): Promise<OrgUser[]> {
  return apiFetch<OrgUser[]>("/v1/users");
}

export function createUser(payload: CreateUserPayload): Promise<OrgUser> {
  return apiFetch<OrgUser>("/v1/users", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateUser(
  id: string,
  payload: UpdateUserPayload,
): Promise<OrgUser> {
  return apiFetch<OrgUser>(`/v1/users/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function deleteUser(id: string): Promise<{ deleted: boolean; id: string }> {
  return apiFetch<{ deleted: boolean; id: string }>(`/v1/users/${id}`, {
    method: "DELETE",
  });
}
