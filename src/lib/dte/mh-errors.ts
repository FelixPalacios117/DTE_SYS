const MH_ERROR_MAP: Array<{ pattern: RegExp; message: string }> = [
  {
    pattern: /401|unauthorized|token.*inv[aá]lido|credenciales/i,
    message:
      "Error de autenticación con el Ministerio de Hacienda (401). Verifica tu usuario y clave de API MH en Ajustes.",
  },
  {
    pattern: /403|forbidden|no autorizado/i,
    message:
      "Acceso denegado por el Ministerio de Hacienda (403). Verifica permisos de transmisión y ambiente (00/01).",
  },
  {
    pattern: /certificado|\.p12|firma|jws|rs512|simulado/i,
    message:
      "Error con el certificado digital (.p12) o firma JWS. Verifica que el archivo y su contraseña sean válidos.",
  },
  {
    pattern: /nit|nrc|emisor no coincide/i,
    message:
      "El NIT o NRC del emisor o receptor no coincide con los registros válidos de la DGII.",
  },
  {
    pattern: /distrito|cat-013|municipio|departamento/i,
    message:
      "Dirección fiscal incompleta: verifica Departamento, Municipio y Distrito (CAT-013).",
  },
  {
    pattern: /correlativo|numeroControl|duplicad|ya existe.*codigoGeneracion/i,
    message:
      "Conflicto de correlativo, número de control o código de generación duplicado. Intenta generar un nuevo borrador.",
  },
  {
    pattern: /schema|esquema|ajv|estructura|campo requerido|formato/i,
    message:
      "El documento DTE no cumple con el esquema JSON oficial del Ministerio de Hacienda (Normativa 2.0).",
  },
  {
    pattern: /fecha|fecEmi|horEmi|extempor[aá]ne/i,
    message:
      "La fecha u hora de emisión está fuera de la ventana permitida por el Ministerio de Hacienda.",
  },
  {
    pattern: /econnrefused|network|timeout|tiempo de espera|fetch failed|503|502/i,
    message:
      "No se pudo conectar con el servicio de transmisión del MH. Verifica tu conexión o intenta nuevamente.",
  },
];

export function formatMhError(err: unknown, fallback = "Error al procesar la operación DTE"): string {
  const raw = err instanceof Error ? err.message : typeof err === "string" ? err : fallback;
  for (const entry of MH_ERROR_MAP) {
    if (entry.pattern.test(raw)) {
      return `${entry.message} (${raw})`;
    }
  }
  return raw || fallback;
}
