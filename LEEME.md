# Hora Clara · actualización de documentos (v2)

Extensión sin dependencias, backend, npm ni compilación para el repositorio público `Abetar/Hora-Clara`. Conserva los archivos y el motor fiscal existentes. No es un repositorio completo ni un reemplazo de la versión 1: se instala **encima de una copia del repositorio existente**. No se ha hecho commit, push ni despliegue.

## Instalar

1. En tu Hora Clara actual, abre Ajustes y exporta un respaldo JSON. No subas el respaldo ni tus documentos personales a GitHub.
2. Extrae este ZIP **en la raíz de tu copia del repositorio**, junto a `index.html`, `app.js`, `tax.js`, `styles.css`. No elimines ni sustituyas esos cuatro archivos.
3. Desde la raíz ejecuta `python instalar.py` (o `py instalar.py` en Windows). El instalador agrega únicamente dos etiquetas antes de `</head>` de tu `index.html`. Si detecta que ya está instalado, no duplica etiquetas. Si no tienes Python, haz la modificación manual siguiente:

```html
<link rel="stylesheet" href="hora-clara-addon.css">
<script defer src="hora-clara-addon.js"></script>
```

4. Revisa los cambios, ejecuta `python -m http.server 8000` desde la raíz y abre `http://localhost:8000/` en tu navegador. Recuerda que localhost no comparte los datos de GitHub Pages. Luego agrega los archivos al repositorio, haz commit y push a la rama `master` si sigue siendo la rama publicada. También puedes subir los archivos directamente desde la interfaz de GitHub y editar `index.html` allí, agregando las dos etiquetas manualmente.
5. Abre tu URL habitual y actualiza la página. Debajo del encabezado aparecerán los accesos **Recibos y cuentas de cobro**, **Facturador SAT** y **Guía oficial del SAT**. El resumen mensual también tendrá un acceso a documentos. El módulo nuevo se abre en `cobros.html` en el mismo origen.

Los archivos necesarios en producción son los seis `cobros*`/`hora-clara-addon*` de este paquete (4 del módulo + 2 de integración). `instalar.py`, `LEEME.md` y `test-cobros.js` son auxiliares y no se necesitan para publicar.

## Flujo de trabajo para diciembre

- Registra en Hora Clara las actividades reales y cobradas, con el mismo nombre de cliente. Puedes usar el cronómetro existente. El campo proyecto puede indicar el sitio web o la fase preview; el campo actividad puede distinguir diseño, desarrollo y revisiones.
- En Gastos registra la suscripción que recuperas del cliente. Para Google Workspace, si el descuento y el IVA de referencia siguen vigentes: 4 licencias × $151.20 antes de IVA = $604.80; IVA al 16% = $96.77; total = $701.57 MXN. El botón de plantilla usa esa tarifa **editable**; después de la promoción, revisa y actualiza el precio. No lo agregues también como concepto manual si ya importaste el mismo gasto.
- En Documentos selecciona el cliente y el mes. Pulsa Importar horas e Importar gastos. La importación incluye las horas cobradas (muestra las reales como detalle) y los gastos marcados para cobrar al cliente cuya recurrencia esté vigente en el mes. La recurrencia es una proyección, no evidencia de pago. Se puede editar o quitar cada concepto y agregar servicios por separado. La importación parte del registro en el momento de abrir el módulo; si modificas registros en otra pestaña, vuelve a cargar el módulo. Importar no modifica los registros originales.
- Usa Cuenta de cobro para pedir pago de lo trabajado, Cotización para una propuesta y Recibo de pago únicamente cuando hayas recibido el dinero. Cambia el estado y guarda. El sistema evita volver a importar una misma referencia en el documento y advierte si esa referencia ya está en otro documento no cotización. No es una conciliación automática ni impide todos los cobros duplicados (por ejemplo, líneas manuales).
- Personaliza nombre comercial, color, logo y contacto. Genera PDF directamente en el navegador o imprime. El PDF usa tipografía Helvetica/WinAnsi, con caracteres españoles; símbolos no compatibles como ciertos emojis se sustituyen por `?`. Las retenciones e IVA de cada concepto son editables. El IVA por concepto importado es una sugerencia (16% para horas y la tasa registrada para gastos); verifica el tratamiento fiscal y las retenciones aplicables. No se calcula ISR provisional en este módulo y no modifica el simulador original. El PDF no sustituye al CFDI ni confirma por sí solo un pago.
- Cuando corresponda emitir el CFDI, abre el enlace oficial del SAT y autentícate por separado. La aplicación no almacena ni solicita credenciales, e.firma ni archivos fiscales.

## Datos y respaldo

- `hora-clara-v1`: datos existentes, se leen sin modificarlos desde el módulo de documentos.
- `hora-clara-documentos-v2`: documentos, borrador, preferencias y marca. Es un respaldo separado, no incluido en el respaldo original. Exporta ambos de forma regular. Los archivos JSON no están cifrados. No abras el módulo en dos pestañas editando simultáneamente. El código puede ser público, tus archivos de respaldo y datos personales no.
- Para desinstalar, quita las dos etiquetas añadidas de `index.html`. Los datos locales quedan guardados hasta que los borres en el navegador; no se sincronizan entre equipos.

## Verificación

`node test-cobros.js` comprueba cálculos por concepto, IVA, retenciones y generación del PDF. Se probó la interfaz en Chromium con HTML/CSS/JS cargados localmente y almacenamiento simulado: importación por cliente/mes, supresión de duplicados, totales, historial, personalización y ancho de 390 px. Se comprobó que las operaciones no escriben en la clave original. El PDF de ejemplo y uno de 40 conceptos se generaron y se verificó el formato con herramientas PDF. No se realizó una prueba integral con la URL publicada ni con tus datos reales: el entorno no permite descargar el repositorio ni navegar el servidor local, por lo que se usó la estructura de código consultada públicamente. Antes de publicar, prueba un documento con un registro real en el mismo navegador en que utilizas Hora Clara.

## Enlaces oficiales SAT

- Facturador: https://portal.facturaelectronica.sat.gob.mx/
- Ficha oficial: https://wwwmat.sat.gob.mx/cs/Satellite?c=SATAplicacion&childpagename=SatTyR%2FSATAplicacion%2FSAT_LandingFichaAplicacionLayout&cid=1462242175169&packedargs=d%3DTouch&pagename=TySWrapper
