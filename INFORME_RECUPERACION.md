# Informe de recuperación — Herramientas de Coaching / Coaching en Acción

**Fecha de cierre:** 26 de diciembre de 2026  
**Nota posterior (2026-12-27):** la versión visible y `siteVersion` se actualizaron a **115** tras corregir y verificar producción. Más tarde ese mismo día se publicó la **versión 116** de la rama, que añade la sección privada «Discamus · recuperación» y la migración `0031_coach_archive.sql` (32 migraciones aplicadas). El **2026-12-28** se publicó la **versión 117**, que añade la herramienta «Sesión de logros» de Coaching de Equipos y la migración `0032_logros.sql` (33 migraciones aplicadas), y ese mismo día la **versión 118**, que añade el explorador de la Sesión de logros en `/coach?explorar=logros` (dos etapas con datos ficticios en memoria, PDFs reales con `jsPDF`, sin llamadas a la API de logros ni escrituras; sin cambios en D1); por último, también el **2026-12-28**, se publicó la **versión 119**, que retira «Empresas referidas» y «Red de Liderazgo y Coaching ICL» del formato de la Sesión de logros (interfaz, lectura, panel, «Resultados en vivo», PDFs, validaciones, estilos y datos de ejemplo; conserva la declaración de firma) y deja el explorador con el estilo sobrio de las demás sesiones, con un recorrido de ejemplo en memoria y «Resultados en vivo» visibles; sin cambios en D1; ver [`DESPLIEGUE_CLOUDFLARE.md`](DESPLIEGUE_CLOUDFLARE.md) e [`INSTRUCCIONES_CONTINUACION.md`](INSTRUCCIONES_CONTINUACION.md). El resto de este informe describe el estado de la recuperación a su fecha de cierre.  
**Versión recuperada con evidencia:** v115 (frontend) + base AI Studio v90 + módulos reconstruidos  
**Repositorio:** https://github.com/pandreap84-dotcom/Coaching-en-Accion  
**Rama publicada:** `recuperacion-v115` (independiente; `main` no se modificó)  
**Commits de código de la rama:**

| Commit | Descripción |
|---|---|
| `4f692101110eb9b6b13ea166b18aa59abd9cd0c1` | Recuperación v115: frontend exacto y módulos reconstruidos etiquetados |
| `d1867867329310aa93731e1c5bebe046822c9be2` | Corregir compilación con finales de línea CRLF en `scripts/build.js` |

- `main` permanece en `aebb6e3cfb8a5a22123e88badd90b39bb095da35` (sin cambios).
- No se usó `force push`. La rama se creó nueva en el remoto.
- La rama difiere de `main` en **23 archivos de código** (+4 862 / −41 líneas).
- Un commit de documentación posterior añade este informe, `INSTRUCCIONES_CONTINUACION.md` y la nota de continuación en `README.md` y `AGENTS.md`; no modifica el código de la aplicación. Se identifica con `git log -1 --format=%H -- INFORME_RECUPERACION.md`.
- En el paquete externo (ZIP), `recuperado/reconstruccion_v115/` es la exportación exacta de la rama en ese commit de documentación; el código es idéntico al de `d1867867329310aa93731e1c5bebe046822c9be2`.
- **Rutas:** las rutas `recuperado/...` y `evidencia/...` de este informe pertenecen al paquete externo (ZIP). El código ejecutable de la aplicación en este repositorio está en la raíz (`api.js`, `server.js`, `vida-metas-api.js`, `seleccion-api.js`, `reinvencion-api.js`, `public/`, `drizzle/`, `scripts/`). Para continuar el trabajo, ver [`INSTRUCCIONES_CONTINUACION.md`](INSTRUCCIONES_CONTINUACION.md).

---

## 1. Resumen ejecutivo

| Pregunta | Respuesta verificada |
|---|---|
| ¿Se recuperó el frontend completo más reciente? | Sí: **v115**, 16 activos exactos desde la caché de ChatGPT Sites. |
| ¿Se recuperó el backend original de ChatGPT Sites v115? | **No.** Producción devuelve 404 y la base de datos de producción no es accesible. |
| ¿Qué backend se entrega? | La fuente base de **AI Studio (v90)** más módulos **reconstruidos y etiquetados** (Selección DISC, Matriz de metas personales, Reinvención del equipo, directorio de etapas del coach) y migraciones 0028–0030. |
| ¿La rama compila y pasa pruebas? | Sí: clon limpio, `npm ci` + `npm run build` + `node --check` OK; Node **339/0** (`TODO_OK`) y Worker **95/0** (`WORKER_OK`). |
| ¿Se recuperaron sesiones históricas? | Se identificaron **18 sesiones/registros reales** por metadatos; **contenido recuperado: 0**. |
| ¿Se recuperó la v116? | **No.** Solo hay HTML cacheado que pide activos `?v=116`; los activos v116 no están en caché. |
| ¿Se recuperó la v162? | **No hay evidencia** de la v162; no se declara recuperada. |
| ¿Se cambió la versión visible? | No: el pie muestra «Versión 90» y `siteVersion` sigue en 90. |

---

## 2. Matriz de estado (original / reconstruido / verificado / pendiente / irrecuperable)

| Componente | Estado | Ubicación / evidencia |
|---|---|---|
| Frontend v115 (16 activos: HTML, JS, CSS, imágenes, PDF lib) | **Original recuperado** | `recuperado/sitios_v115/` y `evidencia/sitios_v115_procedencia.json` |
| Fuente base AI Studio v90 (89 archivos, 28 migraciones) | **Original recuperado** | `recuperado/ai_studio_source/` |
| HTML cacheado de la app (páginas de coach, portada, etc.) | **Evidencia original** (2 copias redactadas) | `evidencia/sitios_chatgpt_cache/` |
| Backend original ChatGPT Sites v115 | **No recuperado / irrecuperable con la evidencia disponible** | Producción devuelve 404; sin base de datos de producción |
| Módulo Selección DISC (backend + frontend + migración) | **Reconstruido y etiquetado** | `seleccion-api.js`, `public/seleccion*.js|css|html`, `drizzle/0029_selection.sql` |
| Módulo Matriz de metas personales (backend + frontend + migración) | **Reconstruido y etiquetado** | `vida-metas-api.js`, `public/vida-metas.js|css`, `drizzle/0030_life_goals.sql` |
| Backend de Reinvención del equipo (migración) | **Reconstruido y etiquetado** | `reinvencion-api.js`, `drizzle/0028_reinvencion.sql` |
| `reinvencion.js` con parche v116 | **Reconstruido / parche etiquetado** | `public/reinvencion.js` (base v115 + parche) |
| Directorio de etapas del coach (`coachStages`) y cableado de herramientas | **Reconstruido / integrado** | `api.js`, `server.js`, `public/app.js` |
| `scripts/build.js` (compilación con CRLF y LF) | **Corregido y verificado** | Commit `d186786…`; ver `evidencia/pruebas/` |
| Rama `recuperacion-v115` en GitHub | **Publicada y verificada** | `refs/heads/recuperacion-v115` (código en `d186786…`; documentación en un commit posterior) |
| Compilación y arranque local | **Verificado** | `evidencia/pruebas/verificacion_rama_limpia.txt` |
| Suite de integración Node (339 pruebas) | **Verificado** | `evidencia/pruebas/pruebas_node_339_rama.txt` |
| Suite Worker/D1 simulada (95 pruebas) | **Verificado** | `evidencia/pruebas/pruebas_worker_95_rama.txt` |
| Verificación visual local (10 rutas, 6 capturas) | **Verificado** | `evidencia/verificacion_visual.md` y `evidencia/visual/` |
| Activos v116 (`app.js`, `style.css`, `coaching-theme.css`, `reinvencion.js`) | **Pendiente / no recuperado** | Solo existe HTML que los referencia; ver §5 |
| Versión v162 | **Sin evidencia / no verificable** | No se declara recuperada |
| Contenido de las 18 sesiones históricas | **No recuperado / irrecuperable con la evidencia disponible** | Ver inventario y §6 |
| 21 descargas históricas (PDF/EML) | **No recuperadas** | Ya no existen en el equipo |
| Base de datos de producción | **Irrecuperable** | Sin acceso; sitio en 404 |

---

## 3. Qué se recuperó exactamente

### 3.1 Frontend v115 (original exacto)

- **16 activos** copiados byte a byte desde la caché de ChatGPT Sites del perfil de Chrome, curados y verificados por SHA-256.
- Lista: `app.js`, `reinvencion.js`, `reinvencion.css`, `reinvencion-contenido.js`, `retos.js`, `style.css`, `coaching-theme.css`, `coach-tabs.js`, `explorador.js`, `strengths.js`, `vida-ingreso-model.js`, `vida-ingreso-pdf.js`, `jspdf.js`, `consejo.webp`, `portada-floral.webp`, `favicon.ico`.
- La procedencia (URL, archivo de caché, tamaño y SHA-256) está en `evidencia/sitios_v115_procedencia.json`. Los 16 hashes y tamaños fueron revalidados contra `recuperado/sitios_v115/`: **0 discrepancias**.
- El original v115 de `reinvencion.js` tiene SHA-256 `a3bfa0241851d8c467f70b0d3184f8f36c3e5286dea5b63773ce3fe178d55356` (54 811 B) y se conserva sin cambios en `recuperado/sitios_v115/reinvencion.js`.

### 3.2 Fuente base AI Studio v90 (original recuperado)

- **89 archivos** (1 940 341 B), que incluyen 28 migraciones SQL, servidor, API, frontend y scripts de compilación.
- Reporte de staging: `evidencia/stage_ai_source_report.txt` — 88 archivos preparados (1 920 991 B), sin errores, 28 migraciones en disco.
- Es la base sobre la que se hicieron los cambios de la rama. La versión visible y `siteVersion` se mantienen en **90**.

### 3.3 Reconstrucción consolidada (etiquetada)

`recuperado/reconstruccion_v115/` = árbol exacto de la rama publicada en el commit de documentación (`git archive`): incluye el código de la aplicación (idéntico al de `d186786…`) y la documentación de continuación, sin `node_modules`, `dist`, `data/` ni `.git`.

Cambios frente a `main` (23 archivos, +4 862 / −41):

- **Selección DISC**: `seleccion-api.js` (22 997 B), `public/seleccion.js` (22 365 B), `public/seleccion-candidato.js` (17 692 B), `public/seleccion-disc.html` (957 B), `public/seleccion.css` (13 012 B), `drizzle/0029_selection.sql` (742 B).
- **Matriz de metas personales**: `vida-metas-api.js` (8 753 B), `public/vida-metas.js` (17 629 B), `public/vida-metas.css` (5 283 B), `drizzle/0030_life_goals.sql` (541 B).
- **Reinvención del equipo**: `reinvencion-api.js` (26 762 B), `drizzle/0028_reinvencion.sql` (1 199 B), `public/reinvencion.js` (55 051 B; base v115 + parche v116), `public/reinvencion-contenido.js` (17 903 B), `public/reinvencion.css` (6 109 B).
- **Integración**: `api.js`, `server.js`, `public/app.js` (directorio de etapas del coach y cableado de herramientas), `public/retos.js`, `public/style.css`, `public/vida-ingreso-pdf.js`, `public/jspdf.js`, `scripts/build.js`.
- **Correcciones**: `selDateFormat` → `selFormatDate` en la UI de Selección; `withoutImports` de `scripts/build.js` admite CRLF y LF (`/^import[\s\S]*?;\r?\n/gm`).

**Etiquetado:** los archivos reconstruidos llevan comentarios y/o avisos visibles en la interfaz con las leyendas «Módulo reconstruido», «Backend reconstruido» o equivalentes (por ejemplo, la insignia «Módulo reconstruido · Selección DISC» y la nota de los PDF reconstruidos). No se presentan como código original de v115.

**Comparación v115 original vs. reconstrucción** (`evidencia/pruebas/comparacion_v115_vs_reconstruccion.txt`): de los activos v115 recuperados, todos son idénticos a los de la reconstrucción salvo `reinvencion.js`, que en la rama incluye el parche v116 (`3d31dc8f53d5…` frente a `a3bfa0241851…`).

---

## 4. Verificación técnica y visual

### 4.1 Rama en copia limpia

Detalle en `evidencia/pruebas/verificacion_rama_limpia.txt`:

1. Clon limpio de la rama local (HEAD `d186786…`).
2. `npm ci --no-audit --no-fund` → 23 paquetes, salida 0.
3. `npm run build` → salida 0.
4. `node --check dist/server/index.js` → salida 0.
5. `dist/server/index.js` (clon Windows, CRLF): 2 763 851 B, SHA-256 `505033537d7267bc96a91a28cc2a564c26c2cb5e3049b770603c455c8e283a81`.
   La fuente con LF en `reconstruccion` genera 2 731 676 B, SHA-256 `151960be4f5d3cf356ead68cc7488d4cdb841284555b3790b38744a025963be4`.
   El arreglo de `build.js` permite compilar con ambos finales de línea.

### 4.2 Pruebas

- **Integración Node**: 339 aprobadas / 0 fallidas (`TODO_OK`), puerto 4319, base sintética.
  Secciones: A. Estáticos 26, B. Autenticación coach 25, C. Selección 85, D. Metas personales 49, E. Reinvención 128, F. Regresión 26.
- **Worker (D1 simulado sobre `node:sqlite`)**: 95 aprobadas / 0 fallidas (`WORKER_OK`).
- Salidas limpias: `evidencia/pruebas/pruebas_node_339_rama.txt` y `evidencia/pruebas/pruebas_worker_95_rama.txt`.

### 4.3 Verificación visual local

Se sirvió la compilación de la rama en `http://127.0.0.1:4317` con una base **sintética** local (credenciales de prueba no incluidas en este paquete). Se comprobaron 10 rutas y se guardaron 6 capturas. Ver `evidencia/verificacion_visual.md` y `evidencia/visual/`:

- `01_portada_version_90.png`
- `02_herramientas_catalogo.png`
- `03_panel_coach_equipos.png`
- `04_panel_coach_seleccion.png`
- `05_panel_coach_seleccion_disc_explorador.png`
- `06_panel_coach_vida.png`

No se publicó la aplicación en internet; la verificación fue solo local.

---

## 5. Qué NO se recuperó (y por qué)

### 5.1 Backend original de ChatGPT Sites v115

- El sitio de producción `https://rueda-ejecutiva-coaching.rea-de-traba-7672.chatgpt.site` devuelve **404**.
- No hay acceso a la base de datos de producción ni a los archivos de servidor originales de ChatGPT Sites.
- Lo publicado es la fuente AI Studio v90 + módulos reconstruidos; **no** el backend original v115.

### 5.2 Versión v116

- Única evidencia: una página HTML cacheada de la app (copia pública redactada en `evidencia/sitios_chatgpt_cache/coach__herramienta=reinvencion_ronda=REDACTADA`) que referencia `app.js?v=116`, `style.css?v=116` y `coaching-theme.css?v=116` y muestra el pie «Versión 116».
- Los activos v116 **no existen en la caché**. No se declara recuperada la v116.
- Se aplicó únicamente un parche etiquetado a `reinvencion.js` (marcado como reconstruido).

### 5.3 Versión v162

- No hay evidencia de la v162. No se declara recuperada ni se infiere su contenido.

### 5.4 Service Worker (falso positivo cerrado)

- Se recorrieron 14 751 archivos del Service Worker; 9 coincidencias de `/api/selection` eran recursos de Microsoft Teams/Outlook y un supuesto PDF era un archivo de caché de WhatsApp ajeno a la herramienta.
- No hay datos de la app en el Service Worker. Ver `evidencia/verificacion_service_worker.md`.

---

## 6. Inventario de sesiones históricas

Resumen (detalle anonimizado en `INVENTARIO_SESIONES_HISTORICAS.md/.json`):

| Concepto | Valor |
|---|---:|
| URLs distintas de la app en el historial | 112 |
| Visitas registradas | 720 |
| Sesiones/registros reales identificados por metadatos | 18 |
| — Rueda Ejecutiva / equipos | 8 |
| — Equipos · Retos y Reinvención | 1 |
| — ADN del equipo | 1 |
| — Selección DISC (resultados) | 6 |
| — Selección DISC (código de acceso) | 1 |
| — Test DISC general | 1 |
| Sesión de prueba (identificador de ceros, excluida) | 1 |
| Descargas registradas | 21 (20 completadas, 1 interrumpida) |
| Archivos descargados recuperados | 0 |
| **Contenido de sesiones recuperado** | **0** |

- **No se recuperó contenido** (respuestas, puntajes, informes, base de datos) de ninguna sesión. Solo metadatos de existencia: URLs, fechas y nombres de descargas.
- La existencia y fechas provienen del historial local de Chrome; no equivalen a contenido.
- El detalle completo con nombres, identificadores y nombres de archivo sin redactar está **solo** en el respaldo privado local `RESPALDO_PRIVADO_SESIONES_2026-12-26/`, fuera de este paquete y del ZIP.

---

## 7. Privacidad, anonimización y limpieza

- Este paquete es **público y anonimizado**: sin contraseñas, códigos de configuración, tokens, credenciales, bases de datos reales, respuestas de sesiones, `node_modules`, `dist`, `data/` ni `.git`.
- Se redactaron nombres de candidatos y de equipo, identificadores completos de sesión y parámetros `attr` de la caché que contenían URL con identificadores. Ver `evidencia/NOTA_REDACCION.md`.
- Los originales sin redactar de los dos archivos afectados se conservan solo en el respaldo privado local.
- No se incluyó documentación ajena a la herramienta.
- La auditoría del paquete no encontró nombres de candidatos, nombres de equipo, identificadores completos ni secretos.

---

## 8. Cómo verificar este paquete

1. **Integridad de archivos**: ejecutar `.\VERIFICAR_INTEGRIDAD.ps1` (Windows PowerShell) o `node VERIFICAR_INTEGRIDAD.mjs` (Node.js). Ambos comparan contra `MANIFIESTO_SHA256.txt`.
2. **Compilación y pruebas**: ver §4 y `evidencia/pruebas/`.
3. **Exportación exacta de la rama**: `recuperado/reconstruccion_v115/` debe coincidir archivo por archivo con `git archive` del último commit de la rama `recuperacion-v115`.
4. **Procedencia de activos v115**: `evidencia/sitios_v115_procedencia.json` contiene los SHA-256 de los 16 activos.
5. **Privacidad**: reejecutar la búsqueda de términos sensibles sobre el contenido extraído; no debe haber coincidencias.

---

## 9. Limitaciones y pendientes reales

1. **Backend original v115**: no recuperado; no hay fuente local ni acceso a producción (404). Solo podría reemplazarse si aparece una copia externa o acceso al proyecto original de ChatGPT Sites.
2. **Contenido de sesiones históricas**: 0 recuperado. Depende de que aparezca la base de datos de producción o los PDF/EML descargados (hoy inexistentes en el equipo).
3. **Activos v116**: no recuperados; solo evidencia HTML. Requiere nueva evidencia de caché o del sitio original.
4. **v162**: sin evidencia; no verificable.
5. **Integración a `main`**: no se hizo merge ni pull request; `main` quedó intacta. Queda a decisión del propietario del repositorio.
6. **Verificación visual**: cubre portada, catálogo, panel del coach y exploradores principales con datos sintéticos; no sustituye una prueba con datos reales (no disponibles).

---

## 10. Entregables

| Entregable | Ubicación |
|---|---|
| Rama publicada | https://github.com/pandreap84-dotcom/Coaching-en-Accion/tree/recuperacion-v115 |
| Commit publicado (código) | `d1867867329310aa93731e1c5bebe046822c9be2` (documentación después, ver `git log`) |
| Paquete público | `RECUPERACION-Coaching-en-Accion/` |
| ZIP del paquete | `RECUPERACION-Coaching-en-Accion-v115-2026-12-26.zip` (junto a la carpeta) |
| Inventario público (redactado) | `INVENTARIO_SESIONES_HISTORICAS.md/.json` (dentro del paquete) |
| Inventario completo (con nombres e IDs) | `RESPALDO_PRIVADO_SESIONES_2026-12-26/INVENTARIO_SESIONES_COMPLETO.md/.json` |
| Respaldo privado de sesiones | `RESPALDO_PRIVADO_SESIONES_2026-12-26/` |
| Respaldo original (intacto) | `RESPALDO_ORIGINAL_2026-12-26/` |
| Este informe | `INFORME_RECUPERACION.md` (en la raíz de la rama y en el paquete) |
| Instrucciones para continuar | `INSTRUCCIONES_CONTINUACION.md` (en la raíz de la rama) |
