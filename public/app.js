import { explorerStages } from './explorador.js';
import { virtues, strengths, strengthCount } from './strengths.js';
import { coachTabs, setupCoachTabs } from './coach-tabs.js';

const retosModule = new URL('./retos.js', import.meta.url);
retosModule.search = new URL(import.meta.url).search;
const { createRetos, createPracticeRetos } = await import(retosModule);

const app = document.querySelector('#app');
const status = document.querySelector('#status');
const params = new URLSearchParams(location.search);
const sessionId = params.get('sesion');
const coachRoute = location.pathname === '/coach';
const oldCoachKey = new URLSearchParams(location.hash.slice(1)).get('coach') || '';
const claimKey = 'rueda-reclamar-' + sessionId;
const initialFactors = ['Comunicación y resolución de conflictos', 'Trabajo en equipo', 'Liderazgo', 'Organización y proyección', 'Manejo del tiempo', 'Confianza', '', ''];
const factorDescriptions = [
  'Qué tan claro se comunica el equipo y cómo resuelve sus desacuerdos.',
  'Cómo colaboran los integrantes y se apoyan para lograr objetivos comunes.',
  'Cómo orientan al equipo, toman decisiones y facilitan el trabajo.',
  'Cómo planifican el trabajo y alinean sus prioridades con los objetivos.',
  'Cómo organizan su tiempo, cumplen plazos y atienden lo prioritario.',
  'Qué tan seguros se sienten al hablar con honestidad y contar con los demás.',
  'Qué tan claro está para qué existe el equipo y qué busca lograr.',
  'Cómo reconocen los avances y mantienen una actitud constructiva ante las dificultades.',
];
const soloFactors = [...initialFactors.slice(0, 6), 'Propósito', 'Positividad'];
const wheelFactorDescriptions = new Map(soloFactors.map((name, index) => [name, factorDescriptions[index]]));
const participantKeyName = 'rueda-participante-' + sessionId;
const draftKey = 'rueda-diagnostico-' + (sessionId || 'individual');
const roomDraftKey = 'rueda-grupo-borrador-' + sessionId;
const flow = ['registro', 'fortalezas', 'rueda', 'resultado', 'sala', 'autoevaluacion', 'mi-rueda', 'dialogo', 'desarrollo', 'analisis', 'retos'];
const wheelPath = '/rueda-de-equipos';
const lifeDafoPath = '/dafo-de-la-vida';
const coachLifeDafoPath = '/coach?herramienta=dafo-vida';
const lifeDafoRoute = [lifeDafoPath, lifeDafoPath + '/'].includes(location.pathname);
const lifeWheelPath = '/rueda-de-la-vida';
const coachLifeWheelPath = '/coach?herramienta=rueda-vida';
const lifeWheelRoute = [lifeWheelPath, lifeWheelPath + '/'].includes(location.pathname);
const discRoute = ['/test-disc', '/test-disc/'].includes(location.pathname);
const coachTool = params.get('herramienta');
const requestedPractice = coachRoute && !sessionId ? params.get('explorar') : null;
const practiceTool = requestedPractice === 'perfil-ejecutivo' ? 'comunicacion-ejecutiva' : requestedPractice;
const practiceWheel = practiceTool === 'rueda';
const coachDiscRoute = coachRoute && !sessionId && coachTool === 'disc';
const coachWheelPath = '/coach?herramienta=rueda';
const coachRetosPath = '/coach?herramienta=retos';
const coachReinvencionPath = '/coach?herramienta=reinvencion';
const coachLogrosPath = '/coach?herramienta=logros';
const coachArchivePath = '/coach?herramienta=discamus-recuperacion';
const teamsRoute = ['/coaching-de-equipos', '/coaching-de-equipos/'].includes(location.pathname);
const retosPath = '/retos-del-equipo';
const retosRoute = [retosPath, retosPath + '/'].includes(location.pathname);
const reinvencionPath = '/reinvencion-del-equipo';
const reinvencionRoute = [reinvencionPath, reinvencionPath + '/'].includes(location.pathname);
const logrosPath = '/logros-del-equipo';
const logrosRoute = [logrosPath, logrosPath + '/'].includes(location.pathname);
const catalogRoute = ['/', '/herramientas', '/herramientas/'].includes(location.pathname) && !sessionId && !oldCoachKey &&
  location.hash !== '#equipo' && !flow.includes(location.hash.slice(1));
const questions = [
  '¿En qué difieren la percepción del equipo y las actitudes individuales?',
  '¿Cómo se relaciona el diagnóstico del equipo con las percepciones individuales?',
  '¿Qué muestran los resultados sobre la realidad del equipo?',
  '¿Qué muestran sobre la realidad de cada integrante?',
  '¿Qué área es más importante trabajar en este momento?',
  '¿Cuál es el área más fuerte del equipo?',
  '¿Qué fortalezas ayudarán a mejorar las áreas con menor puntuación y cómo las pondremos en práctica?',
  '¿Qué fortalezas ya aplicamos en las áreas con puntuación alta y qué conducta lo demuestra?',
];
const colors = { current: '#793253', goal: '#96621c', average: '#225450' };
const emptyScores = () => Array.from({ length: 8 }, () => ({ current: '', goal: 10 }));
const emptyGroup = () => ({ scores: emptyScores(), extra: [], priorities: [], reflections: questions.map(() => ''), assignments: [] });
const html = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const fmt = value => typeof value === 'number' ? new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 }).format(value) : '—';
const sentDate = new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Bogota' });
const receiptTime = value => Number.isFinite(value) ?
  '<time datetime="' + new Date(value).toISOString() + '">' + sentDate.format(value) + '</time>' :
  '<span>Sin fecha registrada</span>';
const numericScore = value => Number.isInteger(value) && value >= 1 && value <= 10;
const token = () => crypto.randomUUID().replaceAll('-', '');
let participantKey = '';
let session;
let isCoach = false;
let view = 'access';
let localSaved = true;
let participant;
let group;
let groupDirty = false;
let participantDirty = false;
let selectedPerson = '';
let responseRevision = '';
let selectedCard = null;
let busy = false;
const retos = retosRoute || practiceTool === 'retos' ? null : createRetos({ app, request, html, button, notify, strengths, sessionId,
  onRender: drawWheel, shareInvite: shareChallenges, factorDescriptions: wheelFactorDescriptions });

function notify(message = '', error = false) {
  status.textContent = message;
  status.classList.toggle('error', error);
}

async function request(path = '', method = 'GET', payload) {
  const url = ['/coach', '/coach-auth', '/coach-practice', '/inbox', '/group-inbox', '/individual-send', '/individual-status'].includes(path) ? '/api' + path : sessionId ? '/api/sessions/' + encodeURIComponent(sessionId) + path : '/api/sessions';
  const headers = { 'Content-Type': 'application/json' };
  if (coachRoute) headers['X-Coach-Mode'] = '1';
  if (path === '/claim') headers['X-Coach-Key'] = sessionStorage.getItem(claimKey) || '';
  if (participantKey) headers['X-Participant-Key'] = participantKey;
  const response = await fetch(url, { method, headers, body: payload ? JSON.stringify(payload) : undefined });
  const data = await response.json();
  if (!response.ok) {
    const error = new Error(data.error);
    error.status = response.status;
    throw error;
  }
  return data;
}

function button(action, label, primary = false) {
  return '<button type="button" class="button' + (primary ? ' primary' : '') + '" data-action="' + action + '">' + label + '</button>';
}

function field(label, attributes, value = '') {
  return '<label class="field">' + label + '<input ' + attributes + ' value="' + html(value) + '"></label>';
}

function ratingInput(key, value, label) {
  return '<input type="number" min="1" max="10" step="1" inputmode="numeric" required data-score="' + key + '" aria-label="' + html(label) + '" value="' + html(value) + '">';
}

function openLocal(key) {
  try { return JSON.parse(localStorage.getItem(key)); }
  catch { return null; }
}

function saveLocal(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; }
  catch { return false; }
}

function saveDraft() {
  localSaved = practiceWheel || saveLocal(draftKey, participant);
  participantDirty = !localSaved;
}

function selectedStep() {
  if (!sessionId) return 'inicio';
  const step = location.hash.slice(1);
  if (session.expectedCount && (participant.sent || session.strengthProfile)) return 'sala';
  if (!flow.includes(step)) return 'inicio';
  if (step === 'registro') return session.groupSent && participant.sent ? 'resultado' : step;
  const teamStep = ['sala', 'desarrollo', 'analisis', 'retos'].includes(step);
  if (!participant.name.trim()) return 'registro';
  if (session.expectedCount) return 'fortalezas';
  if (step === 'fortalezas' || participant.strengths.length !== strengthCount) return 'fortalezas';
  if (['resultado', 'sala', 'desarrollo', 'analisis'].includes(step) && !participant.saved) return 'rueda';
  if (teamStep) return participant.sent ? 'sala' : 'resultado';
  return step;
}

function showStep(step) {
  scoreReview = '';
  history.pushState(null, '', '#' + step);
  render();
  app.querySelector('h2')?.focus();
}

function stepLink(step, label, primary = false) {
  return '<a class="button' + (primary ? ' primary' : '') + '" href="#' + step + '">' + label + '</a>';
}

function landing() {
  const intro = '<section class="panel session-intro"><h2 tabindex="-1">' + (sessionId ? html(session.name) : 'Explora cómo está tu equipo') +
    '</h2><p>Usa la rueda para conversar sobre cómo trabaja tu equipo, qué hace bien y qué puede mejorar.</p></section>';
  const instructions = '<aside class="panel session-instructions"><h3>Cómo funciona</h3><ol>' +
    '<li><strong>Prepárate.</strong> Escribe tu nombre y elige tus cinco fortalezas.</li>' +
    (session.expectedCount ? '<li><strong>Acuerden los factores.</strong> Una persona guarda los dos factores elegidos por el equipo. Aparecerán para todos.</li>' +
    '<li><strong>Califica al equipo una vez.</strong> Responde en silencio. La rueda grupal muestra el promedio cuando todos envían su calificación.</li>' +
    '<li><strong>Revisa tu aporte.</strong> Completa tu autoevaluación, conversen sobre los resultados y elijan fortalezas para su plan de acción.</li>' :
    '<li><strong>Responde por tu cuenta.</strong> Califica cómo ves al equipo y envía tus respuestas al coach.</li>' +
    '<li><strong>Trabajen en equipo.</strong> Si tienen una sesión con código, completen la rueda grupal y acuerden qué harán para mejorar.</li>') + '</ol>' +
    (sessionId ? '<p class="muted">Tu coach recibirá tu evaluación individual para la sesión de equipo.</p>' : '') + '</aside>';

  if (sessionId) {
    const nextStep = !participant.name.trim() ? 'registro' :
      session.expectedCount ? 'sala' : participant.saved ? 'resultado' : 'rueda';
    return '<div class="layout session-landing">' + instructions + intro + '</div>' +
      '<div class="actions">' + stepLink(nextStep, 'Comenzar', true) + '</div>';
  }
  return '<div class="layout">' + intro + instructions + '</div>' +
    '<section class="panel wheel-join" id="codigo"><h2>Entrar a una sesión de equipo</h2>' +
    '<p>Para empezar, ingresa el código que te compartió tu coach o abre su enlace de invitación.</p>' + joinForm() + '</section>';
}

function registration() {
  return '<section class="panel flow-panel"><h2 tabindex="-1">Registro</h2><p>Escribe tu nombre y pulsa <strong>Continuar a fortalezas</strong>.</p>' +
    '<p class="muted">' + (session.expectedCount ? 'Tu coach verá que guardaste tus fortalezas. Recibirá tu calificación cuando la envíes.' :
      'Tu coach recibirá tu nombre, tus cinco fortalezas y tu calificación cuando la envíes.') + '</p>' +
    '<form id="register">' + field('Tu nombre', 'name="person" maxlength="100" required autocomplete="off"', participant.name) +
    '<div class="actions"><button class="button primary" type="submit">Continuar a fortalezas</button>' + stepLink('inicio', 'Volver al inicio') +
    '</div></form></section>';
}

function start(teams = [], selectedTeamId = '') {
  const chosen = teams.find(t => t.id === selectedTeamId);
  const teamSelect = teams.length
    ? '<label class="field">Vincular a un equipo de trabajo (opcional)<select name="teamId"><option value="">Sin vincular por ahora</option>' +
      teams.map(t => '<option value="' + html(t.id) + '" data-name="' + html(t.name) + '" data-size="' + (t.members?.length || '') + '"' +
        (t.id === selectedTeamId ? ' selected' : '') + '>' + html(t.name) + '</option>').join('') +
      '</select></label>'
    : '';
  return '<section class="panel"><h2>Crear sesión grupal</h2><p>Indica el nombre del equipo y cuántas personas responderán.</p><form id="create">' +
    teamSelect +
    field('Nombre del equipo', 'name="team" maxlength="100" required placeholder="Ej. Equipo comercial"', chosen?.name || '') +
    field('¿Cuántas personas van a calificar?', 'name="expected" type="number" min="1" max="100" step="1" required inputmode="numeric"', chosen?.members?.length ? String(chosen.members.length) : '') +
    '<p class="small muted">El promedio aparece automáticamente al recibir ese número de calificaciones.</p>' +
    '<p id="create-error" class="inline-error" role="alert" hidden></p><button type="submit" class="button primary">Crear sesión y generar código</button></form></section>';
}

function scoreRows(scores, editable, names, showQuestions, offset = 0) {
  return names.map((name, position) => {
    const index = position + offset;
    const row = scores?.[index] || { goal: 10 };
    const prompt = soloFactors.indexOf(name);
    const question = (index >= 8 && names === room?.factors ? room.extraDescriptions?.[index - 8] : '') || factorDescriptions[prompt] || (index < 8 ? 'Evalúa el aspecto del trabajo del equipo que describe este factor.' : 'Área adicional acordada por el equipo.');
    const gap = typeof row.current === 'number' && typeof row.goal === 'number' ? row.goal - row.current : '';
    return '<tr><th scope="row">' + html(name) + (showQuestions ? '<div class="small muted">' + html(question) + '</div>' : '') + '</th>' +
      (editable
        ? '<td>' + ratingInput(index + ':current', row.current, 'Actual · ' + name) + '</td><td class="fixed-goal">10</td>'
        : '<td>' + fmt(row.current) + '</td><td>' + fmt(row.goal) + '</td>') +
      '<td class="value" data-gap="' + index + '">' + fmt(gap) + '</td></tr>';
  }).join('');
}

function scoreTable(scores, editable, names = session.factors, showQuestions = false) {
  const headers = '<thead><tr><th scope="col">Área</th><th scope="col">Actual</th><th scope="col">Meta</th><th class="value" scope="col">Brecha</th></tr></thead>';
  return '<div class="score-wrap"><table class="rating-table">' + headers + '<tbody>' +
    scoreRows(scores, editable, names, showQuestions) + '</tbody></table></div>';
}

function wheelPanel(title, showAverage = false, assign = false, showGoal = true) {
  return '<section class="panel"><h3>' + title + '</h3><canvas class="wheel' + (assign ? ' drop-wheel' : '') + '" width="1040" height="880" role="img" aria-label="Rueda de evaluación. Los puntajes exactos están en la tabla."></canvas>' +
    '<div class="legend"><span><i style="--color:' + colors.current + '"></i> Actual</span>' +
    (showGoal ? '<span><i style="--color:' + colors.goal + '"></i> Meta</span>' : '') +
    (showAverage ? '<span><i style="--color:' + colors.average + '"></i> Promedio individual actual</span>' : '') + '</div></section>';
}

function drawWheel() {
  app.querySelectorAll('canvas.wheel').forEach(canvas => paintWheel(canvas));
}

function paintWheel(canvas, retosWheel) {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 1040, 880);
  ctx.save();
  ctx.scale(2, 2);
  const x = 260, y = 220, radius = 136;
  const person = isCoach && view === 'results' ? session.participants.find(entry => entry.id === selectedPerson) : null;
  const personal = !isCoach && ['rueda', 'resultado'].includes(view) ? participant : person;
  const extra = personal?.extra || (isCoach && ['group', 'strengths'].includes(view) ? group.extra : []);
  const names = retosWheel?.factors || (view === 'sala' ? room.factors : [...session.factors, ...extra.map(row => row.name || 'Factor adicional')]);
  const angleStep = Math.PI * 2 / names.length;
  const at = (index, value) => {
    const angle = index * angleStep - Math.PI / 2;
    return [x + Math.cos(angle) * radius * value / 10, y + Math.sin(angle) * radius * value / 10];
  };
  function line(points, color, width, close = false, fill = '') {
    if (!points.length) return;
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    points.slice(1).forEach(point => ctx.lineTo(...point));
    if (close) ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  for (let level = 1; level <= 10; level++) {
    line(names.map((_, index) => at(index, level)), level % 5 === 0 ? '#b3917d' : '#e3cdb6', 1, true);
  }
  for (let index = 0; index < names.length; index++) line([[x, y], at(index, 10)], '#c1a58d', 1);
  ctx.fillStyle = '#705d57';
  ctx.font = '11px system-ui';
  ctx.textAlign = 'left';
  for (const mark of [1, 5, 10]) ctx.fillText(String(mark), x + 4, y - radius * mark / 10 + 10);
  ctx.fillStyle = '#512337';
  ctx.font = '600 15px system-ui';
  ctx.textAlign = 'center';
  for (const [index, name] of names.entries()) {
    const [ax, ay] = at(index, 12);
    const words = name.split(/\s+/);
    const lines = [];
    for (const word of words) {
      const last = lines.at(-1);
      if (last && (last + ' ' + word).length <= 16) lines[lines.length - 1] += ' ' + word;
      else lines.push(word);
    }
    const labels = lines.slice(0, 3);
    if (lines.length > 3) labels[2] += '…';
    labels.forEach((label, row) => ctx.fillText(label, ax, ay + (row - (labels.length - 1) / 2) * 16 + 4, 112));
  }
  const data = retosWheel?.summary ?? (canvas.closest('#private-self-wheel') ? ownSelfRows() :
    canvas.closest('#shared-self-wheel') ? selfDraft : view === 'sala' ? room.summary : personal ? [...personal.scores, ...(personal.extra || [])] :
    view === 'results' ? averages() : group && [...group.scores, ...extra]);
  const mean = isCoach && view === 'group' ? averages() : null;
  for (const [key, values, tone, dash] of [['average', mean?.map(row => row.current), colors.average, [5, 4]],
    ['goal', data?.map(row => row.goal), colors.goal, [5, 4]], ['current', data?.map(row => row.current), colors.current, []]]) {
    if (!values) continue;
    const points = values.flatMap((value, index) => typeof value === 'number' ? [at(index, value)] : []);
    ctx.setLineDash(dash);
    if (points.length === names.length) line(points, tone, 2.7, true, key === 'current' ? '#79325326' : '');
    ctx.setLineDash([]);
    ctx.fillStyle = tone;
    for (const point of points) {
      ctx.beginPath();
      ctx.arc(...point, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function averages() {
  const people = session.participants;
  if (!people.length) return null;
  return session.factors.map((_, index) => Object.fromEntries(['current', 'goal'].map(key => [
    key, people.reduce((sum, person) => sum + person.scores[index][key], 0) / people.length,
  ])));
}

function strengthPicker() {
  const selected = participant.strengths;
  const rank = index => selected.indexOf(index) + 1;
  return '<div class="layout"><section class="panel"><h2 tabindex="-1">Elige tus cinco fortalezas</h2>' +
    '<p>Marca tus cinco fortalezas principales en orden. Si tienes tu perfil VIA, sigue ese orden.</p>' +
    '<p class="small muted">Pulsa una fortaleza marcada para quitarla. Cuando tengas cinco, pulsa <strong>' +
    (session.expectedCount ? 'Guardar mis fortalezas' : 'Continuar') + '</strong>.</p>' +
    (session.expectedCount ? '<p>La calificación se abrirá cuando todos los integrantes guarden sus cinco fortalezas.</p>' : '') +
    '<p class="score-state" id="strength-count" role="status">' + selected.length + ' de ' + strengthCount + ' seleccionadas</p>' +
    '<div class="virtues">' + virtues.map(([title, items]) => '<fieldset class="virtue"><legend>' + title + '</legend><div class="rank-choices">' +
      items.map(name => {
        const index = strengths.indexOf(name);
        return '<button type="button" class="chip rank-choice" data-action="rank-' + index + '" aria-pressed="' + Boolean(rank(index)) + '">' +
          (rank(index) ? '<span class="rank-number" aria-label="Puesto ' + rank(index) + '">' + rank(index) + '</span> ' : '') + name + '</button>';
      }).join('') + '</div></fieldset>').join('') + '</div>' +
    '<div class="actions">' + stepLink('registro', 'Anterior') + (session.expectedCount ? '' : button('save-individual-draft', 'Guardar')) +
    '<button type="button" class="button primary" data-action="finish-ranking"' + (selected.length !== strengthCount ? ' disabled' : '') +
    '>' + (session.expectedCount ? 'Guardar mis fortalezas' : 'Continuar') + '</button></div></section>' +
    '<aside class="panel"><h3>Tu orden de selección</h3>' +
      (selected.length ? '<ol class="rank-list">' + selected.map(index => '<li>' + strengths[index] + '</li>').join('') + '</ol>' : '<p class="muted">Aquí aparecerán tus fortalezas a medida que las selecciones.</p>') +
    '</aside></div>';
}

function individual() {
  return '<div class="layout"><section class="panel"><h2 tabindex="-1">Rueda de Equipos · Evaluación individual</h2><p class="muted">' + html(participant.name) +
    (sessionId ? ' · ' + html(session.name) : '') + '</p><p class="callout"><strong>Califica al equipo desde tu punto de vista.</strong> Responde por tu cuenta. Piensa en cómo trabaja el equipo hoy en cada área. Usa 1 para «muy insatisfecho» y 10 para «totalmente satisfecho». La meta es 10 en todas las áreas.</p>' +
    '<form id="individual">' + scoreTable(participant.scores, true, session.factors, true) + personalExtras() +
    '<label class="field spaced">¿Qué acción concreta puedes aportar al equipo con una de tus fortalezas? (Opcional)' +
    '<textarea maxlength="2000" data-contribution>' + html(participant.contribution) + '</textarea></label>' +
    '<p id="individual-error" class="inline-error" role="alert" hidden></p><div class="actions">' +
    stepLink('fortalezas', 'Anterior') + button('save-individual-draft', 'Guardar') +
    '<button class="button primary" type="submit">Enviar resultados al Coach</button>' + joinLink(true) +
    '</div></form>' + (sessionId && !participant.sent ? '<p class="small muted spaced">Al confirmar el envío, podrás ingresar a la sesión grupal desde este panel.</p>' : '') + '</section>' + wheelPanel('Tu rueda individual') + '</div>';
}

function individualResult() {
  const rows = [...participant.scores, ...participant.extra];
  const names = [...session.factors, ...participant.extra.map(row => row.name)];
  const largest = Math.max(...rows.map(row => row.goal - row.current));
  const priorities = rows.flatMap((row, index) => row.goal - row.current === largest ? [html(names[index])] : []);
  return '<div class="layout"><section class="panel"><h2 tabindex="-1">Rueda de Equipos · Resultado individual</h2><p class="muted">Tu resultado, ' + html(participant.name) + '</p>' +
    '<p>Esta rueda muestra cómo ves a tu equipo. La brecha indica cuántos puntos separan tu calificación de la meta de 10.</p>' +
    scoreTable(rows, false, names) + (largest > 0 ? '<p class="callout spaced"><strong>Mayor brecha hacia tu meta</strong><br>' +
    priorities.join(', ') + ' · ' + fmt(largest) + ' puntos</p>' : '') +
    '<h3 class="spaced">Tus principales fortalezas</h3><ol class="rank-list">' +
    participant.strengths.map(index => '<li>' + strengths[index] + '</li>').join('') + '</ol>' +
    (participant.contribution ? '<h3 class="spaced">Tu aporte al equipo</h3><p>' + html(participant.contribution) + '</p>' : '') +
    '<p class="callout">' + (participant.sent ? 'Resultados individuales enviados al Coach.' +
      (participant.submittedAt ? ' ' + receiptTime(participant.submittedAt) : '') :
      'Resultado guardado en este navegador. Envíalo al Coach para registrarlo en su bandeja.') + '</p>' +
    '<div class="actions">' + (!session.groupSent ? stepLink('rueda', 'Anterior') : '') +
    (participant.sent ? (sessionId ? '<span>El siguiente paso es conversar y calificar en la sesión grupal.</span>' + joinLink() : stepLink('inicio', 'Finalizar sesión', true)) :
      button('send-individual', 'Enviar resultados al Coach', true)) + '</div></section>' +
    wheelPanel('Tu rueda individual') + '</div>';
}

function access() {
  const link = new URL(wheelPath + '?sesion=' + encodeURIComponent(sessionId), location.origin).href;
  const archived = session.archivedAt;
  return '<div class="layout"><div><section class="panel"><h2>' + html(session.name) + '</h2>' +
    (archived ? '<p class="callout">Sesión archivada. Puedes consultar sus respuestas y resultados.</p>' :
      '<h3>Código del equipo</h3><p>Compártelo con los participantes. Pueden escribirlo en <a href="/acceso-a-sesiones">Acceso a sesiones</a> o abrir el enlace que les compartas.</p>' +
      '<div class="invite-code-block"><output id="invite-code">' + invitationCode() + '</output>' + button('copy-code', 'Copiar código', true) + '</div>' +
      field('Enlace directo para participantes', 'id="invite" readonly', link) +
      '<div class="actions">' + button('copy-invite', 'Copiar enlace') + '</div>' +
      (session.challengeCode ? shareChallenges(session.challengeCode) : '')) +
    '<div class="actions">' + button('view-sala', 'Abrir sala grupal') + '</div></section>' +
    '<section class="panel stacked"><h3>Historial y nueva ronda</h3><p>Archivar conserva las respuestas y cierra el código. Una nueva ronda copia el nombre y las áreas del equipo, genera otro código y deja los resultados en blanco.</p>' +
    '<div class="actions">' + (!archived ? button('archive-session', 'Guardar y archivar') : '') +
    button('restart-session', 'Iniciar nueva ronda') + '</div></section>' +
    '<details class="panel stacked session-delete" id="session-delete"><summary>Eliminar sesión definitivamente</summary>' +
    '<p>Se borrarán el código y todos los resultados individuales y grupales de esta sesión, incluidas las fortalezas y reflexiones. El borrado es irreversible.</p>' +
    '<form id="delete-session">' +
    field('Escribe ELIMINAR para confirmar', 'name="confirmation" required maxlength="8" autocomplete="off" spellcheck="false"') +
    '<p class="inline-error" role="alert" hidden></p>' +
    '<button type="submit" class="button danger">Eliminar definitivamente</button></form></details></div>' +
    '<aside class="panel"><h3>Respuestas recibidas</h3><p>Revisa quién ya envió su evaluación antes de abrir la sala grupal.</p><p class="score-state">' + session.participants.length + ' ' +
    (session.participants.length === 1 ? 'evaluación individual' : 'evaluaciones individuales') + '</p><div class="actions">' +
    button('refresh', 'Actualizar respuestas') + button('view-results', 'Ver resultados') + '</div></aside></div>';
}

function results() {
  const person = session.participants.find(entry => entry.id === selectedPerson);
  const mean = averages();
  if (session.expectedCount && !person) {
    return '<section class="panel"><h2>Calificaciones recibidas</h2><p>Abre una respuesta para consultarla o eliminarla. El promedio oficial está en Rueda grupal.</p>' +
      '<div class="actions">' + button('refresh', 'Actualizar respuestas') + button('view-sala', 'Ver rueda grupal', true) + '</div>' +
      (session.participants.length ? '<ul class="participants">' + session.participants.map(entry =>
        '<li>' + button('person-' + entry.id, html(entry.name)) + '</li>').join('') + '</ul>' :
        '<p class="callout">Todavía no hay calificaciones.</p>') + '</section>';
  }
  return '<div class="layout"><section class="panel"><h2>Resultados individuales</h2><p class="muted">' + html(session.name) + '</p>' +
    '<p>Abre una respuesta para ver cómo esa persona calificó al equipo, o elige el promedio para ver la percepción de quienes respondieron.</p>' +
    (person ? '<p class="small muted">Respuesta de ' + html(person.name) + ' · ' + receiptTime(person.submittedAt) + '</p>' : '') + '<div class="actions">' + button('refresh', 'Actualizar respuestas') +
    (person ? button('delete-response', 'Eliminar respuesta individual') : '') +
    '</div><ul class="participants"><li>' + button('select-average', session.expectedCount ? 'Volver a la lista' : 'Promedio de las evaluaciones (' + session.participants.length + ')', !person) + '</li>' +
    session.participants.map(entry => '<li>' + button('person-' + entry.id, html(entry.name) + ' · Respuesta ' + entry.order, entry.id === selectedPerson) + '</li>').join('') +
    '</ul>' + (!mean ? '<p class="callout">Cuando los integrantes guarden sus evaluaciones, aquí podrás compararlas.</p>' :
      scoreTable(person ? [...person.scores, ...(person.extra || [])] : mean, false, person ? [...session.factors, ...(person.extra || []).map(row => row.name)] : session.factors)) +
    (person?.teamBallot ? '<h3 class="spaced">Su calificación del equipo</h3>' +
      scoreTable([...person.teamBallot.scores.map(current => ({ current, goal: 10 })), ...person.teamBallot.extra],
        false, [...session.factors, ...person.teamBallot.extra.map(row => row.name)]) : '') +
    (person?.selfScores ? '<h3 class="spaced">Su autoevaluación</h3>' +
      scoreTable(person.selfScores.map(current => ({ current, goal: 10 })), false,
        [...session.factors, ...(person.teamBallot?.extra || person.extra || []).map(row => row.name)].slice(0, person.selfScores.length)) : '') +
    (person ? '<h3 class="spaced">Fortalezas de ' + html(person.name) + '</h3>' +
      (person.strengths.length ? '<ol class="rank-list">' + person.strengths.map(index => '<li>' + strengths[index] + '</li>').join('') + '</ol>' :
        '<p class="muted">Esta evaluación aún no tiene fortalezas registradas.</p>') : '') +
    (person?.contribution ? '<h3>Aporte individual</h3><p>' + html(person.contribution) + '</p>' : '') +
    (person && !session.archivedAt && !session.groupSent && !session.groupDeleted ?
      '<div class="actions response-actions">' + button('reset-response', 'Reiniciar respuesta') + '</div>' : '') +
    '</section>' + wheelPanel(person ? 'Rueda de ' + html(person.name) : 'Rueda del promedio individual') + '</div>';
}

function extraFields() {
  return '<h3 class="spaced">Factores críticos adicionales</h3><p class="muted">Pueden escribir y calificar hasta dos factores adicionales. Podrán elegirlos como focos.</p>' +
    '<div class="extras">' + group.extra.map((row, index) => '<div class="extra-row">' +
    '<label class="field name">Factor ' + (index + 1) + '<input data-extra="' + index + '" maxlength="70" required value="' + html(row.name) + '"></label>' +
    '<label class="field">Actual' + ratingInput((index + 8) + ':current', row.current, 'Actual del factor adicional ' + (index + 1)) + '</label>' +
    '<div class="field">Meta<span class="fixed-goal">10</span></div>' +
    button('remove-extra-' + index, 'Quitar') + '</div>').join('') +
    (group.extra.length < 2 ? button('add-extra', 'Agregar factor crítico') : '') + '</div>';
}

function targets() {
  return [...session.factors, ...group.extra.map(row => row.name.trim())];
}

function priorityFields() {
  return '<fieldset class="virtue"><legend>Focos prioritarios</legend><p class="muted">Elijan uno o dos factores por consenso.</p>' +
    targets().map((name, index) => name ? '<label class="choice"><input type="checkbox" data-priority="' + index + '"' + (group.priorities.includes(index) ? ' checked' : '') +
      '> ' + html(name) + '</label>' : '').join('') + '</fieldset>';
}

function groupView() {
  const mean = averages();
  return '<div class="layout"><section class="panel"><h2>Diagnóstico grupal</h2><p class="callout">Este registro es opcional y se guarda por separado de la Rueda grupal. Anota los puntajes que acordaron, elige uno o dos focos y guarda el diagnóstico.</p>' +
    '<form id="group">' + scoreTable(group.scores, true, session.factors, true) + extraFields() + '<div id="priority-options">' + priorityFields() +
    '</div><div class="actions"><button class="button primary" type="submit">Guardar diagnóstico grupal</button></div></form></section><div>' +
    wheelPanel('Rueda del equipo', Boolean(mean)) +
    (mean ? '<section class="panel stacked"><h3>Promedio de respuestas individuales</h3>' + scoreTable(mean, false) + '</section>' : '') + '</div></div>';
}

function useLabel(use) {
  return use === 'aplicada' ? 'Ya aplicada' : 'Para mejorar';
}

function clickableCards() {
  const participants = session.participants.filter(entry => entry.strengths.length);
  if (!participants.length) return '<p class="callout">Las tarjetas aparecen cuando cada integrante guarda sus fortalezas.</p>';
  return participants.map(entry => '<div class="person-group"><h4>' + html(entry.name) + ' · Respuesta ' + entry.order + '</h4><div class="chips">' +
    entry.strengths.map((index, rank) => {
      const card = entry.id + ':' + index;
      return '<button type="button" class="chip" draggable="true" data-card="' + card + '" aria-pressed="' +
        (selectedCard === card) + '">' + (rank + 1) + '. ' + strengths[index] + '</button>';
    }).join('') + '</div></div>').join('');
}

function linkedCards() {
  return targets().map((name, target) => {
    if (!name) return '';
    const row = target < 8 ? group.scores[target] : group.extra[target - 8];
    const cards = group.assignments.map((entry, index) => {
      if (entry.target !== target) return '';
      const person = session.participants.find(candidate => candidate.id === entry.person);
      const label = strengths[entry.strength] + ' · ' + (person?.name || 'Integrante') + ' · ' + useLabel(entry.use);
      return '<button type="button" class="chip remove" data-action="unlink-' + index + '" aria-label="Quitar ' + html(label) + '">' + html(label) + ' ×</button>';
    }).join('');
    return '<div class="target" data-drop="' + target + '"><p><strong>' + html(name) + '</strong> <span class="muted small">' +
      fmt(row.current) + ' actual · ' + fmt(row.goal) + ' meta</span></p><div class="chips">' + cards + '</div></div>';
  }).join('');
}

function strengthsView() {
  const validRows = group.scores.every(row => numericScore(row.current) && numericScore(row.goal));
  const ranking = [...group.scores, ...group.extra].flatMap((row, index) => numericScore(row.current) ? [{ name: targets()[index], score: row.current }] : []);
  const extremes = edge => ranking.filter(row => row.score === Math[edge](...ranking.map(item => item.score))).map(row => html(row.name)).join(', ');
  return '<div class="layout"><div><section class="panel"><h2>Fortalezas y compromisos</h2><p>Este plan opcional usa los puntajes y focos de <strong>Consenso del coach</strong>. Vincula las fortalezas, responde las preguntas de cierre y pulsa <strong>Guardar plan de mejora</strong>.</p>' +
    '<p class="small muted">Puedes arrastrar una tarjeta a un área de la rueda o elegir la tarjeta, el área y el uso en el formulario.</p>' +
    (!validRows ? '<p class="callout">Completa el diagnóstico grupal para identificar las áreas de menor y mayor puntuación.</p>' :
      '<div class="callout"><p><strong>Menor puntuación:</strong> ' + extremes('min') + '</p><p><strong>Mayor puntuación:</strong> ' + extremes('max') + '</p></div>') +
    '<h3 class="spaced">Tarjetas del equipo</h3>' + clickableCards() +
    '<div class="assignment-fields"><label class="field">Área<select id="assign-target">' +
    targets().map((name, index) => name ? '<option value="' + index + '">' + html(name) + '</option>' : '').join('') +
    '</select></label><label class="field">Cómo se usa<select id="assign-use"><option value="mejora">Para mejorar</option><option value="aplicada">Ya aplicada</option></select></label></div>' +
    '<div class="actions">' + button('assign', 'Asignar tarjeta') + button('refresh', 'Actualizar fortalezas') + '</div></section>' +
    '<section class="panel stacked"><h3>Preguntas de reflexión y cierre</h3><p class="muted">Conversen sobre lo que ya funciona y lo que cambiará. En las acciones, identifiquen quién se encargará y cómo sabrán que avanzaron.</p>' +
    questions.map((question, index) => '<label class="field">' + question + '<textarea maxlength="2000" data-reflection="' + index + '">' + html(group.reflections[index]) + '</textarea></label>').join('') +
    '<div class="actions">' + button('save-group', 'Guardar plan de mejora', true) + '</div><p class="muted small data-note">Preguntas de cierre adaptadas de la rueda de equipos efectivos de International Coaching Leadership (ICL), p. 10.</p></section></div><div>' +
    wheelPanel('Rueda de fortalezas', false, true) + '<section class="panel stacked"><h3>Fortalezas por área</h3><div class="targets">' + linkedCards() + '</div></section></div></div>';
}

const roomQuestions = [
  '¿Qué diferencias ven entre la percepción del equipo y las actitudes individuales?',
  '¿Qué relación encuentran entre el desempeño del equipo y sus percepciones individuales?',
  '¿Cuál es la situación actual del equipo?',
  '¿Cuál es la situación de cada integrante?',
  '¿Qué área es más importante trabajar en este momento?',
  '¿Cuál es el área más fuerte del equipo?',
];
let room;
let sharedStage = 'sala';
const factorDraft = ['', ''];
const factorNotes = ['', ''];
let selfDraft = null;
let scoreReview = '';
let teamDraft = null;
const planQuestions = ['¿Qué acción concreta van a realizar y qué fortaleza usarán?', '¿Quién se encargará de impulsarla?', '¿Cuándo y cómo revisarán el avance?'];
let planDraft = null;
let analysisDirty = false;
let analysisVersion = 0;
let roomFactors;
let roomBallot;
let roomTimer;
let roomLoading = 0;
let roomDirty = false;
function invitationCode() {
  return roomLinkCode(sessionId);
}

function joinForm() {
  return '<form id="join-room"><label class="field">Código de la sesión' +
    '<input name="code" required maxlength="24" placeholder="AB12-CD34-EF56-7890" autocomplete="off" autocapitalize="characters"></label>' +
    '<button class="button primary" type="submit">Entrar con código</button><p class="inline-error" role="alert" hidden></p></form>';
}

function joinLink(showDisabled = false) {
  if (!sessionId || (!participant.sent && !showDisabled)) return '';
  return '<button class="button primary" type="button" data-action="enter-group"' +
    (participant.sent ? '' : ' disabled') + '>Ingresar a la Sesión Grupal</button>';
}

function personalExtras() {
  return '<section class="spaced"><h3>Factores propios</h3><p class="muted">Agrega hasta dos áreas que consideres importantes. Aparecerán en tu rueda y podrás proponerlas al equipo.</p>' +
    participant.extra.map((row, index) => '<div class="extra-row">' +
      '<label class="field name">Factor propio ' + (index + 1) + '<input required maxlength="70" data-personal-name="' + index + '" value="' + html(row.name) + '"></label>' +
      '<label class="field">Actual' + ratingInput((index + 8) + ':current', row.current, 'Actual del factor propio ' + (index + 1)) + '</label>' +
      '<div class="field">Meta<span class="fixed-goal">10</span></div>' + button('personal-remove-' + index, 'Quitar') + '</div>').join('') +
    (participant.extra.length < 2 ? button('personal-add', 'Agregar factor propio') : '') + '</section>';
}

function syncRoom(data, keepDraft = false) {
  const localDraft = !data.receipt ? openLocal(isCoach ? roomDraftKey + '-consenso' : roomDraftKey) : null;
  const draft = !data.receipt && keepDraft && roomDirty && roomBallot ? { ...roomBallot, factors: roomFactors } : localDraft;
  const previousScores = new Map(draft?.factors.map((name, index) => [name, draft.scores[index]]) || []);
  room = data;
  session.groupSent = Boolean(data.receipt);
  session.groupDeleted = Boolean(data.groupDeleted);
  roomFactors = data.factors;
  roomDirty = Boolean(draft);
  if (!analysisDirty || !keepDraft || data.receipt?.finishedAt) {
    planDraft = data.receipt?.plan ? [...data.receipt.plan] : planQuestions.map(() => '');
    const selections = structuredClone(data.receipt?.selections || []);
    for (const use of ['mejora', 'aplicada']) {
      const rows = selections.filter(row => row.use === use);
      const used = new Set(rows.map(row => row.slot).filter(Number.isInteger));
      for (const row of rows) {
        if (Number.isInteger(row.slot)) continue;
        const free = [0, 1, 2].find(slot => !used.has(slot));
        if (free !== undefined) { row.slot = free; used.add(free); }
      }
    }
    teamDraft = { selections };
    analysisVersion = data.receipt?.version || 0;
    analysisDirty = false;
  }
  roomBallot = {
    scores: roomFactors.map(name => previousScores.get(name) || { current: '', goal: 10 }),
    reflections: draft?.reflections || roomQuestions.map(() => ''),
  };
  if (!isCoach && data.ownReady) {
    roomDirty = false;
    saveLocal(roomDraftKey, null);
    if (session.expectedCount) {
      participant.sent = true;
      participant.scores = emptyScores();
      participant.extra = [];
      saveDraft();
    }
  }
}

function roomSummary() {
  const values = room.summary.map(row => row.current).filter(value => value !== null);
  const namesAt = value => room.factors.filter((_, index) => room.summary[index].current === value).map(html).join(', ');
  const source = room.receipt?.method === 'consenso' ? 'Puntajes acordados por el equipo' :
    room.responseCount + (room.responseCount === 1 ? ' calificación grupal recibida' : ' calificaciones grupales recibidas');
  return '<p class="muted">' + room.factors.length + ' de 10 factores en la rueda grupal</p><p class="score-state">' + source + '</p>' +
    (values.length ? '<div class="room-extremes"><p><strong>Para mejorar:</strong> ' + namesAt(Math.min(...values)) +
      '</p><p><strong>Áreas más fuertes:</strong> ' + namesAt(Math.max(...values)) + '</p></div>' : '<p class="muted">El promedio aparecerá al recibir la primera calificación.</p>') +
    scoreTable(room.summary, false, room.factors);
}

function factorSetup(archived) {
  const fields = factorDraft.map((value, index) => '<div>' + field('Factor adicional ' + (index + 1) + ' (opcional)',
    'data-shared-factor="' + index + '" maxlength="70"', value) +
    field('Descripción breve (opcional)', 'data-factor-note="' + index + '" maxlength="180"', factorNotes[index]) + '</div>').join('');
  return '<section class="panel"><h3>Factores de la rueda</h3><dl class="factor-guide">' +
    room.factors.map((name, index) => '<div><dt>' + html(name) + '</dt><dd>' +
      (soloFactors[index] === name ? factorDescriptions[index] : 'Área definida por el coach para este equipo.') +
      '</dd></div>').join('') + '</dl>' +
    (archived ? '<p>La sesión se archivó antes de confirmar los factores.</p>' :
      '<p>El equipo puede continuar con los ocho factores base o agregar hasta dos. La selección se comparte con todos al confirmar.</p>' +
      '<form id="shared-factors"><div class="factor-grid">' + fields + '</div><button type="submit" class="button primary">Confirmar factores</button></form>') +
    '</section>';
}

function reviewScores(formId, scores, heading, sendLabel) {
  return '<form id="' + formId + '"><h3 id="score-review-title" tabindex="-1">' + heading + '</h3>' +
    scoreTable(scores, false, room.factors) + '<div class="actions">' + button('edit-score-review', 'Volver y editar') +
    '<button type="submit" value="confirm" class="button primary">' + sendLabel + '</button></div></form>';
}

function coachLivePeople() {
  if (!isCoach) return '';
  return '<h3>Participantes de la sesión</h3>' + (room.people?.length ?
    '<ul class="session-list">' + room.people.map(person => {
      const name = '<strong>' + html(person.name) + '</strong>';
      if (!person.id) return '<li class="room-strength-person">' + name + '<span>Fortalezas guardadas</span></li>';
      return '<li><a href="/coach?sesion=' + encodeURIComponent(sessionId) + '&amp;respuesta=' + encodeURIComponent(person.id) +
        '">' + name + '<span>' + (person.submitted ? 'Calificación recibida' : 'Calificación pendiente') +
        (room.receipt ? ' · ' + (person.selfReady ? 'Autoevaluación recibida' : 'Autoevaluación pendiente') : '') + '</span></a></li>';
    }).join('') + '</ul>' : '<p>Aún no hay respuestas recibidas.</p>');
}

function showSharedStage(stage) {
  sharedStage = stage;
  scoreReview = '';
  if (isCoach) {
    render();
    app.querySelector('h2')?.focus();
  } else showStep(stage);
}

function sharedRoom() {
  const title = '<div class="room-title"><h2 tabindex="-1">' + (practiceWheel ? '' : html(session.name) + ' · ') + 'Rueda de Equipos</h2>' +
    button('room-refresh', 'Actualizar sala') + '</div>';
  const steps = '<p class="muted">Calificación del equipo · Autoevaluación · Diálogo · Fortalezas y acción</p>';
  const number = !isCoach && room.participantNumber ? '<p class="score-state">Tu consecutivo para Retos es ' +
    room.participantNumber + '.</p>' : '';
  const archived = room.archived || session.archivedAt;
  const live = isCoach ? '<section class="panel stacked" id="coach-live-people">' + coachLivePeople() + '</section>' : '';
  if (!room.receipt) {
    const progress = '<p class="score-state" id="shared-progress" role="status">' + sharedProgress() + '</p>';
    if (session.expectedCount && !room.strengthsReady) {
      return title + '<section class="panel"><h3>Fortalezas de carácter</h3>' + progress +
        '<p>' + (archived ? 'La sesión está archivada.' : isCoach ? 'La calificación se abrirá al recibir las fortalezas de todo el equipo.' :
          'Tus cinco fortalezas quedaron guardadas. La calificación se abrirá en esta pantalla cuando todo el equipo termine.') +
        '</p></section>' + live;
    }
    if (!room.factorsReady) return title + factorSetup(archived) + live;
    const rating = !isCoach && !room.ownReady && !archived ?
      (scoreReview === 'shared-rating' ? reviewScores('shared-rating', roomBallot.scores, 'Revisa tu calificación del equipo',
        practiceWheel ? 'Ver rueda grupal' : 'Confirmar y enviar') :
        '<p>Califica cómo ves a tu equipo hoy, del 1 (muy insatisfecho) al 10 (totalmente satisfecho).</p>' +
        '<form id="shared-rating">' + scoreTable(roomBallot.scores, true, room.factors, true) +
        '<div class="actions">' + button('save-room-draft', 'Guardar borrador') +
        '<button type="submit" class="button primary">Revisar respuestas</button></div></form>') :
      '<p>' + (archived ? 'La sesión está archivada.' : isCoach ?
        'El promedio estará disponible cuando llegue la última calificación.' :
        'Tu calificación ya se guardó. Cuando todos respondan, aquí verás el promedio del equipo.') + '</p>';
    return title + '<section class="panel">' + steps + '<h3>Calificación del equipo</h3>' + progress + number + rating + '</section>' + live;
  }
  if (sharedStage === 'autoevaluacion' && !isCoach) {
    selfDraft ||= room.factors.map((_, index) => ({ current: room.selfScores?.[index] ?? '', goal: 10 }));
    const readonly = archived || Boolean(room.receipt.finishedAt || (room.receipt.dialogueAt && (session.expectedCount || room.selfScores)));
    return title + '<div class="layout"><section class="panel">' +
      (scoreReview === 'shared-self' ? reviewScores('shared-self', selfDraft, 'Revisa tu autoevaluación', 'Confirmar y enviar') :
        '<h3>Evalúa tu propio aporte</h3><p>Califica tu aporte en cada factor, del 1 (muy bajo) al 10 (excelente).</p>' +
        '<form id="shared-self">' + scoreTable(selfDraft, !readonly, room.factors, true) +
        '<div class="actions">' + button('shared-sala', 'Volver al promedio') +
        (readonly ? button('shared-dialogo', 'Ver diálogo', true) :
          '<button type="submit" class="button primary">Revisar respuestas</button>') + '</div></form>') +
      '</section><div id="shared-self-wheel">' + wheelPanel('Mi rueda de autoevaluación') + '</div></div>';
  }
  if (!isCoach && room.selfScores) return title + number + guidedDialogue();
  const resultHeading = practiceWheel ? 'Resultado grupal de práctica' : 'Promedio de la calificación del equipo';
  const practiceNote = practiceWheel ? '<p>' + html(room.practiceSummaryNote) + '</p>' : '';
  return title + '<div class="layout"><section class="panel">' + steps + '<h3>' + resultHeading + '</h3>' +
    practiceNote + number + scoreTable(room.summary, false, room.factors, isCoach) + '<div class="actions">' +
    (!isCoach && !archived && !room.receipt.finishedAt ? button('shared-autoevaluacion', 'Continuar a mi autoevaluación', true) : '') +
    (isCoach ? button('shared-dialogo', 'Ir al diálogo del equipo', true) : '') +
    (room.receipt.dialogueAt ? button('shared-analisis', 'Ver fortalezas y plan') +
      button('shared-retos', 'Retos del equipo', Boolean(room.challengesStarted)) : '') +
    '</div></section>' + wheelPanel('Rueda grupal consolidada') + '</div>' + live;
}

const factorGroups = {
  mejora: { title: 'Puntajes más bajos', guidance: 'Elijan de 1 a 3 factores que quieran mejorar.' },
  aplicada: { title: 'Puntajes más altos', guidance: 'Elijan de 1 a 3 factores en los que el equipo se destaca.' },
};

const teamNote = (attribute, label, value, editable, required = false) =>
  '<label class="field">' + label + '<textarea ' + attribute + ' maxlength="2000"' +
  (editable ? (required ? ' required' : '') : ' readonly') + '>' + html(value) + '</textarea></label>';

function ownSelfRows() {
  return room.selfScores.map(current => ({ current, goal: 10 }));
}

function guidedDialogue() {
  const editable = room.receipt && !session.archivedAt && !room.archived && !room.receipt.finishedAt && !room.receipt.dialogueAt;
  const ready = !session.expectedCount || (room.selfExpected > 0 && room.selfCount === room.selfExpected);
  const charts = !isCoach ? '<div class="layout dialogue-wheels"><div>' + wheelPanel('Promedio del equipo') +
    '<details class="panel stacked"><summary>Ver promedios por factor</summary>' +
    scoreTable(room.summary, false, room.factors) + '</details></div>' +
    (room.selfScores ? '<div id="private-self-wheel">' + wheelPanel('Mi rueda individual') +
      '<details class="panel stacked"><summary>Ver mi autoevaluación por factor</summary>' +
      scoreTable(ownSelfRows(), false, room.factors) + '</details></div>' : '') +
    '</div>' : '';
  return charts + '<section class="panel stacked"><h2 tabindex="-1">Preguntas del diálogo</h2>' +
    '<ol>' + roomQuestions.map(question => '<li class="spaced">' + html(question) + '</li>').join('') + '</ol>' +
    (!room.receipt ? '<p class="callout">El diálogo se habilitará cuando esté listo el resultado grupal.</p>' : '') +
    '<form id="shared-dialogue"><div class="actions">' +
    (isCoach ? button('shared-sala', 'Volver a la rueda grupal') : '') +
    (!isCoach && !room.selfScores && !room.archived && !room.receipt.finishedAt ? button('shared-autoevaluacion', 'Hacer mi autoevaluación', true) : '') +
    (editable ? '<button type="submit" id="save-shared-dialogue" class="button' + (isCoach ? '' : ' primary') +
      '"' + (ready ? '' : ' disabled') + '>Continuar a fortalezas</button>' +
      (isCoach ? '<button type="submit" name="next" value="retos" class="button primary"' +
        (ready ? '' : ' disabled') + '>Continuar a Retos</button>' : '') :
      (room.receipt ? button('shared-analisis', 'Ver fortalezas y plan') : '') +
      (isCoach || room.receipt?.dialogueAt ? button('shared-retos', 'Ver Retos del equipo') : '')) + '</div>' +
    (editable && session.expectedCount ? '<p id="shared-progress" class="small muted spaced" role="status">' + sharedProgress() + '</p>' : '') +
    '</form></section>' +
    (isCoach ? '<section class="panel stacked" id="coach-live-people">' + coachLivePeople() + '</section>' : '');
}

function teamDevelopment() {
  const editable = !session.archivedAt && !room.archived && !room.receipt.finishedAt;
  const groups = Object.entries(factorGroups).map(([use, labels]) => {
    const direction = use === 'mejora' ? 1 : -1;
    const ranked = room.factors.map((factor, index) => ({ factor, score: room.summary[index].current }))
      .filter(row => practiceWheel || typeof row.score === 'number')
      .sort((a, b) => direction * (a.score - b.score));
    const chosen = teamDraft.selections.filter(row => row.use === use);
    const chooser = editable ? '<div class="development-slots">' + [0, 1, 2].map(slot => {
      const current = chosen.find(row => row.slot === slot)?.factor || '';
      return '<label class="field">Factor ' + (slot + 1) +
        '<select id="factor-' + use + '-' + slot + '" data-development-use="' + use + '" data-development-slot="' + slot + '">' +
        '<option value="">Seleccionen un factor</option>' + ranked.map(row => {
          const taken = chosen.some(item => item.factor === row.factor && item.slot !== slot);
          return '<option value="' + html(row.factor) + '"' + (row.factor === current ? ' selected' : '') +
            (taken ? ' disabled' : '') + '>' + html(row.factor) + ' · ' + fmt(row.score) + '</option>';
        }).join('') + '</select></label>';
    }).join('') + '</div>' : '';
    const cards = chosen.map(row => {
      const index = teamDraft.selections.indexOf(row);
      const score = ranked.find(item => item.factor === row.factor)?.score;
      const options = strengths.flatMap((label, strength) => !editable && !row.strengths.includes(strength) ? [] : '<label class="choice"><input type="checkbox" name="strength" value="' +
        strength + '"' + (row.strengths.includes(strength) ? ' checked' : '') + (editable ? '' : ' disabled') +
        '> ' + html(label) + '</label>').join('');
      return '<article class="development-card" data-development-index="' + index + '"><div class="room-title"><h4 tabindex="-1">' +
        html(row.factor) + ' <span class="development-score">' + fmt(score) + ' / 10</span></h4>' +
        (editable ? button('development-remove-' + index, 'Quitar') : '') + '</div>' +
        '<fieldset class="virtue"><legend>' + (use === 'mejora' ? 'Fortalezas que pondremos en práctica' : 'Fortalezas que ya usamos') +
        '</legend><div class="development-choices">' + options + '</div></fieldset></article>';
    }).join('');
    return '<section class="development-group"><h3>' + labels.title + '</h3><p>' + labels.guidance + '</p>' + chooser + cards + '</section>';
  }).join('');
  return '<div class="room-title"><h2 tabindex="-1">Fortalezas y acuerdos del equipo</h2>' +
    button('room-refresh', 'Actualizar sala') + '</div><div class="layout development-layout">' +
    '<aside class="development-wheel">' + wheelPanel('Rueda grupal') + '<div class="panel stacked">' + teamExtremes() + '</div></aside>' +
    '<section class="panel"><form id="team-development"><p>Asocien al menos una fortaleza a cada factor acordado.</p>' +
    groups + '<section id="development-summary" class="spaced">' + developmentSummary() + '</section>' +
    '<h3 class="spaced">Reflexión final y plan de acción</h3>' +
    planQuestions.map((question, index) => teamNote('data-plan-answer="' + index + '"', question, planDraft[index], editable, true)).join('') +
    '<p class="inline-error" id="development-error" role="alert" hidden></p><div class="actions">' +
    button('shared-dialogo', 'Ver diálogo') +
    (room.receipt.dialogueAt ? button('shared-retos', 'Retos del equipo') : '') +
    (editable ? '<button class="button" type="submit" name="intent" value="save" formnovalidate>Guardar borrador</button>' +
      '<button class="button primary" type="submit" name="intent" value="finish" formnovalidate>Finalizar diagnóstico</button>' : '') +
    (room.receipt.finishedAt ? button('download-diagnosis', 'Descargar Diagnóstico en PDF', true) : '') +
    '</div></form></section></div>';
}

function developmentSummary() {
  const rows = Object.keys(factorGroups).flatMap(use => teamDraft.selections.filter(row => row.use === use)).map(row => {
    const score = room.summary[room.factors.indexOf(row.factor)]?.current;
    return '<tr><td>' + (row.use === 'mejora' ? 'Para mejorar' : 'Ya aplicadas') + '</td><th scope="row">' +
      html(row.factor) + '</th><td>' + fmt(score) + '</td><td>' +
      (row.strengths.length ? row.strengths.map(index => html(strengths[index])).join(', ') : 'Pendiente de seleccionar') + '</td></tr>';
  });
  return '<h3>Resumen de factores y fortalezas</h3>' + (rows.length ?
    '<div class="score-wrap"><table class="rating-table"><thead><tr><th scope="col">Uso</th><th scope="col">Factor</th>' +
    '<th scope="col">Puntaje / 10</th><th scope="col">Fortalezas</th></tr></thead><tbody>' +
    rows.join('') + '</tbody></table></div>' : '<p class="muted">Los factores elegidos aparecerán aquí.</p>');
}

function developmentIssue() {
  for (const [use, labels] of Object.entries(factorGroups)) {
    const chosen = teamDraft.selections.filter(row => row.use === use);
    if (!chosen.length) return { message: 'Seleccionen al menos un factor en «' + labels.title + '».', target: '#factor-' + use + '-0' };
    if (chosen.length > 3) return { message: 'Dejen máximo tres factores en «' + labels.title + '».', target: '#factor-' + use + '-0' };
    const missing = chosen.find(row => !row.strengths.length);
    if (missing) return { message: 'Seleccionen al menos una fortaleza para «' + missing.factor + '» en «' + labels.title + '».',
      target: '[data-development-index="' + teamDraft.selections.indexOf(missing) + '"] input' };
  }
  const missing = planDraft.findIndex(value => !value.trim());
  if (missing >= 0) return { message: 'Completen esta pregunta del plan de acción. ' + planQuestions[missing],
    target: '[data-plan-answer="' + missing + '"]' };
  return null;
}

async function downloadDiagnosis() {
  if (!room.receipt.finishedAt) return;
  const { saveDiagnosisPdf } = await import('/informe.js');
  const answered = (questions, answers) => questions.map((question, index) => ({ question, answer: answers[index] })).filter(item => item.answer);
  const scores = room.factors.map((factor, index) => ({ factor, team: room.summary[index].current }));
  await saveDiagnosisPdf({
    team: session.name,
    scores,
    wheelImage: app.querySelector('.development-wheel canvas')?.toDataURL('image/png'),
    selections: (room.receipt.selections || []).map(item => ({
      ...item, score: scores.find(row => row.factor === item.factor)?.team,
      strengths: item.strengths.map(index => strengths[index]),
    })),
    dialogue: answered(roomQuestions, room.receipt.reflections || []),
    conclusions: answered(questions.slice(6), room.receipt.conclusions || []),
    teamPlan: answered(planQuestions, room.receipt.plan || []),
  });
}

function sharedProgress() {
  if (!room.receipt && session.expectedCount && !room.strengthsReady) {
    return room.strengthCount + ' de ' + room.expectedCount + ' integrantes guardaron sus fortalezas';
  }
  return room.receipt ? room.selfCount + ' de ' + room.selfExpected + ' autoevaluaciones guardadas' :
    room.responseCount + ' de ' + room.expectedCount + ' calificaciones recibidas';
}

function teamRoom() {
  if (!room) return '<section class="panel"><h2>Rueda de Equipos · Grupal</h2><p class="muted">Cargando la sala…</p>' + button('room-refresh', 'Actualizar sala') + '</section>';
  if (room.groupDeleted) return '<section class="panel"><h2 tabindex="-1">Resultado grupal eliminado</h2>' +
    '<p>Las respuestas individuales se conservan. Para evaluar al equipo de nuevo, crea una nueva ronda.</p>' +
    (isCoach ? '<div class="actions">' + button('view-results', 'Ver respuestas individuales') +
      button('restart-session', 'Iniciar nueva ronda', true) + '</div>' : '') + '</section>';
  if ((isCoach || room.receipt?.dialogueAt) && sharedStage === 'retos') {
    return '<div id="retos" data-coach="' + isCoach + '"><p data-reto-loading role="status">Cargando Retos del equipo…</p>' +
      '<div data-reto-wheel hidden></div></div>';
  }
  if (room.receipt && sharedStage === 'mi-rueda' && !isCoach) return guidedDialogue();
  if ((isCoach || room.receipt) && sharedStage === 'dialogo') return guidedDialogue();
  if (room.receipt && ['analisis', 'desarrollo'].includes(sharedStage)) {
    return room.receipt.dialogueAt || room.receipt.finishedAt || room.archived || session.archivedAt ? teamDevelopment() : guidedDialogue();
  }
  if (session.expectedCount || room.receipt) return sharedRoom();
  const title = '<div class="room-title"><h2 tabindex="-1">Rueda de Equipos · Grupal · ' + html(session.name) +
    '</h2>' + button('room-refresh', 'Actualizar sala') + '</div>';
  if (!room.factorsReady) return title + factorSetup(room.archived || session.archivedAt) +
    (isCoach ? '<section class="panel stacked" id="coach-live-people">' + coachLivePeople() + '</section>' : '');
  const coachTools = !session.archivedAt ? '<section class="panel" id="room-consensus" tabindex="-1">' +
      '<h3>Calificar por consenso</h3><p>Registra un puntaje acordado por cada factor para publicar el consenso.</p>' +
      '<form id="room-coach-ballot">' + scoreTable(roomBallot.scores, true, roomFactors, true) +
      '<div class="actions">' + button('save-room-draft', 'Guardar borrador') +
      '<button type="submit" class="button primary"' + (room.participantCount ? '' : ' disabled') + '>Publicar resultado grupal</button></div></form>' +
      '<p id="room-consensus-wait" class="callout spaced"' + (room.participantCount ? ' hidden' : '') + '>Recibe al menos un perfil individual para publicar.</p></section>' : '';
  const ballot = room.ownReady ? '<section class="panel"><p>Tu calificación se registró. El promedio estará disponible cuando se publique el resultado.</p></section>' :
    '<section class="panel" id="room-participant-rating" tabindex="-1"><h3>Tu calificación del equipo</h3>' +
    (scoreReview === 'room-ballot' ? reviewScores('room-ballot', roomBallot.scores, 'Revisa tu calificación del equipo', 'Confirmar y enviar') :
      '<form id="room-ballot">' + scoreTable(roomBallot.scores, true, roomFactors, true) +
      '<div class="actions">' + button('save-room-draft', 'Guardar borrador') +
      '<button class="button primary" type="submit">Revisar respuestas</button></div></form>') + '</section>';
  return title + '<div class="layout"><div>' + (isCoach ? coachTools : ballot) +
    (!session.archivedAt ? '<section class="panel stacked" id="group-send-panel">' + groupSendPanel() + '</section>' : '') +
    '</div>' + (isCoach ? '<div>' + wheelPanel('Rueda grupal en vivo') +
      '<section class="panel stacked" id="room-live">' + roomSummary() + '</section>' +
      '<section class="panel stacked" id="coach-live-people">' + coachLivePeople() + '</section></div>' : '') + '</div>';
}

function groupSendPanel() {
  const heading = '<h3>Resultado grupal</h3>';
  const progress = '<p class="score-state">' + room.readyCount + ' de ' + room.participantCount + ' calificaciones recibidas</p>';
  if (!room.participantCount || room.readyCount < room.participantCount) {
    return heading + progress + '<p>El promedio se puede publicar cuando todos hayan enviado su calificación.</p>';
  }
  return heading + progress + button('send-room', 'Publicar promedio grupal', true);
}

function teamExtremes() {
  const values = room.summary.map(item => item.current).filter(value => typeof value === 'number');
  if (!values.length) return '';
  const low = Math.min(...values);
  const high = Math.max(...values);
  const namesAt = value => room.factors.filter((_, index) => room.summary[index].current === value).map(html).join(', ');
  return '<div class="layout team-extremes"><section class="virtue"><h3>Puntaje más bajo · ' + fmt(low) + '</h3><p>' +
    namesAt(low) + '</p></section><section class="virtue"><h3>Puntaje más alto · ' + fmt(high) + '</h3><p>' +
    namesAt(high) + '</p></section></div>';
}

let roomRequestId = 0;

async function refreshRoom(full = false, keepDraft = false) {
  if (roomLoading && !full) return;
  const generation = ++roomRequestId;
  roomLoading = generation;
  try {
    const data = await request('/room');
    if (view !== 'sala' || generation !== roomRequestId) return;
    if (session.expectedCount || data.receipt) {
      const changedStage = !room || JSON.stringify(data.factors) !== JSON.stringify(roomFactors) ||
        Boolean(data.receipt) !== Boolean(room.receipt) || data.strengthsReady !== room.strengthsReady || data.factorsReady !== room.factorsReady || data.ownReady !== room.ownReady || data.archived !== room.archived || data.groupDeleted !== room.groupDeleted ||
        data.receipt?.dialogueAt !== room.receipt?.dialogueAt || data.receipt?.finishedAt !== room.receipt?.finishedAt ||
        data.challengesStarted !== room.challengesStarted;
      const changedDraft = data.receipt?.version !== room?.receipt?.version && !analysisDirty;
      if (full || changedStage || changedDraft) {
        if (changedStage) scoreReview = '';
        syncRoom(data, (keepDraft || (!room?.receipt && roomDirty)) &&
          data.receipt?.dialogueAt === room?.receipt?.dialogueAt);
        render();
      } else {
        const peopleChanged = JSON.stringify(room.people) !== JSON.stringify(data.people);
        room = data;
        const people = app.querySelector('#coach-live-people');
        if (people && peopleChanged) people.innerHTML = coachLivePeople();
        const progress = app.querySelector('#shared-progress');
        if (progress) progress.textContent = sharedProgress();
        if (!busy && session.expectedCount) app.querySelectorAll('#shared-dialogue [type="submit"]').forEach(save => {
          save.disabled = !room.selfExpected || room.selfCount !== room.selfExpected;
        });
      }
      return;
    }
    if (full || !room || data.groupDeleted !== room.groupDeleted || data.factorsReady !== room.factorsReady ||
        data.ownReady !== room.ownReady || JSON.stringify(data.factors) !== JSON.stringify(roomFactors) ||
        Boolean(data.receipt) !== Boolean(room.receipt)) {
      scoreReview = '';
      syncRoom(data, keepDraft || roomDirty);
      render();
      return;
    }
    if (JSON.stringify(data) === JSON.stringify(room)) return;
    room = data;
    const consensus = app.querySelector('#room-coach-ballot button[type="submit"]');
    if (consensus && !busy) {
      consensus.disabled = !room.participantCount;
      app.querySelector('#room-consensus-wait').hidden = Boolean(room.participantCount);
    }
    const people = app.querySelector('#coach-live-people');
    if (people) people.innerHTML = coachLivePeople();
    const live = app.querySelector('#room-live');
    if (live) live.innerHTML = roomSummary();
    const sendPanel = app.querySelector('#group-send-panel');
    if (sendPanel) sendPanel.innerHTML = groupSendPanel();
    drawWheel();
  } finally {
    if (roomLoading === generation) roomLoading = 0;
  }
}

let coachSessionReading = false;

async function refreshCoachSession() {
  if (coachSessionReading || !['access', 'results'].includes(view)) return;
  coachSessionReading = true;
  const currentSession = session;
  try {
    const next = await request();
    if (busy || currentSession !== session || !['access', 'results'].includes(view)) return;
    if (JSON.stringify(session) === JSON.stringify(next)) return;
    const active = document.activeElement;
    if (view === 'access' && app.querySelector('#session-delete[open]')) return;
    session = next;
    render();
    if (active?.dataset.action) app.querySelector('[data-action="' + active.dataset.action + '"]')?.focus({ preventScroll: true });
  } finally {
    coachSessionReading = false;
  }
}

function refreshSessionView() {
  if (view === 'sala') {
    refreshRoom().catch(() => {});
    retos.refresh().catch(() => {});
  } else if (isCoach) refreshCoachSession().catch(() => {});
}

function startRoomPolling() {
  if (view !== 'sala' && !isCoach) {
    clearInterval(roomTimer);
    roomTimer = null;
    return;
  }
  if (!roomTimer) roomTimer = setInterval(() => {
    if (!busy && !document.hidden) refreshSessionView();
  }, 2500);
  if (view === 'sala' && !room) refreshRoom(true).catch(error => notify(error.message, true));
}

document.addEventListener('visibilitychange', () => {
  if (!busy && !document.hidden && sessionId) refreshSessionView();
});

async function publishRoom(payload, control) {
  const label = control.textContent;
  control.textContent = 'Enviando resultados…';
  try {
    const { receipt } = await request('/room-send', 'POST', payload);
    ++roomRequestId;
    roomLoading = 0;
    syncRoom({ ...room, receipt, factors: receipt.factors, summary: receipt.summary, responseCount: receipt.responseCount });
    render();
    app.querySelector('#room-results-next')?.focus();
    notify('Resultados grupales enviados al Coach. Continúen con Fortalezas de Carácter.');
  } finally {
    control.textContent = label;
  }
}

const wheelExplorerStages = [
  ['registro', 'Registro'], ['fortalezas', 'Fortalezas'], ['factores', 'Factores de la rueda'],
  ['calificacion', 'Calificación del equipo'], ['rueda-grupal', 'Rueda grupal'],
  ['autoevaluacion', 'Autoevaluación'], ['dialogo', 'Diálogo'], ['analisis', 'Fortalezas y acuerdos'],
  ['cierre', 'Resultado grupal'],
];
const exampleWheelRatings = [7, 8, 6, 7, 6, 8, 5, 9];
let wheelStage = 'registro';
let wheelExplorer;
let wheelExplorerContent;

function renderWheelExplorer() {
  view = ['registro', 'fortalezas'].includes(wheelStage) ? wheelStage : 'sala';
  if (view === 'sala') {
    sharedStage = wheelStage === 'cierre' ? 'analisis' : wheelStage;
    room.factorsReady = wheelStage !== 'factores';
    const ratings = roomBallot.scores.map(({ current }) =>
      Number.isInteger(current) && current >= 1 && current <= 10 ? current : null);
    room.summary = ratings.map((current, index) => ({ current: current ?? exampleWheelRatings[index], goal: 10 }));
    const entered = ratings.filter(current => current !== null).length;
    room.practiceSummaryNote = !entered ? 'Esta rueda muestra puntajes de ejemplo.' :
      entered === ratings.length ? 'Esta rueda muestra las calificaciones que ingresaste en el Explorador.' :
        'Esta rueda muestra tus calificaciones. Los factores sin un puntaje válido muestran valores de ejemplo.';
    room.receipt = ['factores', 'calificacion'].includes(wheelStage) ? null :
      { dialogueAt: sharedStage === 'analisis', finishedAt: wheelStage === 'cierre',
        selections: teamDraft.selections, plan: planDraft };
    room.selfScores = wheelStage === 'dialogo' ? selfDraft?.map(row => row.current) ?? emptyScores().map(() => '') : null;
  }
  const screens = { registro: registration, fortalezas: strengthPicker, sala: teamRoom };
  wheelExplorerContent.innerHTML = screens[view]();
  wheelExplorerContent.querySelectorAll('form').forEach(form => { form.noValidate = true; });
  wheelExplorerContent.querySelector('[data-action="finish-ranking"], #save-shared-dialogue')?.removeAttribute('disabled');
  drawWheel();
}

function setupWheelExplorer(target) {
  session = { name: '', factors: soloFactors, expectedCount: true };
  participant = blankParticipant();
  room = {
    factors: [...soloFactors], summary: emptyScores(), strengthsReady: true, expectedCount: 0,
    responseCount: 0, selfCount: 0, selfExpected: 0,
  };
  roomFactors = room.factors;
  roomBallot = { scores: emptyScores() };
  teamDraft = { selections: [] };
  planDraft = planQuestions.map(() => '');
  wheelExplorerContent = target;
  const hash = location.hash.slice(1);
  const legacy = { rueda: 'calificacion', resultado: 'rueda-grupal', sala: 'rueda-grupal' };
  const requested = legacy[hash] || hash;
  wheelExplorer = explorerStages(target, wheelExplorerStages, stage => {
    wheelStage = stage;
    scoreReview = '';
    renderWheelExplorer();
  }, wheelExplorerStages.some(([key]) => key === requested) ? requested : 'registro');

  target.addEventListener('input', event => {
    if (event.target.name === 'person') participant.name = event.target.value;
  });
  target.addEventListener('submit', event => {
    event.preventDefault();
    event.stopPropagation();
    const next = {
      register: 'fortalezas', 'shared-factors': 'calificacion',
      'shared-dialogue': 'analisis',
    }[event.target.id];
    if (next) { wheelExplorer(next); return; }
    if (event.target.id === 'team-development' && event.submitter?.value === 'finish') wheelExplorer('cierre');
    if (['shared-rating', 'shared-self'].includes(event.target.id)) {
      if (scoreReview !== event.target.id) {
        scoreReview = event.target.id;
        renderWheelExplorer();
        app.querySelector('#score-review-title').focus();
      } else {
        wheelExplorer(scoreReview === 'shared-rating' ? 'rueda-grupal' : 'dialogo');
      }
    }
  });
  target.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (link) {
      event.preventDefault();
      event.stopPropagation();
      const stage = link.hash.slice(1);
      wheelExplorer(stage === 'inicio' ? 'registro' : stage);
      return;
    }
    const action = event.target.closest('[data-action]')?.dataset.action;
    const next = {
      'finish-ranking': 'factores', 'shared-sala': 'rueda-grupal',
      'shared-autoevaluacion': 'autoevaluacion', 'shared-dialogo': 'dialogo',
      'shared-analisis': 'analisis', 'shared-retos': 'retos',
    }[action];
    if (next || ['save-room-draft', 'room-refresh'].includes(action)) {
      event.stopPropagation();
      if (next === 'retos') location.assign('/coach?explorar=retos');
      else if (next) wheelExplorer(next);
    }
  });
}

function render() {
  app.setAttribute('aria-busy', 'false');
  if (!session) return;
  if (practiceWheel) { renderWheelExplorer(); return; }
  if (!isCoach) {
    const screens = { inicio: landing, registro: registration, fortalezas: strengthPicker, rueda: individual, resultado: individualResult, sala: teamRoom };
    view = selectedStep();
    if (view === 'sala') {
      sharedStage = ['autoevaluacion', 'mi-rueda', 'dialogo', 'desarrollo', 'analisis', 'retos'].includes(location.hash.slice(1)) ?
        location.hash.slice(1) : 'sala';
    }
    if (view === 'rueda' && session.groupSent && participant.sent) view = 'resultado';
    document.body.dataset.screen = view;
    app.innerHTML = screens[view]();
    drawWheel();
    if (app.querySelector('#retos')) retos.mount(room, wheelPanel('Rueda grupal')).catch(error => notify(error.message, true));
    startRoomPolling();
    return;
  }
  document.body.dataset.screen = 'coach';
  const tabs = session.individualIntake ? [['results', 'Resultados individuales']] :
    [['access', 'Sesión'], ['results', 'Resultados individuales'], ['sala', 'Rueda grupal'], ['dialogo', 'Diálogo'],
      ...(!session.expectedCount && (session.groupSent || session.group) ? [['group', 'Consenso del coach'], ['strengths', 'Plan del coach']] : [])];
  const screens = { access, results, group: groupView, strengths: strengthsView, sala: teamRoom };
  const content = screens[view]();
  const inChallenges = view === 'sala' && sharedStage === 'retos';
  const activeTab = view === 'sala' ? (sharedStage === 'dialogo' ? 'dialogo' : 'sala') : view;
  const navigation = inChallenges ? coachNavigation('equipos', coachRetosPath, 'Retos del equipo') :
    coachNavigation('equipos', coachWheelPath, 'Rueda de Equipos');
  app.innerHTML = navigation + (inChallenges ? '' : '<nav class="tabs" aria-label="Etapas de la sesión">' + tabs.map(([id, label]) =>
    '<button class="tab' + (activeTab === id ? ' active' : '') + '" type="button" data-action="view-' + id + '"' +
    (activeTab === id ? ' aria-current="page"' : '') + '>' + label + '</button>').join('') + '</nav>') +
    (view === 'sala' && !session.individualIntake && !inChallenges ?
      '<div class="coach-back"><div class="coach-nav-links">' + button('open-delete-session', 'Eliminar sesión') +
      (!session.groupDeleted && (room?.receipt || session.groupSent || session.group) ?
        button('delete-group-result', 'Eliminar resultado grupal') : '') + '</div></div>' : '') +
    (session.archivedAt && ['group', 'strengths'].includes(view) ?
      '<p class="callout">Sesión archivada. Los resultados se conservan para consulta.</p><fieldset class="unframed" disabled>' + content + '</fieldset>' : content);
  drawWheel();
  if (app.querySelector('#retos')) retos.mount(room, wheelPanel('Rueda grupal')).catch(error => notify(error.message, true));
  startRoomPolling();
}

async function perform(task, control) {
  if (busy) return;
  busy = true;
  if (control) control.disabled = true;
  notify();
  try { await task(); } catch (error) { notify(error.message || 'Intenta nuevamente.', true); }
  finally { busy = false; if (control) control.disabled = false; }
}

async function refresh() {
  const updated = await request();
  session = updated;
  if (!groupDirty) group = updated.group || emptyGroup();
  render();
  notify('Se actualizaron las respuestas y fortalezas recibidas.');
}

function clearGap(index, row) {
  const cell = app.querySelector('[data-gap="' + index + '"]');
  if (cell) cell.textContent = fmt(numericScore(row.current) && numericScore(row.goal) ? row.goal - row.current : '');
}

function addAssignment(card, target) {
  const [person, index] = (card || '').split(':');
  const strength = Number(index);
  if (!session.participants.some(entry => entry.id === person && entry.strengths.includes(strength)) || !targets()[target]) {
    notify('Selecciona una tarjeta y un área de la rueda.', true);
    return;
  }
  const use = app.querySelector('#assign-use').value;
  const existing = group.assignments.some(entry => entry.target === target && entry.person === person && entry.strength === strength && entry.use === use);
  if (existing) { notify('Esa fortaleza ya está asignada al área con el mismo propósito.'); return; }
  group.assignments.push({ target, person, strength, use });
  groupDirty = true;
  selectedCard = null;
  render();
  app.querySelector('#assign-target').value = String(target);
  app.querySelector('#assign-use').value = use;
  notify(strengths[strength] + ' vinculada a ' + targets()[target] + '. Guarda el plan para conservarla.');
}

async function saveParticipant() {
  const { name, scores, strengths: ranking, contribution, extra } = participant;
  const normalized = value => value.trim().normalize('NFC').toLowerCase();
  const names = [...session.factors, ...extra.map(row => row.name)].map(normalized);
  const repeated = extra.findIndex((_, index) => {
    const item = names[session.factors.length + index];
    return !item || names.indexOf(item) !== session.factors.length + index;
  });
  if (repeated >= 0) {
    app.querySelector('[data-personal-name="' + repeated + '"]')?.focus();
    throw new Error('Revisa el factor propio ' + (repeated + 1) + '. Escribe un nombre distinto o pulsa «Quitar» si no quieres agregarlo.');
  }
  if (ranking.length !== strengthCount) throw new Error('Selecciona tus cinco fortalezas antes de completar tu evaluación.');
  if (!name.trim() || ![...scores, ...extra].every(row => numericScore(row.current))) throw new Error('Completa el nombre y todos los puntajes antes de enviar.');
  if (!participantKey) {
    participantKey = token();
    try { localStorage.setItem(participantKeyName, participantKey); } catch {}
  }
  const receipt = await request(sessionId ? '/participant' : '/individual-send', 'PUT',
    { name, scores, strengths: ranking, contribution, extra, revision: responseRevision });
  session.response = { name, scores, strengths: ranking, contribution, extra, submittedAt: receipt.submittedAt };
  participant.submittedAt = receipt.submittedAt;
  participant.saved = true;
  participant.sent = true;
  saveDraft();
  participantDirty = false;
  showStep('resultado');
  notify('Resultados individuales enviados al Coach.');
}

async function saveGroup(plan) {
  const form = app.querySelector('#group');
  if (form && !form.reportValidity()) return;
  if (plan && !group.priorities.length) throw new Error('Elijan uno o dos focos en Diagnóstico grupal antes de guardar el plan.');
  if (!group.scores.every(row => numericScore(row.current) && numericScore(row.goal))) {
    throw new Error('Completa los ocho puntajes actuales en Diagnóstico grupal.');
  }
  await request('/group', 'PUT', group);
  groupDirty = false;
  notify(plan ? 'Plan de mejora guardado.' : 'Diagnóstico grupal guardado.');
}

app.addEventListener('submit', event => {
  event.preventDefault();
  const form = event.target;
  if (form.id === 'coach-auth') perform(async () => {
    const data = new FormData(form);
    const action = form.dataset.mode;
    const password = data.get('password');
    if (action === 'setup' && password !== data.get('confirm-password')) throw new Error('Confirma la misma contraseña.');
    await request('/coach-auth', 'POST', { action, username: data.get('username'), password, code: data.get('code') });
    location.reload();
  }, event.submitter);
  if (form.id === 'create') perform(async () => {
    const data = new FormData(form);
    const error = form.querySelector('#create-error');
    error.hidden = true;
    try {
      const teamId = data.get('teamId') || '';
      const created = await request('', 'POST', {
        name: data.get('team'),
        factors: soloFactors,
        expectedCount: Number(data.get('expected')),
        ...(teamId ? { teamId } : {}),
      });
      location.assign('/coach?sesion=' + created.id);
    } catch (problem) {
      error.textContent = problem.message;
      error.hidden = false;
    }
  }, event.submitter);
  if (form.id === 'join-room') perform(async () => {
    const error = form.querySelector('.inline-error');
    error.hidden = true;
    try {
      const code = new FormData(form).get('code').trim();
      if (logrosRoute) await openLogros(code);
      else if (reinvencionRoute) await openReinvencion(code);
      else if (retosRoute) await openRetos(code);
      else await joinSession(code);
    }
    catch (problem) {
      error.textContent = problem.message;
      error.hidden = false;
    }
  }, event.submitter);
  if (form.id === 'team-development') perform(async () => {
    const error = form.querySelector('#development-error');
    error.hidden = true;
    const final = event.submitter?.value === 'finish';
    const issue = final && developmentIssue();
    if (issue) {
      error.textContent = issue.message;
      error.hidden = false;
      const input = form.querySelector(issue.target);
      input?.setAttribute('aria-describedby', 'development-error');
      input?.focus();
      return;
    }
    try {
      await request('/room-analysis', 'PUT', { ...teamDraft, plan: planDraft, final, version: analysisVersion });
      analysisDirty = false;
      await refreshRoom(true);
      if (final) app.querySelector('[data-action="download-diagnosis"]')?.focus();
      notify(final ? 'Diagnóstico finalizado. Ya pueden descargar el PDF.' : 'Borrador grupal guardado.');
    } catch (problem) {
      error.textContent = problem.message;
      error.hidden = false;
    }
  }, event.submitter);
  if (form.id === 'shared-factors') perform(async () => {
    try {
      const extras = factorDraft.map((name, index) => ({ name: name.trim(), description: factorNotes[index].trim() })).filter(row => row.name);
      await request('/room-factors', 'PUT', { names: extras.map(row => row.name), descriptions: extras.map(row => row.description) });
      await refreshRoom(true);
      notify('Factores confirmados. Todos pueden enviar su calificación.');
    } catch (problem) {
      if (problem.status === 409) await refreshRoom(true);
      throw problem;
    }
  }, event.submitter);
  if (['shared-rating', 'shared-self', 'room-ballot'].includes(form.id) && scoreReview !== form.id) {
    scoreReview = form.id;
    render();
    app.querySelector('#score-review-title')?.focus();
    return;
  }
  if (form.id === 'shared-rating') perform(async () => {
    const scores = roomBallot.scores.slice(0, 8);
    const extra = roomBallot.scores.slice(8).map((row, index) => ({ ...row, name: room.factors[index + 8] }));
    await request('/participant', 'PUT', { name: participant.name, scores, extra, strengths: participant.strengths,
      contribution: '', revision: responseRevision });
    roomDirty = false;
    scoreReview = '';
    saveLocal(roomDraftKey, null);
    participant.sent = true;
    participant.scores = emptyScores();
    participant.extra = [];
    saveDraft();
    await refreshRoom(true);
    notify(room.receipt ? 'Se guardó la última calificación y se calculó el promedio del equipo.' : 'Tu calificación se guardó y el coach ya puede consultarla.');
  }, event.submitter);
  if (form.id === 'shared-self') perform(async () => {
    await request('/room-self', 'PUT', { scores: selfDraft.map(row => row.current) });
    selfDraft = null;
    scoreReview = '';
    await refreshRoom(true);
    showStep('dialogo');
    notify('Tu autoevaluación se guardó.');
  }, event.submitter);
  if (form.id === 'shared-dialogue') perform(async () => {
    await request('/room-dialogue', 'PUT', { version: analysisVersion });
    analysisDirty = false;
    const next = isCoach && event.submitter?.value === 'retos' ? 'retos' : 'analisis';
    if (next === 'retos') await request('/room-retos', 'PUT', { kind: 'start' });
    await refreshRoom(true);
    showSharedStage(next);
    notify(next === 'retos' ? 'El equipo ya puede entrar a Retos.' : 'Diálogo guardado. Ya pueden trabajar con las fortalezas del equipo.');
  }, event.submitter);
  if (form.id === 'room-coach-ballot') perform(async () => {
    if (!window.confirm('¿Publicar los puntajes acordados como resultado final? Se cerrará la calificación grupal y el equipo podrá continuar a Fortalezas.')) return;
    await publishRoom({ factors: roomFactors, scores: roomBallot.scores.map(row => row.current) }, event.submitter);
    saveLocal(roomDraftKey + '-consenso', null);
  }, event.submitter);
  if (form.id === 'room-ballot') perform(async () => {
    const scores = roomBallot.scores.slice(0, 8).map(row => row.current);
    const extra = roomBallot.scores.slice(8).map((row, index) => ({ ...row, name: roomFactors[index + 8] }));
    await request('/room-ballot', 'PUT', { scores, extra, proposals: [], reflections: roomBallot.reflections });
    roomDirty = false;
    scoreReview = '';
    saveLocal(roomDraftKey, null);
    await refreshRoom(true);
    notify('Tu calificación se guardó.');
  }, event.submitter);
  if (form.id === 'register') {
    const name = new FormData(form).get('person').trim();
    if (!name) { notify('Escribe tu nombre para continuar.', true); return; }
    if (participant.name !== name) { participant.saved = false; participant.sent = false; }
    participant.name = name;
    saveDraft();
    notify(localSaved ? '' : 'Tu navegador tiene desactivado el almacenamiento. Puedes continuar en esta pestaña.');
    showStep('fortalezas');
  }
  if (form.id === 'individual') perform(async () => {
    const error = form.querySelector('#individual-error');
    error.hidden = true;
    try { await saveParticipant(); }
    catch (problem) { error.textContent = problem.message; error.hidden = false; }
  }, event.submitter);
  if (form.id === 'delete-session') perform(async () => {
    const error = form.querySelector('.inline-error');
    error.hidden = true;
    try {
      await request('/delete-session', 'DELETE', { confirm: new FormData(form).get('confirmation').trim() });
    } catch (problem) {
      error.textContent = problem.message;
      error.hidden = false;
      return;
    }
    groupDirty = participantDirty = roomDirty = analysisDirty = false;
    location.assign(coachWheelPath + '&eliminada=1#resultados');
  }, event.submitter);
  if (form.id === 'group') perform(() => saveGroup(false), event.submitter);
});

app.addEventListener('input', event => {
  const input = event.target;
  if (input.closest('#team-development')) {
    const card = input.closest('[data-development-index]');
    if (input.name === 'strength' && card) {
      teamDraft.selections[Number(card.dataset.developmentIndex)].strengths =
        Array.from(card.querySelectorAll('[name="strength"]:checked'), item => Number(item.value));
      app.querySelector('#development-summary').innerHTML = developmentSummary();
      analysisDirty = true;
    }
    if (input.matches('[data-plan-answer]')) {
      planDraft[Number(input.dataset.planAnswer)] = input.value;
      analysisDirty = true;
    }
    return;
  }
  if (input.matches('[data-factor-note]')) factorNotes[Number(input.dataset.factorNote)] = input.value;
  if (input.matches('[data-shared-factor]')) factorDraft[Number(input.dataset.sharedFactor)] = input.value;
  if (input.matches('[data-score]') && input.closest('#shared-self')) {
    const index = Number(input.dataset.score.split(':')[0]);
    selfDraft[index].current = Number.isNaN(input.valueAsNumber) ? '' : input.valueAsNumber;
    clearGap(index, selfDraft[index]);
    drawWheel();
    return;
  }
  if (input.matches('[data-score]')) {
    const [raw, kind] = input.dataset.score.split(':');
    const index = Number(raw);
    const owner = isCoach ? group : participant;
    const row = view === 'sala' ? roomBallot.scores[index] : index < 8 ? owner.scores[index] : owner.extra[index - 8];
    row[kind] = Number.isNaN(input.valueAsNumber) ? '' : input.valueAsNumber;
    if (view === 'sala') {
      roomDirty = true;
      const send = app.querySelector('[data-action="send-room"]');
      if (send && !isCoach) app.querySelector('#group-send-panel').innerHTML = groupSendPanel();
    }
    else {
      if (isCoach) groupDirty = true;
      else { participant.saved = false; participant.sent = false; saveDraft(); }
    }
    clearGap(index, row);
    drawWheel();
  }
  if (input.matches('[data-room-question]')) { roomBallot.reflections[Number(input.dataset.roomQuestion)] = input.value; roomDirty = true; }
  if (input.matches('[data-personal-name]')) {
    participant.extra[Number(input.dataset.personalName)].name = input.value;
    participant.saved = false;
    participant.sent = false;
    saveDraft();
    drawWheel();
  }
  if (input.matches('[data-contribution]')) { participant.contribution = input.value; participant.saved = false; participant.sent = false; saveDraft(); }
  if (input.matches('[data-reflection]')) {
    group.reflections[Number(input.dataset.reflection)] = input.value;
    groupDirty = true;
  }
  if (input.matches('[data-extra]')) {
    group.extra[Number(input.dataset.extra)].name = input.value;
    groupDirty = true;
    app.querySelector('#priority-options').innerHTML = priorityFields();
  }
});

app.addEventListener('change', event => {
  const input = event.target;
  if (input.matches('[data-development-slot]')) {
    const { developmentUse: use, developmentSlot } = input.dataset;
    const slot = Number(developmentSlot);
    const factor = input.value;
    const previous = teamDraft.selections.findIndex(row => row.use === use && row.slot === slot);
    if (factor && teamDraft.selections.some(row => row.use === use && row.slot !== slot && row.factor === factor)) return;
    if (previous >= 0 && teamDraft.selections[previous].factor === factor) return;
    if (previous >= 0) teamDraft.selections.splice(previous, 1);
    if (factor) teamDraft.selections.push({ use, slot, factor, strengths: [], reflection: '', continuation: '' });
    analysisDirty = true;
    render();
    app.querySelector('#factor-' + use + '-' + slot)?.focus({ preventScroll: true });
    return;
  }
  if (input.matches('[data-priority]')) {
    const index = Number(input.dataset.priority);
    if (input.checked && group.priorities.length === 2) {
      input.checked = false;
      notify('Elijan hasta dos focos prioritarios.', true);
      return;
    }
    group.priorities = input.checked ? [...group.priorities, index] : group.priorities.filter(item => item !== index);
    groupDirty = true;
    notify();
  }

});

app.addEventListener('click', event => {
  const card = event.target.closest('[data-card]');
  if (card) {
    selectedCard = selectedCard === card.dataset.card ? null : card.dataset.card;
    app.querySelectorAll('[data-card]').forEach(item => item.setAttribute('aria-pressed', String(item.dataset.card === selectedCard)));
    return;
  }
  const control = event.target.closest('[data-action]');
  if (!control) return;
  const action = control.dataset.action;
  if (action.startsWith('development-remove-')) {
    teamDraft.selections.splice(Number(action.slice('development-remove-'.length)), 1);
    analysisDirty = true;
    render();
    return;
  }
  if (action === 'download-diagnosis') { perform(downloadDiagnosis, control); return; }
  if (action === 'edit-score-review') {
    scoreReview = '';
    render();
    app.querySelector('[data-score]')?.focus();
    return;
  }
  if (action.startsWith('shared-')) {
    showSharedStage(action.slice(7));
    return;
  }
  if (action === 'save-room-draft') {
    const saved = saveLocal(isCoach ? roomDraftKey + '-consenso' : roomDraftKey, { ...roomBallot, factors: roomFactors });
    notify(saved ? 'Borrador grupal guardado en este navegador.' : 'El navegador no pudo guardar el borrador.');
    return;
  }
  if (action === 'save-individual-draft') {
    saveDraft();
    notify(localSaved ? 'Borrador guardado en este navegador.' : 'El navegador no pudo guardar el borrador.');
    return;
  }
  if (action === 'send-individual') { perform(saveParticipant, control); return; }
  if (action === 'enter-group') {
    if (sessionId && participant.sent) showStep('sala');
    return;
  }
  if (action === 'send-room') { perform(() => publishRoom(undefined, control), control); return; }
  if (action === 'open-delete-session') {
    if (!isCoach || session.individualIntake) return;
    view = 'access';
    notify();
    render();
    const details = app.querySelector('#session-delete');
    details.open = true;
    details.querySelector('[name="confirmation"]').focus();
    return;
  }
  if (action === 'delete-group-result') {
    if (!isCoach || !window.confirm('¿Eliminar definitivamente el resultado grupal, sus fortalezas y acuerdos? Las respuestas individuales se conservarán. Si quieren evaluar de nuevo, abre una nueva ronda.')) return;
    perform(async () => {
      await request('/delete-group-result', 'DELETE', { confirm: 'ELIMINAR' });
      analysisDirty = false;
      groupDirty = false;
      sharedStage = 'sala';
      await refreshRoom(true);
      notify('Resultado grupal eliminado. Las respuestas individuales siguen guardadas.');
    }, control);
    return;
  }
  if (action === 'reset-response' || action === 'delete-response') {
    const reset = action === 'reset-response';
    const person = session.participants.find(row => row.id === selectedPerson);
    if (!person || !window.confirm(reset ? '¿Reiniciar la respuesta de ' + person.name + '? Se retirará su resultado actual y podrá responder de nuevo.' :
      '¿Eliminar definitivamente la respuesta de ' + person.name + '? Se quitarán sus puntuaciones, fortalezas y aportes de la sesión.')) return;
    perform(async () => {
      await request('/response-admin', 'POST', { response: person.id, action: reset ? 'reset' : 'delete' });
      selectedPerson = '';
      room = null;
      await refresh();
      notify(reset ? 'Respuesta reiniciada. La persona puede volver a responder con su invitación.' : 'Respuesta eliminada del equipo.');
    }, control);
    return;
  }
  if (action === 'coach-logout') {
    perform(async () => {
      await request('/coach-auth', 'DELETE');
      groupDirty = false;
      location.assign('/coach');
    }, control);
    return;
  }
  if (action === 'archive-session' || action === 'restart-session') {
    const restart = action === 'restart-session';
    if (groupDirty) { notify('Guarda los cambios del diagnóstico o del plan antes de cerrar esta sesión.', true); return; }
    if (!window.confirm(restart ? 'Se guardará el historial y la siguiente ronda tendrá un código nuevo. ¿Continuar?' :
      'Se guardarán las respuestas y se cerrará el código de esta sesión. ¿Continuar?')) return;
    perform(async () => {
      const count = restart ? window.prompt('¿Cuántas personas calificarán en la nueva ronda?', session.expectedCount || '') : null;
      if (restart && count === null) return;
      const result = await request(restart ? '/restart' : '/archive', 'POST', restart ? { expectedCount: Number(count) } : undefined);
      groupDirty = false;
      if (restart) location.assign('/coach?sesion=' + result.id);
      else {
        await refresh();
        notify('Sesión archivada. Puedes abrirla desde tu historial.');
      }
    }, control);
    return;
  }
  if (action.startsWith('view-')) {
    const tab = action.slice(5);
    view = tab === 'dialogo' ? 'sala' : tab;
    if (view === 'sala') sharedStage = tab;
    notify();
    render();
    app.querySelector('[data-action="' + action + '"]')?.focus();
    return;
  }
  if (action.startsWith('person-')) { selectedPerson = action.slice(7); render(); return; }
  if (action === 'select-average') { selectedPerson = ''; render(); return; }
  if (action === 'refresh') { perform(refresh, control); return; }
  if (action.startsWith('rank-')) {
    const index = Number(action.slice(5));
    const selected = participant.strengths;
    if (selected.length === strengthCount && !selected.includes(index)) { notify('Ya elegiste cinco fortalezas. Quita una para cambiar tu selección.', true); return; }
    participant.strengths = selected.includes(index) ? selected.filter(item => item !== index) : [...selected, index];
    participant.saved = false;
    participant.sent = false;
    saveDraft();
    notify();
    render();
    app.querySelector('[data-action="' + action + '"]')?.focus({ preventScroll: true });
    return;
  }
  if (action === 'finish-ranking') {
    if (participant.strengths.length !== strengthCount) {
      notify('Te faltan ' + (strengthCount - participant.strengths.length) + ' fortalezas por seleccionar.', true);
      return;
    }
    if (session.expectedCount) {
      perform(async () => {
        const { profile } = await request('/room-strengths', 'PUT', {
          name: participant.name, strengths: participant.strengths, revision: responseRevision,
        });
        participant.name = profile.name;
        participant.strengths = profile.strengths;
        session.strengthProfile = profile;
        saveDraft();
        showStep('sala');
      }, control);
    } else {
      notify();
      showStep('rueda');
    }
    return;
  }
  if (action === 'save-group') { perform(() => saveGroup(true), control); return; }
  if (action === 'room-refresh') {
    if (analysisDirty && !window.confirm('¿Cargar la última versión guardada? Se descartarán las notas o acuerdos sin guardar.')) return;
    perform(async () => {
      analysisDirty = false;
      await refreshRoom(true, true);
    }, control);
    return;
  }
  if (action === 'personal-add' || action.startsWith('personal-remove-')) {
    if (action === 'personal-add') participant.extra.push({ name: '', current: '', goal: 10 });
    else participant.extra.splice(Number(action.slice(16)), 1);
    participant.saved = false;
    participant.sent = false;
    saveDraft();
    render();
    app.querySelector('[data-personal-name]:last-of-type')?.focus();
    return;
  }
  if (['copy-invite', 'copy-code', 'copy-retos-code', 'copy-retos-link'].includes(action)) {
    const source = action === 'copy-code' ? '#invite-code' : '#invite';
    const share = control.closest('[data-share-retos]');
    const input = share ? share.querySelector(action === 'copy-retos-code' ? '[data-retos-code]' : '[data-retos-link]') :
      app.querySelector(source);
    const value = input.value || input.textContent;
    const select = () => {
      if (input.select) { input.select(); return; }
      const range = document.createRange();
      range.selectNodeContents(input);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
    };
    try { navigator.clipboard.writeText(value).then(() => notify(action.endsWith('code') ? 'Código copiado.' : 'Enlace copiado.'), select); }
    catch { select(); }
    return;
  }
  if (action === 'assign') { addAssignment(selectedCard, Number(app.querySelector('#assign-target').value)); return; }
  if (action.startsWith('unlink-')) {
    group.assignments.splice(Number(action.slice(7)), 1);
    groupDirty = true;
    render();
    return;
  }
  if (action === 'add-extra') { group.extra.push({ name: '', current: '', goal: 10 }); groupDirty = true; render(); app.querySelector('[data-extra]:last-child')?.focus(); return; }
  if (action.startsWith('remove-extra-')) {
    const index = Number(action.slice(13));
    const target = index + 8;
    group.extra.splice(index, 1);
    group.priorities = group.priorities.filter(item => item !== target).map(item => item > target ? item - 1 : item);
    group.assignments = group.assignments.filter(item => item.target !== target).map(item => item.target > target ? { ...item, target: item.target - 1 } : item);
    groupDirty = true;
    render();
  }
});

function wheelDropIndex(canvas, clientX, clientY, count) {
  const rect = canvas.getBoundingClientRect();
  const dx = (clientX - rect.left) / rect.width - .5;
  const dy = (clientY - rect.top) / rect.height - .5;
  if (Math.hypot(dx, dy) < .05) return -1;
  return (Math.round((Math.atan2(dy * 440, dx * 520) + Math.PI / 2) / (Math.PI * 2 / count)) + count) % count;
}

app.addEventListener('dragstart', event => {
  const card = event.target.closest('[data-card]');
  if (!card) return;
  event.dataTransfer.setData('text/plain', card.dataset.card);
  event.dataTransfer.effectAllowed = 'copy';
});
app.addEventListener('dragover', event => {
  const target = event.target.closest('[data-drop], .drop-wheel');
  if (!target) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = 'copy';
  target.classList.add('dragover');
});
app.addEventListener('dragleave', event => event.target.closest('[data-drop], .drop-wheel')?.classList.remove('dragover'));
app.addEventListener('drop', event => {
  const target = event.target.closest('[data-drop], .drop-wheel');
  if (!target) return;
  event.preventDefault();
  target.classList.remove('dragover');
  if (view === 'sala') return;
  const index = target.matches('canvas') ?
    wheelDropIndex(target, event.clientX, event.clientY, targets().length) : Number(target.dataset.drop);
  if (index < 0) { notify('Suelta la tarjeta cerca del radio del área elegida.', true); return; }
  addAssignment(event.dataTransfer.getData('text/plain'), index);
});

window.addEventListener('beforeunload', event => {
  if (!practiceWheel && (groupDirty || participantDirty || roomDirty || analysisDirty)) { event.preventDefault(); event.returnValue = ''; }
});

window.addEventListener('hashchange', () => {
  if (!practiceWheel && session && !isCoach && participant) {
    scoreReview = '';
    notify();
    render();
    app.querySelector('h2[tabindex]')?.focus();
  }
});

function loadDiagnosisModule() {
  const moduleUrl = new URL('/diagnostico-individual.js', location.origin);
  moduleUrl.search = new URL(import.meta.url).search;
  return import(moduleUrl);
}

function loadLifeDafoModule() {
  const moduleUrl = new URL('/dafo-vida.js', location.origin);
  const styleUrl = new URL('/dafo-vida.css', location.origin);
  moduleUrl.search = styleUrl.search = new URL(import.meta.url).search;
  if (!document.querySelector('link[data-dafo-style]')) {
    const style = document.createElement('link');
    style.rel = 'stylesheet';
    style.href = styleUrl;
    style.dataset.dafoStyle = '';
    document.head.append(style);
  }
  return import(moduleUrl);
}

function loadLifeWheelModule() {
  const moduleUrl = new URL('/rueda-vida.js', location.origin);
  moduleUrl.search = new URL(import.meta.url).search;
  return import(moduleUrl);
}

function lifeWheelChart(root, factors, scores) {
  paintWheel(root.querySelector('canvas.wheel'), { factors, summary: scores.map(current => ({ current })) });
}

function loadDiscModule() {
  const moduleUrl = new URL('/disc.js', location.origin);
  moduleUrl.search = new URL(import.meta.url).search;
  return import(moduleUrl);
}

const lifeIntakeTools = {
  'inscripcion-vida': ['Inscripción y acuerdo de Coaching de Vida', 'acuerdo'],
  'prediagnostico-vida': ['Prediagnóstico individual', 'pre'],
};
async function loadLifeIntakeModule() {
  const module = new URL('/vida-ingreso.js', location.origin);
  module.search = new URL(import.meta.url).search;
  if (!document.querySelector('[data-vida-ingreso-style]')) {
    const style = document.createElement('link');
    style.rel = 'stylesheet';
    style.href = '/vida-ingreso.css' + module.search;
    style.dataset.vidaIngresoStyle = '';
    document.head.append(style);
  }
  return import(module);
}

async function loadLifeGoalsModule() {
  const module = new URL('/vida-metas.js', location.origin);
  module.search = new URL(import.meta.url).search;
  await loadLifeIntakeModule();
  if (!document.querySelector('[data-vida-metas-style]')) {
    const style = document.createElement('link');
    style.rel = 'stylesheet';
    style.href = '/vida-metas.css' + module.search;
    style.dataset.vidaMetasStyle = '';
    document.head.append(style);
  }
  return import(module);
}

function loadSelectionModule() {
  const module = new URL('/seleccion.js', location.origin);
  module.search = new URL(import.meta.url).search;
  if (!document.querySelector('[data-selection-style]')) {
    const style = document.createElement('link');
    style.rel = 'stylesheet';
    style.href = '/seleccion.css' + module.search;
    style.dataset.selectionStyle = '';
    document.head.append(style);
  }
  return import(module);
}

function loadReinvencionModule() {
  const module = new URL('./reinvencion.js', import.meta.url);
  module.search = new URL(import.meta.url).search;
  if (!document.querySelector('[data-reinvencion-style]')) {
    const style = document.createElement('link');
    style.href = '/reinvencion.css' + module.search;
    style.rel = 'stylesheet';
    style.dataset.reinvencionStyle = '';
    document.head.append(style);
  }
  return import(module);
}

function loadLogrosModule() {
  const module = new URL('./logros.js', import.meta.url);
  module.search = new URL(import.meta.url).search;
  if (!document.querySelector('[data-logros-style]')) {
    const style = document.createElement('link');
    style.href = '/logros.css' + module.search;
    style.rel = 'stylesheet';
    style.dataset.logrosStyle = '';
    document.head.append(style);
  }
  return import(module);
}

function loadTeamsCoachModule() {
  const module = new URL('./equipos-coach.js', import.meta.url);
  module.search = new URL(import.meta.url).search;
  if (!document.querySelector('[data-logros-style]')) {
    const style = document.createElement('link');
    style.href = '/logros.css' + module.search;
    style.rel = 'stylesheet';
    style.dataset.logrosStyle = '';
    document.head.append(style);
  }
  return import(module);
}

function loadProcesosModule() {
  const module = new URL('./procesos-coach.js', import.meta.url);
  module.search = new URL(import.meta.url).search;
  if (!document.querySelector('[data-procesos-style]')) {
    const style = document.createElement('link');
    style.href = '/procesos.css' + module.search;
    style.rel = 'stylesheet';
    style.dataset.procesosStyle = '';
    document.head.append(style);
  }
  return import(module);
}

function loadAlbumModule() {
  const module = new URL('./album-suenos-coach.js', import.meta.url);
  module.search = new URL(import.meta.url).search;
  if (!document.querySelector('[data-album-coach-style]')) {
    const style = document.createElement('link');
    style.rel = 'stylesheet';
    style.href = '/album-suenos-coach.css' + module.search;
    style.dataset.albumCoachStyle = '';
    document.head.append(style);
  }
  return import(module);
}

const coachCategories = {
  vida: { title: 'Coaching de Vida', tools: [...Object.entries(lifeIntakeTools).map(([key, [title]]) =>
    [title, '/coach?herramienta=' + key, key]), ['Rueda de la Vida', coachLifeWheelPath, 'rueda-vida'], ['DAFO de vida', coachLifeDafoPath, 'dafo-vida'], ['Árbol de la Vida', '/coach?herramienta=arbol', 'arbol'], ['Test DISC', '/coach?herramienta=disc', 'disc'],
    ['Matriz de metas personales', '/coach?herramienta=metas-vida', 'metas-vida'],
    ['Dossier e Informe Final (Procesos)', '/coach?herramienta=procesos', 'procesos']] },
  equipos: { title: 'Coaching de Equipos', tools: [
    ['Equipos de trabajo', '/coach?herramienta=equipos', 'equipos'],
    ['Rueda de Equipos', coachWheelPath, 'rueda'], ['Retos del equipo', coachRetosPath, 'retos'], ['ADN del equipo', '/coach?adn=', 'adn'],
    ['Diagnóstico individual', '/coach?herramienta=diagnostico', 'diagnostico'],
    ['Reinvención del equipo', coachReinvencionPath, 'reinvencion'],
    ['Sesión de logros', coachLogrosPath, 'logros'],
  ] },
  ejecutivo: { title: 'Coaching Ejecutivo', tools: [
    ['Comunicación y regulación emocional', '/coach?herramienta=comunicacion-ejecutiva', 'comunicacion-ejecutiva'],
    ['Conversaciones de liderazgo', '/coach?herramienta=sesion-ejecutiva', 'sesion-ejecutiva'],
  ] },
  album: { title: 'Álbum de los Sueños', tools: [['Álbum de los Sueños', '/coach?herramienta=album-suenos', 'album-suenos']] },
  seleccion: { title: 'Procesos de selección', tools: [
    ['Test DISC para procesos de selección', '/coach?herramienta=disc-seleccion', 'disc-seleccion'],
  ] },
};

const practiceTools = new Map(Object.entries(coachCategories).flatMap(([category, { tools }]) =>
  tools.filter(([, , id]) => id !== 'equipos' && id !== 'procesos').map(([name, path, id]) => [id, { name, path, category }])));
const exploreLink = (id, name = '') => {
  if (id === 'equipos' || id === 'procesos') return '';
  const label = { 'inscripcion-vida': 'Explorar inscripción y acuerdo', 'prediagnostico-vida': 'Explorar prediagnóstico' }[id] ||
    'Explorar herramienta';
  return '<a class="button" href="/coach?explorar=' + id + '"' +
    (name ? ' aria-label="Explorar ' + name + '"' : '') + '>' + label + '</a>';
};

function practiceHeader(id) {
  const { name, path, category } = practiceTools.get(id);
  if (Object.hasOwn(lifeIntakeTools, id)) return coachNavigation(category);
  return coachNavigation(category) + '<section class="panel coach-practice"><h2>' + name + '</h2>' +
    '<p>Modo exploración. Abre cualquier etapa sin diligenciar datos.</p>' +
    '<a href="' + path + '">Volver a la herramienta en el panel</a></section>';
}

async function openCoachPractice(id) {
  document.querySelector('#begin-evaluation').hidden = true;
  if (id === 'arbol') {
    location.replace('/arbol-de-la-vida?explorar=1');
    return;
  }
  if (id === 'sesion-ejecutiva') {
    location.replace('/sesion-ejecutiva?explorar=1&origen=coach');
    return;
  }
  if (id === 'comunicacion-ejecutiva') {
    location.replace('/comunicacion-ejecutiva?explorar=1&origen=coach');
    return;
  }
  app.innerHTML = practiceHeader(id) + '<div id="coach-practice-tool"></div>';
  const target = app.querySelector('#coach-practice-tool');
  if (Object.hasOwn(lifeIntakeTools, id)) {
    const { abrirExploradorIngreso } = await loadLifeIntakeModule();
    abrirExploradorIngreso(target);
  } else if (id === 'disc-seleccion') {
    const { explorarSeleccion } = await loadSelectionModule();
    explorarSeleccion(target);
  } else if (id === 'metas-vida') {
    const { explorarMetas } = await loadLifeGoalsModule();
    explorarMetas(target);
  } else if (id === 'rueda') {
    setupWheelExplorer(target);
  } else if (id === 'disc' || id === 'diagnostico') {
    const tool = document.querySelector(id === 'disc' ? '#disc-tool' : '#individual-diagnosis');
    tool.querySelector('.tool-heading').remove();
    target.append(tool);
    tool.hidden = false;
    if (id === 'disc') (await loadDiscModule()).setupDisc(tool, { practice: true });
    else (await loadDiagnosisModule()).setupDiagnosis(tool, { practice: true });
  } else if (id === 'dafo-vida') {
    const { setupLifeDafo } = await loadLifeDafoModule();
    setupLifeDafo(target, { practice: true, html });
  } else if (id === 'rueda-vida') {
    const { setupLifeWheel } = await loadLifeWheelModule();
    setupLifeWheel(target, { practice: true, html, chart: lifeWheelChart,
      chartPanel: wheelPanel('Mi rueda de la vida', false, false, false) });
  } else if (id === 'adn') {
    const module = new URL('./adn.js', import.meta.url);
    module.search = new URL(import.meta.url).search;
    const { setupAdn } = await import(module);
    await setupAdn({ app: target, practice: true, strengths, html, field, notify });
  } else if (id === 'retos') {
    target.innerHTML = '<div id="retos"><div data-reto-wheel hidden></div></div>';
    const challenge = createRetos({ app: target, html, button, notify, strengths, practice: true,
      onRender: wheel => { if (wheel) target.querySelectorAll('canvas.wheel').forEach(canvas => paintWheel(canvas, wheel)); },
      factorDescriptions: wheelFactorDescriptions });
    challenge.mountExplorer(createPracticeRetos(soloFactors), wheelPanel('Rueda grupal'));
  } else if (id === 'reinvencion') {
    const { mountReinvencion } = await loadReinvencionModule();
    await mountReinvencion(target, { sample: true, strengths, html, drawRadar: paintWheel });
  } else if (id === 'logros') {
    const { explorarLogros } = await loadLogrosModule();
    explorarLogros(target);
  } else if (id === 'album-suenos') {
    const { exploreAlbum } = await loadAlbumModule();
    await exploreAlbum(target);
  }
  app.setAttribute('aria-busy', 'false');
}

function coachNavigation(category, toolPath, toolName) {
  const section = coachCategories[category];
  const tool = section?.tools.find(([, path]) => path === toolPath);
  const explore = tool ? exploreLink(tool[2]) : '';
  const tabs =
    '<a class="tab' + (category === 'procesos' ? ' active" aria-current="page' : '') + '" href="/coach?herramienta=procesos">Procesos</a>' +
    Object.entries(coachCategories).map(([id, { title }]) =>
      '<a class="tab' + (category === id ? ' active" aria-current="page' : '') + '" href="/coach?tipo=' + id + '">' +
      title + '</a>').join('') +
    '<a class="tab' + (category === 'archive' ? ' active" aria-current="page' : '') + '" href="' + coachArchivePath +
    '">Discamus · recuperación</a>';
  return '<div class="coach-back"><nav class="tabs" aria-label="Secciones del panel">' + tabs + '</nav>' +
    button('coach-logout', 'Cerrar sesión') + '</div>' +
    (toolPath && section ? '<nav class="coach-nav-links spaced" aria-label="Ubicación">' +
      '<a href="/coach?tipo=' + category + '">' + section.title + '</a>' +
      '<a href="' + toolPath + '">' + toolName + '</a></nav>' +
      (explore ? '<div class="actions coach-explore">' + explore + '</div>' : '') : '');
}

function coachHome(stagesByCategory) {
  const category = Object.hasOwn(coachCategories, params.get('tipo')) ? params.get('tipo') : 'equipos';
  const { title, tools } = coachCategories[category];
  const knownTools = new Map(tools.map(tool => [tool[2], tool]));
  const stages = category === 'seleccion' ?
    [{ id: 'seleccion', label: 'Pruebas de selección', tools: ['disc-seleccion'] }] : stagesByCategory[category];
  const safeStages = stages || [{ id: 'album', label: 'Álbum personal', tools: ['album-suenos'] }];
  const sections = safeStages.map(({ id, label, tools: stageTools }) => {
    const entries = stageTools.map(toolId => knownTools.get(toolId)).filter(Boolean);
    return '<section class="panel stacked" id="etapa-' + html(id) + '" aria-labelledby="titulo-' + html(id) + '">' +
      '<h3 id="titulo-' + html(id) + '">' + html(label) + '</h3>' +
      (entries.length ? '<ul class="session-list tool-index">' + entries.map(([name, path, toolId]) =>
        '<li class="coach-tool-entry"><a href="' + path + '"><strong>' + name + '</strong></a>' +
        exploreLink(toolId, name) + '</li>').join('') + '</ul>' :
        '<div class="coach-tool-entry"><div><strong>Etapa lista · Gestiona este paso desde el folio en Procesos</strong><p class="muted" style="margin:.2rem 0 0;">Registra notas, hitos y seguimiento de esta etapa dentro del folio del proceso.</p></div><a class="button" href="/coach?herramienta=procesos">Abrir Procesos</a></div>') + '</section>';
  });
  return coachNavigation(category) + '<div class="coach-stage-directory"><h2>' + title + '</h2>' + sections.join('') + '</div>';
}

function shareChallenges(accessCode) {
  const code = 'RET-' + roomLinkCode(accessCode);
  const link = new URL(retosPath, location.origin);
  link.searchParams.set('codigo', code);
  return '<details class="retos-share" data-share-retos><summary>Compartir Retos del equipo</summary>' +
    '<div class="retos-share-fields">' + field('Código del equipo', 'data-retos-code readonly', code) +
    button('copy-retos-code', 'Copiar código') +
    field('Enlace para participantes', 'data-retos-link readonly', link.href) +
    button('copy-retos-link', 'Copiar enlace de Retos') + '</div></details>';
}

function coachChallenges(sessions, rooms) {
  const results = new Map(rooms.map(room => [room.sessionId, room]));
  const active = sessions.filter(entry => !entry.archivedAt || results.get(entry.id)?.challengeStep)
    .sort((a, b) => a.name.localeCompare(b.name, 'es', { sensitivity: 'base' }));
  const rows = active.map(entry => {
    const result = results.get(entry.id);
    const step = result?.challengeStep;
    const stage = result?.dialogueAt ? 'retos' : result ? 'dialogo' : 'grupal';
    let label = stage === 'retos' ? 'Iniciar Retos' : 'Consultar etapas';
    if (step) label = entry.archivedAt ? 'Consultar Retos · Archivada' :
      step === 5 ? 'Ver compromisos y seguimiento' : 'Retomar Retos';
    const sessionLink = '/coach?sesion=' + encodeURIComponent(entry.id) + '&amp;vista=';
    return '<li><a href="' + sessionLink + 'retos"><strong>' + html(entry.name) + '</strong>' +
      '<span>' + label + '</span></a>' + (!entry.archivedAt && stage !== 'retos' ?
        '<a href="' + sessionLink + stage + '">' + (stage === 'dialogo' ? 'Ir al diálogo' : 'Abrir Rueda') + '</a>' : '') +
      (!entry.archivedAt && result?.challengeCode ?
        shareChallenges(result.challengeCode) : '') + (!entry.archivedAt && step >= 4 ?
        '<a href="' + coachReinvencionPath + '&amp;ronda=' + encodeURIComponent(entry.id) + '">Abrir Reinvención</a>' : '') + '</li>';
  }).join('');
  return coachNavigation('equipos', coachRetosPath, 'Retos del equipo') +
    '<section class="panel"><h2>Retos del equipo</h2><p>Elige una sesión de la Rueda de Equipos. Tras concluir el diálogo, inicia Retos para generar su código y enlace propios.</p>' +
    (rows ? '<ul class="session-list">' + rows + '</ul>' :
      '<p>Todavía no hay sesiones para abrir.</p><a class="button" href="' + coachWheelPath + '#crear">Crear sesión de Rueda de Equipos</a>') +
    '</section>';
}

function coachDashboard(sessions, responses, groups, teams = [], selectedTeamId = '') {
  const roomLink = (id, suffix = '') => '/coach?sesion=' + encodeURIComponent(id) + suffix;
  const teamOrder = new Intl.Collator('es', { sensitivity: 'base' });
  const grouped = new Map();
  const team = name => {
    if (!grouped.has(name)) grouped.set(name, new Map());
    return grouped.get(name);
  };
  const round = (name, id) => {
    const rounds = team(name);
    if (!rounds.has(id)) rounds.set(id, { id, responses: [], group: null });
    return rounds.get(id);
  };
  const namesBySession = new Map(sessions.map(row => [row.id, row.name]));
  for (const row of sessions) {
    if (row.archivedAt) round(row.name, row.id).archivedAt = row.archivedAt;
  }
  for (const row of groups) round(row.team, row.sessionId).group = row;
  const individual = [];
  for (const row of responses) {
    if (namesBySession.has(row.sessionId)) round(namesBySession.get(row.sessionId), row.sessionId).responses.push(row);
    else individual.push(row);
  }
  const responseLinks = rows => '<ul class="session-list">' + rows.map(row =>
    '<li><a href="' + roomLink(row.sessionId, '&amp;respuesta=' + encodeURIComponent(row.id)) + '"><strong>' + html(row.name) +
    '</strong><span>' + receiptTime(row.submittedAt) + '</span></a></li>').join('') + '</ul>';
  const results = [...grouped.entries()].sort(([a], [b]) => teamOrder.compare(a, b)).map(([name, rounds]) =>
    '<details class="team-result"><summary>' + html(name) + ' · ' + rounds.size +
    (rounds.size === 1 ? ' sesión' : ' sesiones') + '</summary>' + [...rounds.values()].map(item =>
      '<div class="team-round"><h4>Sesión ' + roomLinkCode(item.id) +
      (item.archivedAt ? ' · Archivada' : '') + '</h4>' +
      (item.group ? '<p><a href="' + roomLink(item.id, '&amp;vista=grupal') + '">Ver rueda grupal</a> · ' + receiptTime(item.group.sentAt) + '</p>' :
        '<p><a href="' + roomLink(item.id) + '">Abrir sesión</a></p>') +
      (item.responses.length ? '<h5>Respuestas individuales</h5>' + responseLinks(item.responses) : '') + '</div>').join('') + '</details>').join('');
  const active = sessions.filter(row => !row.archivedAt);
  return coachNavigation('equipos', coachWheelPath, 'Rueda de Equipos') +
    '<h2>Rueda de Equipos</h2>' + coachTabs('Opciones de Rueda de Equipos',
      [['crear', 'Crear sesión'], ['en-vivo', 'Sesiones en vivo'], ['resultados', 'Resultados por equipo']]) +
    '<div id="crear">' + start(teams, selectedTeamId) + '</div>' +
    '<section class="panel stacked" id="en-vivo"><h3>Sesiones en vivo</h3>' +
    (active.length ? '<ul class="session-list">' + active.map(row =>
      '<li><a href="' + roomLink(row.id, '&amp;vista=grupal') + '"><strong>' + html(row.name) + '</strong><span>' +
      row.responses + (row.responses === 1 ? ' respuesta' : ' respuestas') + '</span></a></li>').join('') + '</ul>' :
      '<p>Aún no hay sesiones activas.</p>') + '</section>' +
    '<section class="panel stacked" id="resultados"><h3>Resultados por equipo</h3>' + (results || '<p>Aún no hay resultados por equipo.</p>') +
    (individual.length ? '<details class="team-result"><summary>Respuestas sin equipo</summary>' + responseLinks(individual) + '</details>' : '') +
    '</section>';
}

function roomLinkCode(id) {
  return id.slice(0, 16).match(/.{1,4}/g).join('-').toUpperCase();
}

function coachGate(error, needsSetup = false) {
  const message = error.status === 401 ? (needsSetup ? 'Crea tu usuario y tu contraseña con el código de activación.' :
    'Ingresa con el usuario y la contraseña que creaste.') : error.message;
  const form = '<form id="coach-auth" data-mode="' + (needsSetup ? 'setup' : 'login') + '">' +
    (needsSetup ? field('Código de activación', 'name="code" required maxlength="80" autocomplete="off"') : '') +
    field('Usuario', 'name="username" required minlength="3" maxlength="40" autocomplete="username" autocapitalize="none"') +
    field('Contraseña', 'name="password" type="password" required minlength="12" maxlength="128" autocomplete="' +
      (needsSetup ? 'new-password' : 'current-password') + '"') +
    (needsSetup ? field('Confirmar contraseña', 'name="confirm-password" type="password" required minlength="12" maxlength="128" autocomplete="new-password"') : '') +
    '<div class="actions"><button class="button primary" type="submit">' + (needsSetup ? 'Crear acceso' : 'Iniciar sesión') +
    '</button><a class="button" href="/">Volver al inicio</a></div></form>';
  return '<section class="panel flow-panel"><h2>Panel del coach</h2><p>' + html(message) + '</p>' +
    (error.status === 401 ? form : '<a class="button" href="/coach">Volver al panel</a>') + '</section>';
}

const blankParticipant = () => ({ name: '', scores: emptyScores(), extra: [], strengths: [], contribution: '', saved: false, sent: false });

document.querySelector('#begin-evaluation').addEventListener('click', event => {
  if (isCoach || !participant) return;
  event.preventDefault();
  if (session.expectedCount && participant.sent) { showStep('sala'); return; }
  if (session.groupSent && participant.sent) { showStep('resultado'); return; }
  if (session.response || participant.sent) {
    participantKey = token();
    responseRevision = '';
    try { localStorage.setItem(participantKeyName, participantKey); } catch {}
  }
  participant = blankParticipant();
  session.response = null;
  saveDraft();
  showStep('registro');
});

async function joinSession(code) {
  const response = await fetch('/api/join?codigo=' + encodeURIComponent(code));
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  location.assign(wheelPath + '?sesion=' + encodeURIComponent(data.id) + '#sala');
}

async function retosConnection(code) {
  const response = await fetch('/api/retos-access?codigo=' + encodeURIComponent(code));
  const details = await response.json();
  if (!response.ok) throw new Error(details.error);

  const storageKey = 'retos-participante-' + details.id;
  let key = token();
  try {
    key = localStorage.getItem(storageKey) || localStorage.getItem('rueda-participante-' + details.id) || key;
    localStorage.setItem(storageKey, key);
  } catch {}
  const requestRetos = async (path, method = 'GET', payload) => {
    const result = await fetch('/api/sessions/' + encodeURIComponent(details.id) + path, {
      method,
      headers: { 'Content-Type': 'application/json', 'X-Participant-Key': key, 'X-Retos-Code': code },
      body: payload ? JSON.stringify(payload) : undefined,
    });
    const data = await result.json();
    if (!result.ok) throw new Error(data.error);
    return data;
  };
  return { details, requestRetos };
}

async function openReinvencion(code) {
  const { requestRetos } = await retosConnection(code);
  const { mountReinvencion } = await loadReinvencionModule();
  const target = document.createElement('div');
  try {
    await mountReinvencion(target, { call: (method, payload) => requestRetos('/room-reinvencion', method, payload),
      strengths, html, drawRadar: paintWheel });
  } catch (error) {
    app.querySelector('[data-rein-entry-help]').hidden = false;
    app.querySelector('[data-rein-entry-help] a').href = retosPath + '?codigo=' + encodeURIComponent(code);
    throw error;
  }
  app.replaceChildren(target);
}

async function openLogros(code) {
  const { openLogrosParticipant } = await loadLogrosModule();
  const target = document.createElement('div');
  await openLogrosParticipant(target, { code, html });
  app.replaceChildren(target);
  const url = new URL(logrosPath, location.origin);
  url.searchParams.set('codigo', code);
  history.replaceState(null, '', url);
}

async function openRetos(code) {
  const { details, requestRetos } = await retosConnection(code);
  const initial = await requestRetos('/room-retos');
  const url = new URL(retosPath, location.origin);
  url.searchParams.set('codigo', code);
  history.replaceState(null, '', url);
  app.innerHTML = '<div id="retos" data-coach="false"><p data-reto-loading role="status">Cargando Retos del equipo…</p>' +
    '<div data-reto-wheel hidden></div></div>';
  const challenge = createRetos({ app, request: requestRetos, html, button, notify, strengths, sessionId: details.id, standalone: true,
    onRender: wheel => { if (wheel) app.querySelectorAll('canvas.wheel').forEach(canvas => paintWheel(canvas, wheel)); },
    factorDescriptions: wheelFactorDescriptions });
  await challenge.mount(null, wheelPanel('Rueda grupal'), initial);
  const refreshChallenge = () => {
    if (!document.hidden) challenge.refresh().catch(() => {});
  };
  document.addEventListener('visibilitychange', refreshChallenge);
  setInterval(refreshChallenge, 2500);
}

async function init() {
  if (oldCoachKey) {
    try { sessionStorage.setItem(claimKey, oldCoachKey); }
    catch { notify('Habilita el almacenamiento del navegador para recuperar esta sesión.', true); return; }
    location.replace('/coach' + location.search);
    return;
  }
  if (!coachRoute && location.hash === '#equipo') {
    location.replace('/coach');
    return;
  }
  if (coachRoute) document.body.dataset.screen = 'coach';
  if (!coachRoute) {
    try {
      participantKey = localStorage.getItem(participantKeyName) || (sessionId ? token() : '');
      if (participantKey) localStorage.setItem(participantKeyName, participantKey);
    } catch { participantKey = sessionId ? token() : ''; }
  }
  try {
    if (coachRoute) {
      if (practiceTools.has(practiceTool)) {
        await request('/coach-practice');
        await openCoachPractice(practiceTool);
        return;
      }
      const dashboard = await request('/coach');
      if (coachDiscRoute) {
        const { coachDisc, setupCoachDisc } = await loadDiscModule();
        let results;
        try {
          results = await coachDisc(params.get('respuesta'), receiptTime, sentDate.format);
        } catch (error) {
          if (error.status === 401) throw error;
          results = '<section class="panel"><h2>' +
            (error.status === 404 ? 'No encontramos esa evaluación.' : 'No pudimos cargar las evaluaciones.') +
            '</h2><a class="button" href="/coach?herramienta=disc">Volver a Test DISC</a></section>';
        }
        app.innerHTML = coachNavigation('vida', '/coach?herramienta=disc', 'Test DISC') + '<h2>Test DISC</h2>' + results;
        await setupCoachDisc(app, receiptTime, sentDate.format);
        if (!params.has('respuesta') && params.get('eliminado') === '1') {
          history.replaceState(null, '', '/coach?herramienta=disc');
          notify('Resultado DISC eliminado.');
        }
        app.setAttribute('aria-busy', 'false');
        return;
      }
      if (!sessionId) {
        if (coachTool === 'discamus-recuperacion') {
          document.title = 'Discamus · recuperación · Panel del coach';
          app.innerHTML = coachNavigation('archive') + '<div id="coach-archive"></div>';
          const module = new URL('/coach-archive.js', location.origin);
          module.search = new URL(import.meta.url).search;
          const { setupCoachArchive } = await import(module);
          await setupCoachArchive(app.querySelector('#coach-archive'));
        } else if (coachTool === 'equipos') {
          const { setupCoachTeams } = await loadTeamsCoachModule();
          app.innerHTML = coachNavigation('equipos', '/coach?herramienta=equipos', 'Equipos de trabajo') + '<div id="coach-teams"></div>';
          await setupCoachTeams(app.querySelector('#coach-teams'), { notify });
        } else if (coachTool === 'rueda' || ['#resultados', '#coach-inbox', '#group-inbox'].includes(location.hash)) {
          const [inbox, groupInbox, teamsMod] = await Promise.all([
            request('/inbox'),
            request('/group-inbox'),
            loadTeamsCoachModule().catch(() => null),
          ]);
          const coachTeams = teamsMod ? await teamsMod.fetchCoachTeams().catch(() => []) : [];
          const selectedTeamId = params.get('equipo') || '';
          app.innerHTML = coachDashboard(dashboard.sessions, inbox.responses, groupInbox.rooms, coachTeams, selectedTeamId);
          app.querySelector('#create select[name="teamId"]')?.addEventListener('change', event => {
            const opt = event.target.selectedOptions[0];
            const form = event.target.closest('form');
            if (!form || !opt?.value) return;
            const teamInput = form.querySelector('input[name="team"]');
            const expectedInput = form.querySelector('input[name="expected"]');
            if (teamInput && opt.dataset.name) teamInput.value = opt.dataset.name;
            if (expectedInput && opt.dataset.size) expectedInput.value = opt.dataset.size;
          });
          if (params.get('eliminada') === '1') {
            history.replaceState(null, '', coachWheelPath + location.hash);
            notify('Sesión eliminada definitivamente.');
          }
          const initial = ['#coach-inbox', '#group-inbox'].includes(location.hash) ? 'resultados' : location.hash.slice(1);
          setupCoachTabs(app, initial);
          let received = JSON.stringify([dashboard, inbox, groupInbox]);
          let updating = false;
          setInterval(async () => {
            if (document.hidden || updating || busy || !app.querySelector('#en-vivo')) return;
            updating = true;
            try {
              const next = await Promise.all([request('/coach'), request('/inbox'), request('/group-inbox')]);
              const signature = JSON.stringify(next);
              if (signature === received) return;
              const refreshed = document.createElement('template');
              refreshed.innerHTML = coachDashboard(next[0].sessions, next[1].responses, next[2].rooms, coachTeams, selectedTeamId);
              for (const section of ['en-vivo', 'resultados']) {
                const visible = app.querySelector('#' + section);
                const names = new Set([...visible.querySelectorAll('details[open]')].map(item => item.querySelector('summary').textContent));
                visible.replaceChildren(...refreshed.content.querySelector('#' + section).childNodes);
                visible.querySelectorAll('details').forEach(item => {
                  item.open = names.has(item.querySelector('summary').textContent);
                });
              }
              received = signature;
            } catch {} finally {
              updating = false;
            }
          }, 5000);
        } else if (coachTool === 'retos') {
          const { rooms } = await request('/group-inbox');
          app.innerHTML = coachChallenges(dashboard.sessions, rooms);
        } else if (coachTool === 'reinvencion') {
          const { reinvencionIndex, mountReinvencion } = await loadReinvencionModule();
          const nav = coachNavigation('equipos', coachReinvencionPath, 'Reinvención del equipo');
          const round = params.get('ronda');
          if (!round) {
            const { rooms } = await request('/group-inbox');
            app.innerHTML = nav + reinvencionIndex(dashboard.sessions, rooms, html);
          } else {
            app.innerHTML = nav + '<div id="coach-reinvencion"></div>';
            const target = app.querySelector('#coach-reinvencion');
            const call = async (method, payload, live = false) => {
              const response = await fetch('/api/sessions/' + encodeURIComponent(round) + '/room-reinvencion' + (live ? '?vista=en-vivo' : ''), {
                method, headers: { 'X-Coach-Mode': '1', 'Content-Type': 'application/json' },
                body: payload ? JSON.stringify(payload) : undefined,
              });
              const data = await response.json();
              if (!response.ok) throw Object.assign(new Error(data.error), { status: response.status });
              return data;
            };
            try { await mountReinvencion(target, { call, coach: true, strengths, html, drawRadar: paintWheel }); }
            catch (error) {
              if (error.status === 401) throw error;
              target.textContent = error.message;
            }
          }
        } else if (coachTool === 'procesos') {
          const { setupCoachProcesos } = await loadProcesosModule();
          app.innerHTML = coachNavigation('procesos') + '<div id="coach-procesos"></div>';
          await setupCoachProcesos(app.querySelector('#coach-procesos'), { html });
        } else if (coachTool === 'logros') {
          const { setupCoachLogros } = await loadLogrosModule();
          app.innerHTML = coachNavigation('equipos', coachLogrosPath, 'Sesión de logros') + '<div id="coach-logros"></div>';
          await setupCoachLogros(app.querySelector('#coach-logros'), { html });
        } else if (coachTool === 'album-suenos') {
          const { setupCoachAlbum } = await loadAlbumModule();
          app.innerHTML = coachNavigation('album', '/coach?herramienta=album-suenos', 'Álbum de los Sueños') + '<div id="coach-album"></div>';
          await setupCoachAlbum(app.querySelector('#coach-album'));
        } else if (Object.hasOwn(lifeIntakeTools, coachTool)) {
          const [title, kind] = lifeIntakeTools[coachTool];
          const { abrirCoachIngreso } = await loadLifeIntakeModule();
          app.innerHTML = coachNavigation('vida', '/coach?herramienta=' + coachTool, title) + '<div id="coach-life-intake"></div>';
          await abrirCoachIngreso(app.querySelector('#coach-life-intake'), kind, params.get('proceso'));
        } else if (coachTool === 'disc-seleccion') {
          const { gestionarSeleccion } = await loadSelectionModule();
          app.innerHTML = coachNavigation('seleccion', '/coach?herramienta=disc-seleccion', 'Test DISC para procesos de selección') +
            '<div id="coach-selection"></div>';
          await gestionarSeleccion(app.querySelector('#coach-selection'));
        } else if (coachTool === 'metas-vida') {
          const { gestionarMetas } = await loadLifeGoalsModule();
          app.innerHTML = coachNavigation('vida', '/coach?herramienta=metas-vida', 'Matriz de metas personales') +
            '<div id="coach-life-goals"></div>';
          await gestionarMetas(app.querySelector('#coach-life-goals'));
        } else if (coachTool === 'dafo-vida') {
          const { setupCoachLifeDafo } = await loadLifeDafoModule();
          app.innerHTML = coachNavigation('vida', coachLifeDafoPath, 'DAFO de vida') + '<div id="coach-life-dafo"></div>';
          await setupCoachLifeDafo(app.querySelector('#coach-life-dafo'), { html });
        } else if (coachTool === 'rueda-vida') {
          const { setupCoachLifeWheel } = await loadLifeWheelModule();
          app.innerHTML = coachNavigation('vida', coachLifeWheelPath, 'Rueda de la Vida') +
            '<div id="coach-life-wheel"></div>';
          await setupCoachLifeWheel(app.querySelector('#coach-life-wheel'), {
            html, chart: lifeWheelChart, chartPanel: wheelPanel('Rueda de la vida', false, false, false),
          });
        } else if (coachTool === 'arbol') {
          const module = new URL('./arbol-coach.js', import.meta.url);
          module.search = new URL(import.meta.url).search;
          const { setupCoachTree } = await import(module);
          app.innerHTML = coachNavigation('vida', '/coach?herramienta=arbol', 'Árbol de la Vida') +
            '<div id="coach-tree"></div>';
          await setupCoachTree(app.querySelector('#coach-tree'), params.get('respuesta'));
        } else if (['comunicacion-ejecutiva', 'sesion-ejecutiva'].includes(coachTool)) {
          const { setupExecutiveCoach, executiveSessions } = await import('./sesion-individual.js');
          const path = '/coach?herramienta=' + coachTool;
          app.innerHTML = coachNavigation('ejecutivo', path, executiveSessions[coachTool].title) + '<div id="coach-executive"></div>';
          await setupExecutiveCoach(app.querySelector('#coach-executive'), coachTool, html);
        } else if (coachTool === 'diagnostico') {
          const { setupCoachDiagnosis } = await loadDiagnosisModule();
          app.innerHTML = coachNavigation('equipos', '/coach?herramienta=diagnostico', 'Diagnóstico individual') +
            '<div id="coach-diagnosis"></div>';
          await setupCoachDiagnosis(app.querySelector('#coach-diagnosis'));
        } else {
          app.innerHTML = coachHome(dashboard.stages);
        }
        app.setAttribute('aria-busy', 'false');
        return;
      }
      if (sessionStorage.getItem(claimKey)) {
        await request('/claim', 'POST');
        sessionStorage.removeItem(claimKey);
      }
    }
    session = sessionId ? await request() : { name: '', factors: soloFactors };
    if (!coachRoute && !sessionId && participantKey) {
      const standalone = await request('/individual-status');
      session = { ...standalone, name: '' };
    }
    isCoach = coachRoute;
    if (isCoach) {
      group = session.group || emptyGroup();
      const requestedStage = params.get('vista');
      if (['grupal', 'dialogo', 'retos'].includes(requestedStage)) view = 'sala';
      if (['dialogo', 'retos'].includes(requestedStage)) sharedStage = requestedStage;
      const response = params.get('respuesta');
      if (response || session.individualIntake) {
        view = 'results';
        selectedPerson = session.participants.some(row => row.id === response) ? response : '';
      }
    } else {
      responseRevision = session.revision || '';
      const changed = responseRevision && openLocal(draftKey + '-revision') !== responseRevision;
      if (session.responseRemoved) {
        participantKey = token();
        responseRevision = '';
        try { localStorage.setItem(participantKeyName, participantKey); } catch {}
      }
      if (changed || session.responseRemoved) {
        saveLocal(draftKey, null);
        saveLocal(draftKey + '-revision', responseRevision);
      }
      const draft = openLocal(draftKey);
      participant = draft || { ...blankParticipant(), ...session.response, saved: Boolean(session.response), sent: Boolean(session.response) };
      if (typeof participant.sent !== 'boolean') participant.sent = Boolean(session.response && participant.saved);
      if (participant.sent && !session.response) participant.sent = false;
      if (session.expectedCount && session.response) {
        participant = { ...blankParticipant(), ...session.response, saved: true, sent: true };
        saveDraft();
      } else if (session.expectedCount && session.strengthProfile) {
        participant.name = session.strengthProfile.name;
        participant.strengths = session.strengthProfile.strengths;
      }
      participant.extra = participant.extra || [];
      participant.scores = participant.scores.map(row => ({ ...row, goal: 10 }));
      participant.strengths = participant.strengths.slice(0, strengthCount);
    }
    render();
    if (location.hash === '#codigo') app.querySelector('#codigo')?.scrollIntoView();
  } catch (error) {
    app.setAttribute('aria-busy', 'false');
    let needsSetup = false;
    if (coachRoute && error.status === 401) {
      try { ({ needsSetup } = await request('/coach-auth')); }
      catch (authError) { error = authError; }
    }
    app.innerHTML = coachRoute ? coachGate(error, needsSetup) :
      '<section class="panel"><h2>No pudimos abrir la sesión</h2><p>Revisa la invitación que recibiste o vuelve al inicio.</p><a href="/">Ir al inicio</a></section>';
    if (!coachRoute) notify(error.message, true);
  }
}
if (lifeDafoRoute) {
  document.querySelector('#catalog').hidden = true;
  const tool = document.querySelector('#life-dafo-tool');
  const target = tool.querySelector('[data-life-dafo]');
  tool.hidden = false;
  document.title = 'DAFO de vida · Herramientas de Coaching';
  loadLifeDafoModule().then(({ setupLifeDafo }) => setupLifeDafo(target, { html })).catch(() => {
    target.textContent = 'No se pudo abrir el DAFO. Recarga la página para intentarlo de nuevo.';
  });
} else if (lifeWheelRoute) {
  document.querySelector('#catalog').hidden = true;
  const tool = document.querySelector('#life-wheel-tool');
  tool.hidden = false;
  document.title = 'Rueda de la Vida · Herramientas de Coaching';
  loadLifeWheelModule().then(({ setupLifeWheel }) => setupLifeWheel(tool.querySelector('[data-life-wheel]'), {
    html, chart: lifeWheelChart, chartPanel: wheelPanel('Mi rueda de la vida', false, false, false),
  })).catch(() => {
    tool.querySelector('[data-life-wheel]').textContent = 'No se pudo abrir la rueda. Recarga la página para intentarlo de nuevo.';
  });
} else if (discRoute) {
  document.querySelector('#catalog').hidden = true;
  const tool = document.querySelector('#disc-tool');
  tool.hidden = false;
  document.title = 'Test DISC · Herramientas de Coaching';
  loadDiscModule().then(({ setupDisc }) => setupDisc(tool)).catch(() => {
    tool.querySelector('#disc-access').textContent = 'No se pudo abrir el cuestionario. Recarga la página para intentarlo de nuevo.';
  });
} else if (params.has('adn') && !sessionId && (teamsRoute || coachRoute || catalogRoute)) {
  document.querySelector('#catalog').hidden = true;
  document.querySelector('#workspace').hidden = false;
  document.querySelector('#begin-evaluation').hidden = true;
  document.querySelector('#tool-title').textContent = 'ADN del equipo';
  document.title = 'ADN del equipo · Herramientas de Coaching';
  if (coachRoute) document.body.dataset.screen = 'coach';
  const moduleUrl = new URL('/adn.js', location.origin);
  moduleUrl.search = new URL(import.meta.url).search;
  import(moduleUrl).then(({ setupAdn }) => setupAdn({ app, coach: coachRoute, id: params.get('adn'), strengths, html, field, notify, coachGate, request, navigation: coachRoute ? coachNavigation('equipos', '/coach?adn=', 'ADN del equipo') : '' })).catch(() => {
    app.textContent = 'No se pudo abrir ADN del equipo. Recarga la página para intentarlo de nuevo.';
    app.setAttribute('aria-busy', 'false');
  });
} else if (logrosRoute) {
  document.querySelector('#catalog').hidden = true;
  document.querySelector('#workspace').hidden = false;
  document.querySelector('#begin-evaluation').hidden = true;
  document.querySelector('#tool-title').textContent = 'Sesión de logros';
  document.title = 'Sesión de logros · Herramientas de Coaching';
  app.innerHTML = '<section class="panel flow-panel"><h2>Entrar a Sesión de logros</h2>' +
    '<p>Escribe el código que empieza por LOG y que te compartió tu coach.</p>' + joinForm() + '</section>';
  app.setAttribute('aria-busy', 'false');
  const form = app.querySelector('#join-room');
  const input = form.elements.code;
  input.placeholder = 'LOG-AB12-CD34-EF56-7890';
  input.maxLength = 32;
  const code = params.get('codigo')?.trim();
  if (code) {
    input.value = code;
    form.requestSubmit(form.querySelector('button[type="submit"]'));
  }
} else if (retosRoute || reinvencionRoute) {
  document.querySelector('#catalog').hidden = true;
  document.querySelector('#workspace').hidden = false;
  document.querySelector('#begin-evaluation').hidden = true;
  const title = reinvencionRoute ? 'Reinvención del equipo' : 'Retos del equipo';
  document.querySelector('#tool-title').textContent = title;
  document.title = title + ' · Herramientas de Coaching';
  app.innerHTML = '<section class="panel flow-panel"><h2>Entrar a ' + title + '</h2>' +
    '<p>Escribe el código de Retos que empieza por RET y que te compartió tu coach.</p>' +
    joinForm() + (reinvencionRoute ? '<p data-rein-entry-help hidden>Si aún estás esperando acceso al equipo, <a href="' +
      retosPath + '">abre Retos y completa tu registro</a>.</p>' : '') + '</section>';
  app.setAttribute('aria-busy', 'false');
  const form = app.querySelector('#join-room');
  const input = form.elements.code;
  input.placeholder = 'RET-AB12-CD34-EF56-7890';
  input.maxLength = 32;
  const code = params.get('codigo')?.trim();
  if (code) {
    input.value = code;
    form.requestSubmit(form.querySelector('button[type="submit"]'));
  }
} else if (['/diagnostico-individual', '/diagnostico-individual/'].includes(location.pathname)) {
  document.querySelector('#catalog').hidden = true;
  const diagnosis = document.querySelector('#individual-diagnosis');
  diagnosis.hidden = false;
  document.title = 'Diagnóstico individual · Herramientas de Coaching';
  loadDiagnosisModule().then(({ setupDiagnosis }) => setupDiagnosis(diagnosis));
} else if (!catalogRoute) {
  document.querySelector('#catalog').hidden = true;
  document.querySelector('#workspace').hidden = false;
  document.querySelector('#begin-evaluation').hidden = true;
  document.title = coachRoute ? 'Panel del coach · Herramientas de Coaching' : 'Rueda de Equipos · Herramientas de Coaching';
  if (coachRoute) {
    document.querySelector('#tool-category').hidden = true;
    document.querySelector('#tool-title').textContent = 'Panel del coach';
  }
  init();
} else {
  const redirectLegacyLink = () => {
    const step = location.hash.slice(1);
    if (step === 'codigo' || flow.includes(step)) location.replace(wheelPath + location.hash);
  };
  redirectLegacyLink();
  window.addEventListener('hashchange', redirectLegacyLink);
}
