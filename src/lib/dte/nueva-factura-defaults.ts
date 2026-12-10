import type { NuevaFacturaFormValues } from "./nueva-factura-schema";

export const DEFAULT_LINEA_FACTURA = {
  tipoItem: "2",
  codigo: "SRV-01",
  descripcion: "",
  cantidad: 1,
  uniMedida: "99",
  precioUni: "" as const,
  montoDescu: "" as const,
  tributos: ["20"],
};

export const DEFAULT_NUEVA_FACTURA: NuevaFacturaFormValues = {
  tipoDte: "01",
  modoReceptor: "CONSUMIDOR_FINAL",
  clienteSeleccionadoId: "",
  manualNombre: "",
  manualTipoDoc: "13",
  manualNumDoc: "",
  manualNrc: "",
  manualCorreo: "",
  manualTelefono: "",
  items: [DEFAULT_LINEA_FACTURA],
  totalPagar: 0,
  condicionOperacion: "1",
  formaPago: "01",
  observaciones: "",
};