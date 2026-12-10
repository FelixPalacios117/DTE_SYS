import { useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createProducto, fetchProductos } from "@/lib/api/productos";
import type { Producto, ProductoVariante, TipoItem } from "@/lib/api/types";
import { MARCAS_VEHICULOS } from "@/lib/catalogs/vehiculos";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  Calculator,
  CarFront,
  Check,
  Copy,
  Package,
  Plus,
  Receipt,
  RotateCcw,
  Save,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  TrendingUp,
  Wrench,
  X,
} from "lucide-react";

type ModoCalculadora = "CATALOGO" | "COSTOS";
type ModoManoObra = "FIJA" | "HORAS";
type ModoMargen = "SOBRE_COSTO" | "SOBRE_VENTA";
type FiltroCatalogo = "TODOS" | "2" | "1";

type LineaCatalogoCalc = {
  uid: string;
  productoId: string;
  codigo: string | null;
  nombre: string;
  tipoItem: TipoItem;
  uniMedida: string;
  tributos: string[];
  variantes: ProductoVariante[];
  varianteId: string; // "" = precio base, o id/etiqueta de variante
  aplicarVariacionVehiculo: boolean;
  cantidad: string;
  precioBase: string;
  costoInterno: string;
};

type VariacionTipo = "PCT" | "USD";

type VariacionItemConfig = {
  id: string;
  label: string;
  tipo: VariacionTipo;
  valor: number;
};

type VariacionConfig = {
  vehiculos: VariacionItemConfig[];
  cajas: VariacionItemConfig[];
};

const VARIACION_STORAGE_KEY = "proexpress.calc.variaciones.v1";

const DEFAULT_VARIACION_CONFIG: VariacionConfig = {
  vehiculos: [
    { id: "sedan", label: "Sedán / Compacto", tipo: "PCT", valor: 0 },
    { id: "suv", label: "Camioneta / SUV", tipo: "PCT", valor: 15 },
    { id: "pickup", label: "Pick-up / 4x4 / Diésel", tipo: "PCT", valor: 25 },
    { id: "premium", label: "Europeo / Alta gama", tipo: "PCT", valor: 35 },
  ],
  cajas: [
    { id: "ninguna", label: "Estándar / Sin recargo", tipo: "PCT", valor: 0 },
    { id: "mecanica", label: "Caja mecánica", tipo: "PCT", valor: 0 },
    { id: "automatica", label: "Caja automática / CVT", tipo: "PCT", valor: 12 },
    { id: "dsg", label: "DSG / Doble embrague / 4x4", tipo: "PCT", valor: 20 },
  ],
};

function formatVariacionBadge(item: VariacionItemConfig): string {
  if (item.valor === 0) return "base";
  return item.tipo === "USD" ? `+$${item.valor.toFixed(2)}` : `+${item.valor}%`;
}

function loadVariacionConfig(): VariacionConfig {
  try {
    const raw = localStorage.getItem(VARIACION_STORAGE_KEY);
    if (!raw) return DEFAULT_VARIACION_CONFIG;
    const parsed = JSON.parse(raw) as {
      vehiculos?: Array<Partial<VariacionItemConfig> & { extraPct?: number }>;
      cajas?: Array<Partial<VariacionItemConfig> & { extraPct?: number }>;
    };
    const mergeList = (
      defaults: VariacionItemConfig[],
      saved?: Array<Partial<VariacionItemConfig> & { extraPct?: number }>,
    ) =>
      defaults.map((def) => {
        const match = saved?.find((s) => s.id === def.id);
        if (!match) return def;
        const tipo: VariacionTipo = match.tipo === "USD" ? "USD" : "PCT";
        const rawVal =
          match.valor !== undefined ? Number(match.valor) : Number(match.extraPct);
        const maxVal = tipo === "USD" ? 5000 : 300;
        return {
          ...def,
          tipo,
          valor:
            Number.isFinite(rawVal) && rawVal >= 0 && rawVal <= maxVal
              ? rawVal
              : def.valor,
        };
      });
    return {
      vehiculos: mergeList(DEFAULT_VARIACION_CONFIG.vehiculos, parsed.vehiculos),
      cajas: mergeList(DEFAULT_VARIACION_CONFIG.cajas, parsed.cajas),
    };
  } catch {
    return DEFAULT_VARIACION_CONFIG;
  }
}

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
});

function num(val: string): number {
  const n = parseFloat((val || "").replace(/[$ ,]/g, ""));
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

function getVariantKey(v: ProductoVariante, idx: number): string {
  return v.id || `${v.etiqueta}-${idx}`;
}

export default function CalculadoraPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const nextUidRef = useRef(1);

  const { data: productos = [], isLoading: loadingCatalogo } = useQuery({
    queryKey: ["productos"],
    queryFn: () => fetchProductos(),
  });

  // Modo principal de cálculo
  const [modoCalc, setModoCalc] = useState<ModoCalculadora>("CATALOGO");

  // Variación por vehículo y caja (aplica en ambos modos)
  const [variacionConfig, setVariacionConfig] = useState<VariacionConfig>(() =>
    loadVariacionConfig(),
  );
  const [configOpen, setConfigOpen] = useState(false);
  const [draftConfig, setDraftConfig] = useState<VariacionConfig>(
    DEFAULT_VARIACION_CONFIG,
  );
  const [marca, setMarca] = useState("");
  const [vehiculoId, setVehiculoId] = useState<string>("sedan");
  const [cajaId, setCajaId] = useState<string>("ninguna");
  const [ajusteExtraTipo, setAjusteExtraTipo] = useState<VariacionTipo>("PCT");
  const [ajusteExtraValor, setAjusteExtraValor] = useState("0");
  const [aplicarVarServicios, setAplicarVarServicios] = useState(true);
  const [aplicarVarRepuestos, setAplicarVarRepuestos] = useState(false);

  // Estado para Modo CATALOGO
  const [filtroCatalogo, setFiltroCatalogo] = useState<FiltroCatalogo>("TODOS");
  const [searchCatalogo, setSearchCatalogo] = useState("");
  const [lineas, setLineas] = useState<LineaCatalogoCalc[]>([]);
  const [gastosExtraCatalogo, setGastosExtraCatalogo] = useState("");
  const [nombreCombo, setNombreCombo] = useState("");

  // Estado para Modo COSTOS (cálculo libre desde costos + margen)
  const [selectedProdId, setSelectedProdId] = useState("");
  const [nombreTrabajo, setNombreTrabajo] = useState("");
  const [tipoItem, setTipoItem] = useState<TipoItem>("2");
  const [costoRepuestos, setCostoRepuestos] = useState("");
  const [modoManoObra, setModoManoObra] = useState<ModoManoObra>("FIJA");
  const [manoObraFija, setManoObraFija] = useState("");
  const [horasTrabajo, setHorasTrabajo] = useState("1");
  const [tarifaHora, setTarifaHora] = useState("20");
  const [gastosOperativos, setGastosOperativos] = useState("");
  const [modoMargen, setModoMargen] = useState<ModoMargen>("SOBRE_COSTO");
  const [margenPct, setMargenPct] = useState("35");

  // Descuento e IVA compartidos
  const [descuentoPct, setDescuentoPct] = useState("0");
  const [aplicaIva, setAplicaIva] = useState(true);
  const [copiedQuote, setCopiedQuote] = useState(false);

  const saveCatalogoMutation = useMutation({
    mutationFn: createProducto,
    onSuccess: (created) => {
      toast.success(
        `Guardado en Inventario y Servicios (${created.nombre || created.descripcion})`,
      );
      queryClient.invalidateQueries({ queryKey: ["productos"] });
    },
    onError: (err: unknown) => {
      toast.error(
        err instanceof Error ? err.message : "No se pudo guardar en catálogo",
      );
    },
  });

  // Factor (%) y recargo fijo ($) por vehículo + caja + ajuste opcional
  const { multiplicadorComplejidad, recargoFijoUsd } = useMemo(() => {
    const veh = variacionConfig.vehiculos.find((v) => v.id === vehiculoId);
    const caja = variacionConfig.cajas.find((c) => c.id === cajaId);
    const extraNum = Math.min(
      ajusteExtraTipo === "USD" ? 5000 : 200,
      Math.max(0, num(ajusteExtraValor)),
    );

    const vehPct = veh?.tipo === "PCT" ? veh.valor : 0;
    const cajaPct = caja?.tipo === "PCT" ? caja.valor : 0;
    const ajustePct = ajusteExtraTipo === "PCT" ? extraNum : 0;

    const vehUsd = veh?.tipo === "USD" ? veh.valor : 0;
    const cajaUsd = caja?.tipo === "USD" ? caja.valor : 0;
    const ajusteUsd = ajusteExtraTipo === "USD" ? extraNum : 0;

    return {
      multiplicadorComplejidad:
        (1 + vehPct / 100) * (1 + cajaPct / 100) * (1 + ajustePct / 100),
      recargoFijoUsd: vehUsd + cajaUsd + ajusteUsd,
    };
  }, [variacionConfig, vehiculoId, cajaId, ajusteExtraTipo, ajusteExtraValor]);

  const openConfigDialog = () => {
    setDraftConfig({
      vehiculos: variacionConfig.vehiculos.map((v) => ({ ...v })),
      cajas: variacionConfig.cajas.map((c) => ({ ...c })),
    });
    setConfigOpen(true);
  };

  const handleSaveConfig = () => {
    setVariacionConfig(draftConfig);
    try {
      localStorage.setItem(VARIACION_STORAGE_KEY, JSON.stringify(draftConfig));
    } catch {
      // Ignorar si storage está bloqueado
    }
    setConfigOpen(false);
    toast.success("Porcentajes de variación guardados");
  };

  const handleRestoreDefaults = () => {
    setDraftConfig({
      vehiculos: DEFAULT_VARIACION_CONFIG.vehiculos.map((v) => ({ ...v })),
      cajas: DEFAULT_VARIACION_CONFIG.cajas.map((c) => ({ ...c })),
    });
  };

  // Catálogo filtrado para el selector
  const conteoCatalogo = useMemo(() => {
    let servicios = 0;
    let repuestos = 0;
    for (const p of productos) {
      if (p.tipoItem === "2") servicios++;
      else if (p.tipoItem === "1") repuestos++;
    }
    return { total: productos.length, servicios, repuestos };
  }, [productos]);

  const productosFiltrados = useMemo(() => {
    const q = searchCatalogo.trim().toLowerCase();
    return productos.filter((p) => {
      if (filtroCatalogo !== "TODOS" && p.tipoItem !== filtroCatalogo) {
        return false;
      }
      if (!q) return true;
      const inNombre = (p.nombre || "").toLowerCase().includes(q);
      const inDesc = (p.descripcion || "").toLowerCase().includes(q);
      const inCodigo = (p.codigo || "").toLowerCase().includes(q);
      const inVariantes = (p.variantes || []).some(
        (v) =>
          v.etiqueta.toLowerCase().includes(q) ||
          (v.marcasCompatibles || []).some((m) => m.toLowerCase().includes(q)),
      );
      return inNombre || inDesc || inCodigo || inVariantes;
    });
  }, [productos, filtroCatalogo, searchCatalogo]);

  const handleAgregarDelCatalogo = (
    prod: Producto,
    variante?: ProductoVariante,
    varianteIdx?: number,
  ) => {
    // Si ya existe la misma línea (mismo producto + misma variante), incrementamos cantidad
    const varKey =
      variante && typeof varianteIdx === "number"
        ? getVariantKey(variante, varianteIdx)
        : "";
    const existingIdx = lineas.findIndex(
      (l) => l.productoId === prod.id && l.varianteId === varKey,
    );
    if (existingIdx >= 0) {
      setLineas((prev) =>
        prev.map((l, idx) =>
          idx === existingIdx
            ? { ...l, cantidad: String((num(l.cantidad) || 1) + 1) }
            : l,
        ),
      );
      toast.success(`Cantidad aumentada: ${prod.nombre || prod.descripcion}`);
      return;
    }

    // Si no se especificó variante pero hay marca seleccionada y el producto tiene variante compatible, la sugerimos
    let chosenVarKey = varKey;
    let chosenPrice = variante ? variante.precioUni : Number(prod.precioUni || 0);
    if (!variante && marca && prod.variantes?.length) {
      const idxMatch = prod.variantes.findIndex((v) =>
        (v.marcasCompatibles || []).some(
          (m) => m.toLowerCase() === marca.toLowerCase(),
        ),
      );
      if (idxMatch >= 0) {
        const matched = prod.variantes[idxMatch];
        chosenVarKey = getVariantKey(matched, idxMatch);
        chosenPrice = Number(matched.precioUni || 0);
      }
    }

    const isServicio = prod.tipoItem === "2";
    const aplicarVarDefault =
      chosenVarKey !== ""
        ? false // Si ya eligió una variante específica del catálogo, no duplicar multiplicador por defecto
        : isServicio
          ? aplicarVarServicios
          : aplicarVarRepuestos;

    const nueva: LineaCatalogoCalc = {
      uid: `${prod.id}-${nextUidRef.current++}`,
      productoId: prod.id,
      codigo: prod.codigo ?? null,
      nombre: prod.nombre || prod.descripcion,
      tipoItem: prod.tipoItem,
      uniMedida: prod.uniMedida || (isServicio ? "99" : "59"),
      tributos: prod.tributos?.length ? prod.tributos : ["20"],
      variantes: prod.variantes || [],
      varianteId: chosenVarKey,
      aplicarVariacionVehiculo: aplicarVarDefault,
      cantidad: "1",
      precioBase: chosenPrice > 0 ? chosenPrice.toFixed(2) : "0.00",
      costoInterno:
        prod.costoCompra != null && Number(prod.costoCompra) > 0
          ? Number(prod.costoCompra).toFixed(2)
          : "",
    };
    setLineas((prev) => [...prev, nueva]);
  };

  const handleUpdateLinea = (
    uid: string,
    patch: Partial<LineaCatalogoCalc>,
  ) => {
    setLineas((prev) =>
      prev.map((l) => (l.uid === uid ? { ...l, ...patch } : l)),
    );
  };

  const handleChangeVarianteLinea = (uid: string, newVarKey: string) => {
    setLineas((prev) =>
      prev.map((l) => {
        if (l.uid !== uid) return l;
        if (!newVarKey) {
          const orig = productos.find((p) => p.id === l.productoId);
          return {
            ...l,
            varianteId: "",
            precioBase: Number(orig?.precioUni || 0).toFixed(2),
            aplicarVariacionVehiculo:
              l.tipoItem === "2" ? aplicarVarServicios : aplicarVarRepuestos,
          };
        }
        const idx = l.variantes.findIndex(
          (v, i) => getVariantKey(v, i) === newVarKey,
        );
        const found = idx >= 0 ? l.variantes[idx] : undefined;
        return {
          ...l,
          varianteId: newVarKey,
          precioBase: found ? Number(found.precioUni || 0).toFixed(2) : l.precioBase,
          aplicarVariacionVehiculo: false,
        };
      }),
    );
  };

  const handleRemoveLinea = (uid: string) => {
    setLineas((prev) => prev.filter((l) => l.uid !== uid));
  };

  const handleSelectCatalogoLibre = (id: string) => {
    setSelectedProdId(id);
    if (!id) return;
    const prod = productos.find((p) => p.id === id);
    if (!prod) return;
    setNombreTrabajo(prod.nombre || prod.descripcion);
    setTipoItem(prod.tipoItem);
    const base = Number(prod.precioUni || 0);
    const costo =
      prod.costoCompra != null && Number(prod.costoCompra) > 0
        ? Number(prod.costoCompra)
        : base;
    if (prod.tipoItem === "1") {
      setCostoRepuestos(costo > 0 ? costo.toFixed(2) : "");
      setManoObraFija("");
    } else {
      setManoObraFija(base > 0 ? base.toFixed(2) : "");
      setCostoRepuestos("");
    }
  };

  const handleReset = () => {
    setMarca("");
    setVehiculoId("sedan");
    setCajaId("ninguna");
    setAjusteExtraTipo("PCT");
    setAjusteExtraValor("0");
    setAplicarVarServicios(true);
    setAplicarVarRepuestos(false);
    setLineas([]);
    setGastosExtraCatalogo("");
    setNombreCombo("");
    setSearchCatalogo("");
    setSelectedProdId("");
    setNombreTrabajo("");
    setTipoItem("2");
    setCostoRepuestos("");
    setModoManoObra("FIJA");
    setManoObraFija("");
    setHorasTrabajo("1");
    setTarifaHora("20");
    setGastosOperativos("");
    setModoMargen("SOBRE_COSTO");
    setMargenPct("35");
    setDescuentoPct("0");
    setAplicaIva(true);
  };

  // Cálculo unificado para ambos modos
  const calc = useMemo(() => {
    const descInput = Math.min(80, Math.max(0, num(descuentoPct)));

    if (modoCalc === "CATALOGO") {
      let subtotalBrutoServicios = 0;
      let subtotalBrutoRepuestos = 0;
      let costoRepuestosTotal = 0;
      let costoManoTotal = 0;

      const lineasCalculadas = lineas.map((l) => {
        const cant = Math.max(0, num(l.cantidad));
        const base = num(l.precioBase);
        const factor = l.aplicarVariacionVehiculo
          ? multiplicadorComplejidad
          : 1;
        const precioUnitAjustado = base * factor;
        const subtotalLinea = precioUnitAjustado * cant;
        const costoLinea = num(l.costoInterno) * cant;

        if (l.tipoItem === "1") {
          subtotalBrutoRepuestos += subtotalLinea;
          costoRepuestosTotal += costoLinea;
        } else {
          subtotalBrutoServicios += subtotalLinea;
          costoManoTotal += costoLinea;
        }

        const varLabel =
          l.varianteId !== ""
            ? l.variantes.find((v, i) => getVariantKey(v, i) === l.varianteId)
              ?.etiqueta
            : undefined;

        return {
          ...l,
          cant,
          factor,
          precioUnitAjustado,
          subtotalLinea,
          costoLinea,
          varLabel,
        };
      });

      const gastos = num(gastosExtraCatalogo);
      const precioListaSinIva =
        subtotalBrutoServicios + subtotalBrutoRepuestos + recargoFijoUsd;
      const montoDescuento = precioListaSinIva * (descInput / 100);
      const precioFinalSinIva = Math.max(0, precioListaSinIva - montoDescuento);
      const montoIva = aplicaIva ? precioFinalSinIva * 0.13 : 0;
      const precioFinalConIva = precioFinalSinIva + montoIva;

      const costoTotal = costoRepuestosTotal + costoManoTotal + gastos;
      const utilidadNeta = precioFinalSinIva - costoTotal;
      const margenRealSobreVenta =
        precioFinalSinIva > 0 ? (utilidadNeta / precioFinalSinIva) * 100 : 0;

      const baseDist = Math.max(precioFinalSinIva, costoTotal, 0.01);
      const pctRepuestos = Math.min(100, (costoRepuestosTotal / baseDist) * 100);
      const pctManoYGastos = Math.min(
        100 - pctRepuestos,
        ((costoManoTotal + gastos) / baseDist) * 100,
      );
      const pctUtilidad =
        utilidadNeta > 0
          ? Math.max(0, 100 - pctRepuestos - pctManoYGastos)
          : 0;

      return {
        lineasCalculadas,
        repuestos: costoRepuestosTotal,
        manoAjustada: costoManoTotal,
        gastos,
        costoTotal,
        precioListaSinIva,
        montoDescuento,
        precioFinalSinIva,
        montoIva,
        precioFinalConIva,
        utilidadNeta,
        margenRealSobreVenta,
        pctRepuestos,
        pctManoYGastos,
        pctUtilidad,
        descInput,
      };
    }

    // Modo COSTOS (Costos + Margen)
    const repuestos = num(costoRepuestos);
    const manoBase =
      modoManoObra === "FIJA"
        ? num(manoObraFija)
        : num(horasTrabajo) * num(tarifaHora);
    const gastos = num(gastosOperativos);
    const manoAjustada = manoBase * multiplicadorComplejidad + recargoFijoUsd;
    const costoTotal = repuestos + manoAjustada + gastos;

    const margenInput = Math.min(95, Math.max(0, num(margenPct)));
    let precioListaSinIva = 0;
    if (modoMargen === "SOBRE_COSTO") {
      precioListaSinIva = costoTotal * (1 + margenInput / 100);
    } else {
      const denom = 1 - margenInput / 100;
      precioListaSinIva = denom > 0 ? costoTotal / denom : costoTotal;
    }

    const montoDescuento = precioListaSinIva * (descInput / 100);
    const precioFinalSinIva = Math.max(0, precioListaSinIva - montoDescuento);
    const montoIva = aplicaIva ? precioFinalSinIva * 0.13 : 0;
    const precioFinalConIva = precioFinalSinIva + montoIva;

    const utilidadNeta = precioFinalSinIva - costoTotal;
    const margenRealSobreVenta =
      precioFinalSinIva > 0 ? (utilidadNeta / precioFinalSinIva) * 100 : 0;

    const baseDist = Math.max(precioFinalSinIva, costoTotal, 0.01);
    const pctRepuestos = Math.min(100, (repuestos / baseDist) * 100);
    const pctManoYGastos = Math.min(
      100 - pctRepuestos,
      ((manoAjustada + gastos) / baseDist) * 100,
    );
    const pctUtilidad =
      utilidadNeta > 0
        ? Math.max(0, 100 - pctRepuestos - pctManoYGastos)
        : 0;

    return {
      lineasCalculadas: [],
      repuestos,
      manoAjustada,
      gastos,
      costoTotal,
      precioListaSinIva,
      montoDescuento,
      precioFinalSinIva,
      montoIva,
      precioFinalConIva,
      utilidadNeta,
      margenRealSobreVenta,
      pctRepuestos,
      pctManoYGastos,
      pctUtilidad,
      descInput,
    };
  }, [
    modoCalc,
    lineas,
    gastosExtraCatalogo,
    multiplicadorComplejidad,
    costoRepuestos,
    modoManoObra,
    manoObraFija,
    horasTrabajo,
    tarifaHora,
    gastosOperativos,
    modoMargen,
    margenPct,
    descuentoPct,
    aplicaIva,
    recargoFijoUsd,
  ]);

  const vehiculoContextoTexto = useMemo(() => {
    const vehLabel = variacionConfig.vehiculos.find(
      (v) => v.id === vehiculoId,
    )?.label;
    const cajaLabel =
      cajaId !== "ninguna"
        ? variacionConfig.cajas.find((c) => c.id === cajaId)?.label
        : null;
    return [marca || null, vehLabel, cajaLabel].filter(Boolean).join(" · ");
  }, [variacionConfig, marca, vehiculoId, cajaId]);

  const buildConceptoFinal = () => {
    if (modoCalc === "CATALOGO") {
      const base =
        nombreCombo.trim() ||
        (calc.lineasCalculadas.length === 1
          ? calc.lineasCalculadas[0].nombre
          : `Paquete taller (${calc.lineasCalculadas.length} ítems)`);
      return vehiculoContextoTexto
        ? `${base} (${vehiculoContextoTexto})`
        : base;
    }
    const base = nombreTrabajo.trim() || "Servicio / Trabajo de taller";
    return vehiculoContextoTexto
      ? `${base} (${vehiculoContextoTexto})`
      : base;
  };

  const handleCopyQuote = () => {
    if (calc.precioFinalSinIva <= 0) {
      toast.warning("Agrega ítems o costos para calcular la cotización");
      return;
    }
    const linesText: string[] = [`Cotización Pro Express`];
    if (vehiculoContextoTexto) {
      linesText.push(`Vehículo: ${vehiculoContextoTexto}`);
    }
    if (modoCalc === "CATALOGO" && calc.lineasCalculadas.length > 0) {
      linesText.push(`Detalle:`);
      for (const l of calc.lineasCalculadas) {
        const varTxt = l.varLabel ? ` [${l.varLabel}]` : "";
        linesText.push(
          `• ${l.cant}x ${l.nombre}${varTxt}: ${usd.format(l.subtotalLinea)}`,
        );
      }
      if (recargoFijoUsd > 0) {
        linesText.push(
          `• Recargo vehículo / transmisión: ${usd.format(recargoFijoUsd)}`,
        );
      }
    } else {
      linesText.push(`Concepto: ${buildConceptoFinal()}`);
    }
    if (calc.montoDescuento > 0) {
      linesText.push(
        `Descuento (${calc.descInput}%): -${usd.format(calc.montoDescuento)}`,
      );
    }
    linesText.push(`Subtotal: ${usd.format(calc.precioFinalSinIva)}`);
    linesText.push(
      aplicaIva ? `IVA (13%): ${usd.format(calc.montoIva)}` : `Exento de IVA`,
    );
    linesText.push(`Total a pagar: ${usd.format(calc.precioFinalConIva)}`);

    navigator.clipboard.writeText(linesText.join("\n"));
    setCopiedQuote(true);
    toast.success("Cotización copiada al portapapeles");
    setTimeout(() => setCopiedQuote(false), 1800);
  };

  const handleFacturar = () => {
    if (calc.precioFinalSinIva <= 0) {
      toast.warning("Calcula un precio mayor a $0.00 antes de facturar");
      return;
    }

    if (modoCalc === "CATALOGO" && calc.lineasCalculadas.length > 0) {
      const prefillItems = calc.lineasCalculadas
        .filter((l) => l.cant > 0 && l.precioUnitAjustado >= 0)
        .map((l) => {
          const extras = [
            l.varLabel || null,
            l.aplicarVariacionVehiculo && vehiculoContextoTexto
              ? vehiculoContextoTexto
              : null,
          ].filter(Boolean);
          const descCompleta =
            extras.length > 0 ? `${l.nombre} (${extras.join(" · ")})` : l.nombre;
          const montoDescu = Number(
            ((l.subtotalLinea * calc.descInput) / 100).toFixed(2),
          );
          return {
            id: l.productoId,
            codigo: l.codigo,
            nombre: descCompleta,
            descripcion: descCompleta,
            tipoItem: l.tipoItem,
            precioUni: Number(l.precioUnitAjustado.toFixed(2)),
            uniMedida: l.uniMedida,
            tributos: aplicaIva ? ["20"] : [],
            cantidad: l.cant,
            montoDescu,
          };
        });
      if (recargoFijoUsd > 0) {
        const recargoDesc = vehiculoContextoTexto
          ? `Recargo vehículo / transmisión (${vehiculoContextoTexto})`
          : "Recargo vehículo / transmisión";
        prefillItems.push({
          id: `recargo-veh-${Date.now()}`,
          codigo: null,
          nombre: recargoDesc,
          descripcion: recargoDesc,
          tipoItem: "2",
          precioUni: Number(recargoFijoUsd.toFixed(2)),
          uniMedida: "99",
          tributos: aplicaIva ? ["20"] : [],
          cantidad: 1,
          montoDescu: Number(((recargoFijoUsd * calc.descInput) / 100).toFixed(2)),
        });
      }
      navigate("/facturas/nueva", { state: { prefillItems } });
      return;
    }

    const selectedProd = productos.find((p) => p.id === selectedProdId);
    const prefillProducto: Producto = {
      id: selectedProdId || `calc-${Date.now()}`,
      codigo: selectedProd?.codigo ?? null,
      nombre: buildConceptoFinal(),
      descripcion: buildConceptoFinal(),
      tipoItem,
      precioUni: Number(calc.precioFinalSinIva.toFixed(2)),
      uniMedida: selectedProd?.uniMedida || (tipoItem === "2" ? "99" : "59"),
      tributos: aplicaIva ? ["20"] : [],
    };
    navigate("/facturas/nueva", { state: { prefillProducto } });
  };

  const handleGuardarEnCatalogo = () => {
    const nombreBase =
      modoCalc === "CATALOGO" ? nombreCombo.trim() : nombreTrabajo.trim();
    if (!nombreBase) {
      toast.warning(
        modoCalc === "CATALOGO"
          ? "Escribe un nombre para el paquete antes de guardarlo"
          : "Escribe un nombre para guardar en Inventario y Servicios",
      );
      return;
    }
    if (calc.precioFinalSinIva <= 0) {
      toast.warning("Calcula un precio mayor a $0.00");
      return;
    }
    const concepto = buildConceptoFinal();
    saveCatalogoMutation.mutate({
      codigo: null,
      nombre: concepto,
      descripcion: concepto,
      tipoItem: modoCalc === "CATALOGO" ? "2" : tipoItem,
      precioUni: Number(calc.precioFinalSinIva.toFixed(2)),
      costoCompra:
        calc.costoTotal > 0 ? Number(calc.costoTotal.toFixed(2)) : null,
      uniMedida:
        modoCalc === "CATALOGO" ? "99" : tipoItem === "2" ? "99" : "59",
      tributos: aplicaIva ? ["20"] : [],
    });
  };

  const isRentable = calc.utilidadNeta > 0;
  const isMargenBajo = isRentable && calc.margenRealSobreVenta < 15;
  const sinCostosEnCatalogo =
    modoCalc === "CATALOGO" && calc.costoTotal === 0 && calc.precioFinalSinIva > 0;

  return (
    <div className="taller-shell pb-8">
      {/* Top Bar */}
      <div className="taller-top-bar flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="size-9 shrink-0 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 border border-primary/20 flex items-center justify-center text-primary shadow-sm">
            <Calculator className="size-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-primary/90">
              Gestión · Rentabilidad y Variaciones
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              <h1 className="text-[15px] font-bold text-foreground leading-tight tracking-tight">
                Calculadora de Precios
              </h1>
              <span className="taller-stat-pill taller-stat-pill--primary">
                {conteoCatalogo.servicios} servicios · {conteoCatalogo.repuestos} repuestos
              </span>
              {calc.precioFinalConIva > 0 && (
                <span className="taller-stat-pill taller-stat-pill--emerald font-mono tabular-nums">
                  Cobrar {usd.format(calc.precioFinalConIva)}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="taller-seg-control inline-flex">
            {(
              [
                { id: "CATALOGO", label: "Catálogo + Variaciones" },
                { id: "COSTOS", label: "Libre (Costos + Margen)" },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                data-active={modoCalc === m.id}
                onClick={() => setModoCalc(m.id)}
                className={cn(
                  "rounded-md px-2.5 py-1 text-[11px] font-semibold cursor-pointer",
                  modoCalc !== m.id && "text-muted-foreground hover:text-foreground",
                )}
              >
                {m.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-[11px] font-semibold text-foreground hover:bg-muted cursor-pointer"
          >
            <RotateCcw className="size-3.5" />
            Limpiar
          </button>

          <button
            type="button"
            onClick={handleFacturar}
            className="taller-btn-primary inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-[11px] font-semibold text-primary-foreground hover:bg-primary/92 transition-colors cursor-pointer"
          >
            <Receipt className="size-3.5" />
            Facturar
          </button>
        </div>
      </div>

      {/* Bloque 1: Variación por Marca, Vehículo y Caja (barra superior completa) */}
      <section className="taller-soft-panel p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-foreground/90 flex items-center gap-1.5">
              <CarFront className="size-3.5 text-primary" />
              1. Variación por Vehículo y Transmisión
            </h2>
            {modoCalc === "CATALOGO" && (
              <div className="flex flex-wrap items-center gap-3 text-[11px] border-l border-border/70 pl-3">
                <label className="inline-flex items-center gap-1.5 cursor-pointer select-none text-foreground">
                  <input
                    type="checkbox"
                    checked={aplicarVarServicios}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setAplicarVarServicios(next);
                      setLineas((prev) =>
                        prev.map((l) =>
                          l.tipoItem === "2" && l.varianteId === ""
                            ? { ...l, aplicarVariacionVehiculo: next }
                            : l,
                        ),
                      );
                    }}
                    className="rounded border-border accent-primary"
                  />
                  Aplicar a <strong>Servicios</strong>
                </label>

                <label className="inline-flex items-center gap-1.5 cursor-pointer select-none text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={aplicarVarRepuestos}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setAplicarVarRepuestos(next);
                      setLineas((prev) =>
                        prev.map((l) =>
                          l.tipoItem === "1" && l.varianteId === ""
                            ? { ...l, aplicarVariacionVehiculo: next }
                            : l,
                        ),
                      );
                    }}
                    className="rounded border-border accent-primary"
                  />
                  Aplicar a <strong>Repuestos</strong>
                </label>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="taller-stat-pill font-mono text-[10.5px]">
              {multiplicadorComplejidad > 1 && recargoFijoUsd > 0
                ? `×${multiplicadorComplejidad.toFixed(2)} + ${usd.format(recargoFijoUsd)}`
                : recargoFijoUsd > 0
                  ? `Recargo: +${usd.format(recargoFijoUsd)}`
                  : `Factor: ×${multiplicadorComplejidad.toFixed(2)}`}
            </span>
            <button
              type="button"
              onClick={openConfigDialog}
              className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-[11px] font-semibold text-foreground hover:bg-muted cursor-pointer transition-colors"
            >
              <SlidersHorizontal className="size-3 text-primary" />
              Configurar % / $
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="space-y-1">
                <Label className="text-[11px] font-semibold text-muted-foreground">
                  Marca del vehículo
                </Label>
                <select
                  value={marca}
                  onChange={(e) => setMarca(e.target.value)}
                  className="w-full h-9 rounded-lg border border-[#cfd5e0] dark:border-border/80 bg-white dark:bg-muted/30 px-3 text-xs text-foreground"
                >
                  <option value="">Genérica / Cualquiera</option>
                  {MARCAS_VEHICULOS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <Label className="text-[11px] font-semibold text-muted-foreground">
                  Tipo de vehículo
                </Label>
                <select
                  value={vehiculoId}
                  onChange={(e) => setVehiculoId(e.target.value)}
                  className="w-full h-9 rounded-lg border border-[#cfd5e0] dark:border-border/80 bg-white dark:bg-muted/30 px-3 text-xs text-foreground"
                >
                  {variacionConfig.vehiculos.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label} ({formatVariacionBadge(v)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <Label className="text-[11px] font-semibold text-muted-foreground">
                  Tipo de caja / transmisión
                </Label>
                <select
                  value={cajaId}
                  onChange={(e) => setCajaId(e.target.value)}
                  className="w-full h-9 rounded-lg border border-[#cfd5e0] dark:border-border/80 bg-white dark:bg-muted/30 px-3 text-xs text-foreground"
                >
                  {variacionConfig.cajas.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label} {c.valor > 0 ? `(${formatVariacionBadge(c)})` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <Label className="text-[11px] font-semibold text-muted-foreground">
                  Ajuste extra puntual
                </Label>
                <div className="flex items-center gap-1.5">
                  <div className="inline-flex h-9 rounded-lg border border-[#cfd5e0] dark:border-border/80 bg-muted/40 p-0.5 text-[11px] font-bold shrink-0">
                    {(["PCT", "USD"] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setAjusteExtraTipo(t)}
                        className={cn(
                          "px-2.5 rounded-md cursor-pointer transition-colors",
                          ajusteExtraTipo === t
                            ? "bg-primary text-primary-foreground shadow-xs"
                            : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {t === "PCT" ? "%" : "$"}
                      </button>
                    ))}
                  </div>
                  <Input
                    type="text"
                    inputMode="decimal"
                    placeholder={ajusteExtraTipo === "USD" ? "0.00" : "0"}
                    value={ajusteExtraValor}
                    onFocus={(e) => e.currentTarget.select()}
                    onChange={(e) =>
                      setAjusteExtraValor(e.target.value.replace(/[^0-9.]/g, ""))
                    }
                    className="h-9 text-xs font-mono"
                  />
                </div>
              </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Columna izquierda: Secciones 2 y 3 */}
        <div className="lg:col-span-7 space-y-3.5">
          {modoCalc === "CATALOGO" ? (
            <>
              {/* Bloque 2A: Catálogo real de Servicios y Repuestos */}
              <section className="taller-soft-panel p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-foreground/90 flex items-center gap-1.5">
                    <Wrench className="size-3.5 text-primary" />
                    2. Catálogo de Servicios y Repuestos
                  </h2>
                  <span className="text-[11px] text-muted-foreground">
                    Haz clic en <strong>+ Agregar</strong> o en una variante
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                  <div className="relative flex-1 min-w-0">
                    <Search className="size-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      value={searchCatalogo}
                      onChange={(e) => setSearchCatalogo(e.target.value)}
                      placeholder="Buscar por nombre, SKU o marca..."
                      className="h-9 pl-8 pr-8 text-xs"
                    />
                    {searchCatalogo && (
                      <button
                        type="button"
                        onClick={() => setSearchCatalogo("")}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                      >
                        <X className="size-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="taller-seg-control inline-flex shrink-0">
                    {(
                      [
                        { id: "TODOS", label: `Todos (${conteoCatalogo.total})` },
                        { id: "2", label: `Servicios (${conteoCatalogo.servicios})` },
                        { id: "1", label: `Repuestos (${conteoCatalogo.repuestos})` },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        data-active={filtroCatalogo === tab.id}
                        onClick={() => setFiltroCatalogo(tab.id)}
                        className={cn(
                          "rounded-md px-2.5 py-1 text-[11px] font-medium cursor-pointer",
                          filtroCatalogo !== tab.id &&
                            "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="max-h-52 overflow-y-auto space-y-1.5 pr-1">
                  {loadingCatalogo ? (
                    <p className="text-xs text-muted-foreground py-4 text-center">
                      Cargando catálogo…
                    </p>
                  ) : productos.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-border/80 py-5 px-4 text-center space-y-2">
                      <p className="text-xs text-muted-foreground">
                        Aún no tienes servicios ni repuestos registrados en tu catálogo.
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        <Link
                          to="/productos"
                          className="inline-flex h-7.5 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-[11px] font-semibold text-foreground hover:bg-muted"
                        >
                          <Plus className="size-3 text-primary" />
                          Agregar en Inventario y Servicios
                        </Link>
                        <button
                          type="button"
                          onClick={() => setModoCalc("COSTOS")}
                          className="inline-flex h-7.5 items-center gap-1.5 rounded-lg bg-primary/10 px-3 text-[11px] font-semibold text-primary hover:bg-primary/15 cursor-pointer"
                        >
                          Usar modo Libre (Costos + Margen)
                        </button>
                      </div>
                    </div>
                  ) : productosFiltrados.length === 0 ? (
                    <p className="text-xs text-muted-foreground py-4 text-center">
                      No hay ítems que coincidan con &ldquo;{searchCatalogo}&rdquo;.
                    </p>
                  ) : (
                    productosFiltrados.map((p) => {
                      const isServicio = p.tipoItem === "2";
                      const hasVariantes = (p.variantes?.length || 0) > 0;
                      const matchMarca =
                        marca &&
                        p.variantes?.some((v) =>
                          (v.marcasCompatibles || []).some(
                            (m) => m.toLowerCase() === marca.toLowerCase(),
                          ),
                        );
                      return (
                        <div
                          key={p.id}
                          className="rounded-xl border border-border/70 bg-white/80 dark:bg-muted/20 px-3 py-2 flex flex-col gap-1.5 hover:border-primary/40 transition-colors"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0 flex items-center gap-2">
                              <span
                                className={cn(
                                  "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold border shrink-0",
                                  isServicio
                                    ? "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25"
                                    : "bg-primary/10 text-primary border-primary/25",
                                )}
                              >
                                {isServicio ? (
                                  <Wrench className="size-2.5" />
                                ) : (
                                  <Package className="size-2.5" />
                                )}
                                {isServicio ? "Servicio" : "Repuesto"}
                              </span>
                              <span className="text-xs font-semibold text-foreground truncate">
                                {p.nombre || p.descripcion}
                              </span>
                              {p.codigo && (
                                <span className="text-[10px] font-mono text-muted-foreground shrink-0">
                                  #{p.codigo}
                                </span>
                              )}
                              {matchMarca && (
                                <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-500/12 px-1.5 py-0.5 text-[9.5px] font-semibold text-emerald-700 dark:text-emerald-300 shrink-0">
                                  <Sparkles className="size-2.5" />
                                  {marca}
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <div className="text-right">
                                <span className="font-mono text-xs font-bold text-foreground block">
                                  {usd.format(Number(p.precioUni || 0))}
                                </span>
                                {p.costoCompra != null && Number(p.costoCompra) > 0 && (
                                  <span className="font-mono text-[10px] text-muted-foreground block">
                                    Costo {usd.format(Number(p.costoCompra))}
                                  </span>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() => handleAgregarDelCatalogo(p)}
                                className="inline-flex h-7 items-center gap-1 rounded-lg bg-primary/10 hover:bg-primary hover:text-primary-foreground text-primary px-2.5 text-[11px] font-semibold transition-colors cursor-pointer"
                              >
                                <Plus className="size-3" />
                                Agregar
                              </button>
                            </div>
                          </div>

                          {hasVariantes && (
                            <div className="flex flex-wrap items-center gap-1 pl-1">
                              <span className="text-[10px] text-muted-foreground mr-0.5">
                                Variantes:
                              </span>
                              {p.variantes!.map((v, idx) => (
                                <button
                                  key={getVariantKey(v, idx)}
                                  type="button"
                                  onClick={() =>
                                    handleAgregarDelCatalogo(p, v, idx)
                                  }
                                  className="inline-flex items-center gap-1 rounded-md border border-border/80 bg-muted/40 hover:border-primary/50 hover:bg-primary/8 px-2 py-0.5 text-[10px] text-foreground cursor-pointer transition-colors"
                                >
                                  <span>{v.etiqueta}</span>
                                  <span className="font-mono font-bold text-primary">
                                    {usd.format(Number(v.precioUni || 0))}
                                  </span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </section>

              {/* Bloque 3A: Ítems agregados al presupuesto */}
              <section className="taller-soft-panel p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-foreground/90">
                    3. Ítems en el Cálculo ({lineas.length})
                  </h2>
                  {lineas.length > 0 && (
                    <Input
                      value={nombreCombo}
                      onChange={(e) => setNombreCombo(e.target.value)}
                      placeholder="Nombre opcional del paquete (para guardar/copiar)"
                      className="h-7.5 w-full sm:w-64 text-[11px]"
                    />
                  )}
                </div>

                {lineas.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-border/80 py-6 px-4 text-center text-xs text-muted-foreground">
                    Selecciona uno o más <strong>Servicios</strong> o{" "}
                    <strong>Repuestos</strong> del catálogo de arriba para
                    calcular su precio con variaciones, costos y rentabilidad.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {calc.lineasCalculadas.map((l) => (
                      <div
                        key={l.uid}
                        className="rounded-xl border border-border/80 bg-white/90 dark:bg-muted/20 p-3 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={cn(
                                  "rounded px-1.5 py-0.5 text-[10px] font-bold",
                                  l.tipoItem === "2"
                                    ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                                    : "bg-primary/12 text-primary",
                                )}
                              >
                                {l.tipoItem === "2" ? "Servicio" : "Repuesto"}
                              </span>
                              <span className="text-xs font-bold text-foreground">
                                {l.nombre}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span className="font-mono text-xs font-extrabold text-foreground">
                              {usd.format(l.subtotalLinea)}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemoveLinea(l.uid)}
                              className="text-muted-foreground hover:text-rose-600 cursor-pointer"
                              title="Quitar ítem"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-12 gap-2 items-end">
                          <div className="col-span-6 sm:col-span-2 space-y-0.5">
                            <Label className="text-[10px] text-muted-foreground">
                              Cant.
                            </Label>
                            <Input
                              type="text"
                              inputMode="decimal"
                              value={l.cantidad}
                              onFocus={(e) => e.currentTarget.select()}
                              onChange={(e) =>
                                handleUpdateLinea(l.uid, {
                                  cantidad: e.target.value.replace(/[^0-9.]/g, ""),
                                })
                              }
                              className="h-8 text-xs font-mono"
                            />
                          </div>

                          <div className="col-span-6 sm:col-span-3 space-y-0.5">
                            <Label className="text-[10px] text-muted-foreground">
                              Precio base ($)
                            </Label>
                            <Input
                              type="text"
                              inputMode="decimal"
                              value={l.precioBase}
                              onFocus={(e) => e.currentTarget.select()}
                              onChange={(e) =>
                                handleUpdateLinea(l.uid, {
                                  precioBase: e.target.value.replace(/[^0-9.]/g, ""),
                                })
                              }
                              className="h-8 text-xs font-mono"
                            />
                          </div>

                          <div className="col-span-6 sm:col-span-3 space-y-0.5">
                            <Label className="text-[10px] text-muted-foreground">
                              {l.tipoItem === "1"
                                ? "Costo compra ($)"
                                : "Costo interno ($)"}
                            </Label>
                            <Input
                              type="text"
                              inputMode="decimal"
                              placeholder="0.00"
                              value={l.costoInterno}
                              onFocus={(e) => e.currentTarget.select()}
                              onChange={(e) =>
                                handleUpdateLinea(l.uid, {
                                  costoInterno: e.target.value.replace(
                                    /[^0-9.]/g,
                                    "",
                                  ),
                                })
                              }
                              className="h-8 text-xs font-mono"
                            />
                          </div>

                          <div className="col-span-6 sm:col-span-4 space-y-0.5">
                            <Label className="text-[10px] text-muted-foreground">
                              Variación
                            </Label>
                            {l.variantes.length > 0 ? (
                              <select
                                value={l.varianteId}
                                onChange={(e) =>
                                  handleChangeVarianteLinea(l.uid, e.target.value)
                                }
                                className="w-full h-8 rounded-lg border border-[#cfd5e0] dark:border-border/80 bg-white dark:bg-muted/30 px-2 text-[11px] text-foreground"
                              >
                                <option value="">Precio base</option>
                                {l.variantes.map((v, idx) => (
                                  <option
                                    key={getVariantKey(v, idx)}
                                    value={getVariantKey(v, idx)}
                                  >
                                    {v.etiqueta} ({usd.format(Number(v.precioUni))})
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  handleUpdateLinea(l.uid, {
                                    aplicarVariacionVehiculo:
                                      !l.aplicarVariacionVehiculo,
                                  })
                                }
                                className={cn(
                                  "w-full h-8 rounded-lg border px-2 text-[11px] font-semibold cursor-pointer transition-colors",
                                  l.aplicarVariacionVehiculo
                                    ? "border-primary/40 bg-primary/10 text-primary"
                                    : "border-border bg-muted/30 text-muted-foreground",
                                )}
                              >
                                {l.aplicarVariacionVehiculo
                                  ? `×${multiplicadorComplejidad.toFixed(2)}`
                                  : "Sin factor"}
                              </button>
                            )}
                          </div>
                        </div>

                        {l.aplicarVariacionVehiculo &&
                          multiplicadorComplejidad > 1 && (
                            <p className="text-[10.5px] text-primary font-medium">
                              Precio unitario con variación vehículo/caja:{" "}
                              <strong className="font-mono">
                                {usd.format(l.precioUnitAjustado)}
                              </strong>
                            </p>
                          )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Gastos extra, descuento e IVA */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-border/50 items-end">
                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">
                      Insumos / gastos extra ($)
                    </Label>
                    <Input
                      type="text"
                      inputMode="decimal"
                      placeholder="0.00"
                      value={gastosExtraCatalogo}
                      onFocus={(e) => e.currentTarget.select()}
                      onChange={(e) =>
                        setGastosExtraCatalogo(
                          e.target.value.replace(/[^0-9.]/g, ""),
                        )
                      }
                      className="h-9 text-xs font-mono"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-semibold">Descuento (%)</Label>
                      <div className="flex gap-1">
                        {["0", "5", "10"].map((pct) => (
                          <button
                            key={pct}
                            type="button"
                            onClick={() => setDescuentoPct(pct)}
                            className={cn(
                              "px-1.5 py-0.5 rounded text-[10px] font-mono font-bold border cursor-pointer",
                              descuentoPct === pct
                                ? "border-amber-500 bg-amber-500/12 text-amber-600 dark:text-amber-400"
                                : "border-border text-muted-foreground hover:text-foreground",
                            )}
                          >
                            {pct}%
                          </button>
                        ))}
                      </div>
                    </div>
                    <Input
                      type="text"
                      inputMode="decimal"
                      value={descuentoPct}
                      onFocus={(e) => e.currentTarget.select()}
                      onChange={(e) =>
                        setDescuentoPct(e.target.value.replace(/[^0-9.]/g, ""))
                      }
                      className="h-9 text-xs font-mono"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Impuesto</Label>
                    <button
                      type="button"
                      onClick={() => setAplicaIva((v) => !v)}
                      className={cn(
                        "w-full h-9 rounded-xl border px-3 flex items-center justify-between gap-2 text-xs font-semibold cursor-pointer transition-colors",
                        aplicaIva
                          ? "border-emerald-500/35 bg-emerald-500/8 text-emerald-700 dark:text-emerald-300"
                          : "border-border bg-muted/30 text-muted-foreground",
                      )}
                    >
                      <span>IVA 13% (SV)</span>
                      <span
                        className={cn(
                          "relative inline-flex h-4.5 w-8 items-center rounded-full transition-colors",
                          aplicaIva ? "bg-emerald-500" : "bg-muted-foreground/30",
                        )}
                      >
                        <span
                          className={cn(
                            "inline-block size-3 rounded-full bg-white shadow-sm transition-transform",
                            aplicaIva ? "translate-x-4" : "translate-x-1",
                          )}
                        />
                      </span>
                    </button>
                  </div>
                </div>
              </section>
            </>
          ) : (
            <>
              {/* Bloque 2B: Trabajo y Costos del Taller */}
              <section className="taller-soft-panel p-4 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-foreground/90 flex items-center gap-1.5">
                    <Wrench className="size-3.5 text-primary" />
                    2. Trabajo y Costos del Taller
                  </h2>

                  <div className="taller-seg-control inline-flex">
                    {(
                      [
                        { id: "2", label: "Servicio", icon: Wrench },
                        { id: "1", label: "Repuesto", icon: Package },
                      ] as const
                    ).map((t) => {
                      const Icon = t.icon;
                      const active = tipoItem === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          data-active={active}
                          onClick={() => setTipoItem(t.id)}
                          className={cn(
                            "inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium cursor-pointer",
                            !active &&
                              "text-muted-foreground hover:text-foreground",
                          )}
                        >
                          <Icon className="size-3" />
                          {t.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">
                      Cargar base de catálogo{" "}
                      <span className="text-muted-foreground font-normal">
                        (opcional)
                      </span>
                    </Label>
                    <select
                      value={selectedProdId}
                      onChange={(e) => handleSelectCatalogoLibre(e.target.value)}
                      className="w-full h-9 rounded-lg border border-[#cfd5e0] dark:border-border/80 bg-white dark:bg-muted/30 px-2.5 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <option value="">Cálculo libre desde cero…</option>
                      {productos.map((p) => (
                        <option key={p.id} value={p.id}>
                          [{p.tipoItem === "2" ? "Servicio" : "Repuesto"}]{" "}
                          {p.nombre || p.descripcion} (
                          {usd.format(Number(p.precioUni) || 0)})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">
                      Nombre del trabajo / ítem
                    </Label>
                    <Input
                      value={nombreTrabajo}
                      onChange={(e) => setNombreTrabajo(e.target.value)}
                      placeholder="Ej. Cambio de aceite y filtro"
                      className="h-9 text-xs"
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-border/50 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-muted-foreground">
                      Desglose de costos
                    </span>

                    <div className="taller-seg-control inline-flex">
                    {(
                      [
                        { id: "FIJA", label: "Mano de obra fija" },
                        { id: "HORAS", label: "Por horas" },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        data-active={modoManoObra === m.id}
                        onClick={() => setModoManoObra(m.id)}
                        className={cn(
                          "rounded-md px-2.5 py-1 text-[11px] font-medium cursor-pointer",
                          modoManoObra !== m.id &&
                          "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">
                      Costo repuestos ($)
                    </Label>
                    <Input
                      type="text"
                      inputMode="decimal"
                      placeholder="0.00"
                      value={costoRepuestos}
                      onFocus={(e) => e.currentTarget.select()}
                      onChange={(e) =>
                        setCostoRepuestos(e.target.value.replace(/[^0-9.]/g, ""))
                      }
                      className="h-9 text-xs font-mono"
                    />
                  </div>

                  {modoManoObra === "FIJA" ? (
                    <div className="space-y-1">
                      <Label className="text-xs font-semibold">
                        Mano de obra base ($)
                      </Label>
                      <Input
                        type="text"
                        inputMode="decimal"
                        placeholder="0.00"
                        value={manoObraFija}
                        onFocus={(e) => e.currentTarget.select()}
                        onChange={(e) =>
                          setManoObraFija(e.target.value.replace(/[^0-9.]/g, ""))
                        }
                        className="h-9 text-xs font-mono"
                      />
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <Label className="text-xs font-semibold">Horas</Label>
                        <Input
                          type="text"
                          inputMode="decimal"
                          placeholder="1"
                          value={horasTrabajo}
                          onFocus={(e) => e.currentTarget.select()}
                          onChange={(e) =>
                            setHorasTrabajo(
                              e.target.value.replace(/[^0-9.]/g, ""),
                            )
                          }
                          className="h-9 text-xs font-mono"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs font-semibold">$/hora</Label>
                        <Input
                          type="text"
                          inputMode="decimal"
                          placeholder="20"
                          value={tarifaHora}
                          onFocus={(e) => e.currentTarget.select()}
                          onChange={(e) =>
                            setTarifaHora(
                              e.target.value.replace(/[^0-9.]/g, ""),
                            )
                          }
                          className="h-9 text-xs font-mono"
                        />
                      </div>
                    </div>
                  )}

                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">
                      Gastos / insumos ($)
                    </Label>
                    <Input
                      type="text"
                      inputMode="decimal"
                      placeholder="0.00"
                      value={gastosOperativos}
                      onFocus={(e) => e.currentTarget.select()}
                      onChange={(e) =>
                        setGastosOperativos(
                          e.target.value.replace(/[^0-9.]/g, ""),
                        )
                      }
                      className="h-9 text-xs font-mono"
                    />
                  </div>
                </div>

                {multiplicadorComplejidad > 1 && (
                  <p className="text-[11px] text-muted-foreground">
                    Factor aplicado a mano de obra:{" "}
                    <strong className="text-foreground font-mono">
                      ×{multiplicadorComplejidad.toFixed(2)}
                    </strong>{" "}
                    (mano de obra ajustada:{" "}
                    <strong className="text-foreground font-mono">
                      {usd.format(calc.manoAjustada)}
                    </strong>
                    )
                  </p>
                )}
                </div>
              </section>

              {/* Bloque 3B: Margen, Descuento e IVA */}
              <section className="taller-soft-panel p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-foreground/90 flex items-center gap-1.5">
                    <TrendingUp className="size-3.5 text-emerald-500" />
                    3. Margen, Descuento e Impuestos
                  </h2>

                  <div className="taller-seg-control inline-flex">
                    {(
                      [
                        { id: "SOBRE_COSTO", label: "Margen s/costo" },
                        { id: "SOBRE_VENTA", label: "Margen s/venta" },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        data-active={modoMargen === m.id}
                        onClick={() => setModoMargen(m.id)}
                        className={cn(
                          "rounded-md px-2.5 py-1 text-[11px] font-medium cursor-pointer",
                          modoMargen !== m.id &&
                          "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-semibold">Margen (%)</Label>
                      <div className="flex gap-1">
                        {["25", "35", "50"].map((pct) => (
                          <button
                            key={pct}
                            type="button"
                            onClick={() => setMargenPct(pct)}
                            className={cn(
                              "px-1.5 py-0.5 rounded text-[10px] font-mono font-bold border cursor-pointer",
                              margenPct === pct
                                ? "border-primary bg-primary/12 text-primary"
                                : "border-border text-muted-foreground hover:text-foreground",
                            )}
                          >
                            {pct}%
                          </button>
                        ))}
                      </div>
                    </div>
                    <Input
                      type="text"
                      inputMode="decimal"
                      value={margenPct}
                      onFocus={(e) => e.currentTarget.select()}
                      onChange={(e) =>
                        setMargenPct(e.target.value.replace(/[^0-9.]/g, ""))
                      }
                      className="h-9 text-xs font-mono"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-semibold">
                        Descuento (%)
                      </Label>
                      <div className="flex gap-1">
                        {["0", "5", "10"].map((pct) => (
                          <button
                            key={pct}
                            type="button"
                            onClick={() => setDescuentoPct(pct)}
                            className={cn(
                              "px-1.5 py-0.5 rounded text-[10px] font-mono font-bold border cursor-pointer",
                              descuentoPct === pct
                                ? "border-amber-500 bg-amber-500/12 text-amber-600 dark:text-amber-400"
                                : "border-border text-muted-foreground hover:text-foreground",
                            )}
                          >
                            {pct}%
                          </button>
                        ))}
                      </div>
                    </div>
                    <Input
                      type="text"
                      inputMode="decimal"
                      value={descuentoPct}
                      onFocus={(e) => e.currentTarget.select()}
                      onChange={(e) =>
                        setDescuentoPct(e.target.value.replace(/[^0-9.]/g, ""))
                      }
                      className="h-9 text-xs font-mono"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Impuesto</Label>
                    <button
                      type="button"
                      onClick={() => setAplicaIva((v) => !v)}
                      className={cn(
                        "w-full h-9 rounded-xl border px-3 flex items-center justify-between gap-2 text-xs font-semibold cursor-pointer transition-colors",
                        aplicaIva
                          ? "border-emerald-500/35 bg-emerald-500/8 text-emerald-700 dark:text-emerald-300"
                          : "border-border bg-muted/30 text-muted-foreground",
                      )}
                    >
                      <span>IVA 13% (SV)</span>
                      <span
                        className={cn(
                          "relative inline-flex h-4.5 w-8 items-center rounded-full transition-colors",
                          aplicaIva ? "bg-emerald-500" : "bg-muted-foreground/30",
                        )}
                      >
                        <span
                          className={cn(
                            "inline-block size-3 rounded-full bg-white shadow-sm transition-transform",
                            aplicaIva ? "translate-x-4" : "translate-x-1",
                          )}
                        />
                      </span>
                    </button>
                  </div>
                </div>
              </section>
            </>
          )}
        </div>

        {/* Columna derecha: Panel de Rentabilidad (estilo tarjeta Proexpress) */}
        <div className="lg:col-span-5 space-y-3.5 lg:sticky lg:top-4">
          <section className="taller-soft-panel p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-primary">
                  Pro Express · Resultado
                </p>
                <h2 className="text-sm font-bold text-foreground">
                  Precio sugerido y rentabilidad
                </h2>
              </div>
              <span
                className={cn(
                  "taller-stat-pill",
                  !isRentable && calc.costoTotal > 0
                    ? "border-rose-500/35 bg-rose-500/10 text-rose-600 dark:text-rose-400"
                    : isMargenBajo
                      ? "taller-stat-pill--amber"
                      : "taller-stat-pill--emerald",
                )}
              >
                {!isRentable && calc.costoTotal > 0
                  ? "Con pérdida"
                  : sinCostosEnCatalogo
                    ? "Sin costos cargados"
                    : isMargenBajo
                      ? "Margen bajo"
                      : "Rentable"}
              </span>
            </div>

            {(vehiculoContextoTexto || recargoFijoUsd > 0) && (
              <div className="rounded-lg border border-border/60 bg-muted/30 px-3 py-1.5 text-[11px] text-muted-foreground flex items-center justify-between gap-2">
                <span className="truncate">
                  {vehiculoContextoTexto || "Recargo aplicado"}
                </span>
                <span className="font-mono font-bold text-foreground shrink-0">
                  {multiplicadorComplejidad > 1 && recargoFijoUsd > 0
                    ? `×${multiplicadorComplejidad.toFixed(2)} + ${usd.format(recargoFijoUsd)}`
                    : recargoFijoUsd > 0
                      ? `+${usd.format(recargoFijoUsd)}`
                      : `×${multiplicadorComplejidad.toFixed(2)}`}
                </span>
              </div>
            )}

            {/* 4 KPI cards estilo Proexpress */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-border/70 bg-muted/25 p-3">
                <p className="text-[11px] text-muted-foreground">
                  Precio a cobrar {aplicaIva ? "(c/IVA)" : ""}
                </p>
                <p className="mt-1 font-mono text-xl font-extrabold text-foreground tabular-nums">
                  {usd.format(calc.precioFinalConIva)}
                </p>
                <p className="mt-0.5 text-[10.5px] text-muted-foreground font-mono">
                  Sin IVA: {usd.format(calc.precioFinalSinIva)}
                </p>
              </div>

              <div className="rounded-xl border border-border/70 bg-muted/25 p-3">
                <p className="text-[11px] text-muted-foreground">Costo total</p>
                <p className="mt-1 font-mono text-xl font-extrabold text-foreground tabular-nums">
                  {usd.format(calc.costoTotal)}
                </p>
                <p className="mt-0.5 text-[10.5px] text-muted-foreground">
                  {calc.precioFinalSinIva > 0
                    ? `${((calc.costoTotal / calc.precioFinalSinIva) * 100).toFixed(1)}% de la venta`
                    : "Repuestos + mano de obra"}
                </p>
              </div>

              <div className="rounded-xl border border-border/70 bg-muted/25 p-3">
                <p className="text-[11px] text-muted-foreground">
                  Utilidad neta
                </p>
                <p
                  className={cn(
                    "mt-1 font-mono text-xl font-extrabold tabular-nums",
                    calc.utilidadNeta < 0
                      ? "text-rose-600 dark:text-rose-400"
                      : isMargenBajo
                        ? "text-amber-600 dark:text-amber-400"
                        : "text-emerald-600 dark:text-emerald-400",
                  )}
                >
                  {usd.format(calc.utilidadNeta)}
                </p>
                <p className="mt-0.5 text-[10.5px] text-muted-foreground">
                  Margen real {calc.margenRealSobreVenta.toFixed(1)}%
                </p>
              </div>

              <div className="rounded-xl border border-border/70 bg-muted/25 p-3">
                <p className="text-[11px] text-muted-foreground">
                  Mínimo sin pérdida
                </p>
                <p className="mt-1 font-mono text-xl font-extrabold text-foreground tabular-nums">
                  {usd.format(
                    aplicaIva ? calc.costoTotal * 1.13 : calc.costoTotal,
                  )}
                </p>
                <p className="mt-0.5 text-[10.5px] text-muted-foreground font-mono">
                  {calc.montoDescuento > 0
                    ? `Desc: -${usd.format(calc.montoDescuento)}`
                    : `IVA: ${usd.format(calc.montoIva)}`}
                </p>
              </div>
            </div>

            {/* Barra de distribución de ingresos */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-foreground">
                  Distribución del ingreso (sin IVA)
                </span>
                <span className="font-mono text-muted-foreground">
                  {usd.format(calc.precioFinalSinIva)}
                </span>
              </div>

              <div className="h-3 w-full rounded-full bg-muted overflow-hidden flex">
                {calc.pctRepuestos > 0 && (
                  <div
                    className="h-full bg-sky-500 transition-all"
                    style={{ width: `${calc.pctRepuestos}%` }}
                  />
                )}
                {calc.pctManoYGastos > 0 && (
                  <div
                    className="h-full bg-amber-500 transition-all"
                    style={{ width: `${calc.pctManoYGastos}%` }}
                  />
                )}
                {calc.pctUtilidad > 0 && (
                  <div
                    className="h-full bg-emerald-500 transition-all"
                    style={{ width: `${calc.pctUtilidad}%` }}
                  />
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-sky-500" />
                  Repuestos ({usd.format(calc.repuestos)})
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-amber-500" />
                  Mano de obra/gastos ({usd.format(calc.manoAjustada + calc.gastos)})
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-emerald-500" />
                  Utilidad ({usd.format(Math.max(0, calc.utilidadNeta))})
                </span>
              </div>
            </div>

            {/* Acciones */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-border/60">
              <button
                type="button"
                onClick={handleCopyQuote}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-3 text-xs font-semibold text-foreground hover:bg-muted cursor-pointer"
              >
                {copiedQuote ? (
                  <Check className="size-3.5 text-emerald-500" />
                ) : (
                  <Copy className="size-3.5" />
                )}
                Copiar cotización
              </button>

              <button
                type="button"
                disabled={saveCatalogoMutation.isPending}
                onClick={handleGuardarEnCatalogo}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-3 text-xs font-semibold text-foreground hover:bg-muted cursor-pointer disabled:opacity-50"
              >
                <Save className="size-3.5" />
                Guardar en catálogo
              </button>

              <button
                type="button"
                onClick={handleFacturar}
                className="sm:col-span-2 taller-btn-primary inline-flex h-9.5 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/92 transition-colors cursor-pointer"
              >
                <Plus className="size-4" />
                Facturar con este precio ({usd.format(calc.precioFinalConIva)})
              </button>
            </div>
          </section>
        </div>
      </div>
      {/* Modal: Configurar variaciones en % o $ */}
      <Dialog open={configOpen} onOpenChange={setConfigOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <SlidersHorizontal className="size-4 text-primary" />
              Configurar Variaciones (% o $)
            </DialogTitle>
            <DialogDescription className="text-xs">
              Define cada recargo en porcentaje (<strong>%</strong>) o monto fijo
              en dólares (<strong>$</strong>) según las tarifas de tu taller. Se
              guardan automáticamente en este equipo.
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-2">
            <div className="space-y-2.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Tipo de vehículo
              </p>
              {draftConfig.vehiculos.map((v, idx) => (
                <div key={v.id} className="space-y-1">
                  <Label className="text-xs font-medium">{v.label}</Label>
                  <div className="flex items-center gap-1.5">
                    <div className="inline-flex h-8.5 rounded-lg border border-border bg-muted/40 p-0.5 text-[11px] font-bold shrink-0">
                      {(["PCT", "USD"] as const).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() =>
                            setDraftConfig((prev) => ({
                              ...prev,
                              vehiculos: prev.vehiculos.map((item, i) =>
                                i === idx ? { ...item, tipo: t } : item,
                              ),
                            }))
                          }
                          className={cn(
                            "px-2 rounded-md cursor-pointer transition-colors",
                            v.tipo === t
                              ? "bg-primary text-primary-foreground"
                              : "text-muted-foreground hover:text-foreground",
                          )}
                        >
                          {t === "PCT" ? "%" : "$"}
                        </button>
                      ))}
                    </div>
                    <Input
                      type="number"
                      min={0}
                      max={v.tipo === "USD" ? 5000 : 300}
                      step={v.tipo === "USD" ? "0.5" : "1"}
                      value={v.valor}
                      onFocus={(e) => e.currentTarget.select()}
                      onChange={(e) => {
                        const maxVal = v.tipo === "USD" ? 5000 : 300;
                        const val = Math.max(
                          0,
                          Math.min(maxVal, Number(e.target.value) || 0),
                        );
                        setDraftConfig((prev) => ({
                          ...prev,
                          vehiculos: prev.vehiculos.map((item, i) =>
                            i === idx ? { ...item, valor: val } : item,
                          ),
                        }));
                      }}
                      className="h-8.5 text-xs font-mono"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-2.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Tipo de caja / transmisión
              </p>
              {draftConfig.cajas.map((c, idx) => (
                <div key={c.id} className="space-y-1">
                  <Label className="text-xs font-medium">{c.label}</Label>
                  <div className="flex items-center gap-1.5">
                    <div className="inline-flex h-8.5 rounded-lg border border-border bg-muted/40 p-0.5 text-[11px] font-bold shrink-0">
                      {(["PCT", "USD"] as const).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() =>
                            setDraftConfig((prev) => ({
                              ...prev,
                              cajas: prev.cajas.map((item, i) =>
                                i === idx ? { ...item, tipo: t } : item,
                              ),
                            }))
                          }
                          className={cn(
                            "px-2 rounded-md cursor-pointer transition-colors",
                            c.tipo === t
                              ? "bg-primary text-primary-foreground"
                              : "text-muted-foreground hover:text-foreground",
                          )}
                        >
                          {t === "PCT" ? "%" : "$"}
                        </button>
                      ))}
                    </div>
                    <Input
                      type="number"
                      min={0}
                      max={c.tipo === "USD" ? 5000 : 300}
                      step={c.tipo === "USD" ? "0.5" : "1"}
                      value={c.valor}
                      onFocus={(e) => e.currentTarget.select()}
                      onChange={(e) => {
                        const maxVal = c.tipo === "USD" ? 5000 : 300;
                        const val = Math.max(
                          0,
                          Math.min(maxVal, Number(e.target.value) || 0),
                        );
                        setDraftConfig((prev) => ({
                          ...prev,
                          cajas: prev.cajas.map((item, i) =>
                            i === idx ? { ...item, valor: val } : item,
                          ),
                        }));
                      }}
                      className="h-8.5 text-xs font-mono"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <DialogFooter className="flex flex-col-reverse sm:flex-row sm:justify-between gap-2">
            <button
              type="button"
              onClick={handleRestoreDefaults}
              className="inline-flex h-8.5 items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
            >
              <RotateCcw className="size-3.5" />
              Restaurar por defecto
            </button>
            <div className="flex items-center gap-2 justify-end">
              <button
                type="button"
                onClick={() => setConfigOpen(false)}
                className="inline-flex h-8.5 items-center justify-center rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground hover:bg-muted cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSaveConfig}
                className="taller-btn-primary inline-flex h-8.5 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/92 cursor-pointer"
              >
                <Save className="size-3.5" />
                Guardar configuración
              </button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
