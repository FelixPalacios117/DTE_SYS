/**
 * Catálogos Oficiales del Ministerio de Hacienda (El Salvador)
 * CAT-002: Tipo de Documento Tributario Electrónico (DTE)
 * CAT-011: Tipos de Ítem
 * CAT-014: Unidades de Medida
 * CAT-015: Códigos de Tributos
 * CAT-016: Condición de la Operación
 * CAT-017: Formas de Pago
 * CAT-022: Tipo de Documento de Identificación del Receptor
 */

export type CatalogoItem = {
  codigo: string;
  valores: string;
};

// CAT-002: Tipo de Documento Tributario Electrónico (DTE)
export const CAT_002_TIPOS_DTE: CatalogoItem[] = [
  { codigo: "01", valores: "Factura Electrónica (FE)" },
  { codigo: "03", valores: "Comprobante de Crédito Fiscal (CCF)" },
  { codigo: "05", valores: "Nota de Crédito (NC)" },
  { codigo: "06", valores: "Nota de Débito (ND)" },
  { codigo: "14", valores: "Factura de Sujeto Excluido (FSE)" },
];

// CAT-022: Tipo de Documento de Identificación del Receptor
export const CAT_022_TIPOS_DOCUMENTO: CatalogoItem[] = [
  { codigo: "13", valores: "DUI (Documento Único de Identidad)" },
  { codigo: "36", valores: "NIT (Número de Identificación Tributaria)" },
  { codigo: "03", valores: "Pasaporte" },
  { codigo: "02", valores: "Carnet de Residencia" },
  { codigo: "37", valores: "Otro documento extranjero" },
];

// CAT-011: Tipos de Ítem (Bienes o Servicios)
export const CAT_011_TIPOS_ITEM: CatalogoItem[] = [
  { codigo: "1", valores: "Bienes (Productos / Repuestos)" },
  { codigo: "2", valores: "Servicios (Mano de obra / Reparaciones)" },
  { codigo: "3", valores: "Ambos (Bienes y Servicios)" },
  { codigo: "4", valores: "Otros" },
];

// CAT-014: Unidades de Medida más comunes
export const CAT_014_UNIDADES_MEDIDA: CatalogoItem[] = [
  { codigo: "59", valores: "59 — Unidad (U)" },
  { codigo: "99", valores: "99 — Otra / Servicio" },
  { codigo: "58", valores: "58 — Kilogramo (kg)" },
  { codigo: "23", valores: "23 — Gramo (g)" },
  { codigo: "20", valores: "20 — Litro (L)" },
  { codigo: "22", valores: "22 — Galón (gal)" },
  { codigo: "34", valores: "34 — Metro (m)" },
  { codigo: "18", valores: "18 — Juego / Kit" },
  { codigo: "49", valores: "49 — Par" },
  { codigo: "44", valores: "44 — Pieza" },
  { codigo: "37", valores: "37 — Hora (Mano de obra)" },
];

// CAT-015: Códigos de Tributos
export const CAT_015_TRIBUTOS: CatalogoItem[] = [
  { codigo: "20", valores: "Impuesto al Valor Agregado 13% (IVA)" },
  { codigo: "C3", valores: "Contribución Especial de Seguridad Ciudadana (CESC)" },
  { codigo: "D1", valores: "Fovial ($0.20 por galón)" },
  { codigo: "D2", valores: "Cotrans ($0.10 por galón)" },
];

// CAT-016: Condición de la Operación
export const CAT_016_CONDICIONES_OPERACION: CatalogoItem[] = [
  { codigo: "1", valores: "Contado" },
  { codigo: "2", valores: "Crédito" },
  { codigo: "3", valores: "Otro" },
];

// CAT-017: Formas de Pago
export const CAT_017_FORMAS_PAGO: CatalogoItem[] = [
  { codigo: "01", valores: "Billetes y monedas (Efectivo)" },
  { codigo: "02", valores: "Tarjeta de Débito" },
  { codigo: "03", valores: "Tarjeta de Crédito" },
  { codigo: "04", valores: "Cheque" },
  { codigo: "05", valores: "Transferencia / Depósito bancario" },
  { codigo: "06", valores: "Vale o Cupón" },
  { codigo: "99", valores: "Otros" },
];

// CAT-013: Distritos de El Salvador (Normativa 2.0)
export const CAT_013_DISTRITOS: (CatalogoItem & { municipioId?: string; departamentoId?: string })[] = [
  // San Salvador Centro (14)
  { codigo: "01", valores: "01 — San Salvador", municipioId: "14", departamentoId: "06" },
  { codigo: "02", valores: "02 — Mejicanos", municipioId: "14", departamentoId: "06" },
  { codigo: "03", valores: "03 — Ayutuxtepeque", municipioId: "14", departamentoId: "06" },
  { codigo: "04", valores: "04 — Cuscatancingo", municipioId: "14", departamentoId: "06" },
  { codigo: "05", valores: "05 — Ciudad Delgado", municipioId: "14", departamentoId: "06" },
  // San Salvador Este (15)
  { codigo: "01", valores: "01 — Ilopango", municipioId: "15", departamentoId: "06" },
  { codigo: "02", valores: "02 — San Martín", municipioId: "15", departamentoId: "06" },
  { codigo: "03", valores: "03 — Soyapango", municipioId: "15", departamentoId: "06" },
  { codigo: "04", valores: "04 — Tonacatepeque", municipioId: "15", departamentoId: "06" },
  // San Salvador Oeste (16)
  { codigo: "01", valores: "01 — Apopa", municipioId: "16", departamentoId: "06" },
  { codigo: "02", valores: "02 — Nejapa", municipioId: "16", departamentoId: "06" },
  // San Salvador Norte (17)
  { codigo: "01", valores: "01 — Aguilares", municipioId: "17", departamentoId: "06" },
  { codigo: "02", valores: "02 — El Paisnal", municipioId: "17", departamentoId: "06" },
  { codigo: "03", valores: "03 — Guazapa", municipioId: "17", departamentoId: "06" },
  // San Salvador Sur (18)
  { codigo: "01", valores: "01 — Panchimalco", municipioId: "18", departamentoId: "06" },
  { codigo: "02", valores: "02 — Rosario de Mora", municipioId: "18", departamentoId: "06" },
  { codigo: "03", valores: "03 — San Marcos", municipioId: "18", departamentoId: "06" },
  { codigo: "04", valores: "04 — Santo Tomás", municipioId: "18", departamentoId: "06" },
  { codigo: "05", valores: "05 — Santiago Texacuangos", municipioId: "18", departamentoId: "06" },
  // La Libertad Sur (25)
  { codigo: "01", valores: "01 — Santa Tecla", municipioId: "25", departamentoId: "05" },
  { codigo: "02", valores: "02 — Comasagua", municipioId: "25", departamentoId: "05" },
  // La Libertad Centro (23)
  { codigo: "01", valores: "01 — San Juan Opico", municipioId: "23", departamentoId: "05" },
  { codigo: "02", valores: "02 — Ciudad Arce", municipioId: "23", departamentoId: "05" },
  // Santa Ana Centro (14)
  { codigo: "01", valores: "01 — Santa Ana", municipioId: "14", departamentoId: "02" },
  // San Miguel Centro (21)
  { codigo: "01", valores: "01 — San Miguel", municipioId: "21", departamentoId: "12" },
];

export function getDistritosPorMunicipio(
  municipioId?: string,
  departamentoId?: string,
): (CatalogoItem & { municipioId?: string; departamentoId?: string })[] {
  if (!municipioId) {
    return [{ codigo: "01", valores: "01 — Distrito Central / Principal" }];
  }
  const matches = CAT_013_DISTRITOS.filter((d) => {
    if (d.municipioId !== municipioId) return false;
    if (departamentoId && d.departamentoId && d.departamentoId !== departamentoId) return false;
    return true;
  });
  if (matches.length > 0) return matches;
  return [{ codigo: "01", valores: "01 — Distrito Central / Principal", municipioId, departamentoId }];
}

export function getDistritoLabel(codigo: string): string {
  const item = CAT_013_DISTRITOS.find((d) => d.codigo === codigo);
  return item ? item.valores : `Distrito ${codigo}`;
}

export function getUnidadMedidaLabel(codigo: number | string): string {
  const str = String(codigo);
  const item = CAT_014_UNIDADES_MEDIDA.find((u) => String(u.codigo) === str);
  return item ? item.valores : `Código ${codigo}`;
}

export function getTipoDocumentoLabel(codigo: string): string {
  const item = CAT_022_TIPOS_DOCUMENTO.find((d) => d.codigo === codigo);
  return item ? item.valores : `Doc ${codigo}`;
}

export function getFormaPagoLabel(codigo: string): string {
  const item = CAT_017_FORMAS_PAGO.find((f) => f.codigo === codigo);
  return item ? item.valores : `Pago ${codigo}`;
}

export function getCondicionOperacionLabel(codigo: string | number): string {
  const str = String(codigo);
  const item = CAT_016_CONDICIONES_OPERACION.find((c) => c.codigo === str);
  return item ? item.valores : `Condición ${codigo}`;
}
