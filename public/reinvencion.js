import { saboteadores, poderes, fases, reflectionGuides, reflectionAnswerFields, reflectionAnswerLimit,
  reflectionObservationFields, phaseNoteLimit, phvaPhases, processReviewGroups, processReviewFields,
  reinventionRetosActions, reinventionRetosReference } from './reinvencion-contenido.js';
import { construirPdfVida } from './vida-ingreso-pdf.js';

const tabs = ['Punto de partida', 'Mi reflexión', 'Practicar con el Sabio', 'Plan PHVA', 'Autoevaluación'];
const reflectionPage = tabs.indexOf('Mi reflexión');
const practicePage = tabs.indexOf('Practicar con el Sabio');
const processReviewPage = tabs.indexOf('Autoevaluación');
const planPage = tabs.indexOf('Plan PHVA');
const livePage = tabs.length;
const liveInterval = 5000;
const saboteurAssessment = 'https://assessment.positiveintelligence.com/saboteur/overview';
const matrixLabels = { keep: 'Conservar', change: 'Cambiar', achieve: 'Alcanzar', avoid: 'Evitar' };
const publicPath = '/reinvencion-del-equipo';
const coachPath = '/coach?herramienta=reinvencion';
const roles = {
  review: [['progress', '¿Qué avance vimos?'], ['evidence', '¿Qué evidencia tenemos?'], ['situation', '¿Qué situación queremos trabajar?']],
  plan: [['behavior', 'Conducta que vamos a ensayar'], ['baseline', 'Punto de partida según el indicador'],
    ['target', 'Resultado esperado de la prueba']],
  do: [['trial', 'Qué hicimos, cuándo y qué ocurrió']],
  check: [['result', 'Resultado observado frente a la meta'], ['evidence', 'Evidencia y aprendizaje']],
  act: [['next', 'Siguiente paso para revisar en Logros']],
};
const phaseLabels = {
  sourceAction: 'Acción de Retos', objective: 'Meta SMART de Retos', indicator: 'Indicador',
  owner: 'Responsable', date: 'Fecha de revisión', strength: 'Fortaleza de carácter',
  power: 'Poder del Sabio', decision: 'Decisión',
};
const sharedFields = [
  ['behavior', '¿Cómo se manifiesta en mí?'],
  ['response', '¿Qué voy a hacer con mi fortaleza y el poder del Sabio que elegí?'],
  ['support', '¿Qué ayuda le pido al equipo?'],
];

async function pdfLibrary() {
  if (window.jspdf?.jsPDF) return window.jspdf.jsPDF;
  await new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = '/jspdf.js';
    script.onload = resolve;
    script.onerror = reject;
    document.head.append(script);
  });
  return window.jspdf.jsPDF;
}

export function reinvencionIndex(sessions, rooms, html) {
  const byId = new Map(rooms.map(room => [room.sessionId, room]));
  const teams = sessions.filter(session => byId.get(session.id)?.challengeStep >= 4)
    .sort((a, b) => a.name.localeCompare(b.name, 'es'));
  return '<section class="panel"><h2>Reinvención del equipo</h2>' +
    '<p>Abre una ronda para continuar el trabajo o ver los resultados en vivo. Reinvención toma su punto de partida de la Rueda de Equipos y la meta SMART de Retos.</p>' +
    (teams.length ? '<ul class="session-list">' + teams.map(team => {
      const date = new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeZone: 'America/Bogota' }).format(byId.get(team.id).sentAt);
      return '<li><a href="' + coachPath + '&amp;ronda=' + encodeURIComponent(team.id) + '"><strong>' +
        html(team.name) + '</strong><span>' + html(date) + (team.archivedAt ? ' · Archivada' : '') + '</span></a></li>';
    }).join('') + '</ul>' :
      '<p>Las rondas aparecerán aquí cuando tengan su meta SMART guardada.</p><a class="button" href="/coach?herramienta=retos">Abrir Retos del equipo</a>') +
    '</section>';
}

export async function mountReinvencion(root, { call, html, strengths, drawRadar, coach = false, sample = false }) {
  let page = 0;
  let busy = false;
  let pendingAction = null;
  let reflectionStarted = false;
  let checkingLive = false;
  let livePaused = false;
  const noteDrafts = new Map();
  const showLive = coach || sample;
  const viewTabs = tabs.map((title, index) => [index, title]);
  if (showLive) viewTabs.splice(1, 0, [livePage, 'Resultados en vivo']);
  const starter = sample ? sampleData() : null;
  const sampleCall = async (_method, input) => {
    if (input?.kind === 'board') {
      const reference = input.phase === 'plan' ? reinventionRetosReference(starter.context.retos, input.values.actionId) : null;
      starter.board[input.phase] = { ...input.values, ...reference };
      starter.revision++;
    } else if (input?.kind === 'phase-note') {
      starter.phaseNotes.push({ phase: input.phase, author: 'Ana · Ejemplo', note: input.note });
    } else if (input?.kind === 'profile') {
      const prior = starter.own.reflection ?? {};
      const answers = Object.fromEntries(input.scores.map(({ id }) => [id, { ...prior.answers?.[id], ...input.answers[id] }]));
      starter.own.reflection = { ...prior, scores: input.scores, answers };
      starter.own.shared = null;
    } else if (input?.kind === 'practice') {
      for (const [id, exercise] of Object.entries(input.exercises)) Object.assign(starter.own.reflection.answers[id], exercise);
    } else if (input?.kind === 'process-review') {
      starter.own.reflection ??= {};
      const review = { ratings: input.ratings, notes: input.notes, at: Date.now() };
      starter.own.reflection.processReview = review;
      if (input.send) starter.own.reflection.processReviewSent = review;
    } else if (input?.kind === 'share') {
      const selected = starter.own.reflection.scores.find(row => row.id === input.saboteur);
      starter.own.shared = { ...input, ...(input.showScore ? { score: selected.score } : {}) };
    } else if (input?.kind === 'withdraw') {
      starter.own.shared = null;
    }
    starter.cards = starter.own.shared ? [{ member: starter.own.id, ...starter.own.shared }] : [];
    return structuredClone(starter);
  };
  const request = sample ? sampleCall : call;
  let data = await request('GET');
  if (coach && data.enabled) page = livePage;
  const member = id => data.roster.find(person => person.id === id);
  const strengthName = value => strengths[Number(value)] ?? '';
  const strengthList = indexes => indexes.map(strengthName).filter(Boolean).join(' · ');
  const name = id => member(id)?.name ?? 'Integrante';
  const formatDate = value => value ? new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeZone: 'UTC' })
    .format(new Date(value)) : '';
  const shareUrl = () => publicPath + '?codigo=' + encodeURIComponent(data.code);
  const pair = (label, value) => value !== null && value !== undefined && value !== ''
    ? '<div><dt>' + html(label) + '</dt><dd>' + html(value) + '</dd></div>' : '';
  const retosActions = () => reinventionRetosActions(data.context.retos);
  const goalSummary = (objective, indicator) => '<dl class="rein-facts rein-source">' +
    pair('Meta SMART de Retos', objective) + pair('Indicador de Retos', indicator) + '</dl>';
  const details = (label, content) => '<details class="rein-details"><summary>' + html(label) + '</summary><div>' + content + '</div></details>';
  const textarea = ([key, label], values = {}, limit = 900, required = true) => '<label class="field">' + html(label) +
    '<textarea name="' + key + '"' + (required ? ' required' : '') + ' maxlength="' + limit + '">' + html(values[key] ?? '') + '</textarea></label>';
  const select = (key, label, entries, value, required = true) => '<label class="field">' + html(label) +
    '<select name="' + key + '"' + (required ? ' required' : '') + '><option value="">Elige una opción</option>' +
    entries.map(([id, text]) => '<option value="' + html(id) + '"' + (String(id) === String(value) ? ' selected' : '') +
      '>' + html(text) + '</option>').join('') + '</select></label>';
  const form = (kind, fields, button, hidden = false) => '<form data-rein-form="' + kind + '">' + fields +
    '<button class="button primary" type="submit"' + (hidden ? ' hidden' : '') + '>' + button + '</button></form>';
  const powerOptions = Object.entries(poderes).map(([id, value]) => [id, value[0]]);
  const powerGuide = power => poderes[power]?.slice(1).join(' ') ?? '';
  const wheelFormatter = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 });
  const wheelScore = value => Number.isFinite(value) ? wheelFormatter.format(value) : '—';

  function powerCards() {
    return '<div class="rein-grid">' + Object.values(poderes).map(([label, definition, question]) =>
      details(label, '<p>' + html(definition) + '</p><p><strong>' + html(question) + '</strong></p>')).join('') + '</div>';
  }

  function strengthsPanel() {
    return '<h3>Fortalezas de carácter del equipo</h3><p>Busca tus fortalezas y piensa en una que puedas poner al servicio de la meta.</p>' +
      '<ul class="rein-strengths">' + data.roster.map(person => '<li><strong>' + html(person.name) +
        '</strong><p>' + html(strengthList(person.strengths) || 'Fortalezas por registrar') + '</p></li>').join('') + '</ul>';
  }

  function phaseEntries(phase, values, personName = name) {
    const labels = { ...phaseLabels, ...Object.fromEntries(roles[phase]) };
    const keys = phase === 'plan' ? ['sourceAction', 'objective', 'indicator', ...roles.plan.map(([key]) => key),
      'owner', 'strength', 'power', 'date'] : Object.keys(values);
    return keys.filter(key => values[key] !== undefined).map(key => {
      const value = values[key];
      const display = key === 'owner' ? personName(value) : key === 'strength' ? strengthName(value) :
        key === 'power' ? poderes[value]?.[0] : key === 'date' ? formatDate(value) : value;
      return [labels[key], display];
    });
  }

  function wheelOverview(wheel) {
    const factors = wheel.factors ?? [];
    const rows = factors.map((factor, index) => {
      const { current, goal } = wheel.summary?.[index] ?? {};
      const gap = Number.isFinite(current) && Number.isFinite(goal) ? goal - current : null;
      return '<tr><th scope="row">' + html(factor) + '</th><td>' + wheelScore(current) +
        '</td><td>' + wheelScore(goal) + '</td><td>' + wheelScore(gap) + '</td></tr>';
    }).join('');
    const available = factors.length >= 3 && wheel.summary?.some(row => Number.isFinite(row?.current));
    const chart = available ? '<figure><canvas data-rein-radar width="1040" height="880" role="img" ' +
      'aria-label="Gráfica de araña de la Rueda de Equipos. La tabla muestra los puntajes de cada indicador."></canvas>' +
      '<figcaption class="rein-wheel-key"><span>Promedio actual</span>' +
      (wheel.summary.some(row => Number.isFinite(row?.goal)) ? '<span>Meta</span>' : '') + '</figcaption></figure>' : '';
    return '<h3>Rueda de Equipos</h3><div class="rein-wheel-summary">' + chart +
      (rows ? '<table class="rein-wheel-table"><caption>Indicadores de la Rueda · escala de 1 a 10</caption>' +
        '<thead><tr><th scope="col">Indicador</th><th scope="col">Actual</th><th scope="col">Meta</th><th scope="col">Brecha</th></tr></thead><tbody>' +
        rows + '</tbody></table>' : '<p>Los indicadores aparecerán cuando la ronda tenga resultados.</p>') + '</div>';
  }

  function pointOfDeparture() {
    const { wheel, retos } = data.context;
    const goal = retos.goal;
    const conclusions = (wheel.conclusions ?? []).filter(value => typeof value === 'string' && value.trim());
    const wheelPlan = Array.isArray(wheel.plan) ? wheel.plan.filter(Boolean) : [];
    const wheelNotes = (conclusions.length ? '<h3>Conclusiones</h3><ul>' +
      conclusions.map(line => '<li>' + html(line) + '</li>').join('') + '</ul>' : '') +
      (wheelPlan.length ? '<h3>Acuerdos del diagnóstico</h3><ul>' + wheelPlan.map(line => '<li>' + html(line) + '</li>').join('') + '</ul>' : '');
    const agreements = '<dl class="rein-facts">' + Object.entries(matrixLabels).map(([key, label]) =>
      pair(label, retos.matrix?.[key])).join('') + '</dl>';
    const canCarry = (coach || sample) && data.enabled && !data.archived && !data.board.do;
    const actions = retosActions().map((item, index) => {
      const info = [item.ownerName, formatDate(item.due)].filter(Boolean).join(' · ');
      return '<li><strong>' + html(item.action) + '</strong>' + (info ? '<p>' + html(info) + '</p>' : '') +
        (canCarry ? '<button type="button" class="button" data-rein-carry="' + index + '">Llevar al PHVA</button>' : '') + '</li>';
    }).join('');
    const commitments = (retos.commitments ?? []).map(item => '<li><strong>' + html(name(item.member)) +
      '</strong> · ' + html(item.behavior) + ' · ' + html(formatDate(item.date)) + '</li>').join('');
    return '<section class="panel rein-panel"><h2>Lo que ya trabajamos</h2><p>Revisen la Rueda y Retos. Identifiquen un avance y una situación que quieran mejorar.</p>' +
      wheelOverview(wheel) + '<h3>Resumen de Retos</h3><dl class="rein-facts rein-source">' + pair('Foco del equipo', retos.focus) + pair('Meta SMART', goal.objective) +
      pair('Indicador de Retos', goal.indicator) + pair('Fecha de revisión', formatDate(goal.date)) + '</dl>' +
      (wheelNotes ? details('Ver conclusiones y acuerdos de la Rueda', wheelNotes) : '') +
      details('Ver sesión de Retos', '<dl class="rein-facts">' + pair('Por qué se eligió el foco', retos.reason) +
        pair('Acción acordada', retos.action) + pair('Aporte de FEAR elegido', retos.chosen?.idea || retos.chosen?.contribution) +
        pair('Fecha límite', formatDate(goal.deadline)) + '</dl>' + agreements +
        (commitments ? '<h3>Compromisos compartidos</h3><ul>' + commitments + '</ul>' : '')) +
      (actions ? '<h3>Acciones acordadas en Retos</h3><ul class="rein-strengths">' + actions + '</ul>' : '') +
      strengthsPanel() + '</section>' + (data.enabled ? phasePanel('review') : '');
  }

  function reflectionExample(id) {
    const labels = ['Situación', 'Lo que pensé', 'Lo que hice', 'Lo que ocurrió después', 'Qué haría diferente'];
    return '<div class="rein-example"><h4>Ejemplo laboral</h4><dl class="rein-facts rein-example-sequence">' +
      reflectionGuides[id].example.map((paragraph, index) => pair(labels[index], paragraph)).join('') + '</dl></div>';
  }

  function saboteurCards() {
    return '<div class="rein-grid">' + Object.entries(saboteadores).map(([id, parts]) =>
      details(parts[0], '<p>' + html(parts[1]) + '</p>' + reflectionExample(id))).join('') + '</div>';
  }

  function reflectionQuestions(id, answers = {}, selected) {
    const guide = reflectionGuides[id];
    return '<fieldset class="rein-guide" id="rein-guide-' + id + '"' + (selected ? '' : ' hidden disabled') + '>' +
      '<legend>' + html(saboteadores[id][0]) + '</legend>' +
      '<p>' + html(saboteadores[id][1]) + '</p>' +
      reflectionExample(id) +
      '<h4>Ahora piensa en tu propia experiencia</h4>' +
      '<p class="rein-guidance">Recuerda una situación real con tu equipo y describe qué pasó, cómo reaccionaste y qué efecto tuvo.</p>' +
      reflectionObservationFields.map((field, index) => {
        const name = id + '.' + field;
        return textarea([name, (index + 1) + '. ' + guide.questions[index]], { [name]: answers[field] }, reflectionAnswerLimit);
      }).join('') + '</fieldset>';
  }

  function profile() {
    const my = data.own;
    const base = '<section class="panel rein-panel"><h2>Conoce los saboteadores</h2>' +
      '<p>¿Por qué a veces reaccionamos de una forma que complica lo que queremos lograr? En <cite>Inteligencia positiva</cite>, Shirzad Chamine llama saboteadores a esos hábitos de pensamiento que pueden activarse bajo presión. Para revisar cómo se reflejan en el cuestionario, Positive Intelligence analizó 45 preguntas respondidas por una muestra de 800 personas. Buscó qué respuestas tendían a aparecer juntas y reunió los grupos afines en diez patrones.</p>' +
      '<p>En Reinvención, el puntaje te ayuda a elegir un hábito que quieras observar en una situación real. Por ejemplo, si cambiaste de tema para evitar una conversación incómoda y quedó una tarea sin responsable, puedes reconocer qué te llevó a hacerlo y ensayar cómo retomar el asunto y cerrar el acuerdo.</p>' +
      details('Conoce los 10 saboteadores y sus ejemplos', saboteurCards()) +
      '<p class="small muted"><a href="https://www.gsb.stanford.edu/faculty-research/books/positive-intelligence-why-only-20-teams-individuals-achieve-their-true" target="_blank" rel="noopener noreferrer">Ficha del libro</a> · ' +
      '<a href="https://positiveintelligence.com/wp-content/uploads/2022/07/Whitepaper-Research-Foundation-for-Positive-Intelligence-Assessments.pdf#page=4" target="_blank" rel="noopener noreferrer">Cómo se hizo el estudio · Positive Intelligence, 2022</a></p></section>' +
      '<section class="panel rein-panel"><h2>Conoce los poderes del Sabio</h2>' +
      '<p>Chamine llama Sabio a la capacidad de responder con más intención. Sus cinco poderes te ayudan a entender qué pasa, escuchar a los demás, proponer alternativas, elegir una dirección y actuar. Por ejemplo, si has evitado hablar de una fecha pendiente, Empatizar puede ayudarte a preguntar qué necesita el equipo para volver a acordarla.</p>' +
      powerCards() + '</section>';
    if (!my) return base;
    const reflection = my.reflection ?? {};
    const saved = new Map((reflection.scores ?? []).map(row => [row.id, row.score]));
    const picks = '<fieldset class="rein-picks"><legend>Tus saboteadores con mayor puntaje</legend>' +
      Object.entries(saboteadores).map(([id, parts]) => '<div><label class="choice"><input type="checkbox" data-rein-pick="' + id + '" aria-controls="rein-guide-' + id + '"' +
        (saved.has(id) ? ' checked' : '') + '>' + html(parts[0]) + '</label><label class="field" data-rein-score="' + id + '"' +
        (saved.has(id) ? '' : ' hidden') + '>Puntaje de ' + html(parts[0]) +
        '<input type="number" min="0" max="10" step="any" value="' + html(saved.get(id) ?? '') + '"' +
        (saved.has(id) ? ' required' : ' disabled') + '></label></div>').join('') + '</fieldset>';
    const personal = data.archived ? '' : form('profile',
      picks + '<button type="button" class="button" data-rein-action="start-reflection">Continuar a mi reflexión</button>' +
      '<fieldset class="rein-observations" data-rein-questions' + (reflectionStarted ? '' : ' hidden disabled') + '>' +
      '<legend>Reflexiona sobre lo que pasó</legend><p>Estas respuestas se guardan en tu ficha privada.</p>' +
      Object.keys(saboteadores).map(id => reflectionQuestions(id, reflection.answers?.[id], saved.has(id))).join('') + '</fieldset>',
    'Guardar reflexión y pasar al Sabio', !reflectionStarted);
    const previous = reflection.thought || reflection.effect ? details('Mi reflexión anterior', '<dl class="rein-facts">' +
      pair('Lo que pensé o hice', reflection.thought) + pair('Lo que aprendí', reflection.effect) + '</dl>') : '';
    const personalResult = reflection.scores?.length ? '<h3>Mi ficha personal</h3><div class="rein-grid">' + reflection.scores.map(({ id, score }) => {
      const parts = saboteadores[id];
      const answers = reflection.answers?.[id];
      return details(parts[0] + ' · ' + score + '/10', '<p>' + html(parts[1]) + '</p><dl class="rein-facts">' +
        pair('En mi vida', parts[3]) + pair('En el equipo', parts[4]) + pair('Cómo manejarlo y aprovechar mi capacidad', parts[5]) +
        (answers?.power ? pair('Poder del Sabio que elegí', poderes[answers.power][0]) :
          pair('Poder del Sabio sugerido', poderes[parts[6]][0])) + '</dl>' + (answers ?
          '<h4>Mi situación y lo que voy a probar</h4><dl class="rein-facts">' + reflectionAnswerFields.map((field, index) =>
            pair(reflectionGuides[id].questions[index], answers[field])).join('') + '</dl>' : ''));
    }).join('') + '</div>' + previous : '';
    return base + '<section class="panel rein-panel"><h2>Encuesta de saboteadores</h2>' +
      '<p>Abre la evaluación oficial de Positive Intelligence. El proveedor puede pedir tu correo para darte acceso a los resultados. Si ya la hiciste, usa tus resultados para marcar aquí los saboteadores con mayor puntaje y copia sus valores de 0 a 10.</p>' +
      '<p><a class="button" target="_blank" rel="noopener noreferrer" href="' + saboteurAssessment + '">Abrir encuesta de saboteadores</a>' +
      (sample ? ' <button class="button" type="button" data-rein-action="reflection-example">Usar un ejemplo ficticio</button>' : '') +
      '</p><p><strong>Mis fortalezas</strong> ' + html(strengthList(member(my.id)?.strengths ?? [])) +
      '</p>' + personal + '<div data-rein-personal>' + personalResult + '</div></section>';
  }

  function teamCards() {
    const cards = data.cards.map(card => '<article class="rein-member"><h3>' + html(name(card.member)) + '</h3><dl class="rein-facts">' +
      pair('Patrón que reconoce', saboteadores[card.saboteur][0] + (card.score === undefined ? '' : ' · ' + card.score + '/10')) +
      pair('Cómo se manifiesta', card.behavior) + pair('Fortaleza', strengthName(card.strength)) +
      pair('Poder del Sabio', poderes[card.power][0]) + pair('Respuesta que practicará', card.response) +
      pair('Cómo podemos acompañar', card.support) + '</dl></article>').join('');
    return cards ? '<div class="rein-grid">' + cards + '</div>' : '<p>Aún no hay tarjetas compartidas.</p>';
  }

  function practice() {
    const own = data.own;
    const existing = own?.shared ?? {};
    const scores = own?.reflection?.scores ?? [];
    const answers = own?.reflection?.answers ?? {};
    const chosenSaboteur = existing.saboteur ?? (scores.length === 1 ? scores[0].id : '');
    const practices = scores.filter(({ id }) => answers[id]).map(({ id }) => {
      const answer = answers[id];
      return '<fieldset class="rein-guide rein-power-picker"><legend>' + html(saboteadores[id][0]) + '</legend>' +
        '<dl class="rein-facts">' + pair('La situación que recordé', answer.situation) + '</dl>' +
        '<p>Puedes probar con <strong>' + html(poderes[saboteadores[id][6]][0]) + '</strong> o elegir el poder que más te sirva.</p>' +
        select(id + '.power', 'Poder del Sabio para ensayar con ' + saboteadores[id][0], powerOptions, answer.power, false) +
        '<p data-rein-power-help aria-live="polite">' + html(powerGuide(answer.power)) + '</p>' +
        textarea([id + '.nextResponse', reflectionGuides[id].questions[3]],
          { [id + '.nextResponse']: answer.nextResponse }, reflectionAnswerLimit, false) + '</fieldset>';
    }).join('');
    const exercises = own && !data.archived ? (practices ?
      '<p>Vuelve a la situación que describiste. Elige un poder y escribe qué podrías decir o hacer. Puedes guardar un ensayo ahora y completar los demás después.</p>' +
      form('practice', practices, 'Guardar mis ensayos') :
      '<p>Guarda primero tu reflexión para ver aquí tus situaciones y elegir qué practicar.</p>' +
      '<button type="button" class="button" data-rein-tab="' + reflectionPage + '">Ir a Mi reflexión</button>' +
      (sample ? ' <button class="button" type="button" data-rein-action="reflection-example">Usar un ejemplo ficticio</button>' : '')) : '';
    const share = own && !data.archived ? '<h3>Mi tarjeta para el equipo</h3>' + (scores.length ?
      '<p>Ensaya primero tu respuesta. Después elige qué quieres compartir. Lee tu tarjeta en primera persona y pide apoyo concreto.</p>' +
      form('share', select('saboteur', 'Saboteador que quiero compartir', scores.map(row => [row.id, saboteadores[row.id][0]]), chosenSaboteur) +
        select('strength', 'Fortaleza que quiero usar', (member(own.id)?.strengths ?? []).map(i => [i, strengthName(i)]), existing.strength) +
        select('power', 'Poder del Sabio que voy a practicar', powerOptions, existing.power ?? own.reflection?.answers?.[chosenSaboteur]?.power) +
        sharedFields.map(field => textarea(field, existing, 600)).join('') +
        '<label class="choice"><input type="checkbox" name="showScore"' + (existing.score === undefined ? '' : ' checked') +
        '>Compartir también el puntaje de este saboteador</label>', 'Compartir con el equipo') +
      (own.shared ? '<button class="button" data-rein-action="withdraw">Retirar mi tarjeta del equipo</button>' : '') :
      '<p>Guarda primero tu ficha personal para preparar esta tarjeta.</p>') : '';
    return '<section class="panel rein-panel"><h2>Practicar con el Sabio</h2>' +
      details('Consultar los cinco poderes', powerCards()) + exercises + '</section>' +
      '<section class="panel rein-panel">' + share + '<h2>Lo que elegimos compartir</h2>' +
      '<p>Escuchen la experiencia de cada persona y qué apoyo le ayudaría.</p>' +
      '<div data-rein-team-cards>' + teamCards() + '</div></section>';
  }

  function receivedReviews() {
    const sent = data.own?.reflection?.processReviewSent;
    return sample && sent ? [{ member: data.own.id, ...sent }] : data.processReviews ?? [];
  }

  function reviewAverages(reviews) {
    const tables = reviews.length ? '<p>Los promedios incluyen las autoevaluaciones enviadas al coach.</p><div class="rein-grid">' +
      processReviewGroups.map(([title, items]) => '<table class="rein-wheel-table"><caption>' + html(title) + '</caption>' +
        '<thead><tr><th scope="col">Pregunta</th><th scope="col">Promedio</th></tr></thead><tbody>' +
        items.map(([key, question]) => {
          const ratings = reviews.map(review => review.ratings?.[key]).filter(Number.isFinite);
          const average = ratings.length ? wheelScore(ratings.reduce((sum, value) => sum + value, 0) / ratings.length) + ' %' : '—';
          return '<tr><th scope="row">' + html(question) + '</th><td>' + average + '</td></tr>';
        }).join('') + '</tbody></table>').join('') + '</div>' :
      '<p>Los promedios aparecerán cuando llegue la primera autoevaluación.</p>';
    return '<section class="panel rein-panel"><h3>Autoevaluaciones recibidas</h3>' +
      '<p><strong>' + reviews.length + ' de ' + data.roster.length + '</strong> integrantes con autoevaluación enviada.</p>' +
      tables + '<p><button type="button" class="button" data-rein-tab="' + processReviewPage +
      '">Ver autoevaluaciones individuales</button></p></section>';
  }

  function liveContents() {
    const reflection = data.own?.reflection;
    const progress = sample ? [{
      member: data.own.id, reflected: Boolean(reflection?.scores?.length),
      practiced: Object.values(reflection?.answers ?? {}).some(answer => answer.power && answer.nextResponse),
      reviewed: Boolean(reflection?.processReview),
    }] : data.progress ?? [];
    const byMember = new Map(progress.map(item => [item.member, item]));
    const authors = new Set(data.cards.map(card => card.member));
    const received = receivedReviews();
    const senders = new Set(received.map(review => review.member));
    const rows = data.roster.map(person => {
      const item = byMember.get(person.id);
      return '<tr><th scope="row">' + html(person.name) + '</th><td>' + (item?.reflected ? 'Guardada' : 'Pendiente') +
        '</td><td>' + (item?.practiced ? 'Guardado' : 'Pendiente') + '</td><td>' +
        (senders.has(person.id) ? 'Enviada' : item?.reviewed ? 'Guardada por el integrante' : 'Pendiente') +
        '</td><td>' + (authors.has(person.id) ? 'Compartida' : '—') + '</td></tr>';
    }).join('');
    const notes = [...(data.phaseNotes ?? [])].reverse().map(note => '<li><strong>' +
      html(fases[note.phase][0] + ' · ' + note.author) + '</strong><p>' + html(note.note) + '</p></li>').join('');
    return '<section class="panel rein-panel"><h3>Avance por integrante</h3>' +
      (rows ? '<div class="rein-live-scroll"><table class="rein-wheel-table rein-live-table"><thead><tr>' +
        '<th scope="col">Integrante</th><th scope="col">Reflexión</th><th scope="col">Ensayo</th>' +
        '<th scope="col">Autoevaluación</th><th scope="col">Tarjeta</th></tr></thead><tbody>' + rows + '</tbody></table></div>' :
        '<p>Aún no hay integrantes registrados en esta ronda.</p>') + '</section>' +
      reviewAverages(received) +
      '<section class="panel rein-panel"><h3>Tarjetas compartidas</h3>' + teamCards() + '</section>' +
      '<section class="panel rein-panel"><h3>Notas del PHVA</h3>' +
      (notes ? '<ul class="rein-phase-notes-list">' + notes + '</ul>' : '<p>Aún no hay notas guardadas.</p>') +
      '<button type="button" class="button" data-rein-tab="' + planPage + '">Abrir Plan PHVA</button></section>';
  }

  function liveResults() {
    const state = sample ? 'Vista de ejemplo.' : data.archived ? 'Ronda archivada.' : 'Se actualiza automáticamente cada cinco segundos.';
    return '<section class="panel rein-panel"><h2>Resultados en vivo</h2>' +
      '<p>Aquí ves el avance por integrante, las tarjetas compartidas con el equipo y las autoevaluaciones que te envían. La reflexión y el ensayo personal quedan en la ficha de cada persona.</p>' +
      '<p class="small muted" data-rein-live-status>' + state + '</p></section>' +
      '<div data-rein-live-results>' + liveContents() + '</div>';
  }

  const reviewTime = at => new Intl.DateTimeFormat('es-CO', {
    dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Bogota',
  }).format(at);

  function processReviewInbox() {
    const reviews = receivedReviews();
    return reviews.length ? [...reviews].sort((a, b) => b.at - a.at).map(review => {
      const ratings = processReviewGroups.map(([title, items]) => '<h4>' + html(title) + '</h4><dl class="rein-received-ratings">' +
        items.map(([key, prompt]) => pair(prompt, review.ratings[key] + ' %')).join('') + '</dl>').join('');
      const notes = '<h4>Mi próximo paso</h4><dl class="rein-facts">' +
        processReviewFields.map(([key, label]) => pair(label, review.notes[key])).join('') + '</dl>';
      return '<details class="rein-details" data-rein-review="' + html(review.member) + '"><summary>' +
        html(name(review.member) + ' · ' + reviewTime(review.at)) + '</summary><div>' + ratings + notes + '</div></details>';
    }).join('') : '<p>Las autoevaluaciones aparecerán aquí cuando los integrantes pulsen <strong>Enviar al coach</strong>.</p>';
  }

  function processReview() {
    const saved = data.own?.reflection?.processReview;
    const sent = data.own?.reflection?.processReviewSent;
    const inbox = showLive ? '<section class="panel rein-panel"><h2>Autoevaluaciones recibidas</h2>' +
      '<div data-rein-review-inbox>' + processReviewInbox() + '</div></section>' : '';
    const closing = '<section class="panel rein-panel"><h2>Cierre de la sesión</h2>' +
      '<button class="button primary" type="button" data-rein-action="pdf">Descargar informe del equipo en PDF</button></section>';
    if (coach) return inbox + closing;
    const intro = '<section class="panel rein-panel"><h2>Autoevaluación del proceso</h2>' +
      '<p>Piensa en tu participación y en cómo has trabajado con el equipo hasta hoy. Para cada enunciado, indica tu grado de satisfacción de 1 % a 100 %. Luego escribe qué quieres mejorar y el primer paso que puedes dar.</p>';
    const summary = sent ? '<p><strong>Último envío al coach</strong> · ' + html(reviewTime(sent.at)) + '</p>' +
      (saved?.at > sent.at ? '<p>Tienes cambios guardados después de ese envío.</p>' : '') :
      saved ? '<p><strong>Guardada para ti.</strong> Pulsa Enviar al coach para que pueda verla en su panel.</p>' : '';
    const rows = processReviewGroups.map(([title, items]) => '<fieldset class="rein-guide rein-rating-group"><legend>' + html(title) +
      '</legend>' + items.map(([key, prompt]) => '<label class="rein-process-rating"><span>' + html(prompt) +
        '</span><span class="rein-percent"><input type="number" min="1" max="100" step="1" required name="' + key +
        '" value="' + html(saved?.ratings?.[key] ?? '') + '"><span aria-hidden="true">%</span></span></label>').join('') + '</fieldset>').join('');
    const notes = processReviewFields.map(field => textarea(field, saved?.notes, reflectionAnswerLimit)).join('');
    const example = sample ? '<p><button type="button" class="button" data-rein-action="process-example">Ver una autoevaluación de ejemplo</button></p>' : '';
    return intro + summary + example + (data.archived ? '' : '<form data-rein-form="process-review">' + rows +
      '<h3>Mi próximo paso</h3>' + notes +
      '<p>Al pulsar <strong>Enviar al coach</strong>, autorizas que tu coach vea tus calificaciones y comentarios de esta autoevaluación.</p>' +
      '<div class="actions"><button class="button" type="submit">Guardar para mí</button>' +
      '<button class="button primary" type="submit" name="send" value="coach">Enviar al coach</button></div></form>') + '</section>' + inbox + closing;
  }

  function phaseNoteList(id) {
    return (data.phaseNotes ?? []).filter(note => note.phase === id).map(note =>
      '<li><strong>' + html(note.author) + '</strong><p>' + html(note.note) + '</p></li>').join('');
  }

  function phaseNotesPanel(id, title) {
    const canWrite = data.enabled && !data.archived && (coach || sample || data.own);
    const notes = phaseNoteList(id);
    if (!notes && !canWrite) return '';
    return '<div class="rein-phase-notes" data-rein-phase-notes="' + id + '"><h4>Notas del equipo</h4>' +
      '<ul class="rein-phase-notes-list">' + notes + '</ul>' +
      (canWrite ? form('phase-note', textarea(['note', 'Escribe una nota para ' + title], noteDrafts.get(id), phaseNoteLimit),
        'Guardar nota') : '') + '<p role="status" class="rein-note-feedback"></p></div>';
  }

  function phasePanel(id) {
    const [title, guidance] = fases[id];
    const current = data.board[id];
    const sequence = Object.keys(fases);
    const position = sequence.indexOf(id);
    const editable = (coach || sample) && data.enabled && !data.archived && !data.board[sequence[position + 1]] &&
      (position === 0 || Boolean(data.board[sequence[position - 1]]));
    let fields = roles[id].map(field => textarea(field, current)).join('');
    let reference = '';
    if (id === 'plan') {
      const { objective, indicator } = data.context.retos.goal;
      if (editable) reference = goalSummary(objective, indicator);
      const strengthsUsed = [...new Set(data.roster.flatMap(person => person.strengths))];
      fields = select('actionId', 'Acción de Retos que vamos a retomar', retosActions().map((item, index) => [index, item.action]),
        pendingAction ?? current?.actionId) + fields + '<div class="rein-grid">' +
        select('owner', 'Responsable', data.roster.map(person => [person.id, person.name]), current?.owner) +
        select('strength', 'Fortaleza de carácter que vamos a usar', strengthsUsed.map(i => [i, strengthName(i)]), current?.strength) +
        select('power', 'Poder del Sabio', powerOptions, current?.power) +
        '<label class="field">Fecha de revisión<input type="date" name="date" required value="' + html(current?.date ?? '') + '"></label></div>';
    }
    if (id === 'check' && (editable || current) && data.board.plan?.sourceAction) {
      reference = goalSummary(data.board.plan.objective, data.board.plan.indicator);
    }
    if (id === 'act') fields = select('decision', 'Decisión del equipo', ['Mantener', 'Ajustar', 'Probar otra práctica'].map(x => [x, x]), current?.decision) + fields;
    return '<section class="panel rein-panel" data-rein-phase="' + id + '"><h3>' + title + '</h3><p>' + guidance + '</p>' + reference +
      (editable ? form(id, fields, 'Guardar ' + title.toLowerCase()) :
        current ? '<dl class="rein-facts">' + phaseEntries(id, current).map(([label, value]) => pair(label, value)).join('') + '</dl>' :
          '<p class="muted">' + (id === 'review' ? 'El equipo podrá registrar este paso al completar el anterior.' :
            (coach || sample) ? 'Completa el paso anterior para guardar los acuerdos de esta fase.' :
              'Aquí aparecerán los acuerdos que registre el coach.') + '</p>') +
      (phvaPhases.includes(id) ? phaseNotesPanel(id, title) : '') + '</section>';
  }

  function phva() {
    return '<section class="panel rein-panel"><h2>PHVA · Probar y mejorar</h2>' +
      '<p>PHVA significa Planear, Hacer, Verificar y Actuar. Usen el ciclo para probar una conducta en una situación real y decidir con evidencia qué hacer después.</p>' +
      ((coach || sample) ? '<p>Como coach puedes registrar aquí los acuerdos que el grupo dicte en voz alta.</p>' : '') +
      '<p>Pueden agregar notas en cualquier fase. El equipo podrá leerlas aquí y en el PDF.</p>' +
      (sample ? '<p><button class="button" type="button" data-rein-action="example">Ver un PHVA completo</button></p>' : '') +
      '<button class="button primary" type="button" data-rein-action="pdf">Descargar informe del equipo en PDF</button></section>' +
      phvaPhases.map(phasePanel).join('');
  }

  function render() {
    root.classList.add('rein-session');
    const invitation = coach && data.enabled && !data.archived
      ? '<details class="rein-details"><summary>Compartir Reinvención</summary><div><label class="field">Enlace para el equipo<input data-rein-invite readonly value="' +
        html(new URL(shareUrl(), location.origin).href) + '"></label><button class="button" data-rein-action="copy">Copiar enlace</button></div></details>' : '';
    root.innerHTML = '<section class="panel rein-intro"><p>' + (sample ? 'Explorador · Datos ficticios' : 'Coaching de Equipos') +
      '</p><h2>Reinvención · ' + html(data.team) + '</h2><p>Recuperen lo que ya trabajaron, reconozcan sus fortalezas y pongan a prueba una respuesta distinta ante un reto real.</p>' +
      (coach && !data.enabled && !data.archived ? '<button class="button primary" data-rein-action="enable">Habilitar Reinvención</button>' : '') +
      (data.enabled && !sample ? '<button class="button" data-rein-action="refresh">Actualizar sesión</button>' : '') +
      invitation + '</section><p role="status" data-rein-status></p>' +
      (data.enabled ? '<nav class="tabs" aria-label="Pasos de Reinvención">' + viewTabs.map(([index, title]) =>
        '<button type="button" class="tab" data-rein-tab="' + index + '">' + title + '</button>').join('') +
        '</nav>' : '') +
      [pointOfDeparture, profile, practice, phva, processReview, liveResults].slice(0, data.enabled ? viewTabs.length : 1)
        .map((view, index) => '<div data-rein-page="' + index + '">' + view() + '</div>').join('');
    selectPage(page);
    const canvas = root.querySelector('[data-rein-radar]');
    if (canvas) {
      const { factors, summary } = data.context.wheel;
      drawRadar(canvas, { factors, summary: factors.map((_, index) => summary[index] ?? {}) });
    }
  }

  function selectPage(index) {
    page = index;
    root.querySelectorAll('[data-rein-page]').forEach((panel, i) => { panel.hidden = i !== index; });
    root.querySelectorAll('.tabs [data-rein-tab]').forEach(tab => {
      const active = Number(tab.dataset.reinTab) === index;
      tab.classList.toggle('active', active);
      if (active) tab.setAttribute('aria-current', 'step');
      else tab.removeAttribute('aria-current');
    });
  }

  function status(message, error = false) {
    const target = root.querySelector('[data-rein-status]');
    target.textContent = message;
    target.classList.toggle('rein-error', error);
  }

  function updateSharedResults() {
    const panel = root.querySelector('[data-rein-live-results]');
    if (panel) panel.innerHTML = liveContents();
    const cards = root.querySelector('[data-rein-team-cards]');
    if (cards) cards.innerHTML = teamCards();
    const inbox = root.querySelector('[data-rein-review-inbox]');
    if (inbox) {
      const open = new Set([...inbox.querySelectorAll('details[open]')].map(item => item.dataset.reinReview));
      inbox.innerHTML = processReviewInbox();
      inbox.querySelectorAll('details').forEach(item => { item.open = open.has(item.dataset.reinReview); });
    }
    root.querySelectorAll('[data-rein-phase-notes]').forEach(section => {
      section.querySelector('ul').innerHTML = phaseNoteList(section.dataset.reinPhaseNotes);
    });
  }

  async function refreshLive() {
    if (!data.enabled || data.archived || livePaused || busy || checkingLive || document.hidden) return;
    checkingLive = true;
    const snapshot = data;
    const showStatus = message => {
      const target = root.querySelector('[data-rein-live-status]');
      if (target) target.textContent = message;
    };
    try {
      const latest = await request('GET', undefined, true);
      if (busy || data !== snapshot || !root.isConnected) return;
      if (latest.round !== data.round || !latest.enabled) {
        livePaused = true;
        return showStatus('La ronda cambió. Pulsa Actualizar sesión para ver su estado.');
      }
      const { roster, progress, processReviews, cards, phaseNotes, archived } = latest;
      const changes = { roster, progress, processReviews, cards, phaseNotes, archived };
      const changed = Object.keys(changes).some(key => JSON.stringify(data[key]) !== JSON.stringify(changes[key]));
      if (changed) {
        data = { ...data, ...changes };
        updateSharedResults();
      }
      const time = new Intl.DateTimeFormat('es-CO', { timeStyle: 'medium', timeZone: 'America/Bogota' }).format(Date.now());
      showStatus(archived ? 'Ronda archivada.' : 'Actualización automática · ' + time);
    } catch {
      showStatus('La actualización se interrumpió. Volveremos a intentarlo en unos segundos.');
    } finally { checkingLive = false; }
  }

  async function update(action, nextPage = page) {
    if (busy) return;
    busy = true;
    try {
      const changed = await request('PUT', { ...action, round: data.round });
      data = sample ? changed : await request('GET');
      if (action.kind === 'phase-note') {
        const panel = root.querySelector('[data-rein-phase-notes="' + action.phase + '"]');
        if (noteDrafts.get(action.phase)?.noteId === action.noteId) {
          noteDrafts.delete(action.phase);
          panel.querySelector('textarea').value = '';
        }
        updateSharedResults();
        panel.querySelector('[role="status"]').textContent = 'Nota guardada.';
        return;
      }
      if (action.phase === 'plan') pendingAction = null;
      page = nextPage;
      render();
      status({
        profile: 'Reflexión guardada. Ahora puedes elegir qué vas a ensayar.',
        practice: 'Tus ensayos quedaron guardados en la ficha privada.',
        'process-review': action.send ? 'Tu autoevaluación fue enviada al coach.' : 'Tu autoevaluación quedó guardada para ti.',
      }[action.kind] ?? 'Cambios guardados.');
      if (action.kind === 'profile') root.querySelector('[data-rein-page="' + practicePage + '"] h2')?.scrollIntoView({ block: 'start' });
      if (action.phase === 'review' && nextPage === planPage) focusPlan();
    } catch (error) {
      if (action.kind === 'phase-note') {
        root.querySelector('[data-rein-phase-notes="' + action.phase + '"] [role="status"]').textContent = error.message;
      } else status(error.message, true);
    }
    finally { busy = false; }
  }

  async function pdf() {
    const report = sample ? data : await request('GET');
    const { retos, wheel } = report.context;
    const groupName = id => report.roster.find(person => person.id === id)?.name ?? 'Integrante';
    const rows = [
      ['Punto de partida', ['Foco', retos.focus], ['Meta SMART', retos.goal.objective], ['Indicador de Retos', retos.goal.indicator],
        ...Object.entries(matrixLabels).filter(([key]) => retos.matrix?.[key]).map(([key, label]) => [label, retos.matrix[key]])],
      ['Rueda de Equipos', ...(wheel.factors ?? []).map((factor, i) => [factor, String(wheel.summary?.[i]?.current ?? 'Pendiente')])],
      ['Fortalezas de carácter', ...report.roster.map(person => [person.name, strengthList(person.strengths)])],
      ...Object.keys(roles).flatMap(phase => {
        const values = report.board[phase];
        const notes = (report.phaseNotes ?? []).filter(note => note.phase === phase);
        if (!values && !notes.length) return [];
        return [[fases[phase][0], ...(values ? phaseEntries(phase, values, groupName) : []),
          ...notes.map(note => ['Nota del equipo · ' + note.author, note.note])]];
      }),
    ];
    const Pdf = await pdfLibrary();
    construirPdfVida(Pdf, { title: 'Reinvención del equipo', name: report.team, nameLabel: 'Equipo', rows,
      date: report.openedAt || Date.now(), sample }).save('Reinvencion-' + (report.team.replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 80) || 'equipo') + '.pdf');
  }

  function focusPlan() {
    const selector = root.querySelector('[data-rein-form="plan"] select[name="actionId"]');
    if (!selector) return;
    selector.value = pendingAction ?? selector.value;
    selector.focus({ preventScroll: true });
    root.querySelector('[data-rein-phase="plan"]').scrollIntoView({ block: 'start' });
  }

  root.addEventListener('input', event => {
    if (!event.target.matches('[data-rein-form="phase-note"] textarea')) return;
    const phase = event.target.closest('[data-rein-phase-notes]').dataset.reinPhaseNotes;
    noteDrafts.set(phase, { note: event.target.value });
  });
  root.addEventListener('change', event => {
    const target = event.target;
    if (target.matches('.rein-power-picker select')) {
      target.closest('.rein-power-picker').querySelector('[data-rein-power-help]').textContent = powerGuide(target.value);
      return;
    }
    if (target.matches('[data-rein-form="share"] select[name="saboteur"]')) {
      target.form.elements.power.value = data.own?.reflection?.answers?.[target.value]?.power ?? '';
      return;
    }
    const id = target.dataset.reinPick;
    if (!id) return;
    const selected = target.checked;
    const label = root.querySelector('[data-rein-score="' + id + '"]');
    const guide = root.querySelector('#rein-guide-' + id);
    label.hidden = guide.hidden = !selected;
    label.querySelector('input').disabled = guide.disabled = !selected;
    label.querySelector('input').required = selected;
  });
  root.addEventListener('submit', event => {
    const target = event.target.closest('[data-rein-form]');
    if (!target) return;
    event.preventDefault();
    const phase = target.dataset.reinForm;
    const values = Object.fromEntries(new FormData(target));
    if (phase === 'phase-note') {
      const notePhase = target.closest('[data-rein-phase-notes]').dataset.reinPhaseNotes;
      const previous = noteDrafts.get(notePhase);
      const note = values.note.trim();
      if (!note) {
        target.nextElementSibling.textContent = 'Escribe una nota antes de guardarla.';
        return;
      }
      const noteId = previous?.note === note && previous.noteId ? previous.noteId : crypto.randomUUID().replaceAll('-', '');
      noteDrafts.set(notePhase, { note, noteId });
      return update({ kind: 'phase-note', phase: notePhase, noteId, note });
    }
    if (phase === 'profile') {
      const scores = [...target.querySelectorAll('[data-rein-pick]:checked')].map(item => ({
        id: item.dataset.reinPick, score: Number(target.querySelector('[data-rein-score="' + item.dataset.reinPick + '"] input').value),
      }));
      if (!scores.length) return status('Selecciona los saboteadores que quieres registrar.', true);
      const answers = Object.fromEntries(scores.map(({ id }) => [
        id, Object.fromEntries(reflectionObservationFields.map(field => [field, values[id + '.' + field]])),
      ]));
      return update({ kind: 'profile', scores, answers }, practicePage);
    }
    if (phase === 'practice') {
      const exercises = Object.fromEntries((data.own?.reflection?.scores ?? [])
        .map(({ id }) => [id, { power: values[id + '.power'], nextResponse: values[id + '.nextResponse']?.trim() }])
        .filter(([, exercise]) => exercise.power || exercise.nextResponse));
      if (!Object.keys(exercises).length) return status('Elige un poder y escribe qué dirías o harías para guardar tu primer ensayo.', true);
      return update({ kind: 'practice', exercises });
    }
    if (phase === 'process-review') {
      const ratings = Object.fromEntries(processReviewGroups.flatMap(([, items]) => items.map(([key]) => [key, Number(values[key])])));
      const notes = Object.fromEntries(processReviewFields.map(([key]) => [key, values[key]]));
      return update({ kind: 'process-review', ratings, notes, send: event.submitter?.value === 'coach' });
    }
    if (phase === 'share') return update({ ...values, kind: 'share', showScore: values.showScore === 'on', strength: Number(values.strength) });
    return update({ kind: 'board', phase, values, revision: data.revision }, phase === 'review' && pendingAction !== null ? planPage : page);
  });
  root.addEventListener('click', async event => {
    const tab = event.target.closest('[data-rein-tab]');
    if (tab) {
      const index = Number(tab.dataset.reinTab);
      selectPage(index);
      if (!tab.closest('.tabs')) root.querySelector('[data-rein-page="' + index + '"] h2')?.scrollIntoView({ block: 'start' });
      return;
    }
    const carry = event.target.closest('[data-rein-carry]');
    if (carry) {
      pendingAction = carry.dataset.reinCarry;
      if (data.board.review) {
        selectPage(planPage);
        focusPlan();
      } else {
        status('La acción está elegida. Guarda primero la revisión de avances para llevarla al plan.');
        const review = root.querySelector('[data-rein-form="review"] textarea');
        review.focus({ preventScroll: true });
        root.querySelector('[data-rein-phase="review"]').scrollIntoView({ block: 'start' });
      }
      return;
    }
    const action = event.target.closest('[data-rein-action]')?.dataset.reinAction;
    if (action === 'enable') return update({ kind: action }, livePage);
    if (action === 'withdraw') return update({ kind: action });
    if (action === 'start-reflection') {
      const reflectionForm = root.querySelector('[data-rein-form="profile"]');
      if (!reflectionForm.querySelector('[data-rein-pick]:checked')) return status('Marca los saboteadores que quieres registrar.', true);
      for (const input of reflectionForm.querySelectorAll('[data-rein-score] input:enabled')) {
        if (!input.reportValidity()) return;
      }
      reflectionStarted = true;
      const questions = reflectionForm.querySelector('[data-rein-questions]');
      questions.hidden = questions.disabled = false;
      reflectionForm.querySelector('button[type="submit"]').hidden = false;
      status('');
      questions.querySelector('textarea:enabled')?.focus({ preventScroll: true });
      questions.scrollIntoView({ block: 'start' });
      return;
    }
    if (action === 'reflection-example' && sample) {
      const guide = reflectionGuides.evitador;
      return update({ kind: 'profile', scores: [{ id: 'evitador', score: 8 }],
        answers: { evitador: {
          situation: guide.example[0], reaction: guide.example.slice(1, 3).join(' '), teamEffect: guide.example[3],
        } } }, practicePage);
    }
    if (action === 'process-example' && sample) {
      const ratings = Object.fromEntries(processReviewGroups.flatMap(([, items]) => items.map(([key], index) => [key, 65 + 4 * index])));
      return update({ kind: 'process-review', ratings,
        notes: { opportunity: 'Dar seguimiento a lo acordado en las reuniones.',
          behavior: 'Confirmar quién asume cada tarea y para cuándo.',
          commitment: 'Llevar el registro a la próxima reunión y revisar los acuerdos al cierre.' } }, processReviewPage);
    }
    if (action === 'example' && sample) {
      Object.assign(starter.board, {
        plan: { ...reinventionRetosReference(starter.context.retos, '0'),
          behavior: 'Leer los acuerdos al cierre y pedir a cada responsable que confirme su fecha.',
          owner: 'ana',
          baseline: '4 de 10 acuerdos completos', target: '8 de 10 acuerdos completos',
          date: '2026-12-22', power: 'explorar', strength: '0' },
        do: { trial: 'Ana aplicó el cierre durante dos reuniones y guardó el registro.' },
        check: { result: 'Ocho de diez acuerdos quedaron completos.', evidence: 'Las dos actas muestran el responsable y la fecha de cada acuerdo confirmado.' },
        act: { decision: 'Mantener', next: 'Revisar el indicador en las próximas dos reuniones y llevarlo a Logros.' },
      });
      data = await request('GET');
      render();
      status('Ejemplo completo cargado.');
    }
    if (action === 'pdf') {
      try { await pdf(); }
      catch { status('El PDF no se pudo generar. Intenta descargarlo de nuevo.', true); }
    }
    if (action === 'refresh') {
      try {
        data = await request('GET');
        livePaused = false;
        if (!data.enabled) page = 0;
        render();
        status('Sesión actualizada.');
      }
      catch (error) { status(error.message, true); }
    }
    if (action === 'copy') {
      const input = root.querySelector('[data-rein-invite]');
      try { await navigator.clipboard.writeText(input.value); status('Enlace copiado.'); }
      catch { input.select(); status('Enlace seleccionado. Puedes copiarlo.'); }
    }
  });
  render();
  if (coach && !sample) {
    const timer = setInterval(() => {
      if (!root.isConnected) clearInterval(timer);
      else void refreshLive();
    }, liveInterval);
  }
}

function sampleData() {
  return {
    team: 'Equipo Horizonte', enabled: true, round: 1, revision: 0, archived: false, openedAt: null,
    context: {
      wheel: {
        factors: ['Comunicación', 'Trabajo en equipo', 'Liderazgo', 'Organización', 'Manejo del tiempo', 'Confianza', 'Propósito', 'Positividad'],
        summary: [5.8, 7.2, 6.9, 6.7, 6.4, 8, 7.4, 7.1].map(current => ({ current, goal: 10 })),
      },
      retos: { focus: 'Comunicación', action: 'Cerrar las reuniones con acuerdos claros.',
        goal: { objective: 'Llegar a 8 de 10 acuerdos con responsable y fecha', indicator: 'Acuerdos completos de cada 10', actions: [
          { action: 'Confirmar responsables y fechas al cierre de cada reunión', ownerName: 'Ana', due: '2026-12-22' },
          { action: 'Revisar los acuerdos pendientes al iniciar la siguiente reunión', ownerName: 'Mateo', due: '2026-12-23' },
        ] },
        matrix: { keep: 'Escuchar las propuestas', change: 'Registrar el cierre' }, commitments: [
          { member: 'ana', behavior: 'Actualizar el registro de acuerdos', date: '2026-12-22' },
        ] },
    },
    roster: [{ id: 'ana', name: 'Ana', strengths: [0, 3, 4, 6, 10] },
      { id: 'mateo', name: 'Mateo', strengths: [1, 6, 9, 13, 17] }],
    own: { id: 'ana', reflection: null, shared: null }, cards: [], phaseNotes: [],
    board: { review: { progress: '4 de 10 acuerdos completos', evidence: 'Actas de las últimas reuniones',
      situation: 'Los acuerdos se cierran sin confirmar quién los asume.' } },
  };
}
