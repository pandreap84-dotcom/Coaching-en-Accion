# Instrucciones para continuar el trabajo (`v127` publicada el 2026-12-29)

Guía para retomar el desarrollo —tú o cualquier IA— desde GitHub, con el estado real del proyecto y su historial de recuperación.

## 1. Enlaces

| Concepto | Enlace |
|---|---|
| Repositorio | https://github.com/pandreap84-dotcom/Coaching-en-Accion |
| Rama activa (Firma electrónica + Procesos v126 · v127) | `feat/firma-inscripciones-v127` (fusionada en `main` por el **PR #6**; publicada en Cloudflare el 2026-12-29) |
| `main` (v127: Procesos v126 + firma electrónica) | `main` contiene la v127 tras el PR #6; **publicada en Cloudflare y `0034`/`0035` aplicadas en D1** |
| Rama histórica de recuperación | https://github.com/pandreap84-dotcom/Coaching-en-Accion/tree/recuperacion-v115 |
| **Aplicación publicada** | https://coaching-en-accion.p-andrea-p84.workers.dev |
| Panel del coach | https://coaching-en-accion.p-andrea-p84.workers.dev/coach |
| Procesos / Folios en 6 etapas (v126, en `main` por PR #5, publicada con la v127) | `/coach?herramienta=procesos` (detalle `&folio=<id>&etapa=<stageKey>`) |
| Inscripción y acuerdo de Coaching de Vida (v127, publicada el 2026-12-29) | Participante `/ingreso-coaching-vida` · Coach `/coach?herramienta=inscripcion-vida` y `/coach?herramienta=prediagnostico-vida` |
| Sección privada de Discamus | https://coaching-en-accion.p-andrea-p84.workers.dev/coach?herramienta=discamus-recuperacion |
| Sesión de logros (panel del coach) | https://coaching-en-accion.p-andrea-p84.workers.dev/coach?herramienta=logros |
| Sesión de logros (explorador) | https://coaching-en-accion.p-andrea-p84.workers.dev/coach?explorar=logros |
| Sesión de logros (participantes) | https://coaching-en-accion.p-andrea-p84.workers.dev/logros-del-equipo |
| Guía de despliegue | [DESPLIEGUE_CLOUDFLARE.md](DESPLIEGUE_CLOUDFLARE.md) |
| Página local | http://localhost:3000 (tras `npm ci`, `npm run build` y `npm start`) |

**Sobre la página:** la aplicación está publicada en **Cloudflare Workers + D1** (plan gratuito) en https://coaching-en-accion.p-andrea-p84.workers.dev. GitHub aloja el código y GitHub Pages no ejecuta la app (solo sirve archivos estáticos); el antiguo sitio de ChatGPT Sites (`rueda-ejecutiva-coaching.rea-de-traba-7672.chatgpt.site`) devuelve 404. En local se ejecuta con Node.js + SQLite en `http://localhost:3000`.

El despliegue, los secretos y la verificación están documentados en [`DESPLIEGUE_CLOUDFLARE.md`](DESPLIEGUE_CLOUDFLARE.md); nunca subas secretos ni datos reales al repositorio.

## 2. Estado actual (no perder de vista)

- **Versión publicada (Firma electrónica + Procesos v126):** **127** (`siteVersion: 127`, pie visible «Versión 127») en la rama **`feat/firma-inscripciones-v127`**, **fusionada en `main` por el PR #6** y **publicada en Cloudflare el 2026-12-29** (Worker `coaching-en-accion`, versión `fb46325d-a109-4956-916b-2ab4961694e3`, despliegue del 2026-12-29T22:19:17.650Z, vía Wrangler CLI; sin tocar `recuperacion-v115` ni Workers Builds). Las migraciones `0034` y `0035` quedaron **aplicadas en D1 remoto** tras respaldo SQL completo y autorización expresa.
- **Firma electrónica simple de la Inscripción y acuerdo (v127):**
  - El coachee dibuja su firma en un canvas (`public/firma-pad.js`), marca **dos casillas** (términos y firma electrónica), solicita un código de **6 dígitos** desde su pantalla y lo escribe para firmar. El código vence a los **10 minutos**, es de **un solo uso**, se **bloquea tras 3 intentos fallidos** y hay un límite de **20 solicitudes por hora** por expediente; se guarda hasheado (SHA-256 con `processId`). El acuerdo ya no se cierra con `/finalizar` (409): se formaliza con `POST /api/life-intake/firmar`.
  - El **coach solo ve el código en su panel** (`/coach?herramienta=inscripcion-vida`) para reenviarlo manualmente por WhatsApp o correo. El envío automático por correo (Brevo) es **opcional**: solo se activa si el Worker tiene `BREVO_API_KEY`, `MAIL_FROM` y `MAIL_FROM_NAME`; sin clave no hay servicios externos ni costo.
  - Al firmar se asigna el radicado `INS-YYYY-000001`, se guardan la instantánea del acuerdo, la imagen PNG de la firma, los hashes SHA-256 (acuerdo, firma y evidencia) y la evidencia (IP, dispositivo/navegador, fechas, versión del acuerdo `2026.12`), y se genera el **PDF firmado** con «Constancia de firma electrónica».
  - El coach puede **invalidar la firma** (queda `invalidado`, se borra el PDF del acuerdo, se limpian `agreement_at`/`coach_approved_at` y el expediente vuelve al paso 4 para re-firmar con un código nuevo) y **eliminar el expediente definitivamente** con confirmación `ELIMINAR` (borra primero `life_intake_verification_codes`, `life_intake_radicados` y `life_intake_signatures`, luego documentos, historial de agenda, proceso y vínculos de `process_session_links`; conserva el folio de Procesos).
  - En demostración el código es ficticio y visible, el radicado es `INS-DEMO-000001` y el PDF dice «Demostración · Datos ficticios. Sin validez.»; los expedientes legados sin firma quedan `pendiente` y su PDF indica «pendiente de firma».
  - Se conserva la integración con lo de Procesos v126: `public/coaching-ui.js`, toasts «Guardado con éxito» / «Se envió con éxito», botones «Eliminar» con modal `coachingShowDeleteModal`, `procesos-*`, rutas `/coach/` y `PRAGMA foreign_keys = ON`.
- **Migración aditiva `drizzle/0035_life_intake_signature.sql` (APLICADA en D1 remoto el 2026-12-29):** **100% aditiva** — crea **3 tablas nuevas** (`life_intake_verification_codes`, `life_intake_radicados` y `life_intake_signatures`, con FK `process_id REFERENCES life_intake_processes(id)`) y **2 índices** (`life_intake_verification_codes_process_idx`, `life_intake_signatures_process_idx`), sin modificar tablas existentes. Se aplicó **después** de `0034` (fila 36 de `d1_migrations`), con respaldo SQL completo previo de D1 y autorización expresa; quedó vacía (0 filas).
- **Verificación local v127:** `node --check` sobre los 10 archivos JS nuevos/modificados y JSON válidos; `node scripts/build.js` → exit 0 (`dist/server/index.js`, 3.494.468 bytes); suite Worker v127 (`tests/worker_suite_127.mjs`) → **547 aprobadas, 0 fallidas (`WORKER_OK`)**; prueba de Procesos v127 (`tests/test_procesos_v127.mjs`) → **ALL V127 TESTS PASSED** (Dossier 4 páginas/58.123 bytes/0 violaciones WinAnsi, backend E2E); smoke de PDF v127 (`tests/pdf_smoke_127.mjs`) → **PDF_SMOKE_127_OK** (firmado real 4 páginas/9.503 bytes, demo 4 páginas/9.265 bytes, sin firma y prediagnóstico). Las suites y artefactos de prueba viven fuera del repositorio y no se copian a él.
- **Respaldo local de la firma original:** rama local `feat/firma-inscripciones-v126`, commit `409a008` (12 archivos, +1307/−80), sin push; solo para consulta.
- **Pestaña «Procesos», folios y arquitectura de 6 etapas (v126):**
  - Ruta del coach `/coach?herramienta=procesos` (detalle `&folio=<id>&etapa=<stageKey>`) y API `/api/coach-processes*` protegida con `hasCoachSession` (`procesos-api.js`).
  - Convención de folios: Vida y Ejecutivo por número de identificación del coachee (o folio interno `VID/EJE-YYYY-XXXX`, etiqueta `Nombre · ID <id>`); Equipos por `NIT-EQ-CODIGO[-CICLO]` con validación módulo 11 DIAN (etiqueta `Nombre del Equipo · NIT ...`), más importación no destructiva en 1 clic de equipos existentes (como Discamus) sin duplicar ni borrar sesiones.
  - 6 etapas automáticas por folio (`1. Acercamiento`, `2. Diagnóstico`, `3. Retos`, `4. Reinvención`, `5. Logros`, `6. Informe final`), explorador navegable con menú lateral, migas de pan, semáforo de completitud, línea de tiempo, explorador rápido de práctica (`/coach?explorar=<tool>`), archivo/papelera/borrado reforzado por clave exacta de folio (preservando las sesiones reales) y Dossier Ejecutivo PDF en Etapa 6.
  - Estandarización compartida (`public/coaching-ui.js`): confirmaciones flotantes «Guardado con éxito» / «Se envió con éxito», borrado inline seguro con confirmación `ELIMINAR` y PDFs ejecutivos limpios en herramientas de Vida y Ejecutivo, respetando la Sesión de Logros v125 y preservando intactas todas las sesiones existentes y el archivo privado de Discamus.
- **Migración aditiva `drizzle/0034_procesos_folios.sql` (en `main` por PR #5, APLICADA en D1 remoto el 2026-12-29):** es **100% aditiva** — solo crea **2 tablas nuevas** (`coaching_processes` y `process_session_links`) y sus índices (`coaching_processes_mod_status_idx`, `process_session_links_proc_idx`), sin modificar ni borrar tablas existentes ni datos de sesiones/Discamus. Se aplicó antes de `0035` (fila 35 de `d1_migrations`), con respaldo SQL completo previo de D1 y autorización expresa; quedó vacía (0 filas). Para futuras migraciones en producción sigue requiriéndose **respaldo previo de D1 y autorización expresa** antes de `wrangler d1 migrations apply coaching-en-accion --remote`.
- **Verificación local v126:** `node --check` sobre los 20 archivos JS nuevos/modificados, `node scripts/build.js` + `node --check dist/server/index.js` (bundle con «Versión 126», `/coaching-ui.js`, `/procesos-coach.js`, `/procesos.css` y `/coach/`), y suite E2E + generación real de PDF con `jsPDF` (`test_procesos_v126.mjs`, 0 violaciones WinAnsi, inspección visual página por página verificada) aprobada al 100%.
- **Base histórica (v115–v125):** la base mantiene el historial completo de recuperación (`recuperacion-v115`, Discamus v116, Sesión de Logros v117–v125 con migraciones `0031`–`0033`). **No** significa haber recuperado los frontends históricos originales v116 ni v162 de ChatGPT Sites.
- **Frontend base:** original exacto v115 recuperado (16 activos en `public/` y `public/*.webp`, `favicon.ico`), más el módulo de la sección privada de Discamus, el módulo de la Sesión de logros (`public/logros.js` y `public/logros.css`, con el explorador de las v118 y v119) y los parches ya documentados. El original v115 exacto está en el paquete externo `recuperado/sitios_v115/`.
- **Backend:** base AI Studio v90 + módulos **reconstruidos y etiquetados**: Selección DISC, Matriz de metas personales, backend de Reinvención, directorio de etapas del coach, archivo documental privado del coach y Sesión de logros (`logros-api.js`). **No** es el backend original de ChatGPT Sites v115 (no recuperado; producción en 404).
- **Sección privada «Discamus · recuperación»:** disponible en `/coach?herramienta=discamus-recuperacion` solo con sesión de coach. Los documentos reconstruidos/recuperados de Discamus (S-09, ronda `4884a3681412465bb3519eef37315e99`) se sirven desde D1 mediante `GET /api/coach-archive`, `GET /api/coach-archive/:id` (o `docKey`) y `GET /api/coach-archive/file/:fileId`, todas protegidas por `hasCoachSession`. El contenido real vive solo en D1 y en la carpeta privada de respaldo; **no** está en el repositorio ni se muestra a participantes. Contenido: 8 documentos, 19 archivos (incluidos originales recuperados sin modificar), 51 fragmentos y 1.821.163 bytes. El PDF original del Diagnóstico y las ruedas individuales completas no se recuperaron; las reconstrucciones están etiquetadas.
- **Sesión de logros (Coaching de Equipos, versiones 117-119):** herramienta híbrida coach + participantes por código o enlace, en la etapa «Logros y cierre» del directorio de Coaching de Equipos. Ruta del coach: `/coach?herramienta=logros` (índice; detalle con `&id=<sessionId>`); ruta pública: `/logros-del-equipo` (código `LOG-XXXX-XXXX-XXXX-XXXX` o enlace `?codigo=LOG-...`). Desde la v119 el formato «El Cliente en el rol de Observador» tiene satisfacción, cuatro factores con texto (confianza, preguntas, respeto, escucha), cinco preguntas abiertas y declaración de firma mediante nombre + declaración (sin firma dibujada); **no** incluye «Empresas referidas» ni «Red de Liderazgo y Coaching ICL». Al leer respuestas guardadas de versiones anteriores se descartan esas claves retiradas (`lgrReadData` en el backend, `logrosNormalizeData` en el frontend) sin modificar D1, y el servidor ignora esas claves si llegan en un envío. Los botones del formato son «Guardar borrador» y «Enviar formato». El coach gestiona avances manuales (notas de repaso, logro individual, logro colectivo y actividad vivencial), pestañas «Repaso y avances», «Observador», «Resultados en vivo» (auto-refresco 5 s), «Cierre» e «Informe», cierre/reapertura, archivo/desarchivo, edición de datos, copia de código/enlace, formato en papel, PDFs consolidado e individuales con `jsPDF` (`/jspdf.js`, en el navegador y sin servicios externos) y borrado con confirmación `ELIMINAR`. API pública `/api/logros-access` y `/api/logros-form` (con `X-Participant-Key`); API del coach `/api/coach-logros` y `/api/coach-logros/:id`, siempre con `hasCoachSession`. Tablas de la migración `0032_logros.sql`: `logros_sessions`, `logros_members`, `logros_observations` (índice `logros_observations_session_idx`) y `logros_notes`. La sesión de logros es independiente de `sessions`. El formato «Observador Líder Coach» (pág. 29) quedó fuera del primer alcance. La **versión 118** añadió el explorador de la herramienta en `/coach?explorar=logros` (enlace «Explorar herramienta» de la entrada «Sesión de logros» en el directorio) con dos etapas («Formato del participante» y «Panel del coach»). La **versión 119** lo dejó con el estilo sobrio de las demás sesiones: encabezado estándar de práctica («Sesión de logros», «Modo exploración. Abre cualquier etapa sin diligenciar datos.» y «Volver a la herramienta en el panel»), pestañas de etapa + «Siguiente» y directamente el contenido, sin panel introductorio ni avisos repetidos; conserva un recorrido de ejemplo en memoria (con la pestaña «Resultados en vivo» visible, subtítulo «Vista de ejemplo.» y tarjetas «Formatos enviados» y «Satisfacción»), validación local que replica la del servidor, PDFs reales con `jsPDF`, sin llamadas a la API de logros, sin escrituras, sin `localStorage` ni sondeo automático. La ruta pública `/logros-del-equipo` no muestra el explorador ni datos de muestra y sin sesión de coach no se abre.
- **D1 y migraciones:** Worker `coaching-en-accion` y D1 `coaching-en-accion` (`55467cc5-f41d-47ad-b04a-c5530ad597d2`). **36 migraciones aplicadas** (2026-12-29), incluidas `0031_coach_archive.sql` (tablas `coach_archive_documents`, `coach_archive_files`, `coach_archive_file_chunks` e índice), `0032_logros.sql` (cuatro tablas de logros y su índice, aplicada el 2026-12-28), `0034_procesos_folios.sql` y `0035_life_intake_signature.sql` (ambas el 2026-12-29, en orden, tras respaldo SQL completo de D1 fuera del repositorio: `respaldo_d1_pre_migracion_0034_0035_20261229.sql`, 2.522.287 bytes, y bookmark de Time Travel previo `00000047-00000004-00005150-6b78ef1f795bb5b1aab57b5a1df04b0f`; bookmark posterior `00000047-0000000a-00005150-ff6a19729126b5bfeb9251d2ec9076af`). La carga privada de Discamus se hizo con autorización expresa, respaldo previo SQL/Time Travel y 78 sentencias idempotentes sin `DELETE`; su respaldo está fuera del repositorio en `RESPALDO_PRIVADO_DISCAMUS_2026-12-27/`. La migración `0032` se aplicó con respaldo privado previo SQL/Time Travel y conteos en `RESPALDO_PRIVADO_LOGROS_2026-12-28/` (bookmark previo `0000001c-00000000-0000514f-7ef7fee437a6f2259e50593ea122bb90`); no se cargaron datos reales de logros (`logros_*=0`). **Estado actual:** 58 tablas de usuario, 36 migraciones, 10 índices; las 53 tablas previas conservaron exactamente sus conteos y las 5 tablas nuevas (`coaching_processes`, `process_session_links`, `life_intake_verification_codes`, `life_intake_radicados`, `life_intake_signatures`) quedaron en 0 filas. Sin migraciones pendientes conocidas; cualquier futura migración requiere respaldo y autorización.
- **Producción v127 (2026-12-29):** desplegada con Wrangler CLI desde `repo_publish` (versión `fb46325d-a109-4956-916b-2ab4961694e3`, despliegue del 2026-12-29T22:19:17.650Z, 100 %; secretos `COACH_PASSWORD_PEPPER` y `COACH_SETUP_CODE` conservados; Brevo no configurado). Verificación remota de solo lectura: `/`, `/coach`, `/coach?herramienta=procesos`, `/coach?herramienta=inscripcion-vida`, `/coach?herramienta=prediagnostico-vida` → 200 con «Versión 127» en el pie y activos `?v=127`; `/ingreso-coaching-vida` → 200 con activos `?v=127` (su plantilla de participante no muestra pie de versión); `/firma-pad.js`, `/vida-ingreso.js`, `/vida-ingreso.css`, `/vida-ingreso-entry.js`, `/vida-ingreso-model.js`, `/vida-ingreso-pdf.js` y `/procesos-coach.js` → 200; `/procesos-coach.js` contiene `inscripcion-vida`, `prediagnostico-vida` y `/api/coach-processes`; `/api/life-intake` sin `id` → 404 JSON esperado, `/api/life-intake?vista=coach` → 401 y `/api/coach-processes` sin sesión → 401. No se crearon expedientes, firmas ni otros datos reales.
- **Verificación v119 (publicada en producción):** compilación y `node --check` correctos; suite Worker **298 aprobadas, 0 fallidas**; suite Node de integración **540 aprobadas, 0 fallidas** (sección «H. Sesión de logros»: 145); E2E local del explorador **55 aprobadas, 0 fallidas** (cero llamadas a `/api` durante el recorrido) y regresión E2E local del flujo real **58 aprobadas, 0 fallidas**, con datos sintéticos. En producción: **145 aprobadas, 0 fallidas** sobre la API real (incluida regresión del archivo privado v116) y **80 aprobadas, 0 fallidas** en el E2E de interfaz con Chrome headless (explorador sobrio con recorrido de ejemplo y «Resultados en vivo» sin llamadas a la API ni escrituras, sin crear sesiones reales de logros).
- **Verificación v118:** compilación y `node --check` correctos; suite Worker **292 aprobadas, 0 fallidas**; suite Node de integración **535 aprobadas, 0 fallidas**; E2E local del explorador **53 aprobadas, 0 fallidas** y regresión E2E local del flujo real **57 aprobadas, 0 fallidas**. En producción: **143 aprobadas, 0 fallidas** sobre la API real y **78 aprobadas, 0 fallidas** en el E2E de interfaz con Chrome headless.
- **Verificación v117:** compilación y `node --check` correctos; suite Worker **288 aprobadas, 0 fallidas**; suite Node de integración **531 aprobadas, 0 fallidas** (incluye la sección «H. Sesión de logros» con fixtures sintéticos); E2E de interfaz local **57 aprobadas, 0 fallidas** con datos sintéticos. En producción: **138 aprobadas, 0 fallidas** sobre la API real (incluida regresión del archivo privado v116) y **27 aprobadas, 0 fallidas** en el E2E de interfaz con Chrome headless (sin crear sesiones reales de logros).
- **Sesiones históricas:** 18 identificadas por metadatos; el archivo privado de Discamus es la primera recuperación documental publicada en el panel del coach. No inventar ni sembrar datos reales.
- **`main`:** contiene la **v127** tras fusionar el **PR #6** (`feat/firma-inscripciones-v127` → `main`, merge commit), que integra Procesos v126 (PR #5, `3984853`) y la firma electrónica; publicada en Cloudflare con `0034` y `0035` aplicadas en D1. La rama local `feat/firma-inscripciones-v126` (commit `409a008`, sin push) conserva la firma original como respaldo.
- **Producción:** la **v127** está desplegada y verificada desde el 2026-12-29 (versión `fb46325d-a109-4956-916b-2ab4961694e3`). Historial anterior: la v119 estuvo publicada hasta ese despliegue. El commit `9804856` en `recuperacion-v115` disparó el build `d6693ef8-ea1a-408f-8233-c28a5847ac80` (éxito, 2026-12-28T20:01:03Z → 20:02:06Z) → versión `08c275d1-1dcf-4285-8252-31e76acf6c54` (número 19, deployment `a297f95b-198d-4ecc-b40a-e152a0ceb397`). La v118 quedó como versión anterior `ef86d951-4d60-48f2-ba12-cfe00bcd585a` (deployment `f808460d-c299-4680-8e94-fdc2351d42cf`); antes están la v117 `ee1ef1c8-8054-4be6-b5a5-262396bbd87e` (deployment `c92c1925-148b-4533-bc65-7b78329a48cf`) y la v116 `720c04a1-a22f-43b0-84af-ab67840e7a0d` (deployment `e386fd96-d90b-44d9-b904-e25af05f6449`). Cualquier push posterior a `recuperacion-v115` (incluida documentación) vuelve a construir y desplegar el mismo código con IDs nuevos; el detalle y el rollback están en [`DESPLIEGUE_CLOUDFLARE.md`](DESPLIEGUE_CLOUDFLARE.md).

Detalle completo de la recuperación: [`INFORME_RECUPERACION.md`](INFORME_RECUPERACION.md).

## 3. Reglas para futuros cambios

1. Trabaja en `recuperacion-v115` o crea una rama nueva a partir de ella. **No** hagas push a `main` ni `force push` sin autorización expresa.
2. No inventes datos ni presentes reconstrucciones como originales. Conserva las etiquetas «Módulo reconstruido» / «Backend reconstruido» y las notas de módulo reconstruido.
3. No declares recuperadas las versiones históricas originales v116 ni v162 sin evidencia nueva. La versión 119 de la aplicación es la versión nueva de esta rama (Sesión de logros sin referidos ni ICL y explorador sobrio con resultados en vivo), no el frontend original recuperado; la 118 añadió el explorador, la 117 la Sesión de logros y la 116 la sección privada de Discamus.
4. La versión publicada es **127** (`siteVersion: 127`, pie «Versión 127»). Cuando crees una versión nueva, sigue `AGENTS.md`: actualiza `siteVersion` y el pie «Versión N» en portada y panel del coach, y pruébalo en la compilación. No publiques en Cloudflare ni apliques nuevas migraciones en D1 sin autorización expresa y respaldo previo.
5. No subas al repositorio contraseñas, códigos de configuración, tokens, bases de datos, `data/`, `node_modules/`, `dist/`, informes descargados, respaldos, documentos de Discamus, vistas previas ni respuestas de sesiones reales (incluidas las de Sesión de logros). El `.gitignore` ya cubre lo habitual. El contenido del archivo privado solo se sirve desde D1.
6. Cualquier cambio en el archivo privado, en la Sesión de logros o en D1 requiere autorización, respaldo previo, operación puntual por IDs/códigos y verificación posterior; nunca limpiezas SQL masivas ni borrado de tablas. No cambies la privacidad: la sección de Discamus es solo para la coach y las respuestas y notas de logros solo las ve el coach. Desde la v119 el formato vigente no incluye «Empresas referidas» ni «Red de Liderazgo y Coaching ICL»; al leer respuestas guardadas de versiones anteriores se descartan esas claves sin modificar D1.
7. Antes de cambiar código, revisa `AGENTS.md` (flujo de herramientas y exploradores). Mantén los exploradores en modo sin datos reales y las pruebas con fixtures sintéticos.
8. Cualquier cambio funcional debe compilarse y probarse antes del commit.
9. Para publicar cambios en producción usa `wrangler.toml` y sigue [`DESPLIEGUE_CLOUDFLARE.md`](DESPLIEGUE_CLOUDFLARE.md). No borres ni sobrescribas la base D1 ni cambies secretos sin necesidad. La integración Git/Workers Builds del Worker apunta a `recuperacion-v115`; no la cambies a `main` ni hagas push a `main` sin autorización expresa.

## 4. Ejecutar en local

Requisitos: Node.js >= 22.13 (probado con 22.13.1; usa `node:sqlite`).

```bash
npm ci
npm run build
npm start
```

Abre `http://localhost:3000`. El servidor crea `data/sesiones.sqlite` con las migraciones al arrancar; no incluyas `data/` en commits ni en paquetes.

Para el panel del coach, define antes de arrancar variables propias (no las guardes en el repo):

```powershell
$env:COACH_SETUP_CODE = '<código de configuración que elijas>'
$env:COACH_PASSWORD_PEPPER = '<cadena aleatoria larga>'
npm start
```

Crea tu usuario en el primer acceso. No uses datos reales en copias de prueba ni en la base local de pruebas.

## 5. Verificación antes de cada commit

```bash
npm run build
node --check dist/server/index.js
```

Comprueba además, en la build, que la portada y el panel del coach muestren el pie «Versión 127» (o el número nuevo si estás creando versión) y que las rutas principales respondan: `/`, `/herramientas`, `/ingreso-coaching-vida`, `/coach?herramienta=inscripcion-vida`, `/coach?herramienta=prediagnostico-vida`, `/coach?herramienta=procesos`, `/coach?herramienta=discamus-recuperacion`, `/coach?herramienta=logros`, `/coach?explorar=logros`, `/logros-del-equipo`, `/logros-del-equipo?codigo=LOG-...`, `/coaching-de-vida`, `/coaching-de-equipos`, `/test-disc`, `/seleccion-disc`, etc.

Las suites de integración y sus salidas están en el paquete externo de recuperación y en los scripts de prueba usados durante la recuperación. Las suites v127 están en copias externas (`tests/worker_suite_127.mjs`, `tests/test_procesos_v127.mjs`, `tests/pdf_smoke_127.mjs`) adaptadas a `repo_publish` con `node:sqlite` y usan exclusivamente fixtures sintéticos; no se copian al repositorio. Estado local v127: Worker 547/0 (`WORKER_OK`), Procesos v127 (`ALL V127 TESTS PASSED`, Dossier 4 páginas/58.123 bytes/0 violaciones WinAnsi), smoke PDF (`PDF_SMOKE_127_OK`, firmado real 4 páginas/9.503 bytes, demo 4 páginas/9.265 bytes). En producción sigue la v119: API 145/0 y E2E de interfaz 80/0; verificación remota de integridad de D1 v116: 314/0. Si añades pruebas al repositorio, ejecútalas antes del push.

## 6. Flujo sugerido para cambios y nuevas versiones

```bash
git clone https://github.com/pandreap84-dotcom/Coaching-en-Accion.git
cd Coaching-en-Accion
git checkout recuperacion-v115
# o: git checkout -b version-120 recuperacion-v115

# ... cambios ...
npm run build
node --check dist/server/index.js

git status
git add <archivos>
git commit -m "Descripción del cambio"
git push origin recuperacion-v115

# Publicar en producción (Cloudflare Workers + D1)
npx wrangler@4.42.0 deploy
```

Para subir a GitHub necesitas autorización de la cuenta propietaria (`pandreap84-dotcom`): iniciar sesión en el navegador cuando Git Credential Manager lo solicite o usar un token de acceso personal con permiso de escritura. Nunca escribas el token en el chat ni en archivos del repositorio. Para Wrangler, inicia sesión con `wrangler login` (OAuth en el navegador) o configura una API Token en Wrangler sin compartirla en el chat ni en el repositorio.

## 7. Contexto para otra IA

Puedes pasar este bloque a la IA que continúe:

```text
Trabaja sobre el repositorio https://github.com/pandreap84-dotcom/Coaching-en-Accion.
La rama feat/firma-inscripciones-v127 se fusionó en main mediante el PR #6 y está publicada
en Cloudflare desde el 2026-12-29 (versión fb46325d-a109-4956-916b-2ab4961694e3, despliegue
2026-12-29T22:19:17.650Z vía Wrangler CLI); no toques main ni recuperacion-v115 sin autorización.
No cambies la integración Git/Workers Builds del Worker.
El código es la recuperación de Herramientas de Coaching: frontend base v115 y módulos
reconstruidos y etiquetados (Selección DISC, Metas personales, Reinvención, archivo
documental privado del coach) sobre la base AI Studio v90; el backend original de ChatGPT
Sites v115 no se recuperó. La versión publicada es 127 (siteVersion y pie visible «Versión 127»):
integra la firma electrónica simple de la Inscripción y acuerdo de Coaching de Vida (canvas
public/firma-pad.js, dos casillas, código de 6 dígitos de un solo uso que vence a los 10 min,
se bloquea tras 3 intentos y admite 20 solicitudes por hora; el coach solo ve el código en su
panel para reenviarlo manualmente; Brevo opcional con BREVO_API_KEY/MAIL_FROM/MAIL_FROM_NAME;
radicado INS-YYYY-000001; PDF firmado con constancia y hashes SHA-256; invalidar/re-firmar;
demo INS-DEMO-000001 con «Demostración · Datos ficticios. Sin validez.»; tablas
life_intake_verification_codes, life_intake_radicados y life_intake_signatures de la migración
aditiva 0035, ya aplicada en D1 el 2026-12-29 tras respaldo SQL completo y autorización) sobre
la base de Procesos v126 (PR #5, migración 0034 ya aplicada en D1 en el mismo despliegue).
Producción corre la v127 con 36 migraciones aplicadas (58 tablas de usuario; las tablas nuevas
quedaron en 0 filas) y los secretos COACH_PASSWORD_PEPPER y COACH_SETUP_CODE conservados.
La v119 dejó la «Sesión de logros» sin «Empresas referidas» ni
«Red de Liderazgo y Coaching ICL» y con el explorador de /coach?explorar=logros sobrio; la
versión 118 añadió el explorador; la 117 añadió la herramienta «Sesión de logros» en
Coaching de Equipos con panel /coach?herramienta=logros y participantes en
/logros-del-equipo, código LOG-XXXX-XXXX-XXXX-XXXX, formato «El Cliente en el rol de
Observador» y PDFs con jsPDF; tablas logros_* de la migración 0032). La versión 116 añadió
la sección privada «Discamus · recuperación» (/coach?herramienta=discamus-recuperacion)
servida desde D1 con las tablas coach_archive_* (migración 0031, 8 documentos, 19 archivos,
51 fragmentos). El contenido real de Discamus solo vive en D1 y en el respaldo privado
fuera del repo: no lo copies al repositorio ni lo expongas a participantes. La Sesión de
logros no tiene datos reales en producción (logros_*=0). No declares recuperadas las
versiones históricas originales v116 ni v162 ni inventes datos de sesiones. Lee
INFORME_RECUPERACION.md, INSTRUCCIONES_CONTINUACION.md, AGENTS.md y
DESPLIEGUE_CLOUDFLARE.md antes de cambiar nada.
Node >= 22.13: npm ci && npm run build && npm start (http://localhost:3000). Verifica con
node --check dist/server/index.js antes de hacer commit y push. Producción:
Cloudflare Workers + D1 (https://coaching-en-accion.p-andrea-p84.workers.dev),
configurada en wrangler.toml; no guardes secretos en el repositorio.
```

## 8. Pendientes reales

- Reemplazar la reconstrucción por el backend original v115 solo si aparece una copia externa o acceso al proyecto original.
- Contenido de las 18 sesiones históricas: no recuperado (depende de la base de producción o de PDF/EML ya inexistentes). En Discamus se recuperaron y publicaron en privado los documentos disponibles, pero el PDF original del Diagnóstico y el DOCX de Diagnóstico de WhatsApp no se recuperaron (este último devolvió HTTP 410), y las ruedas individuales no pueden reconstruirse completas.
- Activos históricos v116 y versión v162: sin evidencia recuperable.
- Sesión de logros: el formato «Observador Líder Coach» (pág. 29 de *Herramientas de coaching de equipos*) quedó fuera del primer alcance; solo se implementó «El Cliente en el rol de Observador». Los avances se registran manualmente (no hay automatismos de medición).
- Endurecer cabeceras de seguridad en `/`: faltan `strict-transport-security`, `content-security-policy` y `x-frame-options` (no bloqueante para el funcionamiento actual).
- Probar manualmente en navegador (escritorio y móvil) todas las herramientas, exploradores y PDFs específicos. La verificación automática cubrió rutas principales, login, sesión compartida de dos participantes, PDF de proceso de selección, arnés live de la v115 (378 comprobaciones), archivo privado v116 (Worker 148, Node 391, D1 remoto 314, producción API 329 y E2E de interfaz en producción 24), Sesión de logros v117-119 (v119: Worker 298, Node 540, E2E local del explorador 55, E2E local del flujo real 58, producción API 145 y E2E de interfaz en producción 80, con regresión del archivo privado v116) y la verificación visual de portada, `/herramientas`, `/acceso-a-sesiones`, `/coach`, la sección privada de Discamus y la Sesión de logros (local con fixtures sintéticos y en producción).
