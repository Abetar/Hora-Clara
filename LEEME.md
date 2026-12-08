# Hora Clara 2.1 — Gestión administrativa integrada

Actualización para instalar sobre tu repositorio existente `Abetar/Hora-Clara` (v1.2 o v2). Conserva `app.js`, `tax.js` y `styles.css` originales y sus datos. No es una copia completa del repositorio; no requiere npm, backend ni servidor de pago. No se realizó ningún push.

## Instalar en Windows

1. En la versión actual exporta el respaldo original de horas/gastos y, si ya tienes v2, también el respaldo separado de documentos. Guárdalos fuera del repositorio.
2. Extrae todos los archivos de este ZIP en la raíz de tu copia del repositorio, junto a `index.html`, `app.js`, `tax.js` y `styles.css`. Acepta sustituir los archivos de la extensión v2.
3. Ejecuta `python instalar.py` (o `py instalar.py`). El script actualiza las referencias de `index.html` y deja una copia `index.html.pre-hc21.bak`; no toca el motor original ni los datos del navegador. Puedes ejecutarlo de nuevo sin duplicar etiquetas.
4. Revisa los cambios. Para una prueba local: `python -m http.server 8000` y abre `http://localhost:8000/`. Localhost no comparte localStorage con GitHub Pages; usa datos ficticios o un respaldo propio.
5. Sube `index.html`, los archivos `cobros*`, `hora-clara-addon*`, `hc-integracion.js` y `hc-document-validation.js` a la rama que publica GitHub Pages. Puedes incluir el instalador y las pruebas. No subas archivos JSON personales ni el `.bak`.
6. Abre tu URL habitual, recarga y comprueba que aparecen los registros anteriores.

## Operación

- **Registro de horas:** genera una cuenta desde una actividad o desde todas las horas cobrables de un cliente y mes. El documento nuevo incorpora los conceptos y gastos repercutibles registrados. Puedes eliminar conceptos que no deseas cobrar; no cambia las horas reales originales. Los nombres de clientes se comparan ignorando mayúsculas y espacios extremos. Las horas y gastos mantienen los identificadores de la versión anterior, sin directorio separado de clientes/proyectos.
- **Gastos:** registra la suscripción en el módulo original y activa «Cobrar al cliente al costo» si corresponde. La cuenta de cobro importa los gastos vigentes del periodo. Registra pagos reales en el panel nuevo de gastos; pueden diferir del costo previsto y tienen fecha efectiva. No confundas pagar Google con recibir el reintegro del cliente. Para Google Workspace: 4 × $151.20 = $604.80 antes de IVA; $701.57 con IVA al 16%, si el precio base contratado no lo incluye. No se crea un cargo real automáticamente. Configura su recurrencia y fecha de fin según el periodo efectivo; actualiza el precio cuando termine el descuento.
- **Documentos:** cuenta de cobro, cotización y recibo no fiscal. Selecciona estado, revisa conceptos, IVA, retenciones, datos comerciales y guarda. Se pueden descargar PDF o imprimir. Una cotización o borrador no cuenta como cobro emitido. Los conceptos importados conservan su referencia a horas o gasto/mes; al emitir se bloquean referencias ya usadas en otro documento activo. Las líneas manuales no tienen referencia y requieren revisión. Una cotización puede convertirse en cuenta de cobro editando el mismo documento. No dupliques una cuenta como recibo separado para acreditar el mismo dinero; usa su historial de pagos.
- **Historial:** abre Pagos de una cuenta emitida para registrar fecha, importe y nota. Se actualiza el estado a pagado o parcialmente pagado según el saldo. En documentos v2 que ya estaban marcados Pagado, no se inventa una fecha de pago: registra su pago real. Para cancelar o eliminar una cuenta con pagos, primero revisa/corrige esos pagos. Los documentos guardados conservan los precios y datos de marca de la emisión. Los pagos se registran sobre documentos activos, no sobre cotizaciones.
- **Resumen mensual:** conserva la estimación original y añade documentos emitidos por periodo de servicio, pagos recibidos por fecha efectiva, pendiente del periodo, gastos previstos, gastos pagados y flujo de caja antes de impuestos. No suma dos veces ingresos de documentos y horas. No sustituye contabilidad fiscal; el simulador original permanece intacto. Si hay pagos de documentos antiguos sin fecha registrada, aparece un aviso en su periodo. Los pagos de gastos eliminados permanecen en el historial general, pero no se atribuyen a un cliente si ya no existe el registro de origen.
- **Ajustes:** nombre comercial, contacto, teléfono, correo, responsable, sitio web, instrucciones de pago, prefijo, tarifa, IVA y retenciones predeterminados. Los datos se aplican a nuevos documentos; logo y color se configuran desde el enlace de personalización. Los porcentajes son configurables, no se determinan obligaciones fiscales automáticamente. El acceso oficial al SAT se conserva.

## Respaldo JSON entre computadoras

En Ajustes de la aplicación principal usa «Exportar TODO (JSON)». El archivo integral contiene las tres claves propias de Hora Clara: `hora-clara-v1`, `hora-clara-documentos-v2` y `hora-clara-integracion-v21`. Incluye simulaciones, cronómetro, horas, gastos, documentos, borrador, marca, preferencias y pagos. No incluye datos de otras aplicaciones del mismo dominio.

En la otra computadora, abre la versión 2.1, entra a Ajustes y usa Importar respaldo. Escribe REEMPLAZAR para restaurar exactamente los datos del archivo; COMBINAR añade por identificador sin duplicar registros idénticos. Combinar conserva configuración, borrador y simulación activa del equipo receptor; si dos registros con el mismo ID difieren, hay folios repetidos o referencias cobradas en dos documentos activos, se rechaza la combinación sin cambios para que decidas cuál versión conservar. Se descarga un respaldo preventivo antes de guardar. Al importar un respaldo antiguo v1 o v2, solamente reemplaza su sección correspondiente. Toda restauración se escribe en localStorage y recarga la aplicación. Si falla la escritura por cuota, intenta restaurar las claves anteriores y muestra un error.

Los archivos JSON no están cifrados. No los subas al repositorio ni almacenes contraseñas, e.firma o credenciales. No existe sincronización automática. Cierra otras pestañas de Hora Clara al importar o editar para evitar sobrescrituras por estado desactualizado. La aplicación advierte al detectar cambios de otras pestañas.

## Pruebas y límites

- `node test-cobros.js`: cálculos, retenciones y serialización PDF.
- `node test-integracion.js`: respaldo/restauración con localStorage simulado, combinación, conflictos, duplicados, flujo mensual.
- Instalador ejecutado dos veces en fixture de la estructura original; comprobado que index.html no cambia en segunda ejecución.
- Módulo real de documentos probado en Chromium a 390 px con datos y almacenamiento simulados: importar horas/gastos, guardar, pagos parciales, bloqueo de reimportación y validación de campo.
- El código público de la aplicación original se consultó para identificar IDs, estructura y validador. El entorno bloquea la descarga directa del repositorio y la navegación normal, por lo que no se hizo una prueba integral con el repositorio completo ni con datos reales de producción. Antes de publicar valida el respaldo completo desde Ajustes, la apertura desde Registro y la actualización del Resumen.

No CFDI, timbrado ni presentación de declaraciones. No se agregó un directorio independiente de clientes, ni sincronización en nube. Las retenciones deben verificarse según el caso.
