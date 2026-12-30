# Álbum de los Sueños · primera entrega

La versión 133 incorpora el segmento independiente `/album-de-los-suenos` y su explorador visual completo en el panel privado del coach.

## Flujo implementado

- La coach crea un álbum desde `/coach?herramienta=album-suenos`.
- Se genera un código base `ALB-...` y un enlace para compartirlo.
- Cada álbum inicia con el año 2027; el participante puede abrir otros años dentro del mismo acceso.
- Cada año tiene sus propios datos y un código `ANO-...`.
- El formulario guarda automáticamente y también permite guardar manualmente.
- «Finalizar y bloquear» fija el año: el código anual queda en modo solo lectura.
- La coach puede consultar el contenido de todos los años y eliminar el álbum completo.
- El participante puede descargar un PDF generado con `jspdf.js` o usar la impresión del navegador.
- El acceso común `/acceso-a-sesiones` reconoce códigos `ALB-...` y `ANO-...`.
- La interfaz del participante reutiliza las seis páginas del HTML entregado: portada, rueda del año, carta al futuro, polaroids reversibles, raspa y gana y agradecimientos mensuales.
- El selector Personal/Familiar del material se conserva dentro del JSON como `modes.personal` y `modes.familiar`; no crea dos álbumes ni dos accesos.

## Persistencia

La migración aditiva `drizzle/0036_album_suenos.sql` crea `album_suenos_albums` y `album_suenos_years`. No modifica migraciones anteriores ni contiene datos de prueba.

## Pendiente

- El editor conserva fotos cargadas y SVG del banco de fotos en el JSON; debe vigilarse el límite práctico de tamaño de D1 para imágenes grandes.
- La interfaz de coach consulta el JSON estructurado, pero todavía no genera una vista PDF del coach: el PDF/impresión completo está en la interfaz del participante.
- El explorador visual del coach reutiliza las seis páginas reales dentro de un iframe `srcdoc`, con datos sintéticos en memoria, modo solo lectura y sin llamadas a API.
- Revisar si el álbum debe vincularse posteriormente a `coaching_processes`; no se incorporó como cuarta modalidad para no alterar el contrato existente de Procesos.
- Añadir pruebas automatizadas específicas y comprobación visual en navegador.
