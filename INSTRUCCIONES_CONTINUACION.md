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
| Guía de despliegue | [DESPLIEGUE_CLOUDFLARE.md](DESPLIEGUE_CLOUDFLARE.md) |
| Página local | http://localhost:3000 (tras `npm ci`, `npm run build` y `npm start`) |

**Sobre la página:** la aplicación está publicada en **Cloudflare Workers + D1** (plan gratuito) en https://coaching-en-accion.p-andrea-p84.workers.dev. GitHub aloja el código y GitHub Pages no ejecuta la app (solo sirve archivos estáticos); el antiguo sitio de ChatGPT Sites (`rueda-ejecutiva-coaching.rea-de-traba-7672.chatgpt.site`) devuelve 404. En local se ejecuta con Node.js + SQLite en `http://localhost:3000`.

El despliegue, los secretos y la verificación están documentados en [`DESPLIEGUE_CLOUDFLARE.md`](DESPLIEGUE_CLOUDFLARE.md); nunca subas secretos ni datos reales al repositorio.

## 2. Estado actual (no perder de vista)

- **Versión de la aplicación:** **116** (`siteVersion: 116`), con pie visible «Versión 116» en portada y panel del coach. Es una versión nueva de esta rama; **no** significa haber recuperado el frontend histórico original v116 de ChatGPT Sites, que sigue sin recuperarse.
- **Frontend base:** original exacto v115 recuperado (16 activos en `public/` y `public/*.webp`, `favicon.ico`), más el módulo nuevo de la sección privada de Discamus y los parches ya documentados. El original v115 exacto está en el paquete externo `recuperado/sitios_v115/`.
- **Backend:** base AI Studio v90 + módulos **reconstruidos y etiquetados**: Selección DISC, Matriz de metas personales, backend de Reinvención, directorio de etapas del coach y archivo documental privado del coach. **No** es el backend original de ChatGPT Sites v115 (no recuperado; producción en 404).
- **Sección privada «Discamus · recuperación»:** disponible en `/coach?herramienta=discamus-recuperacion` solo con sesión de coach. Los documentos reconstruidos/recuperados de Discamus (S-09, ronda `4884a3681412465bb3519eef37315e99`) se sirven desde D1 mediante `GET /api/coach-archive`, `GET /api/coach-archive/:id` (o `docKey`) y `GET /api/coach-archive/file/:fileId`, todas protegidas por `hasCoachSession`. El contenido real vive solo en D1 y en la carpeta privada de respaldo; **no** está en el repositorio ni se muestra a participantes. Contenido: 8 documentos, 19 archivos (incluidos originales recuperados sin modificar), 51 fragmentos y 1.821.163 bytes. El PDF original del Diagnóstico y las ruedas individuales completas no se recuperaron; las reconstrucciones están etiquetadas.
- **D1 y migraciones:** Worker `coaching-en-accion` y D1 `coaching-en-accion` (`55467cc5-f41d-47ad-b04a-c5530ad597d2`). **32 migraciones aplicadas**, incluida `0031_coach_archive.sql` (tablas `coach_archive_documents`, `coach_archive_files`, `coach_archive_file_chunks` e índice). La carga privada se hizo con autorización expresa, respaldo previo SQL/Time Travel y 78 sentencias idempotentes sin `DELETE`; el respaldo está fuera del repositorio en `RESPALDO_PRIVADO_DISCAMUS_2026-12-27/`.
- **Verificación v116:** compilación y `node --check` correctos; suite Worker **148 aprobadas, 0 fallidas**; suite Node de integración **391 aprobadas, 0 fallidas** (incluye fixtures sintéticos de `/api/coach-archive`, sin datos reales); verificación remota de integridad de D1 **314 aprobadas, 0 fallidas**. En producción: **329 aprobadas, 0 fallidas** sobre la API real y **24 aprobadas, 0 fallidas** en el E2E de interfaz con Chrome headless (login, 8 documentos, vista previa, navegación, descarga íntegra y logout).
- **Sesiones históricas:** 18 identificadas por metadatos; el archivo privado de Discamus es la primera recuperación documental publicada en el panel del coach. No inventar ni sembrar datos reales.
- **`main`:** intacta en `aebb6e3cfb8a5a22123e88badd90b39bb095da35`. No se ha fusionado nada ni abierto PR.
- **Producción:** la v116 ya está desplegada y verificada. El commit `b3ef51a` en `recuperacion-v115` disparó el build `b967ecc7-b14b-43a9-9323-d9838174c5bf` (éxito) → versión `130f4ec1-36fb-49b2-9b60-8f0c2b455515` (deployment `ca8c5d02-6083-4282-8f2b-88cbad489cb3`). Cualquier push posterior a `recuperacion-v115` (incluida documentación) vuelve a construir y desplegar el mismo código con IDs nuevos; el detalle y el rollback están en [`DESPLIEGUE_CLOUDFLARE.md`](DESPLIEGUE_CLOUDFLARE.md).

Detalle completo de la recuperación: [`INFORME_RECUPERACION.md`](INFORME_RECUPERACION.md).

## 3. Reglas para futuros cambios

1. Trabaja en `recuperacion-v115` o crea una rama nueva a partir de ella. **No** hagas push a `main` ni `force push` sin autorización expresa.
2. No inventes datos ni presentes reconstrucciones como originales. Conserva las etiquetas «Módulo reconstruido» / «Backend reconstruido» y las notas de módulo reconstruido.
3. No declares recuperadas las versiones históricas originales v116 ni v162 sin evidencia nueva. La versión 116 de la aplicación es la versión nueva de esta rama, no el frontend original recuperado.
4. Mantén `siteVersion` y el pie «Versión» en **116** mientras no se trate de una versión nueva. Cuando crees una versión nueva, sigue `AGENTS.md`: actualiza `siteVersion` y el pie «Versión N» en portada y panel del coach, y pruébalo en la compilación.
5. No subas al repositorio contraseñas, códigos de configuración, tokens, bases de datos, `data/`, `node_modules/`, `dist/`, informes descargados, respaldos, documentos de Discamus, vistas previas ni respuestas de sesiones reales. El `.gitignore` ya cubre lo habitual. El contenido del archivo privado solo se sirve desde D1.
6. Cualquier cambio en el archivo privado o en D1 requiere autorización, respaldo previo, operación puntual por IDs/códigos y verificación posterior; nunca limpiezas SQL masivas ni borrado de tablas. No cambies la privacidad: la sección es solo para la coach.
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

Comprueba además, en la build, que la portada y el panel del coach muestren el pie «Versión 116» (o el número nuevo si estás creando versión) y que las rutas principales respondan: `/`, `/herramientas`, `/coach?herramienta=discamus-recuperacion`, `/coaching-de-vida`, `/coaching-de-equipos`, `/test-disc`, `/seleccion-disc`, etc.

Las suites de integración y sus salidas están en el paquete externo de recuperación y en los scripts de prueba usados durante la recuperación. Las suites v116 están en copias externas adaptadas a `repo_publish`/puerto 4321 y usan exclusivamente fixtures sintéticos; no se copian al repositorio. Estado actual: Worker 148/0, Node 391/0, verificación remota D1 314/0. Si añades pruebas al repositorio, ejecútalas antes del push.

## 6. Flujo sugerido para cambios y nuevas versiones

```bash
git clone https://github.com/pandreap84-dotcom/Coaching-en-Accion.git
cd Coaching-en-Accion
git checkout recuperacion-v115
# o: git checkout -b version-117 recuperacion-v115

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
siteVersion y el pie visible son 116; la versión 116 de la app incluye la sección privada
«Discamus · recuperación» (/coach?herramienta=discamus-recuperacion) servida desde D1
con las tablas coach_archive_* (migración 0031, 8 documentos, 19 archivos, 51 fragmentos).
El contenido real de Discamus solo vive en D1 y en el respaldo privado fuera del repo:
no lo copies al repositorio ni lo expongas a participantes. No declares recuperadas las
versiones históricas originales v116 ni v162 ni inventes datos de sesiones. Lee
INFORME_RECUPERACION.md, INSTRUCCIONES_CONTINUACION.md, AGENTS.md y
DESPLIEGUE_CLOUDFLARE.md antes de cambiar nada. Node >= 22.13:
npm ci && npm run build && npm start (http://localhost:3000). Verifica con
node --check dist/server/index.js antes de hacer commit y push. Producción:
Cloudflare Workers + D1 (https://coaching-en-accion.p-andrea-p84.workers.dev),
configurada en wrangler.toml; no guardes secretos en el repositorio.
```

## 8. Pendientes reales

- Reemplazar la reconstrucción por el backend original v115 solo si aparece una copia externa o acceso al proyecto original.
- Contenido de las 18 sesiones históricas: no recuperado (depende de la base de producción o de PDF/EML ya inexistentes). En Discamus se recuperaron y publicaron en privado los documentos disponibles, pero el PDF original del Diagnóstico y el DOCX de Diagnóstico de WhatsApp no se recuperaron (este último devolvió HTTP 410), y las ruedas individuales no pueden reconstruirse completas.
- Activos históricos v116 y versión v162: sin evidencia recuperable.
- Endurecer cabeceras de seguridad en `/`: faltan `strict-transport-security`, `content-security-policy` y `x-frame-options` (no bloqueante para el funcionamiento actual).
- Probar manualmente en navegador (escritorio y móvil) todas las herramientas, exploradores y PDFs específicos. La verificación automática cubrió rutas principales, login, sesión compartida de dos participantes, PDF de proceso de selección, arnés live de la v115 (378 comprobaciones), archivo privado v116 (Worker 148, Node 391, D1 remoto 314, producción API 329 y E2E de interfaz en producción 24) y la verificación visual de portada, `/herramientas`, `/acceso-a-sesiones`, `/coach` y la sección privada de Discamus (local con fixtures sintéticos y en producción).
