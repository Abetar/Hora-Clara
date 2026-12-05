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
