# Hora Clara
- Leer este archivo, PROJECT_STATUS.md y git status antes de continuar.
- Migración incremental en el mismo repositorio. Los archivos estáticos originales permanecen intactos hasta verificar paridad y respaldos.
- Next App Router / TypeScript / Tailwind; Prisma PostgreSQL (Neon); Auth.js estable con credenciales y JWT revocable mediante sessionVersion.
- Toda operación protegida verifica usuario activo, versión de sesión y cambio de contraseña; acceso financiero exige Membership explícita incluso para superadmin.
- Nunca versionar secretos ni registrar contraseñas. Sin registro público, OAuth, timbrado CFDI ; publicación a producción autorizada por el usuario para UI, landing y posteriores mejoras de seguridad.
- Documentos: cálculos centrales precisos, descuentos antes de impuestos por concepto, snapshots definitivos inmutables, pagos separados de ingresos proyectados.
- No ejecutar cambios destructivos en producción. Importación futura transaccional con vista previa y validación de formatos originales.
- Búsquedas dirigidas, parches incrementales, comunicación breve; no declarar paridad sin pruebas.
- Prisma 7 usa prisma.config.ts y @prisma/adapter-pg. Override effect 3.22.1 corrige alerta transitiva del CLI; revisar al actualizar Prisma.
- Integración: npm run build y npm run test:integration; usa PostgreSQL 17 Docker temporal en localhost (puertos 55437/3218) y lo elimina al finalizar. Nunca apuntar estas pruebas a datos reales.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
- Simulador: src/lib/simulator separa validación, motor Decimal, importación y servicios transaccionales. No usar Number para cálculos monetarios; convertir solo para proporciones visuales. Cambios a escenarios/borradores requieren revisión optimista y membresía vigente.

- Operación: src/lib/operations separa esquemas, servicios, cálculos, reportes y respaldos. Mutaciones mediante workspaceMutation, con rol adicional ADMIN para identidad/importación completa.
- Nunca recalcular o modificar un documento definitivo por cambios de cliente/tarifa/plantilla. Cobros efectivos solo mediante pagos; recibos no duplican ingresos. BillingClaim único por espacio/fuente; folios, pagos e importaciones transaccionales.
- Dentro de una transacción PostgreSQL, consultas secuenciales; no Promise.all sobre su única conexión. Mantener logging.serverFunctions=false para no registrar datos fiscales/bancarios.
- PDF generado por @react-pdf/renderer y previsualizado desde el mismo archivo con PDF.js. scripts/pdf-assets.mjs copia activos públicos de la librería en dev/build; no publicar activos privados ni logotipos fuera del espacio autorizado.
- Pruebas principales: npm test, npm run test:simulator, npm run test:finance, npm run test:integration. La integración crea/elimina su propio PostgreSQL Docker y nunca utiliza .env del usuario como destino.
