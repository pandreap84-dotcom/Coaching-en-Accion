import { openIndividualSession } from './sesion-individual.js';
const byId = id => document.getElementById(id);
const initialParameters = new URLSearchParams(location.search);
const blocks = [
  ['Mi personalidad es casi siempre…', ['Autoritaria y directa', 'Extrovertida y expresiva', 'Calmada e informal', 'Sensata y precisa']],
  ['Prefiero un ambiente donde esté rodeado de…', ['Logros personales, reconocimientos y recordatorios de objetivos', 'Fotos, cartas y cosas mías', 'Recuerdos, momentos y comodidad', 'Orden, funcionalidad y organización']],
  ['Mi estilo tiende a ser…', ['Orientado a resultados', 'Orientado al equipo', 'Orientado a las personas y los procesos', 'Orientado a los detalles']],
  ['Mi forma de responder a otros es…', ['Al grano', 'Servicial y amable', 'Estable y controlada', 'Distanciada']],
  ['Cuando escucho a otros…', ['Generalmente soy impaciente', 'Me distraigo fácilmente', 'Quiero escuchar cuidadosamente', 'Soy selectivo en el enfoque y los hechos']],
  ['Disfruto hablando con los demás acerca de…', ['Mis logros', 'Mí y otras personas', 'Mi familia y amigos', 'Cosas, sistemas y organización']],
  ['En las relaciones, tiendo a…', ['Dirigir a los demás', 'Influir en los demás', 'Aceptar a los demás', 'Evaluar a los demás']],
  ['Cuando tomo decisiones, me inclino hacia…', ['Ser rápido e impulsivo', 'Hacer lo que siento, por intuición', 'Estudiar la situación y ser cauto', 'Recolectar información y mantenerme objetivo']],
  ['Cuando se trata del tiempo…', ['Siempre me siento presionado por el tiempo', 'Tiendo a socializar a expensas del tiempo', 'Respeto el tiempo, pero no me presiono fácilmente', 'Valoro y manejo muy bien mi tiempo']],
  ['El ritmo en el que vivo es…', ['Rápido', 'Entusiasta', 'Estable', 'Controlado']],
  ['Mi tono normal de voz es…', ['Emocional y directo', 'Emocional y expresivo', 'Discreto, con poca emoción', 'Reservado, sin emoción']],
  ['Mis gestos suelen ser…', ['Fuertes y rápidos', 'Abiertos y amigables', 'Mesurados', 'Restringidos y prudentes']],
  ['Prefiero vestirme casi siempre…', ['Formal', 'Casual', 'De acuerdo con la situación', 'Conservador']],
  ['Mi forma de ser se puede describir como…', ['Autoritaria, visionaria e innovadora', 'Creativa, elegante, amigable o extrovertida', 'Abierta o de aceptación', 'Evaluativa o reservada']],
  ['Mi conversación se enfoca en…', ['Ir al punto o al grano', 'Historias acerca de mí o de otros', 'Cómo hacer las cosas o en las relaciones', 'Hechos, información y datos']],
];
const practiceErq = [
  'Para sentir más alegría, puedo dirigir mi atención a otro tema.',
  'Suelo reservarme lo que estoy sintiendo.',
  'Para aliviar el malestar, procuro pensar en algo distinto.',
  'A veces cuido que mi entusiasmo pase desapercibido.',
  'Ante la presión, busco una lectura de lo ocurrido que me ayude a serenarme.',
  'Manejo lo que siento procurando que no se note.',
  'Ver la misma situación desde otro ángulo me ayuda a disfrutarla más.',
  'Puedo influir en lo que siento al interpretar de otra forma lo que me sucede.',
  'Si algo me molesta, suelo procurar que los demás no lo adviertan.',
  'Para reducir el malestar, busco otra manera de entender la situación.',
];
const blockContexts = [
  'Piensa en cómo tiendes a presentarte e interactuar en el trabajo.',
  'Imagina tu espacio de trabajo habitual y qué te gusta tener cerca.',
  'Recuerda un proyecto reciente y dónde pusiste más atención.',
  'Piensa en cómo respondiste la última vez que alguien te hizo una solicitud.',
  'Recuerda cómo escuchaste en una conversación laboral reciente.',
  'Piensa en los temas que sueles traer a tus conversaciones informales.',
  'Recuerda cómo colaboras cuando trabajas con otras personas.',
  'Piensa en cómo tomaste una decisión reciente.',
  'Recuerda cómo organizas tu tiempo en una semana habitual.',
  'Piensa en el ritmo que mantienes durante un día de trabajo normal.',
  'Recuerda cómo suele sonar tu voz cuando hablas en una reunión.',
  'Piensa en los gestos que usas al explicar una idea o conversar.',
  'Piensa en cómo sueles vestirte para trabajar.',
  'Imagina cómo describirías tu manera de actuar a un colega.',
  'Recuerda qué tipo de información sueles compartir al conversar.',
];
const birds = [
  {code:'D', name:'Águila', label:'Dominancia', color:'#9d4240',
    behavior:'Hablar de forma directa, tomar la iniciativa y orientar la conversación hacia una decisión.',
    keep:'Ir al punto y aclarar qué decisión se necesita.',
    adjust:'Si decides muy rápido, haz una pausa y pregunta qué riesgo ve el equipo.',
    question:'En una decisión reciente, ¿qué aclaraste y quién faltaba por escuchar?'},
  {code:'I', name:'Loro', label:'Influencia', color:'#354e88',
    behavior:'Compartir ideas con entusiasmo, generar interés e invitar a participar.',
    keep:'Transmitir entusiasmo e invitar a otros a participar.',
    adjust:'Si quedan muchas ideas abiertas, cierra con un acuerdo, un responsable y una fecha.',
    question:'¿En qué reunión lograste que otros aportaran y cómo cerraste los acuerdos?'},
  {code:'S', name:'Paloma', label:'Solidez', color:'#24654d',
    behavior:'Escuchar con paciencia, cuidar la relación y dar continuidad a los acuerdos.',
    keep:'Escuchar y dar espacio para que el otro explique su perspectiva.',
    adjust:'Si postergas un desacuerdo, plantéalo a tiempo y menciona el hecho concreto que te preocupa.',
    question:'¿Cuándo te ayudó escuchar y cuándo necesitabas expresar antes tu punto de vista?'},
  {code:'C', name:'Búho', label:'Control', color:'#835019',
    behavior:'Comprobar datos, aclarar criterios y cuidar los detalles que afectan la decisión.',
    keep:'Revisar datos y explicar el criterio detrás de una decisión.',
    adjust:'Si el detalle retrasa el acuerdo, define qué información es indispensable y cuándo van a decidir.',
    question:'¿Qué dato cambió tu decisión y qué detalle podía esperar?'},
];
const combinations = {
  DI: {
    behavior:'Puedes empezar por la decisión y sumar a otros con energía para llevarla a cabo.',
    keep:'Explica en una frase qué necesitan decidir y por qué importa.',
    adjust:'Antes de cerrar, pide una objeción y confirma quién hará qué y para cuándo.',
  },
  DS: {
    behavior:'Puedes marcar el rumbo y sostenerlo escuchando a quienes van a ejecutar el acuerdo.',
    keep:'Define un paso concreto y ofrece apoyo para cumplirlo.',
    adjust:'Si alguien tarda en sumarse, pregunta qué necesita para comprometerse con el acuerdo.',
  },
  DC: {
    behavior:'Puedes impulsar una decisión y respaldarla con criterios y datos.',
    keep:'Presenta la decisión que propones y los datos que la sustentan.',
    adjust:'Separa los datos indispensables de los que pueden esperar y fija una fecha para decidir.',
  },
  ID: {
    behavior:'Puedes abrir con una idea que entusiasme y encaminar la conversación hacia una decisión.',
    keep:'Invita al equipo a aportar y relaciona sus ideas con el objetivo.',
    adjust:'Cuando aparezcan varias propuestas, pide elegir una y registra el compromiso.',
  },
  IS: {
    behavior:'Puedes acercarte con entusiasmo y sostener la participación con escucha.',
    keep:'Haz espacio para que alguien que aún no ha hablado pueda aportar.',
    adjust:'Si todos parecen estar de acuerdo, pregunta qué inquietud falta y define el siguiente paso.',
  },
  IC: {
    behavior:'Puedes explicar una idea de forma atractiva y dar sustento con hechos.',
    keep:'Conecta la propuesta con una necesidad del equipo y usa un dato para ilustrarla.',
    adjust:'Antes de prometer un resultado, comprueba qué evidencia lo respalda.',
  },
  SD: {
    behavior:'Puedes escuchar primero y luego ayudar a dar un paso firme.',
    keep:'Resume lo que entendiste y plantea una acción concreta.',
    adjust:'Si el desacuerdo persiste, expresa qué necesitas y pon una fecha para resolverlo.',
  },
  SI: {
    behavior:'Puedes crear confianza con escucha y abrir espacio para que participen más personas.',
    keep:'Verifica que entendiste la preocupación y luego invita al grupo a aportar.',
    adjust:'Si surge un tema difícil, nómbralo y acuerda cómo abordarlo.',
  },
  SC: {
    behavior:'Puedes acompañar a otros con paciencia y dar seguimiento con orden.',
    keep:'Comprueba que todos entiendan el paso siguiente y deja el acuerdo por escrito.',
    adjust:'Si están esperando revisar cada detalle, acuerda qué se puede empezar hoy.',
  },
  CD: {
    behavior:'Puedes revisar criterios primero y después concretar la decisión.',
    keep:'Define qué condiciones debe cumplir la opción elegida.',
    adjust:'Comparte pronto tu recomendación y explica qué falta por confirmar.',
  },
  CI: {
    behavior:'Puedes partir de los hechos y usar una explicación cercana para que otros los comprendan.',
    keep:'Presenta un dato importante con un ejemplo que el equipo reconozca.',
    adjust:'Pregunta qué entendió la otra persona antes de entrar en más detalles.',
  },
  CS: {
    behavior:'Puedes establecer un proceso claro y acompañar a las personas para que lo apliquen.',
    keep:'Define un criterio claro y comprueba si el equipo necesita apoyo.',
    adjust:'Si el plan se atasca, acuerda un cambio pequeño y una fecha para verificarlo.',
  },
};
const regulation = [
  {name:'Reevaluación', items:[1,3,5,7,8,10], color:'#235e50',
    readings:[
      ['Te identificas poco con cambiar la manera de interpretar una situación para manejar lo que sientes.',
        'Sigue usando las formas que te ayudan a responder con calma, como darte tiempo para ordenar lo que sientes.',
        'Cuando te resulte útil, prueba preguntar qué otra explicación podría tener lo que pasó.'],
      ['Tu acuerdo con cambiar la manera de interpretar una situación está en un punto intermedio.',
        'Recuerda una situación en la que mirar lo ocurrido desde otro ángulo te ayudó a responder mejor.',
        'Cuando una conversación te sorprenda, separa lo que observaste de lo que supusiste y confirma qué quiso decir la otra persona.'],
      ['Te reconoces en cambiar la manera de interpretar una situación para manejar lo que sientes.',
        'Si una crítica te permitió escuchar y descubrir qué podías mejorar, sigue buscando qué puedes aprender de ella.',
        'Si queda una inquietud, pregunta por un ejemplo concreto y qué esperaba la otra persona de ti.'],
    ]},
  {name:'Supresión expresiva', items:[2,4,6,9], color:'#662b50',
    readings:[
      ['Te identificas poco con contener lo que muestras cuando sientes una emoción.',
        'Si expresar tu inquietud con respeto ayudó a aclarar el asunto, conserva esa forma de comunicarla.',
        'Si la conversación se tensa, haz una pausa y retoma lo que te preocupa cuando puedas decirlo con claridad.'],
      ['Tu acuerdo con contener lo que muestras cuando sientes una emoción está en un punto intermedio.',
        'Identifica cuándo te sirvió hacer una pausa antes de mostrar tu reacción.',
        'Si dejaste una preocupación pendiente, acuerda un momento para decir qué pasó y qué necesitas.'],
      ['Te reconoces en contener lo que muestras cuando sientes una emoción.',
        'Si esperar te ayudó a cuidar el momento de la conversación, conserva esa pausa.',
        'Si la otra persona necesita saber qué te preocupa, retoma el tema y formula una petición concreta.'],
    ]},
];
const references = [
  {
    title:'Adaptación laboral', values:[81,75,12,12],
    scope:'Cómo la persona ajusta su manera de actuar a las expectativas y demandas del trabajo.',
    meaning:'Águila 81 y Loro 75 destacan. En este caso, la persona parece responder a las demandas del trabajo tomando la iniciativa y animando a otros a participar. Paloma y Búho empatan en 12. Las conductas de escucha pausada y revisión de detalles quedan menos destacadas en esta vista.',
    question:'¿Qué te ayuda a avanzar con rapidez sin dejar por fuera una opinión o un dato importante?',
  },
  {
    title:'Conducta bajo presión', values:[87,87,26,40],
    scope:'Cómo tiende a responder la persona ante el estrés, la urgencia o un desacuerdo.',
    meaning:'Águila y Loro empatan en 87. Bajo presión, en este caso se hacen más visibles la iniciativa y el esfuerzo por movilizar a otros. Búho sube de 12 a 40 y Paloma de 12 a 26 respecto a la adaptación laboral. La revisión de datos y la escucha ganan peso en esta vista.',
    question:'Con poco tiempo para decidir, ¿qué pregunta puedes hacer y qué dato necesitas confirmar?',
  },
  {
    title:'Imagen propia', values:[76,81,20,31],
    scope:'Cómo la persona se describe a sí misma y qué formas de actuar reconoce como habituales.',
    meaning:'Loro 81 es el puntaje más alto, seguido de Águila 76. En este caso, la persona parece reconocerse primero en conectar con otros y expresar ideas, y también en tomar la iniciativa. Búho 31 y Paloma 20 tienen menos peso en esta descripción de sí misma.',
    question:'¿Qué ejemplo reciente muestra esa forma de comunicarte y qué observaron los demás?',
  },
];
const stages = ['disc','erq','results','plan'];
const levelLabels = ['Necesita apoyo para empezar','Lo hace con ayuda o recordatorios','Lo hace por su cuenta','Lo hace por su cuenta y con constancia'];
const form = byId('plan-form');
const numberFormat = new Intl.NumberFormat('es-CO', {maximumFractionDigits:1});
const dateFormat = new Intl.DateTimeFormat('es-CO', {day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
let state = newState();
let pendingRestart;
let readOnly = false;
let currentStage = 'disc';
let saveProgress = () => {};
function newState(kind = 'personal') {
  return {kind, disc:blocks.map(() => [null,null,null,null]), erq:practiceErq.map(() => null), discIndex:0, erqIndex:0, published:false};
}
function node(tag, text, className) {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  if (className) element.className = className;
  return element;
}
function add(parent, tag, text, className) {
  const element = node(tag, text, className);
  parent.append(element);
  return element;
}
function navButton(parent, label, stage) {
  const button = add(parent, 'button', label, 'button stack');
  button.type = 'button';
  button.dataset.go = stage;
}
function formatDateAfter(date, delta = 45) {
  if (!date) return '';
  const day = new Date(date + 'T00:00:00Z');
  if (Number.isNaN(day.getTime())) return '';
  day.setUTCDate(day.getUTCDate() + delta);
  return dateFormat.format(day);
}
function localDate() {
  const day = new Date();
  return [day.getFullYear(), String(day.getMonth() + 1).padStart(2,'0'), String(day.getDate()).padStart(2,'0')].join('-');
}
function initialize(kind, focus = 'heading') {
  state = newState(kind);
  form.reset();
  form.elements.date.value = kind === 'practice' ? '' : localDate();
  document.querySelectorAll('[data-pdf-status]').forEach(status => status.textContent = '');
  if (kind === 'sample') {
    const pattern = [[4,3,2,1],[3,2,1,4],[2,3,4,1]];
    state.disc = blocks.map((_, index) => [...pattern[index % pattern.length]]);
    state.erq = [5,3,5,3,5,3,5,5,3,5];
    const example = {
      competence:'Comunicación', startLevel:'2', goalLevel:'3', owner:'Coachee · Caso de ejemplo',
      keepDoing:'Explico desde el inicio qué decisión debemos tomar.',
      improve:'Al cerrar una reunión, necesito comprobar que todos entendieron el acuerdo y saben qué les corresponde.',
      baseline:'En 1 de las últimas 4 reuniones confirmé el acuerdo, el responsable y la fecha. Lo hice cuando un colega me lo recordó.',
      behavior:'Al cerrar una reunión, confirmar por mi cuenta qué se acordó, quién se encarga y para cuándo.',
      evidence:'Revisar que el acuerdo, el responsable y la fecha queden registrados en las actas de al menos 4 de las próximas 5 reuniones.',
    };
    for (const [name, value] of Object.entries(example)) form.elements[name].value = value;
  }
  byId('mode').textContent = {
    sample:'Modo exploración · Caso de ejemplo editable',
    practice:'Modo exploración · Recorre las etapas libremente',
    personal:'Modo sesión · Tus respuestas',
  }[kind];
  byId('sample').hidden = kind !== 'practice';
  byId('explore').textContent = kind === 'sample' ? 'Explorar en blanco' : 'Explorar herramienta';
  byId('demo-nav').hidden = false;
  openStage(kind === 'sample' ? 'results' : 'disc',focus);
}
function configureNavigation() {
  const origin = initialParameters.get('origen');
  const back = byId('executive-back');
  if (origin === 'coach') {
    back.href = '/coach?tipo=ejecutivo';
    back.textContent = 'Volver al panel del coach';
  } else if (origin === 'sesion') {
    const session = new URL('/sesion-ejecutiva',location.origin);
    if (initialParameters.get('coach') === '1') session.searchParams.set('origen','coach');
    if (initialParameters.get('desde-explorador') === '1') session.searchParams.set('explorar','1');
    back.href = session.href;
    back.textContent = 'Volver a Conversaciones de liderazgo';
  }
  const explore = new URL(location.href);
  explore.searchParams.set('explorar','1');
  explore.searchParams.delete('ejemplo');
  byId('explore').href = explore.href;
}
function askRestart(description, action) {
  pendingRestart = action;
  byId('restart-description').textContent = description;
  byId('restart-dialog').showModal();
}
function start(kind) {
  const active = !byId('demo-nav').hidden;
  if (active && kind === state.kind) { openStage(kind === 'sample' ? 'results' : 'disc'); return; }
  const filled = state.disc.some(row => row.some(value => value !== null)) || state.erq.some(value => value !== null) ||
    ['competence','baseline','behavior','evidence','owner','startLevel','goalLevel','followLevel','keepDoing','improve'].some(name => form.elements[name].value);
  if (active && filled) {
    askRestart('Si cambias de recorrido, se reemplazarán las respuestas y el plan de esta pestaña.', () => initialize(kind));
  } else initialize(kind);
}
byId('restart-dialog').addEventListener('close', event => {
  if (event.target.returnValue === 'confirm') pendingRestart?.();
  pendingRestart = undefined;
});
function openStage(stage, focus = 'heading') {
  currentStage = stage;
  for (const name of stages) {
    const active = name === stage;
    byId(name).hidden = !active;
    const tab = byId('tab-' + name);
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
  }
  if (stage === 'disc') renderDisc();
  if (stage === 'erq') renderErq();
  if (stage === 'results') renderResults();
  if (stage === 'plan') renderPlan(byId('plan-report'));
  if (readOnly) {
    byId('erq-options').querySelectorAll('input').forEach(input => input.disabled = true);
    byId('erq-jump').disabled = false;
  } else saveProgress();
  if (!focus) return;
  if (focus === 'tab') byId('tab-' + stage).focus();
  else {
    byId(stage).querySelector('h2').focus({preventScroll:true});
    byId('demo-nav').scrollIntoView({block:'start'});
  }
}
function fillSelect(select, count) {
  for (let index = 1; index <= count; index++) select.add(new Option(String(index), String(index - 1)));
}
function completeDisc(row) {
  return row.every(value => Number.isInteger(value) && value >= 1 && value <= 4) && new Set(row).size === 4;
}
function discScores() {
  if (!state.disc.every(completeDisc)) return null;
  return birds.map((_, index) => state.disc.reduce((total, row) => total + row[index], 0));
}
function erqScores() {
  if (state.erq.some(value => value === null)) return null;
  return regulation.map(scale => scale.items.reduce((total, item) => total + state.erq[item - 1], 0));
}
function rankedBirds(values) {
  return birds.map((bird,index) => ({...bird,score:values[index]})).sort((a,b) => b.score - a.score);
}
function topPreferences(values) {
  const ranked = rankedBirds(values);
  const highest = ranked[0].score;
  const leaders = ranked.filter(bird => bird.score === highest);
  const next = ranked.find(bird => bird.score < highest)?.score;
  return {leaders, seconds:ranked.filter(bird => bird.score === next)};
}
function birdPosition(value, values) {
  const ahead = values.filter(score => score > value).length;
  const tied = values.filter(score => score === value).length > 1;
  if (ahead === 0) return tied ? 'Empate en el puntaje más alto' : 'Puntaje más alto de tu gráfica';
  if (value === Math.min(...values)) return tied ? 'Empate en el puntaje más bajo' : 'Puntaje más bajo de tu gráfica';
  return tied ? 'Comparte posición con otra ave' : 'Posición ' + (ahead + 1) + ' de 4';
}
function erqReading(average, scale) {
  const index = average <= 3 ? 0 : average >= 5 ? 2 : 1;
  const [behavior,keep,adjust] = scale.readings[index];
  return {behavior,keep,adjust};
}
function renderDisc(focusQuestion = false) {
  const i = state.discIndex;
  const [question, options] = blocks[i];
  const row = state.disc[i];
  byId('disc-counter').textContent = state.disc.filter(completeDisc).length + ' de 15 completos';
  byId('disc-question').textContent = 'Bloque ' + (i + 1) + ' · ' + question;
  byId('disc-context').textContent = blockContexts[i];
  byId('disc-jump').value = i;
  byId('disc-back').disabled = i === 0;
  byId('disc-next').textContent = i === blocks.length - 1 ? 'Continuar a regulación emocional' : 'Siguiente';
  byId('disc-status').textContent = completeDisc(row) ? 'Bloque completo.' : '';
  const root = byId('disc-options');
  root.replaceChildren(...options.map((text, index) => {
    const label = node('label', undefined, 'choice');
    add(label, 'span', text);
    const select = add(label, 'select');
    select.disabled = readOnly;
    select.add(new Option('Elegir',''));
    for (const value of [4,3,2,1]) select.add(new Option(value,value));
    select.value = row[index] ?? '';
    select.addEventListener('change', () => {
      const value = Number(select.value) || null;
      const duplicate = value === null ? -1 : row.indexOf(value);
      if (duplicate >= 0 && duplicate !== index) {
        row[duplicate] = null;
        root.querySelectorAll('select')[duplicate].value = '';
      }
      row[index] = value;
      byId('disc-counter').textContent = state.disc.filter(completeDisc).length + ' de 15 completos';
      byId('disc-status').textContent = duplicate >= 0 && duplicate !== index ? 'Ese número pasó a la opción que acabas de elegir. Completa la opción pendiente.' :
        completeDisc(row) ? 'Bloque completo.' : '';
    });
    return label;
  }));
  if (focusQuestion) root.querySelector('select').focus();
}
function discMove(delta) { state.discIndex += delta; renderDisc(true); saveProgress(); }
byId('disc-next').addEventListener('click', () => {
  if (state.kind === 'personal' && !completeDisc(state.disc[state.discIndex])) {
    byId('disc-status').textContent = 'Asigna los cuatro números antes de seguir.';
    return;
  }
  if (state.discIndex < blocks.length - 1) { discMove(1); return; }
  const incomplete = state.disc.findIndex(row => !completeDisc(row));
  if (state.kind === 'personal' && incomplete >= 0) {
    state.discIndex = incomplete;
    renderDisc(true);
    byId('disc-status').textContent = 'Te llevamos al primer bloque pendiente.';
    return;
  }
  openStage('erq');
});
byId('disc-back').addEventListener('click', () => discMove(-1));
byId('disc-jump').addEventListener('change', event => { state.discIndex = Number(event.target.value); renderDisc(); saveProgress(); });
function renderErq(focusQuestion = false) {
  const i = state.erqIndex;
  byId('erq-counter').textContent = state.erq.filter(value => value !== null).length + ' de 10 respondidas';
  byId('erq-question').textContent = 'Pregunta ' + (i + 1) + ' · ' + (state.published ? 'Consulta el ítem en el PDF' : practiceErq[i]);
  byId('erq-instructions').textContent = state.published ? 'Lee en el PDF el ítem que corresponde al número en pantalla. Marca aquí cuánto estás de acuerdo.' :
    'Responde según cómo sueles manejar tus emociones. Marca cuánto estás de acuerdo con cada enunciado de práctica.';
  byId('erq-mode').textContent = state.published ? 'Volver a los enunciados de práctica' : 'Usar los ítems del PDF';
  byId('erq-jump').value = i;
  byId('erq-back').textContent = i === 0 ? 'Volver a comunicación' : 'Atrás';
  byId('erq-next').textContent = i === practiceErq.length - 1 ? 'Ver resultados' : 'Siguiente';
  byId('erq-status').textContent = '';
  const root = byId('erq-options');
  root.replaceChildren(...Array.from({length:7}, (_, index) => {
    const value = index + 1;
    const label = node('label');
    const input = add(label, 'input');
    input.type = 'radio';
    input.name = 'agreement';
    input.value = value;
    input.checked = state.erq[i] === value;
    add(label, 'span', value);
    input.addEventListener('change', () => {
      state.erq[i] = value;
      byId('erq-counter').textContent = state.erq.filter(entry => entry !== null).length + ' de 10 respondidas';
      byId('erq-status').textContent = '';
    });
    return label;
  }));
  if (readOnly) root.querySelectorAll('input').forEach(input => input.disabled = true);
  if (focusQuestion) (root.querySelector('input:checked') ?? root.querySelector('input')).focus();
}
byId('erq-mode').addEventListener('click', () => {
  const change = () => {
    if (readOnly) return;
    state.erq.fill(null);
    state.published = !state.published;
    state.erqIndex = 0;
    renderErq(true);
    saveProgress();
  };
  if (state.erq.some(value => value !== null)) {
    askRestart('Se borrarán solo las respuestas de regulación emocional para mantener un mismo formulario.', change);
  } else change();
});
byId('erq-next').addEventListener('click', () => {
  if (state.kind === 'personal' && state.erq[state.erqIndex] === null) {
    byId('erq-status').textContent = 'Elige un número del 1 al 7 antes de seguir.';
    return;
  }
  if (state.erqIndex < practiceErq.length - 1) { state.erqIndex++; renderErq(true); saveProgress(); return; }
  const incomplete = state.erq.indexOf(null);
  if (state.kind === 'personal' && incomplete >= 0) {
    state.erqIndex = incomplete;
    renderErq(true);
    byId('erq-status').textContent = 'Te llevamos a la primera pregunta pendiente.';
    return;
  }
  openStage('results');
});
byId('erq-back').addEventListener('click', () => {
  if (state.erqIndex === 0) { openStage('disc'); return; }
  state.erqIndex--;
  renderErq(true);
  saveProgress();
});
byId('erq-jump').addEventListener('change', event => { state.erqIndex = Number(event.target.value); renderErq(); });
const svgNS = 'http://www.w3.org/2000/svg';
function chart(parent, values, min, max, {sample = false} = {}) {
  const box = add(parent, 'div', undefined, 'chart');
  const plot = add(box, 'div', undefined, 'plot');
  const xs = [12.5,37.5,62.5,87.5];
  const y = value => (max - value) * 100 / (max - min);
  for (const tick of sample ? [100,75,50,25,1] : [60,45,30,15]) {
    const line = add(plot, 'div', undefined, 'tick');
    line.style.setProperty('--y', y(tick) + '%');
    add(line, 'span', tick);
  }
  const svg = document.createElementNS(svgNS,'svg');
  svg.setAttribute('viewBox','0 0 100 100');
  svg.setAttribute('preserveAspectRatio','none');
  svg.setAttribute('aria-hidden','true');
  const line = document.createElementNS(svgNS,'polyline');
  line.setAttribute('points',values.map((value,index) => xs[index] + ',' + y(value)).join(' '));
  line.setAttribute('fill','none');
  line.setAttribute('stroke','#755374');
  line.setAttribute('stroke-width','2.4');
  line.setAttribute('vector-effect','non-scaling-stroke');
  svg.append(line);
  plot.append(svg);
  const labels = add(box, 'div', undefined, 'chart-labels');
  let readout;
  if (!sample) {
    readout = add(parent, 'div', undefined, 'readout');
    readout.setAttribute('aria-live','polite');
  }
  const points = birds.map((bird, index) => {
    const point = add(plot, readout ? 'button' : 'span', values[index], 'dot');
    point.style.setProperty('--color', bird.color);
    point.style.left = xs[index] + '%';
    point.style.top = y(values[index]) + '%';
    point.setAttribute('aria-label', bird.name + ', ' + values[index] + ' puntos');
    const axisLabel = add(labels, 'span', bird.name);
    if (!sample) add(axisLabel, 'small', bird.label);
    if (readout) {
      point.type = 'button';
      point.setAttribute('aria-pressed','false');
      point.addEventListener('click', () => describe(index));
    }
    return point;
  });
  function describe(index) {
    points.forEach((point, candidate) => point.setAttribute('aria-pressed', String(candidate === index)));
    const bird = birds[index];
    readout.replaceChildren(
      node('strong', bird.name + ' · ' + bird.code + ' · ' + values[index] + ' puntos'),
      node('p', birdPosition(values[index], values),'rank-position')
    );
    appendReading(readout,bird);
    add(readout,'p',bird.question,'stack');
  }
  if (readout) describe(values.indexOf(Math.max(...values)));
}
function addBar(parent, label, score, ratio, color, description) {
  const band = add(parent, 'div');
  const head = add(band, 'div', undefined, 'metric-head');
  add(head, 'strong', label);
  add(head, 'span', score);
  const rail = add(band, 'div', undefined, 'rail');
  rail.setAttribute('aria-hidden','true');
  const fill = add(rail, 'span');
  fill.style.setProperty('--fill', ratio * 100 + '%');
  fill.style.setProperty('--color',color);
  if (description) add(band, 'p', description, 'fine');
}
function appendReading(root, {behavior, keep, adjust}) {
  add(root,'p',behavior,'fine');
  const cues = add(root,'dl',undefined,'cue-list');
  for (const [label,text] of [['Qué puedes seguir haciendo',keep],['Qué puedes ajustar',adjust]]) {
    const cue = add(cues,'div');
    add(cue,'dt',label);
    add(cue,'dd',text);
  }
}
function pairName(code) {
  return [...code].map(letter => birds.find(bird => bird.code === letter).name).join(' + ');
}
function scoredNames(group) {
  return group.map(bird => bird.name + ' ' + bird.score).join(' · ');
}
function combinationSummary({leaders, seconds}) {
  if (leaders.length > 1) {
    return {
      title:'Empate en el puntaje más alto', scores:scoredNames(leaders),
      explanation:'Las opciones de estas aves sumaron lo mismo. Explora las conductas de cada una y busca cuándo las combinas en tu trabajo.',
    };
  }
  const primary = leaders[0];
  if (seconds.length > 1) {
    return {
      title:primary.name + ' destaca · empate en el segundo lugar',
      scores:'Puntaje más alto · ' + scoredNames(leaders) + '\nSegundo puntaje compartido · ' + scoredNames(seconds),
      explanation:'Según la situación, puedes explorar ' + seconds.map(second => pairName(primary.code + second.code)).join(' o ') + '.',
    };
  }
  const second = seconds[0];
  const code = primary.code + second.code;
  return {
    code, title:pairName(code) + ' · Tus dos puntajes más altos',
    scores:scoredNames([primary,second]) + ' · Diferencia de ' + (primary.score - second.score) + ' puntos.',
    reading:combinations[code],
  };
}
function renderCombination(root, values) {
  const summary = combinationSummary(topPreferences(values));
  const box = add(root,'div',undefined,'result-card');
  add(box,'h4',summary.title);
  add(box,'p',summary.scores,'fine');
  if (summary.reading) appendReading(box,summary.reading);
  else add(box,'p',summary.explanation,'fine stack');
  return summary.code;
}
function renderCombinationExplorer(root, initialCode = 'DI') {
  const guide = add(root,'details',undefined,'aux');
  add(guide,'summary','Explorar las 12 combinaciones posibles de dos aves');
  add(guide,'p','El orden va del puntaje que queda primero al que queda segundo. Estas lecturas son ejemplos para conversar sobre cómo se pueden combinar las dos conductas.','fine');
  const label = add(guide,'label','Elige una combinación','pair-picker');
  const picker = add(label,'select');
  for (const code of Object.keys(combinations)) picker.add(new Option(pairName(code),code));
  picker.value = initialCode;
  const reading = add(guide,'div',undefined,'result-card');
  reading.setAttribute('aria-live','polite');
  const update = () => {
    reading.replaceChildren(node('h4',pairName(picker.value)));
    appendReading(reading,combinations[picker.value]);
  };
  picker.addEventListener('change',update);
  update();
}
function scoreBreakdown(values) {
  return birds.map((bird,index) => [
    bird.name,...[4,3,2,1].map(rank => state.disc.filter(block => block[index] === rank).length),values[index],
  ]);
}
function renderScoreBreakdown(root, values) {
  const group = add(root,'details',undefined,'aux');
  add(group,'summary','Cómo se calcularon los puntos');
  add(group,'p','La tabla cuenta cuántas veces asignaste 4, 3, 2 o 1 a cada ave. El total suma esos valores en los 15 bloques. Cada ave puede sumar de 15 a 60 y los cuatro puntajes suman 150.','fine');
  const table = add(add(group,'div',undefined,'calc-wrap'),'table',undefined,'calc-table');
  const header = add(add(table,'thead'),'tr');
  for (const title of ['Ave','Veces con 4','Con 3','Con 2','Con 1','Puntos']) add(header,'th',title).scope = 'col';
  const body = add(table,'tbody');
  for (const [name,...numbers] of scoreBreakdown(values)) {
    const row = add(body,'tr');
    add(row,'th',name).scope = 'row';
    for (const number of numbers) add(row,'td',number);
  }
}
function renderCommunication(root) {
  root.replaceChildren(node('h3','Tu gráfica de comunicación'));
  const values = discScores();
  if (!values) {
    add(root,'p','Completa los 15 bloques para ver tus cuatro puntajes.', 'intro');
    navButton(root,'Completar comunicación','disc');
    renderCombinationExplorer(root);
    return;
  }
  add(root,'p','Cada punto muestra cuántos puntos sumaste para las opciones de esa ave. Un puntaje más bajo indica que esas opciones tuvieron menos prioridad en tus respuestas.', 'intro');
  add(root,'p','Toca un punto para leer qué conducta representa, cuándo puede ayudarte y qué podrías ajustar.','fine stack');
  chart(root,values,15,60);
  const activeCode = renderCombination(root,values);
  renderCombinationExplorer(root,activeCode || 'DI');
  renderScoreBreakdown(root,values);
}
function regulationResult(scale, sum) {
  const average = sum / scale.items.length;
  return {
    average, label:numberFormat.format(average) + '/7 · ' + sum + '/' + (scale.items.length * 7) + ' puntos',
    reading:erqReading(average,scale),
  };
}
function renderRegulation(root) {
  root.replaceChildren(node('h3','Regulación emocional'));
  const values = erqScores();
  if (!values) {
    add(root,'p','Las dos barras aparecen cuando completes las 10 respuestas.', 'intro');
    navButton(root,'Completar regulación emocional','erq');
    return;
  }
  add(root,'p',state.published ? 'Resultado con el formulario publicado del ERQ.' :
    'Resultado de práctica con la clave del ERQ.', 'intro');
  const bars = add(root,'div',undefined,'metrics');
  regulation.forEach((scale,index) => {
    const result = regulationResult(scale,values[index]);
    const card = add(bars,'div',undefined,'result-card');
    addBar(card,scale.name,result.label,result.average / 7,scale.color);
    appendReading(card,result.reading);
  });
  add(root,'p','Las barras usan tu promedio de 1 a 7. De 1 a 3, las respuestas reflejan menor acuerdo con esa estrategia. Entre 3 y 5, reflejan un punto intermedio. De 5 a 7, reflejan mayor acuerdo. Usa una situación real para decidir qué te sirvió.', 'fine aux');
}
function competencyNotes({baseline, behavior, evidence}) {
  return [
    ['Qué haces hoy',baseline.trim()],
    ['Qué quieres lograr',behavior.trim()],
    ['Cómo lo comprobarás',evidence.trim()],
  ];
}
function competenceLevels({startLevel, goalLevel, followLevel}) {
  return [['Nivel de hoy',startLevel,'#662b50'],['Nivel esperado',goalLevel,'#235e50'],['Nivel observado al día 45',followLevel,'#354e88']]
    .filter(([,value]) => value);
}
function renderCompetenceLevels(root, plan) {
  const levels = competenceLevels(plan);
  if (levels.length === 0) return;
  const readings = add(root,'details',undefined,'aux');
  add(readings,'summary','Escala opcional de seguimiento');
  add(readings,'p','Estos niveles se acuerdan en sesión para la conducta elegida. Una persona puede necesitar un recordatorio hoy y practicar hasta hacerlo por su cuenta.', 'fine');
  const bars = add(readings,'div',undefined,'metrics');
  for (const [label,value,color] of levels) {
    addBar(bars,label,value + '/4 · ' + levelLabels[Number(value) - 1],Number(value) / 4,color);
  }
}
function renderCompetence(root) {
  root.replaceChildren(node('h3','De lo que haces hoy a tu meta'));
  const plan = Object.fromEntries(new FormData(form));
  const notes = competencyNotes(plan);
  add(root,'p',state.kind === 'sample' ? 'Caso de ejemplo. La conducta y la meta se acuerdan en la sesión de coaching.' :
    'En el plan, registra una conducta que observaste y acuerda con tu coach cómo vas a practicarla y revisar el avance.', 'intro');
  if (plan.competence) add(root,'p','Competencia elegida · ' + plan.competence,'fine stack');
  if (notes.some(([,value]) => value)) {
    const cards = add(root,'dl',undefined,'progress-cards');
    const emptyNotes = ['Anota un ejemplo reciente.', 'Describe qué harás la próxima vez.', 'Elige una evidencia para revisar el cambio.'];
    for (const [index,[label,value]] of notes.entries()) {
      const card = add(cards,'div');
      add(card,'dt',label);
      add(card,'dd',value || emptyNotes[index],value ? undefined : 'muted');
    }
  }
  navButton(root,'Abrir el plan','plan');
  renderCompetenceLevels(root,plan);
}
function renderResults() {
  byId('results-title').textContent = {
    sample:'Resultados del caso de ejemplo',
    practice:'Vista de resultados',
    personal:'Tus resultados',
  }[state.kind];
  byId('results-note').textContent = {
    sample:'Caso respondido de ejemplo. Explora un punto y las barras. Luego mira cómo una conducta útil y un ajuste pasan al plan.',
    practice:'Los puntajes aparecen al completar cada cuestionario. Puedes abrir el caso de ejemplo para ver un informe con resultados.',
    personal:'Empieza por los puntos y las dos barras de emociones. Luego anota una conducta que quieres mantener y una que quieres ajustar.',
  }[state.kind];
  renderCommunication(byId('disc-report'));
  renderRegulation(byId('erq-report'));
  renderCompetence(byId('competency-report'));
}
function planEntries(plan) {
  const {competence, owner, date, keepDoing, improve} = plan;
  return [
    ['Lo que quiero seguir haciendo',keepDoing.trim()],['Mi oportunidad de mejora',improve.trim()],
    ['Competencia',competence],...competencyNotes(plan),
    ['Responsable',owner.trim()],['Fecha de inicio',formatDateAfter(date, 0)],
    ['Revisión intermedia',formatDateAfter(date, 22)],['Revisión al día 45',formatDateAfter(date)],
  ].filter(([,value]) => value);
}
function renderPlan(root) {
  root.replaceChildren(node('h3','Resumen del plan'));
  const plan = Object.fromEntries(new FormData(form));
  const record = add(root,'dl');
  for (const [label,value] of planEntries(plan)) {
    const group = add(record,'div');
    add(group,'dt',label);
    add(group,'dd',value);
  }
  renderCompetenceLevels(root,plan);
}
function createPdfWriter(doc) {
  const margin = 17;
  const width = doc.internal.pageSize.getWidth() - 2 * margin;
  const bottom = doc.internal.pageSize.getHeight() - 19;
  const ink = '#33243b';
  const plum = '#662b50';
  const muted = '#655c68';
  let y = margin;
  function nextPage() {
    doc.addPage();
    y = margin;
  }
  function ensure(height) {
    if (y + height > bottom) nextPage();
  }
  function style(size, color = ink, bold = false) {
    doc.setFont('helvetica',bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    doc.setTextColor(color);
  }
  function text(value, {size = 10.5, color = ink, bold = false, after = 2} = {}) {
    const leading = size * .5;
    style(size,color,bold);
    const lines = doc.splitTextToSize(value,width);
    ensure(lines.length * leading + after);
    doc.text(lines,margin,y + leading * .7,{lineHeightFactor:1.42});
    y += lines.length * leading + after;
  }
  function title(value) {
    ensure(25);
    text(value,{size:19,color:plum,bold:true,after:4});
  }
  function heading(value) {
    ensure(18);
    text(value,{size:12,color:plum,bold:true,after:1.5});
  }
  function field(label,value) {
    ensure(14);
    text(label,{size:10,color:plum,bold:true,after:.7});
    text(value);
  }
  function reading({behavior,keep,adjust}) {
    text(behavior);
    field('Qué puedes seguir haciendo',keep);
    field('Qué puedes ajustar',adjust);
  }
  function drawPlot(values,{min,max,x,span,top,plotHeight,ticks,labelSize}) {
    const left = x + 10;
    const right = x + span - 2;
    const yAt = value => top + (max - value) / (max - min) * plotHeight;
    const xAt = index => left + (right - left) * (index + .5) / 4;
    style(8,muted);
    for (const tick of ticks) {
      doc.setDrawColor(tick === 50 ? '#ac8b9c' : '#dfd5db');
      doc.setLineWidth(.23);
      const level = yAt(tick);
      doc.line(left,level,right,level);
      doc.text(String(tick),left - 2,level + .9,{align:'right'});
    }
    doc.setDrawColor(plum);
    doc.setLineWidth(.55);
    for (let i = 0; i < 3; i++) doc.line(xAt(i),yAt(values[i]),xAt(i+1),yAt(values[i+1]));
    birds.forEach((bird,i) => {
      doc.setFillColor(bird.color);
      doc.circle(xAt(i),yAt(values[i]),1.35,'F');
      style(8,bird.color,true);
      doc.text(String(values[i]),xAt(i),yAt(values[i]) - 2.5,{align:'center'});
      style(labelSize,ink,true);
      doc.text(bird.name + ' · ' + bird.code,xAt(i),top + plotHeight + 5,{align:'center'});
    });
  }
  function plot(values,min,max) {
    ensure(62);
    drawPlot(values,{min,max,x:margin,span:width,top:y+6,plotHeight:40,ticks:[60,45,30,15],labelSize:8});
    y += 56;
  }
  function context(reference) {
    const chartWidth = width * .42;
    const textLeft = margin + chartWidth + 8;
    const textWidth = width - chartWidth - 8;
    const parts = [
      [reference.scope,false,2], [reference.meaning,false,2],
      ['Para conversar',true,.6], [reference.question,false,0],
    ].map(([value,bold,after]) => {
      style(10,bold ? plum : ink,bold);
      return {lines:doc.splitTextToSize(value,textWidth),bold,after};
    });
    const textHeight = parts.reduce((sum,part) => sum + part.lines.length * 5 + part.after,0);
    const blockHeight = Math.max(39,textHeight);
    ensure(blockHeight + 13);
    heading(reference.title);
    drawPlot(reference.values,{
      min:1,max:100,x:margin,span:chartWidth,top:y+4,plotHeight:28,ticks:[100,75,50,25,1],labelSize:7,
    });
    let lineY = y;
    for (const {lines,bold,after} of parts) {
      style(10,bold ? plum : ink,bold);
      doc.text(lines,textLeft,lineY + 3.5,{lineHeightFactor:1.42});
      lineY += lines.length * 5 + after;
    }
    y += blockHeight + 5;
  }
  function bar(ratio,color) {
    ensure(8);
    doc.setFillColor('#eee6e9');
    doc.roundedRect(margin,y,width,2.2,1,1,'F');
    doc.setFillColor(color);
    doc.roundedRect(margin,y,width * ratio,2.2,1,1,'F');
    y += 5;
  }
  function table(headers,rows) {
    ensure((rows.length + 2) * 6);
    const widths = [width * .25,...Array(5).fill(width * .15)];
    const row = (values, header) => {
      if (header) {
        doc.setFillColor('#f2e7ed');
        doc.rect(margin,y,width,6,'F');
      }
      style(9,ink,header);
      let x = margin;
      values.forEach((value,index) => {
        doc.text(String(value),x + 2,y + 4);
        x += widths[index];
      });
      y += 6;
    };
    row(headers,true);
    for (const values of rows) row(values,false);
    y += 3;
  }
  function fieldRows(entries) {
    const labelWidth = 47;
    for (const [label,value] of entries) {
      style(10,plum,true);
      const labels = doc.splitTextToSize(label,labelWidth - 5);
      style(10);
      const lines = doc.splitTextToSize(value,width - labelWidth);
      const height = Math.max(lines.length,labels.length) * 5 + 2.5;
      ensure(height);
      style(10,plum,true);
      doc.text(labels,margin,y + 3.5,{lineHeightFactor:1.42});
      style(10);
      doc.text(lines,margin + labelWidth,y + 3.5,{lineHeightFactor:1.42});
      y += height;
    }
  }
  function finish() {
    const count = doc.getNumberOfPages();
    for (let p = 1; p <= count; p++) {
      doc.setPage(p);
      doc.setDrawColor('#dfd5db');
      doc.setLineWidth(.25);
      doc.line(margin,bottom + 4,margin + width,bottom + 4);
      style(8,muted);
      doc.text('Coaching Paola · Coaching Ejecutivo',margin,bottom + 9);
      doc.text(p + ' / ' + count,margin + width,bottom + 9,{align:'right'});
    }
  }
  return {text,title,heading,field,fieldRows,reading,plot,context,bar,table,ensure,nextPage,finish};
}
function buildReportPdf(Pdf, plan) {
  const doc = new Pdf({orientation:'portrait',unit:'mm',format:'a4',compress:true});
  doc.setProperties({title:'Informe de Coaching Ejecutivo',author:'Coaching Paola'});
  const out = createPdfWriter(doc);
  const communication = discScores();
  const emotional = erqScores();
  out.text('COACHING PAOLA',{size:9,color:'#662b50',bold:true});
  out.title('Informe de Coaching Ejecutivo');
  out.text({
    sample:'Recorrido con respuestas de ejemplo',
    practice:'Recorrido de exploración',
    personal:'Resultados y plan de la sesión',
  }[state.kind]);
  out.heading('Comunicación en el trabajo · Alza el Vuelo');
  if (communication) {
    out.plot(communication,15,60);
    const summary = combinationSummary(topPreferences(communication));
    out.heading(summary.title);
    out.text(summary.scores);
    if (summary.reading) out.reading(summary.reading);
    else out.text(summary.explanation);
    out.heading('Cómo se calcularon los puntos');
    out.text('Se suman los puntajes asignados a cada ave en los 15 bloques. Cada ave obtiene entre 15 y 60 puntos. Los cuatro resultados suman 150.');
    out.table(['Ave','Veces con 4','Con 3','Con 2','Con 1','Puntos'],scoreBreakdown(communication));
    for (const bird of rankedBirds(communication)) {
      out.ensure(61);
      out.heading(bird.name + ' · ' + bird.score + ' puntos');
      out.text(birdPosition(bird.score,communication));
      out.reading(bird);
      out.field('Para conversar',bird.question);
    }
  } else out.text('Completa los 15 bloques para calcular los cuatro puntajes de comunicación.');
  if (emotional) out.ensure(85);
  out.heading('Regulación emocional · ERQ');
  if (emotional) {
    out.text(state.published ? 'Respuestas del formulario publicado.' : 'Respuestas de práctica con la clave del ERQ.');
    out.text('La longitud de cada barra corresponde al promedio de 1 a 7. Un promedio más alto expresa mayor acuerdo con la estrategia.');
    regulation.forEach((scale,index) => {
      const result = regulationResult(scale,emotional[index]);
      out.ensure(60);
      out.heading(scale.name + ' · ' + result.label);
      out.bar(result.average / 7,scale.color);
      out.reading(result.reading);
    });
  } else out.text('Completa las 10 respuestas para obtener las dos barras de regulación emocional.');
  out.heading('Reflexión y plan a 45 días');
  out.fieldRows(planEntries(plan));
  if (!plan.behavior.trim()) out.text('Pendiente acordar la conducta que vas a practicar.');
  out.fieldRows(competenceLevels(plan).map(([label,value]) => [label,value + '/4 · ' + levelLabels[Number(value) - 1]]));
  out.nextPage();
  out.title('Las tres gráficas por contexto');
  out.text('Caso de ejemplo independiente. Cada eje va de 1 a 100, con un punto medio de 50. Los puntajes de estas tres gráficas pertenecen al ejemplo.');
  for (const reference of references) out.context(reference);
  out.finish();
  return doc;
}
function downloadReport() {
  const statuses = document.querySelectorAll('[data-pdf-status]');
  try {
    const plan = Object.fromEntries(new FormData(form));
    buildReportPdf(window.jspdf.jsPDF,plan).save('Informe-Coaching-Ejecutivo.pdf');
    statuses.forEach(status => status.textContent = 'Informe generado. Revisa las descargas de tu navegador.');
  } catch (error) {
    console.error(error);
    statuses.forEach(status => status.textContent = 'No se pudo generar el informe. Vuelve a intentar la descarga.');
  }
}
function renderContextExamples() {
  for (const reference of references) {
    const card = add(byId('reference-charts'),'article',undefined,'ref-chart');
    add(card,'h3',reference.title);
    chart(card,reference.values,1,100,{sample:true});
    const copy = add(card,'div',undefined,'context-copy');
    add(copy,'p',reference.scope,'fine');
    const notes = add(copy,'dl',undefined,'cue-list');
    for (const [label,value] of [['Qué significan los puntajes',reference.meaning],['Para conversar',reference.question]]) {
      const row = add(notes,'div');
      add(row,'dt',label);
      add(row,'dd',value);
    }
  }
}
byId('sample').addEventListener('click', () => start('sample'));
byId('explore').addEventListener('click', event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  start('practice');
});
document.querySelectorAll('[data-download]').forEach(button => button.addEventListener('click',downloadReport));
form.addEventListener('submit', event => event.preventDefault());
form.addEventListener('input', () => renderPlan(byId('plan-report')));
document.querySelector('main').addEventListener('click', event => {
  const button = event.target.closest('button[data-stage],button[data-go]');
  if (button) openStage(button.dataset.stage ?? button.dataset.go);
});
document.querySelector('.tabs').addEventListener('keydown', event => {
  const index = stages.indexOf(event.target.dataset.stage);
  if (index < 0) return;
  const targets = {ArrowLeft:(index + stages.length - 1) % stages.length, ArrowRight:(index + 1) % stages.length, Home:0, End:stages.length - 1};
  if (!Object.hasOwn(targets,event.key)) return;
  event.preventDefault();
  openStage(stages[targets[event.key]],'tab');
});
fillSelect(byId('disc-jump'),blocks.length);
fillSelect(byId('erq-jump'),practiceErq.length);
for (const select of form.querySelectorAll('.level')) {
  select.add(new Option('Seleccionar',''));
  levelLabels.forEach((label,index) => select.add(new Option((index + 1) + ' · ' + label,index + 1)));
}
renderContextExamples();
configureNavigation();

function readSession() {
  const payload = { disc: state.disc, erq: state.erq, published: state.published,
    discIndex: state.discIndex, erqIndex: state.erqIndex, plan: Object.fromEntries(new FormData(form)) };
  return { name: byId('session-name').value.trim(), payload: structuredClone(payload), stage: currentStage };
}

function loadSession(record, mode, locked) {
  const exploring = mode === 'explore';
  readOnly = locked;
  byId('coach-exploration').hidden = !exploring;
  byId('session-name-label').hidden = exploring;
  byId('session-name').value = record?.name || '';
  byId('session-name').readOnly = readOnly;
  initialize(exploring ? 'practice' : 'personal', null);
  if (record?.payload) {
    const { plan, ...answers } = record.payload;
    state = { ...state, ...answers };
    for (const [name, value] of Object.entries(plan)) {
      const field = form.elements.namedItem(name);
      if (field) field.value = value;
    }
  }
  if (readOnly) {
    byId('mode').textContent = record?.submittedAt ? 'Resultado enviado al coach' : 'Avance de la sesión';
    for (const field of form.querySelectorAll('input, textarea')) field.readOnly = true;
    for (const select of form.querySelectorAll('select')) select.inert = true;
    byId('erq-mode').hidden = true;
  }
  openStage(readOnly ? 'results' : stages.includes(record?.stage) ? record.stage : 'disc', null);
}

saveProgress = await openIndividualSession('comunicacion-ejecutiva', {
  access: byId('session-access'), activity: byId('session-activity'), sync: byId('session-sync'),
  finalButton: byId('session-finish'), read: readSession, load: loadSession,
});
