import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchClientes, deleteCliente } from "@/lib/api/clientes";
import type { Cliente } from "@/lib/api/types";
import { ClienteDialog } from "@/components/clientes/cliente-dialog";
import { LoginBrandSpinner } from "@/components/login/login-brand-spinner";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  Users,
  Users2,
  UserPlus,
  Search,
  Mail,
  Phone,
  MapPin,
  Pencil,
  Trash2,
  X,
  Receipt,
  AlertCircle,
  Copy,
  Check,
  CarFront,
  RefreshCw,
  LayoutGrid,
  List,
} from "lucide-react";

type ClientesVista = "TARJETAS" | "LISTA";

function tipoDocInfo(tipo: string, num?: string | null) {
  const n = num || "Sin número";
  switch (tipo) {
    case "13":
      return {
        label: "DUI",
        num: n,
        tone: "bg-sky-500/10 text-sky-700 dark:text-sky-400 border-sky-500/20",
        leftBorder: "border-l-sky-500",
      };
    case "36":
      return {
        label: "NIT",
        num: n,
        tone: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20",
        leftBorder: "border-l-emerald-500",
      };
    case "03":
      return {
        label: "Pasaporte",
        num: n,
        tone: "bg-violet-500/10 text-violet-700 dark:text-violet-400 border-violet-500/20",
        leftBorder: "border-l-violet-500",
      };
    case "02":
      return {
        label: "Carnet",
        num: n,
        tone: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20",
        leftBorder: "border-l-amber-500",
      };
    default:
      return {
        label: "Doc",
        num: n,
        tone: "bg-muted text-muted-foreground border-border",
        leftBorder: "border-l-border",
      };
  }
}

function initials(nombre: string) {
  const clean = (nombre || "").trim();
  if (!clean) return "CF";
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return clean.slice(0, 2).toUpperCase();
}

const AVATAR_TONES = [
  "bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/25",
  "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
  "bg-violet-500/12 text-violet-700 dark:text-violet-300 border-violet-500/25",
  "bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25",
  "bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/25",
];

function avatarTone(nombre: string) {
  let hash = 0;
  for (let i = 0; i < nombre.length; i += 1) {
    hash = (hash * 31 + nombre.charCodeAt(i)) | 0;
  }
  return AVATAR_TONES[Math.abs(hash) % AVATAR_TONES.length];
}

export default function ClientesPage() {
  const queryClient = useQueryClient();
  const [vista, setVista] = useState<ClientesVista>("TARJETAS");
  const [search, setSearch] = useState("");
  const [filtroTipo, setFiltroTipo] = useState<"TODOS" | "DUI" | "NIT" | "NRC">("TODOS");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [clienteAEditar, setClienteAEditar] = useState<Cliente | null>(null);
  const [dialogTab, setDialogTab] = useState<"datos" | "vehiculos">("datos");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const {
    data: clientes = [],
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ["clientes", search],
    queryFn: () => fetchClientes(search),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteCliente,
    onSuccess: () => {
      toast.success("Cliente eliminado exitosamente");
      queryClient.invalidateQueries({ queryKey: ["clientes"] });
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : "Error al eliminar cliente");
    },
  });

  const countDui = useMemo(
    () => clientes.filter((c) => c.tipoDocumento === "13").length,
    [clientes],
  );
  const countNit = useMemo(
    () => clientes.filter((c) => c.tipoDocumento === "36").length,
    [clientes],
  );
  const countNrc = useMemo(
    () => clientes.filter((c) => Boolean(c.nrc)).length,
    [clientes],
  );

  const clientesFiltrados = useMemo(() => {
    if (filtroTipo === "DUI") return clientes.filter((c) => c.tipoDocumento === "13");
    if (filtroTipo === "NIT") return clientes.filter((c) => c.tipoDocumento === "36");
    if (filtroTipo === "NRC") return clientes.filter((c) => Boolean(c.nrc));
    return clientes;
  }, [clientes, filtroTipo]);

  const openNuevo = () => {
    setClienteAEditar(null);
    setDialogTab("datos");
    setDialogOpen(true);
  };

  const openEditar = (cliente: Cliente, tab: "datos" | "vehiculos" = "datos") => {
    setClienteAEditar(cliente);
    setDialogTab(tab);
    setDialogOpen(true);
  };

  const handleCopy = (value: string, id: string) => {
    if (!value) return;
    navigator.clipboard.writeText(value);
    setCopiedId(id);
    toast.success("Documento copiado");
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="taller-shell pb-6">
      {/* Top Bar alineada al diseño del Taller */}
      <div className="taller-top-bar flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="size-9 shrink-0 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 border border-primary/20 flex items-center justify-center text-primary shadow-sm">
            <Users2 className="size-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-primary/90">
              Gestión
            </p>
            <div className="flex items-center gap-2">
              <h1 className="text-[15px] font-bold text-foreground leading-tight tracking-tight">
                Clientes
              </h1>
              <span className="taller-stat-pill taller-stat-pill--primary tabular-nums">
                {clientes.length} registro{clientes.length === 1 ? "" : "s"}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          <nav
            className="flex items-center taller-seg-control"
            aria-label="Vistas de clientes"
          >
            {(
              [
                { id: "TARJETAS", label: "Tarjetas", icon: LayoutGrid },
                { id: "LISTA", label: "Lista", icon: List },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = vista === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  data-active={active}
                  onClick={() => setVista(tab.id)}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap transition-colors",
                    !active && "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Icon
                    className={cn(
                      "size-3.5 shrink-0",
                      active ? "text-primary" : "opacity-60",
                    )}
                  />
                  <span className="hidden sm:inline">{tab.label}</span>
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={openNuevo}
            className="taller-btn-primary inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-[11px] font-semibold text-primary-foreground hover:bg-primary/92 transition-colors shrink-0 cursor-pointer"
          >
            <UserPlus className="size-3.5" />
            Nuevo cliente
          </button>
        </div>
      </div>

      {/* Filtros y búsqueda */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="taller-seg-control inline-flex flex-wrap self-start">
          {[
            { id: "TODOS", label: "Todos", count: clientes.length },
            { id: "DUI", label: "DUI", count: countDui },
            { id: "NIT", label: "NIT", count: countNit },
            { id: "NRC", label: "Con NRC", count: countNrc },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              data-active={filtroTipo === tab.id}
              onClick={() => setFiltroTipo(tab.id as typeof filtroTipo)}
              className={cn(
                "taller-filter-chip rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer border border-transparent",
                filtroTipo !== tab.id &&
                  "text-muted-foreground hover:text-foreground",
              )}
            >
              {tab.label}
              <span className="ml-1 tabular-nums opacity-70">{tab.count}</span>
            </button>
          ))}
        </div>

        <div className="taller-search-bar flex items-center w-full sm:w-80 md:w-96">
          <div className="taller-search-input-wrap relative flex-1 min-w-0">
            <Search className="size-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              type="search"
              placeholder="Buscar por nombre, DUI, NIT o NRC"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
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
            title="Actualizar clientes"
          >
            <RefreshCw className={cn("size-3.5", isFetching && "animate-spin")} />
          </button>
        </div>
      </div>

      {isError && (
        <div className="taller-soft-panel border-rose-500/30 px-4 py-3 flex flex-col gap-2 text-xs text-rose-700 dark:text-rose-300 sm:flex-row sm:items-center sm:justify-between">
          <span className="flex items-center gap-2">
            <AlertCircle className="size-4 shrink-0" />
            {error instanceof Error
              ? error.message
              : "No se pudo cargar la lista de clientes."}
          </span>
          <button
            type="button"
            onClick={() => void refetch()}
            disabled={isFetching}
            className="h-7.5 px-3 rounded-lg border border-rose-500/30 text-[11px] font-semibold hover:bg-rose-500/10 cursor-pointer self-start sm:self-auto"
          >
            Reintentar
          </button>
        </div>
      )}

      {/* Contenido */}
      {isLoading ? (
        <div className="taller-soft-panel flex min-h-[240px] items-center justify-center">
          <LoginBrandSpinner />
        </div>
      ) : clientesFiltrados.length === 0 ? (
        <div className="taller-soft-panel p-10 text-center space-y-3">
          <Users className="size-10 mx-auto text-muted-foreground/50" />
          <p className="text-sm font-bold text-foreground">
            Sin receptores en esta vista
          </p>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">
            {search
              ? `No encontramos coincidencias para "${search}".`
              : "Registra tu primer cliente con DUI, NIT o NRC para facturar y asociar vehículos del taller."}
          </p>
          <button
            type="button"
            onClick={openNuevo}
            className="taller-btn-primary inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-[11px] font-semibold text-primary-foreground cursor-pointer"
          >
            <UserPlus className="size-3.5" />
            Nuevo cliente
          </button>
        </div>
      ) : vista === "TARJETAS" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {clientesFiltrados.map((cliente) => {
            const doc = tipoDocInfo(cliente.tipoDocumento, cliente.numDocumento);

            return (
              <article
                key={cliente.id}
                className={cn(
                  "taller-order-card justify-between border-l-[3px]",
                  doc.leftBorder,
                )}
              >
                <div className="space-y-2.5">
                  <div className="flex items-start gap-2.5">
                    <span
                      className={cn(
                        "flex size-9 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold border",
                        avatarTone(cliente.nombre),
                      )}
                    >
                      {initials(cliente.nombre)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-sm font-semibold text-foreground leading-snug">
                        {cliente.nombre}
                      </h3>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {cliente.nombreComercial ||
                          cliente.descActividad ||
                          "Receptor registrado"}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleCopy(doc.num, cliente.id)}
                      className={cn(
                        "inline-flex max-w-full items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold tabular-nums cursor-pointer hover:opacity-85 transition-opacity",
                        doc.tone,
                      )}
                      title="Copiar documento"
                    >
                      <span className="truncate">
                        {doc.label}: {doc.num}
                      </span>
                      {copiedId === cliente.id ? (
                        <Check className="size-3 text-emerald-500 shrink-0" />
                      ) : (
                        <Copy className="size-2.5 opacity-60 shrink-0" />
                      )}
                    </button>
                    {cliente.nrc ? (
                      <span className="inline-flex items-center rounded-md border border-amber-500/20 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-amber-700 dark:text-amber-400">
                        NRC {cliente.nrc}
                      </span>
                    ) : null}
                  </div>

                  <div className="space-y-1 text-[11px] text-muted-foreground">
                    {cliente.correo && (
                      <p className="flex items-center gap-1.5 truncate text-foreground/90">
                        <Mail className="size-3 text-muted-foreground shrink-0" />
                        <span className="truncate">{cliente.correo}</span>
                      </p>
                    )}
                    {cliente.telefono && (
                      <p className="flex items-center gap-1.5 tabular-nums truncate">
                        <Phone className="size-3 shrink-0" />
                        <span className="truncate">{cliente.telefono}</span>
                      </p>
                    )}
                    {cliente.direccion?.complemento && (
                      <p className="flex items-center gap-1.5 truncate">
                        <MapPin className="size-3 shrink-0" />
                        <span className="truncate">
                          {cliente.direccion.complemento}
                        </span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1 border-t border-border/40">
                  <div className="flex items-center gap-1.5">
                    <Link
                      to="/facturas/nueva"
                      className="inline-flex h-7.5 items-center gap-1 rounded-lg bg-primary/12 px-2.5 text-[11px] font-bold text-primary hover:bg-primary hover:text-primary-foreground transition-colors"
                    >
                      <Receipt className="size-3" />
                      Facturar
                    </Link>
                    <button
                      type="button"
                      onClick={() => openEditar(cliente, "vehiculos")}
                      className="inline-flex h-7.5 items-center gap-1 rounded-lg border border-border bg-card px-2 text-[11px] font-semibold text-foreground hover:bg-muted cursor-pointer"
                      title="Vehículos del cliente en taller"
                    >
                      <CarFront className="size-3" />
                      Vehículos
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditar(cliente, "datos")}
                      className="size-7.5 rounded-lg border border-border bg-card flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                      title="Editar cliente"
                    >
                      <Pencil className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={deleteMutation.isPending}
                      onClick={() => {
                        if (confirm(`¿Eliminar a "${cliente.nombre}"?`)) {
                          deleteMutation.mutate(cliente.id);
                        }
                      }}
                      className="size-7.5 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-destructive/10 hover:text-destructive cursor-pointer disabled:opacity-50"
                      title="Eliminar cliente"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="taller-soft-panel overflow-hidden">
          <table className="w-full table-fixed border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border/60 bg-muted/25 text-[10px] font-bold uppercase tracking-[0.08em] text-muted-foreground">
                <th className="w-[40%] sm:w-[34%] px-4 py-2.5">Receptor</th>
                <th className="w-[34%] sm:w-[24%] px-3 py-2.5">Identificación</th>
                <th className="hidden md:table-cell w-[22%] px-3 py-2.5">Contacto</th>
                <th className="w-[26%] sm:w-[20%] px-4 py-2.5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {clientesFiltrados.map((cliente) => {
                const doc = tipoDocInfo(cliente.tipoDocumento, cliente.numDocumento);

                return (
                  <tr
                    key={cliente.id}
                    className="group hover:bg-muted/35 transition-colors"
                  >
                    <td className="px-4 py-2.5 min-w-0">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={cn(
                            "flex size-8 shrink-0 items-center justify-center rounded-lg text-[11px] font-extrabold border",
                            avatarTone(cliente.nombre),
                          )}
                        >
                          {initials(cliente.nombre)}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-foreground group-hover:text-primary transition-colors">
                            {cliente.nombre}
                          </p>
                          <p className="truncate text-[10.5px] text-muted-foreground">
                            {cliente.nombreComercial ||
                              cliente.descActividad ||
                              cliente.direccion?.complemento ||
                              "Receptor registrado"}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-3 py-2.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-1 min-w-0">
                        <button
                          type="button"
                          onClick={() => handleCopy(doc.num, cliente.id)}
                          className={cn(
                            "inline-flex max-w-full items-center gap-1 rounded-md border px-2 py-0.5 text-[10.5px] font-semibold tabular-nums cursor-pointer hover:opacity-85",
                            doc.tone,
                          )}
                          title="Copiar documento"
                        >
                          <span className="truncate">
                            {doc.label}: {doc.num}
                          </span>
                          {copiedId === cliente.id ? (
                            <Check className="size-3 text-emerald-500 shrink-0" />
                          ) : (
                            <Copy className="size-2.5 opacity-60 shrink-0" />
                          )}
                        </button>
                        {cliente.nrc ? (
                          <span className="inline-flex items-center rounded-md border border-amber-500/20 bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-amber-700 dark:text-amber-400">
                            NRC {cliente.nrc}
                          </span>
                        ) : null}
                      </div>
                    </td>

                    <td className="hidden md:table-cell px-3 py-2.5 min-w-0 text-[11px]">
                      <div className="space-y-0.5 min-w-0">
                        {cliente.correo ? (
                          <p className="flex items-center gap-1.5 text-foreground truncate">
                            <Mail className="size-3 text-muted-foreground shrink-0" />
                            <span className="truncate">{cliente.correo}</span>
                          </p>
                        ) : null}
                        {cliente.telefono ? (
                          <p className="flex items-center gap-1.5 text-muted-foreground tabular-nums truncate">
                            <Phone className="size-3 shrink-0" />
                            <span className="truncate">{cliente.telefono}</span>
                          </p>
                        ) : null}
                        {!cliente.correo && !cliente.telefono ? (
                          <span className="text-muted-foreground/50">—</span>
                        ) : null}
                      </div>
                    </td>

                    <td className="px-4 py-2.5 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          to="/facturas/nueva"
                          className="inline-flex h-7.5 items-center gap-1 rounded-lg bg-primary/12 px-2 text-[11px] font-bold text-primary hover:bg-primary hover:text-primary-foreground transition-colors shrink-0"
                          title="Emitir factura"
                        >
                          <Receipt className="size-3" />
                          <span className="hidden sm:inline">Facturar</span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => openEditar(cliente, "vehiculos")}
                          className="size-7.5 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer shrink-0"
                          title="Vehículos del cliente"
                        >
                          <CarFront className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditar(cliente, "datos")}
                          className="size-7.5 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer shrink-0"
                          title="Editar cliente"
                        >
                          <Pencil className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (confirm(`¿Eliminar a "${cliente.nombre}"?`)) {
                              deleteMutation.mutate(cliente.id);
                            }
                          }}
                          className="size-7.5 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-destructive/10 hover:text-destructive cursor-pointer shrink-0"
                          title="Eliminar cliente"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <div className="border-t border-border/60 px-4 py-2 text-[11px] text-muted-foreground bg-muted/20 flex items-center justify-between">
            <span>
              <strong className="text-foreground tabular-nums">
                {clientesFiltrados.length}
              </strong>{" "}
              {clientesFiltrados.length === 1
                ? "receptor mostrado"
                : "receptores mostrados"}
            </span>
            <span className="font-mono text-[10.5px] flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              CAT-013 MH
            </span>
          </div>
        </div>
      )}

      <ClienteDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        clienteAEditar={clienteAEditar}
        initialTab={dialogTab}
      />
    </div>
  );
}
