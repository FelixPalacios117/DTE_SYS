import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createUser,
  deleteUser,
  fetchUsers,
  updateUser,
  type OrgUser,
  type UserRole,
  type UserStatus,
} from "@/lib/api/users";
import { useAuth } from "@/lib/auth/auth-context";
import { LoginBrandSpinner } from "@/components/login/login-brand-spinner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Lock,
  Pencil,
  Power,
  RefreshCw,
  Search,
  Shield,
  Trash2,
  UserCog,
  UserPlus,
  Users,
  X,
} from "lucide-react";

type UserFilter = "TODOS" | "ADMIN" | "OPERADOR" | "INACTIVO";
const PAGE_SIZE = 10;

function initials(name?: string | null, email?: string) {
  const base = (name || email || "US").trim();
  const parts = base.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return base.slice(0, 2).toUpperCase();
}

export function UsersPanel({ isAdmin }: { isAdmin: boolean }) {
  const auth = useAuth();
  const currentUserId = auth.status === "authenticated" ? auth.user?.id : null;
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [filtro, setFiltro] = useState<UserFilter>("TODOS");
  const [page, setPage] = useState(1);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<OrgUser | null>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("OPERADOR");
  const [status, setStatus] = useState<UserStatus>("ACTIVO");

  const {
    data: users = [],
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ["org-users"],
    queryFn: fetchUsers,
    enabled: isAdmin,
  });

  const openUserDialog = (user: OrgUser | null) => {
    setEditingUser(user);
    if (user) {
      setName(user.name || "");
      setEmail(user.email);
      setPassword("");
      setRole(user.role);
      setStatus(user.status);
    } else {
      setName("");
      setEmail("");
      setPassword("");
      setRole("OPERADOR");
      setStatus("ACTIVO");
    }
    setDialogOpen(true);
  };

  const createMutation = useMutation({
    mutationFn: createUser,
    onSuccess: (created) => {
      toast.success(`Usuario ${created.name || created.email} creado`);
      queryClient.invalidateQueries({ queryKey: ["org-users"] });
      setDialogOpen(false);
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : "Error al crear usuario");
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: Parameters<typeof updateUser>[1];
    }) => updateUser(id, payload),
    onSuccess: (updated) => {
      toast.success(`Usuario ${updated.name || updated.email} actualizado`);
      queryClient.invalidateQueries({ queryKey: ["org-users"] });
      setDialogOpen(false);
    },
    onError: (err: unknown) => {
      toast.error(
        err instanceof Error ? err.message : "Error al actualizar usuario",
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteUser,
    onSuccess: () => {
      toast.success("Usuario eliminado");
      queryClient.invalidateQueries({ queryKey: ["org-users"] });
    },
    onError: (err: unknown) => {
      toast.error(
        err instanceof Error ? err.message : "Error al eliminar usuario",
      );
    },
  });

  const counts = useMemo(() => {
    const admins = users.filter((u) => u.role === "ADMIN").length;
    const operadores = users.filter((u) => u.role === "OPERADOR").length;
    const inactivos = users.filter((u) => u.status === "INACTIVO").length;
    return {
      total: users.length,
      admins,
      operadores,
      inactivos,
    };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (filtro === "ADMIN" && u.role !== "ADMIN") return false;
      if (filtro === "OPERADOR" && u.role !== "OPERADOR") return false;
      if (filtro === "INACTIVO" && u.status !== "INACTIVO") return false;
      if (!q) return true;
      return (
        (u.name || "").toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q)
      );
    });
  }, [users, filtro, search]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedUsers = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredUsers.slice(start, start + PAGE_SIZE);
  }, [filteredUsers, safePage]);

  if (!isAdmin) {
    return (
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-800 dark:text-amber-200 flex items-center gap-2.5">
        <Lock className="size-4 shrink-0" />
        <span>
          Solo un usuario <strong>Administrador</strong> puede crear o gestionar
          cuentas de acceso.
        </span>
      </div>
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("El nombre es obligatorio");
      return;
    }

    if (editingUser) {
      if (password && password.length < 6) {
        toast.error("La nueva contraseña debe tener al menos 6 caracteres");
        return;
      }
      updateMutation.mutate({
        id: editingUser.id,
        payload: {
          name: name.trim(),
          role,
          status,
          ...(password ? { password } : {}),
        },
      });
    } else {
      if (!email.trim() || !email.includes("@")) {
        toast.error("Ingresa un correo electrónico válido");
        return;
      }
      if (password.length < 6) {
        toast.error("La contraseña debe tener al menos 6 caracteres");
        return;
      }
      createMutation.mutate({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        role,
      });
    }
  };

  const toggleStatus = (user: OrgUser) => {
    const nextStatus: UserStatus =
      user.status === "ACTIVO" ? "INACTIVO" : "ACTIVO";
    updateMutation.mutate({ id: user.id, payload: { status: nextStatus } });
  };

  const isSaving = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="space-y-3.5">
      {/* Toolbar escalable: filtros + buscador + botón crear */}
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="taller-seg-control inline-flex flex-wrap self-start">
          {(
            [
              { id: "TODOS", label: "Todos", count: counts.total },
              { id: "ADMIN", label: "Admins", count: counts.admins },
              { id: "OPERADOR", label: "Operadores", count: counts.operadores },
              { id: "INACTIVO", label: "Inactivos", count: counts.inactivos },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              data-active={filtro === tab.id}
              onClick={() => {
                setFiltro(tab.id);
                setPage(1);
              }}
              className={cn(
                "taller-filter-chip rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer border border-transparent",
                filtro !== tab.id &&
                  "text-muted-foreground hover:text-foreground",
              )}
            >
              {tab.label}
              <span className="ml-1 tabular-nums opacity-70">{tab.count}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="taller-search-bar flex items-center w-full sm:w-72">
            <div className="taller-search-input-wrap relative flex-1 min-w-0">
              <Search className="size-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                type="search"
                placeholder="Buscar por nombre o correo"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className={cn(
                  "pl-8 h-7 sm:h-7 py-0 text-xs border-0 bg-transparent dark:bg-transparent shadow-none focus-visible:ring-0",
                  search ? "pr-7" : "pr-2.5",
                )}
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-1.5 top-1/2 flex size-5 -translate-y-1/2 items-center justify-center rounded text-muted-foreground hover:text-foreground cursor-pointer"
                  title="Limpiar búsqueda"
                >
                  <X className="size-3" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => void refetch()}
              disabled={isFetching}
              className="taller-refresh-btn size-7 shrink-0 flex items-center justify-center cursor-pointer disabled:opacity-50"
              title="Actualizar usuarios"
            >
              <RefreshCw
                className={cn("size-3.5", isFetching && "animate-spin")}
              />
            </button>
          </div>

          <button
            type="button"
            onClick={() => openUserDialog(null)}
            className="taller-btn-primary inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-[11px] font-semibold text-primary-foreground hover:bg-primary/92 transition-colors cursor-pointer shrink-0"
          >
            <UserPlus className="size-3.5" />
            Nuevo usuario
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex min-h-[180px] items-center justify-center">
          <LoginBrandSpinner />
        </div>
      ) : isError ? (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/8 p-4 flex items-center justify-between gap-3 text-xs text-rose-700 dark:text-rose-300">
          <span>
            {error instanceof Error
              ? error.message
              : "No se pudo cargar la lista de usuarios."}
          </span>
          <button
            type="button"
            onClick={() => void refetch()}
            className="h-7 px-3 rounded-lg border border-rose-500/30 font-semibold hover:bg-rose-500/10 cursor-pointer"
          >
            Reintentar
          </button>
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="p-8 text-center space-y-2 border border-dashed border-border rounded-xl">
          <Users className="size-8 mx-auto text-muted-foreground/50" />
          <p className="text-xs font-semibold text-foreground">
            {search || filtro !== "TODOS"
              ? "Sin usuarios que coincidan con el filtro"
              : "Sin usuarios registrados"}
          </p>
        </div>
      ) : (
        <div className="taller-soft-panel overflow-hidden">
          <div className="hidden grid-cols-12 gap-3 border-b border-border/60 bg-muted/25 px-4 py-2 text-[10px] font-bold uppercase tracking-[0.08em] text-muted-foreground sm:grid">
            <div className="col-span-5">Usuario</div>
            <div className="col-span-3">Rol</div>
            <div className="col-span-2">Estado</div>
            <div className="col-span-2 text-right">Acciones</div>
          </div>

          <ul className="divide-y divide-border/50">
            {paginatedUsers.map((user) => {
              const isSelf = user.id === currentUserId;
              const isUserAdmin = user.role === "ADMIN";
              const isActive = user.status === "ACTIVO";

              return (
                <li
                  key={user.id}
                  className={cn(
                    "group hover:bg-muted/35 transition-colors px-4 py-2.5",
                    !isActive && "opacity-75",
                  )}
                >
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12 sm:items-center sm:gap-3">
                    {/* Usuario */}
                    <div className="sm:col-span-5 flex items-center gap-2.5 min-w-0">
                      <span
                        className={cn(
                          "flex size-8 shrink-0 items-center justify-center rounded-lg text-[11px] font-extrabold border",
                          isUserAdmin
                            ? "bg-primary/12 text-primary border-primary/25"
                            : "bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/25",
                        )}
                      >
                        {initials(user.name, user.email)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-xs font-semibold text-foreground">
                            {user.name || "Sin nombre"}
                          </span>
                          {isSelf && (
                            <span className="rounded-full bg-primary/12 border border-primary/25 px-1.5 py-0.5 text-[9.5px] font-bold text-primary shrink-0">
                              Tú
                            </span>
                          )}
                        </div>
                        <p className="truncate text-[11px] text-muted-foreground font-mono">
                          {user.email}
                        </p>
                      </div>
                    </div>

                    {/* Rol */}
                    <div className="sm:col-span-3 flex items-center">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10.5px] font-semibold",
                          isUserAdmin
                            ? "bg-primary/8 text-primary border-primary/20"
                            : "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/20",
                        )}
                      >
                        {isUserAdmin ? (
                          <Shield className="size-3" />
                        ) : (
                          <UserCog className="size-3" />
                        )}
                        {isUserAdmin ? "Administrador" : "Operador / Cajero"}
                      </span>
                    </div>

                    {/* Estado */}
                    <div className="sm:col-span-2 flex items-center">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold",
                          isActive
                            ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25"
                            : "bg-muted text-muted-foreground border-border",
                        )}
                      >
                        <span
                          className={cn(
                            "size-1.5 rounded-full",
                            isActive ? "bg-emerald-500" : "bg-muted-foreground",
                          )}
                        />
                        {isActive ? "Activo" : "Inactivo"}
                      </span>
                    </div>

                    {/* Acciones */}
                    <div className="sm:col-span-2 flex items-center sm:justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => openUserDialog(user)}
                        className="size-7.5 rounded-lg border border-border bg-card flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                        title="Editar usuario"
                      >
                        <Pencil className="size-3.5" />
                      </button>
                      {!isSelf && (
                        <>
                          <button
                            type="button"
                            disabled={updateMutation.isPending}
                            onClick={() => toggleStatus(user)}
                            className={cn(
                              "size-7.5 rounded-lg flex items-center justify-center border border-border bg-card cursor-pointer disabled:opacity-50",
                              isActive
                                ? "text-amber-600 hover:bg-amber-500/10"
                                : "text-emerald-600 hover:bg-emerald-500/10",
                            )}
                            title={
                              isActive ? "Desactivar acceso" : "Reactivar acceso"
                            }
                          >
                            <Power className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={deleteMutation.isPending}
                            onClick={() => {
                              if (
                                confirm(
                                  `¿Eliminar permanentemente a "${user.name || user.email}"?`,
                                )
                              ) {
                                deleteMutation.mutate(user.id);
                              }
                            }}
                            className="size-7.5 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-destructive/10 hover:text-destructive cursor-pointer disabled:opacity-50"
                            title="Eliminar usuario"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          {/* Footer + paginación */}
          <div className="border-t border-border/60 px-4 py-2 text-[11px] text-muted-foreground bg-muted/20 flex flex-wrap items-center justify-between gap-2">
            <span>
              Mostrando{" "}
              <strong className="text-foreground tabular-nums">
                {(safePage - 1) * PAGE_SIZE + 1}–
                {Math.min(safePage * PAGE_SIZE, filteredUsers.length)}
              </strong>{" "}
              de{" "}
              <strong className="text-foreground tabular-nums">
                {filteredUsers.length}
              </strong>{" "}
              {filteredUsers.length === 1 ? "usuario" : "usuarios"}
            </span>

            {totalPages > 1 && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex h-6.5 items-center gap-0.5 rounded-md border border-border bg-card px-2 text-[11px] font-medium text-foreground hover:bg-muted disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="size-3" />
                  Ant.
                </button>
                <span className="px-2 font-mono text-[10.5px] tabular-nums">
                  {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex h-6.5 items-center gap-0.5 rounded-md border border-border bg-card px-2 text-[11px] font-medium text-foreground hover:bg-muted disabled:opacity-40 cursor-pointer"
                >
                  Sig.
                  <ChevronRight className="size-3" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-xl sm:max-h-none sm:overflow-visible rounded-2xl border border-border/80 bg-card text-foreground shadow-2xl p-5 sm:p-6">
          <DialogHeader className="pb-2 border-b border-border/50">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-primary/12 border border-primary/25 text-primary flex items-center justify-center shrink-0">
                <UserPlus className="size-4.5" />
              </div>
              <div>
                <DialogTitle className="text-base font-bold text-foreground font-heading">
                  {editingUser ? "Editar Usuario" : "Nuevo Usuario"}
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  {editingUser
                    ? "Actualiza rol, acceso o restablece la contraseña."
                    : "Crea una cuenta para operador/cajero o administrador del taller."}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-3.5 pt-1">
            {/* Selector visual de Rol */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                Rol *
              </Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[
                  {
                    value: "OPERADOR" as const,
                    title: "Operador / Cajero",
                    desc: "Taller, clientes, inventario y facturación",
                    icon: UserCog,
                  },
                  {
                    value: "ADMIN" as const,
                    title: "Administrador",
                    desc: "Control total, ajustes MH y usuarios",
                    icon: Shield,
                  },
                ].map((opt) => {
                  const Icon = opt.icon;
                  const active = role === opt.value;
                  const isSelfAdmin =
                    editingUser?.id === currentUserId && opt.value !== "ADMIN";
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={isSelfAdmin}
                      onClick={() => setRole(opt.value)}
                      className={cn(
                        "flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-all cursor-pointer disabled:opacity-50",
                        active
                          ? "border-primary/50 bg-primary/10 ring-1 ring-primary/25"
                          : "border-border/60 bg-muted/25 hover:bg-muted/50",
                      )}
                    >
                      <span
                        className={cn(
                          "flex size-8 shrink-0 items-center justify-center rounded-lg",
                          active
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-muted-foreground",
                        )}
                      >
                        <Icon className="size-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-foreground leading-tight">
                          {opt.title}
                        </p>
                        <p className="text-[10.5px] text-muted-foreground truncate mt-0.5">
                          {opt.desc}
                        </p>
                      </div>
                      {active && (
                        <Check className="size-4 shrink-0 text-primary" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label
                  htmlFor="user-name"
                  className="text-xs font-semibold text-foreground"
                >
                  Nombre completo *
                </Label>
                <Input
                  id="user-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej. Carlos Méndez"
                  className="h-9 text-xs bg-white dark:bg-muted/30 border-[#cfd5e0] dark:border-border/80"
                />
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="user-email"
                  className="text-xs font-semibold text-foreground"
                >
                  Correo electrónico *
                </Label>
                <Input
                  id="user-email"
                  type="email"
                  value={email}
                  disabled={Boolean(editingUser)}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="operador@taller.sv"
                  className="h-9 text-xs font-mono bg-white dark:bg-muted/30 border-[#cfd5e0] dark:border-border/80"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
              <div className="space-y-1.5">
                <Label
                  htmlFor="user-password"
                  className="text-xs font-semibold text-foreground"
                >
                  {editingUser ? "Nueva contraseña (opcional)" : "Contraseña *"}
                </Label>
                <Input
                  id="user-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    editingUser
                      ? "Dejar vacío para mantener"
                      : "Mínimo 6 caracteres"
                  }
                  className="h-9 text-xs bg-white dark:bg-muted/30 border-[#cfd5e0] dark:border-border/80"
                />
              </div>

              {editingUser && editingUser.id !== currentUserId ? (
                <button
                  type="button"
                  onClick={() =>
                    setStatus((prev) =>
                      prev === "ACTIVO" ? "INACTIVO" : "ACTIVO",
                    )
                  }
                  className={cn(
                    "h-9 rounded-xl border px-3 flex items-center justify-between text-xs font-semibold cursor-pointer transition-colors",
                    status === "ACTIVO"
                      ? "border-emerald-500/35 bg-emerald-500/8 text-emerald-700 dark:text-emerald-300"
                      : "border-border bg-muted/40 text-muted-foreground",
                  )}
                >
                  <span>
                    Estado: {status === "ACTIVO" ? "Activo" : "Inactivo"}
                  </span>
                  <Power className="size-3.5" />
                </button>
              ) : (
                <div className="h-9 rounded-xl border border-border/60 bg-muted/25 px-3 flex items-center text-[11px] text-muted-foreground">
                  El usuario podrá iniciar sesión de inmediato.
                </div>
              )}
            </div>

            <DialogFooter className="static mx-0 px-0 pb-0 pt-3 bg-transparent backdrop-blur-none border-t border-border/60 gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setDialogOpen(false)}
                disabled={isSaving}
                className="rounded-xl border-border bg-muted/50 hover:bg-muted text-foreground/90"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isSaving}
                className="taller-btn-primary rounded-xl bg-primary hover:bg-primary/90 px-5 text-xs font-semibold text-primary-foreground"
              >
                {isSaving ? (
                  <span className="inline-flex items-center gap-2">
                    <LoginBrandSpinner variant="compact" />
                    <span>Guardando…</span>
                  </span>
                ) : editingUser ? (
                  "Guardar cambios"
                ) : (
                  "Crear usuario"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
