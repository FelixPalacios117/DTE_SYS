import type { DteLineaItem, DteResumen } from "../api/types";
import { numeroALetras } from "./numero-a-letras";

export type LineaItemInput = {
  tipoItem: "1" | "2" | "3" | "4";
  codigo: string;
  descripcion: string;
  cantidad: number | string;
  uniMedida: string;
  precioUni: number | string;
  montoDescu?: number | string;
  tributos?: string[];
  esExenta?: boolean;
  esNoSujeta?: boolean;
};

/**
 * Calcula los importes de una línea de detalle para FE 01 (Consumidor Final)
 * En FE 01 para consumidor final, los precios gravados incluyen el 13% de IVA.
 */
export function calcularLineaItem(
  item: LineaItemInput,
  numItem: number,
  tipoDte: "01" | "03" | "05" = "01",
): DteLineaItem {
  const rawCant = typeof item.cantidad === "string" ? parseFloat(item.cantidad) || 0 : (item.cantidad ?? 0);
  const rawPrecio = typeof item.precioUni === "string" ? parseFloat(item.precioUni) || 0 : (item.precioUni ?? 0);
  const rawDesc = typeof item.montoDescu === "string" ? parseFloat(item.montoDescu) || 0 : (item.montoDescu ?? 0);

  const cantidad = Math.max(0, rawCant);
  const precioUni = Math.max(0, rawPrecio);
  const rawDescuento = Math.max(0, rawDesc);
  const subtotalBruto = Math.round(cantidad * precioUni * 100) / 100;
  // El descuento no puede exceder el importe bruto de la línea
  const montoDescu = Math.min(rawDescuento, subtotalBruto);
  const subtotalNeto = Math.round((subtotalBruto - montoDescu) * 100) / 100;

  let ventaNoSuj = 0;
  let ventaExenta = 0;
  let ventaGravada = 0;
  let ivaItem = 0;

  if (item.esNoSujeta) {
    ventaNoSuj = subtotalNeto;
  } else if (item.esExenta) {
    ventaExenta = subtotalNeto;
  } else {
    ventaGravada = subtotalNeto;
    if (tipoDte === "03" || tipoDte === "05") {
      // En CCF (03) y NC (05) el precio unitario es neto y el IVA 13% se suma aparte
      ivaItem = Math.round(ventaGravada * 0.13 * 100) / 100;
    } else {
      // En FE (01) el precio incluye IVA 13%: Monto - (Monto / 1.13)
      const baseSinIva = ventaGravada / 1.13;
      ivaItem = Math.round((ventaGravada - baseSinIva) * 100) / 100;
    }
  }

  const tributos =
    item.tributos && item.tributos.length > 0
      ? item.tributos
      : !item.esNoSujeta && !item.esExenta
      ? ["20"]
      : [];

  return {
    numItem,
    tipoItem: item.tipoItem,
    codigo: item.codigo.trim().toUpperCase(),
    descripcion: item.descripcion.trim(),
    cantidad,
    uniMedida: item.uniMedida || "59",
    precioUni,
    montoDescu,
    ventaNoSuj,
    ventaExenta,
    ventaGravada,
    tributos,
    ivaItem,
    subtotal: subtotalNeto,
  };
}

/**
 * Calcula el resumen total de la factura
 */
export function calcularResumenFactura(
  items: DteLineaItem[],
  condicionOperacion = "1",
  formaPago = "01",
  tipoDte: "01" | "03" | "05" = "01",
): DteResumen {
  let totalNoSuj = 0;
  let totalExenta = 0;
  let totalGravada = 0;
  let descuNoSuj = 0;
  let descuExenta = 0;
  let descuGravada = 0;

  for (const item of items) {
    totalNoSuj += item.ventaNoSuj;
    totalExenta += item.ventaExenta;
    totalGravada += item.ventaGravada;

    if (item.ventaNoSuj > 0) {
      descuNoSuj += item.montoDescu;
    } else if (item.ventaExenta > 0) {
      descuExenta += item.montoDescu;
    } else if (item.ventaGravada > 0 || item.tributos?.includes("20")) {
      descuGravada += item.montoDescu;
    } else {
      descuGravada += item.montoDescu;
    }
  }

  totalNoSuj = Math.round(totalNoSuj * 100) / 100;
  totalExenta = Math.round(totalExenta * 100) / 100;
  totalGravada = Math.round(totalGravada * 100) / 100;
  descuNoSuj = Math.round(descuNoSuj * 100) / 100;
  descuExenta = Math.round(descuExenta * 100) / 100;
  descuGravada = Math.round(descuGravada * 100) / 100;
  const totalDescu = Math.round((descuNoSuj + descuExenta + descuGravada) * 100) / 100;

  // En FE 01 el IVA 13% contenido es la sumatoria exacta de ivaItem de las líneas para evitar discrepancias de redondeo
  const iva13 = Math.round(items.reduce((acc, it) => acc + (it.ivaItem || 0), 0) * 100) / 100;

  const subTotalVentas = Math.round((totalNoSuj + totalExenta + totalGravada) * 100) / 100;
  const montoTotalOperacion =
    tipoDte === "03" || tipoDte === "05"
      ? Math.round((subTotalVentas + iva13) * 100) / 100
      : subTotalVentas;
  const totalPagar = montoTotalOperacion;
  const totalLetras = numeroALetras(totalPagar);

  return {
    totalNoSuj,
    totalExenta,
    totalGravada,
    subTotalVentas,
    descuNoSuj,
    descuExenta,
    descuGravada,
    porcentajeDescuento: 0,
    totalDescu,
    subTotal: subTotalVentas,
    iva13,
    totalIva: iva13,
    montoTotalOperacion,
    totalPagar,
    totalLetras,
    condicionOperacion,
    formaPago,
  };
}

