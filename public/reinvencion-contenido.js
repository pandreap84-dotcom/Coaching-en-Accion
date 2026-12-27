export const saboteadores = {
  juez: ['Juez o Crítico', 'Busca fallas en ti, en otras personas o en lo que pasó.',
    'Otra vez lo hicimos mal.', 'Puedes enfocarte en el error y dejar de ver lo que aprendiste.',
    'El equipo puede ponerse a la defensiva y hablar menos de lo que necesita corregir.',
    'Usa tu capacidad de evaluar para separar el hecho de la interpretación. Nombra algo que funcionó y algo concreto para mejorar.', 'explorar'],
  evitador: ['Evitador', 'Tiende a postergar asuntos incómodos para conservar la tranquilidad.',
    'Mejor no hablemos de esto ahora.', 'Puedes aplazar una decisión que sabes que necesitas tomar.',
    'La tensión puede seguir presente y el desacuerdo queda sin resolver.',
    'Usa tu tacto para abrir la conversación con un hecho, una pregunta y un momento acordado.', 'empatia'],
  controlador: ['Controlador', 'Busca certeza tomando el mando o decidiendo cómo se hará todo.',
    'Si no lo hago yo, no va a salir bien.', 'Puedes terminar asumiendo más trabajo del que puedes sostener.',
    'Otras personas pueden aportar menos o esperar que tú decidas.',
    'Pon tu iniciativa al servicio de la coordinación. Pregunta quién puede asumir la tarea y acuerden juntos cómo apoyarle.', 'explorar'],
  logro: ['Hiperlogro o Hipertriunfador', 'Vincula tu valoración personal con rendir y alcanzar el siguiente resultado.',
    'Necesito demostrar que puedo con algo más.', 'Puedes pasar al objetivo siguiente sin darte tiempo para reconocer el esfuerzo o descansar.',
    'El equipo puede acelerar sin revisar lo aprendido ni reconocer las contribuciones.',
    'Conserva tu orientación a resultados. Elige una prioridad, reconoce el avance y acuerda un ritmo sostenible.', 'navegar'],
  racional: ['Hiperracional', 'Recurre casi exclusivamente a la lógica para resolver una situación.',
    'Ya tenemos los datos; hablemos solo de eso.', 'Puedes dejar para después lo que sientes o lo que otra persona necesita expresar.',
    'Los datos pueden estar claros mientras quedan inquietudes que impiden asumir un acuerdo.',
    'Usa tu análisis para ordenar los hechos y añade una pregunta sobre qué preocupa o qué necesita cada persona.', 'empatia'],
  vigilante: ['Hipervigilante', 'Mantiene la atención en lo que podría salir mal.',
    '¿Y si falla? Revisemos una vez más.', 'Puedes quedarte anticipando problemas y tardar en dar el primer paso.',
    'El equipo puede demorar una decisión o repetir la revisión de los mismos riesgos.',
    'Usa tu previsión para identificar un riesgo relevante y acordar una prueba pequeña con un punto de revisión.', 'navegar'],
  complaciente: ['Complaciente', 'Busca llevarse bien con los demás aceptando más de lo que puede asumir.',
    'Digo que sí para evitar incomodar.', 'Puedes posponer tus necesidades y sentir sobrecarga después.',
    'El equipo puede contar con compromisos que resultan difíciles de cumplir.',
    'Usa tu disposición a colaborar. Explica a qué te puedes comprometer y pregunta qué alternativa serviría a ambos.', 'empatia'],
  inquieto: ['Inquieto', 'Busca estímulo en la siguiente idea o actividad.',
    'Tengo otra idea, sigamos con eso.', 'Puedes saltar entre tareas antes de cerrar la que empezaste.',
    'El equipo abre nuevos frentes y pierde de vista los acuerdos pendientes.',
    'Usa tu creatividad al explorar opciones. Elige una para probar y registra las demás para otra conversación.', 'innovar'],
  perfeccionista: ['Perfeccionista', 'Busca que todo quede impecable, incluso cuando el esfuerzo adicional aporta poco.',
    'Todavía le falta. Hay que pulirlo más.', 'Puedes prolongar una revisión o sentir que tu trabajo nunca está listo.',
    'El equipo puede retrasar una entrega o quedarse sin tiempo para aprender de una prueba.',
    'Usa tu atención al detalle para acordar qué necesita la entrega y fija un momento para terminar la revisión.', 'activar'],
  victima: ['Víctima', 'Concentra la atención en el malestar o en la sensación de estar solo frente al problema.',
    'Siempre me toca cargar con todo.', 'Puede costar convertir lo que sientes en una petición de apoyo.',
    'El equipo puede enterarse del problema tarde o quedarse sin saber qué ayuda hace falta.',
    'Reconoce el malestar y usa esa sensibilidad para nombrar qué necesitas y pedir un cambio concreto.', 'empatia'],
};

export const poderes = {
  empatia: ['Empatizar', 'Reconoce lo que sientes y escucha la perspectiva de las otras personas.', '¿Qué le preocupa o qué necesita cada persona?'],
  explorar: ['Explorar', 'Separa los hechos de tus primeras interpretaciones y haz preguntas con curiosidad.', '¿Qué sabemos y qué estamos suponiendo?'],
  innovar: ['Innovar', 'Genera varias opciones y desarrolla las ideas que otras personas proponen.', '¿Qué otra respuesta podríamos ensayar?'],
  navegar: ['Navegar', 'Escoge la opción que mejor responde a la meta y a los acuerdos del equipo.', '¿Qué opción nos acerca a la meta y cuida cómo trabajamos juntos?'],
  activar: ['Activar', 'Convierte la respuesta elegida en una acción concreta y prepárate para ponerla en práctica.', '¿Qué haremos, quién lo toma y cuándo empezamos?'],
};

export const reflectionAnswerFields = ['situation', 'reaction', 'teamEffect', 'nextResponse'];
export const reflectionObservationFields = reflectionAnswerFields.slice(0, 3);
export const reflectionAnswerLimit = 600;
export const phaseNoteLimit = 1600;
export const phvaPhases = ['plan', 'do', 'check', 'act'];

export const processReviewGroups = [
  ['Mi participación en el proceso', [
    ['attendance', 'He participado en las sesiones y actividades programadas.'],
    ['challenges', 'He cumplido los retos y compromisos que asumí durante el proceso.'],
    ['credibility', 'Confío en la forma en que estamos llevando el proceso de coaching.'],
    ['openness', 'He mostrado disposición para cambiar mi manera de actuar.'],
    ['agreements', 'He respetado los acuerdos que hicimos al iniciar el proceso.'],
    ['progress', 'He observado avances o resultados desde que empezamos.'],
    ['perspective', 'El proceso me ha ayudado a mirar de otra manera a mi equipo y a mis compañeros.'],
    ['followThrough', 'Cumplo lo que prometo al equipo.'],
  ]],
  ['Cómo trabajo con el equipo', [
    ['mutualBenefit', 'Al colaborar, busco acuerdos que beneficien a las personas involucradas.'],
    ['trust', 'Confío en mis compañeros de equipo.'],
    ['communication', 'Expreso mis ideas y necesidades con claridad y respeto.'],
    ['honesty', 'Me comunico con honestidad en el proceso y con mis compañeros.'],
    ['alignment', 'Oriento mi trabajo hacia los objetivos de mi organización.'],
    ['differences', 'He aprendido a responder mejor ante las diferencias y las emociones de otros.'],
  ]],
];
export const processReviewFields = [
  ['opportunity', '¿Qué me gustaría mejorar?'],
  ['behavior', '¿Qué comportamiento quiero practicar?'],
  ['commitment', '¿Qué compromiso asumo y cuál será mi primer paso?'],
];

// A single everyday team situation per pattern, then four prompts about the participant's own experience.
export const reflectionGuides = {
  juez: {
    questions: [
      '¿Cuándo viste un error tuyo o de otra persona del equipo? ¿Qué pasó?',
      '¿Qué pensaste sobre ti o sobre esa persona? ¿Qué dijiste o hiciste?',
      '¿Qué pasó después de tu reacción? ¿Cómo afectó al equipo?',
      '¿Qué podrías decir o preguntar antes de juzgar a alguien?',
    ],
    example: [
      'Un compañero entregó un informe al que le faltaba un dato.',
      'Siempre hace las cosas mal.',
      'Le dije delante del equipo: «Tú nunca revisas bien tu trabajo». No le pregunté por qué faltaba el dato.',
      'Mi compañero guardó silencio. Más tarde supe que estaba esperando el dato de otra área. No resolvimos el problema en la reunión.',
      'Usaría la curiosidad: «Veo que falta un dato. ¿Qué necesitas para completar el informe?».',
    ],
  },
  evitador: {
    questions: [
      '¿Qué problema o conversación importante evitaste con tu equipo?',
      '¿Qué pensabas que podía pasar si hablaban del problema? ¿Qué hiciste?',
      '¿Qué pasó con el problema que no conversaste? ¿Cómo afectó al equipo?',
      '¿Qué podrías decir para iniciar esa conversación con respeto?',
    ],
    example: [
      'Un compañero no entregó a tiempo su parte de un trabajo y yo tuve que terminarla.',
      'Si le digo algo, podemos discutir. Mejor no le digo nada.',
      'Hice su parte sin hablar con él sobre el retraso.',
      'Terminé trabajando hasta tarde. La semana siguiente volvió a pasar lo mismo porque nunca hablamos del compromiso.',
      'Usaría la valentía: «La entrega se retrasó y tuve que terminar tu parte. ¿Qué pasó y cómo podemos evitar que se repita?».',
    ],
  },
  controlador: {
    questions: [
      '¿En qué tarea de otra persona sentiste que tenías que intervenir o tomar el control?',
      '¿Qué temías que ocurriera si no intervenías? ¿Qué hiciste?',
      '¿Cómo afectó tu reacción a tu carga de trabajo y a la participación de los demás?',
      '¿Qué podrías acordar con esa persona para confiar en su trabajo sin asumirlo tú?',
    ],
    example: [
      'Una compañera se comprometió a preparar la presentación del viernes. Todavía tenía dos días para terminarla.',
      'Si no reviso todo lo que hace, algo va a salir mal.',
      'Le pedí que me enviara cada diapositiva y terminé rehaciendo la presentación por mi cuenta.',
      'Trabajé hasta tarde y mi compañera dejó de avanzar porque sintió que no confiaba en ella.',
      'Usaría la prudencia: acordaría una sola revisión el jueves y dejaría que ella prepare la presentación. Le ofrecería ayuda si la necesita.',
    ],
  },
  logro: {
    questions: [
      '¿Cuándo sentiste que necesitabas lograr más para demostrar tu valor, aun teniendo buenos resultados?',
      '¿Qué te dijiste en ese momento? ¿Qué nueva tarea o meta asumiste?',
      '¿Cómo afectó esa decisión a tu bienestar, tus compromisos o tu equipo?',
      '¿Qué logro reconocerías y qué podrías hacer para avanzar sin exigirte demostrar más de lo necesario?',
    ],
    example: [
      'Terminamos un proyecto a tiempo. Mi jefe nos felicitó y nos pidió cerrar los pendientes antes de iniciar el siguiente.',
      'Si no hago algo más, van a pensar que no soy tan bueno.',
      'Me ofrecí a empezar otro proyecto ese mismo día, sin terminar los pendientes del actual.',
      'Me llené de tareas y el equipo tuvo que ayudarme a terminar lo que había dejado sin cerrar.',
      'Usaría la gratitud para reconocer lo conseguido y acordaría cuándo iniciar el nuevo proyecto, después de cerrar lo pendiente.',
    ],
  },
  racional: {
    questions: [
      '¿En qué conversación alguien expresó una preocupación y tú te enfocaste solo en los datos o la lógica?',
      '¿Qué pensaste y qué respondiste a esa persona?',
      '¿Qué preocupación quedó sin escuchar? ¿Qué pasó después en el equipo?',
      '¿Qué podrías preguntarle para comprender su situación antes de proponer una solución?',
    ],
    example: [
      'Una compañera me dijo que estaba desbordada por el volumen de solicitudes que recibía.',
      'Las cifras dicen que a todos nos toca la misma cantidad. No hay problema.',
      'Le mostré la tabla de solicitudes y le dije que el reparto era justo. No la escuché.',
      'Descubrimos que a ella le habían asignado los casos más difíciles. Tuvimos que reunirnos otra vez para ajustar el reparto.',
      'Usaría la inteligencia social: «Cuéntame qué dificultades encuentras en esas solicitudes». Después revisaríamos los datos juntos.',
    ],
  },
  vigilante: {
    questions: [
      '¿Cuándo te preocupaste mucho por lo que podía salir mal en una decisión del equipo?',
      '¿Qué imaginabas que podía pasar? ¿Qué hiciste a causa de esa preocupación?',
      '¿Qué resultado tuvo tu preocupación? ¿Afectó alguna decisión o tarea del equipo?',
      '¿Qué medida razonable podrías tomar para cuidar el riesgo y avanzar?',
    ],
    example: [
      'El equipo quería probar un nuevo formato para registrar los acuerdos de las reuniones.',
      '¿Y si se pierde la información? ¿Y si alguien no sabe usarlo?',
      'Pedí aplazar la prueba varias veces, aunque ya teníamos una copia de respaldo.',
      'Seguimos usando el formato antiguo y volvimos a olvidar dos fechas de entrega.',
      'Usaría la prudencia: probaría el formato en una reunión, conservaría una copia de respaldo y revisaría con el equipo si funcionó.',
    ],
  },
  complaciente: {
    questions: [
      '¿Cuándo aceptaste ayudar a otra persona del equipo aunque no tenías tiempo o querías decir que no?',
      '¿Qué temías que pensara esa persona si no aceptabas? ¿Qué hiciste?',
      '¿Qué pasó con tus propias tareas o con el compromiso que aceptaste?',
      '¿Cómo podrías poner un límite con respeto y ofrecer solo la ayuda que sí puedes dar?',
    ],
    example: [
      'Un compañero me pidió que terminara su informe esa tarde. Yo tenía otra entrega pendiente para el mismo día.',
      'Si le digo que no, va a pensar que soy una mala compañera.',
      'Le dije que sí, sin contarle que ya tenía un compromiso.',
      'Terminé su informe, pero entregué tarde el mío. Además, me quedé con frustración.',
      'Usaría la honestidad: «Hoy tengo una entrega. Puedo ayudarte mañana o dedicarte quince minutos ahora para resolver una duda».',
    ],
  },
  inquieto: {
    questions: [
      '¿Cuándo dejaste una actividad del equipo sin terminar porque te interesó otra idea o tarea?',
      '¿Qué pensaste sobre la nueva idea? ¿Qué hiciste con la actividad que estabas realizando?',
      '¿Qué quedó pendiente y cómo afectó eso al equipo?',
      '¿Qué podrías hacer para guardar tu nueva idea y finalizar primero el compromiso actual?',
    ],
    example: [
      'En una reunión estábamos definiendo quién era responsable de cada tarea y cuándo debía entregarla.',
      'Se me ocurrió una forma más interesante de organizar las reuniones. Hablemos de eso ahora.',
      'Cambié de tema y empecé a mostrar una nueva herramienta.',
      'La reunión terminó sin confirmar dos responsables. Al día siguiente nadie sabía quién debía empezar esas tareas.',
      'Usaría la autorregulación: anotaría mi idea para otra reunión y ayudaría a cerrar primero los responsables y las fechas.',
    ],
  },
  perfeccionista: {
    questions: [
      '¿Cuándo seguiste revisando un trabajo del equipo que ya cumplía lo acordado?',
      '¿Qué detalle querías mejorar? ¿Qué hiciste para intentar dejarlo perfecto?',
      '¿Qué pasó con la entrega o con tus otras responsabilidades?',
      '¿Qué criterios y plazo te ayudarían a reconocer cuándo un trabajo está listo?',
    ],
    example: [
      'La presentación del equipo estaba terminada, con los datos correctos y todos los puntos solicitados.',
      'Todavía no está perfecta. No puedo enviarla así.',
      'Dediqué dos horas más a cambiar colores y títulos, aunque el contenido ya estaba listo.',
      'Envié la presentación tarde y mis compañeros tuvieron menos tiempo para preparar la exposición.',
      'Usaría la autorregulación: revisaría los requisitos acordados y enviaría la presentación a la hora prevista si todos se cumplen.',
    ],
  },
  victima: {
    questions: [
      '¿Cuándo sentiste que nadie te apoyaba o que te tocaba asumir todo el trabajo?',
      '¿Qué pensaste y qué hiciste al sentirte así? ¿Qué necesitabas?',
      '¿Qué ocurrió después? ¿Sabía el equipo qué apoyo necesitabas?',
      '¿Cómo podrías expresar lo que sientes y pedir una ayuda concreta?',
    ],
    example: [
      'Dos compañeros estaban ausentes y me quedaron seis solicitudes urgentes por responder.',
      'A nadie le importa cómo estoy. Siempre me dejan todo a mí.',
      'Me quedé molesta y dije que nadie me ayudaba, pero no expliqué qué necesitaba.',
      'Una compañera me vio preocupada, pero no sabía qué solicitudes podía tomar. El trabajo se acumuló.',
      'Usaría la honestidad: «Estoy sobrecargada con seis solicitudes. ¿Puedes responder estas dos antes del mediodía?».',
    ],
  },
};

export function reinventionRetosActions(retos) {
  const actions = Array.isArray(retos.goal.actions) ?
    retos.goal.actions.filter(item => typeof item?.action === 'string' && item.action.trim()) : [];
  // Some Retos rounds saved a collective action before the SMART plan supported action rows.
  if (!actions.length && retos.action?.trim()) actions.push({ action: retos.action });
  return actions;
}

export function reinventionRetosReference(retos, actionId) {
  const chosen = reinventionRetosActions(retos).find((_, index) => String(index) === actionId);
  return chosen ? { actionId, sourceAction: chosen.action, objective: retos.goal.objective, indicator: retos.goal.indicator } : null;
}

export const fases = {
  review: ['Revisar lo trabajado', 'Comparen la meta con lo que ocurrió y elijan una situación concreta para trabajar.'],
  plan: ['Planear', 'Retomen una acción de Retos. Elijan qué conducta van a probar, qué fortaleza les ayudará y quién la pondrá en práctica.'],
  do: ['Hacer', 'Prueben la conducta en el trabajo habitual y anoten cuándo, cómo y con quién la aplicaron.'],
  check: ['Verificar', 'Comparen el resultado observado con el punto de partida y la meta. Registren la evidencia.'],
  act: ['Actuar', 'Decidan qué conservar o ajustar a partir de la evidencia. Dejen el siguiente paso listo para Logros.'],
};
