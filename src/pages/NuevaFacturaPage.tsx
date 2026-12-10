import { useState, useEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import type { Producto } from "@/lib/api/types";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createDteDraft, firmarDte } from "@/lib/api/dte";
import type { FieldPath } from "react-hook-form";
import type { NuevaFacturaFormValues } from "@/lib/dte/nueva-factura-schema";
import {
  formFieldDomId,
  getNestedErrorMessage,
} from "@/lib/dte/nueva-factura-form-errors";
import {
  FormFieldError,
  fieldInvalidClass,
} from "@/components/facturas/form-field-error";
import { useNuevaFacturaForm } from "@/lib/dte/use-nueva-factura-form";
import { isFirmaSimulada } from "@/lib/dte/integracion-mh";
import { fetchClientes } from "@/lib/api/clientes";
import { fetchProductos } from "@/lib/api/productos";
import { fetchEmisor } from "@/lib/api/emisor";
import {
  CAT_016_CONDICIONES_OPERACION,
  CAT_017_FORMAS_PAGO,
  CAT_022_TIPOS_DOCUMENTO,
} from "@/lib/catalogs/mh";
import { SelectorProductoDialog } from "@/components/facturas/selector-producto-dialog";
import { AppPageHeader } from "@/components/layout/app-page-header";
import { StatusChip } from "@/components/ui/status-chip";
import { LoginBrandSpinner } from "@/components/login/login-brand-spinner";
import { useActionLoader } from "@/components/layout/navigation-progress";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import {
  ArrowLeft,
  Plus,
  Trash2,
  Package,
  User,
  Save,
  KeyRound,
  DollarSign,
  AlertCircle,
  Zap,
  Receipt,
  Copy,
  Wrench,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function NuevaFacturaPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { startActionLoader } = useActionLoader();

  // Dialog selector de productos
  const [selectorOpen, setSelectorOpen] = useState(false);

  // Consultas auxiliares
  const { data: clientes = [] } = useQuery({
    queryKey: ["clientes"],
    queryFn: () => fetchClientes(),
  });

  const { data: emisor } = useQuery({
    queryKey: ["emisor"],
    queryFn: fetchEmisor,
  });

  const { data: productos = [] } = useQuery({
    queryKey: ["productos"],
    queryFn: () => fetchProductos(),
  });

  const {
    setValue,
    clearErrors,
    formErrors,
    emisorAjvIssues,
    fields,
    tipoDte,
    modoReceptor,
    clienteSeleccionadoId,
    manualNombre,
    manualTipoDoc,
    manualNumDoc,
    manualNrc,
    manualCorreo,
    manualTelefono,
    condicionOperacion,
    formaPago,
    observaciones,
    items,
    lineasCalculadas,
    resumen,
    handleTipoDteChange,
    handleSelectProducto,
    replaceItems,
    handleAgregarLineaManual,
    handleUpdateItem,
    handleRemoveItem,
    handleDuplicateItem,
    handleApplyPercentDiscount,
    buildPayload,
    validarFormulario,
    notifyDteApiError,
  } = useNuevaFacturaForm(clientes, { push: navigate });

  const location = useLocation();
  const prefilledRef = useRef(false);
  useEffect(() => {
    if (prefilledRef.current) return;
    const state = location.state as {
      prefillProducto?: Producto;
      prefillItems?: Array<Producto & { cantidad?: number; montoDescu?: number }>;
    } | null;
    if (state?.prefillItems && state.prefillItems.length > 0) {
      prefilledRef.current = true;
      replaceItems(
        state.prefillItems.map((p) => ({
          tipoItem: p.tipoItem,
          codigo: p.codigo ?? "",
          descripcion: p.descripcion,
          cantidad: p.cantidad ?? 1,
          uniMedida: p.uniMedida,
          precioUni: p.precioUni,
          montoDescu: p.montoDescu ?? 0,
          tributos: p.tributos || ["20"],
        })),
      );
      toast.success(
        `Cargados ${state.prefillItems.length} ítems desde la calculadora`,
      );
      return;
    }
    if (state?.prefillProducto) {
      prefilledRef.current = true;
      handleSelectProducto(state.prefillProducto);
    }
  }, [location.state, handleSelectProducto, replaceItems]);

  // Mutación para guardar borrador
  const draftMutation = useMutation({
    mutationFn: createDteDraft,
    onSuccess: (nuevoDte) => {
      queryClient.invalidateQueries({ queryKey: ["facturas"] });
      toast.success(`Borrador ${nuevoDte.numeroControl} guardado`);
      navigate(`/facturas/${nuevoDte.id}`);
    },
    onError: (err: unknown) => {
      notifyDteApiError(err);
    },
  });

  // Mutación para guardar y firmar
  const [firmando, setFirmando] = useState(false);

  const handleGuardarBorrador = async () => {
    if (!(await validarFormulario())) return;
    draftMutation.mutate(buildPayload());
  };

  const handleGuardarYFirmar = async () => {
    if (!(await validarFormulario())) return;

    if (!emisor?.certificateUploaded) {
      const confirmar = confirm(
        "Aviso: Aún no has subido tu certificado .p12 de firma electrónica en Configuración. ¿Deseas firmar en modo simulación de pruebas?",
      );
      if (!confirmar) return;
    }

    setFirmando(true);
    const stopLoader = startActionLoader("Creando y firmando factura DTE…");
    try {
      const dteCreado = await createDteDraft(buildPayload());
      const dteFirmado = await firmarDte(dteCreado.id);
      queryClient.invalidateQueries({ queryKey: ["facturas"] });
      if (dteFirmado.isMockKey || isFirmaSimulada(dteFirmado)) {
        toast.warning(
          `Factura ${dteFirmado.numeroControl} firmada con certificado de desarrollo (no válido ante MH).`,
        );
      } else {
        toast.success(`Factura ${dteFirmado.numeroControl} firmada correctamente`);
      }
      navigate(`/facturas/${dteFirmado.id}`);
    } catch (err: unknown) {
      notifyDteApiError(err);
    } finally {
      setFirmando(false);
      stopLoader();
    }
  };

  // Atajos de teclado Pro (Ctrl+Enter para emitir, Ctrl+S para guardar borrador)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        void handleGuardarYFirmar();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        handleGuardarBorrador();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, tipoDte, modoReceptor, clienteSeleccionadoId, manualNombre, manualNumDoc, manualNrc, manualTipoDoc, manualCorreo, manualTelefono, condicionOperacion, formaPago, observaciones]);

  const formatPrecio = (precio: number | string) => {
    const num = typeof precio === "number" ? precio : parseFloat(String(precio)) || 0;
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
    }).format(!isNaN(num) ? num : 0);
  };

  return (
    <div className="space-y-6">
      {/* Cabecera Pro estilo AppPageHeader */}
      <AppPageHeader
        section={
          tipoDte === "03"
            ? "Crédito Fiscal · DTE-03 V4"
            : tipoDte === "05"
              ? "Nota de Crédito · DTE-05 V4"
              : "Factura Electrónica · DTE-01 V2"
        }
        title={
          tipoDte === "03"
            ? "Nuevo Crédito Fiscal (CCF)"
            : tipoDte === "05"
              ? "Nueva Nota de Crédito"
              : "Nueva factura"
        }
        subtitle={
          tipoDte === "03"
            ? "Comprobante de Crédito Fiscal (versión 4) para contribuyentes con NIT y NRC."
            : tipoDte === "05"
              ? "Nota de Crédito Electrónica (versión 4) con IVA 13% desglosado."
              : "Factura electrónica a consumidor final en USD (versión 2), firmada y enviada a Hacienda."
        }
        icon={Receipt}
        extraChip={
          <div className="dte-segment p-1 bg-muted/80 border border-border">
            {(
              [
                { id: "01", label: "FE (01 · V2)" },
                { id: "03", label: "CCF (03 · V4)" },
                { id: "05", label: "NC (05 · V4)" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleTipoDteChange(opt.id)}
                className={`h-7.5 rounded-md px-2.5 text-xs font-semibold transition-all cursor-pointer ${
                  tipoDte === opt.id
                    ? "bg-card text-foreground shadow-xs font-bold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        }
        action={
          <Link
            to="/facturas"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 text-xs sm:text-[13px] font-medium text-foreground transition-colors hover:bg-muted"
          >
            <ArrowLeft className="size-3.5" />
            Volver
          </Link>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Columna Izquierda (2/3): Formulario de Receptor, Ítems y Pagos */}
        <div className="lg:col-span-2 space-y-5">
          {/* 1. SECCIÓN RECEPTOR */}
          <div className="dte-surface space-y-4 p-5 sm:p-6">
            <div className="flex items-center gap-2.5 border-b border-border pb-3.5">
              <User className="size-4 text-primary shrink-0" />
              <div>
                <p className="text-sm font-semibold text-foreground">Receptor del comprobante</p>
                <p className="text-xs text-muted-foreground">Cliente o persona a quien se emite la factura</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-1 rounded-lg border border-border bg-muted/70 p-1 min-[480px]:grid-cols-3">
              {(
                [
                  ["CONSUMIDOR_FINAL", "Consumidor final"],
                  ["CLIENTE_REGISTRADO", "Cliente guardado"],
                  ["MANUAL", "Ingreso manual"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  disabled={id === "CONSUMIDOR_FINAL" && tipoDte !== "01"}
                  title={
                    id === "CONSUMIDOR_FINAL" && tipoDte !== "01"
                      ? "No aplica para CCF ni Nota de Crédito"
                      : undefined
                  }
                  onClick={() => {
                    clearErrors("modoReceptor");
                    setValue("modoReceptor", id);
                  }}
                  className={`h-9 truncate rounded-md px-2 text-xs font-medium transition-colors cursor-pointer sm:text-[13px] disabled:cursor-not-allowed disabled:opacity-45 ${
                    modoReceptor === id
                      ? "bg-card text-foreground shadow-2xs font-semibold"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {formErrors.modoReceptor?.message && (
              <FormFieldError message={formErrors.modoReceptor.message} className="px-1" />
            )}
            {formErrors.root?.message && (
              <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {formErrors.root.message}
              </div>
            )}

            {emisorAjvIssues.length > 0 && (
              <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3.5 text-xs text-destructive space-y-2">
                <p className="font-semibold flex items-center gap-2">
                  <Wrench className="size-3.5 shrink-0" />
                  Perfil del emisor incompleto o inválido (validación MH)
                </p>
                <ul className="list-disc pl-4 space-y-1">
                  {emisorAjvIssues.map((issue) => (
                    <li key={issue.path}>
                      <span className="font-medium">{issue.label}:</span> {issue.message}
                    </li>
                  ))}
                </ul>
                <Link
                  to="/configuracion"
                  className="inline-flex items-center gap-1.5 font-semibold underline underline-offset-2 hover:opacity-90"
                >
                  Ir a Configuración
                </Link>
              </div>
            )}

            {/* Alerta normativa MH para operaciones >= $200 */}
            {resumen.totalPagar >= 200 && (
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-3">
                <AlertCircle className="size-4.5 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                <div className="space-y-1">
                  <p className="font-bold">
                    Normativa Tributaria MH: Operación de $200.00 USD o más
                  </p>
                  <p className="text-[11px] leading-relaxed text-amber-700 dark:text-amber-300/90">
                    El Ministerio de Hacienda exige identificar obligatoriamente al cliente con su nombre y número de documento (DUI o NIT).
                    {modoReceptor === "CONSUMIDOR_FINAL" && (
                      <span className="font-semibold block mt-1 underline">
                        Por favor selecciona &quot;Cliente Guardado&quot; o &quot;Ingreso Manual&quot; para ingresar los datos.
                      </span>
                    )}
                  </p>
                </div>
              </div>
            )}

            {/* Modo Consumidor Final */}
            {modoReceptor === "CONSUMIDOR_FINAL" && (
              <div className="rounded-lg border border-border bg-zinc-50/70 dark:bg-input p-3.5 text-xs text-muted-foreground">
                <p className="font-semibold text-zinc-950 dark:text-white">Venta en Mostrador a Consumidor Final</p>
                <p className="text-[11px] mt-0.5 leading-relaxed">
                  Se emitirá a nombre genérico de <strong>CONSUMIDOR FINAL</strong> sin número de documento
                  específico, conforme a la normativa para ventas menores a $200.00 USD.
                </p>
              </div>
            )}

            {/* Modo Cliente Guardado */}
            {modoReceptor === "CLIENTE_REGISTRADO" && (
              <div className="space-y-2">
                <Label className="text-xs font-semibold text-foreground/90">Seleccionar cliente del directorio</Label>
                {clientes.length === 0 ? (
                  <div className="text-xs text-muted-foreground p-4 border border-dashed border-zinc-300 dark:border-zinc-800 rounded-lg text-center space-y-1 bg-zinc-50 dark:bg-input">
                    <p className="font-semibold text-zinc-950 dark:text-white">No hay clientes guardados aún</p>
                    <p className="text-[11px]">
                      Puedes usar la pestaña &quot;Ingreso Manual&quot; o registrarlos en el menú Clientes.
                    </p>
                  </div>
                ) : (
                  <select
                    id={formFieldDomId(["clienteSeleccionadoId"])}
                    value={clienteSeleccionadoId}
                    onChange={(e) => {
                      clearErrors("clienteSeleccionadoId");
                      setValue("clienteSeleccionadoId", e.target.value);
                    }}
                    aria-invalid={Boolean(formErrors.clienteSeleccionadoId)}
                    className={cn(
                      "w-full rounded-lg border border-border bg-zinc-50 dark:bg-input text-zinc-950 dark:text-white px-3 py-2 text-xs font-medium shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary h-10",
                      fieldInvalidClass(Boolean(formErrors.clienteSeleccionadoId)),
                    )}
                  >
                    <option value="">-- Elige un cliente registrado --</option>
                    {clientes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nombre} · {c.numDocumento}
                      </option>
                    ))}
                  </select>
                )}
                <FormFieldError message={formErrors.clienteSeleccionadoId?.message} />
              </div>
            )}

            {/* Modo Manual */}
            {modoReceptor === "MANUAL" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="space-y-1 sm:col-span-2">
                  <Label className="text-xs font-semibold text-foreground/90">Nombre Completo o Razón Social *</Label>
                  <Input
                    id={formFieldDomId(["manualNombre"])}
                    placeholder="Ej. Juan Carlos Pérez"
                    value={manualNombre}
                    onChange={(e) => {
                      clearErrors("manualNombre");
                      setValue("manualNombre", e.target.value);
                    }}
                    aria-invalid={Boolean(formErrors.manualNombre)}
                    className={cn(
                      "text-xs h-10 rounded-lg bg-zinc-50 dark:bg-input border-border text-zinc-950 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus-visible:ring-2 focus-visible:ring-primary",
                      fieldInvalidClass(Boolean(formErrors.manualNombre)),
                    )}
                  />
                  <FormFieldError message={formErrors.manualNombre?.message} />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-semibold text-foreground/90">Tipo de Documento</Label>
                  <select
                    value={manualTipoDoc}
                    onChange={(e) => setValue("manualTipoDoc", e.target.value)}
                    className="w-full rounded-lg border border-border bg-zinc-50 dark:bg-input text-zinc-950 dark:text-white px-3 py-2 text-xs shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary h-10"
                  >
                    {CAT_022_TIPOS_DOCUMENTO.map((doc) => (
                      <option key={doc.codigo} value={doc.codigo}>
                        {doc.valores}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-semibold text-foreground/90">
                    {tipoDte === "03" || tipoDte === "05"
                      ? "NIT del receptor (sin guiones) *"
                      : "Número de Documento (sin guiones)"}
                  </Label>
                  <Input
                    id={formFieldDomId(["manualNumDoc"])}
                    placeholder="000000000"
                    value={manualNumDoc}
                    onChange={(e) => {
                      clearErrors("manualNumDoc");
                      setValue("manualNumDoc", e.target.value);
                    }}
                    aria-invalid={Boolean(formErrors.manualNumDoc)}
                    className={cn(
                      "text-xs h-10 rounded-lg font-mono bg-zinc-50 dark:bg-input border-border text-zinc-950 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus-visible:ring-2 focus-visible:ring-primary",
                      fieldInvalidClass(Boolean(formErrors.manualNumDoc)),
                    )}
                  />
                  <FormFieldError message={formErrors.manualNumDoc?.message} />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-semibold text-foreground/90">
                    NRC del contribuyente
                    {tipoDte === "03" || tipoDte === "05" ? " *" : ""}
                  </Label>
                  <Input
                    id={formFieldDomId(["manualNrc"])}
                    placeholder="123456"
                    value={manualNrc}
                    onChange={(e) => {
                      clearErrors("manualNrc");
                      setValue("manualNrc", e.target.value);
                    }}
                    aria-invalid={Boolean(formErrors.manualNrc)}
                    className={cn(
                      "text-xs h-10 rounded-lg font-mono bg-zinc-50 dark:bg-input border-border text-zinc-950 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus-visible:ring-2 focus-visible:ring-primary",
                      fieldInvalidClass(Boolean(formErrors.manualNrc)),
                    )}
                  />
                  <FormFieldError message={formErrors.manualNrc?.message} />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-semibold text-foreground/90">Correo Electrónico (para envío de DTE)</Label>
                  <Input
                    id={formFieldDomId(["manualCorreo"])}
                    type="email"
                    placeholder="cliente@ejemplo.com"
                    value={manualCorreo}
                    onChange={(e) => {
                      clearErrors("manualCorreo");
                      setValue("manualCorreo", e.target.value);
                    }}
                    aria-invalid={Boolean(formErrors.manualCorreo)}
                    className={cn(
                      "text-xs h-10 rounded-lg bg-zinc-50 dark:bg-input border-border text-zinc-950 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus-visible:ring-2 focus-visible:ring-primary",
                      fieldInvalidClass(Boolean(formErrors.manualCorreo)),
                    )}
                  />
                  <FormFieldError message={formErrors.manualCorreo?.message} />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-semibold text-foreground/90">Teléfono de Contacto</Label>
                  <Input
                    id={formFieldDomId(["manualTelefono"])}
                    placeholder="7000-0000"
                    value={manualTelefono}
                    onChange={(e) => {
                      clearErrors("manualTelefono");
                      setValue("manualTelefono", e.target.value);
                    }}
                    aria-invalid={Boolean(formErrors.manualTelefono)}
                    className={cn(
                      "text-xs h-10 rounded-lg bg-zinc-50 dark:bg-input border-border text-zinc-950 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus-visible:ring-2 focus-visible:ring-primary",
                      fieldInvalidClass(Boolean(formErrors.manualTelefono)),
                    )}
                  />
                  <FormFieldError message={formErrors.manualTelefono?.message} />
                </div>
              </div>
            )}
          </div>

          {/* 2. SECCIÓN LÍNEAS DE DETALLE (PRODUCTOS Y SERVICIOS) */}
          <div className="dte-surface space-y-4 p-5 sm:p-6">
            <div className="flex flex-col gap-3 border-b border-border pb-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2.5">
                <Package className="size-4 text-primary shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-foreground">Detalle de operación</p>
                  <p className="text-xs text-muted-foreground">{items.length} {items.length === 1 ? "ítem" : "ítems"} en esta factura</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setSelectorOpen(true)}
                  className="rounded-lg bg-primary hover:bg-primary/90 h-8.5 gap-1.5 px-3 text-xs font-semibold text-primary-foreground transition-colors cursor-pointer"
                >
                  <Plus className="size-3.5 stroke-[2.4]" />
                  Catálogo
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAgregarLineaManual}
                  className="h-8.5 gap-1 rounded-lg border-border text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
                >
                  <Plus className="size-3.5" />
                  Manual
                </Button>
              </div>
            </div>

            {/* Quick-Add Chips */}
            {productos.length > 0 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1.5 pt-0.5 scrollbar-none">
                <span className="text-[11px] font-semibold text-muted-foreground shrink-0 flex items-center gap-1">
                  <Zap className="size-3 text-primary" />
                  Rápido:
                </span>
                {productos.slice(0, 6).map((prod) => (
                  <button
                    key={prod.id}
                    type="button"
                    onClick={() => handleSelectProducto(prod)}
                    className="flex shrink-0 items-center gap-2 rounded-full border border-border bg-muted/50 px-3 py-1 text-xs text-foreground transition-colors hover:border-primary/30 hover:bg-primary/5 cursor-pointer"
                  >
                    <span className="max-w-[140px] truncate">+ {prod.descripcion}</span>
                    <span className="font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">{formatPrecio(prod.precioUni)}</span>
                  </button>
                ))}
              </div>
            )}

            {/* Lista de ítems interactiva */}
            <div className="space-y-3 pt-1">
              {fields.map((field, idx) => {
                const item = items[idx] ?? field;
                const lineaCalc = lineasCalculadas[idx];
                const errBag = formErrors as Record<string, unknown>;
                const descErr = getNestedErrorMessage(errBag, `items.${idx}.descripcion`);
                const cantErr = getNestedErrorMessage(errBag, `items.${idx}.cantidad`);
                const precioErr = getNestedErrorMessage(errBag, `items.${idx}.precioUni`);
                const descuErr = getNestedErrorMessage(errBag, `items.${idx}.montoDescu`);
                const lineHasError = Boolean(descErr || cantErr || precioErr || descuErr);
                return (
                  <div
                    key={field.id}
                    className={cn(
                      "p-3.5 sm:p-4 rounded-xl border bg-muted/30 space-y-3 transition-colors",
                      lineHasError
                        ? "border-destructive/40 ring-1 ring-destructive/15"
                        : "border-border",
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-mono font-bold bg-primary/10 text-primary px-2 py-0.5 rounded-md border border-primary/20">
                          #{idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateItem(idx, "tipoItem", item.tipoItem === "1" ? "2" : "1")
                          }
                          className="inline-flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-md border border-border bg-input hover:bg-zinc-100 dark:hover:bg-zinc-800 text-foreground font-medium transition-all shadow-xs"
                          title="Clic para alternar entre Bien Físico y Servicio Automotriz"
                        >
                          {item.tipoItem === "1" ? (
                            <>
                              <Package className="size-3 text-primary dark:text-primary" />
                              <span>Bien Físico</span>
                            </>
                          ) : (
                            <>
                              <Wrench className="size-3 text-amber-500 dark:text-amber-400" />
                              <span>Servicio Técnico</span>
                            </>
                          )}
                        </button>
                      </div>

                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => handleDuplicateItem(idx)}
                          className="size-7 text-muted-foreground hover:text-primary dark:hover:text-primary hover:bg-primary/10 rounded-md"
                          title="Duplicar esta línea"
                        >
                          <Copy className="size-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => handleRemoveItem(idx)}
                          className="size-7 text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 rounded-md"
                          title="Eliminar línea"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                      <div className="sm:col-span-1">
                        <Label className="text-[10.5px] font-bold uppercase tracking-wider text-muted-foreground">Código / SKU</Label>
                        <Input
                          value={item.codigo}
                          onChange={(e) =>
                            handleUpdateItem(idx, "codigo", e.target.value.toUpperCase())
                          }
                          className="text-xs h-9 font-mono rounded-lg bg-input border-border text-zinc-950 dark:text-white focus:border-primary focus-visible:ring-primary"
                        />
                      </div>

                      <div className="sm:col-span-3">
                        <Label className="text-[10.5px] font-bold uppercase tracking-wider text-muted-foreground">
                          Descripción del Ítem *
                        </Label>
                        <Input
                          id={formFieldDomId(["items", idx, "descripcion"])}
                          placeholder="Ej. Cambio de aceite sintético 5W-30 o Afinación mayor"
                          value={item.descripcion}
                          onChange={(e) => {
                            clearErrors(
                              `items.${idx}.descripcion` as FieldPath<NuevaFacturaFormValues>,
                            );
                            handleUpdateItem(idx, "descripcion", e.target.value);
                          }}
                          aria-invalid={Boolean(descErr)}
                          className={cn(
                            "text-xs h-9 rounded-lg bg-input border-border text-zinc-950 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:border-primary focus-visible:ring-primary",
                            fieldInvalidClass(Boolean(descErr)),
                          )}
                        />
                        <FormFieldError message={descErr} />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 items-end pt-0.5 min-[520px]:grid-cols-4">
                      <div className="col-span-2 min-[520px]:col-span-1">
                        <Label className="text-[10.5px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">Cantidad</Label>
                        <div className="flex items-center rounded-lg border border-border bg-input p-0.5">
                          <button
                            type="button"
                            onClick={() => {
                              const curr = typeof item.cantidad === "number" ? item.cantidad : parseFloat(item.cantidad) || 1;
                              if (curr > 1) handleUpdateItem(idx, "cantidad", curr - 1);
                            }}
                            className="size-7 flex items-center justify-center rounded text-muted-foreground hover:text-foreground hover:bg-zinc-100 dark:hover:bg-zinc-800 font-bold text-sm"
                          >
                            -
                          </button>
                          <input
                            id={formFieldDomId(["items", idx, "cantidad"])}
                            type="number"
                            min="1"
                            step="any"
                            value={item.cantidad || ""}
                            onChange={(e) => {
                              clearErrors(
                                `items.${idx}.cantidad` as FieldPath<NuevaFacturaFormValues>,
                              );
                              const val = parseFloat(e.target.value);
                              handleUpdateItem(idx, "cantidad", isNaN(val) ? 0 : val);
                            }}
                            aria-invalid={Boolean(cantErr)}
                            className={cn(
                              "w-12 text-center font-mono font-bold text-xs text-zinc-950 dark:text-white bg-transparent border-0 focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none",
                              cantErr && "text-destructive",
                            )}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const curr = typeof item.cantidad === "number" ? item.cantidad : parseFloat(item.cantidad) || 0;
                              handleUpdateItem(idx, "cantidad", curr + 1);
                            }}
                            className="size-7 flex items-center justify-center rounded text-muted-foreground hover:text-foreground hover:bg-zinc-100 dark:hover:bg-zinc-800 font-bold text-sm"
                          >
                            +
                          </button>
                        </div>
                        <FormFieldError message={cantErr} />
                      </div>

                      <div>
                        <Label className="text-[10.5px] font-bold uppercase tracking-wider text-muted-foreground">Precio Unit. ($)</Label>
                        <Input
                          id={formFieldDomId(["items", idx, "precioUni"])}
                          type="number"
                          step="0.01"
                          min="0"
                          value={item.precioUni === 0 ? "" : item.precioUni}
                          placeholder="0.00"
                          onChange={(e) => {
                            clearErrors(
                              `items.${idx}.precioUni` as FieldPath<NuevaFacturaFormValues>,
                            );
                            handleUpdateItem(
                              idx,
                              "precioUni",
                              e.target.value === "" ? 0 : parseFloat(e.target.value) || 0,
                            );
                          }}
                          aria-invalid={Boolean(precioErr)}
                          className={cn(
                            "text-xs h-8.5 font-mono font-bold text-right rounded-lg bg-input border-border text-zinc-950 dark:text-white focus:border-primary focus-visible:ring-primary",
                            fieldInvalidClass(Boolean(precioErr)),
                          )}
                        />
                        <FormFieldError message={precioErr} />
                      </div>

                      <div>
                        <div className="flex items-center justify-between">
                          <Label className="text-[10.5px] font-bold uppercase tracking-wider text-muted-foreground">Descuento ($)</Label>
                          <span className="text-[9.5px] text-zinc-500 font-mono">Presets:</span>
                        </div>
                        <Input
                          id={formFieldDomId(["items", idx, "montoDescu"])}
                          type="number"
                          step="0.01"
                          min="0"
                          value={item.montoDescu === 0 ? "" : item.montoDescu}
                          placeholder="0.00"
                          onChange={(e) => {
                            clearErrors(
                              `items.${idx}.montoDescu` as FieldPath<NuevaFacturaFormValues>,
                            );
                            handleUpdateItem(
                              idx,
                              "montoDescu",
                              e.target.value === "" ? 0 : parseFloat(e.target.value) || 0,
                            );
                          }}
                          aria-invalid={Boolean(descuErr)}
                          className={cn(
                            "text-xs h-8.5 font-mono text-right rounded-lg bg-input border-border text-zinc-950 dark:text-white focus:border-primary focus-visible:ring-primary",
                            fieldInvalidClass(Boolean(descuErr)),
                          )}
                        />
                        <FormFieldError message={descuErr} />
                        {/* Micro-pills de descuento rápido */}
                        <div className="flex items-center gap-1 mt-1 justify-end">
                          {[0, 5, 10, 15].map((pct) => (
                            <button
                              key={pct}
                              type="button"
                              onClick={() => handleApplyPercentDiscount(idx, pct)}
                              className="text-[9px] px-1.5 py-0.5 rounded bg-zinc-200/80 dark:bg-card/80 hover:bg-primary/15 hover:text-primary dark:hover:text-primary text-zinc-700 dark:text-zinc-400 border border-zinc-300/80 dark:border-zinc-700/60 font-mono transition-colors"
                              title={`Aplicar ${pct}% de descuento`}
                            >
                              {pct}%
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="col-span-2 min-[520px]:col-span-1 flex flex-col justify-end text-left min-[520px]:text-right">
                        <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider">
                          Subtotal
                        </span>
                        <span className="text-base font-black font-mono text-emerald-600 dark:text-emerald-400 tabular-nums">
                          {formatPrecio(lineaCalc?.subtotal ?? 0)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Botón rápido para agregar línea adicional */}
              <button
                type="button"
                onClick={handleAgregarLineaManual}
                className="w-full py-2.5 rounded-lg border border-dashed border-zinc-300 dark:border-zinc-800 hover:border-primary/50 hover:bg-primary/5/50 dark:hover:bg-red-950/10 text-xs font-semibold text-muted-foreground hover:text-foreground flex items-center justify-center gap-2 transition-all shadow-xs"
              >
                <Plus className="size-4 text-primary" />
                <span>Agregar otra línea de venta</span>
              </button>
            </div>
          </div>

          {/* 3. SECCIÓN CONDICIONES DE PAGO & OBSERVACIONES */}
          <div className="dte-surface space-y-4 p-5 sm:p-6">
            <div className="flex items-center gap-2.5 border-b border-border pb-3.5">
              <DollarSign className="size-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-foreground">Condición de pago y notas</p>
                <p className="text-xs text-muted-foreground">Términos comerciales y observaciones de taller</p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-semibold text-foreground/90">Condición de la Operación</Label>
                <select
                  value={condicionOperacion}
                  onChange={(e) => setValue("condicionOperacion", e.target.value)}
                  className="w-full rounded-lg border border-border bg-zinc-50 dark:bg-input text-zinc-950 dark:text-white px-3 py-2 text-xs shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary h-10"
                >
                  {CAT_016_CONDICIONES_OPERACION.map((c) => (
                    <option key={c.codigo} value={c.codigo}>
                      {c.valores}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-semibold text-foreground/90">Forma de Pago</Label>
                <select
                  value={formaPago}
                  onChange={(e) => setValue("formaPago", e.target.value)}
                  className="w-full rounded-lg border border-border bg-zinc-50 dark:bg-input text-zinc-950 dark:text-white px-3 py-2 text-xs shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary h-10"
                >
                  {CAT_017_FORMAS_PAGO.map((f) => (
                    <option key={f.codigo} value={f.codigo}>
                      {f.valores}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-medium text-muted-foreground">
                Observaciones adicionales (Ej. Placa P-123456, Kilometraje 85,000 km)
              </Label>
              <Textarea
                rows={2}
                placeholder="Notas o datos del vehículo para el cliente…"
                value={observaciones}
                onChange={(e) => setValue("observaciones", e.target.value)}
                className="text-xs rounded-lg bg-zinc-50 dark:bg-input border-border text-zinc-950 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus-visible:ring-2 focus-visible:ring-primary"
              />
            </div>
          </div>
        </div>

        {/* Columna Derecha (1/3): Tarjeta Resumen Sticky */}
        <div className="space-y-4">
          <div className="lg:sticky lg:top-20 space-y-4">
            <div className="dte-surface overflow-hidden">
              <div className="border-b border-border bg-muted/40 p-5 sm:p-6">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-primary">
                    <ShieldCheck className="size-3.5" />
                    Resumen DTE-01
                  </div>
                  <StatusChip label="IVA 13% incluido" tone="success" />
                </div>
                <p className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground tabular-nums">
                  {formatPrecio(resumen.totalPagar)}
                </p>
                <p className="mt-1.5 text-xs text-muted-foreground">{resumen.totalLetras}</p>
              </div>

              {/* Alerta interactiva si el total >= $200 y está en Consumidor Final */}
              {resumen.totalPagar >= 200 && modoReceptor === "CONSUMIDOR_FINAL" && (
                <div className="bg-amber-500/10 border-b border-amber-500/30 p-3.5 text-xs text-amber-800 dark:text-amber-300 space-y-2">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="size-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                    <p className="text-[11px] leading-relaxed">
                      <strong>Requisito Normativa MH:</strong> Operaciones ≥ $200.00 requieren identificar al cliente (DUI/NIT).
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        clearErrors("modoReceptor");
                        setValue("modoReceptor", "CLIENTE_REGISTRADO");
                      }}
                      className="text-[10.5px] px-2.5 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 font-bold text-amber-900 dark:text-amber-200 border border-amber-500/40 transition-colors"
                    >
                      Elegir Cliente
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        clearErrors("modoReceptor");
                        setValue("modoReceptor", "MANUAL");
                      }}
                      className="text-[10.5px] px-2.5 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 font-bold text-amber-900 dark:text-amber-200 border border-amber-500/40 transition-colors"
                    >
                      Ingreso Manual
                    </button>
                  </div>
                </div>
              )}

              <div className="p-5 space-y-4 text-xs">
                <div className="space-y-2 text-muted-foreground">
                  {resumen.totalNoSuj > 0 && (
                    <div className="flex justify-between">
                      <span>Ventas No Sujetas:</span>
                      <span className="font-mono text-zinc-950 dark:text-white font-bold">{formatPrecio(resumen.totalNoSuj)}</span>
                    </div>
                  )}

                  {resumen.totalExenta > 0 && (
                    <div className="flex justify-between">
                      <span>Ventas Exentas:</span>
                      <span className="font-mono text-zinc-950 dark:text-white font-bold">{formatPrecio(resumen.totalExenta)}</span>
                    </div>
                  )}

                  <div className="flex justify-between">
                    <span>Ventas Gravadas (Bruto):</span>
                    <span className="font-mono text-zinc-950 dark:text-white font-bold">
                      {formatPrecio(resumen.totalGravada + resumen.descuGravada)}
                    </span>
                  </div>

                  {resumen.totalDescu > 0 && (
                    <div className="flex justify-between text-amber-600 dark:text-amber-400 font-semibold">
                      <span>Descuentos aplicados:</span>
                      <span className="font-mono font-bold">- {formatPrecio(resumen.totalDescu)}</span>
                    </div>
                  )}

                  <div className="flex justify-between text-zinc-950 dark:text-white border-t border-border pt-2.5 font-medium">
                    <span className="text-muted-foreground">IVA Contenido (13%):</span>
                    <span className="font-mono font-bold text-primary">{formatPrecio(resumen.iva13)}</span>
                  </div>
                </div>

                {/* Acciones principales */}
                <div className="space-y-2.5 pt-3 border-t border-border">
                  <Button
                    type="button"
                    onClick={handleGuardarYFirmar}
                    disabled={draftMutation.isPending || firmando}
                    className="h-11 w-full justify-between rounded-xl bg-primary hover:bg-primary/90 px-3.5 text-sm font-semibold text-white shadow-xs transition-colors"
                  >
                    {firmando ? (
                      <div className="flex items-center gap-2">
                        <LoginBrandSpinner variant="compact" />
                        <span>Firmando con .p12…</span>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center gap-2">
                          <KeyRound className="size-4 stroke-[2.2]" />
                          <span>Firmar y Emitir</span>
                        </div>
                        <kbd className="inline-flex items-center rounded border border-white/20 bg-black/30 px-1.5 py-0.5 text-[9.5px] font-mono text-red-100">
                          ⌘↵
                        </kbd>
                      </>
                    )}
                  </Button>

                  <Button
                    type="button"
                    variant="ghost"
                    onClick={handleGuardarBorrador}
                    disabled={draftMutation.isPending || firmando}
                    className="w-full justify-between h-9 text-foreground hover:text-foreground hover:bg-zinc-100 dark:hover:bg-zinc-800 font-semibold rounded-lg border border-border/80 text-xs px-3.5"
                  >
                    {draftMutation.isPending ? (
                      <div className="flex items-center gap-2">
                        <LoginBrandSpinner variant="compact" />
                        <span>Guardando…</span>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center gap-2">
                          <Save className="size-3.5" />
                          <span>Guardar Borrador</span>
                        </div>
                        <kbd className="inline-flex items-center rounded border border-border bg-muted px-1.5 py-0.5 text-[9.5px] font-mono text-muted-foreground">
                          ⌘S
                        </kbd>
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>

            {/* Hint de normativa MH */}
            <div className="rounded-lg border border-border bg-zinc-50 dark:bg-input p-3.5 text-[11px] text-muted-foreground space-y-1">
              <p className="font-bold text-zinc-950 dark:text-white flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
                Hacienda El Salvador (JWS)
              </p>
              <p className="leading-relaxed">
                Cada comprobante se sella con UUID v4 único e irrepetible conforme al esquema oficial DTE-01.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Barra de acción rápida sticky en Mobile y Tablet (< lg) */}
      <div className="lg:hidden sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] md:bottom-4 z-30 p-3.5 rounded-2xl bg-card/95 backdrop-blur-2xl border border-zinc-200 dark:border-primary/30 shadow-[0_12px_40px_rgba(0,0,0,0.25)] dark:shadow-[0_12px_40px_rgba(0,0,0,0.85)] flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
            <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider block">
              Total ({items.length} {items.length === 1 ? "ítem" : "ítems"})
            </span>
          </div>
          <span className="text-xl font-black font-mono text-zinc-950 dark:text-white tabular-nums tracking-tight">
            {formatPrecio(resumen.totalPagar)}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleGuardarBorrador}
            disabled={draftMutation.isPending || firmando}
            className="h-10 rounded-xl border-border bg-muted/80 text-xs font-semibold text-zinc-800 dark:text-zinc-300"
          >
            Borrador
          </Button>
          <Button
            type="button"
            onClick={handleGuardarYFirmar}
            disabled={draftMutation.isPending || firmando}
            className="h-10 gap-1.5 rounded-xl bg-primary hover:bg-primary/90 px-4 text-xs font-semibold text-white shadow-xs transition-colors"
          >
            {firmando ? (
              <div className="flex items-center gap-2">
                <LoginBrandSpinner variant="compact" />
                <span>Firmando…</span>
              </div>
            ) : (
              <>
                <KeyRound className="size-3.5 stroke-[2.5]" />
                <span>Emitir</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Modal Dialog para seleccionar productos del catálogo */}
      <SelectorProductoDialog
        open={selectorOpen}
        onOpenChange={setSelectorOpen}
        onSelectProducto={handleSelectProducto}
      />
    </div>
  );
}
