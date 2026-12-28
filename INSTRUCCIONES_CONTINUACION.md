# Instrucciones para continuar el trabajo (rama `recuperacion-v115`)

Guía para retomar el desarrollo —tú o cualquier IA— desde GitHub, con el estado real de la recuperación.

## 1. Enlaces

| Concepto | Enlace |
|---|---|
| Repositorio | https://github.com/pandreap84-dotcom/Coaching-en-Accion |
| Rama de trabajo | https://github.com/pandreap84-dotcom/Coaching-en-Accion/tree/recuperacion-v115 |
| Comparación con `main` | https://github.com/pandreap84-dotcom/Coaching-en-Accion/compare/main...recuperacion-v115 |
| **Aplicación publicada** | https://coaching-en-accion.p-andrea-p84.workers.dev |
| Panel del coach | https://coaching-en-accion.p-andrea-p84.workers.dev/coach |
| Sección privada de Discamus | https://coaching-en-accion.p-andrea-p84.workers.dev/coach?herramienta=discamus-recuperacion |
| Sesión de logros (panel del coach) | https://coaching-en-accion.p-andrea-p84.workers.dev/coach?herramienta=logros |
| Sesión de logros (explorador) | https://coaching-en-accion.p-andrea-p84.workers.dev/coach?explorar=logros |
| Sesión de logros (participantes) | https://coaching-en-accion.p-andrea-p84.workers.dev/logros-del-equipo |
| Guía de despliegue | [DESPLIEGUE_CLOUDFLARE.md](DESPLIEGUE_CLOUDFLARE.md) |
| Página local | http://localhost:3000 (tras `npm ci`, `npm run build` y `npm start`) |

**Sobre la página:** la aplicación está publicada en **Cloudflare Workers + D1** (plan gratuito) en https://coaching-en-accion.p-andrea-p84.workers.dev. GitHub aloja el código y GitHub Pages no ejecuta la app (solo sirve archivos estáticos); el antiguo sitio de ChatGPT Sites (`rueda-ejecutiva-coaching.rea-de-traba-7672.chatgpt.site`) devuelve 404. En local se ejecuta con Node.js + SQLite en `http://localhost:3000`.

El despliegue, los secretos y la verificación están documentados en [`DESPLIEGUE_CLOUDFLARE.md`](DESPLIEGUE_CLOUDFLARE.md); nunca subas secretos ni datos reales al repositorio.

## 2. Estado actual (no perder de vista)

- **Versión de la aplicación:** **118** (`siteVersion: 118`), con pie visible «Versión 118» en portada y panel del coach. Es una versión nueva de esta rama (explorador de la Sesión de logros); **no** significa haber recuperado el frontend histórico original v117 de ChatGPT Sites. Las versiones históricas originales v116 y v162 siguen sin recuperarse.
- **Frontend base:** original exacto v115 recuperado (16 activos en `public/` y `public/*.webp`, `favicon.ico`), más el módulo de la sección privada de Discamus, el módulo de la Sesión de logros (`public/logros.js` y `public/logros.css`, con el explorador de la v118) y los parches ya documentados. El original v115 exacto está en el paquete externo `recuperado/sitios_v115/`.
- **Backend:** base AI Studio v90 + módulos **reconstruidos y etiquetados**: Selección DISC, Matriz de metas personales, backend de Reinvención, directorio de etapas del coach, archivo documental privado del coach y Sesión de logros (`logros-api.js`). **No** es el backend original de ChatGPT Sites v115 (no recuperado; producción en 404).
- **Sección privada «Discamus · recuperación»:** disponible en `/coach?herramienta=discamus-recuperacion` solo con sesión de coach. Los documentos reconstruidos/recuperados de Discamus (S-09, ronda `4884a3681412465bb3519eef37315e99`) se sirven desde D1 mediante `GET /api/coach-archive`, `GET /api/coach-archive/:id` (o `docKey`) y `GET /api/coach-archive/file/:fileId`, todas protegidas por `hasCoachSession`. El contenido real vive solo en D1 y en la carpeta privada de respaldo; **no** está en el repositorio ni se muestra a participantes. Contenido: 8 documentos, 19 archivos (incluidos originales recuperados sin modificar), 51 fragmentos y 1.821.163 bytes. El PDF original del Diagnóstico y las ruedas individuales completas no se recuperaron; las reconstrucciones están etiquetadas.
- **Sesión de logros (Coaching de Equipos, versiones 117-118):** herramienta híbrida coach + participantes por código o enlace, en la etapa «Logros y cierre» del directorio de Coaching de Equipos. Ruta del coach: `/coach?herramienta=logros` (índice; detalle con `&id=<sessionId>`); ruta pública: `/logros-del-equipo` (código `LOG-XXXX-XXXX-XXXX-XXXX` o enlace `?codigo=LOG-...`). Formato «El Cliente en el rol de Observador»: satisfacción, cuatro factores con texto (confianza, preguntas, respeto, escucha), cinco preguntas abiertas, hasta tres referidos opcionales, interés ICL opcional y firma mediante nombre + declaración (sin firma dibujada); referidos e interés ICL son visibles solo para el coach. El coach gestiona avances manuales (notas de repaso, logro individual, logro colectivo y actividad vivencial), pestañas «Repaso y avances», «Observador», «Resultados en vivo» (auto-refresco 5 s), «Cierre» e «Informe», cierre/reapertura, archivo/desarchivo, edición de datos, copia de código/enlace, formato en papel, PDFs consolidado e individuales con `jsPDF` (`/jspdf.js`, en el navegador y sin servicios externos) y borrado con confirmación `ELIMINAR`. API pública `/api/logros-access` y `/api/logros-form` (con `X-Participant-Key`); API del coach `/api/coach-logros` y `/api/coach-logros/:id`, siempre con `hasCoachSession`. Tablas de la migración `0032_logros.sql`: `logros_sessions`, `logros_members`, `logros_observations` (índice `logros_observations_session_idx`) y `logros_notes`. La sesión de logros es independiente de `sessions`. El formato «Observador Líder Coach» (pág. 29) quedó fuera del primer alcance. La **versión 118** añade el explorador de la herramienta en `/coach?explorar=logros` (enlace «Explorar herramienta» de la entrada «Sesión de logros» en el directorio): dos etapas («Formato del participante» y «Panel del coach»), datos ficticios en memoria, validación local que replica la del servidor, PDFs reales con `jsPDF`, sin llamadas a la API de logros, sin escrituras, sin `localStorage` ni sondeo automático; la ruta pública `/logros-del-equipo` no muestra el explorador y sin sesión de coach no se abre.
- **D1 y migraciones:** Worker `coaching-en-accion` y D1 `coaching-en-accion` (`55467cc5-f41d-47ad-b04a-c5530ad597d2`). **33 migraciones aplicadas**, incluidas `0031_coach_archive.sql` (tablas `coach_archive_documents`, `coach_archive_files`, `coach_archive_file_chunks` e índice) y `0032_logros.sql` (cuatro tablas de logros y su índice, aplicada el 2026-12-28). La carga privada de Discamus se hizo con autorización expresa, respaldo previo SQL/Time Travel y 78 sentencias idempotentes sin `DELETE`; su respaldo está fuera del repositorio en `RESPALDO_PRIVADO_DISCAMUS_2026-12-27/`. La migración `0032` se aplicó con respaldo privado previo SQL/Time Travel y conteos en `RESPALDO_PRIVADO_LOGROS_2026-12-28/` (bookmark previo `0000001c-00000000-0000514f-7ef7fee437a6f2259e50593ea122bb90`); no se cargaron datos reales de logros (`logros_*=0`).
- **Verificación v118 (actual):** compilación y `node --check` correctos; suite Worker **292 aprobadas, 0 fallidas**; suite Node de integración **535 aprobadas, 0 fallidas**; E2E local del explorador **53 aprobadas, 0 fallidas** (cero llamadas a `/api` durante el recorrido) y regresión E2E local del flujo real **57 aprobadas, 0 fallidas**, con datos sintéticos. En producción: **143 aprobadas, 0 fallidas** sobre la API real (incluida regresión del archivo privado v116) y **78 aprobadas, 0 fallidas** en el E2E de interfaz con Chrome headless (explorador completo sin llamadas a la API ni escrituras, sin crear sesiones reales de logros).
- **Verificación v117:** compilación y `node --check` correctos; suite Worker **288 aprobadas, 0 fallidas**; suite Node de integración **531 aprobadas, 0 fallidas** (incluye la sección «H. Sesión de logros» con fixtures sintéticos); E2E de interfaz local **57 aprobadas, 0 fallidas** con datos sintéticos. En producción: **138 aprobadas, 0 fallidas** sobre la API real (incluida regresión del archivo privado v116) y **27 aprobadas, 0 fallidas** en el E2E de interfaz con Chrome headless (sin crear sesiones reales de logros).
- **Sesiones históricas:** 18 identificadas por metadatos; el archivo privado de Discamus es la primera recuperación documental publicada en el panel del coach. No inventar ni sembrar datos reales.
- **`main`:** intacta en `aebb6e3cfb8a5a22123e88badd90b39bb095da35`. No se ha fusionado nada ni abierto PR.
- **Producción:** la v118 ya está desplegada y verificada. El commit `759aef0` en `recuperacion-v115` disparó el build `31a6f345-2e0d-44ee-9737-d83988f41796` (éxito) → versión `ef86d951-4d60-48f2-ba12-cfe00bcd585a` (deployment `f808460d-c299-4680-8e94-fdc2351d42cf`). La v117 quedó como versión anterior `ee1ef1c8-8054-4be6-b5a5-262396bbd87e` (deployment `c92c1925-148b-4533-bc65-7b78329a48cf`); la v116 desplegada antes es `720c04a1-a22f-43b0-84af-ab67840e7a0d` (deployment `e386fd96-d90b-44d9-b904-e25af05f6449`). Cualquier push posterior a `recuperacion-v115` (incluida documentación) vuelve a construir y desplegar el mismo código con IDs nuevos; el detalle y el rollback están en [`DESPLIEGUE_CLOUDFLARE.md`](DESPLIEGUE_CLOUDFLARE.md).

Detalle completo de la recuperación: [`INFORME_RECUPERACION.md`](INFORME_RECUPERACION.md).

## 3. Reglas para futuros cambios

1. Trabaja en `recuperacion-v115` o crea una rama nueva a partir de ella. **No** hagas push a `main` ni `force push` sin autorización expresa.
2. No inventes datos ni presentes reconstrucciones como originales. Conserva las etiquetas «Módulo reconstruido» / «Backend reconstruido» y las notas de módulo reconstruido.
3. No declares recuperadas las versiones históricas originales v116 ni v162 sin evidencia nueva. La versión 118 de la aplicación es la versión nueva de esta rama (explorador de la Sesión de logros), no el frontend original recuperado; la 117 añadió la Sesión de logros y la 116 la sección privada de Discamus.
4. Mantén `siteVersion` y el pie «Versión» en **118** mientras no se trate de una versión nueva. Cuando crees una versión nueva, sigue `AGENTS.md`: actualiza `siteVersion` y el pie «Versión N» en portada y panel del coach, y pruébalo en la compilación.
5. No subas al repositorio contraseñas, códigos de configuración, tokens, bases de datos, `data/`, `node_modules/`, `dist/`, informes descargados, respaldos, documentos de Discamus, vistas previas ni respuestas de sesiones reales (incluidas las de Sesión de logros, referidos o interés ICL). El `.gitignore` ya cubre lo habitual. El contenido del archivo privado solo se sirve desde D1.
6. Cualquier cambio en el archivo privado, en la Sesión de logros o en D1 requiere autorización, respaldo previo, operación puntual por IDs/códigos y verificación posterior; nunca limpiezas SQL masivas ni borrado de tablas. No cambies la privacidad: la sección de Discamus es solo para la coach y los referidos e interés ICL de logros solo los ve el coach.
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

Comprueba además, en la build, que la portada y el panel del coach muestren el pie «Versión 118» (o el número nuevo si estás creando versión) y que las rutas principales respondan: `/`, `/herramientas`, `/coach?herramienta=discamus-recuperacion`, `/coach?herramienta=logros`, `/coach?explorar=logros`, `/logros-del-equipo`, `/logros-del-equipo?codigo=LOG-...`, `/coaching-de-vida`, `/coaching-de-equipos`, `/test-disc`, `/seleccion-disc`, etc.

Las suites de integración y sus salidas están en el paquete externo de recuperación y en los scripts de prueba usados durante la recuperación. Las suites v118 están en copias externas adaptadas a `repo_publish`/puerto 4322 (Worker y Node) y usan exclusivamente fixtures sintéticos; no se copian al repositorio. Estado actual: Worker 292/0, Node 535/0, E2E de interfaz local del explorador 53/0, E2E de interfaz local del flujo real 57/0; en producción API 143/0 y E2E de interfaz 78/0 (sobre la v118). Verificación remota de integridad de D1 v116: 314/0. Si añades pruebas al repositorio, ejecútalas antes del push.

## 6. Flujo sugerido para cambios y nuevas versiones

```bash
git clone https://github.com/pandreap84-dotcom/Coaching-en-Accion.git
cd Coaching-en-Accion
git checkout recuperacion-v115
# o: git checkout -b version-119 recuperacion-v115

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
Trabaja sobre el repositorio https://github.com/pandreap84-dotcom/Coaching-en-Accion,
rama recuperacion-v115 (no toques main sin autorización). El código es la recuperación de
Herramientas de Coaching: frontend base v115 y módulos reconstruidos y etiquetados
(Selección DISC, Metas personales, Reinvención, archivo documental privado del coach)
sobre la base AI Studio v90; el backend original de ChatGPT Sites v115 no se recuperó.
siteVersion y el pie visible son 118; la versión 118 de la app añade el explorador de la
Sesión de logros en /coach?explorar=logros (dos etapas con datos ficticios en memoria,
validación local, PDFs reales con jsPDF y sin llamadas a la API ni escrituras). La versión
117 añadió la herramienta «Sesión de logros» en Coaching de Equipos: panel del coach en
/coach?herramienta=logros, participantes en /logros-del-equipo (código
LOG-XXXX-XXXX-XXXX-XXXX), formato «El Cliente en el rol de Observador» con referidos e
interés ICL visibles solo para el coach y PDFs con jsPDF; tablas logros_* (migración 0032,
33 migraciones aplicadas en D1). La versión
116 añadió la sección privada «Discamus · recuperación»
(/coach?herramienta=discamus-recuperacion) servida desde D1 con las tablas
coach_archive_* (migración 0031, 8 documentos, 19 archivos, 51 fragmentos). El contenido
real de Discamus solo vive en D1 y en el respaldo privado fuera del repo: no lo copies al
repositorio ni lo expongas a participantes. La Sesión de logros no tiene datos reales en
producción (logros_*=0). No declares recuperadas las versiones históricas originales v116
ni v162 ni inventes datos de sesiones. Lee INFORME_RECUPERACION.md,
INSTRUCCIONES_CONTINUACION.md, AGENTS.md y DESPLIEGUE_CLOUDFLARE.md antes de cambiar nada.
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
- Probar manualmente en navegador (escritorio y móvil) todas las herramientas, exploradores y PDFs específicos. La verificación automática cubrió rutas principales, login, sesión compartida de dos participantes, PDF de proceso de selección, arnés live de la v115 (378 comprobaciones), archivo privado v116 (Worker 148, Node 391, D1 remoto 314, producción API 329 y E2E de interfaz en producción 24), Sesión de logros v117-118 (Worker 292, Node 535, E2E local del explorador 53, E2E local del flujo real 57, producción API 143 y E2E de interfaz en producción 78, con regresión del archivo privado v116) y la verificación visual de portada, `/herramientas`, `/acceso-a-sesiones`, `/coach`, la sección privada de Discamus y la Sesión de logros (local con fixtures sintéticos y en producción).
