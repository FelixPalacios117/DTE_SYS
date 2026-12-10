import type { FieldPath, UseFormSetError } from "react-hook-form";
import type { ApiValidationIssue } from "@/lib/api/client";
import type { ZodError } from "zod";
import type { NuevaFacturaFormValues } from "./nueva-factura-schema";
export type EmisorAjvIssue = {
  path: string;
  label: string;
  message: string;
};

/** Scroll al primer campo con error en pantalla */
export function scrollToFormField(fieldId: string) {
  if (typeof document === "undefined") return;
  const el = document.getElementById(fieldId);
  el?.scrollIntoView({ behavior: "smooth", block: "center" });
  if (el instanceof HTMLElement) el.focus({ preventScroll: true });
}

export function formFieldDomId(path: (string | number)[]): string {
  return `dte-field-${path.map(String).join("-")}`;
}

export function applyZodErrorsToForm(
  setError: UseFormSetError<NuevaFacturaFormValues>,
  error: ZodError,
) {
  for (const issue of error.issues) {
    const path = issue.path;
    if (path.length === 0) continue;
    setError(path.join(".") as FieldPath<NuevaFacturaFormValues>, {
      type: "manual",
      message: issue.message,
    });
  }
}

const EMISOR_AJV_LABELS: Record<string, string> = {
  "emisor.nit": "NIT del emisor",
  "emisor.nrc": "NRC del emisor",
  "emisor.nombre": "Razón social del emisor",
  "emisor.correo": "Correo del emisor",
  "emisor.telefono": "Teléfono del emisor",
  "emisor.codActividad": "Código de actividad",
  "emisor.descActividad": "Descripción de actividad",
  "emisor.direccion.departamento": "Departamento (emisor)",
  "emisor.direccion.municipio": "Municipio (emisor)",
  "emisor.direccion.distrito": "Distrito (emisor)",
  "emisor.direccion.complemento": "Dirección del emisor",
};

function normalizeAjvPath(ajvPath: string): string {
  return ajvPath.replace(/^\//, "").replace(/\//g, ".");
}

export function isEmisorAjvPath(ajvPath: string): boolean {
  return normalizeAjvPath(ajvPath).startsWith("emisor.");
}

/**
 * Mapea rutas Ajv/instancePath del JSON MH a campos del formulario Nueva factura.
 */
export function mapAjvPathToFormField(
  ajvPath: string,
): FieldPath<NuevaFacturaFormValues> | null {
  const path = normalizeAjvPath(ajvPath);

  const receptorMap: Record<string, FieldPath<NuevaFacturaFormValues>> = {
    "receptor.nombre": "manualNombre",
    "receptor.numDocumento": "manualNumDoc",
    "receptor.nit": "manualNumDoc",
    "receptor.nrc": "manualNrc",
    "receptor.correo": "manualCorreo",
    "receptor.telefono": "manualTelefono",
    "receptor.tipoDocumento": "manualTipoDoc",
    "receptor.direccion.complemento": "clienteSeleccionadoId",
    "receptor.direccion.distrito": "clienteSeleccionadoId",
  };

  if (receptorMap[path]) return receptorMap[path];

  const cuerpoMatch = path.match(
    /^cuerpoDocumento\.(\d+)\.(descripcion|cantidad|precioUni|montoDescu|uniMedida|codigo)$/,
  );
  if (cuerpoMatch) {
    const idx = cuerpoMatch[1];
    const field = cuerpoMatch[2];
    return `items.${idx}.${field}` as FieldPath<NuevaFacturaFormValues>;
  }

  if (path.startsWith("resumen.totalPagar") || path === "resumen.totalPagar") {
    return "totalPagar";
  }

  if (path.startsWith("identificacion.tipoDte")) {
    return "tipoDte";
  }

  if (isEmisorAjvPath(path)) {
    return null;
  }

  if (path === "cuerpoDocumento" || path.startsWith("cuerpoDocumento")) {
    const idxMatch = path.match(/cuerpoDocumento\.(\d+)/);
    if (idxMatch) {
      return `items.${idxMatch[1]}.descripcion` as FieldPath<NuevaFacturaFormValues>;
    }
    return "items";
  }

  return null;
}

export type ApplyAjvResult = {
  firstField: FieldPath<NuevaFacturaFormValues> | null;
  emisorIssues: EmisorAjvIssue[];
};

export function applyAjvErrorsToForm(
  setError: UseFormSetError<NuevaFacturaFormValues>,
  issues: ApiValidationIssue[],
): ApplyAjvResult {
  let first: FieldPath<NuevaFacturaFormValues> | null = null;
  const emisorIssues: EmisorAjvIssue[] = [];

  for (const issue of issues) {
    const raw = issue.path || "/";
    const normalized = normalizeAjvPath(raw);
    const message = issue.message || "Valor no válido según normativa MH";

    if (isEmisorAjvPath(normalized)) {
      emisorIssues.push({
        path: normalized,
        label: EMISOR_AJV_LABELS[normalized] ?? "Perfil del emisor",
        message,
      });
      continue;
    }

    const field = mapAjvPathToFormField(raw);
    if (field) {
      setError(field, { type: "server", message });
      if (!first) first = field;
    } else {
      setError("root", {
        type: "server",
        message: raw ? `${raw}: ${message}` : message,
      });
    }
  }

  return { firstField: first, emisorIssues };
}

export function getNestedErrorMessage(
  errors: Record<string, unknown>,
  path: string,
): string | undefined {
  const parts = path.split(".");
  let cur: unknown = errors;
  for (const p of parts) {
    if (!cur || typeof cur !== "object") return undefined;
    cur = (cur as Record<string, unknown>)[p];
  }
  if (cur && typeof cur === "object" && "message" in cur) {
    const msg = (cur as { message?: unknown }).message;
    return typeof msg === "string" ? msg : undefined;
  }
  return undefined;
}