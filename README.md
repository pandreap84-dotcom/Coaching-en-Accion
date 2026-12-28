# Rueda Ejecutiva

> **Rama de recuperación `recuperacion-v115`**  
> Este repositorio contiene la recuperación de Herramientas de Coaching / Coaching en Acción: frontend base v115 y módulos reconstruidos y etiquetados (Selección DISC, Metas personales, Reinvención y archivo documental privado del coach), además de la herramienta «Sesión de logros» de Coaching de Equipos y su explorador, sobre la base AI Studio v90.  
> - Informe completo: [INFORME_RECUPERACION.md](INFORME_RECUPERACION.md)  
> - Cómo continuar el trabajo (tú u otra IA): [INSTRUCCIONES_CONTINUACION.md](INSTRUCCIONES_CONTINUACION.md)  
> - **Aplicación publicada (Cloudflare Workers + D1):** [https://coaching-en-accion.p-andrea-p84.workers.dev](https://coaching-en-accion.p-andrea-p84.workers.dev) - panel del coach en [/coach](https://coaching-en-accion.p-andrea-p84.workers.dev/coach). Detalles y redepliegue: [DESPLIEGUE_CLOUDFLARE.md](DESPLIEGUE_CLOUDFLARE.md).  
> - **Versión publicada:** 119 (`siteVersion: 119`); incluye la sección privada **«Discamus · recuperación»** (`/coach?herramienta=discamus-recuperacion`), servida desde D1 y visible solo con sesión de coach, la herramienta **«Sesión de logros»** de Coaching de Equipos (`/coach?herramienta=logros` para el coach y `/logros-del-equipo` para participantes) y su **explorador** en `/coach?explorar=logros` (solo con sesión de coach, sin datos reales ni escrituras). El contenido reconstruido de Discamus vive únicamente en D1 y en el respaldo privado fuera del repositorio.  
> - **Verificación v119:** Worker 298/0, Node 540/0, E2E local del explorador 55/0, E2E local del flujo real 58/0, producción API 145/0 y E2E de interfaz en producción 80/0; sin datos reales en las pruebas locales ni sesiones reales de logros en producción.  
> - Página local: [http://localhost:3000](http://localhost:3000) tras `npm ci`, `npm run build` y `npm start`. GitHub Pages no ejecuta la aplicación (solo es hosting estático); el sitio original de ChatGPT Sites devuelve 404.  
> - `main` no se ha modificado; los cambios de recuperación viven en la rama `recuperacion-v115`.

Herramienta en español para facilitar sesiones de diagnóstico y coaching de equipos.

1. En el inicio, cada persona puede comenzar una evaluación individual. El panel del coach permite crear sesiones de equipo.
2. El registro pide un nombre y lo guarda en el navegador. Cada persona elige sus cinco fortalezas principales en orden.
3. Cada persona califica su percepción actual de 1 a 10 con una meta fija de 10 y recibe su resultado. Con el enlace de una sesión, su evaluación también queda disponible para el coach.
4. El coach comparte el enlace o el código de la sala. Los participantes califican en paralelo, proponen hasta dos factores y vinculan sus propias fortalezas. La sala actualiza promedios y tarjetas automáticamente.
5. El coach revisa las ruedas individuales y su promedio, registra el consenso grupal, añade hasta dos factores críticos y elige uno o dos focos de mejora.
6. El equipo vincula las tarjetas de fortalezas con las áreas de la rueda y registra sus reflexiones y compromisos.

Las preguntas de cierre se adaptaron de *Herramientas de coaching de equipos*, International Coaching Leadership, p. 10. Las tarjetas se agrupan por las seis virtudes de la clasificación VIA.

## Ejecutar el proyecto

En producción funciona en **Cloudflare Workers + D1** (plan gratuito): [https://coaching-en-accion.p-andrea-p84.workers.dev](https://coaching-en-accion.p-andrea-p84.workers.dev). El código fuente sigue en GitHub; la guía de despliegue y redepliegue está en [DESPLIEGUE_CLOUDFLARE.md](DESPLIEGUE_CLOUDFLARE.md).

Con Node.js 22.13 o posterior, ejecuta `npm run dev` y abre [http://localhost:3000](http://localhost:3000). En local la aplicación guarda los datos en SQLite (`data/sesiones.sqlite`). Para usarla en varios dispositivos localmente, ejecuta una sola instancia en un servidor HTTPS accesible para el equipo.

El panel del coach utiliza una cuenta privada con usuario y contraseña. El primer acceso requiere configurar `COACH_SETUP_CODE` y `COACH_PASSWORD_PEPPER` como secretos del entorno. Al guardar una sesión en el historial se conserva el diagnóstico y se cierra su código. Iniciar otra ronda crea un código nuevo y una evaluación vacía con las mismas áreas.

La pestaña **«Discamus · recuperación»** del panel del coach muestra el archivo documental privado de Discamus servido desde D1. Solo se muestra con sesión de coach; sus documentos y descargas no se publican en el repositorio ni en páginas para participantes. La migración `drizzle/0031_coach_archive.sql` crea las tablas privadas del archivo; el contenido se carga de forma puntual y con respaldo previo, nunca mediante datos de ejemplo en el repositorio.

La herramienta **«Sesión de logros»** (etapa «Logros y cierre» de Coaching de Equipos) tiene una ruta del coach en `/coach?herramienta=logros` y una ruta pública para participantes en `/logros-del-equipo` con código `LOG-XXXX-XXXX-XXXX-XXXX` o enlace directo. El participante diligencia el formato «El Cliente en el rol de Observador» (satisfacción, cuatro factores, cinco preguntas abiertas y firma mediante nombre + declaración; sin «Empresas referidas» ni «Red de Liderazgo y Coaching ICL» desde la versión 119); el coach revisa avances manuales, respuestas, «Resultados en vivo» (formatos enviados y satisfacción), cierre e informe, y genera PDFs consolidado e individuales en el navegador con `jsPDF`. Las respuestas y notas solo se consultan con sesión de coach. La migración `drizzle/0032_logros.sql` crea las tablas `logros_sessions`, `logros_members`, `logros_observations` y `logros_notes` con su índice; la versión 119 no modificó D1. El panel privado incluye el **explorador** de la herramienta en `/coach?explorar=logros` (enlace «Explorar herramienta» del directorio), con el estilo sobrio de las demás sesiones: dos etapas («Formato del participante» y «Panel del coach»), un recorrido de ejemplo en memoria con la pestaña «Resultados en vivo» visible, validación local y PDFs reales con `jsPDF`, sin llamadas a la API de logros, sin escrituras ni `localStorage`; no se muestra en la página pública ni sin sesión de coach.

Las sesiones anteriores se pueden incorporar desde el enlace original del coach. Los participantes pueden iniciar una evaluación nueva en blanco o recuperar un resultado guardado desde su navegador.
