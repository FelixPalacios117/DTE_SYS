import { apiFetch, apiFetchResponse } from "./client";

export type EstadoOrdenTaller =
  | "CITA"
  | "EN_TALLER"
  | "LISTO"
  | "DESPACHADO"
  | "CANCELADO";

export type InspeccionValor = "OK" | "NO_OK" | "N_A";

export type DanoVehiculo = {
  id: string;
  vista: "superior" | "izquierdo" | "derecho" | "frente" | "posterior";
  x: number;
  y: number;
  tipo: "GOLPE" | "RAYON" | "ABOLLADURA" | "OTRO";
  nota?: string;
};

export type UltimaOrdenVehiculoResumen = {
  id: string;
  numeroOrden: string;
  fechaIngreso?: string | null;
  fechaCita?: string | null;
  createdAt?: string;
  estado: EstadoOrdenTaller;
  kilometraje?: number | null;
  nivelCombustible: number;
};

export interface VehiculoTaller {
  id: string;
  organizationId: string;
  clienteId?: string | null;
  placa: string;
  marca: string;
  modelo: string;
  anio?: number | null;
  color?: string | null;
  tipoCombustible: string;
  vin?: string | null;
  cliente?: {
    id: string;
    nombre: string;
    telefono?: string | null;
    correo?: string | null;
  } | null;
  _count?: { ordenes: number };
  ordenes?: UltimaOrdenVehiculoResumen[];
}

export interface OrdenIngresoTaller {
  id: string;
  numeroOrden: string;
  estado: EstadoOrdenTaller;
  clienteId?: string | null;
  clienteNombre: string;
  clienteTelefono?: string | null;
  clienteCorreo?: string | null;
  asesorServicio?: string | null;
  vehiculoId?: string | null;
  marca: string;
  modelo: string;
  anio?: number | null;
  placa: string;
  kilometraje?: number | null;
  color?: string | null;
  tipoCombustible: string;
  nivelCombustible: number;
  fechaCita?: string | null;
  fechaIngreso?: string | null;
  fechaPromesa?: string | null;
  fechaTermino?: string | null;
  fechaDespacho?: string | null;
  inspeccion: Record<string, InspeccionValor>;
  accesorios: Record<string, boolean | string>;
  danos: DanoVehiculo[];
  observacionesAsesor?: string | null;
  motivoIngreso?: string | null;
  trabajoSolicitado?: string | null;
  trabajoRealizado?: string | null;
  facturaDteId?: string | null;
  firmaCliente?: string | null;
  firmaAsesor?: string | null;
  createdAt: string;
  updatedAt: string;
  vehiculo?: { id: string; placa: string; marca?: string; modelo?: string } | null;
  lineas?: OrdenTallerLinea[];
  fotos?: OrdenIngresoFoto[];
  stockConsumidoAt?: string | null;
  /** Avisos no bloqueantes devueltos por la API (p. ej. despacho sin firma). */
  avisos?: string[];
}

export type OrdenTallerLinea = {
  id: string;
  productoId?: string | null;
  descripcion: string;
  cantidad: number;
  precioUni: number;
  descuento?: number;
  orden: number;
  producto?: {
    id: string;
    codigo?: string | null;
    nombre?: string | null;
    descripcion: string;
    tipoItem: string;
    existencia?: number;
  } | null;
};

export type OrdenTallerLineaInput = {
  productoId?: string;
  descripcion: string;
  cantidad: number;
  precioUni: number;
  descuento?: number;
};

export type OrdenIngresoFoto = {
  id: string;
  etiqueta?: string | null;
  mimeType: string;
  tamanoBytes: number;
  url?: string;
  createdAt: string;
};

export type CreateOrdenIngresoPayload = {
  estado?: EstadoOrdenTaller;
  clienteId?: string;
  clienteNombre: string;
  clienteTelefono?: string;
  clienteCorreo?: string;
  asesorServicio?: string;
  marca: string;
  modelo: string;
  anio?: number;
  placa: string;
  kilometraje?: number;
  color?: string;
  tipoCombustible?: string;
  nivelCombustible?: number;
  fechaCita?: string;
  fechaIngreso?: string;
  fechaPromesa?: string;
  fechaTermino?: string;
  fechaDespacho?: string;
  inspeccion?: Record<string, InspeccionValor>;
  accesorios?: Record<string, boolean | string>;
  danos?: DanoVehiculo[];
  observacionesAsesor?: string;
  motivoIngreso?: string;
  trabajoSolicitado?: string;
  trabajoRealizado?: string;
  facturaDteId?: string;
  firmaCliente?: string;
  firmaAsesor?: string;
};

export type CambiarEstadoOrdenPayload = {
  estado: EstadoOrdenTaller;
  fechaTermino?: string;
  fechaPromesa?: string;
  fechaDespacho?: string;
  trabajoRealizado?: string;
  observacionesAsesor?: string;
};

export type TallerAgendaResponse = {
  fecha: string;
  timezone: string;
  citas: OrdenIngresoTaller[];
  enTaller: OrdenIngresoTaller[];
  entregasProgramadas: OrdenIngresoTaller[];
  todas: OrdenIngresoTaller[];
  resumen: {
    citas: number;
    enTaller: number;
    entregasProgramadas: number;
    total: number;
  };
};

export type HistorialVehiculoResponse = {
  vehiculoId: string;
  total: number;
  ordenes: Array<{
    id: string;
    numeroOrden: string;
    estado: EstadoOrdenTaller;
    fechaIngreso: string;
    fechaCita?: string | null;
    fechaPromesa?: string | null;
    fechaTermino?: string | null;
    fechaDespacho?: string | null;
    kilometraje?: number | null;
    trabajoSolicitado?: string | null;
    trabajoRealizado?: string | null;
    motivoIngreso?: string | null;
    observacionesAsesor?: string | null;
    asesorServicio?: string | null;
    createdAt: string;
  }>;
};

export async function fetchOrdenesTaller(filters?: {
  estado?: string;
  search?: string;
  fechaDesde?: string;
  fechaHasta?: string;
}): Promise<OrdenIngresoTaller[]> {
  const params = new URLSearchParams();
  if (filters?.estado && filters.estado !== "TODOS") {
    params.append("estado", filters.estado);
  }
  if (filters?.search?.trim()) {
    params.append("search", filters.search.trim());
  }
  if (filters?.fechaDesde) params.append("fechaDesde", filters.fechaDesde);
  if (filters?.fechaHasta) params.append("fechaHasta", filters.fechaHasta);
  const q = params.toString() ? `?${params.toString()}` : "";
  const data = await apiFetch<unknown>(`/v1/taller/ordenes${q}`);
  return Array.isArray(data) ? (data as OrdenIngresoTaller[]) : [];
}

export async function fetchAgendaTaller(
  fecha: string,
  incluirDespachados = false,
): Promise<TallerAgendaResponse> {
  const params = new URLSearchParams({ fecha });
  if (incluirDespachados) params.append("incluirDespachados", "true");
  return apiFetch<TallerAgendaResponse>(
    `/v1/taller/agenda?${params.toString()}`,
  );
}

export async function fetchOrdenTallerById(
  id: string,
): Promise<OrdenIngresoTaller> {
  return apiFetch<OrdenIngresoTaller>(`/v1/taller/ordenes/${id}`);
}

export async function fetchVehiculosTaller(
  search?: string,
): Promise<VehiculoTaller[]> {
  const q = search?.trim()
    ? `?search=${encodeURIComponent(search.trim())}`
    : "";
  const data = await apiFetch<unknown>(`/v1/taller/vehiculos${q}`);
  return Array.isArray(data) ? (data as VehiculoTaller[]) : [];
}

export async function fetchVehiculoTaller(
  vehiculoId: string,
): Promise<VehiculoTaller> {
  return apiFetch<VehiculoTaller>(`/v1/taller/vehiculos/${vehiculoId}`);
}

export async function fetchVehiculosPorCliente(
  clienteId: string,
): Promise<VehiculoTaller[]> {
  const data = await apiFetch<unknown>(
    `/v1/taller/clientes/${encodeURIComponent(clienteId)}/vehiculos`,
  );
  return Array.isArray(data) ? (data as VehiculoTaller[]) : [];
}

export async function fetchHistorialVehiculo(
  vehiculoId: string,
): Promise<HistorialVehiculoResponse> {
  return apiFetch<HistorialVehiculoResponse>(
    `/v1/taller/vehiculos/${vehiculoId}/historial`,
  );
}

export async function createOrdenTaller(
  data: CreateOrdenIngresoPayload,
): Promise<OrdenIngresoTaller> {
  return apiFetch<OrdenIngresoTaller>("/v1/taller/ordenes", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateOrdenTaller(
  id: string,
  data: Partial<CreateOrdenIngresoPayload>,
): Promise<OrdenIngresoTaller> {
  return apiFetch<OrdenIngresoTaller>(`/v1/taller/ordenes/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function cambiarEstadoOrdenTaller(
  id: string,
  payload: CambiarEstadoOrdenPayload,
): Promise<OrdenIngresoTaller> {
  return apiFetch<OrdenIngresoTaller>(`/v1/taller/ordenes/${id}/estado`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deleteOrdenTaller(id: string): Promise<void> {
  await apiFetch<void>(`/v1/taller/ordenes/${id}`, {
    method: "DELETE",
  });
}

export async function replaceOrdenTallerLineas(
  ordenId: string,
  lineas: OrdenTallerLineaInput[],
): Promise<OrdenIngresoTaller> {
  return apiFetch<OrdenIngresoTaller>(`/v1/taller/ordenes/${ordenId}/lineas`, {
    method: "PUT",
    body: JSON.stringify({ lineas }),
  });
}

export async function uploadOrdenTallerFoto(
  ordenId: string,
  file: File,
  etiqueta?: string,
): Promise<OrdenIngresoTaller> {
  const form = new FormData();
  form.append("file", file);
  if (etiqueta?.trim()) form.append("etiqueta", etiqueta.trim());
  return apiFetch<OrdenIngresoTaller>(`/v1/taller/ordenes/${ordenId}/fotos`, {
    method: "POST",
    body: form,
  });
}

export async function deleteOrdenTallerFoto(
  ordenId: string,
  fotoId: string,
): Promise<OrdenIngresoTaller> {
  return apiFetch<OrdenIngresoTaller>(
    `/v1/taller/ordenes/${ordenId}/fotos/${fotoId}`,
    { method: "DELETE" },
  );
}

export async function fetchTallerFotoObjectUrl(
  ordenId: string,
  fotoId: string,
): Promise<string> {
  const res = await apiFetchResponse(
    `/v1/taller/ordenes/${ordenId}/fotos/${fotoId}/archivo`,
  );
  if (!res.ok) throw new Error("No se pudo cargar la imagen");
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}