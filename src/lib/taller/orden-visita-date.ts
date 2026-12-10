/** Fecha de referencia para ordenar o mostrar una visita/cita sin `fechaIngreso`. */
export function ordenVisitaTimestamp(order: {
  fechaIngreso?: string | null;
  fechaCita?: string | null;
  createdAt?: string;
}): number {
  const iso = order.fechaIngreso ?? order.fechaCita ?? order.createdAt;
  if (!iso) return 0;
  const t = new Date(iso).getTime();
  return Number.isNaN(t) ? 0 : t;
}

export function ordenVisitaEtiqueta(order: {
  estado?: string;
  fechaIngreso?: string | null;
  fechaCita?: string | null;
}): { etiqueta: string; iso: string | null } {
  if (order.fechaIngreso) {
    return { etiqueta: "Ingreso", iso: order.fechaIngreso };
  }
  if (order.fechaCita) {
    return { etiqueta: order.estado === "CITA" ? "Cita" : "Cita", iso: order.fechaCita };
  }
  return { etiqueta: "Sin fecha", iso: null };
}