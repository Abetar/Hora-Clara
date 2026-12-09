# Hora Clara 2.2 — Una sola aplicación

Actualización para instalar sobre tu repositorio existente `Abetar/Hora-Clara` (v1.2, v2 o v2.1). Conserva `app.js`, `tax.js` y `styles.css` originales y sus datos. No es una copia completa del repositorio; no requiere npm, backend ni servidor de pago. No se realizó ningún push.

## Instalar en Windows

1. En la versión actual exporta el respaldo original de horas/gastos y, si ya tienes v2, también el respaldo separado de documentos. Guárdalos fuera del repositorio.
2. Extrae todos los archivos de este ZIP en la raíz de tu copia del repositorio, junto a `index.html`, `app.js`, `tax.js` y `styles.css`. Acepta sustituir los archivos de la extensión anterior.
3. Ejecuta `python instalar.py` (o `py instalar.py`). El script actualiza las referencias de `index.html` y deja una copia `index.html.pre-hc22.bak`; no toca el motor original ni los datos del navegador. Puedes ejecutarlo de nuevo sin duplicar etiquetas.
4. Revisa los cambios. Para una prueba local: `python -m http.server 8000` y abre `http://localhost:8000/`. Localhost no comparte localStorage con GitHub Pages; usa datos ficticios o un respaldo propio.
5. Sube `index.html`, los archivos `cobros*`, `hora-clara-addon*`, `hc22-*.js`, `hc-integracion.js` y `hc-document-validation.js` a la rama que publica GitHub Pages. Puedes incluir el instalador y las pruebas. No subas archivos JSON personales ni el `.bak`.
6. Abre tu URL habitual, recarga y comprueba que aparecen los registros anteriores.

## Operación

- **Registro de horas:** genera una cuenta desde una actividad o desde todas las horas cobrables de un cliente y mes. El documento nuevo incorpora los conceptos y gastos repercutibles registrados. Puedes eliminar conceptos que no deseas cobrar; no cambia las horas reales originales. Los nombres de clientes se comparan ignorando mayúsculas y espacios extremos. Las horas y gastos mantienen los identificadores de la versión anterior, sin directorio separado de clientes/proyectos.
- **Gastos:** registra la suscripción en el módulo original y activa «Cobrar al cliente al costo» si corresponde. La cuenta de cobro importa los gastos vigentes del periodo. Registra pagos reales en el panel nuevo de gastos; pueden diferir del costo previsto y tienen fecha efectiva. No confundas pagar Google con recibir el reintegro del cliente. Para Google Workspace: 4 × $151.20 = $604.80 antes de IVA; $701.57 con IVA al 16%, si el precio base contratado no lo incluye. No se crea un cargo real automáticamente. Configura su recurrencia y fecha de fin según el periodo efectivo; actualiza el precio cuando termine el descuento.
- **Documentos:** cuenta de cobro, cotización y recibo no fiscal. Selecciona estado, revisa conceptos, IVA, retenciones, datos comerciales y guarda. Se pueden descargar PDF o imprimir. Una cotización o borrador no cuenta como cobro emitido. Los conceptos importados conservan su referencia a horas o gasto/mes; al emitir se bloquean referencias ya usadas en otro documento activo. Las líneas manuales no tienen referencia y requieren revisión. Una cotización puede convertirse en cuenta de cobro editando el mismo documento. No dupliques una cuenta como recibo separado para acreditar el mismo dinero; usa su historial de pagos.
- **Historial:** abre Pagos de una cuenta emitida para registrar fecha, importe y nota. Se actualiza el estado a pagado o parcialmente pagado según el saldo. En documentos v2 que ya estaban marcados Pagado, no se inventa una fecha de pago: registra su pago real. Para cancelar o eliminar una cuenta con pagos, primero revisa/corrige esos pagos. Los documentos guardados conservan los precios y datos de marca de la emisión. Los pagos se registran sobre documentos activos, no sobre cotizaciones.
- **Resumen mensual:** conserva la estimación original y añade documentos emitidos por periodo de servicio, pagos recibidos por fecha efectiva, pendiente del periodo, gastos previstos, gastos pagados y flujo de caja antes de impuestos. No suma dos veces ingresos de documentos y horas. No sustituye contabilidad fiscal; el simulador original permanece intacto. Si hay pagos de documentos antiguos sin fecha registrada, aparece un aviso en su periodo. Los pagos de gastos eliminados permanecen en el historial general, pero no se atribuyen a un cliente si ya no existe el registro de origen.
- **Ajustes:** nombre comercial, contacto, teléfono, correo, responsable, sitio web, instrucciones de pago, prefijo, tarifa, IVA y retenciones predeterminados. Los datos se aplican a nuevos documentos; logo y color se configuran en el mismo panel comercial de Ajustes. Los porcentajes son configurables, no se determinan obligaciones fiscales automáticamente. El acceso oficial al SAT se conserva.

## Respaldo JSON entre computadoras

En Ajustes de la aplicación principal usa «Exportar TODO (JSON)». El archivo integral contiene las tres claves propias de Hora Clara: `hora-clara-v1`, `hora-clara-documentos-v2` y `hora-clara-integracion-v21`. Incluye simulaciones, cronómetro, horas, gastos, documentos, borrador, marca, preferencias y pagos. No incluye datos de otras aplicaciones del mismo dominio.

En la otra computadora, abre la versión 2.2, entra a Ajustes y usa Importar respaldo. Escribe REEMPLAZAR para restaurar exactamente los datos del archivo; COMBINAR añade por identificador sin duplicar registros idénticos. Combinar conserva configuración, borrador y simulación activa del equipo receptor; si dos registros con el mismo ID difieren, hay folios repetidos o referencias cobradas en dos documentos activos, se rechaza la combinación sin cambios para que decidas cuál versión conservar. Se descarga un respaldo preventivo antes de guardar. Al importar un respaldo antiguo v1 o v2, solamente reemplaza su sección correspondiente. Toda restauración se escribe en localStorage y recarga la aplicación. Si falla la escritura por cuota, intenta restaurar las claves anteriores y muestra un error.

Los archivos JSON no están cifrados. No los subas al repositorio ni almacenes contraseñas, e.firma o credenciales. No existe sincronización automática. Cierra otras pestañas de Hora Clara al importar o editar para evitar sobrescrituras por estado desactualizado. La aplicación advierte al detectar cambios de otras pestañas.

## Cambios de interfaz 2.2

- Documentos y cobros aparece en la navegación original y se muestra dentro de `index.html`, con ruta `#documentos`. No tiene cabecera, logotipo ni control de tema independiente. Los enlaces antiguos a `cobros.html` redirigen a la aplicación principal, conservando parámetros de importación; no borres ese archivo.
- El módulo toma los colores de fondo, texto, paneles, radio y botón principal de la interfaz original en tiempo de ejecución. La hoja de estilos de cobros queda acotada al módulo. Se conserva la identidad personalizada de PDFs existentes (el color del documento no cambia por el tema de la aplicación).
- Los registros de horas, gastos y resumen abren el módulo integrado; el resumen se refresca tras guardar cobros/pagos en la misma página. Los datos comerciales y el logo están en Ajustes; la vista de documentos tiene dos pestañas: editor e historial.
- El JSON integral mantiene el mismo formato y las tres claves de localStorage de 2.1; no requiere migración. Conserva una copia antes de actualizar. No subas los respaldos al repositorio.

## Pruebas y límites

- `node test-cobros.js`: cálculos, retenciones y serialización PDF.
- `node test-integracion.js`: respaldo/restauración con localStorage simulado, combinación, conflictos, duplicados, flujo mensual.
- Instalador ejecutado dos veces sobre una estructura representativa; comprobado que index.html no cambia en segunda ejecución.
- Chromium: prueba sobre HTML de ejemplo que reproduce la estructura conocida de la interfaz original (sin cargar el repositorio completo); navegación integrada, importación de horas/gastos, documento guardado, pago parcial, actualización de resumen, datos comerciales, tema y ancho móvil de 390 px. No se probó la navegación real, ni la recarga en GitHub Pages, ni la impresión en navegador real del usuario. La descarga directa del repositorio sigue bloqueada en este entorno. El script verifica IDs conocidos antes de modificar index.html; si la estructura difiere, revisa con el código original. No se realizó ningún push.
- Antes de publicar: abre tu copia local con `python -m http.server 8000`, comprueba que Documentos y cobros aparece en el menú lateral, abre desde Registro, cambia tema, guarda un documento, revisa el Resumen y exporta/importa un respaldo de prueba. Si no aparece el menú original, el módulo dispone de acceso alternativo junto a la cabecera; eso indica que debes verificar los selectores del menú antes de publicar. Para volver atrás, restaura los archivos del commit anterior y recarga. Los datos no se eliminan por cambiar la versión.

No CFDI, timbrado ni presentación de declaraciones. No se agregó un directorio independiente de clientes, ni sincronización en nube. Las retenciones deben verificarse según el caso.
