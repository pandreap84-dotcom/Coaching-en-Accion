# Despliegue en Cloudflare Workers + D1

Estado verificado el **2026-12-27** sobre la rama `recuperacion-v115`, versión de aplicación **116**.

## URL pública

| Recurso | Enlace |
|---|---|
| Aplicación | https://coaching-en-accion.p-andrea-p84.workers.dev |
| Herramientas | https://coaching-en-accion.p-andrea-p84.workers.dev/herramientas |
| Panel del coach | https://coaching-en-accion.p-andrea-p84.workers.dev/coach |
| Sección privada del coach | https://coaching-en-accion.p-andrea-p84.workers.dev/coach?herramienta=discamus-recuperacion |
| Acceso a sesiones | https://coaching-en-accion.p-andrea-p84.workers.dev/acceso-a-sesiones |

El Worker `coaching-en-accion` ya existía en la cuenta de Cloudflare; se reemplazó su contenido por el bundle real de esta rama. No se creó otro Worker.

## Arquitectura

| Pieza | Valor |
|---|---|
| Worker | `coaching-en-accion` |
| Subdominio de Workers | `p-andrea-p84` |
| Base de datos | D1 `coaching-en-accion` |
| `database_id` | `55467cc5-f41d-47ad-b04a-c5530ad597d2` |
| Región D1 | WNAM |
| Binding | `DB` |
| `compatibility_date` | `2026-12-17` |
| `compatibility_flags` | `["nodejs_compat"]` (el bundle usa `Buffer`/`process`) |
| Entrada | `dist/server/index.js` (generado por `node scripts/build.js`) |
| Migraciones | `drizzle/0000_initial.sql` … `drizzle/0031_coach_archive.sql` |

La configuración está en `wrangler.toml`. El plan de Cloudflare utilizado es el **gratuito**; no se activó ningún plan de pago.

## Migraciones aplicadas

Las 32 migraciones se aplicaron correctamente a D1 con:

```bash
wrangler d1 migrations apply coaching-en-accion --remote
```

Todas figuran como aplicadas en la tabla `d1_migrations`, incluidas `0017_retos_access_and_audio.sql` (trigger con `BEGIN . END`) y `0031_coach_archive.sql` (tres tablas y un índice para el archivo privado del coach). No edites migraciones ya aplicadas: si necesitas cambiar el esquema, crea una migración nueva.

## Sección privada «Discamus · recuperación»

La versión 116 añade al panel del coach una pestaña y ruta privadas:

- **Ruta:** `/coach?herramienta=discamus-recuperacion` (pestaña «Discamus · recuperación» en la navegación del coach).
- **Interfaz:** `public/coach-archive.js`, cargado solo en esa vista del panel; render de Markdown con nodos DOM y `textContent` (sin `innerHTML`), descargas y estilos en `public/style.css`.
- **API:** solo `GET`, siempre protegida por `hasCoachSession`:
  - `GET /api/coach-archive`: lista de documentos y metadatos de archivos, sin vista previa ni cuerpos.
  - `GET /api/coach-archive/:id` o `/:docKey`: detalle y vista previa Markdown del documento.
  - `GET /api/coach-archive/file/:fileId`: descarga como `attachment`, con `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`, verificación de tamaño y SHA-256 antes de responder.
- **Almacenamiento:** las tres tablas de la migración `0031_coach_archive.sql` (`coach_archive_documents`, `coach_archive_files`, `coach_archive_file_chunks`). Los archivos se guardan como fragmentos base64 de hasta 60.000 caracteres para respetar los límites de D1; el Worker los reensambla y valida antes de cada descarga.
- **Privacidad:** el contenido reconstruido de Discamus vive únicamente en el registro privado de D1 y en la carpeta privada de respaldo fuera del repositorio. No se copia al repositorio ni se sirve en páginas públicas o a participantes. Los documentos reconstruidos se marcan como tales; las fuentes originales recuperadas se adjuntan sin modificar.

### Carga privada realizada (2026-12-27)

Con autorización expresa para la escritura puntual en D1 y respaldo previo:

1. **Respaldo previo:** exportación SQL completa de D1, bookmark de Time Travel y conteos base en `RESPALDO_PRIVADO_DISCAMUS_2026-12-27/`, fuera del repositorio. Bookmark previo: `00000010-00000000-0000514e-e79d8653a70563edc3b1dcfa8ddee9cd`.
2. **Migración 0031:** aplicada en D1; `d1_migrations` pasó de 31 a 32 y se crearon las tres tablas del archivo y su índice.
3. **Carga idempotente:** 78 sentencias `INSERT … ON CONFLICT … DO UPDATE`, sin `DELETE`; 202 filas escritas. Quedaron **8 documentos, 19 archivos, 51 fragmentos** y **1.821.163 bytes** reconstruidos. Bookmark posterior: `00000013-00000010-0000514e-2b98c12791fa6af97fb0631f67b6b596`.
4. **Verificación local:** 247 comprobaciones aprobadas y 0 fallidas sobre SQLite temporal (migraciones, carga, recarga idempotente, límites de sentencias/fragmentos, tamaños y SHA-256).
5. **Verificación remota de D1:** 314 comprobaciones aprobadas y 0 fallidas (metadatos, UTF-8 exacto de las vistas previas, 19 archivos reensamblados con tamaño y SHA-256 correctos).
6. **Conteos posteriores:** las tablas previas conservaron sus conteos; solo cambiaron `d1_migrations` (31 → 32) y `coach_logins` (6 → 1 por expiración normal de sesiones). Quedaron `coach_archive_documents=8`, `coach_archive_files=19`, `coach_archive_file_chunks=51`, `sessions=1`, `participants=0`, `coach_account=1`, `coach_login_attempts=0`, `coach_logins=1`.

No se incluyen en el repositorio documentos, vistas previas, archivos reconstruidos, respaldos, hashes de contenido real ni secretos.

## Secretos del Worker

Se cargaron con `wrangler secret put` y **no** están en el repositorio:

| Secreto | Uso |
|---|---|
| `COACH_SETUP_CODE` | Código de activación para crear la cuenta del coach. Ya se utilizó para crear `CoachPaola`; mientras la cuenta exista no permite crear otra. |
| `COACH_PASSWORD_PEPPER` | Clave secreta que usa el hash PBKDF2 de la contraseña del coach. Si se cambia, el inicio de sesión actual deja de funcionar salvo que se restablezca la cuenta. |

La cuenta productiva del coach ya existe en D1 (`coach_account`). El usuario se guarda en minúsculas (`coachpaola`). La contraseña no se guarda en claro ni en el repositorio. Las copias locales de los secretos deben conservarse fuera del repositorio y nunca subirse a GitHub.

Para cambiar un secreto:

```bash
wrangler secret put COACH_PASSWORD_PEPPER
```

## Volver a desplegar

Requisitos: Node.js >= 22.13 y sesión de Wrangler iniciada (`wrangler login`).

```bash
npm ci
npm run build
node --check dist/server/index.js
npx wrangler@4.42.0 deploy
```

Notas:

- Wrangler `4.42.0` funciona con Node 22.13. Si usas Node >= 22.19 puedes usar la versión más reciente de Wrangler (`npx wrangler deploy`).
- `wrangler deploy` conserva los secretos existentes; no los borra.
- No hace falta volver a aplicar migraciones si no hay archivos nuevos en `drizzle/`; la `0031` ya está aplicada en D1.
- Después de desplegar, comprueba `/`, `/herramientas`, `/coach`, `/acceso-a-sesiones`, `/api/coach-auth`, el inicio de sesión en `/coach`, la pestaña «Discamus · recuperación» y las rutas `/api/coach-archive` (401 sin sesión; lista, detalle y descargas íntegras con sesión de coach).

## Integración Git / Workers Builds

El Worker `coaching-en-accion` está vinculado en Cloudflare Workers Builds al repositorio `pandreap84-dotcom/Coaching-en-Accion`. La integración apuntaba a la rama antigua `sites/v90-herramientas-de-acercamiento`; el **2026-12-27** se cambió a `recuperacion-v115` mediante la API de Workers Builds (Workers Builds Configuration Edit), conservando:

- Build command: `npm run build`
- Deploy command: `npx wrangler deploy`
- Root directory: `/`
- Auto build: activado
- Previews: activado (sin cambios)

Con esta configuración, cada push a `recuperacion-v115` que cumpla los filtros de rutas (`*`, sin exclusiones) inicia un build y, si termina correctamente, publica el Worker existente. `main` no participa en el despliegue y no se ha modificado. No cambies la rama de la integración a `main` ni publiques secretos en el repositorio.

Antecedentes verificados el **2026-12-27**:

- Commit `77ebf08`: build `15409c9c-9e6a-4d1e-9d15-12439ff5dbdb` (`success`) y versión `25ceb82c-7639-42d1-98c2-6f2d07950fe9` (deployment `fe341589-685b-4ee1-bbb9-9a9d9234a27e`).
- Commit `89e83ed` (versión 115): build `33ca0dca-fe7a-43e6-a0c9-8a52379e9134` (`success`) y versión `5d7dbcf6-71cd-48b7-8ebb-2d83206142cb` (deployment `a146718c-4039-4ff4-81ac-d745ffdef50c`). Un push que solo cambie documentación también dispara build y redepliega el mismo código.
- Commit `b3ef51a` (versión 116): build `b967ecc7-b14b-43a9-9323-d9838174c5bf` (`success`, 2026-12-27T23:45:00Z → 23:45:37Z), versión `130f4ec1-36fb-49b2-9b60-8f0c2b455515` y deployment `ca8c5d02-6083-4282-8f2b-88cbad489cb3` (2026-12-27T23:45:34Z). Un push posterior solo de documentación vuelve a construir y desplegar el mismo código con IDs nuevos.

## Correcciones y cambios aplicados (2026-12-27)

- `DELETE /api/sessions/:id/delete-session` elimina también `reinvencion_notes`, `reinvencion_own` y `reinvencion_rounds` antes de borrar la sesión, evitando el error 500 por clave foránea cuando la sesión tenía una ronda de Reinvención.
- `DELETE /api/disc-invitations` borra la invitación y su `disc_teams` solo si no existe `disc_submissions` asociado; si ya hay resultado, conserva el nombre del equipo como indica la interfaz.
- `DELETE /api/disc-inbox?respuesta=` elimina `disc_teams` si la invitación ya no existe, evitando equipos huérfanos.
- Versión 115: `siteVersion` y pie visible actualizados de 90 a 115, sin cambiar textos ni identidad visual.
- Versión 116: nueva sección privada «Discamus · recuperación», migración `0031_coach_archive.sql`, rutas `/api/coach-archive`, módulo `public/coach-archive.js` y estilos asociados; sin cambiar la identidad visual ni los textos aprobados de las demás secciones.

## Respaldo, restauración y rollback

- Antes de limpiar D1 en la v115 se exportó un respaldo SQL privado fuera del repositorio (`RESPALDO_PRIVADO_CLOUDFLARE_2026-12-27/`).
- Antes de la carga privada de Discamus se tomó otro respaldo completo, bookmark de Time Travel y conteos base en `RESPALDO_PRIVADO_DISCAMUS_2026-12-27/`, fuera del repositorio. No subir respaldos, bases de datos ni datos reales al repositorio.
- Para exportar un respaldo nuevo: `wrangler d1 export coaching-en-accion --remote --output <archivo.sql>`, guardando el archivo fuera del repositorio.
- Rollback de código: usar Cloudflare Dashboard o `wrangler rollback` para volver a la versión anterior del Worker. La versión previa a la v115 era `25ceb82c-7639-42d1-98c2-6f2d07950fe9`; la versión v115 anterior a la v116 es `5d7dbcf6-71cd-48b7-8ebb-2d83206142cb` (deployment `a146718c-4039-4ff4-81ac-d745ffdef50c`); la v116 desplegada es la versión `130f4ec1-36fb-49b2-9b60-8f0c2b455515` (deployment `ca8c5d02-6083-4282-8f2b-88cbad489cb3`).
- Rollback de datos: restaurar el respaldo SQL privado correspondiente o usar Time Travel de D1 desde el panel de Cloudflare. La migración `0031` es aditiva; si solo se revierte el Worker, las tablas del archivo quedan sin uso. Para volver exactamente al estado previo de datos, usar el respaldo privado o el bookmark previo de Time Travel. Antes de cualquier escritura manual, exportar respaldo nuevo y actuar solo por IDs/códigos concretos; nunca hacer borrados masivos.
- Tras cualquier restauración o limpieza, ejecutar el SQL de conteos y comparar todos los campos contra el baseline esperado.

## Verificación realizada

- **Verificación inicial v115 (2026-12-27):** rutas HTML `/`, `/herramientas`, `/coach` y `/acceso-a-sesiones` → 200; `GET /api/coach-auth` → `{"needsSetup":false}`; login con `CoachPaola` → 200; contraseña incorrecta → 401; `GET /api/coach` autenticado → 200; sin sesión → 401; sesión compartida con dos participantes y resultado grupal; PDF de informe de selección → 200 `application/pdf`; todo en el plan gratuito.
- **Verificación v115 (2026-12-27):** arnés `live_verify.cjs` contra producción, antes y después de publicar la versión 115 → **378 comprobaciones aprobadas y 0 fallidas en cada corrida** (`LIVE_OK`), secciones A-M; residuos sintéticos limpiados por IDs exactos.
- **Verificación local v116 (2026-12-27):** compilación `node scripts/build.js` y `node --check dist/server/index.js` correctas (bundle con `coach-archive`). Suite Worker: **148 aprobadas, 0 fallidas** (`WORKER_OK`). Suite Node de integración: **391 aprobadas, 0 fallidas** (`TODO_OK`), incluida la sección G «Archivo privado» con fixtures sintéticos (401 sin sesión, 405, lista, detalle por id/docKey, descarga reensamblada de dos fragmentos, cabeceras, SHA-256, archivo corrupto y sin fragmentos, limpieza). La suite local no usa datos reales de Discamus.
- **Verificación remota D1 v116 (2026-12-27):** 314 comprobaciones aprobadas y 0 fallidas sobre la carga privada de Discamus; 8 documentos, 19 archivos, 51 fragmentos y 1.821.163 bytes verificados.
- **Verificación visual local v116 (2026-12-27):** con un fixture sintético en el servidor local, la pestaña y la sección privada se renderizan, el Markdown con etiquetas `script` se muestra como texto literal sin ejecutarse, la descarga de prueba conserva bytes exactos y cabeceras (`attachment`, `no-store`, `nosniff` único) y no hay errores de consola. La verificación visual v115 ya había cubierto portada, `/herramientas`, `/acceso-a-sesiones` y `/coach`.
- **Verificación producción v116 (2026-12-27, tras el despliegue):** rutas `/`, `/herramientas`, `/coach`, `/coach?herramienta=discamus-recuperacion` y `/acceso-a-sesiones` → 200 con pie «Versión 116»; `/api/coach-auth` → `{"needsSetup":false}`; `/api/coach-archive`, detalle y descarga → 401 sin sesión, con cookie inválida o con `X-Coach-Mode` sin cookie; `/api/coach` sin sesión → 401. Con sesión de coach: **329 comprobaciones aprobadas y 0 fallidas** sobre la API real (8 documentos, 19 archivos, 1.821.163 bytes; detalle por id y por `docKey`; 404 y 405; 19 descargas con tamaño y SHA-256 exactos — 5 PDF, 6 DOCX, 7 MD y 1 JSON —; cabeceras de descarga; descarga comprimida por el edge equivalente; sin ids, títulos ni vistas previas en HTML público, activos o respuestas 401; logout y posteriores 401). La compresión automática de Cloudflare (`br`) omite `Content-Length` en textos, pero el cuerpo descomprimido conserva tamaño y SHA-256; con `Accept-Encoding: identity` la cabecera coincide con el tamaño. E2E de interfaz con Chrome headless sobre producción: **24 comprobaciones aprobadas y 0 fallidas** (login real en la interfaz, pestaña activa, insignia privada, 8 documentos, vista previa, navegación al documento visual sin vista previa Markdown, descarga íntegra desde la interfaz, sin errores de consola ni respuestas API ≥ 400 durante la sesión, logout y retorno al login).
- **Conteos D1 tras la verificación de producción (solo lectura):** `d1_migrations=32`, `coach_archive_documents=8`, `coach_archive_files=19`, `coach_archive_file_chunks=51`, `sessions=1`, `participants=0`, `coach_account=1`, `coach_login_attempts=0`. `coach_logins=2`: la sesión previa más una sesión temporal de la sonda de verificación cuya cookie se descartó (no es usable y expira sola en unas 8 h); las demás sesiones de verificación se cerraron con logout.
- **Pendiente no bloqueante:** faltan las cabeceras `strict-transport-security`, `content-security-policy` y `x-frame-options` en `/`, y sigue pendiente una prueba manual exhaustiva en navegador (escritorio y móvil) de todas las herramientas, exploradores y PDFs específicos.
