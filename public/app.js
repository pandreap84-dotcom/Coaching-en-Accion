const app = document.querySelector('#app');
const status = document.querySelector('#status');
const params = new URLSearchParams(location.search);
const sessionId = params.get('sesion');
const coachRoute = location.pathname === '/coach';
const oldCoachKey = new URLSearchParams(location.hash.slice(1)).get('coach') || '';
const claimKey = 'rueda-reclamar-' + sessionId;
const initialFactors = ['Comunicación y resolución de conflictos', 'Trabajo en equipo', 'Liderazgo', 'Organización y proyección', 'Manejo del tiempo', 'Confianza', '', ''];
const factorQuestions = [
  '¿Cómo valoras la comunicación interna y el manejo de conflictos?',
  '¿Cómo valoras la disposición del equipo a colaborar y apoyarse?',
  '¿Cómo valoras el liderazgo que se ejerce en todo el equipo?',
  '¿Qué tan alineado está el equipo con sus objetivos estratégicos?',
  '¿Cómo valoras el manejo del tiempo y las agendas del equipo?',
  '¿Qué tanto cumple el equipo sus promesas y habla con honestidad?',
];
const virtues = [
  ['Sabiduría y conocimiento', ['Creatividad', 'Curiosidad', 'Juicio o pensamiento crítico', 'Amor por el aprendizaje', 'Perspectiva']],
  ['Coraje', ['Valentía', 'Perseverancia', 'Honestidad', 'Entusiasmo']],
  ['Humanidad', ['Amor', 'Bondad', 'Inteligencia social']],
  ['Justicia', ['Trabajo en equipo', 'Equidad', 'Liderazgo']],
  ['Templanza', ['Perdón', 'Humildad', 'Prudencia', 'Autorregulación']],
  ['Trascendencia', ['Apreciación de la belleza y la excelencia', 'Gratitud', 'Esperanza', 'Espiritualidad', 'Sentido del humor']],
];
const strengths = virtues.flatMap(([, items]) => items);
const strengthCount = 5;
const soloFactors = [...initialFactors.slice(0, 6), 'Propósito', 'Positividad'];
const participantKeyName = 'rueda-participante-' + sessionId;
const draftKey = 'rueda-diagnostico-' + (sessionId || 'individual');
const roomDraftKey = 'rueda-grupo-borrador-' + sessionId;
const flow = ['registro', 'fortalezas', 'rueda', 'resultado', 'sala', 'autoevaluacion', 'dialogo', 'desarrollo', 'analisis'];
const wheelPath = '/rueda-de-equipos';
const teamsRoute = ['/coaching-de-equipos', '/coaching-de-equipos/'].includes(location.pathname);
const catalogRoute = location.pathname === '/' && !sessionId && !oldCoachKey &&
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

function notify(message = '', error = false) {
  status.textContent = message;
  status.classList.toggle('error', error);
}

async function request(path = '', method = 'GET', payload) {
  const url = ['/coach', '/coach-auth', '/inbox', '/group-inbox', '/individual-send', '/individual-status'].includes(path) ? '/api' + path : sessionId ? '/api/sessions/' + encodeURIComponent(sessionId) + path : '/api/sessions';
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
  localSaved = saveLocal(draftKey, participant);
  participantDirty = !localSaved;
}

function selectedStep() {
  const step = location.hash.slice(1);
  if (!flow.includes(step)) return 'inicio';
  if (step === 'registro') return session.groupSent && participant.sent ? 'resultado' : step;
  const teamStep = ['sala', 'desarrollo', 'analisis'].includes(step);
  if (teamStep && !sessionId) return 'inicio';
  if (!participant.name.trim()) return 'registro';
  if (session.expectedCount && participant.strengths.length === strengthCount && step !== 'fortalezas') return 'sala';
  if (step === 'fortalezas' || participant.strengths.length !== strengthCount) return 'fortalezas';
  if (['resultado', 'sala', 'desarrollo', 'analisis'].includes(step) && !participant.saved) return 'rueda';
  if (teamStep) return participant.sent ? 'sala' : 'resultado';
  return step;
}

function showStep(step) {
  history.pushState(null, '', '#' + step);
  render();
  app.querySelector('h2')?.focus();
}

function stepLink(step, label, primary = false) {
  return '<a class="button' + (primary ? ' primary' : '') + '" href="#' + step + '">' + label + '</a>';
}

function landing() {
  return '<div class="layout"><section class="panel"><h2 tabindex="-1">' + (sessionId ? html(session.name) : 'Explora cómo está tu equipo') +
    '</h2><p>Usa la rueda para conversar sobre cómo trabaja tu equipo, qué hace bien y qué puede mejorar.</p>' +
    (session.expectedCount ? '<div class="actions">' + stepLink(participant.name ? 'sala' : 'registro', participant.name ? 'Entrar a la sala' : 'Comenzar', true) + '</div>' :
    participant.saved ? '<div class="actions">' + stepLink('resultado', 'Ver mi resultado') + joinLink() + '</div>' :
      participant.name ? '<div class="actions">' + stepLink('rueda', 'Continuar borrador') + '</div>' : '') + '</section>' +
    '<aside class="panel"><h3>Cómo funciona</h3><ol>' +
    '<li><strong>Prepárate.</strong> Escribe tu nombre y elige tus cinco fortalezas.</li>' +
    (session.expectedCount ? '<li><strong>Acuerden los factores.</strong> Una persona guarda los dos factores elegidos por el equipo. Aparecerán para todos.</li>' +
    '<li><strong>Califica al equipo una vez.</strong> Responde en silencio. La rueda grupal muestra el promedio cuando todos envían su calificación.</li>' +
    '<li><strong>Revisa tu aporte.</strong> Completa tu autoevaluación, conversen sobre los resultados y elijan fortalezas para su plan de acción.</li>' :
    '<li><strong>Responde por tu cuenta.</strong> Califica cómo ves al equipo y envía tus respuestas al coach.</li>' +
    '<li><strong>Trabajen en equipo.</strong> Si tienen una sesión con código, completen la rueda grupal y acuerden qué harán para mejorar.</li>') + '</ol>' +
    (sessionId ? '<p class="muted">Tu coach recibirá tu evaluación individual para la sesión de equipo.</p>' : '') +
    '</aside></div>' + (!sessionId ? '<section class="panel wheel-join" id="codigo"><h2>Entrar a una sesión de equipo</h2>' +
      '<p>Si tu coach te dio un código, ingrésalo aquí antes de comenzar para guardar tus respuestas en la sesión correcta.</p>' + joinForm() + '</section>' : '');
}

function registration() {
  return '<section class="panel flow-panel"><h2 tabindex="-1">Registro</h2><p>Escribe tu nombre y pulsa <strong>Continuar a fortalezas</strong>.</p>' +
    '<p class="muted">Tu coach recibirá tu nombre, tus cinco fortalezas y tu calificación cuando la envíes.</p>' +
    '<form id="register">' + field('Tu nombre', 'name="person" maxlength="100" required autocomplete="off"', participant.name) +
    '<div class="actions"><button class="button primary" type="submit">Continuar a fortalezas</button>' + stepLink('inicio', 'Volver al inicio') +
    '</div></form></section>';
}

function start() {
  return '<section class="panel"><h2>Crear sesión grupal</h2><p>Indica el nombre del equipo y cuántas personas responderán. Revisa los ocho factores y comparte el código.</p><form id="create">' +
    field('Nombre del equipo', 'name="team" maxlength="100" required placeholder="Ej. Equipo comercial"') +
    field('¿Cuántas personas van a calificar?', 'name="expected" type="number" min="1" max="100" step="1" required inputmode="numeric"') +
    '<p class="small muted">El promedio aparece automáticamente al recibir ese número de calificaciones.</p>' +
    '<h3 class="area-heading">Ocho factores iniciales</h3><div class="factor-grid">' +
    soloFactors.map((factor, index) => field('Factor ' + (index + 1), 'name="factor" maxlength="70" required placeholder="Nombre del factor"', factor)).join('') +
    '</div><p id="create-error" class="inline-error" role="alert" hidden></p><button type="submit" class="button primary">Crear sesión y generar código</button></form></section>';
}

function scoreRows(scores, editable, names, showQuestions, offset = 0) {
  return names.map((name, position) => {
    const index = position + offset;
    const row = scores?.[index] || { goal: 10 };
    const prompt = initialFactors.indexOf(name);
    const question = prompt < 0 ? '¿Qué tan satisfecho estás con el equipo en esta área?' : factorQuestions[prompt];
    const gap = typeof row.current === 'number' && typeof row.goal === 'number' ? row.goal - row.current : '';
    return '<tr><th scope="row">' + html(name) + (showQuestions ? '<div class="small muted">' + question + '</div>' : '') + '</th>' +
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

function wheelPanel(title, showAverage = false, assign = false) {
  return '<section class="panel"><h3>' + title + '</h3><canvas class="wheel' + (assign ? ' drop-wheel' : '') + '" width="1040" height="880" role="img" aria-label="Rueda de evaluación. Los puntajes exactos están en la tabla."></canvas>' +
    '<div class="legend"><span><i style="--color:' + colors.current + '"></i> Actual</span><span><i style="--color:' + colors.goal + '"></i> Meta</span>' +
    (showAverage ? '<span><i style="--color:' + colors.average + '"></i> Promedio individual actual</span>' : '') + '</div></section>';
}

function drawWheel() {
  const canvas = app.querySelector('canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 1040, 880);
  ctx.save();
  ctx.scale(2, 2);
  const x = 260, y = 220, radius = 136;
  const person = isCoach && view === 'results' ? session.participants.find(entry => entry.id === selectedPerson) : null;
  const personal = !isCoach && ['rueda', 'resultado'].includes(view) ? participant : person;
  const extra = personal?.extra || (isCoach && ['group', 'strengths'].includes(view) ? group.extra : []);
  const names = view === 'sala' ? room.factors : [...session.factors, ...extra.map(row => row.name || 'Factor adicional')];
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
  const data = canvas.closest('#shared-self-wheel') ? selfDraft : view === 'sala' ? room.summary : personal ? [...personal.scores, ...(personal.extra || [])] :
    view === 'results' ? averages() : group && [...group.scores, ...extra];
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
    '<p class="small muted">Pulsa una fortaleza marcada para quitarla. Cuando tengas cinco, pulsa <strong>Continuar</strong>.</p>' +
    '<p class="score-state" id="strength-count" role="status">' + selected.length + ' de ' + strengthCount + ' seleccionadas</p>' +
    '<div class="virtues">' + virtues.map(([title, items]) => '<fieldset class="virtue"><legend>' + title + '</legend><div class="rank-choices">' +
      items.map(name => {
        const index = strengths.indexOf(name);
        return '<button type="button" class="chip rank-choice" data-action="rank-' + index + '" aria-pressed="' + Boolean(rank(index)) + '">' +
          (rank(index) ? '<span class="rank-number" aria-label="Puesto ' + rank(index) + '">' + rank(index) + '</span> ' : '') + name + '</button>';
      }).join('') + '</div></fieldset>').join('') + '</div>' +
    '<div class="actions">' + stepLink('registro', 'Anterior') + button('save-individual-draft', 'Guardar') +
    '<button type="button" class="button primary" data-action="finish-ranking"' + (selected.length !== strengthCount ? ' disabled' : '') +
    '>Continuar</button></div></section>' +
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
      '<h3>Código del equipo</h3><p>Compártelo con los participantes. Dentro de <strong>Rueda de Equipos</strong>, deben escribirlo en <strong>Código de la sesión</strong> y pulsar <strong>Entrar con código</strong>.</p>' +
      '<div class="invite-code-block"><output id="invite-code">' + invitationCode() + '</output>' + button('copy-code', 'Copiar código', true) + '</div>' +
      field('Enlace directo para participantes', 'id="invite" readonly', link) +
      '<div class="actions">' + button('copy-invite', 'Copiar enlace') + '</div>') +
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
    return '<section class="panel"><h2>Calificaciones recibidas</h2><p>Selecciona a una persona para consultar su calificación del equipo y su autoevaluación. El promedio oficial está en Rueda grupal.</p>' +
      '<div class="actions">' + button('refresh', 'Actualizar respuestas') + button('view-sala', 'Ver rueda grupal', true) + '</div>' +
      (session.participants.length ? '<ul class="participants">' + session.participants.map(entry =>
        '<li>' + button('person-' + entry.id, html(entry.name)) + '</li>').join('') + '</ul>' :
        '<p class="callout">Todavía no hay calificaciones.</p>') + '</section>';
  }
  return '<div class="layout"><section class="panel"><h2>Resultados individuales</h2><p class="muted">' + html(session.name) + '</p>' +
    '<p>Abre una respuesta para ver cómo esa persona calificó al equipo, o elige el promedio para ver la percepción de quienes respondieron.</p>' +
    (person ? '<p class="small muted">Respuesta de ' + html(person.name) + ' · ' + receiptTime(person.submittedAt) + '</p>' : '') + '<div class="actions">' + button('refresh', 'Actualizar respuestas') +
    '</div><ul class="participants"><li>' + button('select-average', session.expectedCount ? 'Volver a la lista' : 'Promedio de las evaluaciones (' + session.participants.length + ')', !person) + '</li>' +
    session.participants.map(entry => '<li>' + button('person-' + entry.id, html(entry.name) + ' · Respuesta ' + entry.order, entry.id === selectedPerson) + '</li>').join('') +
    '</ul>' + (!mean ? '<p class="callout">Cuando los integrantes guarden sus evaluaciones, aquí podrás compararlas.</p>' :
      scoreTable(person ? [...person.scores, ...(person.extra || [])] : mean, false, person ? [...session.factors, ...(person.extra || []).map(row => row.name)] : session.factors)) +
    (person ? '<h3 class="spaced">Fortalezas de ' + html(person.name) + '</h3>' +
      (person.strengths.length ? '<ol class="rank-list">' + person.strengths.map(index => '<li>' + strengths[index] + '</li>').join('') + '</ol>' :
        '<p class="muted">Esta evaluación aún no tiene fortalezas registradas.</p>') : '') +
    (person?.selfScores ? '<h3 class="spaced">Autoevaluación personal</h3><p>Estos puntajes describen su propio aporte al equipo.</p>' +
      scoreTable(person.selfScores.map(current => ({ current, goal: 10 })), false, [...session.factors, ...person.extra.map(row => row.name)]) : '') +
    (person?.contribution ? '<h3>Aporte individual</h3><p>' + html(person.contribution) + '</p>' : '') +
    (person ? '<div class="actions response-actions">' + (!session.archivedAt && !session.groupSent ? button('reset-response', 'Reiniciar respuesta') : '') +
      button('delete-response', 'Eliminar respuesta') + '</div>' : '') +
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
let factorDraft = ['', ''];
let selfDraft = null;
let developmentDraft = null;
let developmentDirty = false;
let analysisMode = false;
let analysisDraft = null;
const planQuestions = ['¿Qué acción concreta van a realizar y qué fortaleza usarán?', '¿Quién se encargará de impulsarla?', '¿Cuándo y cómo revisarán el avance?'];
let planDraft = null;
let analysisDirty = false;
let analysisVersion = 0;
let roomFactors;
let roomBallot;
let roomCards = [];
let roomStrength = null;
let roomUse = 'mejora';
let roomTimer;
let roomLoading = 0;
let roomDirty = false;
const teamSelectionDraft = {
  mejora: { factors: [], strengths: [] },
  aplicada: { factors: [], strengths: [] },
};

function invitationCode() {
  return sessionId.slice(0, 16).match(/.{1,4}/g).join('-').toUpperCase();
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
  const pendingScores = new Map((draft?.custom || []).filter(row => numericScore(row.current))
    .map(row => [row.name.trim().normalize('NFC').toLowerCase(), { current: row.current, goal: 10 }]));
  room = data;
  session.groupSent = Boolean(data.receipt);
  roomFactors = data.factors;
  roomDirty = Boolean(draft);
  if (!analysisDirty || !keepDraft || data.receipt?.finishedAt) {
    analysisDraft = data.receipt?.reflections.length ? [...data.receipt.reflections] : roomQuestions.map(() => '');
    planDraft = data.receipt?.plan ? [...data.receipt.plan] : planQuestions.map(() => '');
    analysisVersion = data.receipt?.version || 0;
    analysisDirty = false;
  }
  roomCards = (data.own?.cards || []).filter(card => roomFactors.includes(card.factor));
  const saved = data.own?.ballot;
  const suggestions = draft?.proposals || saved?.proposals || participant?.extra.map(row => row.name) || [];
  roomBallot = {
    scores: roomFactors.map((name, index) => ({ current: (index < 8 ? saved?.scores[index] : saved?.extra.find(row => row.name === name)?.current) ?? '', goal: 10 })),
    custom: draft?.custom || [0, 1].map(index => ({ name: suggestions[index] || '', current: '', goal: 10 })),
    reflections: saved?.reflections || roomQuestions.map(() => ''),
  };
  if (draft) {
    roomBallot.scores = roomFactors.map((name, index) => previousScores.get(name) ||
      (index >= 8 ? pendingScores.get(name.normalize('NFC').toLowerCase()) : null) || roomBallot.scores[index]);
    roomBallot.reflections = draft.reflections;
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

function roomBoards() {
  return roomFactors.map((name, index) => {
    const group = (cards, label) => {
      const tags = new Set(cards.filter(card => card.factor === name).map(card =>
        '<span class="chip">' + strengths[card.strength] + ' · ' + useLabel(card.use) + '</span>'));
      return tags.size ? '<div class="room-board-links"><p class="small muted">' + label + '</p><div class="chips">' + [...tags].join('') + '</div></div>' : '';
    };
    const links = group(room.teamCards, 'Acuerdos del equipo') + group(room.cards, 'Aportes individuales');
    return '<div class="target" data-room-drop="' + index + '"><p><strong>' + html(name) + '</strong></p>' +
      (links || '<span class="small muted">Sin fortalezas vinculadas</span>') + '</div>';
  }).join('');
}

function roomDiscussions() {
  return '<details><summary>Aportes a la conversación</summary>' + roomQuestions.map((question, index) =>
    '<h4 class="spaced">' + question + '</h4>' +
    (room.discussions[index].length ? '<ul>' + room.discussions[index].map(answer => '<li>' + html(answer) + '</li>').join('') + '</ul>' :
      '<p class="small muted">Sin aportes todavía.</p>')).join('') + '</details>';
}

function roomFactorStatus() {
  return roomFactors.length === 10 ?
    'Califica cómo ves al equipo en los diez factores, incluidos los dos que acordaron. Usa una escala de 1 a 10 y pulsa «Guardar calificación grupal».' :
    'Conversen sobre cómo está el equipo y acuerden dos factores adicionales. Una persona escribe los nombres, califica los diez factores y guarda. Los demás verán los mismos nombres y podrán guardar sus propios puntajes.';
}

function roomAdditionalFactors() {
  if (roomFactors.length === 10) return '';
  return '<h4 class="spaced">Dos factores acordados por el equipo</h4>' +
    roomBallot.custom.map((row, index) => '<div class="extra-row">' +
      '<label class="field name">Factor ' + (index + 9) + '<input data-room-extra-name="' + index +
      '" maxlength="70" required value="' + html(row.name) + '"></label>' +
      '<label class="field">Actual<input type="number" min="1" max="10" step="1" inputmode="numeric" required data-room-extra-score="' + index +
      '" aria-label="Puntaje del factor ' + (index + 9) + '" value="' + html(row.current) + '"></label>' +
      '<div class="field">Meta<span class="fixed-goal">10</span></div></div>').join('');
}

function roomCardControls() {
  if (room.receipt?.finishedAt) return '<p class="callout">Sesión finalizada. Las tarjetas vinculadas quedan disponibles para consulta.</p>';
  return '<p>Selecciona una tarjeta o arrástrala a la rueda. Elige «Para mejorar» en un factor bajo o «Ya aplicada» en uno fuerte.</p>' +
    '<div class="chips">' + participant.strengths.map(index =>
      '<button type="button" class="chip" data-room-card="' + index + '" aria-pressed="' + (roomStrength === index) + '">' + strengths[index] + '</button>').join('') +
    '</div><div class="assignment-fields"><label class="field">Área<select id="room-target">' + roomFactors.map((name, index) =>
      '<option value="' + index + '">' + html(name) + '</option>').join('') +
    '</select></label><label class="field">Cómo se usa<select id="room-use"><option value="mejora">Para mejorar</option><option value="aplicada"' +
    (roomUse === 'aplicada' ? ' selected' : '') + '>Ya aplicada</option></select></label></div>' +
    '<div class="actions">' + button('room-assign', 'Vincular fortaleza', true) + '</div>' +
    (roomCards.length ? '<h4 class="spaced">Tus tarjetas vinculadas</h4><div class="chips">' + roomCards.map((card, index) =>
      button('room-unlink-' + index, html(card.factor) + ' · ' + strengths[card.strength] + ' · ' + useLabel(card.use) + ' ×')).join('') + '</div>' : '');
}

function showSharedStage(stage) {
  sharedStage = stage;
  analysisMode = stage === 'analisis';
  if (isCoach) {
    render();
    app.querySelector('h2')?.focus();
  } else showStep(stage);
}

function sharedRoom() {
  const title = '<div class="room-title"><h2 tabindex="-1">' + html(session.name) + ' · Rueda de Equipos</h2>' +
    button('room-refresh', 'Actualizar sala') + '</div>';
  const steps = '<p class="muted">Factores compartidos → Calificación del equipo → Autoevaluación → Diálogo → Fortalezas y acción</p>';
  const archived = room.archived || session.archivedAt;
  if (!room.receipt) {
    const progress = '<p class="score-state" id="shared-progress" role="status">' + sharedProgress() + '</p>';
    if (room.factors.length < 10) {
      const fields = factorDraft.map((value, index) => field('Factor ' + (index + 9),
        'name="name" data-shared-factor="' + index + '" maxlength="70" required placeholder="' +
          ['Ej. Coordinación', 'Ej. Aprendizaje'][index] + '" aria-describedby="shared-factor-error"', value)).join('');
      return title + '<section class="panel">' + steps + '<h3>1. Acuerden los dos factores adicionales</h3>' +
        '<p>Escriban dos nombres distintos que no estén en la lista. Una persona guarda los factores y la rueda de todos se actualiza automáticamente.</p>' +
        '<ul>' + room.factors.map(name => '<li>' + html(name) + '</li>').join('') + '</ul>' +
        (archived ? '<p>La sesión fue archivada antes de acordar los factores.</p>' :
          '<form id="shared-factors">' + fields + '<p class="inline-error" id="shared-factor-error" role="alert" hidden></p>' +
          '<button type="submit" class="button primary">Guardar factores y continuar</button></form>') +
        '</section>';
    }
    const rating = !isCoach && !room.ownReady && !archived ?
      '<p>Califica en silencio cómo ves a tu equipo hoy, del 1 (muy insatisfecho) al 10 (totalmente satisfecho).</p>' +
      '<form id="shared-rating">' + scoreTable(roomBallot.scores, true, room.factors, true) +
      '<div class="actions">' + button('save-room-draft', 'Guardar borrador') +
      '<button type="submit" class="button primary">Enviar mi calificación</button></div></form>' :
      '<p>' + (archived ? 'La sesión fue archivada antes de completar las calificaciones.' : isCoach ?
        'Cuando llegue la última calificación, aquí aparecerá una sola rueda con el promedio de cada factor.' :
        'Tu calificación ya se guardó. Cuando todos respondan, aquí verás el promedio del equipo.') + '</p>';
    return title + '<section class="panel">' + steps + '<h3 tabindex="-1" id="shared-rating-heading">2. Califiquen cómo está el equipo</h3>' +
      progress + (isCoach ? '<ul>' + room.factors.map(name => '<li>' + html(name) + '</li>').join('') + '</ul>' : '') +
      rating + '</section>';
  }
  if (sharedStage === 'autoevaluacion' && !isCoach) {
    selfDraft ||= room.factors.map((_, index) => ({ current: room.selfScores?.[index] ?? '', goal: 10 }));
    const readonly = archived || Boolean(room.receipt.dialogueAt);
    return title + '<div class="layout"><section class="panel">' + steps + '<h3>3. Evalúa tu propio aporte</h3>' +
      '<p>Califica tu aporte en cada factor, del 1 (muy bajo) al 10 (excelente). Por ejemplo, en Comunicación piensa en cómo escuchas y compartes tus ideas.</p>' +
      '<form id="shared-self">' + scoreTable(selfDraft, !readonly, room.factors) +
      '<div class="actions">' + button('shared-sala', 'Anterior') +
      (readonly ? button('shared-dialogo', 'Ver diálogo', true) :
        '<button type="submit" class="button primary">Guardar mi autoevaluación</button>') + '</div></form></section>' +
      '<div id="shared-self-wheel">' + wheelPanel('Mi rueda de autoevaluación') + '</div></div>';
  }
  if (sharedStage === 'dialogo' && (isCoach || room.selfScores)) {
    const done = Boolean(room.receipt.dialogueAt);
    const writable = !done && !archived;
    const prompts = roomQuestions.map((question, index) => '<label class="field">' + question +
      '<textarea data-analysis-reflection="' + index + '" maxlength="2000"' + (writable ? ' required' : ' readonly') + '>' +
      html(analysisDraft[index]) + '</textarea></label>').join('');
    const ready = room.selfExpected > 0 && room.selfCount === room.selfExpected;
    return title + '<section class="panel">' + steps + '<h3>4. Conversen sobre lo que encontraron</h3>' +
      '<p class="score-state" id="shared-progress" role="status">' + sharedProgress() + '</p><form id="shared-dialogue">' +
      prompts + '<div class="actions">' + button('shared-sala', 'Ver rueda grupal') +
      (writable ? '<button id="save-shared-dialogue" type="submit" class="button primary"' + (ready ? '' : ' disabled') + '>Guardar diálogo y continuar</button>' : '') +
      (done ? button(isCoach ? 'shared-analisis' : 'shared-desarrollo', 'Continuar con Fortalezas de Carácter', true) : '') +
      '</div></form></section>';
  }
  return title + '<div class="layout"><section class="panel">' + steps + '<h3>Promedio de la calificación del equipo</h3>' +
    '<p>Revisen con el coach el promedio de las ' + room.receipt.responseCount +
    ' calificaciones antes de continuar.</p>' +
    scoreTable(room.summary, false, room.factors) + '<div class="actions">' +
    (!isCoach && (!archived || room.selfScores) ? button('shared-autoevaluacion', room.selfScores ? 'Ver mi autoevaluación' : 'Continuar a mi autoevaluación', true) : '') +
    (isCoach || room.selfScores ? button('shared-dialogo', 'Ir al diálogo del equipo', isCoach) : '') +
    (room.receipt.dialogueAt ? button(isCoach ? 'shared-analisis' : 'shared-desarrollo', 'Ver fortalezas y plan') : '') +
    '</div></section>' + wheelPanel('Rueda grupal consolidada') + '</div>';
}

const personalUses = {
  mejora: { title: 'Puntajes más bajos', guidance: 'Elige los factores que quieres mejorar.',
    reflection: '¿En qué situación concreta aplicarías estas fortalezas?' },
  aplicada: { title: 'Puntajes más altos', guidance: 'Elige los factores en los que tu equipo se destaca.',
    reflection: '¿Cómo ayudaron estas fortalezas a conseguir el resultado?',
    continuation: '¿Cómo puedes seguir aprovechándolas?' },
};

function personalDevelopment() {
  developmentDraft ||= room.personalResult.development ?
    structuredClone(room.personalResult.development) : { selections: [], commitment: '', followUp: '' };
  const editable = !room.archived;
  const strengthsForPlan = [...new Set([...room.personalResult.strengths, ...room.teamStrengths.map(item => item.strength)])];
  const note = (name, label, value) => '<label class="field">' + label +
    '<textarea name="' + name + '" maxlength="600"' + (editable ? ' required' : ' readonly') + '>' + html(value) + '</textarea></label>';
  const groups = Object.entries(personalUses).map(([use, labels]) => {
    const direction = use === 'mejora' ? 1 : -1;
    const ranked = room.factors.map((factor, index) => ({ factor, score: room.summary[index].current }))
      .filter(row => typeof row.score === 'number')
      .sort((a, b) => direction * (a.score - b.score));
    const chosen = developmentDraft.selections.filter(row => row.use === use);
    const available = ranked.filter(row => !chosen.some(item => item.factor === row.factor));
    const chooser = editable && available.length ? '<div class="development-picker">' +
      '<label class="field">Selecciona un factor<select id="development-' + use + '">' +
      available.map(row => '<option value="' + html(row.factor) + '">' + html(row.factor) + ' · ' + fmt(row.score) + '</option>').join('') +
      '</select></label>' + button('development-add-' + use, 'Agregar factor') + '</div>' : '';
    const cards = chosen.map(row => {
      const index = developmentDraft.selections.indexOf(row);
      const score = ranked.find(item => item.factor === row.factor)?.score;
      const options = strengthsForPlan.map(strength => '<label class="choice"><input type="checkbox" name="strength" value="' +
        strength + '"' + (row.strengths.includes(strength) ? ' checked' : '') + (editable ? '' : ' disabled') +
        '> ' + strengths[strength] + '</label>').join('');
      return '<article class="development-card" data-development-index="' + index + '"><div class="room-title"><h4>' +
        html(row.factor) + ' <span class="development-score">' + fmt(score) + ' / 10</span></h4>' +
        (editable ? button('development-remove-' + index, 'Quitar') : '') + '</div>' +
        '<fieldset class="virtue"><legend>' + (use === 'mejora' ? 'Fortalezas que pondré en práctica' : 'Fortalezas que ya uso') +
        '</legend><div class="development-choices">' + options + '</div></fieldset>' +
        note('reflection', labels.reflection, row.reflection) +
        (labels.continuation ? note('continuation', labels.continuation, row.continuation) : '') + '</article>';
    }).join('');
    return '<section class="development-group"><h3>' + labels.title + '</h3><p>' + labels.guidance + '</p>' + chooser + cards + '</section>';
  }).join('');
  return '<div class="room-title"><h2 tabindex="-1">Fortalezas y plan personal</h2>' +
    button('room-refresh', 'Actualizar sala') + '</div><div class="layout development-layout">' +
    '<aside class="development-wheel">' + wheelPanel('Rueda grupal') + '<div class="panel stacked">' + teamExtremes() + '</div></aside>' +
    '<section class="panel"><form id="personal-development"><p>Elige al menos un factor en cada bloque. Selecciona sus fortalezas y escribe un ejemplo.</p>' +
    groups + '<h3 class="spaced">Mi compromiso</h3>' +
    note('commitment', '¿Qué acción concreta voy a realizar?', developmentDraft.commitment) +
    note('followUp', '¿Cuándo y cómo revisaré mi avance?', developmentDraft.followUp) +
    '<p class="inline-error" id="development-error" role="alert" hidden></p><div class="actions">' +
    button(session.expectedCount ? 'shared-dialogo' : 'shared-sala', 'Anterior') +
    (editable ? '<button class="button primary" type="submit">Guardar mi plan</button>' : '') +
    (room.personalResult.development ? button('download-development', 'Descargar PDF', true) :
      '<button type="button" class="button" disabled>Descargar PDF</button>') +
    button('shared-analisis', 'Ir al plan del equipo') + '</div></form></section></div>';
}

async function downloadDevelopment() {
  if (developmentDirty) throw new Error('Guarda tus cambios antes de descargar el PDF.');
  const personal = room.personalResult;
  if (!personal?.development) return;
  const { saveDevelopmentPdf } = await import('/informe.js');
  const wheelImage = app.querySelector('.development-wheel canvas')?.toDataURL('image/png');
  const scores = room.factors.map((factor, index) => ({
    factor, team: room.summary[index].current,
    perception: personal.scores.find(row => row.factor === factor)?.current,
    personal: personal.selfScores?.[index],
  }));
  await saveDevelopmentPdf({
    team: session.name,
    participant: personal.name,
    scores, wheelImage,
    signatureStrengths: personal.strengths.map(index => strengths[index]),
    development: { ...personal.development, selections: personal.development.selections.map(item => ({
      ...item, strengths: item.strengths.map(index => strengths[index]),
    })) },
    reflections: roomQuestions.map((question, index) => ({ question, answer: room.receipt.reflections[index] })).filter(item => item.answer),
    teamPlan: (room.receipt.plan || []).map((answer, index) => ({ question: planQuestions[index], answer })).filter(item => item.answer),
  });
}

function sharedProgress() {
  return room.receipt ? room.selfCount + ' de ' + room.selfExpected + ' autoevaluaciones guardadas' :
    room.responseCount + ' de ' + room.expectedCount + ' calificaciones recibidas';
}

function teamRoom() {
  if (!room) return '<section class="panel"><h2>Rueda de Equipos · Grupal</h2><p class="muted">Cargando la sala…</p>' + button('room-refresh', 'Actualizar sala') + '</section>';
  if (sharedStage === 'desarrollo' && !isCoach && room.personalResult && room.receipt &&
      (!session.expectedCount || (room.receipt.dialogueAt && room.selfScores))) return personalDevelopment();
  if (session.expectedCount && (!analysisMode || !room.receipt?.dialogueAt)) return sharedRoom();
  const title = '<div class="room-title"><h2 tabindex="-1">' + (analysisMode && room.receipt ? 'Análisis de fortalezas' : 'Rueda de Equipos · Grupal') + ' · ' +
    html(session.name) + '</h2>' + button('room-refresh', 'Actualizar sala') + '</div>';
  if (room.receipt && analysisMode) {
    const closed = session.archivedAt || room.archived || room.receipt.finishedAt;
    const ready = ['mejora', 'aplicada'].every(use => room.teamCards.some(card => card.use === use));
    const prompts = session.expectedCount ? '' : roomQuestions.map((question, index) => '<label class="field">' + question +
      '<textarea maxlength="2000" data-analysis-reflection="' + index + '"' + (closed ? ' readonly' : '') + '>' +
      html(analysisDraft[index]) + '</textarea></label>').join('');
    const commitments = planQuestions.map((question, index) => '<label class="field">' + question +
      '<textarea maxlength="2000" data-plan-answer="' + index + '"' + (closed ? ' readonly' : '') + '>' +
      html(planDraft[index]) + '</textarea></label>').join('');
    return title + collectiveStrengths() +
      '<div class="actions"><button type="button" class="button primary" data-action="continue-plan" data-analysis-action' +
      (ready || closed ? '' : ' disabled') + '>Continuar a reflexión y plan de acción</button></div>' +
      '<div class="layout spaced"><div><section class="panel" id="room-action-plan" tabindex="-1"><h3>Reflexión final y plan de acción</h3>' +
      '<p class="muted">' + (session.expectedCount ? 'Retomen lo conversado y conviértanlo en un compromiso. ' : 'Respondan las preguntas en equipo. ') + ' Definan una acción, quién la liderará y cómo revisarán el avance.</p>' +
      '<p id="analysis-wait" class="callout"' + (ready || closed ? ' hidden' : '') + '>Vinculen una fortaleza para mejorar y otra ya aplicada para continuar.</p>' +
      '<form id="room-analysis"><fieldset class="unframed" id="analysis-fields"' + (ready || closed ? '' : ' disabled') + '>' + prompts +
      '<h4 class="spaced">Plan de acción del equipo</h4>' + commitments +
      '</fieldset><div class="actions">' + button('back-group', 'Anterior') +
      (closed ? '' : '<button class="button" data-analysis-action type="submit" name="intent" value="save"' + (ready ? '' : ' disabled') + '>Guardar</button>' +
      '<button class="button primary" data-analysis-action type="submit" name="intent" value="finish"' + (ready ? '' : ' disabled') + '>Finalizar sesión</button>') +
      '</div></form>' + (room.receipt.finishedAt ? '<p class="callout spaced">Sesión finalizada. El Coach puede consultar los resultados y el análisis.</p>' : '') +
      '</section></div><div>' + (!isCoach && !closed ? '<section class="panel room-card-panel"><h3>Conecta tus fortalezas</h3>' + roomCardControls() + '</section>' : '') +
      wheelPanel('Rueda grupal enviada', false, !isCoach && !closed) +
      '<section class="panel stacked"><h3>Fortalezas vinculadas por área</h3><p class="small muted">Consulta qué fortalezas se quieren usar para mejorar cada área y cuáles ya dieron resultado. Aquí aparecen los acuerdos del equipo y los aportes individuales.</p>' +
      '<div id="room-boards" class="targets">' + roomBoards() + '</div></section></div></div>';
  }
  const coachTools = roomFactors.length === 10 && !session.archivedAt ? '<section class="panel" id="room-consensus" tabindex="-1">' +
      '<h3>Calificar por consenso</h3><p>Si el equipo prefiere acordar una calificación en conjunto, conversen hasta elegir un puntaje por factor. Como coach, registra los diez puntajes y pulsa «Publicar resultado grupal».</p>' +
      '<form id="room-coach-ballot">' + scoreTable(roomBallot.scores, true, roomFactors, true) +
      '<div class="actions">' + button('save-room-draft', 'Guardar borrador') +
      '<button type="submit" class="button primary"' + (room.participantCount ? '' : ' disabled') + '>Publicar resultado grupal</button></div></form>' +
      '<p id="room-consensus-wait" class="callout spaced"' + (room.participantCount ? ' hidden' : '') + '>Recibe al menos un perfil individual para publicar el resultado y trabajar con las fortalezas del equipo.</p></section>' : '';
  const ballot = '<section class="panel" id="room-participant-rating" tabindex="-1"><h3>Tu calificación grupal</h3><p id="room-factor-status" role="status">' + roomFactorStatus() + '</p>' +
    '<form id="room-ballot">' + scoreTable(roomBallot.scores, true, roomFactors, true) +
    '<div id="room-custom-fields">' + roomAdditionalFactors() + '</div><p id="room-ballot-error" class="inline-error" role="alert" hidden></p>' +
    '<div class="actions">' + stepLink('resultado', 'Anterior') + button('save-room-draft', 'Guardar borrador') +
    '<button class="button primary" type="submit">Guardar calificación grupal</button></div></form></section>';
  const sent = '<section class="panel" id="room-results-next" tabindex="-1"><h3>Resultados grupales enviados</h3><p>Revisen juntos qué áreas obtuvieron los puntajes más bajos y más altos. Pulsen «Continuar con Fortalezas de Carácter» para decidir qué fortalezas les ayudarán a mejorar y cuáles ya les dieron resultado.</p>' +
    '<div class="actions">' + (!isCoach ? stepLink('resultado', 'Anterior') : '') + button('continue-analysis', 'Continuar con Fortalezas de Carácter', true) + '</div></section>';
  return title + '<div class="layout"><div>' + (room.receipt ? sent : isCoach ? coachTools : ballot) +
    (!room.receipt && !session.archivedAt ? '<section class="panel stacked" id="group-send-panel">' + groupSendPanel() + '</section>' : '') +
    '</div><div>' + wheelPanel(room.receipt ? 'Rueda grupal enviada' : 'Rueda grupal en vivo') +
    '<section class="panel stacked" id="room-live">' + roomSummary() + '</section>' +
    '<section class="panel stacked" id="room-discussions">' + roomDiscussions() + '</section></div></div>';
}

function groupSendPanel() {
  const heading = '<h3>Resultado grupal y Fortalezas de Carácter</h3>';
  if (room.factors.length < 10) {
    return heading + '<p class="score-state">Pendiente: guardar los dos factores acordados</p>' +
      '<p>Cuando una persona del equipo escriba los dos factores acordados y guarde sus diez puntajes, los demás podrán calificar las mismas áreas.</p>' +
      (isCoach ? '' : button('go-room-rating', 'Ir a mi calificación', true));
  }
  const progress = '<p class="score-state">' + room.readyCount + ' de ' + room.participantCount + ' evaluaciones grupales completas (10 puntajes)</p>';
  if (!isCoach && (!room.ownReady || roomDirty)) {
    return heading + progress + '<p>Completa y guarda los diez puntajes de tu calificación grupal.</p>' +
      button('go-room-rating', 'Ir a mi calificación', true);
  }
  if (!room.participantCount || room.readyCount < room.participantCount) {
    return heading + progress + '<p>El botón de envío del promedio se habilita cuando todas las personas que enviaron su evaluación individual guardan sus diez puntajes grupales.</p>';
  }
  return heading + progress + '<p>Pulsa «Enviar Resultados Grupales» para compartir el promedio con el coach y continuar con Fortalezas de Carácter.</p>' +
    button('send-room', 'Enviar Resultados Grupales', true);
}

function teamPool() {
  if (!room.teamStrengths.length) return '<p class="muted">Las fortalezas aparecen cuando se reciben las evaluaciones individuales.</p>';
  return '<p>' + room.participantCount + (room.participantCount === 1 ? ' perfil individual recibido' : ' perfiles individuales recibidos') +
    '</p><ul class="team-strength-list">' + room.teamStrengths.map(item =>
      '<li><span>' + strengths[item.strength] + '</span> <strong aria-label="Personas que eligieron esta fortaleza">' + item.count + '</strong></li>').join('') + '</ul>';
}

function teamChoices(use) {
  const agreed = room.teamCards.filter(card => card.use === use);
  if (!agreed.length) return '<p class="muted">Sin fortalezas acordadas todavía.</p>';
  return '<ul class="team-decision-list">' + agreed.map(card => {
    const index = room.teamCards.indexOf(card);
    return '<li><span><strong>' + strengths[card.strength] + '</strong> · ' + html(card.factor) + '</span>' +
      (!session.archivedAt && !room.archived && !room.receipt.finishedAt ? button('team-remove-' + index, 'Quitar selección') : '') + '</li>';
  }).join('') + '</ul>';
}

function teamSelectionFields(use) {
  if (!room.receipt || !room.teamStrengths.length || session.archivedAt || room.archived || room.receipt.finishedAt) return '';
  const high = use === 'aplicada';
  const factors = room.factors.flatMap((factor, index) => {
    const score = room.summary[index].current;
    return typeof score === 'number' ? [{ factor, score }] : [];
  }).sort((a, b) => high ? b.score - a.score : a.score - b.score);
  const draft = teamSelectionDraft[use];
  const checkbox = (name, value, label, checked) => '<label class="choice"><input type="checkbox" name="' + name +
    '" value="' + html(value) + '"' + (checked ? ' checked' : '') + '> ' + label + '</label>';
  return '<form data-team-selection="' + use + '"><fieldset class="virtue"><legend>Factores críticos</legend><div class="team-selection-options">' +
    factors.map(item => checkbox('factor', item.factor, html(item.factor) + ' · ' + fmt(item.score), draft.factors.includes(item.factor))).join('') +
    '</div></fieldset><fieldset class="virtue spaced"><legend>Fortalezas del equipo</legend><div class="team-selection-options">' +
    room.teamStrengths.map(item => checkbox('strength', item.strength, strengths[item.strength] + ' (' + item.count + ')',
      draft.strengths.includes(item.strength))).join('') +
    '</div></fieldset><p class="inline-error" role="alert" hidden></p><div class="actions"><button type="submit" class="button primary">Guardar vínculos</button></div></form>';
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

function collectiveStrengths() {
  const column = (use, title, description) => '<section class="virtue"><h3>' + title + '</h3><p class="muted">' + description + '</p>' +
    '<div id="team-fields-' + use + '">' + teamSelectionFields(use) + '</div><div class="spaced" id="team-choices-' + use + '">' + teamChoices(use) + '</div></section>';
  return '<section class="panel stacked" id="team-strengths" tabindex="-1"><h2>Fortalezas del equipo</h2>' +
    '<p>Marca los factores y las fortalezas. Guarda al menos un vínculo en cada bloque. Cada fortaleza marcada se aplica a los factores que seleccionaste.</p>' +
    '<p class="small muted">El número indica cuántas personas eligieron esa fortaleza.</p>' +
    teamExtremes() + '<div id="team-pool">' + teamPool() + '</div><div class="layout team-decisions">' +
    column('mejora', 'Para mejorar los factores con menor puntaje', 'Elijan fortalezas que ayuden a mejorar los puntajes bajos.') +
    column('aplicada', 'Aplicadas en los factores con mayor puntaje', 'Elijan fortalezas que ya les ayudaron a obtener los puntajes altos.') + '</div></section>';
}

function updateCollectiveStrengths(poolChanged) {
  if (poolChanged) app.querySelector('#team-pool').innerHTML = teamPool();
  for (const use of ['mejora', 'aplicada']) {
    app.querySelector('#team-choices-' + use).innerHTML = teamChoices(use);
    if (poolChanged) app.querySelector('#team-fields-' + use).innerHTML = teamSelectionFields(use);
  }
}

let roomRequestId = 0;

async function refreshRoom(full = false, keepDraft = false) {
  if (roomLoading && !full) return;
  const generation = ++roomRequestId;
  roomLoading = generation;
  try {
    const data = await request('/room');
    if (view !== 'sala' || generation !== roomRequestId) return;
    if (session.expectedCount) {
      if (full || !room || JSON.stringify(data.factors) !== JSON.stringify(roomFactors) ||
          Boolean(data.receipt) !== Boolean(room.receipt) || data.archived !== room.archived ||
          data.receipt?.dialogueAt !== room.receipt?.dialogueAt || data.receipt?.finishedAt !== room.receipt?.finishedAt) {
        if (data.receipt?.dialogueAt && !room?.receipt?.dialogueAt) analysisDirty = false;
        if (data.archived) { developmentDraft = null; developmentDirty = false; }
        syncRoom(data, keepDraft || analysisDirty);
        render();
        return;
      }
      if (!analysisMode || !data.receipt?.dialogueAt) {
        room = data;
        const progress = app.querySelector('#shared-progress');
        if (progress) progress.textContent = sharedProgress();
        const save = app.querySelector('#save-shared-dialogue');
        if (save && !busy) save.disabled = !room.selfExpected || room.selfCount !== room.selfExpected;
        return;
      }
    }
    if (full || !room || Boolean(data.receipt) !== Boolean(room.receipt) ||
        data.receipt?.finishedAt !== room.receipt?.finishedAt) {
      syncRoom(data, keepDraft || analysisDirty);
      render();
      return;
    }
    if (JSON.stringify(data.factors) !== JSON.stringify(roomFactors)) {
      if (isCoach) {
        syncRoom(data);
        render();
        return;
      }
      syncRoom(data, true);
      const table = app.querySelector('#room-ballot tbody');
      for (const row of Array.from(table.rows).slice(8)) row.remove();
      table.insertAdjacentHTML('beforeend', scoreRows(roomBallot.scores, true, roomFactors.slice(8), true, 8));
      const custom = app.querySelector('#room-custom-fields');
      if (custom.contains(document.activeElement) && roomFactors.length === 10) {
        table.querySelector('[data-score="8:current"]').focus();
      }
      custom.innerHTML = roomAdditionalFactors();
      app.querySelector('#room-factor-status').textContent = roomFactorStatus();
    }
    else if (JSON.stringify(data) === JSON.stringify(room)) return;
    const latestAnalysis = data.receipt?.version !== room.receipt?.version;
    const poolChanged = data.participantCount !== room.participantCount ||
      JSON.stringify(data.teamStrengths) !== JSON.stringify(room.teamStrengths);
    room = data;
    const consensus = app.querySelector('#room-coach-ballot button[type="submit"]');
    if (consensus && !busy) {
      consensus.disabled = !room.participantCount;
      app.querySelector('#room-consensus-wait').hidden = Boolean(room.participantCount);
    }
    const live = app.querySelector('#room-live');
    if (live) live.innerHTML = roomSummary();
    const sendPanel = app.querySelector('#group-send-panel');
    if (sendPanel) sendPanel.innerHTML = groupSendPanel();
    const boards = app.querySelector('#room-boards');
    if (boards) boards.innerHTML = roomBoards();
    const discussion = app.querySelector('#room-discussions');
    if (discussion) {
      const expanded = discussion.querySelector('details').open;
      discussion.innerHTML = roomDiscussions();
      discussion.querySelector('details').open = expanded;
    }
    if (app.querySelector('#team-pool')) {
      updateCollectiveStrengths(poolChanged);
      const unlocked = room.receipt.finishedAt || session.archivedAt || ['mejora', 'aplicada'].every(use => room.teamCards.some(card => card.use === use));
      app.querySelector('#analysis-wait').hidden = Boolean(unlocked);
      const fields = app.querySelector('#analysis-fields');
      fields.disabled = !unlocked;
      app.querySelectorAll('[data-analysis-action]').forEach(control => { control.disabled = !unlocked; });
    }
    if (latestAnalysis && data.receipt && !analysisDirty) {
      analysisVersion = data.receipt.version;
      analysisDraft = data.receipt.reflections.length ? [...data.receipt.reflections] : roomQuestions.map(() => '');
      planDraft = data.receipt.plan ? [...data.receipt.plan] : planQuestions.map(() => '');
      app.querySelectorAll('[data-analysis-reflection]').forEach((input, index) => { input.value = analysisDraft[index]; });
      app.querySelectorAll('[data-plan-answer]').forEach((input, index) => { input.value = planDraft[index]; });
    }
    drawWheel();
  } finally {
    if (roomLoading === generation) roomLoading = 0;
  }
}

function startRoomPolling() {
  if (view !== 'sala') {
    clearInterval(roomTimer);
    roomTimer = null;
    return;
  }
  if (roomTimer) return;
  roomTimer = setInterval(() => {
    if (!busy && !document.hidden) refreshRoom().catch(() => {});
  }, 4500);
  if (!room) refreshRoom(true).catch(error => notify(error.message, true));
}

document.addEventListener('visibilitychange', () => {
  if (view === 'sala' && !busy && !document.hidden) refreshRoom().catch(() => {});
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

async function saveRoomCards(cards) {
  await request('/room-cards', 'PUT', { cards });
  roomCards = cards;
  roomStrength = null;
  await refreshRoom(true, true);
  notify('Fortalezas actualizadas.');
}

function addRoomCard(strength, index) {
  const factor = roomFactors?.[index];
  if (!participant.strengths.includes(strength) || !factor || !room.receipt) {
    notify('Selecciona una de tus fortalezas y un área de la rueda.', true);
    return;
  }
  const use = app.querySelector('#room-use').value;
  if (roomCards.some(card => card.factor === factor && card.strength === strength && card.use === use)) return;
  perform(() => saveRoomCards([...roomCards, { factor, strength, use }]));
}

function render() {
  app.setAttribute('aria-busy', 'false');
  if (!session) return;
  if (!isCoach) {
    const screens = { inicio: landing, registro: registration, fortalezas: strengthPicker, rueda: individual, resultado: individualResult, sala: teamRoom };
    view = selectedStep();
    if (view === 'sala') {
      analysisMode = location.hash === '#analisis';
      sharedStage = ['autoevaluacion', 'dialogo', 'desarrollo', 'analisis'].includes(location.hash.slice(1)) ?
        location.hash.slice(1) : 'sala';
    }
    if (view === 'rueda' && session.groupSent && participant.sent) view = 'resultado';
    document.body.dataset.screen = view;
    app.innerHTML = screens[view]();
    drawWheel();
    startRoomPolling();
    return;
  }
  document.body.dataset.screen = 'coach';
  const tabs = session.individualIntake ? [['results', 'Resultados individuales']] :
    [['access', 'Sesión'], ['results', 'Resultados individuales'], ['sala', 'Rueda grupal'],
      ...(!session.expectedCount && (session.groupSent || session.group) ? [['group', 'Consenso del coach'], ['strengths', 'Plan del coach']] : [])];
  const screens = { access, results, group: groupView, strengths: strengthsView, sala: teamRoom };
  const content = screens[view]();
  app.innerHTML = '<div class="coach-back"><div class="coach-nav-links"><a href="/coach">Todas las sesiones</a><a href="/coach#coach-inbox">Respuestas recibidas</a></div>' + button('coach-logout', 'Cerrar sesión') + '</div><nav class="tabs" aria-label="Etapas de la sesión">' + tabs.map(([id, label]) =>
    '<button class="tab' + (view === id ? ' active' : '') + '" type="button" data-action="view-' + id + '"' + (view === id ? ' aria-current="page"' : '') + '>' + label + '</button>').join('') +
    '</nav>' + (view === 'sala' && !session.individualIntake ?
      '<div class="coach-back">' + button('open-delete-session', 'Eliminar sesión') + '</div>' : '') +
    (session.archivedAt && ['group', 'strengths'].includes(view) ?
      '<p class="callout">Sesión archivada. Los resultados se conservan para consulta.</p><fieldset class="unframed" disabled>' + content + '</fieldset>' : content);
  drawWheel();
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
      const factors = data.getAll('factor').map(name => name.trim());
      const duplicate = factors.findIndex((name, index) =>
        factors.slice(0, index).some(other => other.normalize('NFC').toLowerCase() === name.normalize('NFC').toLowerCase()));
      if (duplicate >= 0) {
        form.querySelectorAll('[name="factor"]')[duplicate].focus();
        throw new Error('El factor ' + (duplicate + 1) + ' está repetido. Escribe ocho factores distintos.');
      }
      const created = await request('', 'POST', { name: data.get('team'), factors, expectedCount: Number(data.get('expected')) });
      location.assign('/coach?sesion=' + created.id);
    } catch (problem) {
      error.textContent = problem.message;
      error.hidden = false;
    }
  }, event.submitter);
  if (form.matches('[data-team-selection]')) perform(async () => {
    const use = form.dataset.teamSelection;
    const { factors, strengths } = teamSelectionDraft[use];
    const error = form.querySelector('.inline-error');
    error.hidden = true;
    if (!factors.length || !strengths.length) {
      error.textContent = 'Marca al menos un factor y una fortaleza.';
      error.hidden = false;
      return;
    }
    try {
      await request('/room-team-cards', 'PUT', { factors, strengths, use });
    } catch (problem) {
      error.textContent = problem.message;
      error.hidden = false;
      return;
    }
    teamSelectionDraft[use] = { factors: [], strengths: [] };
    await refreshRoom(true, true);
    notify('Vínculos guardados. Puedes verlos en Fortalezas vinculadas por área.');
  }, event.submitter);
  if (form.id === 'join-room') perform(async () => {
    const error = form.querySelector('.inline-error');
    error.hidden = true;
    try { await joinSession(form); }
    catch (problem) {
      error.textContent = problem.message;
      error.hidden = false;
    }
  }, event.submitter);
  if (form.id === 'personal-development') perform(async () => {
    const error = form.querySelector('#development-error');
    error.hidden = true;
    try {
      const { development } = await request('/room-development', 'PUT', developmentDraft);
      room.personalResult.development = development;
      developmentDraft = structuredClone(development);
      developmentDirty = false;
      render();
      app.querySelector('[data-action="download-development"]')?.focus();
      notify('Plan personal guardado. Ya puedes descargar tu PDF.');
    } catch (problem) {
      error.textContent = problem.message;
      error.hidden = false;
    }
  }, event.submitter);
  if (form.id === 'shared-factors') perform(async () => {
    const error = form.querySelector('#shared-factor-error');
    const inputs = [...form.querySelectorAll('[data-shared-factor]')];
    error.hidden = true;
    for (const input of inputs) input.removeAttribute('aria-invalid');
    const names = new FormData(form).getAll('name').map(name => name.trim());
    try {
      await request('/room-factors', 'PUT', { names });
      await refreshRoom(true);
      app.querySelector('#shared-rating-heading')?.focus();
      notify('Se guardaron los dos factores. Ya pueden calificar los diez factores.');
    } catch (problem) {
      if (problem.status === 409) {
        await refreshRoom(true);
        if (room?.factors.length === 10) {
          app.querySelector('#shared-rating-heading')?.focus();
          notify('Los factores ya están guardados. Ya pueden calificar los diez.');
          return;
        }
        throw problem;
      }
      const invalidFactor = problem.message.match(/^El Factor (9|10)\b/)?.[1];
      const input = invalidFactor ? inputs[Number(invalidFactor) - 9] : inputs.find(field => !field.value.trim());
      error.textContent = problem.message;
      error.hidden = false;
      if (input) {
        input.setAttribute('aria-invalid', 'true');
        input.focus();
      }
    }
  }, event.submitter);
  if (form.id === 'shared-rating') perform(async () => {
    const scores = roomBallot.scores.slice(0, 8);
    const extra = roomBallot.scores.slice(8).map((row, index) => ({ ...row, name: room.factors[index + 8] }));
    await request('/participant', 'PUT', { name: participant.name, scores, extra, strengths: participant.strengths,
      contribution: '', revision: responseRevision });
    roomDirty = false;
    saveLocal(roomDraftKey, null);
    participant.sent = true;
    saveDraft();
    await refreshRoom(true);
    notify(room.receipt ? 'Se guardó la última calificación y se calculó el promedio del equipo.' : 'Tu calificación se guardó y el coach ya puede consultarla.');
  }, event.submitter);
  if (form.id === 'shared-self') perform(async () => {
    await request('/room-self', 'PUT', { scores: selfDraft.map(row => row.current) });
    selfDraft = null;
    await refreshRoom(true);
    showStep('dialogo');
    notify('Tu autoevaluación se guardó.');
  }, event.submitter);
  if (form.id === 'shared-dialogue') perform(async () => {
    await request('/room-dialogue', 'PUT', { reflections: analysisDraft, version: analysisVersion });
    analysisDirty = false;
    await refreshRoom(true);
    showSharedStage(isCoach ? 'analisis' : 'desarrollo');
    notify('Diálogo guardado. Ya pueden trabajar con las fortalezas del equipo.');
  }, event.submitter);
  if (form.id === 'room-coach-ballot') perform(async () => {
    if (!window.confirm('¿Publicar los puntajes acordados como resultado final? Se cerrará la calificación grupal y el equipo podrá continuar a Fortalezas.')) return;
    await publishRoom({ factors: roomFactors, scores: roomBallot.scores.map(row => row.current) }, event.submitter);
    saveLocal(roomDraftKey + '-consenso', null);
  }, event.submitter);
  if (form.id === 'room-ballot') perform(async () => {
    form.querySelector('#room-ballot-error').hidden = true;
    const scores = roomBallot.scores.slice(0, 8).map(row => row.current);
    const extra = roomFactors.length === 10 ?
      roomBallot.scores.slice(8).map((row, index) => ({ ...row, name: roomFactors[index + 8] })) : roomBallot.custom;
    try {
      await request('/room-ballot', 'PUT', { scores, extra, proposals: [], reflections: roomBallot.reflections });
    } catch (problem) {
      if (problem.status === 409) await refreshRoom(true, true);
      const error = app.querySelector('#room-ballot-error');
      if (!error) throw problem;
      error.textContent = problem.message;
      error.hidden = false;
      return;
    }
    roomDirty = false;
    saveLocal(roomDraftKey, null);
    await refreshRoom(true);
    notify('Calificación de los diez factores guardada. El equipo ya puede usar los factores acordados.');
    app.querySelector('#group-send-panel')?.scrollIntoView({ block: 'nearest' });
  }, event.submitter);
  if (form.id === 'room-analysis') perform(async () => {
    const final = event.submitter?.value === 'finish';
    await request('/room-analysis', 'PUT', { reflections: analysisDraft, plan: planDraft, final, version: analysisVersion });
    analysisDirty = false;
    await refreshRoom(true, true);
    notify(final ? 'Sesión finalizada y análisis enviado al Coach.' : 'Análisis guardado para el equipo y el Coach.');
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
    location.assign('/coach?eliminada=1');
  }, event.submitter);
  if (form.id === 'group') perform(() => saveGroup(false), event.submitter);
});

app.addEventListener('input', event => {
  const input = event.target;
  if (input.closest('#personal-development')) {
    const card = input.closest('[data-development-index]');
    if (input.matches('textarea')) {
      const target = card ? developmentDraft.selections[Number(card.dataset.developmentIndex)] : developmentDraft;
      target[input.name] = input.value;
      developmentDirty = true;
    }
    if (input.name === 'strength' && card) {
      const target = developmentDraft.selections[Number(card.dataset.developmentIndex)];
      target.strengths = Array.from(card.querySelectorAll('[name="strength"]:checked'), item => Number(item.value));
      developmentDirty = true;
    }
    return;
  }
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
  if (input.matches('[data-room-extra-name]')) {
    roomBallot.custom[Number(input.dataset.roomExtraName)].name = input.value;
    roomDirty = true;
  }
  if (input.matches('[data-room-extra-score]')) {
    roomBallot.custom[Number(input.dataset.roomExtraScore)].current = input.value === '' ? '' : input.valueAsNumber;
    roomDirty = true;
  }
  if (input.matches('[data-analysis-reflection]')) { analysisDraft[Number(input.dataset.analysisReflection)] = input.value; analysisDirty = true; }
  if (input.matches('[data-plan-answer]')) { planDraft[Number(input.dataset.planAnswer)] = input.value; analysisDirty = true; }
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
  const selection = input.closest('[data-team-selection]');
  if (selection) {
    const data = new FormData(selection);
    teamSelectionDraft[selection.dataset.teamSelection] = {
      factors: data.getAll('factor'),
      strengths: data.getAll('strength').map(Number),
    };
    selection.querySelector('.inline-error').hidden = true;
    return;
  }
  if (input.id === 'room-use') roomUse = input.value;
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
  const ownCard = event.target.closest('[data-room-card]');
  if (ownCard) {
    if (blockedRoomClick && event.detail !== 0 && performance.now() < blockedRoomClick) return;
    const index = Number(ownCard.dataset.roomCard);
    roomStrength = roomStrength === index ? null : index;
    app.querySelectorAll('[data-room-card]').forEach(item => item.setAttribute('aria-pressed', String(Number(item.dataset.roomCard) === roomStrength)));
    return;
  }
  const card = event.target.closest('[data-card]');
  if (card) {
    selectedCard = selectedCard === card.dataset.card ? null : card.dataset.card;
    app.querySelectorAll('[data-card]').forEach(item => item.setAttribute('aria-pressed', String(item.dataset.card === selectedCard)));
    return;
  }
  const control = event.target.closest('[data-action]');
  if (!control) return;
  const action = control.dataset.action;
  if (action.startsWith('development-add-') || action.startsWith('development-remove-')) {
    if (action.startsWith('development-add-')) {
      const use = action.slice('development-add-'.length);
      const factor = app.querySelector('#development-' + use).value;
      if (factor) developmentDraft.selections.push({ use, factor, strengths: [], reflection: '', continuation: '' });
    } else developmentDraft.selections.splice(Number(action.slice('development-remove-'.length)), 1);
    developmentDirty = true;
    render();
    return;
  }
  if (action === 'download-development') { perform(downloadDevelopment, control); return; }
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
  if (action === 'go-room-rating') {
    app.querySelector('#room-participant-rating')?.focus();
    return;
  }
  if (action === 'send-room') { perform(() => publishRoom(undefined, control), control); return; }
  if (action === 'continue-analysis' || action === 'back-group') {
    if (!room.receipt) return;
    if (session.expectedCount) { showSharedStage(action === 'back-group' ? 'dialogo' : 'analisis'); return; }
    if (!isCoach && action === 'continue-analysis' && room.personalResult) { showSharedStage('desarrollo'); return; }
    analysisMode = action === 'continue-analysis';
    if (!isCoach) showStep(analysisMode ? 'analisis' : 'sala');
    else render();
    return;
  }
  if (action === 'continue-plan') {
    const plan = app.querySelector('#room-action-plan');
    plan?.focus();
    plan?.scrollIntoView({ block: 'start' });
    return;
  }
  if (action === 'team-strength-panel') {
    const panel = app.querySelector('#team-strengths');
    panel?.scrollIntoView({ block: 'start' });
    panel?.focus({ preventScroll: true });
    return;
  }
  if (action.startsWith('team-remove-')) {
    const card = room.teamCards[Number(action.slice('team-remove-'.length))];
    if (card) perform(async () => {
      await request('/room-team-cards', 'DELETE', card);
      await refreshRoom(false);
      notify('Selección del equipo retirada.');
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
  if (action.startsWith('view-')) { view = action.slice(5); if (session.expectedCount && view === 'sala') { sharedStage = 'sala'; analysisMode = false; } notify(); render(); app.querySelector('[aria-current=page]')?.focus(); return; }
  if (action.startsWith('person-')) { selectedPerson = action.slice(7); render(); return; }
  if (action === 'select-average') { selectedPerson = ''; render(); return; }
  if (action === 'refresh') { perform(refresh, control); return; }
  if (action === 'refresh-inbox' || action === 'refresh-group-inbox') {
    perform(async () => {
      const [dashboard, inbox, groupInbox] = await Promise.all([request('/coach'), request('/inbox'), request('/group-inbox')]);
      app.innerHTML = coachDashboard(dashboard.sessions, inbox.responses, groupInbox.rooms);
      app.querySelector(action === 'refresh-group-inbox' ? '#group-inbox' : '#coach-inbox').scrollIntoView();
      notify('Bandeja actualizada.');
    }, control);
    return;
  }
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
    notify();
    showStep(session.expectedCount ? 'sala' : 'rueda');
    return;
  }
  if (action === 'save-group') { perform(() => saveGroup(true), control); return; }
  if (action === 'room-refresh') { perform(() => refreshRoom(true, true), control); return; }
  if (action === 'room-assign') { addRoomCard(roomStrength, Number(app.querySelector('#room-target').value)); return; }
  if (action.startsWith('room-unlink-')) {
    perform(() => saveRoomCards(roomCards.filter((_, index) => index !== Number(action.slice(12)))), control);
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
  if (action === 'copy-invite' || action === 'copy-code') {
    const input = app.querySelector(action === 'copy-code' ? '#invite-code' : '#invite');
    const value = input.value || input.textContent;
    const select = () => {
      if (input.select) { input.select(); return; }
      const range = document.createRange();
      range.selectNodeContents(input);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
    };
    try { navigator.clipboard.writeText(value).then(() => notify(action === 'copy-code' ? 'Código copiado.' : 'Enlace copiado.'), select); }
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

let roomPointer;
let blockedRoomClick = 0;
function roomDropTarget(event) {
  return document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-room-drop], .drop-wheel');
}
function clearRoomPointer() {
  roomPointer?.target?.classList.remove('dragover');
  roomPointer?.preview?.remove();
  roomPointer = null;
}

app.addEventListener('pointerdown', event => {
  const card = event.target.closest('[data-room-card]');
  if (!card || !event.isPrimary || event.button !== 0) return;
  card.setPointerCapture(event.pointerId);
  roomPointer = { id: event.pointerId, card, x: event.clientX, y: event.clientY };
});
app.addEventListener('pointermove', event => {
  if (roomPointer?.id !== event.pointerId ||
      Math.hypot(event.clientX - roomPointer.x, event.clientY - roomPointer.y) < 8) return;
  if (!roomPointer.preview) {
    const preview = document.createElement('span');
    preview.className = 'chip room-drag-preview';
    preview.textContent = roomPointer.card.textContent;
    document.body.append(preview);
    roomPointer.preview = preview;
  }
  roomPointer.preview.style.transform = 'translate(' + (event.clientX + 12) + 'px,' + (event.clientY + 12) + 'px)';
  roomPointer.target?.classList.remove('dragover');
  roomPointer.target = roomDropTarget(event);
  roomPointer.target?.classList.add('dragover');
});
app.addEventListener('pointerup', event => {
  if (roomPointer?.id !== event.pointerId) return;
  const { card, x, y } = roomPointer;
  const target = roomDropTarget(event);
  clearRoomPointer();
  if (Math.hypot(event.clientX - x, event.clientY - y) < 8) return;
  blockedRoomClick = performance.now() + 300;
  if (!target) return;
  const index = target.matches('canvas') ?
    wheelDropIndex(target, event.clientX, event.clientY, roomFactors.length) : Number(target.dataset.roomDrop);
  if (index < 0) { notify('Suelta la tarjeta cerca del radio del área elegida.', true); return; }
  addRoomCard(Number(card.dataset.roomCard), index);
});
app.addEventListener('pointercancel', event => {
  if (roomPointer?.id === event.pointerId) clearRoomPointer();
});

app.addEventListener('dragstart', event => {
  const card = event.target.closest('[data-card]');
  if (!card) return;
  event.dataTransfer.setData('text/plain', card.dataset.card);
  event.dataTransfer.effectAllowed = 'copy';
});
app.addEventListener('dragover', event => {
  const target = event.target.closest('[data-drop], [data-room-drop], .drop-wheel');
  if (!target) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = 'copy';
  target.classList.add('dragover');
});
app.addEventListener('dragleave', event => event.target.closest('[data-drop], [data-room-drop], .drop-wheel')?.classList.remove('dragover'));
app.addEventListener('drop', event => {
  const target = event.target.closest('[data-drop], [data-room-drop], .drop-wheel');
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
  if (groupDirty || participantDirty || roomDirty || analysisDirty || developmentDirty) { event.preventDefault(); event.returnValue = ''; }
});

window.addEventListener('hashchange', () => {
  if (session && !isCoach && participant) {
    notify();
    render();
    app.querySelector('h2')?.focus();
  }
});

function coachDashboard(sessions, responses, groups) {
  const list = (items, empty) => items.length ? '<ul class="session-list">' + items.map(entry =>
    '<li><a href="/coach?sesion=' + encodeURIComponent(entry.id) + '"><strong>' + html(entry.name) + '</strong><span>' +
    entry.responses + (entry.responses === 1 ? ' respuesta' : ' respuestas') +
    (entry.archivedAt ? ' · ' + new Intl.DateTimeFormat('es-CO', { dateStyle: 'short', timeZone: 'America/Bogota' }).format(entry.archivedAt) : '') +
    '</span></a></li>').join('') + '</ul>' : '<p class="muted">' + empty + '</p>';
  const inbox = '<section class="panel stacked" id="coach-inbox"><div class="room-title"><h2>Respuestas individuales recibidas</h2>' +
    button('refresh-inbox', 'Actualizar bandeja') + '</div>' +
    '<p class="muted">Aquí llegan las evaluaciones enviadas al Coach, con o sin código de equipo. Abre una respuesta para ver su rueda y sus fortalezas, reiniciarla o eliminarla.</p>' +
    (responses.length ? '<ul class="session-list">' + responses.map(row =>
      '<li><a href="/coach?sesion=' + encodeURIComponent(row.sessionId) + '&amp;respuesta=' + encodeURIComponent(row.id) + '">' +
      '<strong>' + html(row.name) + '</strong><span class="receipt-meta"><span>' + html(row.team) +
      (row.archivedAt ? ' · Archivada' : '') + '</span>' + receiptTime(row.submittedAt) + '</span></a></li>').join('') + '</ul>' :
      '<p class="callout">Aún no hay respuestas. Crea una sesión y comparte su código o enlace.</p>') + '</section>';
  const groupInbox = '<section class="panel stacked" id="group-inbox"><div class="room-title"><h2>Resultados grupales recibidos</h2>' +
    button('refresh-group-inbox', 'Actualizar bandeja grupal') + '</div>' +
    '<p class="muted">Abre la rueda consolidada y consulta las fortalezas y reflexiones cuando el equipo las guarde.</p>' +
    (groups.length ? '<ul class="session-list">' + groups.map(row =>
      '<li><a href="/coach?sesion=' + encodeURIComponent(row.sessionId) + '&amp;vista=grupal"><strong>' + html(row.team) + '</strong><span>' +
      (row.method === 'consenso' ? 'Consenso del equipo' : row.responseCount + (row.responseCount === 1 ? ' respuesta' : ' respuestas')) + ' · ' +
      (row.finishedAt ? 'Sesión finalizada' : 'Análisis en curso') + ' · ' + receiptTime(row.sentAt) + '</span></a></li>').join('') + '</ul>' :
      '<p class="callout">Aquí aparecerán las ruedas enviadas con «Enviar Resultados Grupales».</p>') + '</section>';
  return '<div class="coach-back"><div class="coach-nav-links"><a href="#coach-inbox">Resultados individuales</a><a href="#group-inbox">Resultados grupales</a></div>' + button('coach-logout', 'Cerrar sesión') + '</div><div class="layout"><section class="panel"><h2>Panel del coach</h2><p>Crea una sesión y comparte el código con el equipo. Abre la sesión para revisar quién respondió y acompañar el trabajo grupal.</p><h3>Sesiones activas</h3>' +
    list(sessions.filter(entry => !entry.archivedAt), 'Crea una sesión para generar el código del equipo.') +
    '<h3 class="spaced">Historial de sesiones</h3>' +
    list(sessions.filter(entry => entry.archivedAt), 'Las sesiones archivadas aparecerán aquí con sus respuestas.') +
    '</section><div>' + start() + '</div></div>' + inbox + groupInbox;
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

async function joinSession(form) {
  const code = new FormData(form).get('code').trim();
  const response = await fetch('/api/join?codigo=' + encodeURIComponent(code));
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  location.assign(wheelPath + '?sesion=' + encodeURIComponent(data.id) + '#sala');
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
      const dashboard = await request('/coach');
      if (!sessionId) {
        const [inbox, groupInbox] = await Promise.all([request('/inbox'), request('/group-inbox')]);
        app.innerHTML = coachDashboard(dashboard.sessions, inbox.responses, groupInbox.rooms);
        app.setAttribute('aria-busy', 'false');
        if (params.get('eliminada') === '1') {
          history.replaceState(null, '', '/coach' + location.hash);
          notify('Sesión eliminada definitivamente.');
        }
        if (['#coach-inbox', '#group-inbox'].includes(location.hash)) app.querySelector(location.hash).scrollIntoView();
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
      if (params.get('vista') === 'grupal') view = 'sala';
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
if (teamsRoute) {
  document.querySelector('#catalog').hidden = true;
  document.querySelector('#teams-tools').hidden = false;
  document.title = 'Coaching de equipos · Herramientas de Coaching';
} else if (!catalogRoute) {
  document.querySelector('#catalog').hidden = true;
  document.querySelector('#workspace').hidden = false;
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
