import type { EstadoOrdenTaller } from "@/lib/api/taller";
import {
  Sun,
  Wind,
  FlipHorizontal,
  CircleDot,
  Disc,
  Wrench,
  Droplet,
  Gauge,
  Thermometer,
  BatteryCharging,
  Volume2,
  Snowflake,
  type LucideIcon,
} from "lucide-react";

export const INSPECCION_ITEMS: ReadonlyArray<{
  key: string;
  label: string;
  icon: LucideIcon;
}> = [
  { key: "luces", label: "Luces (bajas, altas, direccionales, freno, reversa)", icon: Sun },
  { key: "parabrisas", label: "Parabrisas y limpiaparabrisas", icon: Wind },
  { key: "espejos", label: "Espejos (retrovisores)", icon: FlipHorizontal },
  { key: "llantas", label: "Llantas (estado y presión)", icon: CircleDot },
  { key: "frenos", label: "Frenos", icon: Disc },
  { key: "suspension", label: "Suspensión", icon: Wrench },
  { key: "aceite", label: "Nivel de aceite", icon: Droplet },
  { key: "liquido_frenos", label: "Nivel de líquido de frenos", icon: Gauge },
  { key: "refrigerante", label: "Nivel de refrigerante", icon: Thermometer },
  { key: "bateria", label: "Batería", icon: BatteryCharging },
  { key: "claxon", label: "Claxon", icon: Volume2 },
  { key: "aire_acondicionado", label: "Aire acondicionado", icon: Snowflake },
];

export const ACCESORIOS_ITEMS = [
  { key: "radio", label: "Radio / Pantalla" },
  { key: "gata", label: "Gata" },
  { key: "llave_ruedas", label: "Llave de ruedas" },
  { key: "triangulos", label: "Triángulos de seguridad" },
  { key: "extintor", label: "Extintor" },
  { key: "manual", label: "Manual de propietario" },
  { key: "llave_principal", label: "Llave principal" },
  { key: "llave_repuesto", label: "Llave de repuesto" },
] as const;

export const ESTADO_ORDEN_META: Record<
  EstadoOrdenTaller,
  {
    label: string;
    tone: "default" | "primary" | "info" | "success" | "warning" | "error";
    description: string;
    accentBar: string;
  }
> = {
  CITA: {
    label: "Cita Agendada",
    tone: "info",
    description: "Vehículo programado para ingresar",
    accentBar: "bg-sky-500",
  },
  EN_TALLER: {
    label: "En Taller",
    tone: "warning",
    description: "Vehículo recibido y en revisión/trabajo",
    accentBar: "bg-amber-500",
  },
  LISTO: {
    label: "Listo para Entrega",
    tone: "primary",
    description: "Trabajo finalizado, pendiente de despacho",
    accentBar: "bg-primary",
  },
  DESPACHADO: {
    label: "Despachado",
    tone: "success",
    description: "Vehículo entregado al cliente",
    accentBar: "bg-emerald-500",
  },
  CANCELADO: {
    label: "Cancelado",
    tone: "error",
    description: "Cita o ingreso cancelado",
    accentBar: "bg-rose-500",
  },
};

export const FUEL_PRESETS = [
  { label: "E", value: 0 },
  { label: "1/4", value: 25 },
  { label: "1/2", value: 50 },
  { label: "3/4", value: 75 },
  { label: "F", value: 100 },
] as const;

export const COMBUSTIBLE_LABELS: Record<string, string> = {
  GASOLINA: "Gasolina",
  DIESEL: "Diésel",
  ELECTRICO: "Eléctrico",
  HIBRIDO: "Híbrido",
  GLP: "GLP",
};
