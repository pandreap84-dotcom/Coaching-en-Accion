import { openIndividualSession } from './sesion-individual.js';
import { coachingPdfLibrary, coachingCreatePdfWriter } from './coaching-ui.js';

const get = id => document.getElementById(id);
const form = get('session-form');
const panels = [...form.querySelectorAll('[data-panel]')];
const stages = [...document.querySelectorAll('[data-stage]')];
const stageKeys = ['conversation', 'rehearsal', 'plan', 'closing'];
let readOnly = false;
let saveDraft = () => {};
const fields = {
  person: 'Nombre o iniciales',
  sessionDate: 'Fecha de la sesión',
  situation: 'Conversación elegida',
  behavior: 'Qué hice o dije',
  response: 'Respuesta observada',
  goal: 'Resultado deseado',
  rehearsal: 'Frase o acción ensayada',
  adjustment: 'Ajuste después del ensayo',
  practice: 'Conducta a practicar',
  baseline: 'Punto de partida',
  target: 'Meta a 45 días',
  evidence: 'Evidencia de la práctica',
  checkIn: 'Revisión intermedia',
  reviewDate: 'Revisión final',
  outcome: 'Resultado y próximo ajuste',
};
const example = {
  person: 'Caso de ejemplo',
  sessionDate: '2026-12-01',
  situation: 'En la reunión semanal de un proyecto necesitamos aclarar quién responde por cada entrega.',
  behavior: 'Compartí los pendientes y cerré la reunión dando por hecho que cada persona sabía qué le correspondía.',
  response: 'Al día siguiente, dos personas me preguntaron quién enviaría el informe y para cuándo.',
  goal: 'Que todos salgamos con el mismo acuerdo y sepamos quién hace cada tarea.',
  rehearsal: 'Antes de cerrar, ¿podemos confirmar quién se encarga del informe y en qué fecha lo tendremos?',
  adjustment: 'Dejar una pausa para que el equipo confirme el acuerdo en voz alta.',
  practice: 'Al finalizar cada reunión semanal, confirmaré el acuerdo, el responsable y la fecha.',
  baseline: '1 de las últimas 4 reuniones',
  target: 'Hacerlo en al menos 4 de 5 reuniones',
  evidence: 'Registraré en mi lista de seguimiento si confirmé los tres elementos en cada reunión.',
  checkIn: '2026-12-22',
  reviewDate: '2027-01-15',
  outcome: 'Confirmé los tres elementos en 4 de 5 reuniones. En la próxima, reservaré los últimos dos minutos para el cierre.',
};
const dateFormatter = new Intl.DateTimeFormat('es-CO', {
  day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
});
let current = 0;

function readFields() {
  return Object.entries(fields).flatMap(([name, label]) => {
    const input = form.elements.namedItem(name);
    const value = input.value.trim();
    return value ? [{ name, label, value, type: input.type }] : [];
  });
}

function renderSummary() {
  const summary = get('session-summary');
  const items = readFields();
  summary.replaceChildren();
  for (const { label, value, type } of items) {
    const card = document.createElement('div');
    const term = document.createElement('dt');
    const definition = document.createElement('dd');
    term.textContent = label;
    definition.textContent = type === 'date' ? dateFormatter.format(new Date(value + 'T00:00:00Z')) : value;
    card.append(term, definition);
    summary.append(card);
  }
  const empty = !items.length;
  get('empty-summary').hidden = !empty;
  get('print-report').hidden = empty;
  get('pdf-button').hidden = empty;
  get('print-button').hidden = empty;
  get('print-help').hidden = empty;
}

async function downloadExecutivePdf() {
  const items = readFields();
  if (!items.length) return;
  const Pdf = await coachingPdfLibrary();
  const w = coachingCreatePdfWriter(Pdf, 'Coaching Ejecutivo · Conversaciones de Liderazgo');
  const map = Object.fromEntries(items.map(i => [i.name, i.type === 'date' ? dateFormatter.format(new Date(i.value + 'T00:00:00Z')) : i.value]));
  w.coverHeader({
    title: 'Conversaciones de Liderazgo',
    subtitle: 'Síntesis de conversación real, ensayo de respuesta y plan de práctica a 45 días.',
    metaPairs: [
      ['Participante', map.person || '—'],
      ['Fecha de la sesión', map.sessionDate || '—'],
      ['Revisión intermedia', map.checkIn || '—'],
      ['Revisión final', map.reviewDate || '—'],
    ],
  });
  w.sectionHeader('1', 'Conversación y Ensayo', 'Análisis de la situación real y nueva respuesta ensayada.');
  w.drawCard({
    title: 'Conversación trabajada',
    badge: 'Paso 1',
    accent: w.colors.green,
    fill: w.colors.paper,
    lines: [
      { label: 'Situación elegida', value: map.situation || '—' },
      { label: 'Qué dije o hice', value: map.behavior || '—' },
      { label: 'Respuesta observada', value: map.response || '—' },
    ],
  });
  w.drawCard({
    title: 'Ensayo de nueva respuesta',
    badge: 'Paso 2',
    accent: w.colors.gold,
    fill: w.colors.sand,
    lines: [
      { label: 'Resultado deseado', value: map.goal || '—' },
      { label: 'Frase o acción ensayada', value: map.rehearsal || '—' },
      { label: 'Ajuste posterior', value: map.adjustment || '—' },
    ],
  });
  w.sectionHeader('2', 'Plan de Práctica a 45 Días', 'Conducta observable, metas y evidencia de seguimiento.');
  w.drawTable(
    ['Elemento del plan', 'Acuerdo'],
    [
      ['Conducta a practicar', map.practice || '—'],
      ['Punto de partida', map.baseline || '—'],
      ['Meta a 45 días', map.target || '—'],
      ['Evidencia de seguimiento', map.evidence || '—'],
      ['Resultado y próximo ajuste', map.outcome || '—'],
    ],
    [54, w.contentWidth - 54],
    ['left', 'left']
  );
  const slug = (map.person || 'sesion-ejecutiva').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  w.finish('Paola Andrea Peña · Conversaciones de Liderazgo').save((slug || 'sesion-ejecutiva') + '-conversaciones-liderazgo.pdf');
}

function showStage(index, moveFocus = true) {
  if (!Number.isInteger(index) || !panels[index]) return;
  current = index;
  stages.forEach((button, position) => {
    const active = position === index;
    const panel = panels[position];
    panel.hidden = !active;
    button.classList.toggle('active', active);
    if (active) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
  });
  get('previous-step').hidden = index === 0;
  get('next-step').hidden = index === panels.length - 1;
  if (index === panels.length - 1) renderSummary();
  get('session-actions').hidden = index !== panels.length - 1 || readOnly;
  if (moveFocus) panels[index].querySelector('h2').focus();
  saveDraft();
}

function load(record, mode, locked) {
  readOnly = locked;
  const exploring = mode === 'explore';
  get('coach-exploration').hidden = !exploring;
  if (exploring || mode === 'coach') {
    const back = get('return-link');
    back.textContent = 'Volver al panel del coach';
    back.href = '/coach?herramienta=sesion-ejecutiva';
  }
  if (exploring) {
    get('session-link').hidden = true;
    get('communication-link').href = '/comunicacion-ejecutiva?explorar=1&origen=coach';
    get('mode-description').textContent = 'Modo exploración. Recorre todos los pasos con un caso de ejemplo.';
    get('print-mode').hidden = false;
  }
  const values = exploring ? example : { ...record?.payload, person: record?.name };
  for (const name of Object.keys(fields)) {
    const input = form.elements.namedItem(name);
    input.value = values[name] || '';
    input.readOnly = readOnly;
  }
  const restored = stageKeys.indexOf(record?.stage);
  showStage(locked && record?.payload ? 3 : Math.max(0, restored), false);
  if (record?.submittedAt) get('mode-description').textContent = 'Resultado enviado al coach.';
  else if (mode === 'coach') get('mode-description').textContent = record?.payload ?
    'Avance de la sesión. La persona todavía puede completar sus respuestas.' : 'La sesión aún no tiene respuestas.';
}

function read() {
  const { person = '', ...payload } = Object.fromEntries(readFields().map(({ name, value }) => [name, value]));
  return { name: person, payload, stage: stageKeys[current] };
}

stages.forEach((button, index) => button.addEventListener('click', () => showStage(index)));
get('previous-step').addEventListener('click', () => showStage(current - 1));
get('next-step').addEventListener('click', () => showStage(current + 1));
form.addEventListener('submit', event => event.preventDefault());
get('print-button').addEventListener('click', () => window.print());
get('pdf-button').addEventListener('click', async event => {
  const btn = event.currentTarget;
  btn.disabled = true;
  try { await downloadExecutivePdf(); }
  finally { btn.disabled = false; }
});

saveDraft = await openIndividualSession('sesion-ejecutiva', {
  access: get('session-access'), activity: get('session-activity'), sync: get('session-sync'),
  finalButton: get('session-finish'), read, load,
});
