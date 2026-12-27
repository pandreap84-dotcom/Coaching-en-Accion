# Versión de Rueda Ejecutiva

Con cada cambio de la herramienta, actualiza `siteVersion` en `package.json` al siguiente número entero de las versiones guardadas en Sites. El número del pie de página debe coincidir con el de la nueva versión guardada. Si solo reintentas publicar una versión ya guardada, conserva su número.

Comprueba en la compilación que el pie muestre «Versión» seguido de ese número tanto en la portada como en el panel del Coach.

Respalda el código fuente de cada versión en `pandreap84-dotcom/Rueda-Ejecutiva` y comprueba que coincide con el código que se va a publicar en Sites. Excluye la base de datos, las credenciales y los archivos generados.

## Flujo de las herramientas

- Ubica cada herramienta en la sección que Paola indique. En la página pública presenta su propósito. La entrada común «Acceso a sesiones» dirige cada código a la herramienta asignada. El coach también puede compartir el enlace directo de una sesión habilitada.
- En el panel privado, ofrece un Explorador que permita recorrer todos los pasos y ver el resultado sin diligenciar información, generar una invitación ni guardar respuestas reales. Los demos de revisión quedan fuera de la página pública.
- Desde el panel, el coach crea la sesión y obtiene el código y enlace para la persona o el equipo. Valida el acceso y la escritura de respuestas en el servidor. Mantén las condiciones de avance, las autorizaciones y la visibilidad de resultados propias de cada actividad.
- Permite al coach consultar el estado y los resultados de cada sesión. Conserva la privacidad individual en actividades grupales y la descarga del informe cuando la herramienta lo incluya. Antes de publicar, prueba el Explorador, el ingreso por código y por enlace, el cierre y la consulta del resultado.

## Contexto de recuperación (rama `recuperacion-v115`)

- La rama `recuperacion-v115` contiene el frontend v115 exacto y módulos reconstruidos y etiquetados sobre la base AI Studio v90. No es el backend original de ChatGPT Sites v115 (no recuperado; producción en 404).
- **Producción:** la aplicación está publicada en Cloudflare Workers + D1 con `wrangler.toml` (Worker `coaching-en-accion`, binding `DB`). Guía de despliegue: `DESPLIEGUE_CLOUDFLARE.md`. No guardes secretos en el repositorio ni edites migraciones ya aplicadas en D1; para cambios de esquema crea una migración nueva en `drizzle/`.
- Mantén las etiquetas de «Módulo reconstruido» / «Backend reconstruido» en el código y en la interfaz; no presentes reconstrucciones como originales.
- No declares recuperadas las versiones v116 ni v162 sin evidencia nueva. De v116 solo hay HTML cacheado que referencia activos no recuperados.
- La versión visible y `siteVersion` del estado publicado se actualizaron a **115** el 2026-12-27 (antes 90), según la regla de versión de este archivo. Para nuevas versiones actualiza `siteVersion` y el pie «Versión N» en portada y panel del coach, y compruébalo en la compilación.
- No inventes datos de sesiones ni siembres bases de datos con datos ficticios presentándolos como reales.
- No hagas push a `main` ni `force push` sin autorización; trabaja en `recuperacion-v115` o en una rama nueva.
- No incluyas en el repositorio secretos, credenciales, bases de datos, `data/`, `node_modules`, `dist` ni respuestas o informes de sesiones reales.
- Guía de continuación y estado detallado: `INSTRUCCIONES_CONTINUACION.md` e `INFORME_RECUPERACION.md`.
