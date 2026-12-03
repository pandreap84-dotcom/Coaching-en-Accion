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
const profileKey = 'rueda-perfil';
const draftKey = 'rueda-diagnostico-' + (sessionId || 'individual');
const flow = ['registro', 'fortalezas', 'rueda', 'resultado'];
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
const colors = { current: '#70dfc4', goal: '#ffc884', average: '#b499ff' };
const emptyScores = () => Array.from({ length: 8 }, () => ({ current: '', goal: 10 }));
const emptyGroup = () => ({ scores: emptyScores(), extra: [], priorities: [], reflections: questions.map(() => ''), assignments: [] });
const html = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const fmt = value => typeof value === 'number' ? new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 }).format(value) : '—';
const numericScore = value => Number.isInteger(value) && value >= 1 && value <= 10;
const token = () => crypto.randomUUID().replaceAll('-', '');
let participantKey = '';
let session;
let isCoach = false;
let view = 'access';
let localSaved = true;
let hasStorage = true;
let participant;
let group;
let groupDirty = false;
let participantDirty = false;
let selectedPerson = '';
let selectedCard = null;
let busy = false;

function notify(message = '', error = false) {
  status.textContent = message;
  status.classList.toggle('error', error);
}

async function request(path = '', method = 'GET', payload) {
  const url = path === '/coach' ? '/api/coach' : sessionId ? '/api/sessions/' + encodeURIComponent(sessionId) + path : '/api/sessions';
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
  if (step === 'registro') return step;
  if (!participant.name.trim()) return 'registro';
  if (step === 'fortalezas' || participant.strengths.length !== strengthCount) return 'fortalezas';
  return step === 'resultado' && !participant.saved ? 'rueda' : step;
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
    '</h2><p>Evalúa ocho áreas de trabajo, compara cómo está tu equipo hoy con la meta de 10 y reconoce las fortalezas que pueden ayudarte a avanzar.</p>' +
    (participant.saved ? '<div class="actions">' + stepLink('resultado', 'Ver mi resultado') + '</div>' : '') + '</section>' +
    '<aside class="panel"><h3>Cómo funciona</h3><ol><li>Escribe tu nombre.</li><li>Elige tus cinco fortalezas principales en orden.</li><li>Califica cada área y compara tu resultado con la meta de 10.</li></ol>' +
    (sessionId ? '<p class="muted">Tu coach recibirá tu evaluación individual para la sesión de equipo.</p>' : '<p class="muted">Si recibiste una invitación de tu coach, abre ese enlace para que tu evaluación se sume a la del equipo.</p>') +
    '</aside></div>';
}

function registration() {
  return '<section class="panel flow-panel"><h2 tabindex="-1">Registro</h2><p>Escribe el nombre con el que quieres ver tus resultados. Se guardará en este navegador.</p>' +
    (sessionId ? '<p class="muted">Al finalizar, tu nombre, tus fortalezas y tus respuestas se compartirán con el coach de esta sesión.</p>' : '') +
    '<form id="register">' + field('Tu nombre', 'name="person" maxlength="100" required autocomplete="name"', participant.name) +
    '<div class="actions"><button class="button primary" type="submit">Continuar a fortalezas</button>' + stepLink('inicio', 'Volver al inicio') +
    '</div></form></section>';
}

function start() {
  return '<section class="panel"><h2>Crear una sesión</h2><p class="muted">Acuerden las ocho áreas. Puedes ajustar estas propuestas.</p><form id="create">' +
    field('Nombre del equipo', 'name="team" maxlength="100" required placeholder="Ej. Equipo comercial"') +
    '<h3 class="area-heading">Áreas de la rueda</h3><div class="factor-grid">' +
    initialFactors.map((factor, index) => field('Área ' + (index + 1), 'name="factor" maxlength="70" required placeholder="Área acordada"', factor)).join('') +
    '</div><button type="submit" class="button primary">Crear sesión</button></form></section>';
}

function scoreTable(scores, editable, names = session.factors, showQuestions = false) {
  const headers = '<thead><tr><th scope="col">Área</th><th scope="col">Actual</th><th scope="col">Meta</th><th class="value" scope="col">Brecha</th></tr></thead>';
  const rows = names.map((name, index) => {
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
  return '<div class="score-wrap"><table class="rating-table">' + headers + '<tbody>' + rows + '</tbody></table></div>';
}

function wheelPanel(title, showAverage = false, assign = false) {
  return '<section class="panel"><h3>' + title + '</h3><canvas class="wheel' + (assign ? ' drop-wheel' : '') + '" width="1040" height="880" role="img" aria-label="Rueda de ocho áreas. Las puntuaciones exactas están en la tabla."></canvas>' +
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
  const x = 260, y = 220, radius = 137;
  const at = (index, value) => {
    const angle = index * Math.PI / 4 - Math.PI / 2;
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
    line(session.factors.map((_, index) => at(index, level)), level % 5 === 0 ? '#62597e' : '#352d50', 1, true);
  }
  for (let index = 0; index < 8; index++) line([[x, y], at(index, 10)], '#51476a', 1);
  ctx.fillStyle = '#c0b6d6';
  ctx.font = '11px system-ui';
  ctx.textAlign = 'left';
  for (const mark of [1, 5, 10]) ctx.fillText(String(mark), x + 4, y - radius * mark / 10 + 10);
  ctx.fillStyle = '#f4ecff';
  ctx.font = '600 15px system-ui';
  ctx.textAlign = 'center';
  for (const [index, name] of session.factors.entries()) {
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
  const data = (!isCoach && (view === 'rueda' || view === 'resultado')) ? participant.scores : view === 'results'
    ? (selectedPerson ? session.participants.find(person => person.id === selectedPerson)?.scores : averages()) : group?.scores;
  const mean = isCoach && view === 'group' ? averages() : null;
  for (const [key, values, tone, dash] of [['average', mean?.map(row => row.current), colors.average, [5, 4]],
    ['goal', data?.map(row => row.goal), colors.goal, [5, 4]], ['current', data?.map(row => row.current), colors.current, []]]) {
    if (!values) continue;
    const points = values.flatMap((value, index) => typeof value === 'number' ? [at(index, value)] : []);
    ctx.setLineDash(dash);
    if (points.length === 8) line(points, tone, 2.7, true, key === 'current' ? '#70dfc426' : '');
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
    '<p>Selecciona tus cinco fortalezas principales, empezando por la que ocupa el primer lugar en tu perfil VIA. Puedes pulsar una que ya elegiste para quitarla.</p>' +
    '<p class="score-state" id="strength-count" role="status">' + selected.length + ' de ' + strengthCount + ' seleccionadas</p>' +
    '<div class="virtues">' + virtues.map(([title, items]) => '<fieldset class="virtue"><legend>' + title + '</legend><div class="rank-choices">' +
      items.map(name => {
        const index = strengths.indexOf(name);
        return '<button type="button" class="chip rank-choice" data-action="rank-' + index + '" aria-pressed="' + Boolean(rank(index)) + '">' +
          (rank(index) ? '<span class="rank-number" aria-label="Puesto ' + rank(index) + '">' + rank(index) + '</span> ' : '') + name + '</button>';
      }).join('') + '</div></fieldset>').join('') + '</div>' +
    '<div class="actions">' + button('finish-ranking', 'Ir a la rueda ejecutiva', true) + stepLink('registro', 'Volver al registro') + '</div></section>' +
    '<aside class="panel"><h3>Tu orden de selección</h3>' +
      (selected.length ? '<ol class="rank-list">' + selected.map(index => '<li>' + strengths[index] + '</li>').join('') + '</ol>' : '<p class="muted">Aquí aparecerán tus fortalezas a medida que las selecciones.</p>') +
    '</aside></div>';
}

function individual() {
  return '<div class="layout"><section class="panel"><h2 tabindex="-1">Evaluación individual</h2><p class="muted">' + html(participant.name) +
    (sessionId ? ' · ' + html(session.name) : '') + '</p><p class="callout">Responde en silencio. Usa 1 para «totalmente insatisfactorio» y 10 para «absolutamente satisfactorio». Califica la situación actual de cada área. La meta es 10 para todas.</p>' +
    '<form id="individual">' + scoreTable(participant.scores, true, session.factors, true) +
    '<label class="field spaced">¿Qué acción concreta puedes aportar al equipo con una de tus fortalezas? (Opcional)' +
    '<textarea maxlength="2000" data-contribution>' + html(participant.contribution) + '</textarea></label>' +
    '<div class="actions"><button class="button primary" type="submit">Ver mi resultado</button>' +
    stepLink('fortalezas', 'Editar orden de fortalezas') + '</div></form></section>' + wheelPanel('Tu rueda individual') + '</div>';
}

function individualResult() {
  const largest = Math.max(...participant.scores.map(row => row.goal - row.current));
  const priorities = participant.scores.flatMap((row, index) => row.goal - row.current === largest ? [html(session.factors[index])] : []);
  return '<div class="layout"><section class="panel"><h2 tabindex="-1">Tu resultado, ' + html(participant.name) + '</h2>' +
    scoreTable(participant.scores, false) + (largest > 0 ? '<p class="callout spaced"><strong>Mayor brecha hacia tu meta</strong><br>' +
    priorities.join(', ') + ' · ' + fmt(largest) + ' puntos</p>' : '') +
    '<h3 class="spaced">Tus principales fortalezas</h3><ol class="rank-list">' +
    participant.strengths.map(index => '<li>' + strengths[index] + '</li>').join('') + '</ol>' +
    (participant.contribution ? '<h3 class="spaced">Tu aporte al equipo</h3><p>' + html(participant.contribution) + '</p>' : '') +
    '<div class="actions">' + stepLink('rueda', 'Editar evaluación') + stepLink('inicio', 'Volver al inicio') + '</div></section>' +
    wheelPanel('Tu rueda individual') + '</div>';
}

function access() {
  const link = new URL('/?sesion=' + sessionId, location.origin).href;
  return '<div class="layout"><section class="panel"><h2>' + html(session.name) + '</h2><p>Comparte este enlace con el equipo para que cada persona abra su evaluación individual.</p>' +
    field('Enlace para participantes', 'id="invite" readonly', link) + '<div class="actions">' + button('copy-invite', 'Copiar invitación', true) + '</div>' +
    '<p class="muted data-note">Puedes volver a abrir esta sesión desde tu panel del coach.</p></section>' +
    '<aside class="panel"><h3>Respuestas recibidas</h3><p class="score-state">' + session.participants.length + ' ' +
    (session.participants.length === 1 ? 'evaluación individual' : 'evaluaciones individuales') + '</p><div class="actions">' +
    button('refresh', 'Actualizar respuestas') + button('view-results', 'Ver resultados') + '</div></aside></div>';
}

function results() {
  const person = session.participants.find(entry => entry.id === selectedPerson);
  const mean = averages();
  return '<div class="layout"><section class="panel"><h2>Resultados individuales</h2><div class="actions">' + button('refresh', 'Actualizar respuestas') +
    '</div><ul class="participants"><li>' + button('select-average', 'Promedio de las evaluaciones (' + session.participants.length + ')', !person) + '</li>' +
    session.participants.map(entry => '<li>' + button('person-' + entry.id, html(entry.name) + ' · Respuesta ' + entry.order, entry.id === selectedPerson) + '</li>').join('') +
    '</ul>' + (!mean ? '<p class="callout">Cuando los integrantes guarden sus evaluaciones, aquí podrás compararlas.</p>' :
      scoreTable(person ? person.scores : mean, false)) +
    (person?.strengths.length ? '<h3 class="spaced">Fortalezas de ' + html(person.name) + '</h3><p>' + person.strengths.map(index => strengths[index]).join(', ') + '</p>' : '') +
    (person?.contribution ? '<h3>Aporte individual</h3><p>' + html(person.contribution) + '</p>' : '') +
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
  return '<div class="layout"><section class="panel"><h2>Diagnóstico grupal</h2><p class="callout">Conversen sobre las diferencias y acuerden juntos el puntaje actual de cada área. La meta es 10 en toda la rueda.</p>' +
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
  return '<div class="layout"><div><section class="panel"><h2>Fortalezas y compromisos</h2><p>Arrastra una tarjeta hacia el radio de la rueda o hacia el área de la lista. También puedes seleccionar la tarjeta y asignarla con el formulario.</p>' +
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

function render() {
  app.setAttribute('aria-busy', 'false');
  if (!session) return;
  if (!isCoach) {
    const screens = { inicio: landing, registro: registration, fortalezas: strengthPicker, rueda: individual, resultado: individualResult };
    view = selectedStep();
    document.body.dataset.screen = view;
    app.innerHTML = screens[view]();
    drawWheel();
    return;
  }
  document.body.dataset.screen = 'coach';
  const tabs = [['access', 'Sesión'], ['results', 'Resultados individuales'], ['group', 'Diagnóstico grupal'], ['strengths', 'Fortalezas y plan']];
  const screens = { access, results, group: groupView, strengths: strengthsView };
  app.innerHTML = '<div class="coach-back"><a href="/coach">Todas las sesiones</a></div><nav class="tabs" aria-label="Etapas de la sesión">' + tabs.map(([id, label]) =>
    '<button class="tab' + (view === id ? ' active' : '') + '" type="button" data-action="view-' + id + '"' + (view === id ? ' aria-current="page"' : '') + '>' + label + '</button>').join('') +
    '</nav>' + screens[view]();
  drawWheel();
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
  const { name, scores, strengths: ranking, contribution } = participant;
  if (ranking.length !== strengthCount) throw new Error('Selecciona tus cinco fortalezas antes de completar tu evaluación.');
  if (sessionId) await request('/participant', 'PUT', { name, scores, strengths: ranking, contribution });
  participant.saved = true;
  saveDraft();
  if (sessionId) participantDirty = false;
  showStep('resultado');
  notify(!localSaved && !sessionId ? 'Tu resultado se mantendrá disponible mientras esta pestaña siga abierta.' : 'Evaluación guardada.');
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
  if (form.id === 'create') perform(async () => {
    const data = new FormData(form);
    const created = await request('', 'POST', { name: data.get('team'), factors: data.getAll('factor') });
    location.assign('/coach?sesion=' + created.id);
  }, event.submitter);
  if (form.id === 'register') {
    const name = new FormData(form).get('person').trim();
    if (!name) { notify('Escribe tu nombre para continuar.', true); return; }
    if (participant.name !== name) participant.saved = false;
    participant.name = name;
    hasStorage = saveLocal(profileKey, { name });
    saveDraft();
    notify(hasStorage ? '' : 'Tu navegador tiene desactivado el almacenamiento. Puedes continuar en esta pestaña.');
    showStep('fortalezas');
  }
  if (form.id === 'individual') perform(saveParticipant, event.submitter);
  if (form.id === 'group') perform(() => saveGroup(false), event.submitter);
});

app.addEventListener('input', event => {
  const input = event.target;
  if (input.matches('[data-score]')) {
    const [raw, kind] = input.dataset.score.split(':');
    const index = Number(raw);
    const row = isCoach ? (index < 8 ? group.scores[index] : group.extra[index - 8]) : participant.scores[index];
    row[kind] = Number.isNaN(input.valueAsNumber) ? '' : input.valueAsNumber;
    if (isCoach) groupDirty = true;
    else { participant.saved = false; saveDraft(); }
    clearGap(index, row);
    drawWheel();
  }
  if (input.matches('[data-contribution]')) { participant.contribution = input.value; participant.saved = false; saveDraft(); }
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
  if (action.startsWith('view-')) { view = action.slice(5); notify(); render(); app.querySelector('[aria-current=page]').focus(); return; }
  if (action.startsWith('person-')) { selectedPerson = action.slice(7); render(); return; }
  if (action === 'select-average') { selectedPerson = ''; render(); return; }
  if (action === 'refresh') { perform(refresh, control); return; }
  if (action.startsWith('rank-')) {
    const index = Number(action.slice(5));
    const selected = participant.strengths;
    if (selected.length === strengthCount && !selected.includes(index)) { notify('Ya elegiste cinco fortalezas. Quita una para cambiar tu selección.', true); return; }
    participant.strengths = selected.includes(index) ? selected.filter(item => item !== index) : [...selected, index];
    participant.saved = false;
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
    showStep('rueda');
    return;
  }
  if (action === 'save-group') { perform(() => saveGroup(true), control); return; }
  if (action === 'copy-invite') {
    const input = app.querySelector('#invite');
    try { navigator.clipboard.writeText(input.value).then(() => notify('Enlace copiado.'), () => input.select()); }
    catch { input.select(); }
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
  let index = Number(target.dataset.drop);
  if (target.matches('canvas')) {
    const rect = target.getBoundingClientRect();
    const dx = (event.clientX - rect.left) / rect.width - .5;
    const dy = (event.clientY - rect.top) / rect.height - .5;
    if (Math.hypot(dx, dy) < .05) { notify('Suelta la tarjeta cerca del radio del área elegida.', true); return; }
    index = (Math.round((Math.atan2(dy * 440, dx * 520) + Math.PI / 2) / (Math.PI / 4)) + 8) % 8;
  }
  addAssignment(event.dataTransfer.getData('text/plain'), index);
});

window.addEventListener('beforeunload', event => {
  if (groupDirty || participantDirty) { event.preventDefault(); event.returnValue = ''; }
});

window.addEventListener('hashchange', () => {
  if (session && !isCoach && participant) {
    notify();
    render();
    app.querySelector('h2')?.focus();
  }
});

function coachDashboard(sessions) {
  return '<section class="panel"><h2>Coaching de Equipos</h2><a class="button primary" href="/coach?adn=">ADN del equipo · Retos</a></section><div class="layout"><section class="panel"><h2>Panel del coach</h2><h3>Tus sesiones</h3>' +
    (sessions.length ? '<ul class="session-list">' + sessions.map(entry =>
      '<li><a href="/coach?sesion=' + encodeURIComponent(entry.id) + '"><strong>' + html(entry.name) + '</strong><span>' +
      entry.responses + (entry.responses === 1 ? ' respuesta' : ' respuestas') + '</span></a></li>').join('') + '</ul>' :
      '<p class="muted">Aquí se mostrarán tus sesiones y las respuestas recibidas.</p>') +
    '</section><div>' + start() + '</div></div>';
}

function coachGate(error) {
  const returnTo = location.pathname + location.search;
  const signIn = '/signin-with-chatgpt?return_to=' + encodeURIComponent(returnTo);
  const signOut = '/signout-with-chatgpt?return_to=' + encodeURIComponent(returnTo);
  const anonymous = error.status === 401;
  return '<section class="panel flow-panel"><h2>Panel del coach</h2><p>' + html(error.message) + '</p><div class="actions">' +
    (anonymous ? '<a class="button primary" href="' + signIn + '" target="_top">Continuar con ChatGPT</a>' :
      error.status === 403 ? '<a class="button" href="' + signOut + '" target="_top">Cerrar sesión</a>' : '') +
    '<a class="button" href="/">Volver al inicio</a></div></section>';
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
  if (sessionId && !coachRoute) {
    const key = 'rueda-participante-' + sessionId;
    try {
      participantKey = localStorage.getItem(key) || token();
      localStorage.setItem(key, participantKey);
    } catch { participantKey = token(); }
  }
  try {
    if (coachRoute) {
      const dashboard = await request('/coach');
      if (!sessionId) {
        app.innerHTML = coachDashboard(dashboard.sessions);
        app.setAttribute('aria-busy', 'false');
        return;
      }
      if (sessionStorage.getItem(claimKey)) {
        await request('/claim', 'POST');
        sessionStorage.removeItem(claimKey);
      }
    }
    session = sessionId ? await request() : { name: '', factors: soloFactors };
    isCoach = coachRoute;
    if (isCoach) group = session.group || emptyGroup();
    else {
      const profile = openLocal(profileKey);
      const draft = openLocal(draftKey);
      participant = draft || {
        name: profile?.name || '',
        scores: emptyScores(),
        strengths: [],
        contribution: '',
        ...session.response,
        saved: Boolean(session.response),
      };
      participant.scores = participant.scores.map(row => ({ ...row, goal: 10 }));
      participant.strengths = participant.strengths.slice(0, strengthCount);
    }
    render();
  } catch (error) {
    app.setAttribute('aria-busy', 'false');
    app.innerHTML = coachRoute ? coachGate(error) :
      '<section class="panel"><h2>No pudimos abrir la sesión</h2><p>Revisa la invitación que recibiste o vuelve al inicio.</p><a href="/">Ir al inicio</a></section>';
    if (!coachRoute) notify(error.message, true);
  }
}

async function adnUI(){
 const id=params.get('adn'), secret=new URLSearchParams(location.hash.slice(1)).get('clave')||'';
 const coach=coachRoute, endpoint='/api/adn'+(id?'/'+encodeURIComponent(id):'');
 let phase='', pending=false;
 async function call(suffix='',method='GET',payload){
  const r=await fetch(endpoint+suffix,{method,headers:{'Content-Type':'application/json','X-Coach-Mode':coach?'1':'0','X-Participant-Key':secret},body:payload?JSON.stringify(payload):undefined});
  const d=await r.json();if(!r.ok){const e=new Error(d.error);e.status=r.status;throw e;}return d;
 }
 function paint(d){
  const g=d.game;
  let out='<section class="panel"><p class="eyebrow">Coaching de equipos · Retos</p><h2>ADN del equipo</h2><p>Reconoce las fortalezas de tus compañeros y descubre el potencial colectivo.</p>';
  if(!g){
   out+='<form id="adn-create"><label class="field">Nombre del equipo<input name="team" required maxlength="100"></label><label class="field">Participantes (uno por línea)<textarea name="names" required rows="6"></textarea></label><button class="button primary">Crear actividad</button></form><h3>Actividades</h3>'+d.games.map(x=>'<p><a href="/coach?adn='+html(x.id)+'">'+html(x.name)+'</a> · '+html(x.phase)+'</p>').join('');
  }else{
   out+='<h3>'+html(g.name)+'</h3><p>Fortalezas registradas: '+d.submitted+'/'+d.total+' · Juego finalizado: '+d.finished+'/'+d.total+'</p>';
   if(coach){
    out+='<p>Comparte cada enlace individual únicamente con su participante.</p>'+d.people.map(p=>'<p><strong>'+html(p.name)+'</strong> · '+(p.finished?'Juego terminado':p.submitted?'Fortalezas listas':'Pendiente')+'<br><input readonly aria-label="Invitación individual" value="'+html(location.origin+'/?adn='+g.id+'#clave='+p.invite)+'" onclick="this.select()"></p>').join('');
    if(g.phase!=='reveal')out+='<button class="button primary" id="adn-next" '+((g.phase==='collect'?d.submitted:d.finished)!==d.total?'disabled':'')+'>'+ (g.phase==='collect'?'Iniciar juego':'Revelar resultados')+'</button>';
    out+=' <button class="button" id="adn-delete">Eliminar actividad</button>';
   }else if(g.phase==='collect'&&!d.me.submitted){
    out+='<h3>Selecciona tus cinco fortalezas</h3><form id="adn-strengths">'+strengths.map((x,i)=>'<label style="display:block"><input type="checkbox" name="strength" value="'+i+'"> '+html(x)+'</label>').join('')+'<button class="button primary">Enviar fortalezas</button></form>';
   }else if(g.phase==='play'&&!d.me.finished){
    out+='<h3>¿De quién son estas fortalezas?</h3><form id="adn-guess">'+d.cards.map((c,i)=>'<div class="panel" style="display:grid;grid-template-columns:1fr 1fr;gap:12px"><div><strong>Tarjeta '+(i+1)+'</strong><p>'+c.values.map(v=>html(strengths[v])).join(' · ')+'</p></div><label class="field">Participante<select required name="'+html(c.id)+'"><option value="">Selecciona</option>'+d.names.map(n=>'<option value="'+html(n.id)+'">'+html(n.name)+'</option>').join('')+'</select></label></div>').join('')+'<button class="button primary">Finalizar juego</button></form>';
   }else if(g.phase!=='reveal')out+='<p>¡Listo! Espera a que tu coach habilite la siguiente etapa.</p>';
   if(d.results){
    const max=d.results[0].points;
    out+='<h3>Ganadores: '+d.results.filter(p=>p.points===max).map(p=>html(p.name)).join(', ')+'</h3><ol>'+d.results.map(p=>'<li>'+html(p.name)+' — '+p.points+' puntos</li>').join('')+'</ol><h3>ADN colectivo</h3>'+d.results.map(p=>'<p><strong>'+html(p.name)+'</strong><br>'+p.values.map(v=>html(strengths[v])).join(' · ')+'</p>').join('')+'<h3>Fortalezas más recurrentes</h3>'+strengths.map((name,i)=>({name,n:d.results.filter(p=>p.values.includes(i)).length})).filter(x=>x.n).sort((a,b)=>b.n-a.n).map(x=>'<p>'+html(x.name)+' · '+x.n+'/'+d.total+'<br><progress max="'+d.total+'" value="'+x.n+'" style="width:100%"></progress></p>').join('');
   }
  }
  app.innerHTML=out+'<p><a href="'+(coach?'/coach':'/')+'">Volver</a></p></section>';
  app.setAttribute('aria-busy','false');
  phase=g?.phase||'list';
 }
 async function refresh(force=false){if(pending&&!force)return;try{const d=await call();if(force||coach||phase!==d.game?.phase)paint(d);}catch(e){notify(e.message,true);if(!phase){app.innerHTML=coach?coachGate(e):'<p>'+html(e.message)+'</p>';app.setAttribute('aria-busy','false');}}}
 app.addEventListener('submit',async e=>{
  const f=e.target;if(!f.id.startsWith('adn-'))return;e.preventDefault();pending=true;
  try{const data=new FormData(f);
   if(f.id==='adn-create'){const d=await call('','POST',{name:data.get('team'),names:data.get('names').split(/\r?\n/).map(x=>x.trim()).filter(Boolean)});location.assign('/coach?adn='+d.id);return;}
   if(f.id==='adn-strengths')await call('/strengths','POST',{values:data.getAll('strength').map(Number)});
   if(f.id==='adn-guess')await call('/guess','POST',{values:Object.fromEntries(data)});
   notify('Guardado.');await refresh(true);
  }catch(err){notify(err.message,true);}finally{pending=false;}
 });
 app.addEventListener('click',async e=>{if(!['adn-next','adn-delete'].includes(e.target.id))return;pending=true;try{if(e.target.id==='adn-delete'){if(!confirm('¿Eliminar esta actividad y sus resultados?'))return;await call('','DELETE');location.assign('/coach?adn=');return;}await call('/advance','POST',{});await refresh(true);}catch(err){notify(err.message,true);}finally{pending=false;}});
 await refresh(true);if(id)setInterval(()=>refresh(),2500);
}

if(params.has('adn')){document.body.dataset.screen='coach';adnUI();}else init();
