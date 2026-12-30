# Álbum de los Sueños

La versión 133 incorpora el segmento independiente `/album-de-los-suenos`, su panel privado para la coach y su explorador visual completo.

## Flujo implementado

- La coach crea un álbum desde `/coach?herramienta=album-suenos` y obtiene el código base `ALB-...` junto con el enlace directo para compartir (con botones de copia rápida).
- Cada álbum inicia con el año 2027; el participante puede consultar y abrir otros años dentro del mismo acceso (las filas nuevas en D1 solo se crean al guardar cambios, no al consultar).
- Cada año tiene sus propios datos y un código anual `ANO-...` de solo lectura.
- El guardado automático y manual espera confirmación real del servidor; las imágenes subidas desde computador o celular se comprimen automáticamente en `<canvas>` antes de enviarse y se validan en servidor.
- «Finalizar año» bloquea el año en modo solo lectura y muestra inmediatamente al participante su código anual `ANO-...` y enlace directo copiables. La coach puede reabrir un año finalizado desde el detalle si fuera necesario.
- La coach consulta ambos modos (Familiar y Personal), miniaturas de fotos, rueda de la vida, carta, polaroids, texto real del reto y agradecimientos por mes, además de descargar el PDF ejecutivo del año y eliminar el álbum completo con confirmación `ELIMINAR`.
- Tanto el participante, la coach como el explorador generan un PDF multipágina con gráfico de la Rueda de la Vida usando `jspdf.js` y `coaching-ui.js`, y la impresión del navegador incluye carta, reversos de polaroids y reto.
- El acceso común `/acceso-a-sesiones` reconoce códigos `ALB-...` y `ANO-...`.
- El explorador visual (`/coach?explorar=album-suenos`) muestra las seis páginas completas en un `iframe` aislado con datos sintéticos en memoria, modo solo lectura consistente, navegación entre modos, lectura de meses, volteo completo de polaroids, impresión y descarga de PDF de demostración sin llamadas a la API.
- Los estilos del panel del coach viven aislados en `public/album-suenos-coach.css` sin alterar el tema global de `/coach`.

## Persistencia

La migración aditiva `drizzle/0036_album_suenos.sql` crea `album_suenos_albums` y `album_suenos_years`. No modifica migraciones anteriores ni contiene datos de prueba.
