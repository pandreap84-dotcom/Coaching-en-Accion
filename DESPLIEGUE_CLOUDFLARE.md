# Despliegue en Cloudflare Workers + D1

Estado de desarrollo en la rama `feat/procesos-6-etapas-v126`: **versión 126** (`siteVersion: 126`, pie «Versión 126», Fase 1 de Procesos en 6 etapas). **Esta versión 126 aún NO está fusionada en `main`, NO está publicada en Cloudflare Workers y la migración `0034_procesos_folios.sql` aún NO está aplicada en D1 remoto** (pendiente de revisión/PR en borrador, respaldo previo de D1 y autorización expresa).

> El historial de despliegues previos verificados en Cloudflare (hasta v119 y migraciones previas) se conserva intacto en las secciones inferiores de este documento.

## URL pública

| Recurso | Enlace |
|---|---|
| Aplicación | https://coaching-en-accion.p-andrea-p84.workers.dev |
| Herramientas | https://coaching-en-accion.p-andrea-p84.workers.dev/herramientas |
| Panel del coach | https://coaching-en-accion.p-andrea-p84.workers.dev/coach |
| Procesos / Folios en 6 etapas (v126, pendiente de despliegue) | `/coach?herramienta=procesos` (detalle `&folio=<id>&etapa=<stageKey>`) |
| Sección privada del coach | https://coaching-en-accion.p-andrea-p84.workers.dev/coach?herramienta=discamus-recuperacion |
| Sesión de logros (panel del coach) | https://coaching-en-accion.p-andrea-p84.workers.dev/coach?herramienta=logros |
| Sesión de logros (explorador) | https://coaching-en-accion.p-andrea-p84.workers.dev/coach?explorar=logros |
| Sesión de logros (participantes) | https://coaching-en-accion.p-andrea-p84.workers.dev/logros-del-equipo |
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
| Migraciones | `drizzle/0000_initial.sql` … `drizzle/0033_teams_and_logros_v120.sql` + **`drizzle/0034_procesos_folios.sql` (pendiente en D1 remoto)** |

La configuración está en `wrangler.toml`. El plan de Cloudflare utilizado es el **gratuito**; no se activó ningún plan de pago.

## Migraciones aplicadas

Las 33 migraciones se aplicaron correctamente a D1 con:

```bash
wrangler d1 migrations apply coaching-en-accion --remote
```

Todas figuran como aplicadas en la tabla `d1_migrations`, incluidas `0017_retos_access_and_audio.sql` (trigger con `BEGIN . END`), `0031_coach_archive.sql` (tres tablas y un índice para el archivo privado del coach) y `0032_logros.sql` (cuatro tablas y un índice para la Sesión de logros, aplicada el 2026-12-28). No edites migraciones ya aplicadas: si necesitas cambiar el esquema, crea una migración nueva.

## Fase 1 de Procesos en 6 Etapas (Versión 126 · rama `feat/procesos-6-etapas-v126`, pendiente de despliegue)

La versión **126** introduce el módulo centralizado **«Procesos»** (folios en 6 etapas) y estandariza confirmaciones, borrado seguro y PDFs ejecutivos en el panel del coach, **respetando la Sesión de Logros v125 y preservando intactas todas las sesiones existentes y el archivo privado de Discamus**:

- **Rutas y API (solo coach con `hasCoachSession`):**
  - Interfaz del coach: `/coach?herramienta=procesos` (listado de folios) y `/coach?herramienta=procesos&folio=<id>&etapa=<stageKey>` (explorador navegable de 6 etapas).
  - API: `GET`/`POST /api/coach-processes` y `GET`/`PUT`/`DELETE /api/coach-processes/:id` (`procesos-api.js`, empaquetado sin `import` en `dist/server/index.js`).
  - Activos estáticos adicionales registrados en `server.js` y `scripts/build.js`: `/coaching-ui.js`, `/procesos-coach.js` y `/procesos.css` (más ruta `/coach/`).
- **Convención de folios e importación segura:**
  - **Coaching de Vida y Coaching Ejecutivo:** por número de identificación del coachee (o folio automático `VID/EJE-YYYY-XXXX`), etiqueta `Nombre · ID <id>`.
  - **Coaching de Equipos:** `NIT-EQ-CODIGO[-CICLO]` con validación de dígito de verificación módulo 11 DIAN (etiqueta `Nombre del Equipo · NIT ...`).
  - **Importación en 1 clic:** los equipos existentes sin folio en `coaching_teams` (como Discamus) se pueden importar a un folio de 6 etapas vinculando automáticamente sus sesiones existentes sin duplicar ni borrar nada.
- **Arquitectura de 6 etapas y Explorador Navegable:**
  - Etapas estándar: `1. Acercamiento`, `2. Diagnóstico`, `3. Retos`, `4. Reinvención`, `5. Logros`, `6. Informe final`.
  - Menú lateral con semáforo de completitud, migas de pan clickeables, línea de tiempo del folio, explorador rápido de práctica (`/coach?explorar=<tool>`), archivo/papelera/borrado reforzado por clave exacta de folio (preservando las sesiones reales) y **Dossier Ejecutivo PDF** en Etapa 6 con vista previa estructurada en pantalla.
- **Estandarización compartida (`public/coaching-ui.js`):**
  - Notificaciones flotantes **«Guardado con éxito»** y **«Se envió con éxito»**, modal accesible de borrado inline con confirmación `ELIMINAR` (en `vida-panel.js`, `vida-ingreso.js`, `vida-metas.js` y dentro de cada etapa de `procesos-coach.js`) y motor PDF ejecutivo limpio (`coachingCreatePdfWriter` con sanitización WinAnsi) para Dossier, Rueda de la Vida, DAFO, Matriz de Metas, DISC y Conversaciones de Liderazgo.

### Migración aditiva `drizzle/0034_procesos_folios.sql` (NO aplicada todavía en D1 remoto)

- **Alcance 100% aditivo:** únicamente crea **2 tablas nuevas** (`coaching_processes` y `process_session_links`) y sus 2 índices (`coaching_processes_mod_status_idx` y `process_session_links_proc_idx`). No altera ni elimina ninguna tabla existente, ni toca sesiones reales ni el archivo privado `coach_archive_*` de Discamus.
- **Estado actual:** **NO aplicada en D1 remoto** y **versión 126 NO publicada en Cloudflare** (pendiente de revisión por PR en borrador hacia `main`).
- **Requisito obligatorio antes de aplicar en producción:** tomar respaldo SQL completo de D1 (`wrangler d1 export coaching-en-accion --remote --output <archivo_fuera_del_repo.sql>`) + bookmark de Time Travel y contar con **autorización expresa** antes de ejecutar `wrangler d1 migrations apply coaching-en-accion --remote` y desplegar el Worker.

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

## Sesión de logros (Coaching de Equipos)

La versión 117 añade la herramienta **«Sesión de logros»** a la etapa «Logros y cierre» de Coaching de Equipos, con un flujo híbrido coach + participantes por código o enlace, a partir de *Herramientas de coaching de equipos* (formato «El Cliente en el rol de Observador»; el formato «Observador Líder Coach», pág. 29, quedó fuera del primer alcance).

- **Rutas:**
  - Coach: `/coach?herramienta=logros` (índice de sesiones) y `/coach?herramienta=logros&id=<sessionId>` (detalle).
  - Participantes: `/logros-del-equipo` (entrada por código) y `/logros-del-equipo?codigo=LOG-XXXX-XXXX-XXXX-XXXX` (enlace directo).
  - El coach crea la sesión con organización (opcional), equipo, coach, líder de equipo (opcionales) y fecha; el código tiene formato `LOG-` + 16 hex. La sesión de logros es independiente de `sessions`.
- **Formato del participante (vigente desde la v119):** satisfacción (`muy`, `satisfecho`, `poco`, `nada`), cuatro factores con texto (confianza, preguntas, respeto, escucha), cinco preguntas abiertas (otras preguntas, qué haría diferente, lo mejor, resultados, recomendaciones) y declaración de firma mediante nombre + declaración (sin firma dibujada). El envío exige todos los campos obligatorios y la declaración; el borrador se guarda sin `submittedAt` y limpia un envío previo. La versión 119 retiró «Empresas referidas» y «Red de Liderazgo y Coaching ICL» de la interfaz, la lectura, el panel, «Resultados en vivo», los PDFs individuales y consolidado, las validaciones, los estilos y los datos de ejemplo. Las respuestas guardadas con versiones anteriores se leen descartando esas claves retiradas (`lgrReadData` en el backend y `logrosNormalizeData` en el frontend), sin modificar las filas de D1.
- **Panel del coach:** pestañas «Repaso y avances» (notas de avance: repaso, individual, colectivo y vivencial, registradas manualmente), «Observador», «Resultados en vivo» (auto-refresco cada 5 s), «Cierre» (feedback, agradecimiento y compromiso) e «Informe». Permite cerrar/abrir respuestas, archivar/reactivar, editar datos de la sesión, copiar código y enlace, generar los PDF consolidado e individuales con `jsPDF` (`/jspdf.js`, en el navegador y sin servicios externos), ver el formato en papel, y eliminar la sesión escribiendo `ELIMINAR` como confirmación. «Resultados en vivo» muestra solo las tarjetas «Formatos enviados» y «Satisfacción».
- **Interfaz y activos:** `public/logros.js` y `public/logros.css`, cargados solo en las rutas de la herramienta; reutilizan los tokens visuales existentes.
- **API:**
  - Pública de participantes: `GET /api/logros-access?codigo=…` (valida el código y devuelve el estado abierto/cerrado) y `GET`/`PUT /api/logros-form` con la cabecera `X-Participant-Key` (clave local del navegador de 32 hex). Código inexistente → 404; formulario sin clave o con clave inválida → 403; sesión cerrada o archivada → 410 en el formulario y `open:false` en `logros-access`; escritura con código inexistente → 404 sin escribir. Todas las respuestas usan `Cache-Control: no-store`.
  - Del coach: `GET` y `POST /api/coach-logros`, y `GET`, `PUT` y `DELETE /api/coach-logros/:id` (id de 32 hex). Siempre protegidas por `hasCoachSession`; sin sesión, con cookie inválida o con `X-Coach-Mode` sin cookie → 401. Borrar una sesión elimina puntualmente sus filas en `logros_observations`, `logros_members`, `logros_notes` y `logros_sessions`.
- **Almacenamiento:** las cuatro tablas y el índice de la migración `0032_logros.sql`: `logros_sessions`, `logros_members`, `logros_observations`, `logros_notes` e índice `logros_observations_session_idx` sobre `logros_observations (session_id, submitted_at)`.
- **Privacidad:** las respuestas de los participantes y las notas solo se consultan con sesión de coach; el HTML público y los activos no incluyen datos de sesiones ni estructuras internas. No se publican contraseñas, tokens, sellos, respaldos ni datos reales.

### Explorador de la Sesión de logros (versiones 118 y 119)

La versión 118 añadió el explorador de la herramienta en el panel privado, conforme a la regla de `AGENTS.md`. La versión 119 retiró «Empresas referidas» y «Red de Liderazgo y Coaching ICL» del formato y dejó el explorador con el estilo sobrio de las demás sesiones:

- **Ruta:** `/coach?explorar=logros`, enlazada como «Explorar herramienta» en la entrada «Sesión de logros» del directorio de Coaching de Equipos. Sin sesión de coach redirige al login; la ruta pública `/logros-del-equipo` no muestra el explorador ni datos de muestra.
- **Interfaz sobria (v119):** `public/logros.js` exporta `explorarLogros(root)` y reutiliza `explorador.js` (`explorerStages`) con dos etapas: «Formato del participante» y «Panel del coach». El encabezado estándar de práctica («Sesión de logros», «Modo exploración. Abre cualquier etapa sin diligenciar datos.» y «Volver a la herramienta en el panel») lo aporta `public/app.js`; debajo quedan las pestañas de etapa y «Siguiente» y directamente el contenido, sin panel introductorio ni avisos repetidos. `public/app.js` abre el explorador al entrar por `id === 'logros'`.
- **Recorrido de ejemplo:** el panel del coach reutiliza `logrosCoachSession(..., { sample: true })` con datos de ejemplo en memoria (organización, equipo, coach y líder «de ejemplo», código `LOG-0000-0000-0000-0001`, 4 avances y 4 formatos: 3 enviados y 1 borrador, más un formato en papel agregable). La pestaña «Resultados en vivo» permanece visible en la muestra con subtítulo «Vista de ejemplo.», las tarjetas «Formatos enviados» y «Satisfacción», las barras de satisfacción y la lista de participantes; «Actualizar» recalcula en memoria.
- **Sin datos reales ni escrituras:** el explorador no llama a la API de logros, no crea invitaciones ni sesiones, no guarda respuestas, no usa `localStorage` y no hace sondeo automático en la muestra. La validación del formulario replica la del servidor, las mutaciones (avances, cierre, datos de la sesión, cerrar/reabrir, archivar/reactivar y formato en papel) ocurren en memoria y los PDFs consolidado e individuales se generan en el navegador con `jsPDF`. En la muestra no aparece el enlace «← Volver a Sesión de logros», el informe no muestra panel de muestra ni borrado real y el estado de copiar no agrega sufijos de muestra.
- **Sin migración ni respaldo nuevo:** las versiones 118 y 119 no modifican el esquema ni escriben en D1; `logros_*` permanece en 0. La v119 no requirió respaldo nuevo.

### Respaldo y migración 0032 (2026-12-28)

1. **Respaldo privado previo:** exportación SQL completa de D1 (`coaching-en-accion_pre_logros.sql`, 2.511.818 bytes, 46 tablas), bookmark de Time Travel (`time_travel_bookmark_pre.json`) y conteos por tabla (`counts_pre.json`), en `RESPALDO_PRIVADO_LOGROS_2026-12-28/`, fuera del repositorio. Bookmark previo: `0000001c-00000000-0000514f-7ef7fee437a6f2259e50593ea122bb90`.
2. **Migración 0032:** aplicada en D1 remoto (`wrangler d1 migrations apply coaching-en-accion --remote`, 6 comandos, éxito). `d1_migrations` pasó de 32 a 33 y se crearon `logros_sessions`, `logros_members`, `logros_observations`, `logros_notes` y el índice `logros_observations_session_idx`. El resto de tablas quedó intacto. Bookmark posterior a la migración: `0000001c-00000002-0000514f-9564f1a0e00523d102da0dc96dc71b48`.
3. **Sin datos reales:** no se cargaron ni crearon sesiones reales de logros en producción; `logros_sessions=0`, `logros_members=0`, `logros_observations=0`, `logros_notes=0`. Todas las pruebas de escritura y UI con datos se hicieron en copias locales con datos sintéticos.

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
- No hace falta volver a aplicar migraciones si no hay archivos nuevos en `drizzle/`; las migraciones `0031` y `0032` ya están aplicadas en D1.
- Después de desplegar, comprueba `/`, `/herramientas`, `/coach`, `/acceso-a-sesiones`, `/api/coach-auth`, el inicio de sesión en `/coach`, la pestaña «Discamus · recuperación» y las rutas `/api/coach-archive` (401 sin sesión; lista, detalle y descargas íntegras con sesión de coach), la ruta `/coach?herramienta=logros` con el índice «Sesión de logros», el explorador `/coach?explorar=logros` (solo con sesión de coach, sin llamadas a la API de logros), la ruta pública `/logros-del-equipo` con su formulario de código y las rutas `/api/logros-access`, `/api/logros-form` y `/api/coach-logros` (401 sin sesión; validaciones públicas; lista vacía con sesión de coach si no hay sesiones reales).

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
- Commit `196a31b` (documentación de la versión 116): build `b60598f2-fd68-48a5-b41c-4ce246841438` (`success`, 2026-12-27T23:51:54Z → 23:52:25Z), versión `720c04a1-a22f-43b0-84af-ab67840e7a0d` y deployment `e386fd96-d90b-44d9-b904-e25af05f6449` (2026-12-27T23:52:22Z).
- Commit `7a43a05` (versión 117): build `90b8c3ee-64c6-4000-87e8-80b20c383e0e` (`success`, 2026-12-28T18:04:58Z → 18:05:27Z), versión `ee1ef1c8-8054-4be6-b5a5-262396bbd87e` y deployment `c92c1925-148b-4533-bc65-7b78329a48cf` (2026-12-28T18:05:24Z).
- Commit `6ddb7b6` (documentación de la versión 117): build `535da534-5938-45bd-9cea-b05f5ce105b8` (`success`, 2026-12-28T18:11:45Z → 18:12:31Z), versión `4c1aecc0-ed90-46ba-a319-bc89d8deec68` y deployment `52d98503-42ab-4eed-9e1f-73d0029089e7` (2026-12-28T18:12:26Z).
- Commit `759aef0` (versión 118): build `31a6f345-2e0d-44ee-9737-d83988f41796` (`success`, 2026-12-28T18:26:34Z → 18:27:11Z), versión `ef86d951-4d60-48f2-ba12-cfe00bcd585a` y deployment `f808460d-c299-4680-8e94-fdc2351d42cf` (2026-12-28T18:27:09Z).
- Commit `9804856` (versión 119): build `d6693ef8-ea1a-408f-8233-c28a5847ac80` (`success`, 2026-12-28T20:01:03Z → 20:02:06Z), versión `08c275d1-1dcf-4285-8252-31e76acf6c54` (número 19) y deployment `a297f95b-198d-4ecc-b40a-e152a0ceb397` (2026-12-28T20:02:03Z). La versión anterior es la v118 (`ef86d951-4d60-48f2-ba12-cfe00bcd585a`, deployment `f808460d-c299-4680-8e94-fdc2351d42cf`).

## Correcciones y cambios aplicados (2026-12-27)

- `DELETE /api/sessions/:id/delete-session` elimina también `reinvencion_notes`, `reinvencion_own` y `reinvencion_rounds` antes de borrar la sesión, evitando el error 500 por clave foránea cuando la sesión tenía una ronda de Reinvención.
- `DELETE /api/disc-invitations` borra la invitación y su `disc_teams` solo si no existe `disc_submissions` asociado; si ya hay resultado, conserva el nombre del equipo como indica la interfaz.
- `DELETE /api/disc-inbox?respuesta=` elimina `disc_teams` si la invitación ya no existe, evitando equipos huérfanos.
- Versión 115: `siteVersion` y pie visible actualizados de 90 a 115, sin cambiar textos ni identidad visual.
- Versión 116: nueva sección privada «Discamus · recuperación», migración `0031_coach_archive.sql`, rutas `/api/coach-archive`, módulo `public/coach-archive.js` y estilos asociados; sin cambiar la identidad visual ni los textos aprobados de las demás secciones.
- Versión 117: nueva herramienta «Sesión de logros» en la etapa «Logros y cierre» de Coaching de Equipos, rutas `/coach?herramienta=logros` y `/logros-del-equipo`, migración `0032_logros.sql`, API `/api/logros-access`, `/api/logros-form` y `/api/coach-logros*`, módulos `logros-api.js`, `public/logros.js` y `public/logros.css`, PDFs con `jsPDF` (`/jspdf.js`); sin cambiar la identidad visual ni los textos aprobados de las demás secciones.
- Versión 118: explorador de «Sesión de logros» en `/coach?explorar=logros` (`explorarLogros` en `public/logros.js` con dos etapas y datos ficticios en memoria, PDFs reales con `jsPDF`, sin llamadas a la API de logros ni escrituras), enlace desde el directorio del panel y ayuda del participante reutilizada entre el flujo real y la muestra; sin cambios en D1, en la identidad visual ni en los textos aprobados de las demás secciones.
- Versión 119 (2026-12-28): «Sesión de logros» sin «Empresas referidas» ni «Red de Liderazgo y Coaching ICL» en el formato del participante, su lectura, el panel del coach, «Resultados en vivo», los PDFs individuales y consolidado, las validaciones, los estilos y los datos de ejemplo; se conserva la declaración de firma (nombre + declaración) y los botones «Guardar borrador» / «Enviar formato». Al leer respuestas guardadas se descartan las claves retiradas (`lgrReadData` en `logros-api.js`, `logrosNormalizeData` en `public/logros.js`) sin modificar D1; el servidor ignora esas claves si llegan en un envío. El explorador (`/coach?explorar=logros`) queda con el estilo sobrio de las demás sesiones: encabezado estándar de práctica, pestañas de etapa + «Siguiente» y directamente el contenido, sin panel introductorio ni avisos repetidos; conserva un recorrido de ejemplo en memoria y la pestaña «Resultados en vivo» visible (subtítulo «Vista de ejemplo.», tarjetas «Formatos enviados» y «Satisfacción», sin sondeo ni llamadas a `/api`). Sin migración, sin escritura en D1 y sin cambios en la identidad visual ni en los textos aprobados de las demás secciones.

## Respaldo, restauración y rollback

- Antes de limpiar D1 en la v115 se exportó un respaldo SQL privado fuera del repositorio (`RESPALDO_PRIVADO_CLOUDFLARE_2026-12-27/`).
- Antes de la carga privada de Discamus se tomó otro respaldo completo, bookmark de Time Travel y conteos base en `RESPALDO_PRIVADO_DISCAMUS_2026-12-27/`, fuera del repositorio. No subir respaldos, bases de datos ni datos reales al repositorio.
- Antes de aplicar la migración `0032` de la Sesión de logros se tomó un respaldo completo, bookmark de Time Travel y conteos base en `RESPALDO_PRIVADO_LOGROS_2026-12-28/`, fuera del repositorio. Bookmark previo: `0000001c-00000000-0000514f-7ef7fee437a6f2259e50593ea122bb90`. Bookmark posterior a la migración: `0000001c-00000002-0000514f-9564f1a0e00523d102da0dc96dc71b48`.
- Para exportar un respaldo nuevo: `wrangler d1 export coaching-en-accion --remote --output <archivo.sql>`, guardando el archivo fuera del repositorio.
- Rollback de código: usar Cloudflare Dashboard o `wrangler rollback` para volver a la versión anterior del Worker. La versión previa a la v115 era `25ceb82c-7639-42d1-98c2-6f2d07950fe9`; la versión v115 anterior a la v116 es `5d7dbcf6-71cd-48b7-8ebb-2d83206142cb` (deployment `a146718c-4039-4ff4-81ac-d745ffdef50c`); la v116 del commit `b3ef51a` es la versión `130f4ec1-36fb-49b2-9b60-8f0c2b455515` (deployment `ca8c5d02-6083-4282-8f2b-88cbad489cb3`) y la v116 desplegada tras el commit de documentación `196a31b` es la versión `720c04a1-a22f-43b0-84af-ab67840e7a0d` (deployment `e386fd96-d90b-44d9-b904-e25af05f6449`); la v117 desplegada es la versión `ee1ef1c8-8054-4be6-b5a5-262396bbd87e` (deployment `c92c1925-148b-4533-bc65-7b78329a48cf`); la v118 desplegada tras el commit `759aef0` es la versión `ef86d951-4d60-48f2-ba12-cfe00bcd585a` (deployment `f808460d-c299-4680-8e94-fdc2351d42cf`); la v119 desplegada tras el commit `9804856` es la versión `08c275d1-1dcf-4285-8252-31e76acf6c54` (deployment `a297f95b-198d-4ecc-b40a-e152a0ceb397`), y la v118 queda como versión anterior. Un push posterior solo de documentación vuelve a desplegar el mismo código con IDs nuevos.
- Rollback de datos: restaurar el respaldo SQL privado correspondiente o usar Time Travel de D1 desde el panel de Cloudflare. La migración `0031` es aditiva; si solo se revierte el Worker, las tablas del archivo quedan sin uso. La migración `0032` también es aditiva; si solo se revierte el Worker a la v116, las tablas de logros quedan sin uso. Para volver exactamente al estado previo de datos tras la v117, usar el respaldo privado `RESPALDO_PRIVADO_LOGROS_2026-12-28/` o el bookmark previo de Time Travel `0000001c-00000000-0000514f-7ef7fee437a6f2259e50593ea122bb90`. Antes de cualquier escritura manual, exportar respaldo nuevo y actuar solo por IDs/códigos concretos; nunca hacer borrados masivos.
- Tras cualquier restauración o limpieza, ejecutar el SQL de conteos y comparar todos los campos contra el baseline esperado.

## Verificación realizada

- **Verificación inicial v115 (2026-12-27):** rutas HTML `/`, `/herramientas`, `/coach` y `/acceso-a-sesiones` → 200; `GET /api/coach-auth` → `{"needsSetup":false}`; login con `CoachPaola` → 200; contraseña incorrecta → 401; `GET /api/coach` autenticado → 200; sin sesión → 401; sesión compartida con dos participantes y resultado grupal; PDF de informe de selección → 200 `application/pdf`; todo en el plan gratuito.
- **Verificación v115 (2026-12-27):** arnés `live_verify.cjs` contra producción, antes y después de publicar la versión 115 → **378 comprobaciones aprobadas y 0 fallidas en cada corrida** (`LIVE_OK`), secciones A-M; residuos sintéticos limpiados por IDs exactos.
- **Verificación local v116 (2026-12-27):** compilación `node scripts/build.js` y `node --check dist/server/index.js` correctas (bundle con `coach-archive`). Suite Worker: **148 aprobadas, 0 fallidas** (`WORKER_OK`). Suite Node de integración: **391 aprobadas, 0 fallidas** (`TODO_OK`), incluida la sección G «Archivo privado» con fixtures sintéticos (401 sin sesión, 405, lista, detalle por id/docKey, descarga reensamblada de dos fragmentos, cabeceras, SHA-256, archivo corrupto y sin fragmentos, limpieza). La suite local no usa datos reales de Discamus.
- **Verificación remota D1 v116 (2026-12-27):** 314 comprobaciones aprobadas y 0 fallidas sobre la carga privada de Discamus; 8 documentos, 19 archivos, 51 fragmentos y 1.821.163 bytes verificados.
- **Verificación visual local v116 (2026-12-27):** con un fixture sintético en el servidor local, la pestaña y la sección privada se renderizan, el Markdown con etiquetas `script` se muestra como texto literal sin ejecutarse, la descarga de prueba conserva bytes exactos y cabeceras (`attachment`, `no-store`, `nosniff` único) y no hay errores de consola. La verificación visual v115 ya había cubierto portada, `/herramientas`, `/acceso-a-sesiones` y `/coach`.
- **Verificación producción v116 (2026-12-27, tras el despliegue):** rutas `/`, `/herramientas`, `/coach`, `/coach?herramienta=discamus-recuperacion` y `/acceso-a-sesiones` → 200 con pie «Versión 116»; `/api/coach-auth` → `{"needsSetup":false}`; `/api/coach-archive`, detalle y descarga → 401 sin sesión, con cookie inválida o con `X-Coach-Mode` sin cookie; `/api/coach` sin sesión → 401. Con sesión de coach: **329 comprobaciones aprobadas y 0 fallidas** sobre la API real (8 documentos, 19 archivos, 1.821.163 bytes; detalle por id y por `docKey`; 404 y 405; 19 descargas con tamaño y SHA-256 exactos — 5 PDF, 6 DOCX, 7 MD y 1 JSON —; cabeceras de descarga; descarga comprimida por el edge equivalente; sin ids, títulos ni vistas previas en HTML público, activos o respuestas 401; logout y posteriores 401). La compresión automática de Cloudflare (`br`) omite `Content-Length` en textos, pero el cuerpo descomprimido conserva tamaño y SHA-256; con `Accept-Encoding: identity` la cabecera coincide con el tamaño. E2E de interfaz con Chrome headless sobre producción: **24 comprobaciones aprobadas y 0 fallidas** (login real en la interfaz, pestaña activa, insignia privada, 8 documentos, vista previa, navegación al documento visual sin vista previa Markdown, descarga íntegra desde la interfaz, sin errores de consola ni respuestas API ≥ 400 durante la sesión, logout y retorno al login).
- **Conteos D1 tras la verificación de producción v116 (solo lectura):** `d1_migrations=32`, `coach_archive_documents=8`, `coach_archive_files=19`, `coach_archive_file_chunks=51`, `sessions=1`, `participants=0`, `coach_account=1`, `coach_login_attempts=0`. `coach_logins=2`: la sesión previa más una sesión temporal de la sonda de verificación cuya cookie se descartó (no es usable y expira sola en unas 8 h); las demás sesiones de verificación se cerraron con logout.
- **Verificación local v117 (2026-12-28):** compilación `node scripts/build.js` y `node --check dist/server/index.js` correctas (bundle con la Sesión de logros). Suite Worker: **288 aprobadas, 0 fallidas** (`WORKER_OK`). Suite Node de integración: **531 aprobadas, 0 fallidas** (`TODO_OK`) sobre base local fresca, incluida la sección «H. Sesión de logros» con fixtures sintéticos (participante por código, borrador/envío, validaciones, cierre/reapertura, archivo, notas, cierre, borrado y 404). E2E de interfaz local con Chrome headless: **57 aprobadas, 0 fallidas** (`UI_LOCAL_OK`) con datos sintéticos (login, índice, creación, notas, cierre, borrador y recarga, error de envío incompleto, envío con XSS literal, PDFs, edición/reenvío, formato en papel, resultados en vivo con auto-refresco de 5 s, cerrar/archivar/reabrir, editar datos, vista a 390 px, borrado y 404 posterior, sin errores de consola ni API).
- **Verificación producción v117 (2026-12-28, tras el despliegue, solo lectura salvo login/logout del coach):** `/`, `/herramientas`, `/coach`, `/coach?herramienta=logros`, `/logros-del-equipo`, `/logros-del-equipo/` y `/acceso-a-sesiones` → 200 con pie «Versión 117»; activos `/logros.css`, `/logros.js`, `/jspdf.js` y `/app.js?v=117` → 200; `/api/logros-access` y `/api/logros-form` con validaciones de código/clave/origen/JSON (400, 403, 404, 405; un `PUT` sobre código inexistente devuelve 404 sin escribir); `/api/coach-logros` y `/api/coach-logros/:id` → 401 sin sesión, con cookie inválida o con `X-Coach-Mode` sin cookie; con sesión de coach, `GET /api/coach` incluye la etapa `logros` («Logros y cierre») y `GET /api/coach-logros` devuelve `sessions: []`; regresión del archivo privado v116 (8 documentos, 19 archivos, 1.821.163 bytes y descarga íntegra con SHA-256); privacidad y logout. Resultado: **138 aprobadas, 0 fallidas** (`PROD_OK`). E2E de interfaz con Chrome headless sobre producción: **27 aprobadas, 0 fallidas** (`UI_PROD_OK`): `/logros-del-equipo` con formulario de código y error de código inexistente, login real en la interfaz, índice «Sesión de logros» con 0 sesiones, formulario de creación abierto y plegado sin enviar, directorio con etapa «Logros y cierre», navegación al índice, regresión de la pestaña v116 (8 documentos), sin errores de consola ni respuestas API ≥ 400, logout y retorno al login. No se crearon sesiones reales de logros.
- **Conteos D1 tras la verificación de producción v117 (solo lectura):** 50 tablas (sin contar `_cf_KV`), `d1_migrations=33`, `logros_sessions=0`, `logros_members=0`, `logros_observations=0`, `logros_notes=0`, `coach_archive_documents=8`, `coach_archive_files=19`, `coach_archive_file_chunks=51`, `sessions=1`, `participants=0`, `coach_account=1`, `coach_login_attempts=0`, `coach_logins=1`; índice `logros_observations_session_idx` presente. Las tablas previas conservaron sus conteos.
- **Verificación local v118 (2026-12-28):** compilación `node scripts/build.js` y `node --check dist/server/index.js` correctas; el bundle contiene «Versión 118», `explorarLogros`, `explorerStages` y `app.js?v=118`. Suite Worker: **292 aprobadas, 0 fallidas** (`WORKER_OK`). Suite Node de integración: **535 aprobadas, 0 fallidas** (`TODO_OK`) sobre base local fresca. E2E local del explorador con Chrome headless: **53 aprobadas, 0 fallidas** (`UI_EXPLORER_OK`) con datos ficticios: enlace «Explorar herramienta» en el directorio, aviso «Modo exploración · Datos ficticios», dos etapas, formato del participante precargado, validación local estricta y no estricta, borrador y envío en memoria, PDF individual real, panel del coach de muestra (4 avances, agregar/eliminar, cerrar/reabrir, archivar/reactivar y editar datos), observador (3 de 4 enviados; papel agrega el cuarto), resultados en vivo calculados en memoria sin sondeo ni llamadas `/api` durante 6 s, cierre editable persistente, informe con PDF consolidado e individual reales y sin formulario de borrado, reinicio de etapas, móvil 390 px, ruta pública sin demo y explorador bloqueado sin sesión. Regresión E2E local del flujo real v118: **57 aprobadas, 0 fallidas** (`UI_LOCAL_OK`).
- **Verificación producción v118 (2026-12-28, tras el despliegue, solo lectura salvo login/logout del coach):** `/`, `/herramientas`, `/coach`, `/coach?herramienta=logros`, `/logros-del-equipo`, `/logros-del-equipo/` y `/acceso-a-sesiones` → 200 con pie «Versión 118»; `/logros.js` y `/logros.css` con marca de versión 118; `/logros.js` exporta `explorarLogros`, importa `explorerStages` y contiene «Modo exploración · Datos ficticios»; `/explorador.js` → 200 con `export function explorerStages`; `/app.js?v=118` incluye `explorarLogros` e `id === 'logros'`; `/api/coach-logros` y `/api/coach-logros/:id` → 401 sin sesión, con cookie inválida o con `X-Coach-Mode` sin cookie; `/api/logros-access` y `/api/logros-form` mantienen sus validaciones (400, 403, 404, 405) y `/api/coach-logros` con sesión devuelve `sessions: []`; la página pública de logros no incluye explorador ni datos de muestra; regresión del archivo privado v116 (8 documentos, 19 archivos, 1.821.163 bytes y descarga íntegra con SHA-256), privacidad y logout. Resultado: **143 aprobadas, 0 fallidas** (`PROD_OK`). E2E de interfaz con Chrome headless sobre producción: **78 aprobadas, 0 fallidas** (`UI_PROD_OK`): carga pública, login real, índice «Sesión de logros» con 0 sesiones, directorio, explorador completo en `/coach?explorar=logros` (etapas, muestra precargada, validación local, PDFs descargados, formato en papel, resultados en vivo sin sondeo, cierre, informe, reinicio de etapas y vista a 390 px) con **cero llamadas a `/api` durante el explorador** y sin errores de consola ni de activos, regresión de la pestaña v116 (8 documentos), logout y retorno al login. No se crearon sesiones reales de logros.
- **Conteos D1 tras la verificación de producción v118 (solo lectura):** idénticos al baseline previo (`d1_counts_v118_before.json` y `d1_counts_v118_after.json`): 50 tablas (sin contar `_cf_KV`), `d1_migrations=33`, `logros_sessions=0`, `logros_members=0`, `logros_observations=0`, `logros_notes=0`, `coach_archive_documents=8`, `coach_archive_files=19`, `coach_archive_file_chunks=51`, `sessions=1`, `participants=0`, `coach_account=1`, `coach_login_attempts=0`, `coach_logins=1`; índice `logros_observations_session_idx` presente. La v118 no escribió en D1 ni requirió migración o respaldo nuevo.
- **Verificación local v119 (2026-12-28):** compilación `node scripts/build.js` y `node --check dist/server/index.js` correctas; el bundle contiene «Versión 119», `explorarLogros` y «Resultados en vivo», y no contiene «Empresas referidas», «Red de Liderazgo y Coaching ICL», «Modo exploración · Datos ficticios» ni «Sesión de logros · Explorador». Suite Worker: **298 aprobadas, 0 fallidas** (`WORKER_OK`). Suite Node de integración: **540 aprobadas, 0 fallidas** (`TODO_OK`) sobre base local fresca, incluida la sección «H. Sesión de logros» con 145 comprobaciones (formato sin referidos ni ICL, descarte de claves retiradas, validaciones, borrador/envío, PDFs sin campos retirados, resultados en vivo con 2 tarjetas y cierre). E2E local del explorador con Chrome headless: **55 aprobadas, 0 fallidas** (`UI_EXPLORER_OK`): explorador sobrio sin panel introductorio ni avisos repetidos, pestañas de etapa y «Siguiente» directamente, formato del participante precargado sin referidos ni ICL con declaración y botones «Guardar borrador» / «Enviar formato», PDFs sin campos retirados, «Resultados en vivo» de muestra con subtítulo «Vista de ejemplo.» y 2 tarjetas, informe sobrio de un panel, ida y vuelta de etapas sin duplicar navegación, móvil 390 px, cero llamadas a `/api` durante el explorador y cero errores de consola o de activos. Regresión E2E local del flujo real v119: **58 aprobadas, 0 fallidas** (`UI_LOCAL_OK`) con datos sintéticos (borrador y recarga, envío, PDFs, formato en papel, resultados en vivo con 2 tarjetas, edición, cierre/archivo/reapertura, responsive y borrado).
- **Verificación producción v119 (2026-12-28, tras el despliegue, solo lectura salvo login/logout del coach):** `/`, `/herramientas`, `/coach`, `/coach?herramienta=logros`, `/logros-del-equipo`, `/logros-del-equipo/` y `/acceso-a-sesiones` → 200 con pie «Versión 119»; `/app.js?v=119`, `/logros.js` y `/logros.css` → 200; `/logros.js` sin `referrals`, `iclInterest`, «Empresas referidas», «Red de Liderazgo» ni «ICL», con la declaración y los botones «Guardar borrador» / «Enviar formato», `explorarLogros`, `explorerStages`, «Resultados en vivo» y «Vista de ejemplo.», sin «Modo exploración», «Datos ficticios» ni «Sesión de logros · Explorador»; `/logros.css` sin estilos de referidos; `/api/coach-logros` y `/api/coach-logros/:id` → 401 sin sesión, con cookie inválida o con `X-Coach-Mode` sin cookie; `/api/logros-access` y `/api/logros-form` mantienen sus validaciones (400, 403, 404, 405) y rechazan referidos/ICL; con sesión de coach, `GET /api/coach-logros` devuelve `sessions: []`; la página pública de logros no incluye explorador ni datos de muestra; regresión del archivo privado v116 (8 documentos, 19 archivos, 1.821.163 bytes y descarga íntegra con SHA-256), privacidad y logout. Resultado: **145 aprobadas, 0 fallidas** (`PROD_OK`). E2E de interfaz con Chrome headless sobre producción: **80 aprobadas, 0 fallidas** (`UI_PROD_OK`): carga pública, login real, índice «Sesión de logros» con 0 sesiones, directorio, explorador sobrio completo en `/coach?explorar=logros` (etapas, recorrido de ejemplo, validación local, PDFs descargados, papel, «Resultados en vivo» con «Vista de ejemplo.» y 2 tarjetas sin sondeo, cierre, informe, reinicio de etapas y vista a 390 px) con **cero llamadas a `/api` durante el explorador** y sin errores de consola ni de activos, regresión de la pestaña v116 (8 documentos), logout y retorno al login. No se crearon sesiones reales de logros.
- **Conteos D1 tras la verificación de producción v119 (solo lectura):** idénticos al baseline previo (`d1_counts_v119_before.json` y `d1_counts_v119_after.json`): 50 tablas (sin contar `_cf_KV`), `d1_migrations=33`, `logros_sessions=0`, `logros_members=0`, `logros_observations=0`, `logros_notes=0`, `coach_archive_documents=8`, `coach_archive_files=19`, `coach_archive_file_chunks=51`, `sessions=1`, `participants=0`, `coach_account=1`, `coach_login_attempts=0`, `coach_logins=1`; índice `logros_observations_session_idx` presente. La v119 no escribió en D1 ni requirió migración o respaldo nuevo.
- **Pendiente no bloqueante:** faltan las cabeceras `strict-transport-security`, `content-security-policy` y `x-frame-options` en `/`, y sigue pendiente una prueba manual exhaustiva en navegador (escritorio y móvil) de todas las herramientas, exploradores y PDFs específicos.
