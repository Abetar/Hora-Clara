# Estado de Hora Clara

## Base y conservación
- Repositorio original conservado: HEAD eb09f14, etiqueta hora-clara-pre-fullstack-20261215. Archivos estáticos originales sin modificar; sin despliegue público ni push.
- Next 16.5.2, React 19.3.1, Prisma 7.10.1/PostgreSQL, Auth.js estable, Argon2id. Acceso con un espacio directo; selección solo para varios. Sesiones revocables y permisos comprobados en servidor.
- Migraciones aditivas identity, simulator y 202612160002_operations aplicadas al entorno Neon configurado. Sin reemplazar registros ni credenciales.

## Módulos implementados y accesibles
- Simulador Decimal, borradores y escenarios por espacio; tarifas originales e ISR 2026 sin extrapolar otros años.
- Clientes/datos fiscales, proyectos y tarifas particulares; horas manuales y cronómetro persistente con pausa/reanudación y registro transaccional; CSV.
- Gastos únicos, mensuales y anuales, costos internos/trasladables, pagos parciales, deducibilidad/acreditamiento y prevención de cobro repetido por periodo.
- Documentos: cotización, cuenta de cobro y recibo vinculado a un pago real. Wizard de cinco pasos con cliente inline, importación selectiva de horas/gastos, conceptos manuales/reordenables, descuentos múltiples/seleccionados/generales, impuestos y diseños.
- Borradores automáticos en PostgreSQL, revisiones optimistas, finalización con folios transaccionales, copias históricas inmutables, duplicación, cancelación controlada, pagos parciales y saldos derivados.
- Tres diseños base y plantillas guardadas, logo/colores/tipografía/columnas/notas/banco/pie. PDF vectorial multipágina con tabla repetida y acentos. Vista previa interna PDF.js del mismo PDF descargable.
- Resumen distingue horas facturables, documentos emitidos y dinero recibido; descuentos separados de gastos; CSV. Ajustes comerciales/fiscales/bancarios con permiso ADMIN del espacio.
- Exportación/restauración JSON completa sin usuarios/secretos, vista previa, deduplicación, conflictos y transacción. Formatos originales base v1, documentos v2 e integral v1; preserva folios/importes/IDs de origen. Borrador histórico con datos incompletos bloquea toda la importación con error específico; no se omite silenciosamente. Cronómetro restaurado pausado al instante del respaldo.
- Compartir diseños mediante hora-clara-template v1 JSON: exportación/importación con validación y vista previa, sin registros financieros. No hay intercambio directo entre espacios en nube.

## Verificación y siguiente acción
- Pasan TypeScript, build, cuatro suites originales, seis pruebas de simulador y seis financieras, integración PostgreSQL temporal de todos los módulos, PDF multipágina, restauración nativa/histórica, idempotencia, aislamiento, concurrencia de folios y pagos.
- Navegador integrado: accesos de todos los módulos, cliente CRUD en Neon, wizard/borrador/descuento/diseño/PDF, reabrir desde historial, menú móvil y vista previa móvil. Corregidos lectura transaccional secuencial, acentos y superposición del menú.
- npm audit: cero vulnerabilidades conocidas. Datos temporales de revisión retirados. Cerrar el servidor al terminar cada revisión, como pidió el usuario.
- Siguiente: validar un respaldo real del usuario y revisar cualquier caso específico de su operación. No certificar paridad fiscal universal, timbrado CFDI ni disponibilidad de producción; no están dentro de esta etapa.

## Renovación visual · 16 diciembre 2026
- Tema global persistente compartido por operación, login y administración; botones, tarjetas, espacios, estados de foco y animaciones con movimiento reducido.
- Administración organizada en personas, espacios/permisos y actividad. Logo de Ajustes como predeterminado, cambio puntual opcional en el wizard; elegir plantilla conserva el logo del documento.
- TypeScript, build e integración PostgreSQL temporal aprobados. Navegador integrado: login y persistencia de ambos temas. Sin modificar datos financieros ni esquema.
- Usuario autoriza push directo a producción. Siguiente: landing y privacidad con finalidad comercial opcional bloqueada hasta completar identidad/contacto; después revisión de seguridad.

## Landing, privacidad y datos centrales
- Página pública en /; entrada operativa en /app con acceso directo al único espacio. Aviso genérico en /privacy marcado como borrador si faltan responsable, domicilio o correo.
- Datos centrales separados: autorización operativa por espacio y prospección individual por contacto. Sin autorización implícita para superadmin; cambios comprobados con membresía ADMIN y sesión vigente. Opt-in no premarcado, revisión optimista, revocación y auditoría.
- La identidad del responsable y versión del aviso vinculan las autorizaciones; cambiar cualquiera exige renovar. Privacidad incompleta bloquea nuevas altas y toda consulta/exportación central. Usuarios existentes no comparten datos por defecto.
- Exportaciones JSON por POST, origen público verificado, sin caché ni credenciales. Prospección solo nombre/correo/teléfono; exportación operativa incluye los módulos completos del espacio autorizado. Las descargas anteriores requieren gestión de supresión fuera de la aplicación.
- Migración aditiva 202612160003_sharing sin modificar tablas financieras. No se habilita prospección al aplicar la migración.

## Endurecimiento posterior a las publicaciones
- CSP con nonce por solicitud compatible con PDF.js y sin eval en producción, HSTS, no-store/noindex en páginas protegidas.
- Límites atómicos persistentes: login por cuenta/IP de Vercel, cambio de contraseña, administración, PDFs, respaldos, restauración y exportación. Claves HMAC y limpieza acotada.
- Logos PNG/JPEG: cabecera, dimensiones y peso; presupuesto de complejidad JSON y protección de CSV contra fórmulas prefijadas por controles/espacios.
- Consentimiento comercial vinculado al contacto exacto; cambios de identidad/contacto invalidan la autorización. Auditoría conserva huella de configuración autorizada.
- Pasan build, suites originales, simulador, finanzas, contraseñas, seguridad e integración Docker con casos de CSP, límites concurrentes, CSRF, consentimiento y revocación. Navegador integrado en build de producción ficticio: administración claro/oscuro, dashboard, wizard con guardado automático, PDF sin errores de consola y simulador móvil.
- npm audit completo: cero vulnerabilidades conocidas. Entorno temporal, contenedor y servidores cerrados. Alcance y riesgos pendientes en SECURITY_REVIEW.md; sin certificación ISO ni revisión legal completa.

- Caso final verificado: eliminar un contacto revoca su autorización comercial dentro de la misma transacción; restaurar sus datos no reactiva el permiso. Build e integración completos aprobados nuevamente.

## Privacidad identificada, avisos y papelera
- Responsable, domicilio y correo de privacidad proporcionados expresamente por el usuario incorporados como perfil público; versión 2026-12-16.2. RFC y régimen fiscal no se publican en el aviso. Variables opcionales permiten sustituir el perfil; vacías lo bloquean. No se otorgan autorizaciones de contenido/prospección por completar la identidad.
- Notificaciones globales fijas, con cierre, colores/roles de éxito, error y aviso; errores persistentes, confirmaciones temporales pausables al enfocar o pasar el puntero. Operaciones, wizard, administración, importaciones y privacidad.
- Papelera por deletedAt sobre el mismo registro JSON; no duplica archivo ni almacena PDF. Eliminar/restaurar con revisión, auditoría y pertenencia al espacio. No permite eliminar soporte vinculado a pagos. Mantiene folios y snapshots, excluye papelera de resúmenes y PDF, libera/revalida fuentes de cobro al eliminar/restaurar. Respaldo nativo conserva papelera sin reclamar fuentes eliminadas.
- Migración aditiva 202612160005_document_trash; sin eliminación material de datos ni retención automática.
- Verificados build, finanzas, seguridad e integración PostgreSQL temporal con papelera, pagos concurrentes, rechazo de restauración duplicada y respaldo. Navegador integrado: error de proyecto con historial visible al final de página, eliminar/restaurar cotización con confirmación, y error de restauración en móvil. Sin errores de consola observados.

## Experiencia de trabajo · 17 diciembre 2026
- Inicio predeterminado en dashboard: cobros reales, gastos pagados, saldo del periodo, flujo de caja, tendencia de seis meses, actividad y accesos rápidos. Resumen mensual comparte los indicadores claros y conserva detalle fiscal/CSV en sección desplegable.
- Preferencia de pantalla inicial por cuenta en PostgreSQL, configurable para todos los roles desde Ajustes. Simulador separado en /simulator y disponible como preferencia.
- Barra lateral ocultable con preferencia local, transición de contenido, menú móvil con fondo, foco contenido, cierre por Escape y bloqueo del fondo. Animaciones CSS con movimiento reducido. Tarjetas con color sutil y cronómetro circular sin librerías adicionales.
- Documentos ordenables por folio, cliente, fecha, importe, pagado, saldo y estado, con comparación monetaria exacta.
- Editar documentos emitidos sin pagos crea/reabre un borrador de corrección. El original conserva su snapshot y sigue vigente hasta confirmar; emisión transaccional cancela el anterior, libera/reasigna fuentes y emite nuevo folio. Pagos recibidos durante edición impiden sustituir. Relaciones de corrección conservadas en respaldo, con validación de ciclos y referencias.
- Migración aditiva 202612170001_dashboard_corrections. Pasan build/TypeScript, finanzas e integración: preferencias de entrada, aislamiento, correcciones, rollback por conflictos, pago concurrente y restauración de respaldos.
- Navegador integrado sobre datos ficticios: dashboard, colapsar/abrir barra, cronómetro pausa/reanudación, preferencia guardada y redirección real, sorting por importe, corrección editada y emitida, resumen y menú en móvil, cierre por Escape. Sin errores de consola observados. Servidor y contenedor temporales retirados.

## Guía y separación fiscal · 17 diciembre 2026
- Nuevo apartado protegido /help: recorrido operativo, documentos, configuración fiscal, ejemplos PF→PF y honorarios personales PF→PM, diferencias de bases e introducción RESICO; enlaces oficiales LIVA arts. 1/1-A, RIVA art. 3, LISR arts. 106/113-J. No infiere régimen ni aplica retenciones automáticamente.
- PDF del cliente elimina retenciones en cero, evita subtotales duplicados sin descuentos y muestra retenciones reales con signo negativo y responsable explícito. Recibo identifica pago recibido. Helper compartido solo de presentación: no recalcula snapshots históricos.
- Asistente y documento emitido incorporan selector Para el cliente / Mi control. Control interno separado del PDF con explicación de ISR propio, IVA, reserva y pagos/saldo de cuentas emitidas. Ajustes y paso Importes enlazan ayuda y explicitan IVA retenido como porcentaje del IVA; ajustes admiten seis decimales.
- Pasan build/TypeScript, siete pruebas financieras, cuatro de seguridad e integración PostgreSQL temporal con guía protegida y aislamiento. Navegador integrado: guía y ejemplos en escritorio/móvil, PDF sin retenciones cero, retenciones reales 10%/66.666667% con total $3,336.67 y PDF coherente, control interno y pagos reales del escenario ficticio; sin errores de consola. Servidor y contenedor temporales detenidos. Sin migraciones de datos.
