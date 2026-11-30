# Rueda Ejecutiva

Herramienta en español para facilitar sesiones de diagnóstico y coaching de equipos.

1. En el inicio, cada persona puede comenzar una evaluación individual. El panel del coach permite crear sesiones de equipo.
2. El registro pide un nombre y lo guarda en el navegador. Cada persona elige sus cinco fortalezas principales en orden.
3. Cada persona califica su percepción actual de 1 a 10 con una meta fija de 10 y recibe su resultado. Con el enlace de una sesión, su evaluación también queda disponible para el coach.
4. El coach comparte el enlace o el código de la sala. Los participantes califican en paralelo, proponen hasta dos factores y vinculan sus propias fortalezas. La sala actualiza promedios y tarjetas automáticamente.
5. El coach revisa las ruedas individuales y su promedio, registra el consenso grupal, añade hasta dos factores críticos y elige uno o dos focos de mejora.
6. El equipo vincula las tarjetas de fortalezas con las áreas de la rueda y registra sus reflexiones y compromisos.

Las preguntas de cierre se adaptaron de *Herramientas de coaching de equipos*, International Coaching Leadership, p. 10. Las tarjetas se agrupan por las seis virtudes de la clasificación VIA.

## Ejecutar el proyecto

Con Node.js 22.13 o posterior, ejecuta `npm run dev` y abre [http://localhost:3000](http://localhost:3000). La aplicación guarda los datos en SQLite. Para usarla en varios dispositivos, ejecuta una sola instancia en un servidor HTTPS accesible para el equipo.

En la publicación, el panel del coach usa la identidad autenticada de Sites y la variable de entorno `COACH_EMAIL` para verificar la cuenta autorizada. El servidor local deja deshabilitado el panel protegido. Los enlaces anteriores de coach permiten incorporar una sesión al panel después de iniciar sesión con la cuenta autorizada. La invitación permite registrar una respuesta por perfil de navegador. Conservar ese perfil permite volver a editar la misma respuesta. El identificador individual se genera al azar y se guarda en el navegador.
