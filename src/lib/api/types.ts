// Auth
export type LoginRequest = { email: string; password: string };
export type RegisterRequest = { email: string; password: string; name: string };
export type AuthResponse = {
  accessToken: string;
  refreshToken: string;
  user: UserProfile;
};
export type RefreshRequest = { refreshToken: string };
export type UserProfile = {
  id: string;
  email: string;
  name: string;
  role: "admin" | "operador";
  organizationId: string;
};

// Emisor
export type Emisor = {
  id: string;
  nit: string;
  nrc: string;
  nombre: string; // razón social
  nombreComercial?: string;
  tipoEstablecimiento: string;
  direccion: DireccionEmisor;
  telefono: string;
  correo: string;
  codActividad: string;
  descActividad: string;
  ambiente: "00" | "01"; // 00 = test, 01 = prod
  tipoDocumento?: string;
  numDocumento?: string;
  mhCredentialsSet: boolean; // true if MH user/pass are saved (never expose actual values)
  certificateUploaded: boolean;
};

export type DireccionEmisor = {
  departamento: string;
  municipio: string;
  distrito?: string;
  complemento: string;
};

export type EmisorUpsertRequest = Omit<
  Emisor,
  "id" | "mhCredentialsSet" | "certificateUploaded"
>;

export type MhCredentialsRequest = { mhUser: string; mhPassword: string };

// Clientes / Receptores (Fase 2)
export type TipoDocumentoReceptor = "13" | "36" | "03" | "02" | "37";

export type DireccionCliente = {
  departamento: string;
  municipio: string;
  distrito?: string;
  complemento: string;
};

export type Cliente = {
  id: string;
  tipoDocumento: TipoDocumentoReceptor;
  numDocumento: string; // DUI o NIT sin guiones
  nrc?: string; // Para contribuyentes Crédito Fiscal
  nombre: string;
  nombreComercial?: string;
  codActividad?: string;
  descActividad?: string;
  telefono?: string;
  correo?: string;
  direccionDistrito?: string;
  direccion?: DireccionCliente;
  createdAt?: string;
  updatedAt?: string;
};

export type ClienteUpsertRequest = Omit<Cliente, "id" | "createdAt" | "updatedAt">;

// Productos / Servicios (Fase 2)
export type TipoItem = "1" | "2" | "3" | "4";

export type ProductoVariante = {
  id?: string;
  etiqueta: string;
  marcasCompatibles?: string[];
  modelosCompatibles?: string | null;
  precioUni: number;
  notas?: string | null;
};

export type Producto = {
  id: string;
  codigo?: string | null; // Código interno de producto o servicio (opcional)
  nombre?: string | null;
  descripcion: string;
  tipoItem: TipoItem; // 1 = Bien, 2 = Servicio
  precioUni: number; // Precio unitario de venta
  costoCompra?: number | null; // Costo de compra o costo interno (opcional)
  uniMedida: string; // CAT-014 (ej. 59 = Unidad)
  tributos: string[]; // CAT-015 (ej. ["20"] = IVA)
  existencia?: number;
  controlaStock?: boolean;
  stockMinimo?: number;
  variantes?: ProductoVariante[];
  activo?: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type ProductoUpsertRequest = Omit<Producto, "id" | "createdAt" | "updatedAt">;

// DTE / Factura Electrónica (Fase 3 & Normativa 2.0)
export type EstadoDte =
  | "BORRADOR"
  | "FIRMADO"
  | "PROCESADO"
  | "TRANSMITIDO"
  | "OBSERVADO"
  | "RECHAZADO"
  | "ANULADO"
  | "INVALIDADO";

export type DteLineaItem = {
  numItem: number;
  tipoItem: TipoItem;
  codigo: string;
  descripcion: string;
  cantidad: number;
  uniMedida: string;
  precioUni: number;
  montoDescu: number;
  ventaNoSuj: number;
  ventaExenta: number;
  ventaGravada: number;
  tributos: string[]; // e.g. ["20"]
  ivaItem: number;
  subtotal: number;
};

export type DteReceptor = {
  clienteId?: string | null;
  tipoDocumento?: string | null;
  numDocumento?: string | null;
  nrc?: string | null;
  nombre: string;
  nombreComercial?: string | null;
  codActividad?: string | null;
  descActividad?: string | null;
  direccion?: DireccionCliente | null;
  telefono?: string | null;
  correo?: string | null;
};

export type DteResumen = {
  totalNoSuj: number;
  totalExenta: number;
  totalGravada: number;
  subTotalVentas: number;
  descuNoSuj: number;
  descuExenta: number;
  descuGravada: number;
  porcentajeDescuento?: number;
  totalDescu: number;
  subTotal: number;
  iva13: number;
  totalIva?: number;
  montoTotalOperacion: number;
  totalPagar: number;
  totalLetras: string;
  condicionOperacion: string | number; // "1" Contado, "2" Crédito
  formaPago?: string; // "01" Efectivo, "02" Débito, etc.
};

export type EventoInvalidacion = {
  /** Normativa 2.0: evento EVT-INVALIDACION usa schema versión 3 */
  version?: number;
  tipoDte?: string;
  codigoGeneracion?: string;
  numeroControl?: string;
  fecAnula?: string;
  horAnula?: string;
  motivo?: string;
  usuarioResponsable?: string;
  selloInvalidacion?: string;
};

export type IntegracionMhInterna = {
  firmaSimulada?: boolean;
  transmisionSimulada?: boolean;
  invalidacionSimulada?: boolean;
};

export type RespuestaMh = {
  estado?: string;
  codigoGeneracion?: string;
  selloRecibido?: string;
  fhProcesamiento?: string;
  descripcionMsg?: string;
  codigoMsg?: string;
  observaciones?: string[];
  eventoInvalidacion?: EventoInvalidacion;
  /** Metadatos internos del sistema (no enviados al MH). */
  _integracion?: IntegracionMhInterna;
  [key: string]: unknown;
};

export type DteValidationIssue = {
  path: string;
  message: string;
};

export type DteFactura = {
  id: string;
  codigoGeneracion: string; // UUID v4 en MAYÚSCULAS
  numeroControl: string; // DTE-01-00010001-000000000000001
  tipoDte: "01" | "03" | "05"; // 01 = FE, 03 = CCF, 05 = NC
  version?: number; // 2 para FE (Normativa 2.0)
  schemaVersion?: number;
  ambiente: "00" | "01";
  fecEmi: string; // YYYY-MM-DD
  horEmi: string; // HH:mm:ss
  estado: EstadoDte;
  receptor: DteReceptor;
  items: DteLineaItem[];
  resumen: DteResumen;
  totalPagar?: number;
  totalLetras?: string;
  firmaJws?: string | null;
  selloRecibido?: string | null;
  observaciones?: string | null;
  respuestaMh?: RespuestaMh | null;
  jsonBody?: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
  /** Certificado de firma generado en sandbox (sin P12 real). Solo en respuesta inmediata de firmar. */
  isMockKey?: boolean;
  /** Datos cargados desde contingencia local (solo lectura; sin validez MH). */
  _soloLecturaLocal?: boolean;
};

export type CreateDteDraftRequest = {
  tipoDte: "01" | "03" | "05";
  receptor: DteReceptor;
  items: Array<{
    tipoItem: TipoItem;
    codigo: string;
    descripcion: string;
    cantidad: number;
    uniMedida: string;
    precioUni: number;
    montoDescu?: number;
    tributos?: string[];
    esExenta?: boolean;
    esNoSujeta?: boolean;
  }>;
  condicionOperacion: string;
  formaPago: string;
  observaciones?: string;
};
