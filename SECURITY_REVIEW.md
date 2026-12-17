# Hora Clara · entrega y revisión de seguridad

16 de diciembre de 2026

## Entrega

La renovación visual y la landing se publicaron por separado, antes del endurecimiento, siguiendo el orden solicitado. Vercel confirmó ambos despliegues. La interfaz comparte tema claro/oscuro, botones y tarjetas redondeados, mayor separación, estados de foco y animaciones que respetan la preferencia de movimiento reducido.

La entrada pública explica la aplicación; `/app` conserva el acceso directo cuando existe un solo espacio. El wizard usa el logo de Ajustes y permite un cambio específico para cada documento. Administración separa personas, permisos, actividad y datos/exportaciones.

## Privacidad y exportación

El aviso está en `/privacy`, versión 2026-12-16.2, con el responsable, domicilio y correo proporcionados por el usuario. Se publica únicamente la identidad necesaria para privacidad, sin RFC ni régimen fiscal. Un aviso genérico no garantiza cumplimiento: la legislación mexicana establece obligaciones de información sobre el responsable, las finalidades y los mecanismos para ejercer derechos. [Texto vigente de la LFPDPPP](https://www.diputados.gob.mx/LeyesBiblio/pdf/LFPDPPP.pdf).

Variables opcionales para sustituir el perfil público publicado:

```dotenv
PRIVACY_CONTROLLER_NAME=
PRIVACY_CONTROLLER_ADDRESS=
PRIVACY_CONTACT_EMAIL=
```

El perfil público ya está completo. Si una variable se define explícitamente vacía, el servidor bloquea nuevas autorizaciones y toda consulta/exportación central de contenido. Completar la identidad no autoriza por sí solo el acceso a ningún espacio ni contacto.

Hay dos permisos separados, desactivados inicialmente:

- **Operativo:** un administrador del espacio puede autorizar a la administración central a consultar/exportar su contenido completo: clientes, proyectos, horas, gastos, documentos, pagos, ajustes, diseños, simulaciones y borradores. Incluye información financiera y bancaria; el archivo exige custodia.
- **Prospección:** autorización por contacto para compartir únicamente nombre, correo y teléfono con el responsable de Hora Clara, para que lo evalúe y contacte como posible cliente propio. No incluye datos fiscales, importes ni documentos. Requiere informar al titular y contar con consentimiento o una base jurídica válida; una casilla del usuario no sustituye automáticamente la autorización del titular.

Se registran actor, versión, fecha y finalidad. Cambiar responsable, versión del aviso o datos identificativos del contacto invalida la autorización correspondiente. Eliminar un contacto revoca su permiso comercial para impedir que un respaldo lo reactive. La revocación impide nuevas consultas/descargas. Las copias ya descargadas necesitan gestión de bloqueo o supresión fuera del sistema. Las autorizaciones no se trasladan automáticamente mediante respaldos.

## Controles comprobados y reforzados

| Área | Control y evidencia |
|---|---|
| Acceso | Sesión vigente, cuenta activa y membresía explícita en cada espacio. Superadmin no recibe acceso financiero implícito. Integración comprueba aislamiento, roles y retirada de accesos. |
| Credenciales | Argon2id con salt independiente, contraseña temporal y cambio obligatorio, sesiones revocables. Límites persistentes y atómicos para login y cambio de contraseña; éxito elimina el contador de fallos de la cuenta. |
| Abuso | Límites por cuenta para PDF, respaldo, restauración, exportación y acciones administrativas. En Vercel, login también limita IP proveniente de su cabecera de proxy; no confía en esa cabecera fuera de Vercel. Identificadores de límites protegidos con HMAC; limpieza acotada de contadores expirados. |
| Navegador | CSP con nonce aleatorio por solicitud, scripts restringidos y sin `unsafe-eval` en producción. Permisos específicos para PDF.js y WebAssembly. HSTS, `nosniff`, restricciones de marcos y permisos de dispositivos. Páginas protegidas sin caché y con `noindex`. |
| Archivos | Logos limitados a PNG/JPEG embebidos: cabecera binaria, dimensiones, peso y estructura básica. Sin descarga de URLs de logotipo. JSON con límites de profundidad, nodos y volumen, además de esquemas y transacciones. |
| Exportación | POST con validación de origen público, sesión y superadmin; finalidad y autorización se revalidan en la transacción. Sin credenciales y con `no-store`; operaciones auditadas. CSV neutraliza fórmulas incluso tras espacios o controles. |
| Integridad | Consultas parametrizadas; operaciones por espacio; revisiones optimistas, folios/pagos transaccionales, versiones emitidas conservadas; correcciones por sustitución transaccional y auditada. Los cambios de seguridad no recalculan históricos. |
| Dependencias | `npm audit`, incluidas dependencias de desarrollo, reportó cero vulnerabilidades conocidas en esta revisión. Es una observación puntual, no garantía futura. |

La referencia técnica es [OWASP ASVS 5.0.0](https://asvs.owasp.org/), aplicada como guía de revisión; no se afirma cobertura completa de todos sus requisitos.

## Verificación

- Compilación y TypeScript aprobados.
- Cuatro suites originales, seis pruebas de simulador, seis financieras, dos de contraseña y cuatro de seguridad aprobadas.
- Integración con PostgreSQL 17 temporal: módulos, PDFs multipágina, respaldo/restauración, concurrencia, permisos, sesiones, consentimiento, revocación, CSRF, límites concurrentes y nonce CSP. Los datos ficticios y el servidor temporal se retiraron al finalizar.
- Navegador integrado: landing en escritorio/móvil, tema persistente, administración en ambos temas, dashboard, simulador móvil, wizard con borrador automático y PDF renderizado con CSP activa, sin errores de consola observados.

## Riesgos y trabajo operativo pendiente

1. **Antes de utilizar datos en prospección:** revisar el aviso y contratos con asesoría competente y establecer cómo se acredita la base jurídica de cada contacto. El responsable y contacto de privacidad ya están identificados; sigue siendo necesaria la autorización separada de cada contacto.
2. **Prioridad alta:** MFA para administración y cuentas de infraestructura. La aplicación mantiene acceso con contraseña; los límites no sustituyen un segundo factor ni evitan por completo el bloqueo malicioso de una cuenta.
3. **Infraestructura:** revisar en Vercel/Neon/GitHub MFA, permisos mínimos, acceso a secretos, TLS, regiones, logs, firewall/WAF y alertas. No se acredita su configuración mediante la revisión del código. El límite por IP presupone el proxy de Vercel; un cambio de alojamiento requiere revisarlo. [Documentación de cabeceras de Vercel](https://vercel.com/docs/headers/request-headers).
4. **Continuidad:** definir RPO/RTO, retención y cifrado de respaldos, ensayar restauración real y comprobar las funciones de recuperación disponibles en el plan contratado. Las pruebas temporales no sustituyen un simulacro con respaldo real.
5. **Operación:** establecer responsables de incidentes y solicitudes ARCO, plazos de conservación/borrado y custodia de exportaciones. La auditoría en PostgreSQL no constituye por sí sola un registro externo inalterable.
6. **Capacidad:** exportaciones centrales completas y PDFs se generan en memoria. Los límites reducen repetición, pero volúmenes grandes necesitan paginación o trabajos asíncronos y pruebas de carga. Deben considerarse también los límites de petición y ejecución del alojamiento.

[ISO/IEC 27001:2022](https://www.iso.org/standard/27001) comprende un sistema organizacional de gestión de riesgos, personas, procesos y tecnología. Esta entrega aporta controles técnicos y evidencia para ese trabajo; **no es una certificación ISO ni una garantía de invulnerabilidad o cumplimiento legal**.

## Actualización: eliminación recuperable

La papelera añade una marca de tiempo al registro JSON existente: no duplica contenido ni guarda PDFs. Pagos vinculados impiden eliminar su soporte. Restaurar conserva el snapshot y folio originales, y se bloquea si sus fuentes ya se cobraron en otro documento. Las mutaciones, el PDF, los resúmenes y el respaldo comprueban ese estado. La papelera no es supresión definitiva ni sustituye un procedimiento ARCO.

## Actualización: dashboard y correcciones · 17 diciembre 2026

La preferencia de pantalla inicial pertenece a la cuenta y exige sesión vigente; no cambia membresías ni permisos. Editar un documento emitido sin pagos prepara una corrección separada y conserva el original. La sustitución definitiva y el pago concurrente se excluyen en transacciones serializables; los conflictos revierten toda la sustitución. Los respaldos conservan la relación y rechazan ciclos. El menú móvil contiene el foco y respeta movimiento reducido.
