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

Verificado el **2026-12-27** con el commit `77ebf08`: el push a `recuperacion-v115` disparó el build `15409c9c-9e6a-4d1e-9d15-12439ff5dbdb` (resultado `success`) y publicó la versión `25ceb82c-7639-42d1-98c2-6f2d07950fe9` (deployment `fe341589-685b-4ee1-bbb9-9a9d9234a27e`). Un push que solo cambie documentación también dispara build y redepliega el mismo código.

El mismo **2026-12-27**, el commit `89e83ed` actualizó `siteVersion` y el pie visible a **115**; el push disparó el build `33ca0dca-fe7a-43e6-a0c9-8a52379e9134` (resultado `success`) y publicó la versión `5d7dbcf6-71cd-48b7-8ebb-2d83206142cb` (deployment `a146718c-4039-4ff4-81ac-d745ffdef50c`).

## Correcciones aplicadas (2026-12-27)

- `DELETE /api/sessions/:id/delete-session` elimina también `reinvencion_notes`, `reinvencion_own` y `reinvencion_rounds` antes de borrar la sesión, evitando el error 500 por clave foránea cuando la sesión tenía una ronda de Reinvención.
- `DELETE /api/disc-invitations` borra la invitación y su `disc_teams` solo si no existe `disc_submissions` asociado; si ya hay resultado, conserva el nombre del equipo como indica la interfaz.
- `DELETE /api/disc-inbox?respuesta=` elimina `disc_teams` si la invitación ya no existe, evitando equipos huérfanos.
- La versión visible y `siteVersion` se actualizaron de 90 a **115** (`siteVersion: 115`) el 2026-12-27; no cambiaron los textos ni la identidad visual.

## Respaldo, restauración y rollback

- Antes de limpiar D1 se exportó un respaldo SQL privado fuera del repositorio (`RESPALDO_PRIVADO_CLOUDFLARE_2026-12-27/`). No subir respaldos, bases de datos ni datos reales al repositorio.
- Para exportar un respaldo nuevo: `wrangler d1 export coaching-en-accion --remote --output <archivo.sql>`, guardando el archivo fuera del repositorio.
- Rollback de código: usar Cloudflare Dashboard o `wrangler rollback` para volver a la versión anterior del Worker. La versión previa al fix era `bb88a3d1-c923-46cc-93d1-0fa7e3cccc5c` (deployment `7ffa69df-9556-4527-bc28-95a124165d63`); la inmediatamente anterior a la versión 115 es `25ceb82c-7639-42d1-98c2-6f2d07950fe9` (aún con pie «Versión 90»).
- Rollback de datos: restaurar el respaldo SQL privado o usar Time Travel de D1 desde el panel de Cloudflare. Antes de cualquier escritura manual, exportar respaldo nuevo y actuar solo por IDs/códigos concretos; nunca hacer borrados masivos.
- Tras cualquier restauración o limpieza, ejecutar el SQL de conteos y comparar los 44 campos contra el baseline esperado.

## Verificación realizada

- **Verificación inicial (2026-12-27):** rutas HTML `/`, `/herramientas`, `/coach` y `/acceso-a-sesiones` → 200; `GET /api/coach-auth` → `{"needsSetup":false}`; login con `CoachPaola` → 200; contraseña incorrecta → 401; `GET /api/coach` autenticado → 200; sin sesión → 401; sesión compartida con dos participantes y resultado grupal; PDF de informe de selección → 200 `application/pdf`; todo en el plan gratuito.
- **Verificación final (2026-12-27):** arnés `live_verify.cjs` contra producción, ejecutado antes y después de publicar la versión 115 → **378 comprobaciones aprobadas y 0 fallidas en cada corrida** (`LIVE_OK`), secciones A–M. Los residuos sintéticos de las pruebas se limpiaron por IDs exactos y D1 volvió al baseline: `sessions=1` (solo la sesión `00000000000000000000000000000000`), `participants=0`, tablas de actividad en 0, `disc_teams=0`, `disc_invitations=0`, `coach_account=1`, `coach_logins=6`, `coach_login_attempts=0`, `d1_migrations=31`, `pragma_foreign_keys=1`.
- **Verificación visual en navegador:** `/`, `/herramientas`, `/acceso-a-sesiones` y `/coach` (login) renderizan correctamente, muestran «Versión 115» y no presentan imágenes rotas ni errores de consola, salvo el 401 esperado de `GET /api/coach-auth` sin sesión.
- **Pendiente no bloqueante:** faltan las cabeceras `strict-transport-security`, `content-security-policy` y `x-frame-options` en `/`, y sigue pendiente una prueba manual exhaustiva en navegador (escritorio y móvil) de todas las herramientas, exploradores y PDFs específicos.
