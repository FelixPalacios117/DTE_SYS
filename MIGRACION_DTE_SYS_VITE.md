# Migración in-place en `DTE_SYS`: Next.js → Vite + React Router

Guía para **rehacer el front dentro del mismo repositorio y carpeta `DTE_SYS`** (sin `DTE_WEB` ni copia paralela del proyecto), con **React 19 + Vite + React Router 7**, manteniendo el **mismo producto** (facturas DTE, taller, clientes, catálogo, configuración, PWA, tema oscuro, API Nest en `DTE_BACKEND`).

Pensada para ejecutar por fases en una rama Git, con checklist de paridad al final.

---

## 0. Decisión de alcance (mismo repo `DTE_SYS`)

| Criterio | Decisión |
|----------|----------|
| **Ubicación** | Solo `c:\Users\felix\Desktop\DTE\DTE_SYS` — mismo nombre de carpeta, mismo lugar en el monorepo |
| **Backend** | **Sin cambios** — `DTE_BACKEND` y `VITE_API_URL` → `http://localhost:3001/v1/...` |
| **URLs en el navegador** | Iguales: `/`, `/login`, `/facturas`, `/taller`, etc. |
| **Git** | Rama dedicada, p. ej. `feat/dte-sys-vite`; merge a `main` cuando §12 esté verde |
| **Rollback** | Tag o commit antes de borrar Next: `pre-vite-dte-sys` |

### Lo que NO se hace

- No crear `DTE_WEB`, `DTE_SYS_v2` ni duplicar el monorepo.
- No mantener Next y Vite como dos apps publicadas a la vez en la misma carpeta (conflictos de `package.json`, `.next` vs `dist`).

### Convivencia temporal **solo dentro de `src/`** (durante 1–3 días de migración)

Mientras migras, puede existir **a la vez**:

- `src/app/**` (Next, legado) — **se elimina al final**
- `src/pages/**`, `src/main.tsx`, `index.html` (Vite, nuevo)

El script `npm run dev` debe apuntar **solo a Vite** en cuanto el paso 1 del §11 funcione. Hasta entonces, guarda el script Next como referencia en el commit anterior o como `dev:next` **un solo día** si hace falta comparar.

---

## 0.1 Estructura de carpetas: antes → después (todo en `DTE_SYS`)

### Antes (Next)

```text
DTE_SYS/
  index.html                    # (no existía — Next generaba HTML)
  next.config.ts
  next-env.d.ts
  package.json                  # next, eslint-config-next
  postcss.config.mjs
  public/
  src/
    middleware.ts
    app/
      layout.tsx
      globals.css
      login/page.tsx
      not-found.tsx
      (authenticated)/
        layout.tsx
        loading.tsx
        page.tsx
        facturas/...
        taller/...
        clientes/...
        productos/...
        configuracion/...
    components/
    lib/
```

### Después (Vite — objetivo final)

```text
DTE_SYS/
  index.html                    # entry Vite (root del proyecto)
  vite.config.ts
  vite-env.d.ts                 # tipos import.meta.env
  tsconfig.json                 # sin plugin "next"
  tsconfig.node.json            # opcional, para vite.config
  package.json                  # vite, @vitejs/plugin-react, react-router-dom
  postcss.config.mjs            # se mantiene (Tailwind 4)
  public/                       # sin cambios de contenido
  dist/                         # build (reemplaza .next/)
  src/
    main.tsx
    App.tsx                     # o routes.tsx exportado desde main
    routes.tsx
    layouts/
      AuthenticatedLayout.tsx   # contenido de (authenticated)/layout.tsx
    pages/
      DashboardPage.tsx
      LoginPage.tsx
      FacturasPage.tsx
      NuevaFacturaPage.tsx
      FacturaDetallePage.tsx
      TallerPage.tsx
      TallerNuevaPage.tsx
      TallerDetallePage.tsx
      ClientesPage.tsx
      ProductosPage.tsx
      ConfiguracionPage.tsx
      NotFoundPage.tsx
    styles/
      globals.css               # movido desde src/app/globals.css
    components/                 # misma carpeta, imports actualizados
    lib/                        # misma carpeta, env VITE_*
```

### Archivos a **eliminar** al cerrar la migración (checklist §12 verde)

```text
.next/
next.config.ts
next-env.d.ts
src/middleware.ts
src/app/                        # árbol completo App Router
src/lib/navigation/safe-router.ts   # opcional: reescribir o borrar
src/components/providers/navigation-rejection-guard.tsx  # solo era workaround Next
```

Añadir a `.gitignore` (si no están):

```gitignore
.next/
dist/
```

---

## 0.2 Flujo Git recomendado (mismo repo)

```bash
cd DTE_SYS
git checkout -b feat/dte-sys-vite
git tag pre-vite-dte-sys    # opcional, antes del primer commit grande
```

Commits sugeridos (granulares):

1. `chore(dte-sys): add vite scaffold alongside next`
2. `refactor(dte-sys): pages and react-router`
3. `refactor(dte-sys): remove next imports from components`
4. `chore(dte-sys): drop next, remove src/app`

No mezclar “borrar Next” con “añadir Vite” en un solo commit gigante si quieres revisar diff.

---

## 1. Inventario actual (Next) → destino en el mismo `DTE_SYS`

### 1.1 Rutas

| URL | Archivo Next actual | Archivo Vite en `DTE_SYS` |
|-----|---------------------|---------------------------|
| `/` | `src/app/(authenticated)/page.tsx` | `src/pages/DashboardPage.tsx` |
| `/login` | `src/app/login/page.tsx` | `src/pages/LoginPage.tsx` |
| `/facturas` | `src/app/(authenticated)/facturas/page.tsx` | `src/pages/FacturasPage.tsx` |
| `/facturas/nueva` | `.../facturas/nueva/page.tsx` | `src/pages/NuevaFacturaPage.tsx` |
| `/facturas/:id` | `.../facturas/[id]/page.tsx` | `src/pages/FacturaDetallePage.tsx` |
| `/taller` | `.../taller/page.tsx` | `src/pages/TallerPage.tsx` |
| `/taller/nueva` | `.../taller/nueva/page.tsx` | `src/pages/TallerNuevaPage.tsx` |
| `/taller/:id` | `.../taller/[id]/page.tsx` | `src/pages/TallerDetallePage.tsx` |
| `/clientes` | `.../clientes/page.tsx` | `src/pages/ClientesPage.tsx` |
| `/productos` | `.../productos/page.tsx` | `src/pages/ProductosPage.tsx` |
| `/configuracion` | `.../configuracion/page.tsx` | `src/pages/ConfiguracionPage.tsx` |
| `*` | `src/app/not-found.tsx` | `src/pages/NotFoundPage.tsx` |

`src/app/(authenticated)/layout.tsx` → `src/layouts/AuthenticatedLayout.tsx` + rutas anidadas en `src/routes.tsx`.

### 1.2 Reutilizar casi sin tocar (~85 %)

- `src/components/**`
- `src/lib/**` (tras cambiar env en `config.ts` y `taller-display-name.ts`)
- `public/**`

### 1.3 Reemplazar (Next-only)

| Pieza Next | Sustituto Vite |
|------------|----------------|
| `src/middleware.ts` | `ProtectedLayout` + `Navigate` |
| `next/link` | `react-router-dom` `Link` + prop `to` |
| `next/navigation` | `useNavigate`, `useLocation`, `useSearchParams`, `useParams` |
| `use(params)` (React 19 + dynamic segments) | `useParams()` |
| `next/font/google` en `app/layout.tsx` | `<link>` en `index.html` |
| `next/image` | `<img>` |
| `NEXT_PUBLIC_*` | `VITE_*` + `import.meta.env` |
| `metadata` / `viewport` | `index.html` + `public/manifest.webmanifest` |

Grep antes del cierre:

```bash
# desde DTE_SYS
rg "from \"next" src
rg "next/" src
rg "NEXT_PUBLIC" src
```

Resultado esperado: **cero coincidencias**.

---

## 2. Fase A — Scaffold Vite **dentro de `DTE_SYS`**

Trabajar siempre:

```bash
cd c:\Users\felix\Desktop\DTE\DTE_SYS
```

### 2.1 Dependencias

**Quitar** (al final de la fase D; durante A puedes tener ambos unas horas):

- `next`, `eslint-config-next`

**Añadir**:

```bash
npm install react-router-dom
npm install -D vite @vitejs/plugin-react vite-plugin-pwa
```

**Mantener** (ya en el proyecto): `@tanstack/react-query`, `js-cookie`, `sonner`, `next-themes`, Tailwind 4, etc.

### 2.2 Archivos nuevos en la raíz de `DTE_SYS`

| Archivo | Rol |
|---------|-----|
| `index.html` | `<div id="root">`, fuentes, manifest, script `src/main.tsx` |
| `vite.config.ts` | alias `@` → `./src`, puerto `3003`, PWA solo prod |
| `vite-env.d.ts` | `VITE_API_URL`, `VITE_TALLER_DISPLAY_NAME`, … |

`vite.config.ts` (mínimo):

```ts
import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      devOptions: { enabled: false },
      manifest: false,
    }),
  ],
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
  server: {
    port: 3003,
    strictPort: true,
  },
});
```

### 2.3 `package.json` scripts (estado final en `DTE_SYS`)

```json
{
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "lint": "eslint src"
  }
}
```

Durante migración (opcional, 1 día):

```json
"dev:next": "next dev -p 3003"
```

Eliminar `dev:next` cuando `npm run dev` (Vite) sustituya el flujo diario.

### 2.4 Variables de entorno (mismo archivo `.env.local` en `DTE_SYS`)

Renombrar en `.env.example` y `.env.local`:

```env
# Antes: NEXT_PUBLIC_API_URL=http://localhost:3001
VITE_API_URL=http://localhost:3001

# Opcional, paridad con branding login:
# VITE_TALLER_DISPLAY_NAME=...
# VITE_TALLER_TAGLINE=...
```

Archivos a actualizar en `src/lib`:

- `src/lib/api/config.ts`
- `src/lib/branding/taller-display-name.ts`
- Mensajes de error en UI que citen `NEXT_PUBLIC_API_URL` → `VITE_API_URL`

`src/lib/api/config.ts`:

```ts
const DEFAULT_API_URL = "http://localhost:3001";

export function getApiBaseUrl(): string {
  const fromEnv = import.meta.env.VITE_API_URL?.trim();
  const base = fromEnv && fromEnv.length > 0 ? fromEnv : DEFAULT_API_URL;
  return base.replace(/\/$/, "");
}
```

### 2.5 TypeScript (`tsconfig.json` en `DTE_SYS`)

- Quitar `plugins: [{ "name": "next" }]`
- `jsx`: `"react-jsx"` (no `"preserve"`)
- `include`: `["src"]` — **sin** `.next/types`
- Mantener `"paths": { "@/*": ["./src/*"] }`

---

## 3. Fase B — Entrypoint (reemplaza `src/app/layout.tsx`)

### 3.1 `index.html` (raíz `DTE_SYS`)

- `lang="es"`, viewport, theme-color, `manifest.webmanifest`
- Fuentes Google (reemplazo de `next/font`):

```html
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:ital,wght@0,400..800;1,400..800&family=Montserrat:ital,wght@0,700..900;1,700..900&display=swap" rel="stylesheet" />
```

En `src/styles/globals.css`, asegurar:

```css
:root {
  --font-jakarta: "Plus Jakarta Sans", system-ui, sans-serif;
}
```

(o que `--font-sans` siga apuntando a Plus Jakarta Sans como hoy).

### 3.2 `src/main.tsx`

```tsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { QueryProvider } from "@/components/providers/query-provider";
import { AuthProvider } from "@/lib/auth/auth-context";
import { Toaster } from "@/components/ui/sonner";
import { PwaRegister } from "@/components/providers/pwa-register";
import { AppRoutes } from "@/routes";
import "@/styles/globals.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <ThemeProvider
        attribute="class"
        defaultTheme="dark"
        enableSystem={false}
        storageKey="dte-sys-theme"
        disableTransitionOnChange
      >
        <QueryProvider>
          <AuthProvider>
            <AppRoutes />
            <Toaster richColors position="top-right" />
            <PwaRegister />
          </AuthProvider>
        </QueryProvider>
      </ThemeProvider>
    </BrowserRouter>
  </StrictMode>,
);
```

### 3.3 `src/routes.tsx` + `src/layouts/AuthenticatedLayout.tsx`

Portar lógica de:

- `src/app/(authenticated)/layout.tsx` → layout con `Outlet`
- `src/middleware.ts` → `Navigate` si no hay sesión

`ProtectedLayout` (resumen):

- `auth.status === "loading"` → spinner hero
- `auth.status === "unauthenticated"` → `<Navigate to="/login" replace state={{ from: location.pathname }} />`
- autenticado → `NavigationProgress` + `AppShell` + `<Outlet />`

`PublicOnlyLogin`:

- Si ya autenticado → `<Navigate to="/" replace />`

Login post-éxito:

```ts
const location = useLocation();
const from = (location.state as { from?: string } | null)?.from ?? "/";
navigate(from, { replace: true });
```

**Redirect query `?redirect=`** (hoy en middleware Next): opcional paridad leyendo `searchParams.get("redirect")` además de `location.state.from`.

---

## 4. Fase C — Mover páginas **sin salir de `DTE_SYS`**

### 4.1 Orden de operaciones (PowerShell, rutas absolutas)

```powershell
$root = "c:\Users\felix\Desktop\DTE\DTE_SYS"
New-Item -ItemType Directory -Force -Path "$root\src\styles", "$root\src\pages", "$root\src\layouts"
Copy-Item "$root\src\app\globals.css" "$root\src\styles\globals.css"
Copy-Item "$root\src\app\(authenticated)\page.tsx" "$root\src\pages\DashboardPage.tsx"
Copy-Item "$root\src\app\login\page.tsx" "$root\src\pages\LoginPage.tsx"
# … resto según tabla §1.1 (facturas, taller, clientes, productos, configuracion, not-found)
```

En cada `*Page.tsx`:

1. Cambiar `export default function X` → mantener nombre de componente o renombrar export (`export default function DashboardPage`).
2. Aplicar tabla de imports §4.2.
3. Quitar `"use client"` (opcional en Vite; no hace daño dejarlo al principio).

### 4.2 Tabla mecánica imports

| Antes | Después |
|-------|---------|
| `import Link from "next/link"` | `import { Link } from "react-router-dom"` |
| `<Link href="...">` | `<Link to="...">` |
| `useRouter()` | `useNavigate()` |
| `router.push(x)` | `navigate(x)` |
| `router.replace(x)` | `navigate(x, { replace: true })` |
| `usePathname()` | `useLocation().pathname` |
| `useSearchParams()` from `next/navigation` | `useSearchParams()` from `react-router-dom` |
| `const { id } = use(params)` | `const { id } = useParams();` + guard si `!id` |

### 4.3 Componentes compartidos en `DTE_SYS/src/components` (misma carpeta)

| Archivo | Cambio |
|---------|--------|
| `layout/app-shell.tsx` | Link + navigate + pathname |
| `layout/navigation-progress.tsx` | `useLocation`, `useNavigation()`; eliminar dependencia de Next pending |
| `layout/command-palette.tsx` | `useNavigate` |
| `taller/ficha-ingreso-form.tsx` | Link + navigate |
| `taller/vehicle-directory-card.tsx` | Link `to=` |
| `ui/pro-express-logo.tsx` | `<img src="..." alt="" width height />` |
| `providers/pwa-register.tsx` | SW solo si `import.meta.env.PROD` |

### 4.4 Páginas dinámicas

**`FacturaDetallePage.tsx` / `TallerDetallePage.tsx`:**

- Eliminar `use(params)` y `params: Promise<{ id }>`.
- Usar `const { id } = useParams<{ id: string }>();`

---

## 5. Fase D — Cerrar Next en el mismo repo

Cuando `npm run dev` (Vite) y `npm run build` pasen:

```bash
cd DTE_SYS
npm uninstall next eslint-config-next
```

Borrar:

- `.next/`
- `next.config.ts`, `next-env.d.ts`
- `src/middleware.ts`
- `src/app/` (árbol completo)

Actualizar `.env.example` solo con prefijo `VITE_`.

`npm install` limpio si hace falta regenerar lockfile **solo en `DTE_SYS/package-lock.json`**.

---

## 6. Tailwind, PostCSS, PWA (sin cambiar carpeta `public/`)

- `postcss.config.mjs` se queda en `DTE_SYS`.
- `src/styles/globals.css` conserva `@import "tailwindcss"`, shadcn, tw-animate.
- PWA: `vite-plugin-pwa` con `devOptions.enabled: false`; API en otro host → SW no intercepta `VITE_API_URL`.

---

## 7. Build y despliegue desde `DTE_SYS`

```bash
cd DTE_SYS
npm run build    # → dist/
npm run preview  # prueba producción local
```

Servidor estático: **fallback SPA** a `index.html` para `/facturas/nueva`, etc.

---

## 8. Orden de implementación (mismo repo, para dev o IA)

| # | Tarea en `DTE_SYS` | Verificación |
|---|-------------------|--------------|
| 1 | `index.html`, `vite.config.ts`, `main.tsx`, `routes` vacías | `npm run dev` → pantalla login |
| 2 | Copiar `globals.css` → `styles/` | Estilos OK |
| 3 | `LoginPage` + auth | Entra a `/` |
| 4 | `AuthenticatedLayout` + `AppShell` + `DashboardPage` | Shell lateral |
| 5 | Facturas (3 páginas) | Paridad listado/detalle/nueva |
| 6 | Taller (3 páginas) + componentes Link | Kanban, vehículos, ficha |
| 7 | Clientes, productos, configuración | CRUD |
| 8 | Actualizar todos los `components` | `rg next` = 0 |
| 9 | `npm uninstall next`, borrar `src/app` | build + preview |
| 10 | Checklist §9 | Release |

---

## 9. Checklist de paridad (igual que hoy)

### Auth y shell

- [ ] Login / register
- [ ] Modo demo sin API
- [ ] Logout
- [ ] Cookie `dte_access_token` (mismo `token-storage.ts`)
- [ ] Tema oscuro `dte-sys-theme`
- [ ] Sidebar + Ctrl+B, Command palette Ctrl+K, Ctrl+N → nueva factura

### DTE, taller, catálogos

- [ ] Mismas funciones que con Next (ver lista detallada en commits anteriores / QA manual)

### Técnico `DTE_SYS`

- [ ] `VITE_API_URL` en `.env.local`
- [ ] Sin `next` en `package.json`
- [ ] Sin carpeta `src/app`
- [ ] `dist/` desplegable con fallback SPA

---

## 10. Estimación

| Perfil | Tiempo |
|--------|--------|
| Migración in-place conociendo el repo | 2–4 días |
| IA + revisión humana | ~3 días con checklist §8 |

---

## 11. Prompt para otra IA (mismo repo `DTE_SYS`)

```text
Migra DTE_SYS de Next.js a Vite + React Router IN-PLACE:
- Trabaja solo en c:\Users\felix\Desktop\DTE\DTE_SYS (NO crear DTE_WEB).
- Sigue MIGRACION_DTE_SYS_VITE.md secciones 0–8.
- Crea index.html, vite.config.ts, src/main.tsx, src/routes.tsx, src/pages/*, src/styles/globals.css.
- Reutiliza src/components y src/lib; sustituye next/* y NEXT_PUBLIC_* por VITE_*.
- Al terminar: desinstala next, elimina src/app, middleware, next.config.ts.
- No modificar DTE_BACKEND.
- Completar checklist §9 antes de dar por cerrado.
```

---

## 12. Referencias

- [Vite](https://vite.dev/)
- [React Router](https://reactrouter.com/)
- [vite-plugin-pwa](https://vite-pwa-org.netlify.app/)

---

*Documento para migración **in-place** en `DTE_SYS` dentro del monorepo `DTE`. No usar carpeta paralela salvo emergencia/rollback manual.*