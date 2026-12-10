# DTE_SYS — PWA facturación y taller (El Salvador)

Front **Vite + React 19 + React Router** del producto **DTE** (sistema independiente). Consume solo la API en `DTE_BACKEND`; sin bases de datos ni apps hermanas en el cliente.

## Arranque local

```bash
cd DTE_SYS
cp .env.example .env.local   # VITE_API_URL=http://localhost:3001
npm install
npm run dev                  # http://localhost:3003
```

En paralelo: API NestJS en `DTE_BACKEND` (puerto `3001`).

## Documentación MH / normativa 2.0

| Documento | Contenido |
|-----------|-----------|
| [`../NORMATIVA_MH_ESTADO.md`](../NORMATIVA_MH_ESTADO.md) | **Qué hay / qué falta**, ambiente prueba `00` vs producción `01`, prueba real contra MH |
| [`ROADMAP_PRUEBAS.md`](../ROADMAP_PRUEBAS.md) | Checklists de smoke y homologación |
| [`MIGRACION_DTE_SYS_VITE.md`](MIGRACION_DTE_SYS_VITE.md) | Migración Next → Vite (hecha) |
| [`FASES.md`](FASES.md) | Fases UI |

## Build

```bash
npm run build
npm run preview
```

Servir `dist/` con fallback SPA a `index.html` en producción.