# Hora Clara · v1.0
Aplicación web local de productividad, honorarios y simulación fiscal para México. HTML, CSS y JavaScript sin dependencias, cuentas, API, compilación ni servidor de datos.

## Publicación gratuita en GitHub Pages
1. Crea un repositorio (por ejemplo `hora-clara`). En GitHub Free puedes usar uno público; no incluyas respaldos JSON personales.
2. Extrae el ZIP y sube **los archivos de su interior** a la raíz del repositorio (`index.html`, `styles.css`, `tax.js`, `app.js`, etc.).
3. Settings → Pages → Build and deployment → Deploy from a branch → main → /(root) → Save.
4. Abre la URL que GitHub Pages indica. El sitio no necesita claves ni variables de entorno.

Para probar localmente, ejecuta `python -m http.server 8000` en la carpeta y abre `http://localhost:8000`. Abrir directamente index.html puede limitar el portapapeles o almacenamiento según el navegador.

## Uso
- Simulador: horas reales y cobradas, tarifa antes de IVA, licencias, otros gastos, retenciones y reserva. Selecciona «Nuevo escenario», asigna un nombre (p. ej. Central Pet o Sushi) y guarda. Puedes cambiar de escenario y editarlo. Guardar actualiza el seleccionado; Nuevo crea otro. Las simulaciones son independientes, no se suman automáticamente.
- Registro: temporizador y entradas manuales por fecha, cliente, proyecto y actividad. Registra tiempo real incluso si das cortesías. El cronómetro sigue contando desde su inicio guardado, incluso si cierras la página; al detenerlo debes completar el formulario y guardar. CSV de horas incluido.
- Gastos: costos únicos y mensuales, con fecha de inicio y fin opcional, IVA y si se recuperan del cliente. El resumen proyecta recurrencias; no demuestra que se pagaron.
- Resumen mensual: filtra por cliente y traslada el escenario al simulador. El importe usa tarifa ponderada cuando hay varias tarifas; verifica acumulados, cobros y deducibilidad antes de habilitar la estimación fiscal.
- Ajustes: exporta JSON con todos los escenarios guardados, borrador, horas, gastos, tema y temporizador. Importar valida la versión y reemplaza los datos completos previa confirmación. No mezcla dos respaldos. Mantén copia del estado de ambas computadoras antes de reemplazar.

## Fiscalidad y límites
Régimen 612 (actividad empresarial/profesional general, no RESICO), MXN, 2026. El cálculo no genera CFDI ni presenta declaraciones. Los montos se redondean a centavos para simulación; los CFDI pueden redondear por concepto y el SAT puede aplicar reglas adicionales. Por defecto se simula sin retenciones; si el receptor es persona moral y el servicio profesional está sujeto a retención, existe una opción del 10% ISR y dos tercios del IVA. No toda actividad empresarial tiene esas retenciones. En operaciones mixtas o con tratamiento distinto por concepto, valida los importes con un contador; el modelo aplica tasas uniformes al subtotal.

IVA mensual estimado = IVA trasladado - IVA retenido - IVA acreditable - saldo a favor previo aplicable. Los gastos deben estar efectivamente pagados y cumplir requisitos de acreditamiento y deducibilidad. Para ISR, cuando se marca gasto deducible y el IVA no es acreditable, el simulador asume que ese IVA es también deducible; desmarca si no procede. El ISR provisional usa la base acumulada del año menos deducciones, PTU y pérdidas aplicables; descuenta pagos provisionales previos y retenciones acumuladas. Introduce los importes acumulados antes del mes, y agrega el resto de operaciones mensuales antes de usarlo para estimar el pago de todo el mes. Desactiva «Simular cobro y pago completos» si no se cumple. No implementa pagos parciales, operaciones de importación, inversiones, retenciones con bases diferentes, cálculo anual conjunto con salarios o deducciones personales. La reserva de ISR es una decisión de liquidez editable, no un impuesto calculado; por defecto 30% de utilidad, descontando ISR retenido y provisional del escenario.

Tarifas: Anexo 8 RMF 2026, apartado B.VI (enero–noviembre: límites superiores y cuotas de enero multiplicados por mes conforme a tablas publicadas; diciembre: valores específicos publicados). Fuera de 2026 el cálculo provisional aparece como no disponible y no extrapola. Actualiza `tax.js` con la tarifa oficial del nuevo ejercicio antes de utilizarla para obligaciones futuras.

Fuentes oficiales:
- https://sidof.segob.gob.mx/notas/docFuente/5777219 (DOF, Anexo 8 RMF 2026)
- https://wwwmat.sat.gob.mx/articulo/36658/articulo-106 (LISR)
- https://wwwmat.sat.gob.mx/articulo/46936/articulo-5 (LIVA)
- https://wwwmatnp.sat.gob.mx/articulo/73134/articulo-5-d (LIVA)
- https://www.ordenjuridico.gob.mx/Documentos/Federal/html/wo88442.html (RLIVA art. 3)

## Privacidad
localStorage por origen y navegador: no cifrado, no sincronizado. Limpiar datos del navegador puede borrar todo. No guardes datos bancarios, RFC, e.firma o contraseñas. No subas tus respaldos al repositorio público. GitHub Pages publica solo el código, y los datos permanecen en cada navegador. Exporta un JSON antes de cambiar de equipo.

## Archivos
- `index.html`: cinco pantallas y controles.
- `styles.css`: diseño responsive, claro/oscuro, transiciones y soporte de movimiento reducido.
- `tax.js`: funciones fiscales independientes.
- `app.js`: UI, escenarios, registro, gastos, temporizador, resumen y respaldos.
- `test-tax.js`: pruebas de cálculo (opcional: `node test-tax.js`).

## Verificación
Pruebas de cálculo en Node y pruebas de interfaz en Chromium mediante HTML/CSS/JS inyectados localmente. El entorno restringe navegación y descarga normal; se comprobó la lógica de almacenamiento con un sustituto localStorage en la sesión de pruebas, y restauración de JSON desde un archivo. No se ha publicado ni comprobado un despliegue real en GitHub Pages.

## Actualización v1.1 — Experiencia móvil

- Navegación inferior fija con cinco accesos, compatible con áreas seguras de iOS.
- Simulador móvil separado en Horas, Costos, Resultado y Guardadas. El encabezado presenta total a cobrar, honorarios y disponible estimado en cada vista; los desgloses se abren bajo demanda.
- Registro dividido en Registrar, Cronómetro e Historial; gastos divididos en Nuevo gasto y Registrados. Las tablas se muestran como tarjetas en móvil.
- Se conservan microinteracciones, transiciones, soporte de movimiento reducido, modo oscuro y el diseño de escritorio con todos los controles visibles.
- Sin cambios en `tax.js`, formato de respaldo JSON (version: 1) ni clave `hora-clara-v1` de localStorage. Los datos existentes siguen siendo compatibles al actualizar en el mismo origen. Exporta un respaldo antes de reemplazar los archivos.
- Pruebas de navegador Chromium con almacenamiento de prueba: tamaños 320, 390 y 768 px, simulador, escenarios, cronómetro, registro, edición, exportación y escritorio. La persistencia nativa y el despliegue en GitHub Pages requieren comprobación en el sitio publicado.

## v1.2 — interfaz minimalista

- Jerarquía centrada en importes, sin degradados decorativos ni tarjetas de métricas repetitivas. Paleta neutral, acento azul, tipografía del sistema, iconos SVG propios y controles segmentados.
- En móvil, edición numérica integrada con los deslizadores y navegación inferior; conserva las vistas independientes y el modo oscuro. Las transiciones respetan `prefers-reduced-motion`.
- El motor fiscal (`tax.js`), la clave `hora-clara-v1` y el formato de respaldo JSON versión 1 permanecen intactos. Exporta un respaldo antes de actualizar.
- Referencia: [Apple Human Interface Guidelines — Layout](https://developer.apple.com/design/human-interface-guidelines/layout) y [Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars). No utiliza recursos gráficos propietarios de Apple.
- Pruebas: `node test-tax.js`; interfaz Chromium con HTML/CSS/JS reales y almacenamiento de prueba (navegación a servidores locales bloqueada por el entorno). Probadas edición, cálculo, escenarios, registros, gastos, resumen, respaldo JSON y anchos 320/390/768 px. Falta verificar persistencia y renderizado en Safari/iOS y en el despliegue definitivo.


## Migración full-stack (en desarrollo)

La implementación estática 2.3 permanece intacta. La aplicación Next.js incluye los módulos operativos y el asistente de documentos. La implementación estática se conserva como referencia y respaldo; no desplegar públicamente sin autorización.

Node 22 LTS. `npm ci`, `npm run db:generate`, `npm run dev`.
Configurar `.env` local (ignorado por Git) a partir de `.env.example`; usar una base Neon **de desarrollo** con TLS. Para el CLI de Prisma y bootstrap usar `.env` o variables de entorno del proceso; `.env.local` solo lo carga Next automáticamente.

`AUTH_SECRET`: generar un secreto aleatorio de al menos 32 bytes. `NEXTAUTH_URL`: origen de la app (HTTPS en producción).
Tras revisar la migración SQL, aplicar con `npm run db:deploy` únicamente al entorno autorizado. `npm run bootstrap` crea el primer superadministrador y un espacio propio solo si no existen usuarios. Retirar `BOOTSTRAP_ADMIN_PASSWORD` al terminar; cambiar la contraseña temporal al primer acceso.

`npm test` conserva las cuatro suites originales. `npm run test:auth` verifica Argon2id. `npm run typecheck` y `npm run build` verifican la base nueva. Estas pruebas no sustituyen las pruebas de autenticación, concurrencia y aislamiento contra PostgreSQL.

Auth.js se usa mediante su paquete estable `next-auth` 4.24.15 y sesiones JWT de 8 horas. Cada acceso protegido consulta estado y `sessionVersion` en PostgreSQL; cambiar contraseña, desactivar o revocar invalida sesiones. Sin OAuth ni registro público. Crear espacios desde el panel global no concede membresía al administrador.

La integración local se ejecuta con `npm run test:integration` después del build; requiere Docker y la imagen `postgres:17-alpine`. Crea y elimina un contenedor propio, sin volúmenes, en localhost (puertos 55437 y 3218). Comprueba autenticación, aislamiento y revocación sobre PostgreSQL real; no usa Neon ni datos existentes.
Prisma 7 usa el adaptador oficial PostgreSQL y `prisma.config.ts`. El override de `effect` 3.22.1 corrige una vulnerabilidad transitiva del CLI.

### Simulador migrado

Disponible dentro de cada espacio. Borradores guardados en PostgreSQL por miembro; escenarios reutilizables por espacio con control de revisión. `npm run test:simulator` comprueba paridad con el motor original y redondeo decimal HALF_UP. Las tablas fiscales heredadas solo estiman ISR 2026; no se extrapolan años.

La opción «Importar simulaciones de la versión anterior» acepta respaldos base v1 e integrales v1. Muestra vista previa e importa exclusivamente simulaciones guardadas; no reemplaza el respaldo completo ni importa horas/documentos. Los identificadores de origen permiten omitir duplicados sin sobrescribirlos.

`DATABASE_URL_UNPOOLED` es opcional para migraciones con conexión directa; si falta se usa `DATABASE_URL`. No es necesario ejecutar nuevamente el bootstrap al actualizar módulos.

### Módulos operativos y documentos

Desde cada espacio están disponibles Horas, Gastos, Clientes y proyectos, Documentos y cobros, Resumen mensual y Ajustes. Documentos → Crear documento abre el wizard de cinco pasos; sus borradores se guardan en PostgreSQL. Los PDF definitivos conservan datos y diseño históricos. Los recibos requieren un pago real, y el resumen no duplica ingresos al emitir documentos.

En Ajustes se exportan/importan respaldos completos y diseños JSON. Se reconocen los formatos históricos base v1, documentos v2 e integral v1. La importación muestra vista previa, conserva identificadores de origen, omite duplicados idénticos y rechaza conflictos sin importación parcial. Si hay un borrador histórico con datos pero sin cliente/fecha/periodo, hay que completarlo en la versión original antes de importar. Los cronómetros se restauran pausados para no sumar tiempo posterior al respaldo.

`npm run dev` prepara automáticamente los activos públicos de PDF.js y abre Next.js. `npm run test:finance` comprueba descuentos y redondeo; `npm run test:integration` verifica CRUD, PDF multipágina, recibos/pagos, folios concurrentes, restauración y aislamiento sobre PostgreSQL temporal.
