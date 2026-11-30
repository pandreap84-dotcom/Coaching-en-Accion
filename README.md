# Rueda Ejecutiva

Herramienta en español para facilitar sesiones de diagnóstico y coaching de equipos.

1. El equipo acuerda ocho áreas y el coach crea una sesión.
2. Cada integrante abre la invitación desde su dispositivo y califica su percepción actual y su meta de 1 a 10. Después puede elegir entre cinco y siete fortalezas.
3. El coach observa las ruedas individuales y su promedio. Registra el consenso grupal, hasta dos factores críticos adicionales y uno o dos focos de mejora.
4. El equipo vincula las tarjetas de fortalezas con las áreas de la rueda y registra sus reflexiones y compromisos.

Las preguntas de cierre se adaptaron de *Herramientas de coaching de equipos*, International Coaching Leadership, p. 10. Las tarjetas se agrupan por las seis virtudes de la clasificación VIA.

## Ejecutar el proyecto

Con Node.js 22.13 o posterior, ejecuta `npm run dev` y abre [http://localhost:3000](http://localhost:3000). La aplicación guarda los datos en SQLite. Para usarla en varios dispositivos, ejecuta una sola instancia en un servidor HTTPS accesible para el equipo.

El enlace del coach da acceso a las respuestas y al plan. La invitación permite registrar una respuesta por perfil de navegador. Conservar ese perfil permite volver a editar la misma respuesta.
