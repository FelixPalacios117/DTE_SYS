# Fases — PWA de facturación electrónica (El Salvador / MH)

Objetivo de este repo: **interfaz responsive / PWA** para operar el core DTE contra la API (`DTE_BACKEND`), alineado con la **Normativa de Cumplimiento DTE 2.0** del Ministerio de Hacienda. Prioridad: que un usuario pueda **emitir FE v2, transmitir al Sistema de Transmisión y obtener PDF con sello real** en ambiente `00`. El módulo de taller **no entra** en estas fases.

Convención: cada fase asume la **misma fase o superior** en el backend, salvo donde se indica mock **explícito y temporal**.

**Datos:** esta PWA **no conecta a ninguna base de datos**. Toda persistencia va a la API (`DTE_BACKEND`), con **PostgreSQL** dedicado (Docker / hosting propio).

**Carga referencia (taller chico):** **≤ 25** facturas/día (máximo), **1 cajero** operando a la vez, ~20 fotos/día cuando exista el módulo taller. UX simple; transmisión con espera breve en la misma pantalla; **sin** colas offline complejas al inicio.

---

## Normativa DTE 2.0 — qué exige el front

| Tema | Requisito 2.0 en UI |
|------|---------------------|
| FE consumidor final (`01`) | Mostrar y enviar JSON con **`identificacion.version: 2`**; badge **DTE-01 · V2** en detalle |
| Direcciones | Capturar **distrito** en emisor, clientes y receptor manual (catálogo MH) |
| Validación | Errores Ajv del API mapeados a campos (no solo toast genérico) |
| Transmisión | Estados MH: **procesado / rechazado / observado** (no confundir con “transmitido” sin sello) |
| Contingencia local | **Sin emisor paralelo** ni `localStorage` fiscal (retirado MVP v1); si API cae, error visible — cola de reintento en Fase 9 PWA |
| Tipos futuros | CCF `03` → versión **4**; notas → versión **4**; invalidación → flujo evento **v3** |

Documentación oficial: [factura.gob.sv](https://www.factura.gob.sv) · Schemas: [herson/dte-json-schemas](https://github.com/herson/dte-json-schemas) (fila v2.0).

### Línea base UI vs 2.0 (actualizado)

| Pieza | Estado |
|-------|--------|
| JSON preview (`lib/dte/json-mh.ts`) | ✅ `identificacion.version: 2` + **distrito** |
| Detalle factura | ✅ Badge **DTE-01 · V2** |
| Errores Ajv en UI | ✅ `formatDteApiError` (toasts con `instancePath`) |
| Integración MH | ✅ Banners / toasts si firma o transmisión **simulada** (`_integracion`) |
| Fallback `dte_local_*_v1` | ✅ **Eliminado**; purge al abrir la app |

El backend ya expone recepción MH real con `MH_TRANSMISSION_ENABLED=true`. El front muestra banners según `_integracion`. Inventario: [`../NORMATIVA_MH_ESTADO.md`](../NORMATIVA_MH_ESTADO.md).

**Stack:** Vite + React Router (migración desde Next — ver `MIGRACION_DTE_SYS_VITE.md`).

---

## Testing transversal (a partir de Fase 5)

A partir de Fase 5, cada fase debe incluir al menos **1 test del flujo crítico** (Playwright o Cypress) que cubra el camino feliz del entregable:

- Smoke: login → crear **FE v2** → firmar → transmitir → ver **sello MH real**
- Regresión al agregar tipos (`03` v4, `05` v4)
- Validación visual en móvil de los flujos principales

---

## Fase 0 — Fundación del proyecto

**Meta:** PWA ejecutable, conectada al API y lista para crecer.

| Entregable | Detalle |
|------------|---------|
| Vite + React 19 + React Router + TypeScript | Estructura `src/pages/`, `components/`, `lib/` |
| Tailwind + shadcn/ui | Layout base responsive (mobile-first) |
| Cliente API | `VITE_API_URL`; script `generate:api` desde OpenAPI (cuando exista Swagger) |
| TanStack Query | Provider y patrón de fetch autenticado |
| Variables de entorno | `.env.example` documentado |

**Criterio de hecho:** `pnpm dev` carga home; llama a `GET /v1/health` del API y muestra estado.

**Backend requerido:** Fase 0.

**Estado:** ✅ Implementado (Next 15, Tailwind 4, shadcn base, TanStack Query, cliente API, pantalla health).

---

## Fase 1 — Auth y configuración del emisor

**Meta:** Acceso seguro y pantalla para datos fiscales de la empresa.

| Entregable | Detalle |
|------------|---------|
| Login / logout | Formulario; manejo de token o cookie según API |
| Rutas protegidas | Middleware o guard en layout autenticado |
| Onboarding emisor | Formulario NIT, NRC, razón social, dirección (**depto, municipio, distrito**, complemento), actividad |
| Credenciales MH (test) | UI para usuario/clave API (solo admin); sin mostrar secretos tras guardar |
| Certificado `.p12` | Upload con advertencias; no almacenar en `localStorage` |

**Criterio de hecho:** usuario entra, completa emisor y ve confirmación; refresh no pierde sesión.

**Backend requerido:** Fase 1A (login funciona sin P12). Formulario emisor/P12 consume Fase 1B cuando esté lista; puede mostrarse deshabilitado mientras tanto.

**Estado:** ✅ Implementado (pantalla login/registro, auth context + token storage con cookies, middleware de rutas protegidas, pantalla `/configuracion` con tabs de datos emisor, credenciales MH y subida de certificado .p12).

---

## Fase 2 — Catálogos y maestros

**Meta:** Pantallas CRUD y datos para armar facturas.

| Entregable | Detalle |
|------------|---------|
| Clientes | Lista, alta, edición (búsqueda por nombre/NIT) |
| Productos/servicios | Lista, alta, tributos y unidad desde catálogos API |
| Selects de catálogos MH | Cargados desde API; estados de carga y error |
| UX móvil | Listas compactas; FAB o botón fijo "Nuevo" |

**Criterio de hecho:** crear cliente y producto; usarlos en borrador (fase siguiente).

**Backend requerido:** Fase 2.

**Estado:** ✅ Implementado (Catálogos oficiales MH CAT-011, CAT-012, CAT-013, CAT-014, CAT-015, CAT-022; CRUD Clientes con modal, búsqueda y badges de documento/NRC; CRUD Productos/Servicios con modal, IVA 13%, unidades y formato de precio; navegación completa en AppShell para desktop y móvil).

---

## Fase 3 — Emitir y firmar factura (FE `01` — Normativa 2.0)

**Meta:** Formulario completo de factura consumidor final **schema v2** con capacidad de firma. Fusiona emisión y firma en un solo flujo de pantalla.

| Entregable | Detalle |
|------------|---------|
| Pantalla "Nueva factura" | Tipo `01`, **`identificacion.version: 2`** vía API |
| Líneas de detalle | Agregar/quitar ítems; cantidades, precios, descuentos |
| Totales en vivo | Coherentes con API (o cálculo espejo + validación al guardar) |
| Receptor | Selector cliente o consumidor final |
| Guardar borrador | `POST` borrador; mensajes de error **Ajv `DTE-FE-v2`** traducidos a campo |
| Validación | React Hook Form + Zod alineado con DTOs API |
| Detalle borrador | Resumen legible (emisor, receptor, líneas, totales) |
| Acción "Firmar" | Confirmación en detalle del borrador; estado `FIRMADO` en UI |
| Bloqueos | No transmitir si falta certificado o hay errores de validación |

**Criterio de hecho:** borrador guardado visible en listado "Borradores"; flujo borrador → firmado con feedback claro.

**Backend requerido:** Fase 3 + Fase 4 (firma).

**Estado:** ✅ **Cierre funcional 2.0 en UI** — emitir, firmar, listar y detalle con FE v2; distrito en emisor/cliente; sin `localStorage` fiscal v1.

**Pendiente menor (opcional):** mapear cada error Ajv a campo en el formulario “Nueva factura” (hoy toast detallado).

**Nota:** la Fase 4 del backend (firma JWS) es un endpoint; del lado UI es un botón + cambio de estado, por eso se fusiona aquí.

---

## ~~Fase 4~~ — Absorbida en Fase 3

> La UI de firma (botón + confirmación + cambio de estado visual) no justifica una fase independiente. Todo el flujo emitir → firmar está en la Fase 3 del front. La numeración salta a Fase 5 para mantener sincronía con el backend.

---

## Fase 5 — Transmisión a Hacienda (Sistema de Transmisión 2.0)

**Meta:** **Primera FE v2 aceptada por MH** desde la UI (ambiente `00`) con **sello real**.

| Entregable | Detalle |
|------------|---------|
| Botón "Transmitir al MH" | Solo en documentos firmados (payload **v2**) |
| Estados UX | Enviando…, **procesado** (sello), rechazado, observado — textos del catálogo MH |
| Pantalla resultado | `codigoGeneracion`, sello, `fhProcesamiento`, observaciones; copiar al portapapeles |
| Listado por estado | Filtros alineados a ciclo: borrador / firmado / procesado / rechazado / observado / invalidado |
| **Test e2e** | Playwright: login → crear factura → firmar → transmitir → verificar sello en pantalla |

**Criterio de hecho:** usuario completa emisión test sin Postman; sello visible en pantalla.

**Backend requerido:** Fase 5 — **hito crítico del producto**.

**Estado:** ✅ **Implementado** (cliente MH `/seguridad/auth` y `/fesv/recepciondte` listos en backend detrás de `MH_TRANSMISSION_ENABLED=true`; UI distingue `PROCESADO`, `OBSERVADO` y `RECHAZADO`, con aviso si faltan credenciales MH).

---

## Fase 6 — Documentos, PDF y consulta

**Meta:** Uso diario post-emisión.

| Entregable | Detalle |
|------------|---------|
| Listado documentos emitidos | Paginación, rango de fechas, búsqueda por código |
| Detalle DTE | Historial de estados y respuesta MH |
| Descarga / vista PDF | Enlace o visor embebido |
| QR en detalle | Imagen del QR de consulta pública (si API lo expone) |
| Navegación móvil | Tabs: Inicio / Emitir / Documentos / Más |

**Criterio de hecho:** abrir factura aceptada y descargar PDF desde el celular.

**Backend requerido:** Fase 6.

---

## Fase 7 — CCF (`03` v4) y selector de tipo documento

**Meta:** Soportar crédito fiscal en UI bajo **Normativa 2.0**.

| Entregable | Detalle |
|------------|---------|
| Selector `01` vs `03` | FE **v2** vs CCF **`identificacion.version: 4`** |
| Formulario CCF | Campos específicos receptor crédito fiscal |
| Listado unificado | Misma tabla con columna tipo DTE |

**Criterio de hecho:** CCF transmitido en test desde la app.

**Backend requerido:** Fase 7.

---

## Fase 8 — Notas de crédito (v4), invalidación (evento v3)

**Meta:** Corregir documentos ya sellados desde la UI según **eventos MH 2.0**.

| Entregable | Detalle |
|------------|---------|
| Crear NC desde factura | Prellenar documento relacionado; schema **NCE v4** |
| Flujo invalidación | Motivo CAT; confirmación; espera respuesta MH (no solo estado local) |
| Estados | Documento "invalidado" visible y distinguible |

**Criterio de hecho:** invalidar o anular según API en ambiente test con trazabilidad en pantalla.

**Backend requerido:** Fase 8.

---

## Fase 9 — PWA y experiencia móvil

**Meta:** Mejor experiencia en tablet/teléfono (sin módulo taller).

| Entregable | Detalle |
|------------|---------|
| `manifest.webmanifest` + iconos | Instalable "Agregar a pantalla de inicio" |
| Service worker (Serwist) | Shell offline, assets en caché |
| Cola borradores (opcional) | Guardar borrador local si falla red; reintentar envío API |
| HTTPS en staging | Prerequisito para probar PWA y permisos reales |

**Criterio de hecho:** instalar PWA en Android/iOS; usar listado y PDF con conexión normal.

**Backend requerido:** API estable (Fase 6+). **No depende de contingencia MH del backend (Fase 9 backend).**

**Nota:** fotos de vehículos / taller → **futuro**, otro documento de fases.

---

## Fase 10 — Producción y endurecimiento

**Meta:** UI lista para ambiente `01` con salvaguardas.

| Entregable | Detalle |
|------------|---------|
| Badge ambiente | MUY visible: PRUEBAS vs PRODUCCIÓN |
| Permisos UI | Solo admin cambia ambiente o credenciales prod |
| Mensajes legales | Aviso antes de transmitir en producción |
| Errores MH | Mapeo amigable de códigos frecuentes |

**Criterio de hecho:** primera emisión prod supervisada sin confundir ambiente test.

**Backend requerido:** Fase 10.

---

## Orden recomendado (resumen)

```
0 Fundación → 1 Login/Emisor (+ distrito) → 2 Clientes/Productos
→ 3 Emitir+Firmar FE v2 ★ → 5 Transmitir MH real ★ → 6 PDF/Listado
→ 7 CCF v4 → 8 NC v4 / Invalidación v3 → 9 PWA → 10 Producción
```

**Hito principal:** **Fase 5** (transmitir **FE v2** y ver **sello MH**). **MVP usable:** **Fase 6**.

**Prerrequisito:** backend cierra **Fase 3 Ajv v2** antes de considerar Fase 5 front “hecha”.

---

## Sincronización con el backend

| Fase web | Fase API mínima | Nota |
|----------|-----------------|------|
| 0 | 0 | ✅ Ambos listos |
| 1 | **1A** (login). 1B para emisor/P12 | Login funciona sin P12; formulario emisor se habilita con 1B |
| 2 | 2 | |
| 3 (emitir + firmar FE v2) | 3 + 4 | Cierre Ajv v2 en API; front actualiza JSON preview y distrito |
| 5 | 5 | **Hito crítico** — recepción real, no simulación |
| 6 | 6 | **MVP usable** |
| 7 | 7 | |
| 8 | 8 | |
| 9 | 6+ (API estable) | PWA **no** depende de contingencia MH (F9 backend) |
| 10 | 10 | |

Si el API va adelantado, el front puede usar mocks solo en Fases 0–2; a partir de **Fase 3** conviene integración real.

---

## Fuera de alcance (hasta nuevo aviso)

- Módulo taller (OT, placas, fotos `capture`)
- Portal del receptor (solo emisor)
- Multi-idioma

---

## Stack recordatorio (este repo)

Next.js 15 · React 19 · TypeScript · Tailwind · shadcn/ui · TanStack Query · React Hook Form · Zod · cliente OpenAPI · PWA (Serwist) en Fase 9.

**Normativa:** Ministerio de Hacienda SV — **DTE 2.0** (schemas v2/v3/v4 según tipo; ver `DTE_BACKEND/FASES.md`).
