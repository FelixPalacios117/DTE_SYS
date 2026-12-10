#!/usr/bin/env node
/**
 * Fase 0: placeholder. Cuando DTE_BACKEND exponga OpenAPI (Swagger),
 * reemplazar por openapi-typescript o @hey-api/openapi-ts apuntando a:
 *   ${API_URL}/api-docs-json  (o ruta equivalente Nest)
 */
const url = process.env.OPENAPI_URL ?? "http://localhost:3001/api-docs-json";

console.log(`[generate:api] Pendiente: descargar esquema desde ${url}`);
console.log(
  "Instala el generador cuando exista el backend, p. ej.: npx openapi-typescript",
);
process.exit(0);