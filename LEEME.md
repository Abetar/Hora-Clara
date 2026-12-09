# Hora Clara v2.3 — Gestión local para distintos emisores

Actualización incremental sobre la v2.2 (requiere el repositorio original, no es una app autónoma). Sin nube, cuentas, servidor de datos, API ni dependencias nuevas. Conserva las tres claves de localStorage y el respaldo integral de la v2.2.

## Instalar con tu actualizador existente (recomendado)

1. Termina cualquier actividad que no hayas guardado y exporta un JSON integral desde Ajustes. Guárdalo fuera de GitHub.
2. Descarga `Hora-Clara-v2.3-actualizacion.zip` en Descargas. No lo descomprimas.
3. Ejecuta tu `actualizar_horaclara.py` habitual. El nombre del ZIP y su formato plano son compatibles. Revisa que la versión detectada sea 2.3. Si quieres seleccionar explícitamente el ZIP: `python actualizar_horaclara.py --zip Hora-Clara-v2.3-actualizacion.zip`.
4. El actualizador prepara la instalación en una carpeta temporal, respalda los archivos modificados fuera del repositorio y aplica los cambios solo después de completar el instalador. No hace commit ni push.
5. Revisa la app antes de publicar. La URL de localhost tiene almacenamiento diferente al de GitHub Pages: usa datos ficticios. Ejecuta `python -m http.server 8000` desde el repositorio y abre `http://localhost:8000/`.

Alternativa manual: extrae el ZIP en la raíz junto a `index.html`, `app.js`, `styles.css` y `tax.js`, acepta reemplazos y ejecuta `python instalar.py`. No publiques sin ejecutar el instalador. `hc23-app.js` incluido en el ZIP es un marcador que el instalador sustituye por el código funcional generado desde tu `app.js`. No es un archivo funcional por sí solo. No publiques respaldos JSON, archivos .bak ni datos privados.

## Cambios

- Identidad comercial neutral: en instalaciones nuevas y después de borrar datos, el emisor predeterminado es “Mi empresa”, prefijo HC. Se conserva el nombre comercial y prefijo que ya tengas configurados. No se renombra ni modifica automáticamente ningún documento existente.
- Ajustes: razón social, RFC, régimen, CP y domicilio fiscales del emisor, logo, color y tamaño del logo PDF (pequeño, mediano, grande). Uso de CFDI se registra únicamente para el receptor porque es un dato del receptor. Todos los datos fiscales son opcionales. El sistema no valida la titularidad del RFC ni la compatibilidad de régimen/uso con SAT. El código postal, si se captura, debe tener cinco dígitos.
- Catálogo de clientes en Ajustes: nombre, teléfono, correo, datos fiscales y tarifa opcional. Se añaden al selector/lista de nombres de Registro de horas, Gastos y Resumen. Los nombres ya registrados permanecen disponibles. Si existen horas, gastos o documentos asociados, no se permite cambiar el nombre identificador del cliente: puedes modificar su razón social y otros datos. Eliminar del catálogo no borra registros anteriores. Los documentos conservan una copia de los datos fiscales.
- Documentos: al elegir un cliente, carga sus datos fiscales del catálogo; también puedes usar el botón Cargar datos del catálogo. Se permite capturar o corregir manualmente los datos de cada documento. Al generar desde horas o gastos se carga el cliente y periodo. El PDF contiene los datos fiscales del emisor y receptor si se capturaron. No genera CFDI ni autentica ante el SAT. Se mantienen IVA, retenciones, pagos y prevención de cobros repetidos.
- Registro de horas: tarifa manual > particular del cliente > general en Ajustes. Los registros históricos no se recalculan. Si la tarifa de la actividad nueva se modificó a mano, cambiar de cliente no sobrescribe ese valor. Cancelar o guardar reinicia el formulario con la tarifa general. La tarifa del simulador continúa siendo independiente.
- Temporizador: Iniciar, Pausar/Reanudar, Detener y registrar. El tiempo en pausa no cuenta como trabajo. El inicio y la pausa persisten en el JSON base incluso al recargar; al detener se transfieren horas al formulario para revisar y guardar. El estado pausado usa `timerPaused` opcional; versiones anteriores no interpretan ese campo. Para trasladar datos, pausa el cronómetro o termínalo antes de exportar; no uses el mismo cronómetro en dos equipos a la vez.
- Respaldo: botones Combinar, Reemplazar o Cancelar, sin escribir palabras de confirmación. Cancelar no cambia registros. Reemplazar y combinar mantienen la descarga preventiva y la persistencia en localStorage. La combinación incorpora clientes por ID y rechaza conflictos/duplicados; conserva ajustes y borrador actuales del equipo receptor. Un respaldo anterior sin catálogo es válido y se interpreta como catálogo vacío; al reemplazar con ese respaldo perderías los clientes posteriores, por eso conserva el respaldo preventivo.

## Almacenamiento y privacidad

Mismas claves: `hora-clara-v1`, `hora-clara-documentos-v2`, `hora-clara-integracion-v21`. Datos nuevos opcionales dentro de esas claves, incluidos clientes, tamaño del logo y datos fiscales. No hay almacenamiento en nube ni sincronización automática. Los JSON y localStorage no están cifrados. Evita usar datos sensibles de terceros en equipos compartidos o laborales sin autorización. No guardes contraseñas, e.firma ni credenciales. Mantén copias de seguridad fuera del repositorio. Cierra otras pestañas antes de restaurar.

## Implementación y pruebas

El instalador conserva `app.js`, `tax.js` y `styles.css`; genera `hc23-app.js` a partir de tu código original con cambios acotados en tarifa, catálogo y temporizador, y cambia la referencia en `index.html`. Esto permite usar el actualizador anterior, que protege los archivos base. Si el código original no coincide con los fragmentos esperados, el instalador se detiene sin aplicar la actualización automática. En futuras modificaciones, conserva `app.js` como fuente y vuelve a ejecutar el instalador para regenerar `hc23-app.js`. El menú y estilos siguen siendo los de v2.2. Se recomienda mantener el `.bak` fuera de Git.

Pruebas ejecutadas: `node test-cobros.js`, `node test-integracion.js`, `node test-v23.js` (IVA/retenciones, respaldo, conflictos, catálogo, PDF fiscal informativo). Sintaxis de todos los JS y Python, instalador idempotente y pruebas de temporizador/tarifas sobre una estructura representativa del código público original. La descarga directa del repositorio completo y la navegación de prueba en Chromium fueron bloqueadas por el entorno. No se validó el funcionamiento completo de la interfaz en tu copia real. Antes de subir: prueba el catálogo, seleccionar cliente y tarifa, pausar/recargar/reanudar, crear PDF, cancelar y restaurar un respaldo ficticio, y revisar modo oscuro/móvil. No se hizo push.

Los cálculos fiscales siguen siendo estimaciones y no sustituyen la factura CFDI ni una declaración fiscal. No se cambió tax.js.
