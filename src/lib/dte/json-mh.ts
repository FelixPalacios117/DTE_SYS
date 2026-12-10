import type { DteFactura, Emisor } from "../api/types";

/**
 * Esquema oficial del Ministerio de Hacienda (El Salvador)
 * Documento Tributario Electrónico: Factura Electrónica (DTE-01)
 */
export type MhDte01 = {
  identificacion: {
    version: number;
    ambiente: "00" | "01";
    tipoDte: "01";
    numeroControl: string;
    codigoGeneracion: string;
    tipoModelo: number;
    tipoOperacion: number;
    tipoContingencia: number | null;
    motivoContin: string | null;
    fecEmi: string;
    horEmi: string;
    tipoMoneda: "USD";
  };
  emisor: {
    nit: string;
    nrc: string;
    nombre: string;
    codActividad: string;
    descActividad: string;
    nombreComercial?: string;
    tipoEstablecimiento: string;
    direccion: {
      departamento: string;
      municipio: string;
      distrito: string;
      complemento: string;
    };
    telefono: string;
    correo: string;
  };
  receptor: {
    tipoDocumento: string | null;
    numDocumento: string | null;
    nrc: string | null;
    nombre: string;
    nombreComercial?: string | null;
    codActividad: string | null;
    descActividad: string | null;
    direccion: {
      departamento: string;
      municipio: string;
      distrito?: string | null;
      complemento: string;
    } | null;
    telefono: string | null;
    correo: string | null;
  };
  cuerpoDocumento: Array<{
    numItem: number;
    tipoItem: number;
    numeroDocumento: string | null;
    cantidad: number;
    codigo: string;
    codTributo: string | null;
    uniMedida: number;
    descripcion: string;
    precioUni: number;
    montoDescu: number;
    ventaNoSuj: number;
    ventaExenta: number;
    ventaGravada: number;
    tributos: string[] | null;
    psv: number;
    noGravado: number;
    ivaItem: number;
  }>;
  resumen: {
    totalNoSuj: number;
    totalExenta: number;
    totalGravada: number;
    subTotalVentas: number;
    descuNoSuj: number;
    descuExenta: number;
    descuGravada: number;
    porcentajeDescuento: number;
    totalDescu: number;
    tributos: null;
    subTotal: number;
    iva13: number;
    totalIva?: number;
    ivaRete1: number;
    reteRenta: number;
    montoTotalOperacion: number;
    totalNoGravado: number;
    totalPagar: number;
    totalLetras: string;
    saldoFavor: number;
    condicionOperacion: number;
    pagos: Array<{
      codigo: string;
      montoPago: number;
      referencia: string | null;
      plazo: string | null;
      periodo: string | null;
    }>;
    numPagoElectronico: string | null;
  };
  apendice?: Array<{
    campo: string;
    etiqueta: string;
    valor: string;
  }> | null;
};

/**
 * Convierte el modelo de datos de la Factura en el JSON estricto
 * requerido por el validador del Ministerio de Hacienda (MH)
 */
export function armarDte01Json(
  factura: DteFactura,
  emisor: Emisor | null,
): MhDte01 {
  const nitEmisor = (emisor?.nit || "06140101901011").replace(/[^0-9]/g, "");
  const nrcEmisor = (emisor?.nrc || "1234567").replace(/[^0-9]/g, "");

  return {
    identificacion: {
      version: 2, // Normativa 2.0
      ambiente: factura.ambiente || "00",
      tipoDte: "01",
      numeroControl: factura.numeroControl,
      codigoGeneracion: factura.codigoGeneracion,
      tipoModelo: 1, // Previo
      tipoOperacion: 1, // Normal
      tipoContingencia: null,
      motivoContin: null,
      fecEmi: factura.fecEmi,
      horEmi: factura.horEmi,
      tipoMoneda: "USD",
    },
    emisor: {
      nit: nitEmisor,
      nrc: nrcEmisor,
      nombre: emisor?.nombre || "TALLER AUTOMOTRIZ S.A. DE C.V.",
      codActividad: emisor?.codActividad || "45201",
      descActividad:
        emisor?.descActividad || "Mantenimiento y reparación de vehículos automotores",
      nombreComercial: emisor?.nombreComercial || "Taller Automotriz Central",
      tipoEstablecimiento: emisor?.tipoEstablecimiento || "01",
      direccion: {
        departamento: emisor?.direccion?.departamento || "06",
        municipio: emisor?.direccion?.municipio || "14",
        distrito: emisor?.direccion?.distrito || "01",
        complemento:
          emisor?.direccion?.complemento || "Colonia Escalón, San Salvador",
      },
      telefono: (emisor?.telefono || "22345678").replace(/[^0-9]/g, ""),
      correo: emisor?.correo || "facturacion@tallerautomotriz.com",
    },
    receptor: {
      tipoDocumento: factura.receptor.tipoDocumento || null,
      numDocumento: factura.receptor.numDocumento
        ? factura.receptor.tipoDocumento === "03" || factura.receptor.tipoDocumento === "37"
          ? factura.receptor.numDocumento.trim()
          : factura.receptor.numDocumento.replace(/[^0-9]/g, "")
        : null,
      nrc: factura.receptor.nrc ? factura.receptor.nrc.replace(/[^0-9]/g, "") : null,
      nombre: factura.receptor.nombre || "CONSUMIDOR FINAL",
      nombreComercial: factura.receptor.nombreComercial || null,
      codActividad: factura.receptor.codActividad || null,
      descActividad: factura.receptor.descActividad || null,
      direccion: factura.receptor.direccion?.complemento?.trim()
        ? {
            departamento: factura.receptor.direccion.departamento || "06",
            municipio: factura.receptor.direccion.municipio || "14",
            distrito: factura.receptor.direccion.distrito || "01",
            complemento: factura.receptor.direccion.complemento.trim(),
          }
        : null,
      telefono: factura.receptor.telefono
        ? factura.receptor.telefono.replace(/[^0-9]/g, "")
        : null,
      correo: factura.receptor.correo || null,
    },
    cuerpoDocumento: (factura.items || []).map((it) => ({
      numItem: it.numItem,
      tipoItem: parseInt(String(it.tipoItem), 10) || 1,
      numeroDocumento: null,
      cantidad: it.cantidad,
      codigo: it.codigo,
      codTributo: null,
      uniMedida: parseInt(String(it.uniMedida), 10) || 59,
      descripcion: it.descripcion,
      precioUni: it.precioUni,
      montoDescu: it.montoDescu,
      ventaNoSuj: it.ventaNoSuj,
      ventaExenta: it.ventaExenta,
      ventaGravada: it.ventaGravada,
      tributos: it.tributos && it.tributos.length > 0 ? it.tributos : null,
      psv: 0,
      noGravado: 0,
      ivaItem: it.ivaItem,
    })),
    resumen: {
      totalNoSuj: factura.resumen?.totalNoSuj || 0,
      totalExenta: factura.resumen?.totalExenta || 0,
      totalGravada: factura.resumen?.totalGravada || 0,
      subTotalVentas: factura.resumen?.subTotalVentas || 0,
      descuNoSuj: factura.resumen?.descuNoSuj || 0,
      descuExenta: factura.resumen?.descuExenta || 0,
      descuGravada: factura.resumen?.descuGravada || 0,
      porcentajeDescuento: 0,
      totalDescu: factura.resumen?.totalDescu || 0,
      tributos: null,
      subTotal: factura.resumen?.subTotal || 0,
      iva13: factura.resumen?.iva13 ?? factura.resumen?.totalIva ?? 0,
      totalIva: factura.resumen?.totalIva ?? factura.resumen?.iva13 ?? 0,
      ivaRete1: 0,
      reteRenta: 0,
      montoTotalOperacion: factura.resumen?.montoTotalOperacion || factura.totalPagar || 0,
      totalNoGravado: 0,
      totalPagar: factura.resumen?.totalPagar ?? factura.totalPagar ?? 0,
      totalLetras: factura.resumen?.totalLetras || factura.totalLetras || "",
      saldoFavor: 0,
      condicionOperacion: parseInt(String(factura.resumen?.condicionOperacion || "1"), 10) || 1,
      pagos: [
        {
          codigo: factura.resumen?.formaPago || "01",
          montoPago: factura.resumen?.totalPagar ?? factura.totalPagar ?? 0,
          referencia: null,
          plazo: null,
          periodo: null,
        },
      ],
      numPagoElectronico: null,
    },
    apendice: factura.observaciones
      ? [
          {
            campo: "observaciones",
            etiqueta: "Observaciones Generales",
            valor: factura.observaciones,
          },
        ]
      : null,
  };
}

