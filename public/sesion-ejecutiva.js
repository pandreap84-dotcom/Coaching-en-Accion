const get = id => document.getElementById(id);
const form = get('session-form');
const panels = [...form.querySelectorAll('[data-panel]')];
const stages = [...document.querySelectorAll('[data-stage]')];
const params = new URLSearchParams(location.search);
const exploring = params.get('explorar') === '1';
const fromCoach = params.get('origen') === 'coach';
const draftKey = 'coaching.ejecutivo.sesion';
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
const draftNote = get('draft-note');
let current = 0;

function draftUnavailable() {
  draftNote.textContent = 'Puedes trabajar en esta página. Guarda el PDF antes de recargarla o cerrarla.';
}

function readDraft() {
  try {
    return JSON.parse(sessionStorage.getItem(draftKey));
  } catch {
    draftUnavailable();
    return null;
  }
}

function readFields() {
  return Object.entries(fields).flatMap(([name, label]) => {
    const input = form.elements.namedItem(name);
    const value = input.value.trim();
    return value ? [{ name, label, value, type: input.type }] : [];
  });
}

function saveDraft() {
  if (exploring) return;
  const values = Object.fromEntries(readFields().map(({ name, value }) => [name, value]));
  try {
    sessionStorage.setItem(draftKey, JSON.stringify({ current, values }));
  } catch {
    draftUnavailable();
  }
  get('reset-session').hidden = !Object.keys(values).length;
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
  get('print-button').hidden = empty;
  get('print-help').hidden = empty;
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
  if (moveFocus) panels[index].querySelector('h2').focus();
  saveDraft();
}

function configureMode() {
  const communicationLink = new URL(get('communication-link').href);
  if (fromCoach) communicationLink.searchParams.set('coach', '1');
  if (exploring) {
    communicationLink.searchParams.set('explorar', '1');
    communicationLink.searchParams.set('desde-explorador', '1');
  }
  get('communication-link').href = communicationLink.href;

  if (fromCoach) {
    const back = get('return-link');
    back.textContent = 'Volver al panel del coach';
    back.href = '/coach?tipo=ejecutivo';
    get('session-link').href = '/sesion-ejecutiva?origen=coach';
    get('explorer-link').href = '/sesion-ejecutiva?explorar=1&origen=coach';
  }
  if (exploring) {
    const exploreLink = get('explorer-link');
    const workLink = get('session-link');
    exploreLink.setAttribute('aria-current', 'page');
    exploreLink.classList.add('primary');
    workLink.removeAttribute('aria-current');
    workLink.classList.remove('primary');
    get('mode-description').textContent = 'Modo exploración. Recorre todos los pasos con un caso de ejemplo. Puedes editarlo para practicar.';
    get('session-actions').hidden = true;
    get('print-mode').hidden = false;
  }
}

configureMode();
const draft = exploring ? { values: example } : readDraft();
for (const name of Object.keys(fields)) {
  const value = draft?.values?.[name];
  if (typeof value === 'string') form.elements.namedItem(name).value = value;
}
showStage(Number.isInteger(draft?.current) && panels[draft.current] ? draft.current : 0, false);

stages.forEach((button, index) => button.addEventListener('click', () => showStage(index)));
get('previous-step').addEventListener('click', () => showStage(current - 1));
get('next-step').addEventListener('click', () => showStage(current + 1));
form.addEventListener('submit', event => event.preventDefault());
form.addEventListener('input', saveDraft);
get('print-button').addEventListener('click', () => window.print());

const resetDialog = get('reset-dialog');
get('reset-session').addEventListener('click', () => resetDialog.showModal());
get('cancel-reset').addEventListener('click', () => resetDialog.close());
get('confirm-reset').addEventListener('click', () => {
  form.reset();
  resetDialog.close();
  showStage(0);
});
