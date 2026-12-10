"use client";

import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { Link } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchClientes } from "@/lib/api/clientes";
import {
  fetchVehiculosTaller,
  createOrdenTaller,
  updateOrdenTaller,
  type OrdenIngresoTaller,
  type EstadoOrdenTaller,
  type InspeccionValor,
  type DanoVehiculo,
} from "@/lib/api/taller";
import { formatDteApiError } from "@/lib/api/dte";
import { FichaIngresoCommand } from "./ficha-ingreso-command";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LoginBrandSpinner } from "@/components/login/login-brand-spinner";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  CarFront,
  CheckCircle2,
  UserCheck,
  ClipboardCheck,
  PackageCheck,
  ShieldCheck,
  CalendarClock,
} from "lucide-react";
import {
  INSPECCION_ITEMS,
  ACCESORIOS_ITEMS,
  ESTADO_ORDEN_META,
} from "./taller-constants";
import { FuelCombustibleSection } from "./fuel-gauge";
import {
  VehicleDamageDiagram,
  VehicleDamagePrintSheet,
} from "./vehicle-damage-diagram";
import {
  FichaRecepcionTipo,
  type RecepcionTipo,
} from "./ficha-recepcion-tipo";
import { ChecklistPrintSummary } from "./checklist-print-summary";
import { ChecklistPrintExtras } from "./checklist-print-extras";
import { ChecklistPrintFotos } from "./checklist-print-fotos";
import { SignaturePad } from "./signature-pad";
import { OrdenCierreModal } from "./orden-cierre-modal";
import { OrdenLineasSection } from "./orden-lineas-section";
import { OrdenFotosSection } from "./orden-fotos-section";

interface FichaIngresoFormProps {
  initialData?: OrdenIngresoTaller | null;
  initialPlaca?: string;
}

function toLocalDatetimeInput(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function FichaIngresoForm({ initialData, initialPlaca }: FichaIngresoFormProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isEdit = Boolean(initialData?.id);
  const useWizard = !isEdit;
  const [wizardStep, setWizardStep] = useState(0);
  const showStep = useCallback(
    (n: number) => !useWizard || wizardStep === n,
    [useWizard, wizardStep],
  );

  const { data: clientes = [] } = useQuery({
    queryKey: ["clientes", ""],
    queryFn: () => fetchClientes(""),
  });

  const { data: vehiculos = [] } = useQuery({
    queryKey: ["taller-vehiculos"],
    queryFn: () => fetchVehiculosTaller(""),
  });

  const [estado, setEstado] = useState<EstadoOrdenTaller>(
    initialData?.estado ?? "EN_TALLER",
  );
  const [recepcionTipo, setRecepcionTipo] = useState<RecepcionTipo>(() =>
    initialData?.estado === "CITA" ? "CITA" : "INGRESO",
  );
  const [clienteId, setClienteId] = useState<string>(
    initialData?.clienteId ?? "",
  );
  const [clienteNombre, setClienteNombre] = useState<string>(
    initialData?.clienteNombre ?? "",
  );
  const [clienteTelefono, setClienteTelefono] = useState<string>(
    initialData?.clienteTelefono ?? "",
  );
  const [clienteCorreo, setClienteCorreo] = useState<string>(
    initialData?.clienteCorreo ?? "",
  );
  const [asesorServicio, setAsesorServicio] = useState<string>(
    initialData?.asesorServicio ?? "",
  );

  const [placa, setPlaca] = useState<string>(
    initialData?.placa ?? initialPlaca?.toUpperCase() ?? "",
  );
  const [marca, setMarca] = useState<string>(initialData?.marca ?? "");
  const [modelo, setModelo] = useState<string>(initialData?.modelo ?? "");
  const [anio, setAnio] = useState<string>(
    initialData?.anio ? String(initialData.anio) : "",
  );
  const [kilometraje, setKilometraje] = useState<string>(
    initialData?.kilometraje !== undefined && initialData?.kilometraje !== null
      ? String(initialData.kilometraje)
      : "",
  );
  const [color, setColor] = useState<string>(initialData?.color ?? "");
  const [tipoCombustible, setTipoCombustible] = useState<string>(
    initialData?.tipoCombustible ?? "GASOLINA",
  );
  const [nivelCombustible, setNivelCombustible] = useState<number>(
    initialData?.nivelCombustible ?? 50,
  );

  const [fechaCita, setFechaCita] = useState<string>(
    toLocalDatetimeInput(initialData?.fechaCita),
  );
  const [fechaIngreso, setFechaIngreso] = useState<string>(() => {
    if (initialData?.fechaIngreso) {
      return toLocalDatetimeInput(initialData.fechaIngreso);
    }
    if (initialData?.estado === "CITA") return "";
    return toLocalDatetimeInput(new Date().toISOString());
  });

  const applyRecepcionTipo = useCallback((tipo: RecepcionTipo) => {
    setRecepcionTipo(tipo);
    if (tipo === "CITA") {
      setEstado("CITA");
    } else {
      setEstado("EN_TALLER");
      setFechaIngreso((prev) =>
        prev.trim() ? prev : toLocalDatetimeInput(new Date().toISOString()),
      );
    }
  }, []);
  const [fechaPromesa, setFechaPromesa] = useState<string>(
    toLocalDatetimeInput(initialData?.fechaPromesa),
  );
  const [fechaDespacho, setFechaDespacho] = useState<string>(
    toLocalDatetimeInput(initialData?.fechaDespacho),
  );

  const [inspeccion, setInspeccion] = useState<Record<string, InspeccionValor>>(
    () => {
      const base: Record<string, InspeccionValor> = {};
      for (const item of INSPECCION_ITEMS) {
        base[item.key] = initialData?.inspeccion?.[item.key] ?? "OK";
      }
      return base;
    },
  );

  const [accesorios, setAccesorios] = useState<Record<string, boolean | string>>(
    () => {
      const base: Record<string, boolean | string> = {
        otros: typeof initialData?.accesorios?.otros === "string" ? initialData.accesorios.otros : "",
      };
      for (const item of ACCESORIOS_ITEMS) {
        base[item.key] = Boolean(initialData?.accesorios?.[item.key] ?? false);
      }
      return base;
    },
  );

  const [danos, setDanos] = useState<DanoVehiculo[]>(
    initialData?.danos ?? [],
  );
  const [motivoIngreso, setMotivoIngreso] = useState<string>(
    initialData?.motivoIngreso ??
      initialData?.trabajoSolicitado ??
      "",
  );
  const [trabajoRealizado, setTrabajoRealizado] = useState<string>(
    initialData?.trabajoRealizado ?? "",
  );
  const [fechaTermino, setFechaTermino] = useState<string>(
    toLocalDatetimeInput(initialData?.fechaTermino),
  );
  const [cierreOpen, setCierreOpen] = useState(false);
  const [cierreTarget, setCierreTarget] = useState<EstadoOrdenTaller>("LISTO");
  const [observacionesAsesor, setObservacionesAsesor] = useState<string>(
    initialData?.observacionesAsesor ?? "",
  );
  const [firmaCliente, setFirmaCliente] = useState<string>(
    initialData?.firmaCliente ?? "",
  );
  const [firmaAsesor, setFirmaAsesor] = useState<string>(
    initialData?.firmaAsesor ?? "",
  );

  const vehiculoSugerido = useMemo(() => {
    const clean = placa.trim().toUpperCase();
    if (!clean) return null;
    return vehiculos.find((v) => v.placa.toUpperCase() === clean) ?? null;
  }, [placa, vehiculos]);

  const appliedInitialPlacaRef = useRef(false);
  useEffect(() => {
    if (isEdit || !initialPlaca || appliedInitialPlacaRef.current || vehiculos.length === 0) {
      return;
    }
    const target = initialPlaca.trim().toUpperCase();
    const match = vehiculos.find((v) => v.placa.toUpperCase() === target);
    if (match) {
      appliedInitialPlacaRef.current = true;
      const t = setTimeout(() => {
        setPlaca(match.placa);
        setMarca(match.marca);
        setModelo(match.modelo);
        setAnio(match.anio ? String(match.anio) : "");
        setColor(match.color || "");
        setTipoCombustible(match.tipoCombustible || "GASOLINA");
        if (match.cliente) {
          setClienteId(match.cliente.id);
          setClienteNombre(match.cliente.nombre);
          setClienteTelefono(match.cliente.telefono || "");
          setClienteCorreo(match.cliente.correo || "");
        }
      }, 0);
      return () => clearTimeout(t);
    }
  }, [isEdit, initialPlaca, vehiculos]);

  const checklistStats = useMemo(() => {
    let ok = 0;
    let noOk = 0;
    for (const item of INSPECCION_ITEMS) {
      const val = inspeccion[item.key] ?? "OK";
      if (val === "OK") ok += 1;
      else if (val === "NO_OK") noOk += 1;
    }
    const accCount = ACCESORIOS_ITEMS.filter((a) => Boolean(accesorios[a.key])).length;
    return {
      ok,
      noOk,
      accCount,
      danosCount: danos.length,
      hasFirmaCliente: Boolean(firmaCliente),
      hasFirmaAsesor: Boolean(firmaAsesor),
    };
  }, [inspeccion, accesorios, danos, firmaCliente, firmaAsesor]);

  const handleSelectCliente = (id: string) => {
    setClienteId(id);
    const found = clientes.find((c) => c.id === id);
    if (found) {
      setClienteNombre(found.nombre);
      setClienteTelefono(found.telefono || "");
      setClienteCorreo(found.correo || "");
    }
  };

  const handleApplyVehiculo = (v: (typeof vehiculos)[number]) => {
    setPlaca(v.placa);
    setMarca(v.marca);
    setModelo(v.modelo);
    setAnio(v.anio ? String(v.anio) : "");
    setColor(v.color || "");
    setTipoCombustible(v.tipoCombustible || "GASOLINA");
    if (v.cliente && !clienteId) {
      setClienteId(v.cliente.id);
      setClienteNombre(v.cliente.nombre);
      setClienteTelefono(v.cliente.telefono || "");
      setClienteCorreo(v.cliente.correo || "");
    }
    toast.success(`Datos del vehículo ${v.placa} cargados`);
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!clienteNombre.trim()) {
        throw new Error("El nombre del cliente es obligatorio.");
      }
      if (!marca.trim() || !modelo.trim() || !placa.trim()) {
        throw new Error("Marca, modelo y placa del vehículo son obligatorios.");
      }
      if (estado === "CITA" && !fechaCita.trim()) {
        throw new Error("Indique la fecha y hora de la cita.");
      }
      if (estado !== "CITA" && !fechaIngreso.trim()) {
        throw new Error("Indique la fecha y hora de ingreso al taller.");
      }
      if (estado === "CANCELADO" && observacionesAsesor.trim().length < 5) {
        throw new Error(
          "Indique el motivo de cancelación en observaciones del asesor (mínimo 5 caracteres).",
        );
      }
      if (estado === "LISTO" || estado === "DESPACHADO") {
        if (!fechaTermino) {
          throw new Error(
            "Indique la fecha de término / entrega para marcar LISTO o DESPACHADO.",
          );
        }
        if (trabajoRealizado.trim().length < 10) {
          throw new Error(
            "El trabajo realizado debe tener al menos 10 caracteres para cerrar la orden.",
          );
        }
      }

      const payload = {
        estado,
        clienteId: clienteId || undefined,
        clienteNombre: clienteNombre.trim(),
        clienteTelefono: clienteTelefono.trim() || undefined,
        clienteCorreo: clienteCorreo.trim() || undefined,
        asesorServicio: asesorServicio.trim() || undefined,
        marca: marca.trim(),
        modelo: modelo.trim(),
        anio: anio ? parseInt(anio, 10) : undefined,
        placa: placa.trim().toUpperCase(),
        kilometraje: kilometraje ? parseInt(kilometraje, 10) : undefined,
        color: color.trim() || undefined,
        tipoCombustible,
        nivelCombustible,
        fechaCita: fechaCita ? new Date(fechaCita).toISOString() : undefined,
        fechaIngreso:
          estado === "CITA"
            ? fechaIngreso
              ? new Date(fechaIngreso).toISOString()
              : undefined
            : new Date(fechaIngreso || new Date().toISOString()).toISOString(),
        fechaPromesa: fechaPromesa
          ? new Date(fechaPromesa).toISOString()
          : undefined,
        fechaTermino: fechaTermino
          ? new Date(fechaTermino).toISOString()
          : undefined,
        fechaDespacho: fechaDespacho
          ? new Date(fechaDespacho).toISOString()
          : undefined,
        inspeccion,
        accesorios,
        danos,
        motivoIngreso: motivoIngreso.trim() || undefined,
        trabajoSolicitado: motivoIngreso.trim() || undefined,
        trabajoRealizado: trabajoRealizado.trim() || undefined,
        facturaDteId: initialData?.facturaDteId ?? undefined,
        observacionesAsesor: observacionesAsesor.trim() || undefined,
        firmaCliente: firmaCliente || undefined,
        firmaAsesor: firmaAsesor || undefined,
      };

      if (isEdit && initialData?.id) {
        return updateOrdenTaller(initialData.id, payload);
      }
      return createOrdenTaller(payload);
    },
    onSuccess: (saved) => {
      toast.success(
        isEdit
          ? `Ficha ${saved.numeroOrden} actualizada`
          : `Ficha ${saved.numeroOrden} registrada exitosamente`,
      );
      saved.avisos?.forEach((msg) => toast.warning(msg));
      queryClient.invalidateQueries({ queryKey: ["taller-ordenes"] });
      queryClient.invalidateQueries({ queryKey: ["taller-vehiculos"] });
      if (!isEdit) {
        navigate(`/taller/${saved.id}`);
      } else {
        queryClient.invalidateQueries({ queryKey: ["taller-orden", saved.id] });
      }
    },
    onError: (err: unknown) => {
      toast.error(formatDteApiError(err));
    },
  });

  const handleMarcarTodoOk = () => {
    const next: Record<string, InspeccionValor> = {};
    for (const item of INSPECCION_ITEMS) {
      next[item.key] = "OK";
    }
    setInspeccion(next);
    toast.success("Todos los puntos de inspección marcados en OK");
  };

  const handleStepEstado = (next: EstadoOrdenTaller) => {
    setEstado(next);
    const nowLocal = toLocalDatetimeInput(new Date().toISOString());
    if (next === "EN_TALLER" && !fechaIngreso) {
      setFechaIngreso(nowLocal);
    }
    if (next === "DESPACHADO" && !fechaDespacho) {
      setFechaDespacho(fechaTermino || nowLocal);
    }
  };

  const requestEstadoChange = (next: EstadoOrdenTaller) => {
    if (next === "CANCELADO") {
      let motivo = observacionesAsesor.trim();
      if (motivo.length < 5) {
        const input = prompt(
          "Motivo de cancelación (mínimo 5 caracteres; se guarda en observaciones del asesor):",
        );
        if (input === null) return;
        motivo = input.trim();
        if (motivo.length < 5) {
          toast.error("El motivo de cancelación debe tener al menos 5 caracteres.");
          return;
        }
        setObservacionesAsesor(motivo);
      }
      handleStepEstado(next);
      return;
    }
    if (next === "LISTO" || next === "DESPACHADO") {
      const trabajoOk = trabajoRealizado.trim().length >= 10;
      const fechaOk = Boolean(fechaTermino);
      if (trabajoOk && fechaOk) {
        if (next === "DESPACHADO" && !firmaCliente.trim()) {
          toast.warning(
            "Despacho sin firma del cliente; conviene capturarla en la ficha antes de entregar.",
          );
        }
        handleStepEstado(next);
        return;
      }
      setCierreTarget(next);
      setCierreOpen(true);
      return;
    }
    handleStepEstado(next);
  };

  const handleCierreConfirm = (values: {
    fechaTermino: string;
    trabajoRealizado: string;
  }) => {
    setFechaTermino(values.fechaTermino);
    setTrabajoRealizado(values.trabajoRealizado);
    if (cierreTarget === "DESPACHADO") {
      setFechaDespacho(values.fechaTermino);
    }
    handleStepEstado(cierreTarget);
  };

  const PIPELINE_STEPS: Array<{ key: EstadoOrdenTaller; label: string }> = [
    { key: "CITA", label: "1. Cita Agendada" },
    { key: "EN_TALLER", label: "2. En Taller" },
    { key: "LISTO", label: "3. Listo para Entrega" },
    { key: "DESPACHADO", label: "4. Despachado" },
  ];

  const estadoMeta = ESTADO_ORDEN_META[estado];

  const wizardStep0Ok =
    clienteNombre.trim().length > 0 &&
    marca.trim().length > 0 &&
    modelo.trim().length > 0 &&
    placa.trim().length > 0 &&
    (recepcionTipo === "CITA"
      ? fechaCita.trim().length > 0
      : fechaIngreso.trim().length > 0);

  useEffect(() => {
    const onBefore = () =>
      document.body.classList.add("printing-taller-checklist");
    const onAfter = () =>
      document.body.classList.remove("printing-taller-checklist");
    window.addEventListener("beforeprint", onBefore);
    window.addEventListener("afterprint", onAfter);
    return () => {
      window.removeEventListener("beforeprint", onBefore);
      window.removeEventListener("afterprint", onAfter);
      document.body.classList.remove("printing-taller-checklist");
    };
  }, []);

  return (
    <div className="taller-checklist-print taller-ficha-page space-y-3 max-w-5xl mx-auto pb-14 print:p-0 print:max-w-none">
      <FichaIngresoCommand
        title={
          isEdit
            ? initialData?.numeroOrden ?? "Ficha de ingreso"
            : "Nueva ficha / cita"
        }
        placa={placa || undefined}
        isEdit={isEdit}
        estadoLabel={estadoMeta.label}
        estadoTone={estadoMeta.tone}
        useWizard={useWizard}
        wizardStep={wizardStep}
        onWizardStepChange={setWizardStep}
        wizardCanNext={true}
        onWizardNext={() => {
          setWizardStep((s) => Math.min(4, s + 1));
        }}
        onWizardPrev={() => setWizardStep((s) => Math.max(0, s - 1))}
        wizardSummary={
          <>
            <span className="taller-ficha-pill">{clienteNombre || "Sin cliente"}</span>
            {checklistStats.danosCount > 0 && (
              <span className="taller-ficha-pill taller-ficha-pill--warn">
                {checklistStats.danosCount} daño(s)
              </span>
            )}
            {checklistStats.noOk > 0 && (
              <span className="taller-ficha-pill taller-ficha-pill--warn">
                {checklistStats.noOk} obs. inspección
              </span>
            )}
          </>
        }
        onPrint={() => window.print()}
        onSave={() => saveMutation.mutate()}
        saving={saveMutation.isPending}
        facturaDteId={initialData?.facturaDteId}
      />

      {/* Cabecera imprimible */}
      <div className="hidden print:flex items-center justify-between border-b-2 border-slate-900 pb-3 mb-4">
        <div>
          <h1 className="text-xl font-black uppercase tracking-wide">
            CHECK LIST DE INGRESO A TALLER
          </h1>
          <p className="text-xs text-slate-600">
            Pro Express · Taller Automotriz — {estadoMeta.label}
          </p>
        </div>
        <div className="text-right font-mono">
          <span className="text-xs text-slate-500 block">N° DE FICHA</span>
          <span className="text-lg font-bold">
            {initialData?.numeroOrden ?? "BORRADOR"}
          </span>
        </div>
      </div>

      {/* Pipeline interactivo de estado */}
      {showStep(4) && (
      <div className="taller-soft-panel px-4 py-3 print:hidden">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {PIPELINE_STEPS.map((step, index) => {
            const activeIndex = PIPELINE_STEPS.findIndex((s) => s.key === estado);
            const active = estado === step.key;
            const completed = activeIndex > index;
            const cleanLabel = step.label.replace(/^\d+\.\s*/, "");

            return (
              <button
                key={step.key}
                type="button"
                onClick={() => requestEstadoChange(step.key)}
                className={cn(
                  "group relative flex items-center gap-2.5 rounded-xl px-3 py-2 text-left transition-all cursor-pointer border",
                  active
                    ? "border-primary/50 bg-primary/10 text-foreground shadow-sm"
                    : completed
                      ? "border-emerald-500/30 bg-emerald-500/5 text-foreground hover:bg-emerald-500/10"
                      : "border-border/50 bg-background/40 text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                )}
              >
                <span
                  className={cn(
                    "flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold transition-colors",
                    active
                      ? "bg-primary text-primary-foreground"
                      : completed
                        ? "bg-emerald-500 text-white"
                        : "bg-muted text-muted-foreground group-hover:bg-muted-foreground/20",
                  )}
                >
                  {completed ? (
                    <svg className="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  ) : (
                    index + 1
                  )}
                </span>
                <span className="truncate text-xs font-medium">{cleanLabel}</span>
              </button>
            );
          })}
        </div>
      </div>
      )}

      {/* Resumen en vivo del Check List */}
      {showStep(4) && !useWizard && (
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground print:hidden">
        <span>
          Inspección: {checklistStats.ok} OK
          {checklistStats.noOk > 0 && (
            <span className="text-rose-500"> · {checklistStats.noOk} obs.</span>
          )}
        </span>
        <span>Accesorios: {checklistStats.accCount}/{ACCESORIOS_ITEMS.length}</span>
        <span>Daños: {checklistStats.danosCount}</span>
        <span>
          Firmas: {checklistStats.hasFirmaCliente ? "cliente ✓" : "cliente —"} /{" "}
          {checklistStats.hasFirmaAsesor ? "asesor ✓" : "asesor —"}
        </span>
      </div>
      )}

      {/* Estado & Fechas de Cita / Ingreso / Despacho */}
      {showStep(4) && (
      <Card className="taller-soft-panel border-0 shadow-none">
        <CardHeader className="px-5 py-3 border-b border-border/40">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <CalendarClock className="size-4 text-primary/80" />
            Cita, ingreso y despacho
          </CardTitle>
        </CardHeader>
        <CardContent className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
          <div className="space-y-1">
            <Label htmlFor="estado-orden" className="text-xs">
              Estado de la Orden
            </Label>
            <select
              id="estado-orden"
              value={estado}
              onChange={(e) =>
                requestEstadoChange(e.target.value as EstadoOrdenTaller)
              }
              className="w-full h-9 rounded-md border border-input bg-background px-2.5 text-xs font-semibold"
            >
              <option value="CITA">Cita Agendada</option>
              <option value="EN_TALLER">En Taller</option>
              <option value="LISTO">Listo para Entrega</option>
              <option value="DESPACHADO">Despachado / Entregado</option>
              <option value="CANCELADO">Cancelado</option>
            </select>
          </div>

          <div className="space-y-1">
            <Label htmlFor="fecha-cita" className="text-xs">
              Fecha de Cita (si aplica)
            </Label>
            <Input
              id="fecha-cita"
              type="datetime-local"
              value={fechaCita}
              onChange={(e) => setFechaCita(e.target.value)}
              className="h-9 text-xs"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="fecha-ingreso" className="text-xs">
              Fecha y Hora de Ingreso *
            </Label>
            <Input
              id="fecha-ingreso"
              type="datetime-local"
              value={fechaIngreso}
              onChange={(e) => setFechaIngreso(e.target.value)}
              className="h-9 text-xs"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="fecha-promesa" className="text-xs">
              Entrega Estimada
            </Label>
            <Input
              id="fecha-promesa"
              type="datetime-local"
              value={fechaPromesa}
              onChange={(e) => setFechaPromesa(e.target.value)}
              className="h-9 text-xs"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="fecha-termino" className="text-xs">
              Término / Entrega real
            </Label>
            <Input
              id="fecha-termino"
              type="datetime-local"
              value={fechaTermino}
              onChange={(e) => setFechaTermino(e.target.value)}
              className="h-9 text-xs"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="fecha-despacho" className="text-xs">
              Fecha de Despacho
            </Label>
            <Input
              id="fecha-despacho"
              type="datetime-local"
              value={fechaDespacho}
              onChange={(e) => setFechaDespacho(e.target.value)}
              className="h-9 text-xs"
            />
          </div>
        </CardContent>
      </Card>
      )}

      {showStep(4) &&
      (estado === "EN_TALLER" ||
        estado === "LISTO" ||
        estado === "DESPACHADO" ||
        trabajoRealizado.trim().length > 0) && (
        <Card className="taller-soft-panel taller-ficha-card overflow-hidden border shadow-none">
          <CardHeader className="border-b border-border bg-muted/20 px-5 py-3.5">
            <CardTitle className="text-xs font-bold uppercase tracking-wider flex items-center gap-2">
              <PackageCheck className="size-4 text-primary" />
              Trabajo realizado (cierre de orden)
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5">
            <Textarea
              id="trabajo-realizado"
              rows={3}
              placeholder="Detalle del servicio ejecutado en taller (obligatorio al marcar Listo o Despachado)."
              value={trabajoRealizado}
              onChange={(e) => setTrabajoRealizado(e.target.value)}
              className="text-xs"
            />
            <p className="text-[10.5px] text-muted-foreground mt-2">
              Mínimo 10 caracteres. Se guarda en el historial del vehículo.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Datos del Cliente + Datos del Vehículo */}
      {showStep(0) && (
      <div className="space-y-5">
        {useWizard && (
          <FichaRecepcionTipo
            value={recepcionTipo}
            onChange={applyRecepcionTipo}
            fechaCita={fechaCita}
            onFechaCitaChange={setFechaCita}
            fechaIngreso={fechaIngreso}
            onFechaIngresoChange={setFechaIngreso}
          />
        )}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* DATOS DEL CLIENTE */}
        <Card className="taller-soft-panel taller-ficha-card overflow-hidden border shadow-none">
          <CardHeader className="border-b border-border bg-muted/20 px-5 py-3.5">
            <CardTitle className="text-xs font-bold uppercase tracking-wider flex items-center gap-2">
              <UserCheck className="size-4 text-primary" />
              Datos del Cliente
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5 space-y-3.5">
            <div className="space-y-1 print:hidden">
              <Label htmlFor="select-cliente" className="text-xs">
                Vincular Cliente Registrado (opcional)
              </Label>
              <select
                id="select-cliente"
                value={clienteId}
                onChange={(e) => handleSelectCliente(e.target.value)}
                className="w-full h-9 rounded-md border border-input bg-background px-2.5 text-xs"
              >
                <option value="">— Cliente rápido / walk-in —</option>
                {clientes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre} ({c.numDocumento})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <Label htmlFor="cliente-nombre" className="text-xs">
                Nombre completo *
              </Label>
              <Input
                id="cliente-nombre"
                placeholder="Ej. Carlos Mendoza"
                value={clienteNombre}
                onChange={(e) => setClienteNombre(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="cliente-tel" className="text-xs">
                  Teléfono
                </Label>
                <Input
                  id="cliente-tel"
                  placeholder="7777-8888"
                  value={clienteTelefono}
                  onChange={(e) => setClienteTelefono(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="cliente-correo" className="text-xs">
                  Correo electrónico
                </Label>
                <Input
                  id="cliente-correo"
                  type="email"
                  placeholder="cliente@correo.sv"
                  value={clienteCorreo}
                  onChange={(e) => setClienteCorreo(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="asesor" className="text-xs">
                Asesor de servicio
              </Label>
              <Input
                id="asesor"
                placeholder="Nombre del asesor que recibe"
                value={asesorServicio}
                onChange={(e) => setAsesorServicio(e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="motivo-ingreso" className="text-xs">
                Motivo de ingreso / Servicio solicitado
              </Label>
              <Textarea
                id="motivo-ingreso"
                rows={2}
                placeholder="Ej. Mantenimiento 80,000 km, revisión de frenos y A/C…"
                value={motivoIngreso}
                onChange={(e) => setMotivoIngreso(e.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        {/* DATOS DEL VEHÍCULO */}
        <Card className="taller-soft-panel taller-ficha-card overflow-hidden border shadow-none">
          <CardHeader className="border-b border-border bg-muted/20 px-5 py-3.5">
            <CardTitle className="text-xs font-bold uppercase tracking-wider flex items-center gap-2">
              <CarFront className="size-4 text-primary" />
              Datos del Vehículo
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5 space-y-3.5">
            {vehiculos.length > 0 && (
              <div className="space-y-1 print:hidden">
                <Label htmlFor="select-vehiculo" className="text-xs">
                  Vehículo registrado (autocompletar por placa)
                </Label>
                <select
                  id="select-vehiculo"
                  value=""
                  onChange={(e) => {
                    const v = vehiculos.find((x) => x.id === e.target.value);
                    if (v) handleApplyVehiculo(v);
                  }}
                  className="w-full h-9 rounded-md border border-input bg-background px-2.5 text-xs"
                >
                  <option value="">— Seleccionar vehículo previo —</option>
                  {vehiculos.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.placa} — {v.marca} {v.modelo} {v.anio ?? ""}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label htmlFor="placa" className="text-xs">
                  Placa *
                </Label>
                <Input
                  id="placa"
                  placeholder="P123-456"
                  value={placa}
                  onChange={(e) => setPlaca(e.target.value.toUpperCase())}
                  className="font-mono uppercase font-bold"
                />
                {vehiculoSugerido && !isEdit && (
                  <button
                    type="button"
                    onClick={() => handleApplyVehiculo(vehiculoSugerido)}
                    className="text-[10.5px] text-primary hover:underline font-medium cursor-pointer"
                  >
                    Cargar historial de {vehiculoSugerido.placa}
                  </button>
                )}
              </div>

              <div className="space-y-1">
                <Label htmlFor="marca" className="text-xs">
                  Marca *
                </Label>
                <Input
                  id="marca"
                  placeholder="Toyota"
                  value={marca}
                  onChange={(e) => setMarca(e.target.value)}
                />
              </div>

              <div className="space-y-1 col-span-2 sm:col-span-1">
                <Label htmlFor="modelo" className="text-xs">
                  Modelo *
                </Label>
                <Input
                  id="modelo"
                  placeholder="Corolla"
                  value={modelo}
                  onChange={(e) => setModelo(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label htmlFor="anio" className="text-xs">
                  Año
                </Label>
                <Input
                  id="anio"
                  type="number"
                  placeholder="2021"
                  value={anio}
                  onChange={(e) => setAnio(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="km" className="text-xs">
                  Kilometraje
                </Label>
                <Input
                  id="km"
                  type="number"
                  placeholder="84500"
                  value={kilometraje}
                  onChange={(e) => setKilometraje(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="color" className="text-xs">
                  Color
                </Label>
                <Input
                  id="color"
                  placeholder="Gris"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                />
              </div>
            </div>

            <FuelCombustibleSection
              tipoCombustible={tipoCombustible}
              onTipoCombustibleChange={setTipoCombustible}
              nivelCombustible={nivelCombustible}
              onNivelCombustibleChange={setNivelCombustible}
            />
          </CardContent>
        </Card>
      </div>
      </div>
      )}

      {/* Inspección General + Diagrama de Golpes */}
      {showStep(1) && (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* INSPECCIÓN GENERAL */}
        <Card className="taller-soft-panel taller-ficha-card overflow-hidden border shadow-none">
          <CardHeader className="border-b border-border bg-muted/20 px-5 py-3.5 flex flex-row items-center justify-between">
            <CardTitle className="text-xs font-bold uppercase tracking-wider flex items-center gap-2">
              <ClipboardCheck className="size-4 text-primary" />
              Inspección General del Vehículo
            </CardTitle>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleMarcarTodoOk}
              className="h-7 px-2.5 text-[11px] text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 gap-1 print:hidden"
            >
              <CheckCircle2 className="size-3.5" />
              Todo OK
            </Button>
          </CardHeader>
          <CardContent className="p-0 divide-y divide-border/70">
            {INSPECCION_ITEMS.map((item) => {
              const val = inspeccion[item.key] ?? "OK";
              const Icon = item.icon;
              return (
                <div
                  key={item.key}
                  className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs hover:bg-muted/20 transition-colors"
                >
                  <span className="font-medium text-foreground flex items-center gap-2.5 min-w-0">
                    <span className="size-7 rounded-lg bg-muted/60 border border-border/70 flex items-center justify-center shrink-0 text-muted-foreground">
                      <Icon className="size-3.5" />
                    </span>
                    <span className="truncate">{item.label}</span>
                  </span>
                  <span className="hidden print:inline print-val uppercase">
                    {val === "NO_OK" ? "NO OK" : val.replace("_", "/")}
                  </span>
                  <div className="flex items-center gap-1 shrink-0 print:hidden">
                    {(
                      [
                        { v: "OK", label: "OK", active: "bg-emerald-600 text-white border-emerald-600" },
                        { v: "NO_OK", label: "NO OK", active: "bg-rose-600 text-white border-rose-600" },
                        { v: "N_A", label: "N/A", active: "bg-slate-600 text-white border-slate-600" },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.v}
                        type="button"
                        onClick={() =>
                          setInspeccion((prev) => ({
                            ...prev,
                            [item.key]: opt.v,
                          }))
                        }
                        className={cn(
                          "px-2 py-1 rounded-md text-[10.5px] font-bold border transition-colors cursor-pointer",
                          val === opt.v
                            ? opt.active
                            : "bg-background text-muted-foreground border-border hover:text-foreground",
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        {/* DIAGRAMA DE GOLPES Y RAYONES */}
        <Card className="taller-soft-panel taller-ficha-card overflow-hidden border shadow-none">
          <CardHeader className="border-b border-border bg-muted/20 px-5 py-3.5">
            <CardTitle className="text-xs font-bold uppercase tracking-wider flex items-center gap-2">
              <CarFront className="size-4 text-primary" />
              Marque Golpes, Rayones o Detalles
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <VehicleDamageDiagram danos={danos} onChange={setDanos} />
          </CardContent>
        </Card>
      </div>
      )}

      <div className="hidden print:block">
        <ChecklistPrintSummary
          numeroOrden={initialData?.numeroOrden}
          clienteNombre={clienteNombre}
          clienteTelefono={clienteTelefono}
          asesorServicio={asesorServicio}
          placa={placa}
          marca={marca}
          modelo={modelo}
          anio={anio}
          kilometraje={kilometraje}
          color={color}
          tipoCombustible={tipoCombustible}
          nivelCombustible={nivelCombustible}
          motivoIngreso={motivoIngreso}
          observacionesAsesor={observacionesAsesor}
          accesorios={accesorios}
          fechaCita={fechaCita ? new Date(fechaCita).toISOString() : undefined}
          fechaIngreso={
            fechaIngreso ? new Date(fechaIngreso).toISOString() : undefined
          }
          firmaCliente={firmaCliente}
          firmaAsesor={firmaAsesor}
        />
        <table className="print-check-table mb-4">
          <thead>
            <tr>
              <th colSpan={3}>Inspección general — {placa || "VEHÍCULO"}</th>
            </tr>
            <tr>
              <th>Punto</th>
              <th>Estado</th>
              <th>Cliente</th>
            </tr>
          </thead>
          <tbody>
            {INSPECCION_ITEMS.map((item) => {
              const val = inspeccion[item.key] ?? "OK";
              return (
                <tr key={item.key}>
                  <td>{item.label}</td>
                  <td>{val === "NO_OK" ? "NO OK" : val.replace("_", "/")}</td>
                  <td>{clienteNombre}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <VehicleDamagePrintSheet danos={danos} />
        <ChecklistPrintExtras lineas={initialData?.lineas} />
        {initialData?.id && initialData.fotos && initialData.fotos.length > 0 ? (
          <ChecklistPrintFotos ordenId={initialData.id} fotos={initialData.fotos} />
        ) : null}
      </div>

      {showStep(2) && (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="taller-soft-panel taller-ficha-card overflow-hidden border shadow-none">
          <CardHeader className="border-b border-border bg-muted/20 px-5 py-3.5">
            <CardTitle className="text-xs font-bold uppercase tracking-wider flex items-center gap-2">
              <PackageCheck className="size-4 text-primary" />
              Accesorios / Equipamiento
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 space-y-3">
            <div className="space-y-2">
              {ACCESORIOS_ITEMS.map((item) => {
                const checked = Boolean(accesorios[item.key]);
                return (
                  <div
                    key={item.key}
                    className="flex items-center justify-between rounded-lg border border-border/80 bg-muted/20 px-3 py-2 text-xs"
                  >
                    <span className="font-medium text-foreground">
                      {item.label}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          setAccesorios((prev) => ({
                            ...prev,
                            [item.key]: true,
                          }))
                        }
                        className={cn(
                          "px-2 py-0.5 rounded text-[10.5px] font-bold border cursor-pointer",
                          checked
                            ? "bg-emerald-600 text-white border-emerald-600"
                            : "bg-background text-muted-foreground border-border",
                        )}
                      >
                        Sí
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setAccesorios((prev) => ({
                            ...prev,
                            [item.key]: false,
                          }))
                        }
                        className={cn(
                          "px-2 py-0.5 rounded text-[10.5px] font-bold border cursor-pointer",
                          !checked
                            ? "bg-slate-600 text-white border-slate-600"
                            : "bg-background text-muted-foreground border-border",
                        )}
                      >
                        No
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="space-y-1 pt-1">
              <Label htmlFor="acc-otros" className="text-xs">
                Otros accesorios
              </Label>
              <Input
                id="acc-otros"
                placeholder="Ej. Cargador USB, adaptador de tuerca de seguridad…"
                value={
                  typeof accesorios.otros === "string" ? accesorios.otros : ""
                }
                onChange={(e) =>
                  setAccesorios((prev) => ({ ...prev, otros: e.target.value }))
                }
              />
            </div>
          </CardContent>
        </Card>

        <Card className="taller-soft-panel taller-ficha-card overflow-hidden border shadow-none">
          <CardHeader className="border-b border-border bg-muted/20 px-5 py-3.5">
            <CardTitle className="text-xs font-bold uppercase tracking-wider flex items-center gap-2">
              <ShieldCheck className="size-4 text-primary" />
              Observaciones del Asesor
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 space-y-3">
            <Textarea
              rows={7}
              placeholder="Anota hallazgos adicionales, pertenencias dentro del vehículo, ruidos reportados o condiciones especiales de entrega…"
              value={observacionesAsesor}
              onChange={(e) => setObservacionesAsesor(e.target.value)}
            />
          </CardContent>
        </Card>
      </div>
      )}

      {(useWizard ? showStep(3) : Boolean(isEdit && initialData?.id)) && (
        <div className="space-y-5 print:hidden">
          {initialData?.id ? (
            <>
              <OrdenLineasSection
                ordenId={initialData.id}
                initialLineas={initialData.lineas}
              />
              <OrdenFotosSection
                ordenId={initialData.id}
                initialFotos={initialData.fotos}
              />
            </>
          ) : (
            <Card className="taller-soft-panel border-0 shadow-none">
              <CardContent className="p-5 text-sm text-muted-foreground">
                Guarda la ficha una vez (cliente y vehículo) para agregar repuestos
                del catálogo y fotos de recepción.
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Autorización y Firmas */}
      {showStep(4) && (
        <Card className="taller-soft-panel taller-ficha-card overflow-hidden border shadow-none">
        <CardContent className="p-5 space-y-4">
          <div className="rounded-xl border border-border bg-muted/30 p-3.5 text-center text-xs text-muted-foreground leading-relaxed">
            Declaro que los datos del vehículo y los accesorios anotados en este documento son correctos.
            <br />
            El vehículo ingresa al taller bajo mi autorización para la revisión y reparación solicitada.
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <SignaturePad
              label="Firma del Cliente"
              signerName={clienteNombre}
              value={firmaCliente}
              onChange={setFirmaCliente}
            />
            <SignaturePad
              label="Firma del Asesor de Servicio"
              signerName={asesorServicio}
              value={firmaAsesor}
              onChange={setFirmaAsesor}
            />
          </div>
        </CardContent>
      </Card>
      )}

      {/* Barra inferior fija de acciones */}
      {useWizard && (
        <div className="taller-ficha-dock sticky bottom-3 z-10 flex items-center justify-between gap-3 rounded-xl border border-border bg-card/95 px-3 py-2 shadow-lg backdrop-blur-xl print:hidden sm:hidden">
          <span className="text-[11px] font-mono font-bold text-foreground">
            {placa || "Sin placa"}
          </span>
          {wizardStep < 4 ? (
            <Button
              type="button"
              size="sm"
              className="h-8 text-xs"
              disabled={wizardStep === 0 && !wizardStep0Ok}
              onClick={() => {
                if (wizardStep === 0 && !wizardStep0Ok) {
                  toast.error("Completa cliente, vehículo y fecha de cita o ingreso.");
                  return;
                }
                setWizardStep((s) => Math.min(4, s + 1));
              }}
            >
              Siguiente paso
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              className="h-8 text-xs font-semibold"
              disabled={saveMutation.isPending}
              onClick={() => saveMutation.mutate()}
            >
              Guardar ficha
            </Button>
          )}
        </div>
      )}

      <OrdenCierreModal
        open={cierreOpen}
        onOpenChange={setCierreOpen}
        targetEstado={cierreTarget}
        initialFechaTermino={
          fechaTermino
            ? new Date(fechaTermino).toISOString()
            : initialData?.fechaTermino ?? undefined
        }
        initialTrabajo={trabajoRealizado}
        firmaClientePresent={Boolean(firmaCliente?.trim())}
        onConfirm={handleCierreConfirm}
      />
    </div>
  );
}
