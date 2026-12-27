# Versión de Rueda Ejecutiva

Con cada cambio de la herramienta, actualiza `siteVersion` en `package.json` al siguiente número entero de las versiones guardadas en Sites. El número del pie de página debe coincidir con el de la nueva versión guardada. Si solo reintentas publicar una versión ya guardada, conserva su número.

Comprueba en la compilación que el pie muestre «Versión» seguido de ese número tanto en la portada como en el panel del Coach.

Respalda el código fuente de cada versión en `pandreap84-dotcom/Rueda-Ejecutiva` y comprueba que coincide con el código que se va a publicar en Sites. Excluye la base de datos, las credenciales y los archivos generados.

## Flujo de las herramientas

- Ubica cada herramienta en la sección que Paola indique. En la página pública presenta su propósito. La entrada común «Acceso a sesiones» dirige cada código a la herramienta asignada. El coach también puede compartir el enlace directo de una sesión habilitada.
- En el panel privado, ofrece un Explorador que permita recorrer todos los pasos y ver el resultado sin diligenciar información, generar una invitación ni guardar respuestas reales. Los demos de revisión quedan fuera de la página pública.
- Desde el panel, el coach crea la sesión y obtiene el código y enlace para la persona o el equipo. Valida el acceso y la escritura de respuestas en el servidor. Mantén las condiciones de avance, las autorizaciones y la visibilidad de resultados propias de cada actividad.
- Permite al coach consultar el estado y los resultados de cada sesión. Conserva la privacidad individual en actividades grupales y la descarga del informe cuando la herramienta lo incluya. Antes de publicar, prueba el Explorador, el ingreso por código y por enlace, el cierre y la consulta del resultado.
- La sección **«Discamus · recuperación»** (`/coach?herramienta=discamus-recuperacion`) es privada de la coach: se sirve solo con sesión de coach mediante `/api/coach-archive`, nunca a participantes ni en páginas públicas. Los documentos reconstruidos deben llevar su etiqueta de reconstrucción y los originales recuperados se adjuntan sin modificar. El contenido real solo vive en D1 y en el respaldo privado fuera del repositorio; no lo copies al código, a fixtures ni a documentación.

## Contexto de recuperación (rama `recuperacion-v115`)

- La rama `recuperacion-v115` contiene el frontend base v115 y módulos reconstruidos y etiquetados sobre la base AI Studio v90. No es el backend original de ChatGPT Sites v115 (no recuperado; producción en 404).
- **Producción:** la aplicación está publicada en Cloudflare Workers + D1 con `wrangler.toml` (Worker `coaching-en-accion`, binding `DB`). Guía de despliegue: `DESPLIEGUE_CLOUDFLARE.md`. No guardes secretos en el repositorio ni edites migraciones ya aplicadas en D1; para cambios de esquema crea una migración nueva en `drizzle/`.
- **D1 actual:** 32 migraciones aplicadas, incluida `0031_coach_archive.sql` con las tablas `coach_archive_documents`, `coach_archive_files` y `coach_archive_file_chunks`. El archivo privado contiene 8 documentos, 19 archivos y 51 fragmentos (1.821.163 bytes). La carga se autorizó expresamente, con respaldo SQL/Time Travel previo y escritura puntual por IDs sin `DELETE`; el respaldo está fuera del repositorio.
- Mantén las etiquetas de «Módulo reconstruido» / «Backend reconstruido» en el código y en la interfaz; no presentes reconstrucciones como originales.
- No declares recuperadas las versiones históricas originales v116 ni v162 sin evidencia nueva. La **versión 116 de la aplicación** es una versión nueva de esta rama (pestaña privada de Discamus), no el frontend original v116; de aquel solo hay HTML cacheado que referencia activos no recuperados.
- La versión visible y `siteVersion` del estado publicado se actualizaron a **116** el 2026-12-27 (antes 115, y antes 90), según la regla de versión de este archivo. Para nuevas versiones actualiza `siteVersion` y el pie «Versión N» en portada y panel del coach, y compruébalo en la compilación.
- No inventes datos de sesiones ni siembres bases de datos con datos ficticios presentándolos como reales. Las pruebas del archivo privado usan fixtures sintéticos en bases temporales y nunca datos reales de Discamus.
- No hagas push a `main` ni `force push` sin autorización; trabaja en `recuperacion-v115` o en una rama nueva.
- No incluyas en el repositorio secretos, credenciales, bases de datos, `data/`, `node_modules`, `dist`, respaldos, documentos de Discamus, vistas previas ni respuestas o informes de sesiones reales.
- Guía de continuación y estado detallado: `INSTRUCCIONES_CONTINUACION.md`, `DESPLIEGUE_CLOUDFLARE.md` e `INFORME_RECUPERACION.md`.
