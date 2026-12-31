# Álbum de los Sueños (Versión 143)

La versión 143 perfecciona el segmento independiente `/album-de-los-suenos`, su panel de sesiones anuales y su explorador interactivo como un libro abierto de tapa dura con animación 3D de paso de hoja, colores vibrantes por sección, botones y confirmaciones de guardado centrados con música, banco remoto de 255 fotos WebP (hasta **10 fotos por hoja**), **Mapamundi interactivo** en la Hoja de Viajes, **Hoja 16 de Cierre, Oración y Vela** con guía personal y melodía de reflexión, y **modo post-cierre inteligente** al finalizar el álbum.

## Flujo implementado

- **Sesiones anuales compartibles:** la coach crea una sesión anual en `/coach?herramienta=album-suenos` (por ejemplo, *Álbum de los Sueños 2027*) y comparte un código `ALB-...` y enlace directo.
- **Registro individual por persona o familia:** cada participante entra a la sesión del año, escribe su nombre o el de su familia en la portada y, al guardar, queda registrado con su propio álbum privado y su código personal `ANO-...` para retomarlo desde cualquier dispositivo.
- **Libro interactivo en formato físico de tapa dura (Personal y Familiar):**
  - Tapa dura verde esmeralda con esquinas doradas, cinta separadora, bordes de papel apilados, esquinas interactivas para pasar hoja, animación 3D de levantamiento de página y **Guía personal** («Cómo hacer tu Libro de Sueños»).
  - Botones de guardado grandes y centrados con tarjeta de confirmación central y melodía suave de guardado (Web Audio API, respetando el control de Sonido ON/OFF).
  - **Portada y propósito**, **Rueda de la Vida** (9 áreas 1–10 y descarga PNG), **Carta al Futuro** (sobre sellable con sonido dorado), **9 páginas de sueños por área** (hasta 10 fotos por hoja desde el banco de 255 WebP o carga propia), **Hoja de Viajes con Mapamundi interactivo**, **Raspa y Gana Mensual** (12 retos barajables y raspables), **Agradecimientos mes a mes** y **Cierre: palabra del año, oración, agradecimiento final, vela simbólica y melodía de reflexión**.
- **Comportamiento al finalizar el álbum:**
  - Al finalizar desde la Hoja 16 o la barra superior, quedan **protegidos (no editables)** la portada, la Rueda, la **Carta al Futuro**, las 9 áreas, la Hoja de Viajes y la Hoja 16 de Cierre.
  - **Siguen activos y guardándose en D1 todo el año** tanto **Raspa y Gana Mensual** (barajar, elegir mes al azar, raspar y revelar retos) como **Agradecimientos por mes** (editar y guardar cada mes con sello dorado). En el servidor (`album-suenos-api.js`), las actualizaciones post-cierre (`progressOnly: true`) solo actualizan `scratch` y `months`, preservando inmutables la Carta y demás secciones.
  - La descarga de **PDF ejecutivo** (`public/album-suenos-pdf.js`) funciona en cualquier momento (antes y después de finalizar, en el Explorador y en el panel de la coach), incluyendo las 16 secciones.
- **Explorador 100% interactivo en memoria (`/coach?explorar=album-suenos`):** reproduce todo el libro en memoria (incluidos PDF, finalizar de demostración, banco de 255 fotos y mapamundi) sin crear sesiones ni escribir en D1.

## Persistencia (100% aditiva)

La migración aditiva `drizzle/0037_album_suenos_sessions.sql` crea `album_suenos_sessions` y `album_suenos_entries` (además de autoinicializarse de forma idempotente con `CREATE TABLE IF NOT EXISTS`). No altera migraciones ni tablas de otras herramientas o sesiones.
