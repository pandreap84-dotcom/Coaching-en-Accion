# Despliegue en Cloudflare Workers + D1

Estado verificado el **2026-12-27** sobre la rama `recuperacion-v115`.

## URL pública

| Recurso | Enlace |
|---|---|
| Aplicación | https://coaching-en-accion.p-andrea-p84.workers.dev |
| Herramientas | https://coaching-en-accion.p-andrea-p84.workers.dev/herramientas |
| Panel del coach | https://coaching-en-accion.p-andrea-p84.workers.dev/coach |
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
| Migraciones | `drizzle/0000_initial.sql` … `drizzle/0030_life_goals.sql` |

La configuración está en `wrangler.toml`. El plan de Cloudflare utilizado es el **gratuito**; no se activó ningún plan de pago.

## Migraciones aplicadas

Las 31 migraciones se aplicaron correctamente a D1 con:

```bash
wrangler d1 migrations apply coaching-en-accion --remote
```

Todas figuran como aplicadas en la tabla `d1_migrations`, incluida `0017_retos_access_and_audio.sql` (trigger con `BEGIN … END`). No edites migraciones ya aplicadas: si necesitas cambiar el esquema, crea una migración nueva.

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
- No hace falta volver a aplicar migraciones si no hay archivos nuevos en `drizzle/`.
- Después de desplegar, comprueba `/`, `/herramientas`, `/coach`, `/acceso-a-sesiones`, `/api/coach-auth` y el inicio de sesión en `/coach`.

## Integración Git / Workers Builds

El Worker `coaching-en-accion` está vinculado en Cloudflare Workers Builds al repositorio `pandreap84-dotcom/Coaching-en-Accion`. La integración apuntaba a la rama antigua `sites/v90-herramientas-de-acercamiento`; el **2026-12-27** se cambió a `recuperacion-v115` mediante la API de Workers Builds (Workers Builds Configuration Edit), conservando:

- Build command: `npm run build`
- Deploy command: `npx wrangler deploy`
- Root directory: `/`
- Auto build: activado
- Previews: activado (sin cambios)

Con esta configuración, cada push a `recuperacion-v115` que cumpla los filtros de rutas (`*`, sin exclusiones) inicia un build y, si termina correctamente, publica el Worker existente. `main` no participa en el despliegue y no se ha modificado. No cambies la rama de la integración a `main` ni publiques secretos en el repositorio.

## Verificación realizada

- Rutas HTML: `/` (portada, 200), `/herramientas` (200), `/coach` (200), `/acceso-a-sesiones` (200).
- Autenticación: `GET /api/coach-auth` → `{"needsSetup":false}`; login con `CoachPaola` → 200; contraseña incorrecta → 401; `GET /api/coach` autenticado → 200; sin sesión → 401.
- Sesión compartida de prueba con dos participantes (dos claves de participante distintas): ambos guardaron fortalezas, factores compartidos y respuestas; el panel del coach mostró 2 respuestas y el resultado grupal quedó generado. La sesión de prueba se eliminó al terminar.
- PDF del informe de proceso de selección generado en el servidor: respuesta 200 `application/pdf` (2232 bytes) en ~266 ms de tiempo total. El proceso de prueba se eliminó al terminar.
- Todo lo anterior funcionó en el plan gratuito de Cloudflare.

Pendiente de prueba manual en navegador: recorrido completo de todas las herramientas (incluidos sus exploradores y PDFs específicos) en escritorio y móvil.
