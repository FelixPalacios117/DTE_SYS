"use client";

import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { fetchVehiculosPorCliente } from "@/lib/api/taller";
import { LoginBrandSpinner } from "@/components/login/login-brand-spinner";
import { COMBUSTIBLE_LABELS } from "@/components/taller/taller-constants";
import { CarFront, History, Plus } from "lucide-react";

type Props = {
  clienteId: string;
  clienteNombre?: string;
};

export function ClienteVehiculosPanel({ clienteId, clienteNombre }: Props) {
  const { data: vehiculos = [], isLoading, isError } = useQuery({
    queryKey: ["taller-vehiculos-cliente", clienteId],
    queryFn: () => fetchVehiculosPorCliente(clienteId),
    enabled: Boolean(clienteId),
  });

  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <LoginBrandSpinner />
      </div>
    );
  }

  if (isError) {
    return (
      <p className="text-xs text-destructive py-4 text-center">
        No se pudieron cargar los vehículos. Verifica que el API esté actualizado.
      </p>
    );
  }

  if (vehiculos.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border p-6 text-center space-y-3">
        <CarFront className="size-8 mx-auto text-muted-foreground/50" />
        <p className="text-xs font-semibold text-muted-foreground">
          {clienteNombre
            ? `${clienteNombre} aún no tiene vehículos vinculados en taller.`
            : "Sin vehículos en taller para este cliente."}
        </p>
        <Link
          to="/taller/nueva"
          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-[11px] font-semibold text-primary-foreground"
        >
          <Plus className="size-3.5" />
          Nueva ficha de ingreso
        </Link>
      </div>
    );
  }

  return (
    <ul className="space-y-2 max-h-[min(50vh,320px)] overflow-y-auto custom-scrollbar pr-1">
      {vehiculos.map((v) => (
        <li
          key={v.id}
          className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/20 px-3 py-2.5"
        >
          <div className="min-w-0">
            <p className="font-mono text-xs font-bold text-foreground">{v.placa}</p>
            <p className="text-[11px] text-muted-foreground truncate">
              {v.marca} {v.modelo}
              {v.anio ? ` · ${v.anio}` : ""} ·{" "}
              {COMBUSTIBLE_LABELS[v.tipoCombustible] ?? v.tipoCombustible}
            </p>
            <p className="text-[10px] text-muted-foreground">
              {v._count?.ordenes ?? 0} visita
              {(v._count?.ordenes ?? 0) === 1 ? "" : "s"} al taller
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <Link
              to={`/taller/vehiculo/${v.id}`}
              className="inline-flex h-7 items-center gap-1 rounded-lg border border-border bg-card px-2 text-[10px] font-semibold hover:bg-muted"
            >
              <History className="size-3" />
              Historial
            </Link>
            <Link
              to={`/taller/nueva?placa=${encodeURIComponent(v.placa)}`}
              className="inline-flex h-7 items-center gap-1 rounded-lg bg-primary/15 text-primary px-2 text-[10px] font-bold hover:bg-primary/25"
            >
              <Plus className="size-3" />
              Ficha
            </Link>
          </div>
        </li>
      ))}
    </ul>
  );
}