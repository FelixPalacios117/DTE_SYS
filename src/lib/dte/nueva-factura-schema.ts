import { z } from "zod";

export type ModoReceptor = "CONSUMIDOR_FINAL" | "CLIENTE_REGISTRADO" | "MANUAL";

const lineaItemSchema = z.object({
  tipoItem: z.string(),
  codigo: z.string(),
  descripcion: z.string(),
  cantidad: z.union([z.number(), z.string()]),
  uniMedida: z.string(),
  precioUni: z.union([z.number(), z.string()]),
  montoDescu: z.union([z.number(), z.string()]).optional(),
  tributos: z.array(z.string()).optional(),
});

export const nuevaFacturaFormSchema = z
  .object({
    tipoDte: z.enum(["01", "03", "05"]),
    modoReceptor: z.enum(["CONSUMIDOR_FINAL", "CLIENTE_REGISTRADO", "MANUAL"]),
    clienteSeleccionadoId: z.string(),
    manualNombre: z.string(),
    manualTipoDoc: z.string(),
    manualNumDoc: z.string(),
    manualNrc: z.string(),
    manualCorreo: z.string(),
    manualTelefono: z.string(),
    items: z.array(lineaItemSchema).min(1, "Agrega al menos una línea de producto o servicio"),
    totalPagar: z.number(),
    /** NIT/NRC del cliente del catálogo (validación CCF/NC en modo registrado) */
    clienteNumDocumento: z.string().optional(),
    clienteNrc: z.string().optional(),
    clienteEncontrado: z.boolean().optional(),
    condicionOperacion: z.string(),
    formaPago: z.string(),
    observaciones: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    data.items.forEach((it, i) => {
      const cant =
        typeof it.cantidad === "string" ? parseFloat(it.cantidad) || 0 : it.cantidad;
      const precio =
        typeof it.precioUni === "string" ? parseFloat(it.precioUni) || 0 : it.precioUni;
      const descu =
        typeof it.montoDescu === "string"
          ? parseFloat(it.montoDescu) || 0
          : it.montoDescu || 0;

      if (!it.descripcion.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "La descripción es obligatoria",
          path: ["items", i, "descripcion"],
        });
      }
      if (cant <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "La cantidad debe ser mayor a 0",
          path: ["items", i, "cantidad"],
        });
      }
      if (precio <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "El precio unitario debe ser mayor a $0.00",
          path: ["items", i, "precioUni"],
        });
      }
      if (descu < 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "El descuento no puede ser negativo",
          path: ["items", i, "montoDescu"],
        });
      }
      if (descu > cant * precio) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "El descuento no puede superar el total bruto de la línea",
          path: ["items", i, "montoDescu"],
        });
      }
    });

    if (data.totalPagar <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "El total a pagar debe ser mayor a $0.00",
        path: ["totalPagar"],
      });
    }

    if (data.totalPagar >= 200 && data.tipoDte === "01") {
      if (data.modoReceptor === "CONSUMIDOR_FINAL") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            "Para ventas ≥ $200.00 USD debes identificar al cliente (DUI o NIT).",
          path: ["modoReceptor"],
        });
      }
      if (data.modoReceptor === "MANUAL") {
        const isDuiOrNit =
          data.manualTipoDoc === "13" || data.manualTipoDoc === "36";
        const cleanDoc = isDuiOrNit
          ? data.manualNumDoc.replace(/[^0-9]/g, "")
          : data.manualNumDoc.trim();
        if (!cleanDoc || cleanDoc.length < 3) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Ingresa el documento del receptor.",
            path: ["manualNumDoc"],
          });
        }
      }
    }

    if (data.modoReceptor === "CLIENTE_REGISTRADO") {
      if (!data.clienteSeleccionadoId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Selecciona un cliente del listado",
          path: ["clienteSeleccionadoId"],
        });
      } else if (data.clienteEncontrado === false) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "El cliente seleccionado no está en el catálogo",
          path: ["clienteSeleccionadoId"],
        });
      }
    }

    if (data.modoReceptor === "MANUAL") {
      if (!data.manualNombre.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Ingresa el nombre del receptor",
          path: ["manualNombre"],
        });
      }
      const cleanNum = data.manualNumDoc.replace(/[^0-9]/g, "");
      if (data.manualTipoDoc === "13" && cleanNum.length > 0 && cleanNum.length !== 9) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "El DUI debe tener exactamente 9 dígitos",
          path: ["manualNumDoc"],
        });
      }
      if (
        data.manualTipoDoc === "36" &&
        cleanNum.length > 0 &&
        cleanNum.length !== 14 &&
        cleanNum.length !== 9
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "El NIT debe tener 9 o 14 dígitos",
          path: ["manualNumDoc"],
        });
      }
      if (
        data.manualTipoDoc === "03" &&
        data.manualNumDoc.trim().length > 0 &&
        data.manualNumDoc.trim().length < 3
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "El pasaporte debe tener al menos 3 caracteres",
          path: ["manualNumDoc"],
        });
      }
      if (
        data.manualCorreo.trim() &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.manualCorreo.trim())
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Correo electrónico inválido",
          path: ["manualCorreo"],
        });
      }
      const cleanTel = data.manualTelefono.replace(/[^0-9]/g, "");
      if (cleanTel.length > 0 && cleanTel.length < 8) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "El teléfono debe tener al menos 8 dígitos",
          path: ["manualTelefono"],
        });
      }
    }

    if (data.tipoDte === "03" || data.tipoDte === "05") {
      if (data.modoReceptor === "CONSUMIDOR_FINAL") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "CCF/NC requieren receptor con NIT y NRC.",
          path: ["modoReceptor"],
        });
      }

      let nit = "";
      let nrc = "";

      if (data.modoReceptor === "CLIENTE_REGISTRADO") {
        nit = (data.clienteNumDocumento || "").replace(/[^0-9]/g, "");
        nrc = (data.clienteNrc || "").replace(/[^0-9]/g, "");
        if (!/^\d{9}$|^\d{14}$/.test(nit)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "El cliente debe tener NIT válido (9 o 14 dígitos)",
            path: ["clienteSeleccionadoId"],
          });
        }
        if (!/^\d{1,8}$/.test(nrc)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "El cliente debe tener NRC (1 a 8 dígitos)",
            path: ["clienteSeleccionadoId"],
          });
        }
      } else if (data.modoReceptor === "MANUAL") {
        nit = data.manualNumDoc.replace(/[^0-9]/g, "");
        nrc = data.manualNrc.replace(/[^0-9]/g, "");
        if (!/^\d{9}$|^\d{14}$/.test(nit)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "NIT del receptor: 9 o 14 dígitos",
            path: ["manualNumDoc"],
          });
        }
        if (!/^\d{1,8}$/.test(nrc)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "NRC obligatorio (1 a 8 dígitos)",
            path: ["manualNrc"],
          });
        }
      }
    }
  });

export type NuevaFacturaFormValues = z.infer<typeof nuevaFacturaFormSchema>;