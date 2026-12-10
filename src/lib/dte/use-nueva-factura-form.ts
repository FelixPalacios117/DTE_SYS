"use client";

import { useCallback, useMemo, useState } from "react";
import { useForm, useFieldArray, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { ApiError } from "@/lib/api/client";
import type {
  Cliente,
  DteReceptor,
  CreateDteDraftRequest,
  TipoItem,
} from "@/lib/api/types";
import type { Producto } from "@/lib/api/types";
import { formatDteApiError } from "@/lib/api/dte";
import {
  calcularLineaItem,
  calcularResumenFactura,
  type LineaItemInput,
} from "@/lib/dte/calculos-dte";
import { DEFAULT_NUEVA_FACTURA } from "@/lib/dte/nueva-factura-defaults";
import {
  nuevaFacturaFormSchema,
  type NuevaFacturaFormValues,
} from "@/lib/dte/nueva-factura-schema";
import {
  applyAjvErrorsToForm,
  formFieldDomId,
  scrollToFormField,
  type EmisorAjvIssue,
} from "@/lib/dte/nueva-factura-form-errors";

type AppRouter = {
  push: (href: string) => void;
};

export function useNuevaFacturaForm(clientes: Cliente[], router: AppRouter) {
  const [emisorAjvIssues, setEmisorAjvIssues] = useState<EmisorAjvIssue[]>([]);

  const form = useForm<NuevaFacturaFormValues>({
    resolver: zodResolver(nuevaFacturaFormSchema),
    defaultValues: DEFAULT_NUEVA_FACTURA,
    mode: "onSubmit",
  });

  const {
    control,
    watch,
    setValue,
    getValues,
    clearErrors,
    trigger,
    setError,
    register,
    formState: { errors: formErrors },
  } = form;

  const { fields, append, remove, update, insert, replace } = useFieldArray({
    control,
    name: "items",
  });

  const tipoDte = watch("tipoDte");
  const modoReceptor = watch("modoReceptor");
  const clienteSeleccionadoId = watch("clienteSeleccionadoId");
  const manualNombre = watch("manualNombre");
  const manualTipoDoc = watch("manualTipoDoc");
  const manualNumDoc = watch("manualNumDoc");
  const manualNrc = watch("manualNrc");
  const manualCorreo = watch("manualCorreo");
  const manualTelefono = watch("manualTelefono");
  const condicionOperacion = watch("condicionOperacion");
  const formaPago = watch("formaPago");
  const observaciones = watch("observaciones");
  const items = watch("items");

  const clienteSeleccionado = useMemo(
    () => clientes.find((c) => c.id === clienteSeleccionadoId),
    [clientes, clienteSeleccionadoId],
  );

  const lineasCalculadas = useMemo(
    () =>
      (items ?? []).map((it, idx) =>
        calcularLineaItem(it as LineaItemInput, idx + 1, tipoDte),
      ),
    [items, tipoDte],
  );

  const resumen = useMemo(
    () =>
      calcularResumenFactura(
        lineasCalculadas,
        condicionOperacion,
        formaPago,
        tipoDte,
      ),
    [lineasCalculadas, condicionOperacion, formaPago, tipoDte],
  );

  const syncDerivedFieldsForValidation = useCallback(() => {
    setValue("totalPagar", resumen.totalPagar);
    setValue("clienteNumDocumento", clienteSeleccionado?.numDocumento ?? "");
    setValue("clienteNrc", clienteSeleccionado?.nrc ?? "");
    setValue(
      "clienteEncontrado",
      clienteSeleccionadoId ? Boolean(clienteSeleccionado) : undefined,
    );
  }, [
    clienteSeleccionado,
    clienteSeleccionadoId,
    resumen.totalPagar,
    setValue,
  ]);

  const handleTipoDteChange = (next: "01" | "03" | "05") => {
    setValue("tipoDte", next);
    if (next === "03" || next === "05") {
      if (getValues("modoReceptor") === "CONSUMIDOR_FINAL") {
        setValue("modoReceptor", "CLIENTE_REGISTRADO");
      }
      setValue("manualTipoDoc", "36");
    }
  };

  const handleSelectProducto = (prod: Producto) => {
    const prodCodigo = prod.codigo ?? "";
    const current = getValues("items");
    if (current.length === 1 && !current[0].descripcion.trim()) {
      replaceItems([
        {
          tipoItem: prod.tipoItem,
          codigo: prodCodigo,
          descripcion: prod.descripcion,
          cantidad: 1,
          uniMedida: prod.uniMedida,
          precioUni: prod.precioUni,
          montoDescu: 0,
          tributos: prod.tributos || ["20"],
        },
      ]);
      toast.success(`Agregado "${prod.nombre || prod.descripcion}"`);
      return;
    }

    const existingIndex = current.findIndex((it) =>
      prodCodigo ? it.codigo === prodCodigo : it.descripcion === prod.descripcion,
    );
    if (existingIndex >= 0) {
      const it = current[existingIndex];
      const currentCant =
        typeof it.cantidad === "string"
          ? parseFloat(it.cantidad) || 0
          : it.cantidad;
      update(existingIndex, { ...it, cantidad: currentCant + 1 });
      toast.success(`Incrementada cantidad de "${prod.nombre || prod.descripcion}"`);
    } else {
      append({
        tipoItem: prod.tipoItem,
        codigo: prodCodigo,
        descripcion: prod.descripcion,
        cantidad: 1,
        uniMedida: prod.uniMedida,
        precioUni: prod.precioUni,
        montoDescu: 0,
        tributos: prod.tributos || ["20"],
      });
      toast.success(`Agregado "${prod.nombre || prod.descripcion}"`);
    }
  };

  const replaceItems = (next: NuevaFacturaFormValues["items"]) => {
    replace(next);
  };

  const handleAgregarLineaManual = () => {
    const len = getValues("items").length;
    append({
      tipoItem: "1",
      codigo: `REP-${(len + 1).toString().padStart(2, "0")}`,
      descripcion: "",
      cantidad: 1,
      uniMedida: "59",
      precioUni: "",
      montoDescu: "",
      tributos: ["20"],
    });
  };

  const handleUpdateItem = <K extends keyof LineaItemInput>(
    index: number,
    field: K,
    value: LineaItemInput[K],
  ) => {
    const row = getValues(`items.${index}`) as LineaItemInput;
    update(index, { ...row, [field]: value });
    clearErrors(`items.${index}.${field}` as FieldPath<NuevaFacturaFormValues>);
  };

  const handleRemoveItem = (index: number) => {
    if (fields.length <= 1) {
      toast.error("La factura debe tener al menos una línea de detalle");
      return;
    }
    remove(index);
  };

  const handleDuplicateItem = (index: number) => {
    const it = getValues(`items.${index}`);
    insert(index + 1, {
      ...it,
      codigo: `${it.codigo || "ITM"}-C`,
    });
    toast.success("Línea duplicada");
  };

  const handleApplyPercentDiscount = (index: number, percent: number) => {
    const it = getValues(`items.${index}`);
    const cant =
      typeof it.cantidad === "string"
        ? parseFloat(it.cantidad) || 0
        : it.cantidad;
    const precio =
      typeof it.precioUni === "string"
        ? parseFloat(it.precioUni) || 0
        : it.precioUni;
    const bruto = cant * precio;
    const descu = Math.round(bruto * (percent / 100) * 100) / 100;
    handleUpdateItem(index, "montoDescu", descu === 0 ? "" : descu);
  };

  const construirReceptor = (): DteReceptor => {
    if (modoReceptor === "CLIENTE_REGISTRADO" && clienteSeleccionado) {
      return {
        clienteId: clienteSeleccionado.id,
        tipoDocumento: clienteSeleccionado.tipoDocumento,
        numDocumento: clienteSeleccionado.numDocumento,
        nrc: clienteSeleccionado.nrc || null,
        nombre: clienteSeleccionado.nombre,
        nombreComercial: clienteSeleccionado.nombreComercial || null,
        codActividad: clienteSeleccionado.codActividad || null,
        descActividad: clienteSeleccionado.descActividad || null,
        direccion: clienteSeleccionado.direccion
          ? {
              ...clienteSeleccionado.direccion,
              distrito:
                clienteSeleccionado.direccion.distrito ||
                clienteSeleccionado.direccionDistrito ||
                "01",
            }
          : null,
        telefono: clienteSeleccionado.telefono || null,
        correo: clienteSeleccionado.correo || null,
      };
    }

    if (modoReceptor === "MANUAL") {
      const isDuiOrNit = manualTipoDoc === "13" || manualTipoDoc === "36";
      const cleanDoc = isDuiOrNit
        ? manualNumDoc.replace(/[^0-9]/g, "")
        : manualNumDoc.trim();

      return {
        tipoDocumento: cleanDoc ? manualTipoDoc || "13" : null,
        numDocumento: cleanDoc || null,
        nrc: manualNrc.trim() || null,
        nombre: manualNombre.trim() || "CONSUMIDOR FINAL",
        telefono: manualTelefono.trim() || null,
        correo: manualCorreo.trim() || null,
      };
    }

    return {
      tipoDocumento: null,
      numDocumento: null,
      nombre: "CONSUMIDOR FINAL",
    };
  };

  const buildPayload = (): CreateDteDraftRequest => {
    const values = getValues();
    return {
      tipoDte: values.tipoDte,
      receptor: construirReceptor(),
      items: values.items.map((it, idx) => ({
        tipoItem: it.tipoItem as TipoItem,
        codigo: it.codigo.trim() || `ITM-${(idx + 1).toString().padStart(2, "0")}`,
        descripcion: it.descripcion.trim(),
        cantidad:
          typeof it.cantidad === "string"
            ? parseFloat(it.cantidad) || 0
            : it.cantidad,
        uniMedida: it.uniMedida || "59",
        precioUni:
          typeof it.precioUni === "string"
            ? parseFloat(it.precioUni) || 0
            : it.precioUni,
        montoDescu:
          typeof it.montoDescu === "string"
            ? parseFloat(it.montoDescu) || 0
            : it.montoDescu || 0,
        tributos: it.tributos || ["20"],
      })),
      condicionOperacion: values.condicionOperacion,
      formaPago: values.formaPago,
      observaciones: values.observaciones?.trim() || undefined,
    };
  };

  const validarFormulario = async (): Promise<boolean> => {
    clearErrors();
    setEmisorAjvIssues([]);
    syncDerivedFieldsForValidation();
    const ok = await trigger();
    if (!ok) {
      const parsed = nuevaFacturaFormSchema.safeParse(getValues());
      const first = parsed.success ? null : parsed.error.issues[0];
      if (first) {
        toast.error(first.message);
        if (first.path.length > 0) {
          scrollToFormField(
            formFieldDomId(first.path.map((p) => String(p))),
          );
        }
      } else {
        toast.error("Revisa los campos marcados en rojo");
      }
      return false;
    }
    return true;
  };

  const notifyDteApiError = (err: unknown) => {
    clearErrors();
    setEmisorAjvIssues([]);
    if (err instanceof ApiError && err.validationErrors?.length) {
      const ajvResult = applyAjvErrorsToForm(setError, err.validationErrors);
      if (ajvResult.emisorIssues.length > 0) {
        setEmisorAjvIssues(ajvResult.emisorIssues);
        toast.error("Corrige el perfil del emisor en Configuración", {
          action: {
            label: "Ir a Configuración",
            onClick: () => router.push("/configuracion"),
          },
        });
      }
      if (ajvResult.firstField && String(ajvResult.firstField) !== "root") {
        scrollToFormField(formFieldDomId(String(ajvResult.firstField).split(".")));
      }
    }
    toast.error(formatDteApiError(err));
  };

  return {
    form,
    register,
    setValue,
    clearErrors,
    formErrors,
    fields,
    emisorAjvIssues,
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
    clienteSeleccionado,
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
    construirReceptor,
    buildPayload,
    validarFormulario,
    notifyDteApiError,
  };
}