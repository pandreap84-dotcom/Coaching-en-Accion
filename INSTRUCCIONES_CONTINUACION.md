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
| Guía de despliegue | [DESPLIEGUE_CLOUDFLARE.md](DESPLIEGUE_CLOUDFLARE.md) |
| Página local | http://localhost:3000 (tras `npm ci`, `npm run build` y `npm start`) |

**Sobre la página:** la aplicación está publicada en **Cloudflare Workers + D1** (plan gratuito) en https://coaching-en-accion.p-andrea-p84.workers.dev. GitHub aloja el código y GitHub Pages no ejecuta la app (solo sirve archivos estáticos); el antiguo sitio de ChatGPT Sites (`rueda-ejecutiva-coaching.rea-de-traba-7672.chatgpt.site`) devuelve 404. En local se ejecuta con Node.js + SQLite en `http://localhost:3000`.

El despliegue, los secretos y la verificación están documentados en [`DESPLIEGUE_CLOUDFLARE.md`](DESPLIEGUE_CLOUDFLARE.md); nunca subas secretos ni datos reales al repositorio.

## 2. Estado actual (no perder de vista)

- **Frontend v115:** original exacto recuperado (16 activos en `public/` y `public/*.webp`, `favicon.ico`). En la rama, `public/reinvencion.js` lleva además un parche etiquetado de v116; el original v115 exacto está en el paquete externo `recuperado/sitios_v115/`.
- **Backend:** base AI Studio v90 + módulos **reconstruidos y etiquetados**: Selección DISC, Matriz de metas personales, backend de Reinvención y directorio de etapas del coach. **No** es el backend original de ChatGPT Sites v115 (no recuperado; producción en 404).
- **Versiones:** la versión publicada muestra «Versión 115» y `siteVersion: 115` (actualizado el 2026-12-27 para reflejar la rama `recuperacion-v115`). **v116** solo tiene evidencia HTML (activos no recuperados). **v162** sin evidencia. No declarar recuperadas ninguna de las dos.
- **Sesiones históricas:** 18 identificadas por metadatos; **contenido recuperado: 0**. No inventar ni sembrar datos reales.
- **Verificación local:** `npm ci` + `npm run build` + `node --check dist/server/index.js` correctos; suites Node 339/0 y Worker 95/0 sobre el código con las correcciones de borrado y la versión 115.
- **Producción (2026-12-27):** Worker `coaching-en-accion` publicado con el bundle real de esta rama mediante Workers Builds (la integración apunta a `recuperacion-v115`); D1 `coaching-en-accion` (`55467cc5-f41d-47ad-b04a-c5530ad597d2`) con las 31 migraciones aplicadas; secretos `COACH_SETUP_CODE` y `COACH_PASSWORD_PEPPER` cargados en Cloudflare; cuenta productiva `CoachPaola` creada. Verificados en el plan gratuito: rutas HTML (200), login, sesión compartida con dos participantes, PDF de selección en servidor y arnés `live_verify.cjs` con **378 comprobaciones aprobadas y 0 fallidas** (`LIVE_OK`). Los datos sintéticos de las pruebas se limpiaron por IDs exactos y D1 quedó en el baseline (`sessions=1`, tablas de actividad en 0, `disc_teams=0`, `coach_logins=6`). Detalles en [`DESPLIEGUE_CLOUDFLARE.md`](DESPLIEGUE_CLOUDFLARE.md).
- **`main`:** intacta en `aebb6e3cfb8a5a22123e88badd90b39bb095da35`. No se ha fusionado nada ni abierto PR.

Detalle completo: [`INFORME_RECUPERACION.md`](INFORME_RECUPERACION.md).

## 3. Reglas para futuros cambios

1. Trabaja en `recuperacion-v115` o crea una rama nueva a partir de ella. **No** hagas push a `main` ni `force push` sin autorización expresa.
2. No inventes datos ni presentes reconstrucciones como originales. Conserva las etiquetas «Módulo reconstruido» / «Backend reconstruido» y las notas de módulo reconstruido.
3. No declares recuperadas v116 ni v162 sin evidencia nueva.
4. Mantén `siteVersion` y el pie «Versión» en **115** mientras no se trate de una versión nueva. Cuando crees una versión nueva, sigue `AGENTS.md`: actualiza `siteVersion` y el pie «Versión N» en portada y panel del coach, y pruébalo en la compilación.
5. No subas al repositorio contraseñas, códigos de configuración, tokens, bases de datos, `data/`, `node_modules`, `dist`, informes descargados ni respuestas de sesiones reales. El `.gitignore` ya cubre lo habitual.
6. Antes de cambiar código, revisa `AGENTS.md` (flujo de herramientas y exploradores). Mantén los exploradores en modo sin datos reales.
7. Cualquier cambio funcional debe compilarse y probarse antes del commit.
8. Para publicar cambios en producción usa `wrangler.toml` y sigue [`DESPLIEGUE_CLOUDFLARE.md`](DESPLIEGUE_CLOUDFLARE.md). No borres ni sobrescribas la base D1 ni cambies secretos sin necesidad. La integración Git/Workers Builds del Worker apunta a `recuperacion-v115`; no la cambies a `main` ni hagas push a `main` sin autorización expresa.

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

Crea tu usuario en el primer acceso. No uses datos reales en copias de prueba.

## 5. Verificación antes de cada commit

```bash
npm run build
node --check dist/server/index.js
```

Comprueba además, en la build, que la portada y el panel del coach muestren el pie «Versión 115» (o el número nuevo si estás creando versión) y que las rutas principales respondan: `/`, `/herramientas`, `/coach`, `/coaching-de-vida`, `/coaching-de-equipos`, `/test-disc`, `/seleccion-disc`.

Las suites de integración (Node 339 y Worker 95) y sus salidas están en el paquete externo de recuperación (ZIP), en `evidencia/pruebas/` y en los scripts de prueba usados durante la recuperación. Si añades pruebas al repositorio, ejecútalas antes del push.

## 6. Flujo sugerido para cambios y nuevas versiones

```bash
git clone https://github.com/pandreap84-dotcom/Coaching-en-Accion.git
cd Coaching-en-Accion
git checkout recuperacion-v115
# o: git checkout -b version-91 recuperacion-v115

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
Herramientas de Coaching: frontend v115 exacto y módulos reconstruidos y etiquetados
(Selección DISC, Metas personales, Reinvención) sobre la base AI Studio v90; el backend
original de ChatGPT Sites v115 no se recuperó. siteVersion y el pie visible son 115; no
declares recuperadas v116 ni v162 ni inventes datos de sesiones. Lee INFORME_RECUPERACION.md,
INSTRUCCIONES_CONTINUACION.md y AGENTS.md antes de cambiar nada. Node >= 22.13:
npm ci && npm run build && npm start (http://localhost:3000). Verifica con
node --check dist/server/index.js antes de hacer commit y push. Producción:
Cloudflare Workers + D1 (https://coaching-en-accion.p-andrea-p84.workers.dev),
configurada en wrangler.toml; lee DESPLIEGUE_CLOUDFLARE.md y no guardes secretos
en el repositorio.
```

## 8. Pendientes reales

- Reemplazar la reconstrucción por el backend original v115 solo si aparece una copia externa o acceso al proyecto original.
- Contenido de las 18 sesiones históricas: no recuperado (depende de la base de producción o de PDF/EML ya inexistentes).
- Activos v116 y versión v162: sin evidencia recuperable.
- Endurecer cabeceras de seguridad en `/`: faltan `strict-transport-security`, `content-security-policy` y `x-frame-options` (no bloqueante para el funcionamiento actual).
- Probar manualmente en navegador (escritorio y móvil) todas las herramientas, exploradores y PDFs específicos. La verificación automática cubrió rutas principales, login, sesión compartida de dos participantes, PDF de proceso de selección y el arnés live completo (378 comprobaciones); la verificación visual cubrió portada, `/herramientas`, `/acceso-a-sesiones` y `/coach`.
