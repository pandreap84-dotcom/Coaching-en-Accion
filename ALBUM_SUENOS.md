# Álbum de los Sueños (Versión 136)

La versión 136 actualiza el segmento independiente `/album-de-los-suenos`, su panel de sesiones anuales, banco remoto de 255 fotos WebP y su explorador interactivo de 15 páginas con Hoja de Viajes integrada al patrón de las áreas (misma estructura: fotos, título, reflexión, primer paso y responsable/fecha).

## Flujo implementado

- **Sesiones anuales compartibles:** la coach crea una sesión anual en `/coach?herramienta=album-suenos` (por ejemplo, *Álbum de los Sueños 2027*) y comparte un código `ALB-...` y enlace directo.
- **Registro individual por persona o familia:** cada participante entra a la sesión del año, escribe su nombre o el de su familia en la portada y, al guardar, queda registrado con su propio álbum privado y su código personal `ANO-...` para retomarlo desde cualquier dispositivo.
- **Libro interactivo de 15 páginas (Personal y Familiar):**
  1. Portada y propósito (nombre editable, foto propia comprimida o banco curado, gratitud del año anterior y pregunta del año).
  2. Rueda de la Vida (9 áreas calificables del 1 al 10, colores personalizables y descarga PNG).
  3. Carta al Futuro (sobre interactivo editable y sellable).
  4–12. Nueve páginas de sueños — una por cada área (*Espiritualidad, Personal, Disfrute, Social/Familia, Finanzas, Trabajo, Pareja, Salud, Propósito/Sueños*) con galería de hasta 3 fotos por área, banco curado de 18 escenas con filtros por área y espacio de escritura y reflexión.
  13. Raspa y Gana Mensual: 12 tarjetas (Enero a Diciembre) con opción de barajar, abrir un mes al azar y raspar o revelar el reto.
  14. Agradecimientos: 12 meses editables con sello dorado.
- **Explorador 100% interactivo en memoria (`/coach?explorar=album-suenos`):** reproduce las 15 páginas completas de forma editable en memoria, incluido el banco remoto y la Hoja de Viajes, sin crear sesiones ni escribir en D1.
- **Panel de la coach:** lista sesiones anuales y las personas/familias registradas en cada una, con vista completa de las 15 páginas, descarga de PDF ejecutivo, reapertura de álbumes finalizados y eliminación segura con confirmación `ELIMINAR`.

## Persistencia (100% aditiva)

La migración aditiva `drizzle/0037_album_suenos_sessions.sql` crea `album_suenos_sessions` y `album_suenos_entries` (además de autoinicializarse de forma idempotente con `CREATE TABLE IF NOT EXISTS`). No modifica ni elimina migraciones ni tablas de otras herramientas o sesiones.
