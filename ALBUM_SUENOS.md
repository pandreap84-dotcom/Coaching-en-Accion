# Álbum de los Sueños (Versión 137)

La versión 137 transforma el segmento independiente `/album-de-los-suenos`, su panel de sesiones anuales y su explorador interactivo en una experiencia visual de libro abierto de tapa dura con animación 3D de paso de hoja, colores vibrantes por sección, botones y confirmaciones de guardado más grandes y centrados con música de celebración, banco remoto de 255 fotos WebP con hasta **10 fotos por hoja**, y un **Mapamundi interactivo** en la Hoja de Viajes.

## Flujo implementado

- **Sesiones anuales compartibles:** la coach crea una sesión anual en `/coach?herramienta=album-suenos` (por ejemplo, *Álbum de los Sueños 2027*) y comparte un código `ALB-...` y enlace directo.
- **Registro individual por persona o familia:** cada participante entra a la sesión del año, escribe su nombre o el de su familia en la portada y, al guardar, queda registrado con su propio álbum privado y su código personal `ANO-...` para retomarlo desde cualquier dispositivo.
- **Libro interactivo en formato físico de tapa dura (Personal y Familiar):**
  - Tapa dura verde esmeralda con esquinas doradas, cinta separadora, bordes de papel apilados, pliegue central, esquinas interactivas para pasar hoja y animación 3D de levantamiento de página.
  - Botones de guardado grandes y centrados con tarjeta de confirmación central y melodía suave de guardado (Web Audio API, respetando el control de Sonido ON/OFF).
  - Paleta viva y diferenciada por sección y por cada una de las 9 áreas.
  - **Portada y propósito:** nombre editable, foto propia comprimida o banco de 255 fotos, gratitud del año anterior y pregunta del año.
  - **Rueda de la Vida:** 9 áreas calificables del 1 al 10, colores personalizables y descarga PNG.
  - **Carta al Futuro:** sobre interactivo editable con botón dorado llamativo de sellado, celebración destacada y acorde musical propio.
  - **Nueve páginas de sueños por área** (*Espiritualidad, Personal, Disfrute, Social/Familia, Finanzas, Trabajo, Pareja, Salud, Propósito/Sueños*): hasta **10 fotos** por área (banco remoto de 255 fotos WebP en `album-suenos-fotos.pages.dev` o carga desde el dispositivo) y espacio amplio de escritura y reflexión.
  - **Hoja de Viajes y Mapamundi interactivo:** mapa mundial donde cada persona selecciona país y lugar haciendo clic sobre el mapa, eligiendo país o usando destinos rápidos, coloca pines con nota, agrega hasta **10 fotos** de viaje y escribe su reflexión y plan.
  - **Raspa y Gana Mensual:** 12 tarjetas (Enero a Diciembre) con opción de barajar, abrir un mes al azar y raspar o revelar el reto.
  - **Agradecimientos:** 12 meses editables con sello dorado.
- **Explorador 100% interactivo en memoria (`/coach?explorar=album-suenos`):** reproduce todo el libro interactivo en memoria, incluido el banco de 255 fotos, el mapamundi interactivo, la animación de paso de hoja y el PDF de muestra, sin crear sesiones ni escribir en D1.
- **Panel de la coach:** lista sesiones anuales y las personas/familias registradas en cada una, con vista completa del álbum (incluidos los destinos marcados en el mapamundi y las fotos), descarga de PDF ejecutivo, reapertura de álbumes finalizados y eliminación segura con confirmación `ELIMINAR`.

## Persistencia (100% aditiva)

La migración aditiva `drizzle/0037_album_suenos_sessions.sql` crea `album_suenos_sessions` y `album_suenos_entries` (además de autoinicializarse de forma idempotente con `CREATE TABLE IF NOT EXISTS`). Los destinos del mapamundi y hasta 10 fotos por hoja se guardan en el JSON del campo `content` sin alterar migraciones ni tablas de otras herramientas o sesiones.
