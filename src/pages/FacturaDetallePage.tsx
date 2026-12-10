import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  fetchDteById,
  firmarDte,
  deleteDte,
  transmitirDte,
  sincronizarDteMh,
  invalidarDte,
  downloadDtePdf,
  enviarDteCorreo,
  formatDteApiError,
} from "@/lib/api/dte";
import { DteIntegracionAlerts } from "@/components/facturas/dte-integracion-alerts";
import { isFirmaSimulada, isTransmisionSimulada } from "@/lib/dte/integracion-mh";
import { fetchEmisor } from "@/lib/api/emisor";
import { armarDte01Json } from "@/lib/dte/json-mh";
import { AppPageHeader } from "@/components/layout/app-page-header";
import { StatusChip } from "@/components/ui/status-chip";
import { LoginBrandSpinner } from "@/components/login/login-brand-spinner";
import { useActionLoader } from "@/components/layout/navigation-progress";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { ProExpressWordmark } from "@/components/ui/pro-express-wordmark";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  ArrowLeft,
  KeyRound,
  Trash2,
  Printer,
  Copy,
  Check,
  Building2,
  User,
  Clock,
  Calendar,
  AlertCircle,
  ShieldCheck,
  Code,
  Receipt,
  FileCheck2,
  Send,
  Ban,
  Download,
  RefreshCw,
  Mail,
} from "lucide-react";
import { formatMhError } from "@/lib/dte/mh-errors";
import { fetchOrdenesTaller } from "@/lib/api/taller";
import { AsociarFichaTallerDialog } from "@/components/taller/asociar-ficha-taller-dialog";
import { Wrench } from "lucide-react";

export default function FacturaDetailPage() {
  const { id = "" } = useParams<{ id: string }>();
  const resolvedParams = { id };
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { startActionLoader } = useActionLoader();
  const [copiado, setCopiado] = useState(false);
  const [copiadoSello, setCopiadoSello] = useState(false);
  const [copiadoJws, setCopiadoJws] = useState(false);
  const [jsonModalOpen, setJsonModalOpen] = useState(false);
  const [copiadoJson, setCopiadoJson] = useState(false);
  const [descargandoPdf, setDescargandoPdf] = useState(false);
  const [fichaTallerOpen, setFichaTallerOpen] = useState(false);
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [emailDestino, setEmailDestino] = useState("");

  const {
    data: factura,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["factura", resolvedParams.id],
    queryFn: () => fetchDteById(resolvedParams.id),
  });

  const { data: emisor } = useQuery({
    queryKey: ["emisor"],
    queryFn: fetchEmisor,
  });

  const { data: ordenesTaller = [] } = useQuery({
    queryKey: ["taller-ordenes", "factura-link", resolvedParams.id],
    queryFn: () => fetchOrdenesTaller({}),
    enabled: Boolean(resolvedParams.id),
  });

  const fichaVinculada = useMemo(
    () => ordenesTaller.find((o) => o.facturaDteId === resolvedParams.id) ?? null,
    [ordenesTaller, resolvedParams.id],
  );

  const emailMutation = useMutation({
    mutationFn: ({ id, email }: { id: string; email?: string }) =>
      enviarDteCorreo(id, email),
    onSuccess: (res) => {
      toast.success(`Comprobante (PDF + JSON) enviado a ${res.to}`);
      setEmailModalOpen(false);
    },
    onError: (err: unknown) => {
      toast.error(formatDteApiError(err));
    },
  });

  const firmarMutation = useMutation({
    mutationFn: firmarDte,
    onSuccess: (data) => {
      if (data.isMockKey || isFirmaSimulada(data)) {
        toast.warning(
          `Factura ${data.numeroControl} firmada con certificado de desarrollo (no válido ante MH).`,
        );
      } else {
        toast.success(`Factura ${data.numeroControl} firmada correctamente`);
      }
      queryClient.invalidateQueries({ queryKey: ["factura", resolvedParams.id] });
      queryClient.invalidateQueries({ queryKey: ["facturas"] });
    },
    onError: (err: unknown) => {
      toast.error(formatDteApiError(err));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteDte,
    onSuccess: () => {
      toast.success("Borrador eliminado");
      queryClient.invalidateQueries({ queryKey: ["facturas"] });
      navigate("/facturas");
    },
    onError: (err: unknown) => {
      toast.error(formatDteApiError(err));
    },
  });

  const transmitirMutation = useMutation({
    mutationFn: transmitirDte,
    onSuccess: (actualizado) => {
      if (isTransmisionSimulada(actualizado)) {
        toast.warning(
          `Transmisión simulada (sello local: ${actualizado.selloRecibido?.slice(0, 12) ?? "—"}…). Configura MH_TRANSMISSION_ENABLED=true en el API para envío real.`,
        );
      } else if (actualizado.estado === "RECHAZADO") {
        const obs = actualizado.respuestaMh?.observaciones?.[0];
        const msg = actualizado.respuestaMh?.descripcionMsg || "Documento rechazado por el Ministerio de Hacienda";
        toast.error(obs ? `Rechazado por MH: ${msg} — ${obs}` : `Rechazado por MH: ${msg}`);
      } else if (actualizado.estado === "OBSERVADO") {
        const obs = actualizado.respuestaMh?.observaciones?.[0];
        toast.warning(
          obs
            ? `Procesado con observaciones por MH (sello: ${actualizado.selloRecibido || "OK"}): ${obs}`
            : `Procesado con observaciones por MH (sello: ${actualizado.selloRecibido || "OK"}).`,
        );
      } else {
        toast.success(
          `Comprobante procesado con sello de recepción: ${actualizado.selloRecibido || "OK"}`,
        );
      }
      queryClient.invalidateQueries({ queryKey: ["facturas"] });
      queryClient.invalidateQueries({ queryKey: ["factura", resolvedParams.id] });
    },
    onError: (err: unknown) => {
      toast.error(formatDteApiError(err));
    },
  });

  const sincronizarMhMutation = useMutation({
    mutationFn: sincronizarDteMh,
    onSuccess: (actualizado) => {
      const msg =
        actualizado.respuestaMh?.descripcionMsg ||
        `Estado actualizado: ${actualizado.estado}`;
      if (actualizado.estado === "RECHAZADO") {
        toast.error(`MH: ${msg}`);
      } else if (actualizado.estado === "OBSERVADO") {
        toast.warning(`MH: ${msg}`);
      } else {
        toast.success(
          `Sincronizado con MH — ${msg}${actualizado.selloRecibido ? ` · Sello: ${actualizado.selloRecibido.slice(0, 12)}…` : ""}`,
        );
      }
      queryClient.invalidateQueries({ queryKey: ["facturas"] });
      queryClient.invalidateQueries({ queryKey: ["factura", resolvedParams.id] });
    },
    onError: (err: unknown) => {
      toast.error(formatMhError(err, "No se pudo consultar el estado en el MH."));
    },
  });

  const invalidarMutation = useMutation({
    mutationFn: (motivo: string) => invalidarDte(resolvedParams.id, motivo),
    onSuccess: (actualizado) => {
      if (actualizado.respuestaMh?._integracion?.invalidacionSimulada) {
        toast.warning(
          "Invalidación registrada solo en este sistema (evento MH EVT pendiente).",
        );
      } else {
        toast.success("Comprobante invalidado exitosamente ante el MH");
      }
      queryClient.invalidateQueries({ queryKey: ["facturas"] });
      queryClient.invalidateQueries({ queryKey: ["factura", resolvedParams.id] });
    },
    onError: (err: unknown) => {
      toast.error(formatDteApiError(err));
    },
  });

  const handleCopiarCodigo = (codigo: string) => {
    navigator.clipboard.writeText(codigo);
    setCopiado(true);
    toast.success("Código de generación copiado");
    setTimeout(() => setCopiado(false), 2000);
  };

  const handleCopiarSello = (sello: string) => {
    navigator.clipboard.writeText(sello);
    setCopiadoSello(true);
    toast.success("Sello Oficial MH copiado");
    setTimeout(() => setCopiadoSello(false), 2000);
  };

  const handleCopiarJws = (jws: string) => {
    navigator.clipboard.writeText(jws);
    setCopiadoJws(true);
    toast.success("Firma Criptográfica JWS copiada");
    setTimeout(() => setCopiadoJws(false), 2000);
  };

  const handleCopiarJson = (jsonStr: string) => {
    navigator.clipboard.writeText(jsonStr);
    setCopiadoJson(true);
    toast.success("JSON DTE copiado al portapapeles");
    setTimeout(() => setCopiadoJson(false), 2000);
  };

  const handleDescargarJson = (jsonStr: string) => {
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${factura?.numeroControl || "DTE-01"}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("Archivo JSON descargado");
  };

  const handleFirmar = () => {
    const mensaje = !emisor?.certificateUploaded
      ? `Aviso: No has subido tu certificado .p12 en Configuración.\n\n¿Deseas firmar la factura ${factura?.numeroControl} en modo simulación de pruebas?`
      : `¿Deseas firmar electrónicamente la factura ${factura?.numeroControl} con tu certificado .p12?`;

    if (confirm(mensaje)) {
      firmarMutation.mutate(resolvedParams.id);
    }
  };

  const handleTransmitir = () => {
    const isProd = (factura?.ambiente || emisor?.ambiente) === "01";
    const credWarning =
      emisor && !emisor.mhCredentialsSet
        ? "\n\nAviso: Las credenciales API del MH aún no están configuradas en Ajustes."
        : "";
    const mensaje = isProd
      ? `ATENCIÓN — AMBIENTE DE PRODUCCIÓN (01):\n\n¿Confirmas transmitir la factura "${factura?.numeroControl}" al Ministerio de Hacienda (Producción Real)? Este comprobante tendrá validez fiscal oficial.${credWarning}`
      : `¿Deseas transmitir la factura ${factura?.numeroControl} al Ministerio de Hacienda (Pruebas 00) para validación?${credWarning}`;
    if (confirm(mensaje)) {
      transmitirMutation.mutate(resolvedParams.id);
    }
  };

  const handleSincronizarMh = () => {
    if (
      confirm(
        `¿Consultar en el Ministerio de Hacienda el estado del DTE ${factura?.codigoGeneracion ?? factura?.numeroControl}?`,
      )
    ) {
      sincronizarMhMutation.mutate(resolvedParams.id);
    }
  };

  const handleEliminar = () => {
    if (confirm("¿Estás seguro de eliminar este borrador de factura?")) {
      deleteMutation.mutate(resolvedParams.id);
    }
  };

  const handleInvalidar = () => {
    const motivo = prompt(
      `¿Deseas invalidar la factura ${factura?.numeroControl}?\nIngresa el motivo de anulación oficial ante el Ministerio de Hacienda:`,
      "Anulación por error en emisión o solicitud del cliente",
    );
    if (motivo && motivo.trim()) {
      invalidarMutation.mutate(motivo.trim());
    }
  };

  const handleDescargarPdf = async () => {
    const stopLoader = startActionLoader("Generando PDF oficial DTE…");
    try {
      setDescargandoPdf(true);
      await downloadDtePdf(resolvedParams.id, factura?.numeroControl);
      toast.success("PDF oficial descargado con éxito");
    } catch (err: unknown) {
      toast.error(formatDteApiError(err));
    } finally {
      setDescargandoPdf(false);
      stopLoader();
    }
  };

  const formatPrecio = (precio: number | string) => {
    const num = typeof precio === "number" ? precio : parseFloat(String(precio)) || 0;
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
    }).format(!isNaN(num) ? num : 0);
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[55dvh] flex-col items-center justify-center py-16">
        <LoginBrandSpinner />
      </div>
    );
  }

  if (isError || !factura) {
    return (
      <div className="space-y-4 max-w-xl mx-auto py-10">
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-xs text-destructive flex items-start gap-2.5">
          <AlertCircle className="size-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Factura no encontrada</p>
            <p>
              {error instanceof Error
                ? error.message
                : "No se pudo cargar la información del documento solicitado."}
            </p>
          </div>
        </div>
        <Link to="/facturas">
          <Button variant="outline" size="sm" className="gap-1.5 text-xs">
            <ArrowLeft className="size-3.5" />
            <span>Volver al listado de Facturas</span>
          </Button>
        </Link>
      </div>
    );
  }

  const soloLecturaLocal = Boolean(factura._soloLecturaLocal);

  const statusTone =
    factura.estado === "PROCESADO" || factura.estado === "TRANSMITIDO"
      ? "success"
      : factura.estado === "OBSERVADO"
        ? "warning"
        : factura.estado === "FIRMADO"
          ? "info"
          : factura.estado === "INVALIDADO" || factura.estado === "ANULADO" || factura.estado === "RECHAZADO"
            ? "error"
            : "warning";

  const statusLabel =
    factura.estado === "PROCESADO"
      ? "Procesado MH"
      : factura.estado === "OBSERVADO"
        ? "Observado MH"
        : factura.estado === "TRANSMITIDO"
          ? "Transmitido MH"
          : factura.estado === "FIRMADO"
            ? "Firmado Digitalmente"
            : factura.estado === "INVALIDADO" || factura.estado === "ANULADO"
              ? "Invalidado / Anulado"
              : factura.estado === "RECHAZADO"
                ? "Rechazado"
                : "Borrador";

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-14 print:p-0">
      {/* Cabecera Pro estilo AppPageHeader (oculta al imprimir) */}
      <div className="print:hidden space-y-4">
        <AppPageHeader
          section="Facturas / Detalle"
          title={factura.receptor?.nombre || "Consumidor final"}
          subtitle={`${factura.numeroControl} · Emitida el ${factura.fecEmi} a las ${factura.horEmi}`}
          icon={Receipt}
          extraChip={
            <StatusChip
              label={statusLabel}
              tone={statusTone}
              pulse={factura.estado === "PROCESADO" || factura.estado === "TRANSMITIDO"}
            />
          }
          action={
            <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
              <Link to="/facturas">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8.5 text-xs gap-1.5 rounded-lg border-border bg-white dark:bg-input hover:bg-zinc-100 dark:hover:bg-zinc-800 text-foreground/90 shadow-xs"
                >
                  <ArrowLeft className="size-3.5" />
                  <span>Volver</span>
                </Button>
              </Link>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setJsonModalOpen(true)}
                className="h-8.5 text-xs gap-1.5 rounded-lg border-border bg-white dark:bg-input hover:bg-zinc-100 dark:hover:bg-zinc-800 text-foreground/90 shadow-xs"
                title="Inspeccionar estructura JSON oficial según esquema del Ministerio de Hacienda"
              >
                <Code className="size-3.5 text-primary dark:text-primary" />
                <span>JSON DTE</span>
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => window.print()}
                className="h-8.5 text-xs gap-1.5 rounded-lg border-border bg-white dark:bg-input hover:bg-zinc-100 dark:hover:bg-zinc-800 text-foreground/90 shadow-xs"
                title="Imprimir formato de pantalla"
              >
                <Printer className="size-3.5" />
                <span>Imprimir</span>
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setFichaTallerOpen(true)}
                className="h-8.5 text-xs gap-1.5 rounded-lg border-border bg-white dark:bg-input hover:bg-zinc-100 dark:hover:bg-zinc-800 text-foreground/90 shadow-xs"
                title="Vincular esta factura con una ficha ING del taller"
              >
                <Wrench className="size-3.5 text-amber-600 dark:text-amber-400" />
                <span>
                  {fichaVinculada
                    ? `Ficha ${fichaVinculada.numeroOrden}`
                    : "Asociar ficha taller"}
                </span>
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={handleDescargarPdf}
                disabled={descargandoPdf}
                className="h-8.5 text-xs gap-1.5 rounded-lg border-border bg-white dark:bg-input hover:bg-zinc-100 dark:hover:bg-zinc-800 text-foreground/90 shadow-xs"
                title="Descargar representación gráfica oficial en formato PDF generado por el backend con QR oficial"
              >
                {descargandoPdf ? (
                  <LoginBrandSpinner variant="compact" />
                ) : (
                  <Download className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                )}
                <span>PDF Oficial</span>
              </Button>

              {factura.estado !== "BORRADOR" && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setEmailDestino(factura.receptor?.correo || "");
                    setEmailModalOpen(true);
                  }}
                  className="h-8.5 text-xs gap-1.5 rounded-lg border-border bg-white dark:bg-input hover:bg-zinc-100 dark:hover:bg-zinc-800 text-foreground/90 shadow-xs"
                  title="Enviar PDF y JSON oficial por correo electrónico"
                >
                  <Mail className="size-3.5 text-sky-600 dark:text-sky-400" />
                  <span>Enviar correo</span>
                </Button>
              )}

              {factura.estado === "BORRADOR" && (
                <>
                  <Button
                    size="sm"
                    onClick={handleFirmar}
                    disabled={soloLecturaLocal || firmarMutation.isPending}
                    className="h-8.5 text-xs gap-1.5 rounded-lg bg-primary hover:bg-primary/90 text-white font-semibold shadow-xs transition-colors"
                  >
                    <KeyRound className="size-3.5" />
                    <span>Firmar Factura</span>
                  </Button>

                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={handleEliminar}
                    disabled={soloLecturaLocal}
                    className="size-8.5 rounded-lg text-zinc-400 hover:text-primary hover:bg-primary/10"
                    title="Eliminar borrador"
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </>
              )}

              {(factura.estado === "FIRMADO" || factura.estado === "RECHAZADO") && (
                <Button
                  size="sm"
                  onClick={handleTransmitir}
                  disabled={soloLecturaLocal || transmitirMutation.isPending}
                  className="h-8.5 text-xs gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold shadow-sm shadow-emerald-500/25"
                  title="Transmitir comprobante firmado al Ministerio de Hacienda"
                >
                  {transmitirMutation.isPending ? (
                    <LoginBrandSpinner variant="compact" />
                  ) : (
                    <Send className="size-3.5" />
                  )}
                  <span>{factura.estado === "RECHAZADO" ? "Reintentar envío MH" : "Transmitir al MH"}</span>
                </Button>
              )}

              {factura.estado !== "BORRADOR" && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleSincronizarMh}
                  disabled={soloLecturaLocal || sincronizarMhMutation.isPending}
                  className="h-8.5 text-xs gap-1.5 rounded-lg"
                  title="Consultar estado en el MH (consultadte)"
                >
                  {sincronizarMhMutation.isPending ? (
                    <LoginBrandSpinner variant="compact" />
                  ) : (
                    <RefreshCw className="size-3.5" />
                  )}
                  <span>Actualizar desde MH</span>
                </Button>
              )}

              {(factura.estado === "TRANSMITIDO" || factura.estado === "PROCESADO" || factura.estado === "OBSERVADO") && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleInvalidar}
                  disabled={soloLecturaLocal || invalidarMutation.isPending}
                  className="h-8.5 text-xs gap-1.5 rounded-lg border-rose-500/40 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 hover:text-rose-700 dark:hover:text-rose-300"
                  title="Invalidar comprobante oficial ante el Ministerio de Hacienda"
                >
                  {invalidarMutation.isPending ? (
                    <LoginBrandSpinner variant="compact" />
                  ) : (
                    <Ban className="size-3.5" />
                  )}
                  <span>Invalidar DTE</span>
                </Button>
              )}
            </div>
          }
        />
        <DteIntegracionAlerts factura={factura} />
        {fichaVinculada && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2">
            <span>
              Vinculada a ficha{" "}
              <strong className="font-mono">{fichaVinculada.numeroOrden}</strong>{" "}
              ({fichaVinculada.placa})
            </span>
            <Link
              to={`/taller/${fichaVinculada.id}`}
              className="font-semibold text-primary hover:underline"
            >
              Abrir ficha de taller
            </Link>
          </div>
        )}
      </div>

      {/* Flujo de Estados Normativa 2.0 (Stepper) */}
      <div className="dte-surface p-4 sm:p-5 print:hidden">
        <div className="flex items-center justify-between gap-2 overflow-x-auto pb-1 text-xs scrollbar-none">
          {/* Paso 1: Borrador */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="size-7 rounded-full bg-primary/15 border border-primary/30 text-primary font-mono font-bold flex items-center justify-center text-xs">
              <Check className="size-3.5" />
            </div>
            <div>
              <span className="font-bold text-zinc-950 dark:text-white text-[11px] block">1. Borrador DTE</span>
              <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-mono">{factura.fecEmi}</span>
            </div>
          </div>

          <div className="h-px w-6 sm:w-12 bg-border shrink-0" />

          {/* Paso 2: Firma JWS */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className={`size-7 rounded-full font-mono font-bold flex items-center justify-center text-xs ${factura.firmaJws || factura.estado !== "BORRADOR"
              ? "bg-primary/15 border border-primary/30 text-primary"
              : "bg-muted border border-border text-muted-foreground"
              }`}>
              {factura.firmaJws || factura.estado !== "BORRADOR" ? <Check className="size-3.5" /> : "2"}
            </div>
            <div>
              <span className={`font-bold text-[11px] block ${factura.firmaJws || factura.estado !== "BORRADOR" ? "text-zinc-950 dark:text-white" : "text-muted-foreground"
                }`}>
                2. Firma JWS
              </span>
              <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-mono">
                {factura.firmaJws ? "RS512 OK" : "Pendiente"}
              </span>
            </div>
          </div>

          <div className="h-px w-6 sm:w-12 bg-border shrink-0" />

          {/* Paso 3: Transmisión MH */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className={`size-7 rounded-full font-mono font-bold flex items-center justify-center text-xs ${factura.estado === "PROCESADO" || factura.estado === "TRANSMITIDO"
              ? "bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400"
              : factura.estado === "OBSERVADO"
                ? "bg-amber-500/20 border border-amber-500/40 text-amber-600 dark:text-amber-400"
                : "bg-muted border border-border text-muted-foreground"
              }`}>
              {factura.estado === "PROCESADO" || factura.estado === "TRANSMITIDO" ? (
                <Check className="size-3.5" />
              ) : (
                "3"
              )}
            </div>
            <div>
              <span className={`font-bold text-[11px] block ${factura.estado === "PROCESADO" || factura.estado === "TRANSMITIDO" ? "text-zinc-950 dark:text-white" : "text-muted-foreground"
                }`}>
                3. Transmisión MH
              </span>
              <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-mono">
                {factura.selloRecibido ? "Sello Recibido" : "Sin Transmitir"}
              </span>
            </div>
          </div>

          {(factura.estado === "INVALIDADO" || factura.estado === "ANULADO") && (
            <>
              <div className="h-px w-6 sm:w-12 bg-rose-500/50 shrink-0" />
              <div className="flex items-center gap-2.5 shrink-0">
                <div className="size-7 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-600 dark:text-rose-400 font-mono font-bold flex items-center justify-center text-xs">
                  <Ban className="size-3.5" />
                </div>
                <div>
                  <span className="font-bold text-rose-600 dark:text-rose-300 text-[11px] block">4. Anulado</span>
                  <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-mono">Evento MH</span>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* DOCUMENTO DIGITAL CORPORATIVO */}
      <Card className="printable-voucher overflow-hidden rounded-2xl border border-border shadow-sm bg-card print:border-none print:shadow-none print:bg-white print:text-black">
        {/* Cabecera Oficial Gobierno de El Salvador */}
        <div className="print-header-banner p-4 sm:p-5 border-b border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-input/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <div className="size-9 rounded-lg bg-primary/10 border border-primary/25 flex items-center justify-center text-primary font-bold shrink-0">
              <ShieldCheck className="size-5" />
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] bg-muted text-primary px-2 py-0.5 rounded border border-border">
                ESQUEMA MH v2.0
              </span>
              <span className="font-mono text-[10px] bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded border border-emerald-500/30">
                CAT-002: TIPO {factura.tipoDte || "01"}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] bg-muted text-primary px-2 py-0.5 rounded border border-border">
              ESQUEMA MH v2.0
            </span>
            <span className="font-mono text-[10px] bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded border border-emerald-500/30">
              CAT-002: TIPO 01
            </span>
          </div>
        </div>

        {/* Banner superior de estado oficial */}
        <div
          className={`px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 border-b ${factura.estado === "PROCESADO" || factura.estado === "TRANSMITIDO"
            ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500/30 text-emerald-800 dark:text-emerald-300"
            : factura.estado === "FIRMADO"
              ? "bg-red-50 dark:bg-red-950/40 border-primary/30 text-red-800 dark:text-primary"
              : factura.estado === "OBSERVADO"
                ? "bg-amber-50 dark:bg-amber-950/40 border-amber-500/30 text-amber-800 dark:text-amber-300"
                : factura.estado === "INVALIDADO" || factura.estado === "ANULADO" || factura.estado === "RECHAZADO"
                  ? "bg-rose-50 dark:bg-rose-950/40 border-rose-500/30 text-rose-800 dark:text-rose-300"
                  : "bg-amber-50 dark:bg-amber-950/40 border-amber-500/30 text-amber-800 dark:text-amber-300"
            }`}
        >
          <div className="flex items-center gap-2.5">
            <FileCheck2 className="size-4 shrink-0" />
            <span className="font-bold text-xs uppercase tracking-wider">
              {factura.estado === "PROCESADO" || factura.estado === "TRANSMITIDO"
                ? "Documento Tributario Procesado con Éxito por MH (Normativa 2.0)"
                : factura.estado === "FIRMADO"
                  ? "Factura Electrónica Firmada Digitalmente (Normativa 2.0)"
                  : factura.estado === "OBSERVADO"
                    ? "Documento Tributario Observado por MH"
                    : factura.estado === "INVALIDADO" || factura.estado === "ANULADO"
                      ? "Documento Tributario Electrónico Invalidado / Anulado"
                      : factura.estado === "RECHAZADO"
                        ? "Documento Tributario Rechazado por MH"
                        : "Borrador de Factura Electrónica (Normativa 2.0)"}
            </span>
            <span className="text-[10px] bg-muted px-2 py-0.5 rounded font-mono font-medium">
              DTE-{factura.tipoDte || "01"} · V{factura.version || factura.schemaVersion || (factura.tipoDte === "03" || factura.tipoDte === "05" ? 4 : 2)}
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs font-medium">
            <span className="opacity-80">Ambiente:</span>
            <span className="bg-muted px-2 py-0.5 rounded text-[11px] font-mono font-semibold">
              {factura.ambiente === "00" ? "00 · Pruebas" : "01 · Producción"}
            </span>
          </div>
        </div>

        <CardContent className="p-3.5 sm:p-6 space-y-4 sm:space-y-6">
          {/* Identificación y Códigos de Control */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-border">
            <div className="space-y-1">
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 block">
                Número de Control Oficial
              </span>
              <p className="font-mono text-xl sm:text-2xl font-bold text-zinc-950 dark:text-white tracking-tight">
                {factura.numeroControl}
              </p>
              <div className="flex items-center gap-3 text-xs text-zinc-500 dark:text-zinc-400 pt-0.5">
                <span className="flex items-center gap-1.5 font-mono">
                  <Calendar className="size-3.5 text-muted-foreground" />
                  {factura.fecEmi}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1.5 font-mono">
                  <Clock className="size-3.5 text-muted-foreground" />
                  {factura.horEmi}
                </span>
              </div>
            </div>

            {/* Código de Generación con botón de copiado */}
            <div className="rounded-xl border border-border bg-slate-50 dark:bg-card p-3 sm:max-w-xs w-full flex items-center justify-between gap-2.5 shadow-xs">
              <div className="min-w-0">
                <span className="text-[10px] text-zinc-500 dark:text-zinc-400 uppercase tracking-wider font-semibold block">
                  Código de Generación (UUID v4)
                </span>
                <span className="font-mono text-xs font-bold text-zinc-900 dark:text-zinc-200 truncate block">
                  {factura.codigoGeneracion}
                </span>
              </div>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => handleCopiarCodigo(factura.codigoGeneracion)}
                className="size-7 rounded-md text-zinc-500 dark:text-zinc-400 hover:text-foreground hover:bg-zinc-200/80 dark:hover:bg-zinc-800 shrink-0 print:hidden"
                title="Copiar código de generación"
              >
                {copiado ? (
                  <Check className="size-3.5 text-emerald-500" />
                ) : (
                  <Copy className="size-3.5" />
                )}
              </Button>
            </div>
          </div>

          {/* EMISOR Y RECEPTOR (2 Columnas) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Emisor */}
            <div className="print-card-box rounded-xl border border-border p-4 bg-zinc-50/70 dark:bg-input space-y-2 shadow-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
                  <Building2 className="size-4" />
                  <span>Emisor Autorizado</span>
                </div>
                <ProExpressWordmark size="xs" align="right" />
              </div>
              <p className="font-bold text-sm text-zinc-950 dark:text-white">
                {emisor?.nombre || "TALLER AUTOMOTRIZ PRO EXPRESS S.A. DE C.V."}
              </p>
              <div className="text-xs text-muted-foreground space-y-1">
                <p>
                  <span className="font-semibold text-zinc-800 dark:text-zinc-300">NIT:</span>{" "}
                  <span className="font-mono text-zinc-950 dark:text-zinc-200">{emisor?.nit || "0614-010190-101-1"}</span>
                </p>
                <p>
                  <span className="font-semibold text-zinc-800 dark:text-zinc-300">NRC:</span>{" "}
                  <span className="font-mono text-zinc-950 dark:text-zinc-200">{emisor?.nrc || "123456-7"}</span>
                </p>
                <p className="text-[11px] pt-1 text-zinc-500 dark:text-zinc-400">
                  {emisor?.direccion
                    ? `${emisor.direccion.complemento}${emisor.direccion.distrito ? ` · Dist. ${emisor.direccion.distrito}` : ""}, Mun. ${emisor.direccion.municipio}, Depto. ${emisor.direccion.departamento}`
                    : "San Salvador, El Salvador"}
                </p>
              </div>
            </div>

            {/* Receptor */}
            <div className="print-card-box rounded-xl border border-border p-4 bg-zinc-50/70 dark:bg-input space-y-2 shadow-xs">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
                <User className="size-4" />
                <span>Receptor (Cliente)</span>
              </div>
              <p className="font-bold text-sm text-zinc-950 dark:text-white">
                {factura.receptor.nombre || "CONSUMIDOR FINAL"}
              </p>
              {factura.receptor.nombreComercial && (
                <p className="text-xs text-primary font-semibold italic">
                  {factura.receptor.nombreComercial}
                </p>
              )}
              <div className="text-xs text-muted-foreground space-y-1">
                {factura.receptor.numDocumento ? (
                  <p>
                    <span className="font-semibold text-zinc-800 dark:text-zinc-300">Doc:</span>{" "}
                    <span className="font-mono text-zinc-950 dark:text-zinc-200">{factura.receptor.numDocumento}</span>
                  </p>
                ) : (
                  <p className="italic text-[11px] text-zinc-500 dark:text-zinc-400">Venta al mostrador (Consumidor Final)</p>
                )}
                {factura.receptor.direccion?.complemento && (
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    <span className="font-semibold text-zinc-800 dark:text-zinc-300">Dir:</span>{" "}
                    {factura.receptor.direccion.complemento}
                    {factura.receptor.direccion.distrito ? ` · Dist. ${factura.receptor.direccion.distrito}` : ""}
                  </p>
                )}
                {factura.receptor.correo && (
                  <p className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">{factura.receptor.correo}</p>
                )}
                {factura.receptor.telefono && (
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Tel: {factura.receptor.telefono}</p>
                )}
              </div>
            </div>
          </div>

          {/* Tabla de ítems — desktop y móvil */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Detalle de Productos & Servicios ({factura.items.length})
              </span>
            </div>

            {/* Vista Móvil (Tarjetas Card-Based) */}
            <div className="block sm:hidden space-y-2.5 print:hidden">
              {factura.items.map((it) => (
                <div
                  key={it.numItem}
                  className="rounded-xl border border-border bg-zinc-50/70 dark:bg-input p-3.5 space-y-2 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono text-[10px] font-bold text-muted-foreground bg-zinc-200/80 dark:bg-muted px-1.5 py-0.5 rounded">
                          #{it.numItem}
                        </span>
                        <span className="font-semibold text-sm text-zinc-950 dark:text-white truncate">
                          {it.descripcion}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-2 flex-wrap text-[11px]">
                        <span className="font-mono text-zinc-500 dark:text-zinc-400">SKU: {it.codigo}</span>
                        {it.tributos?.includes("20") && (
                          <span className="font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-1.5 py-0.2 rounded border border-emerald-500/20 text-[10px]">
                            IVA 13%
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-xs uppercase text-zinc-400 block text-[10px]">Subtotal</span>
                      <span className="font-mono text-sm font-bold text-primary tabular-nums">
                        {formatPrecio(
                          it.subtotal ??
                          (it.ventaGravada || 0) +
                          (it.ventaExenta || 0) +
                          (it.ventaNoSuj || 0),
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-border pt-2 text-xs text-muted-foreground font-mono">
                    <span>
                      {it.cantidad} {it.cantidad === 1 ? "ud" : "uds"} × {formatPrecio(it.precioUni)}
                    </span>
                    {it.montoDescu > 0 && (
                      <span className="text-amber-600 dark:text-amber-400 text-[11px]">
                        Desc: -{formatPrecio(it.montoDescu)}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Vista Tablet / Escritorio & Impresión (Tabla Oficial) */}
            <div className="hidden sm:block rounded-xl border border-border overflow-hidden bg-white dark:bg-input shadow-xs print:block">
              <div className="overflow-x-auto scrollbar-thin">
                <table className="w-full text-left text-xs border-collapse min-w-[500px]">
                  <thead>
                    <tr className="dte-table-header border-b border-border text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      <th className="py-2.5 px-3 w-10 text-center">#</th>
                      <th className="py-2.5 px-3">Descripción</th>
                      <th className="py-2.5 px-3 text-right">Cant.</th>
                      <th className="py-2.5 px-3 text-right">Precio Unit.</th>
                      <th className="py-2.5 px-3 text-right">Desc.</th>
                      <th className="py-2.5 px-3 text-right">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/70">
                    {factura.items.map((it) => (
                      <tr
                        key={it.numItem}
                        className="dte-hover-row"
                      >
                        <td className="py-2.5 px-3 text-center font-mono text-zinc-500 dark:text-zinc-400">
                          {it.numItem}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                              {it.descripcion}
                            </span>
                            <span className="font-mono text-[10px] bg-zinc-100 dark:bg-input text-muted-foreground px-1.5 py-0.5 rounded border border-border">
                              SKU: {it.codigo}
                            </span>
                            {it.tributos?.includes("20") && (
                              <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
                                IVA 13%
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-zinc-900 dark:text-zinc-200">
                          {it.cantidad}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-foreground/90">
                          {formatPrecio(it.precioUni)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-amber-600 dark:text-amber-400">
                          {it.montoDescu > 0 ? `-${formatPrecio(it.montoDescu)}` : "-"}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-zinc-950 dark:text-white">
                          {formatPrecio(
                            it.subtotal ??
                            (it.ventaGravada || 0) +
                            (it.ventaExenta || 0) +
                            (it.ventaNoSuj || 0),
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* TOTALES FINANCIEROS Y MONTO EN LETRAS */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
            {/* Notas y Monto en Letras */}
            <div className="space-y-3">
              <div className="print-card-box rounded-xl border border-border bg-zinc-50/70 dark:bg-input p-4 text-xs space-y-1.5 shadow-xs">
                <span className="font-bold text-[10.5px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400 block">
                  Total en Letras (Normativa MH):
                </span>
                <p className="italic text-zinc-800 dark:text-zinc-300 leading-relaxed font-mono text-[11px]">
                  {factura.resumen?.totalLetras || factura.totalLetras || "CERO DÓLARES CON 00/100 USD"}
                </p>
              </div>

              {factura.observaciones && (
                <div className="print-card-box rounded-xl border border-border p-4 text-xs space-y-1 bg-zinc-50/70 dark:bg-input shadow-xs">
                  <span className="font-bold uppercase text-[10px] tracking-wider text-zinc-500 dark:text-zinc-400 block">
                    Observaciones:
                  </span>
                  <p className="text-zinc-800 dark:text-zinc-200">{factura.observaciones}</p>
                </div>
              )}
            </div>

            {/* Desglose de Totales */}
            <div className="print-card-box rounded-xl border border-border bg-zinc-50/70 dark:bg-input p-4 space-y-2 text-xs shadow-xs">
              {(factura.resumen?.totalNoSuj ?? 0) > 0 && (
                <div className="flex justify-between text-muted-foreground">
                  <span>Ventas No Sujetas:</span>
                  <span className="font-mono text-zinc-950 dark:text-white font-bold">{formatPrecio(factura.resumen?.totalNoSuj ?? 0)}</span>
                </div>
              )}

              {(factura.resumen?.totalExenta ?? 0) > 0 && (
                <div className="flex justify-between text-muted-foreground">
                  <span>Ventas Exentas:</span>
                  <span className="font-mono text-zinc-950 dark:text-white font-bold">{formatPrecio(factura.resumen?.totalExenta ?? 0)}</span>
                </div>
              )}

              <div className="flex justify-between text-muted-foreground">
                <span>Ventas Gravadas (Bruto):</span>
                <span className="font-mono tabular-nums text-zinc-900 dark:text-zinc-200 font-bold">
                  {formatPrecio(
                    (factura.resumen?.totalGravada ?? 0) + (factura.resumen?.totalDescu ?? 0),
                  )}
                </span>
              </div>

              {(factura.resumen?.totalDescu ?? 0) > 0 && (
                <div className="flex justify-between text-amber-600 dark:text-amber-400 font-medium">
                  <span>Descuentos:</span>
                  <span className="font-mono tabular-nums">- {formatPrecio(factura.resumen?.totalDescu ?? 0)}</span>
                </div>
              )}

              <div className="flex justify-between text-muted-foreground border-t border-border pt-2">
                <span>
                  {factura.tipoDte === "03" || factura.tipoDte === "05"
                    ? "IVA (13%):"
                    : "IVA Contenido (13%):"}
                </span>
                <span className="font-mono tabular-nums font-semibold text-zinc-900 dark:text-zinc-200">
                  {formatPrecio(factura.resumen?.iva13 ?? factura.resumen?.totalIva ?? 0)}
                </span>
              </div>

              <div className="flex justify-between items-baseline text-base font-bold text-zinc-950 dark:text-white border-t border-border pt-2.5">
                <span className="text-xs uppercase tracking-wider text-zinc-500 dark:text-zinc-400 font-bold">
                  Total a Pagar:
                </span>
                <span className="text-2xl text-primary font-mono font-black tabular-nums">
                  {formatPrecio(factura.resumen?.totalPagar ?? factura.totalPagar ?? 0)}
                </span>
              </div>
            </div>
          </div>

          {/* QR de Consulta Pública & Validez Oficial MH */}
          <div className="print-card-box rounded-xl border border-border bg-slate-50 dark:bg-card p-4 flex flex-col sm:flex-row items-center gap-4.5 shadow-xs">
            <a
              href={`https://admin.factura.gob.sv/consultaPublica?ambiente=${factura.ambiente}&codGen=${factura.codigoGeneracion}&fechaEmi=${factura.fecEmi}`}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative size-24 shrink-0 rounded-xl border border-border/80 bg-white p-2.5 shadow-md flex flex-col items-center justify-center transition-transform hover:scale-105 active:scale-95"
              title="Clic para abrir consulta pública en Hacienda"
            >
              {/* High-fidelity SVG QR representation */}
              <svg viewBox="0 0 100 100" className="size-full fill-zinc-900">
                {/* Top-left position marker */}
                <rect x="5" y="5" width="28" height="28" fill="#0f172a" rx="4" />
                <rect x="11" y="11" width="16" height="16" fill="#ffffff" rx="2" />
                <rect x="15" y="15" width="8" height="8" fill="#0f172a" rx="1" />

                {/* Top-right position marker */}
                <rect x="67" y="5" width="28" height="28" fill="#0f172a" rx="4" />
                <rect x="73" y="11" width="16" height="16" fill="#ffffff" rx="2" />
                <rect x="77" y="15" width="8" height="8" fill="#0f172a" rx="1" />

                {/* Bottom-left position marker */}
                <rect x="5" y="67" width="28" height="28" fill="#0f172a" rx="4" />
                <rect x="11" y="73" width="16" height="16" fill="#ffffff" rx="2" />
                <rect x="15" y="77" width="8" height="8" fill="#0f172a" rx="1" />

                {/* QR Data Matrix grid */}
                <rect x="38" y="8" width="6" height="6" />
                <rect x="50" y="8" width="6" height="6" />
                <rect x="44" y="18" width="6" height="6" />
                <rect x="56" y="22" width="6" height="6" />
                <rect x="38" y="28" width="6" height="6" />

                <rect x="8" y="38" width="6" height="6" />
                <rect x="20" y="44" width="6" height="6" />
                <rect x="14" y="54" width="6" height="6" />

                <rect x="38" y="38" width="10" height="10" fill="#ef4444" rx="2" />
                <rect x="54" y="38" width="6" height="6" />
                <rect x="44" y="52" width="6" height="6" />
                <rect x="56" y="52" width="6" height="6" />

                <rect x="68" y="38" width="6" height="6" />
                <rect x="80" y="44" width="6" height="6" />
                <rect x="74" y="54" width="6" height="6" />
                <rect x="86" y="54" width="6" height="6" />

                <rect x="38" y="68" width="6" height="6" />
                <rect x="50" y="74" width="6" height="6" />
                <rect x="44" y="84" width="6" height="6" />
                <rect x="56" y="86" width="6" height="6" />
                <rect x="68" y="68" width="6" height="6" />
                <rect x="78" y="76" width="6" height="6" />
                <rect x="86" y="84" width="6" height="6" />
                <rect x="70" y="86" width="6" height="6" />
              </svg>
              <span className="absolute -bottom-2 bg-primary text-[8px] font-bold text-white px-1.5 py-0.5 rounded font-mono shadow-xs">
                VERIFICAR
              </span>
            </a>

            <div className="space-y-1.5 text-center sm:text-left min-w-0 flex-1">
              <div className="flex items-center justify-center sm:justify-start gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-primary">
                  <ShieldCheck className="size-4 text-emerald-600 dark:text-emerald-400" />
                  Consulta Pública de Validez MH
                </span>
                <span className="text-[10px] bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded font-mono font-medium">
                  En Línea
                </span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Este comprobante puede verificarse escaneando el código QR con cualquier dispositivo o consultando en el portal oficial de la DGII:
              </p>
              <a
                href={`https://admin.factura.gob.sv/consultaPublica?ambiente=${factura.ambiente}&codGen=${factura.codigoGeneracion}&fechaEmi=${factura.fecEmi}`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-[10.5px] text-primary hover:text-primary dark:hover:text-primary hover:underline truncate block select-all p-1.5 bg-white dark:bg-input rounded-md border border-border"
                title="Abrir consulta pública en Ministerio de Hacienda"
              >
                https://admin.factura.gob.sv/consultaPublica?ambiente={factura.ambiente}&codGen={factura.codigoGeneracion}&fechaEmi={factura.fecEmi}
              </a>
            </div>
          </div>

          {/* MENSAJE / OBSERVACIONES MH (RECHAZADO U OBSERVADO) */}
          {(factura.estado === "RECHAZADO" || factura.estado === "OBSERVADO") &&
            (factura.respuestaMh?.descripcionMsg ||
              (factura.respuestaMh?.observaciones?.length ?? 0) > 0) && (
              <div
                className={`rounded-xl border p-4 space-y-2 text-xs ${
                  factura.estado === "RECHAZADO"
                    ? "border-rose-500/30 bg-rose-500/5 text-rose-800 dark:text-rose-200"
                    : "border-amber-500/30 bg-amber-500/5 text-amber-800 dark:text-amber-200"
                }`}
              >
                <div className="flex items-center gap-2 font-bold">
                  <AlertCircle className="size-4 shrink-0" />
                  <span>
                    {factura.estado === "RECHAZADO"
                      ? "Detalle de rechazo del Ministerio de Hacienda"
                      : "Observaciones del Ministerio de Hacienda"}
                    {factura.respuestaMh?.codigoMsg ? ` (Código ${factura.respuestaMh.codigoMsg})` : ""}
                  </span>
                </div>
                {factura.respuestaMh?.descripcionMsg && (
                  <p className="font-medium">{factura.respuestaMh.descripcionMsg}</p>
                )}
                {(factura.respuestaMh?.observaciones?.length ?? 0) > 0 && (
                  <ul className="list-disc pl-5 space-y-0.5 text-[11px]">
                    {factura.respuestaMh!.observaciones!.map((obs, i) => (
                      <li key={i}>{obs}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}

          {/* SELLO OFICIAL DE RECEPCIÓN MH */}
          {factura.selloRecibido && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-bold">
                  <FileCheck2 className="size-4" />
                  <span>Sello de Recepción Oficial MH</span>
                  <span className="text-[10px] bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded font-mono">
                    Certificado
                  </span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleCopiarSello(factura.selloRecibido || "")}
                  className="h-7 px-2 text-[11px] gap-1.5 text-emerald-700 dark:text-emerald-300 hover:text-emerald-900 dark:hover:text-emerald-100 hover:bg-emerald-500/20 rounded-md print:hidden"
                  title="Copiar Sello Oficial de Recepción"
                >
                  {copiadoSello ? (
                    <Check className="size-3.5 text-emerald-500 dark:text-emerald-400" />
                  ) : (
                    <Copy className="size-3.5" />
                  )}
                  <span>{copiadoSello ? "Copiado" : "Copiar sello"}</span>
                </Button>
              </div>
              <p className="font-mono text-xs font-bold text-emerald-800 dark:text-emerald-300 break-all bg-white dark:bg-input p-3 rounded-lg border border-emerald-500/20 leading-relaxed select-all">
                {factura.selloRecibido}
              </p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Este comprobante ha sido formalmente recibido y registrado en los servidores del Ministerio de Hacienda.
              </p>
            </div>
          )}

          {/* SELLO CRIPTOGRÁFICO JWS */}
          {factura.firmaJws && (
            <div className="rounded-xl border border-primary/30 bg-red-500/5 p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-primary font-bold">
                  <ShieldCheck className="size-4" />
                  <span>Firma Criptográfica JWS (Hacienda El Salvador)</span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleCopiarJws(factura.firmaJws || "")}
                  className="h-7 px-2 text-[11px] gap-1.5 text-primary hover:text-red-900 dark:hover:text-red-100 hover:bg-primary/20 rounded-md print:hidden"
                  title="Copiar Firma Criptográfica JWS"
                >
                  {copiadoJws ? (
                    <Check className="size-3.5 text-emerald-500 dark:text-emerald-400" />
                  ) : (
                    <Copy className="size-3.5" />
                  )}
                  <span>{copiadoJws ? "Copiada" : "Copiar firma"}</span>
                </Button>
              </div>
              <p className="font-mono text-[10px] text-zinc-800 dark:text-zinc-300 break-all bg-white dark:bg-input p-3 rounded-lg border border-border leading-relaxed select-all">
                {factura.firmaJws}
              </p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Documento firmado con el estándar criptográfico de la Dirección General de Impuestos Internos.
              </p>
            </div>
          )}

          {/* EVENTO DE INVALIDACIÓN MH */}
          {(factura.estado === "INVALIDADO" || factura.estado === "ANULADO") && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/5 p-4 space-y-2 text-xs">
              <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400 font-bold">
                <Ban className="size-4" />
                <span>Evento de Invalidación Oficial Registrado</span>
                <span className="text-[10px] bg-rose-500/20 text-rose-700 dark:text-rose-300 px-2 py-0.5 rounded font-mono">
                  Anulado
                </span>
              </div>
              <div className="bg-white dark:bg-input p-3 rounded-lg border border-rose-500/20 space-y-1.5 font-mono text-xs">
                <p className="text-rose-700 dark:text-rose-200">
                  <span className="text-zinc-500 dark:text-zinc-400">Motivo:</span>{" "}
                  {factura.respuestaMh?.eventoInvalidacion?.motivo || "Anulación de documento a solicitud"}
                </p>
                {factura.respuestaMh?.eventoInvalidacion?.fecAnula && (
                  <p className="text-zinc-500 dark:text-zinc-400 text-[11px]">
                    Fecha y Hora: {factura.respuestaMh.eventoInvalidacion.fecAnula}{" "}
                    {factura.respuestaMh.eventoInvalidacion.horAnula}
                  </p>
                )}
                {factura.respuestaMh?.eventoInvalidacion?.selloInvalidacion && (
                  <p className="text-zinc-500 dark:text-zinc-400 text-[11px] break-all select-all">
                    Sello Invalidación: {factura.respuestaMh.eventoInvalidacion.selloInvalidacion}
                  </p>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal Dialog para ver JSON oficial MH */}
      <Dialog open={jsonModalOpen} onOpenChange={setJsonModalOpen}>
        <DialogContent className="sm:max-w-3xl max-h-[88dvh] flex flex-col rounded-2xl border border-border bg-card text-foreground p-6 shadow-xl relative overflow-hidden">
          <DialogHeader className="pb-3 border-b border-border">
            <div className="flex items-center justify-between pr-6">
              <div className="flex items-center gap-2.5">
                <div className="flex items-center gap-1.5 mr-1">
                  <span className="size-3 rounded-full bg-red-500/80 inline-block" />
                  <span className="size-3 rounded-full bg-amber-500/80 inline-block" />
                  <span className="size-3 rounded-full bg-emerald-500/80 inline-block" />
                </div>
                <DialogTitle className="text-sm font-black flex items-center gap-2 text-zinc-950 dark:text-white font-heading">
                  <Code className="size-4 text-primary" />
                  <span>JSON DTE-01 · V2 (Normativa 2.0 Hacienda)</span>
                </DialogTitle>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    handleCopiarJson(
                      JSON.stringify(
                        factura.jsonBody || armarDte01Json(factura, emisor ?? null),
                        null,
                        2,
                      ),
                    )
                  }
                  className="tactile-press h-8 text-xs gap-1.5 rounded-xl border-border bg-muted hover:bg-muted text-foreground/90 shadow-xs"
                >
                  {copiadoJson ? (
                    <Check className="size-3.5 text-emerald-500 dark:text-emerald-400" />
                  ) : (
                    <Copy className="size-3.5" />
                  )}
                  <span>{copiadoJson ? "Copiado" : "Copiar"}</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    handleDescargarJson(
                      JSON.stringify(
                        factura.jsonBody || armarDte01Json(factura, emisor ?? null),
                        null,
                        2,
                      ),
                    )
                  }
                  className="h-8 text-xs gap-1.5 rounded-xl bg-primary hover:bg-primary/90 text-white font-semibold shadow-xs transition-colors"
                >
                  <Download className="size-3.5" />
                  <span>Descargar .json</span>
                </Button>
              </div>
            </div>
            <DialogDescription className="text-xs text-muted-foreground mt-1">
              Estructura normalizada conforme al manual técnico de Factura Electrónica (01) del Ministerio de Hacienda.
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-auto rounded-2xl bg-[var(--surface-inset)] p-4 border border-border font-mono text-[11px] leading-relaxed shadow-inner my-2">
            <pre className="text-emerald-400 font-mono">
              {JSON.stringify(
                factura.jsonBody || armarDte01Json(factura, emisor ?? null),
                null,
                2,
              )}
            </pre>
          </div>
        </DialogContent>
      </Dialog>

      {/* Cápsula Flotante de Acciones en Móvil */}
      <div className="print:hidden sm:hidden fixed bottom-[max(4.75rem,env(safe-area-inset-bottom))] inset-x-3 z-40 mx-auto max-w-md">
        <div className="rounded-2xl p-2 flex items-center justify-between gap-2 shadow-lg bg-card/95 backdrop-blur-xl border border-border">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleDescargarPdf}
            disabled={descargandoPdf}
            className="flex-1 h-9 rounded-xl text-xs gap-1 text-muted-foreground hover:text-foreground hover:bg-muted"
          >
            {descargandoPdf ? <LoginBrandSpinner variant="compact" /> : <Download className="size-3.5 text-emerald-500" />}
            <span>PDF</span>
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => setJsonModalOpen(true)}
            className="flex-1 h-9 rounded-xl text-xs gap-1 text-muted-foreground hover:text-foreground hover:bg-muted"
          >
            <Code className="size-3.5 text-primary" />
            <span>JSON</span>
          </Button>

          {factura.estado === "BORRADOR" && (
            <Button
              size="sm"
              onClick={handleFirmar}
              disabled={soloLecturaLocal || firmarMutation.isPending}
              className="flex-1 h-9 rounded-xl bg-primary hover:bg-primary/90 text-xs font-semibold text-white shadow-xs transition-colors"
            >
              <KeyRound className="size-3.5" />
              <span>Firmar</span>
            </Button>
          )}

          {factura.estado === "FIRMADO" && (
            <Button
              size="sm"
              onClick={handleTransmitir}
              disabled={soloLecturaLocal || transmitirMutation.isPending}
              className="flex-1 h-9 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white shadow-sm shadow-emerald-500/25"
            >
              {transmitirMutation.isPending ? <LoginBrandSpinner variant="compact" /> : <Send className="size-3.5" />}
              <span>Transmitir</span>
            </Button>
          )}

          {(factura.estado === "TRANSMITIDO" || factura.estado === "PROCESADO") && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleInvalidar}
              disabled={soloLecturaLocal || invalidarMutation.isPending}
              className="flex-1 h-9 rounded-xl text-xs border-rose-500/40 text-rose-300 hover:bg-rose-500/10"
            >
              <Ban className="size-3.5" />
              <span>Invalidar</span>
            </Button>
          )}
        </div>
      </div>

      {factura && (
        <AsociarFichaTallerDialog
          open={fichaTallerOpen}
          onOpenChange={setFichaTallerOpen}
          facturaDteId={resolvedParams.id}
          numeroControl={factura.numeroControl}
          receptorNombre={factura.receptor?.nombre}
        />
      )}

      <Dialog open={emailModalOpen} onOpenChange={setEmailModalOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl border border-border bg-card text-foreground shadow-2xl p-5 sm:p-6">
          <DialogHeader className="pb-2 border-b border-border/50">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-sky-500/12 border border-sky-500/25 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                <Mail className="size-4.5" />
              </div>
              <div>
                <DialogTitle className="text-base font-bold text-foreground">
                  Enviar Comprobante DTE
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  Se adjuntará el PDF oficial y el archivo JSON firmado.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!emailDestino.trim() || !emailDestino.includes("@")) {
                toast.error("Ingresa un correo electrónico válido");
                return;
              }
              emailMutation.mutate({
                id: resolvedParams.id,
                email: emailDestino.trim(),
              });
            }}
            className="space-y-3.5 pt-2"
          >
            <div className="space-y-1.5">
              <Label htmlFor="dte-email-to" className="text-xs font-semibold">
                Correo del receptor *
              </Label>
              <Input
                id="dte-email-to"
                type="email"
                value={emailDestino}
                onChange={(e) => setEmailDestino(e.target.value)}
                placeholder="cliente@ejemplo.com"
                className="h-9 text-xs font-mono"
              />
            </div>

            <DialogFooter className="static mx-0 px-0 pb-0 pt-3 bg-transparent backdrop-blur-none border-t border-border/60 gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setEmailModalOpen(false)}
                disabled={emailMutation.isPending}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={emailMutation.isPending}
                className="taller-btn-primary bg-primary text-primary-foreground px-4 text-xs font-semibold"
              >
                {emailMutation.isPending ? (
                  <span className="inline-flex items-center gap-2">
                    <LoginBrandSpinner variant="compact" />
                    <span>Enviando…</span>
                  </span>
                ) : (
                  <>
                    <Send className="size-3.5" />
                    <span>Enviar PDF + JSON</span>
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
