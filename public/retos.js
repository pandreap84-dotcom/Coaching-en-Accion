import { strengthChoices, strengthCount, updateStrengthChoices } from './strengths.js';

const fearAreas = [
  ['Trabajo en equipo', '¿Cómo podemos colaborar mejor para avanzar en nuestro foco?', 'equipo'],
  ['Proceso humano', '¿Qué hábito o actitud podemos practicar para mejorar?', 'personas'],
  ['Recursos', '¿Qué tenemos a mano que podríamos aprovechar mejor? ¿Qué nos hace falta?', 'recursos'],
  ['Entorno', '¿Qué situación externa nos afecta y qué podemos hacer frente a ella?', 'entorno'],
  ['Tareas', '¿Qué tarea podemos hacer de manera más clara o eficaz?', 'tareas'],
  ['Estrategia', '¿Qué decisión o forma de organizarnos nos acercaría al resultado?', 'estrategia'],
];

const openContributionArea = fearAreas.length;
const openContribution = ['Aporte sin tarjeta', 'Propón una acción para mejorar el foco acordado.'];
const fearArea = index => fearAreas[index] || openContribution;
const hasProposal = card => Boolean(card.idea || card.hasAudio);
const steps = ['Elegir el foco', 'Círculo FEAR', 'Matriz de acuerdos', 'Meta SMART', 'Compromisos'];
const cardIcons = ['↔', '♡', '◇', '◎', '✓', '↗'];
const dateFormatter = new Intl.DateTimeFormat('es-CO', { dateStyle: 'long', timeZone: 'UTC' });
const dateLabel = value => value && Number.isFinite(Date.parse(value)) ?
  dateFormatter.format(new Date(value)) : 'Sin fecha registrada';
const emptyAction = { action: '', owner: '', due: '' };
const goalFields = fields => ({
  ...Object.fromEntries(fields),
  actions: fields.getAll('execution').map((action, index) => ({
    action, owner: fields.getAll('owner')[index], due: fields.getAll('due')[index],
  })),
});
const matrixFields = [
  ['keep', 'Conservar', '¿Qué ya funciona y queremos mantener?'],
  ['change', 'Cambiar', '¿Qué necesitamos ajustar o dejar de hacer?'],
  ['achieve', 'Lograr', '¿Qué resultado queremos alcanzar?'],
  ['avoid', 'Evitar', '¿Qué podría alejarnos del resultado?'],
];
const commitmentFields = [
  ['learn', 'Qué necesito aprender', 'Un hábito o habilidad que quiero desarrollar.'],
  ['behavior', 'Qué voy a hacer', 'Una conducta concreta donde pueda usar mi fortaleza.'],
  ['when', 'Cuándo y cómo', 'Una reunión, tarea o momento concreto para ponerla en práctica.'],
  ['evidence', 'Qué evidencia compartiré', 'Algo que mi compañero pueda observar o revisar.'],
];

export function createRetos({ app, request, html, button, notify, strengths, sessionId, onRender, standalone = false, shareInvite, factorDescriptions, practice = false }) {
  const root = () => app.querySelector('#retos');
  let data;
  let coachStage = null;
  let memberStage = null;
  let approvalRequest = null;
  let approvalMember = '';
  let area = null;
  let myCards = false;
  let capture = null;
  const recordings = new Map();
  let reading;
  let writing = false;
  const pendingCards = new Set();
  let drafts = {};
  let draftRound = 1;
  const storageKey = 'retos-borradores-' + sessionId;
  const isCoach = () => root()?.dataset.coach === 'true';
  const readOnly = () => data.archived;
  const memberName = id => data.members.find(person => person.id === id)?.name || 'Integrante';
  const memberLabel = id => {
    const person = data.members.find(member => member.id === id);
    return person ? person.name + ' · ' + person.number : 'Integrante';
  };
  const allCommitted = () => data.plan?.step >= 4 && data.members.length > 0 && data.commitmentCount === data.members.length;
  const activeStage = () => data.plan?.step === 3 ? (data.plan.matrix ? 4 : 3) :
    data.plan?.step >= 4 ? 5 : data.plan?.step || 0;
  const ownCard = index => data.cards.find(card => card.area === index && card.person === data.own?.id);
  const byArea = index => data.cards.filter(card => card.area === index);
  const spacesPerTopic = () => Math.ceil(Math.max(1, data.members.length) / fearAreas.length);
  const cardsPerMember = () => Math.ceil(fearAreas.length / Math.max(1, data.members.length));
  const topicIsFull = index => byArea(index).length >= spacesPerTopic();
  const canSendOpenContribution = () => Boolean(ownCard(openContributionArea)) ||
    (!fearAreas.some((_, index) => ownCard(index)) && fearAreas.every((_, index) => topicIsFull(index)));

  try {
    const stored = practice ? null : JSON.parse(sessionStorage.getItem(storageKey));
    if (stored?.forms) {
      drafts = stored.forms;
      draftRound = stored.round;
    } else if (stored) {
      drafts = stored;
    }
  } catch {}
  function storeDrafts() {
    if (practice) return;
    try { sessionStorage.setItem(storageKey, JSON.stringify({ round: draftRound, forms: drafts })); } catch {}
  }
  function setDraft(form, value) {
    if (value) drafts[form] = value;
    else delete drafts[form];
    storeDrafts();
  }

  const submit = (label, attributes = '') => '<button class="button primary" type="submit" ' + attributes + '>' + label + '</button>';
  const form = (kind, content, label, attributes = '') => '<form data-reto-form="' + kind + '" ' + attributes + '>' + content +
    '<div class="actions">' + submit(label) + '</div></form>';
  const noteField = (name, label, help, value = '', required = true) => '<label class="field">' + label +
    (help ? '<span class="small muted">' + help + '</span>' : '') + '<textarea name="' + name + '" rows="2" maxlength="600"' +
    (required ? ' required' : '') + '>' + html(value) + '</textarea></label>';
  const options = (items, selected, placeholder) => '<option value="">' + placeholder + '</option>' +
    items.map(([value, label]) => '<option value="' + html(value) + '"' + (String(value) === String(selected) ? ' selected' : '') +
      '>' + html(label) + '</option>').join('');
  const select = (name, label, items, selected, placeholder) => '<label class="field">' + label +
    '<select name="' + name + '" required>' + options(items, selected, placeholder) + '</select></label>';
  const strengthSelect = selected => select('strength', 'Fortaleza que usaré',
    data.own.strengths.map(index => [index, strengths[index]]), selected, 'Elige una de mis cinco fortalezas');
  const dateField = (name, label, value = '', max = '') => '<label class="field">' + label +
    '<input type="date" name="' + name + '" required value="' + html(value) + '"' +
    (max ? ' max="' + html(max) + '"' : '') + '></label>';
  const item = (label, value) => '<div><dt>' + label + '</dt><dd>' + html(value) + '</dd></div>';

  function focusGuide() {
    return '<p class="reto-question">¿Qué cambio haría más fácil trabajar juntos esta semana?</p><p>El foco es el aspecto del trabajo del equipo que acuerdan mejorar con el coaching. ' +
      'Para elegirlo, retomen la <strong>Rueda de Equipos de la sesión anterior</strong> y conversen sobre sus resultados.</p>' +
      '<ol class="reto-focus-guide">' +
      '<li><strong>Revisen los puntajes.</strong> Comparen el promedio actual con la meta y mencionen una situación reciente que ayude a entender el resultado.</li>' +
      '<li><strong>Acuerden un foco.</strong> Elijan un factor y completen la frase «Queremos mejorar… para lograr…». Piensen en un cambio que todos puedan observar.</li>' +
      '<li><strong>Registren el acuerdo.</strong> Designen a un integrante para seleccionar el factor y confirmar. En el Círculo FEAR propondrán acciones. Después definirán cómo medir el avance en la Meta SMART.</li>' +
      '</ol><aside class="reto-focus-example" aria-labelledby="reto-focus-example-title">' +
      '<h4 id="reto-focus-example-title">Ejemplo con Organización y proyección</h4><dl class="reto-details">' +
      item('Foco acordado', 'Organización y proyección.') +
      item('Qué trabajar en coaching', 'Planear juntos las prioridades y acordar quién se encarga de cada tarea.') +
      item('Qué quiere lograr el equipo', 'En cuatro semanas, que 9 de cada 10 tareas prioritarias tengan responsable y fecha de entrega.') +
      '</dl></aside>';
  }

  function focusPanel(room, wheel) {
    const currentStep = data.plan?.step === 1;
    const focusMember = data.plan?.focusMember;
    const candidates = data.members.filter(person => person.canLeadFocus);
    const scores = room.factors.map((name, index) => ({ name, ...room.summary[index] }));
    const recommended = new Set(scores.filter(row => Number.isFinite(row.current))
      .sort((left, right) => left.current - right.current).slice(0, 2).map(row => row.name));
    const number = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2 });
    const format = value => Number.isFinite(value) ? number.format(value) : '—';
    const values = scores.map(({ name, current }) =>
      [name, name + ' · ' + format(current) + (recommended.has(name) ? ' · Sugerido' : '')]);
    const definitions = room.factors.filter(name => factorDescriptions.has(name))
      .map(name => item(html(name), factorDescriptions.get(name))).join('');
    const scoreTable = room.summary.length ? '<section class="panel stacked"><h3>Puntajes de la rueda grupal</h3>' +
      '<p>Se destacan los dos promedios más bajos. El equipo puede elegir cualquiera de los factores.</p>' +
      '<table class="rating-table reto-focus-scores"><thead><tr><th scope="col">Factor</th><th scope="col">Promedio actual</th>' +
      '<th scope="col">Meta</th></tr></thead><tbody>' + scores.map(({ name, current, goal }) => {
        const suggested = recommended.has(name);
        return '<tr' + (suggested ? ' class="reto-focus-suggested"' : '') + '><th scope="row">' + html(name) +
          (suggested ? '<span class="reto-focus-tag">Sugerido</span>' : '') + '</th><td>' + format(current) +
          '</td><td>' + format(goal) + '</td></tr>';
      }).join('') + '</tbody></table>' + (definitions ? '<details class="spaced"><summary>Qué significan los factores base de la rueda</summary>' +
        '<dl class="reto-details spaced">' + definitions + '</dl></details>' : '') + '</section>' : '';
    let controls = '<p class="callout">El equipo podrá elegir el foco cuando se inicie Retos.</p>';
    if (data.plan?.focus) {
      controls = '<dl class="reto-details">' + item('Factor prioritario', data.plan.focus) +
        (data.plan.reason ? item('Por qué es importante', data.plan.reason) : '') +
        (focusMember ? item('Registrado por', memberName(focusMember)) : '') + '</dl>';
    } else if (currentStep && !readOnly()) {
      if (focusMember && focusMember === data.own?.id) {
        const draft = drafts.focus || {};
        controls = '<p class="callout">El equipo te eligió para registrar el foco. Al confirmar, se abrirá el Círculo FEAR para todos.</p>' +
          form('focus', select('focus', 'Factor prioritario', values, draft.focus, 'Elige un factor de la rueda') +
            noteField('reason', 'Por qué lo eligieron (opcional)', 'Anota qué quieren cambiar y qué mejora esperan ver.', draft.reason, false),
            'Confirmar foco y continuar');
      } else {
        const assignment = candidates.length ? form('focus-member',
          select('member', 'Integrante que registrará el foco', candidates.map(person => [person.id, person.name + ' · ' + person.number]),
            drafts['focus-member']?.member ?? focusMember, 'Elige un integrante'), focusMember ? 'Actualizar integrante' : 'Designar integrante') :
          '<p>Al menos un integrante debe tener listo su perfil para registrar el foco.</p>';
        controls = focusMember ? '<p class="callout" role="status"><strong>' + html(memberName(focusMember)) +
          '</strong> registrará el factor acordado por el equipo. Al confirmarlo, se abrirá el Círculo FEAR.</p>' : isCoach() ? '<p>El equipo elegirá a la persona que registrará el foco.</p>' :
          '<p>Acuerden quién registrará el foco y selecciónenlo aquí.</p>' + assignment;
      }
    }
    const guidance = focusGuide();
    return '<div class="layout"><section class="panel"><h3 tabindex="-1" id="reto-focus-title">¿Qué queremos mejorar primero?</h3>' +
      (data.plan?.focus ? controls + '<details class="spaced"><summary>Consultar la guía para acordar el foco</summary><div class="spaced">' +
        guidance + '</div></details>' : guidance + controls) + '</section><div>' + wheel + scoreTable + '</div></div>';
  }

  function boardGuidance() {
    if (spacesPerTopic() > 1) return 'Elijan un tema por persona. Cada tema tiene hasta ' + spacesPerTopic() +
      ' espacios y cada propuesta queda guardada a nombre de quien la comparte.';
    const maximum = cardsPerMember();
    return 'Acuerden quién trabajará cada tema. Cada tarjeta queda reservada para una sola persona.' +
      (data.members.length ? ' Cada integrante puede reservar hasta ' + maximum + (maximum === 1 ? ' tarjeta.' : ' tarjetas.') : '');
  }

  function cardStatus(index) {
    const cards = byArea(index);
    if (spacesPerTopic() > 1) {
      return '<span class="reto-card-count">' + cards.length + ' de ' + spacesPerTopic() + ' espacios ocupados</span>' +
        cards.map(card => '<span class="small muted">' + html(card.name) +
          (hasProposal(card) ? ' · Propuesta compartida' : ' · Pendiente de enviar') + '</span>').join('');
    }
    const names = cards.map(card => card.name).join(', ');
    const status = cards.some(card => card.idea || card.hasAudio) ? 'Propuesta compartida' :
      cards.length ? 'Tarjeta reservada' : 'Disponible para elegir';
    return '<span class="reto-card-count">' + status + '</span>' +
      (names ? '<span class="small muted">' + html(names) + '</span>' : '');
  }

  function playAudio(card) {
    return card.hasAudio ? '<button class="button" type="button" data-reto-play="' + html(card.person) +
      '" data-audio-area="' + card.area + '">Escuchar propuesta</button><span data-reto-player></span>' : '';
  }

  function ideaList(index) {
    const ideas = byArea(index).filter(hasProposal);
    return ideas.length ? '<ul class="reto-ideas">' + ideas.map(card => '<li><strong>' + html(memberLabel(card.person)) +
      '</strong><span class="reto-strength">' + html(strengths[card.strength]) + '</span><p>' + html(card.idea || 'Propuesta en audio') + '</p>' +
      (card.contribution ? '<p><strong>Cómo usaré mi fortaleza</strong> ' + html(card.contribution) + '</p>' : '') +
      playAudio(card) + '</li>').join('') + '</ul>' : '<p class="muted">Las ideas compartidas aparecerán aquí.</p>';
  }

  function cardEditor(index, editing = false) {
    const [name, prompt] = fearArea(index);
    const saved = ownCard(index);
    const draft = drafts['idea-' + index] || saved || {};
    const audio = recordings.get(index);
    const recorder = '<div class="reto-recorder"><button class="button" type="button" data-reto-record="' + index + '">' +
      (audio ? 'Volver a grabar' : 'Grabar propuesta') + '</button><p role="status" data-reto-record-status></p>' +
      '<div data-reto-preview>' + (audio ? '<audio controls src="' + html(audio) + '"></audio>' : saved?.hasAudio ?
        playAudio(saved) : '') + '</div></div>';
    return '<section class="panel" aria-labelledby="reto-card-title-' + index + '"><h3 id="reto-card-title-' + index +
      '" tabindex="-1">' + name + '</h3><p>' + prompt + '</p>' +
      (editing ? form('idea', (practice ? '' : recorder) + noteField('idea', 'Mi propuesta', practice ? 'Escribe una acción para el equipo de ejemplo.' : 'Escríbela o revisa la transcripción de tu audio.', draft.idea, false) +
        strengthSelect(draft.strength) + noteField('contribution', '¿Cómo puede contribuir mi fortaleza?',
          'Explica qué harías usando esa fortaleza para llevar tu propuesta a la práctica.', draft.contribution),
        saved?.idea || saved?.hasAudio ? 'Actualizar propuesta' : 'Compartir propuesta', 'data-area="' + index + '"') :
        '<div data-reto-ideas="' + index + '">' + ideaList(index) + '</div>') + '</section>';
  }

  function ideaChoices(selected) {
    return '<option value="">Elige una propuesta por su autor</option>' +
      [...fearAreas, openContribution].map(([name], index) => {
        const proposals = byArea(index).filter(hasProposal);
        if (!proposals.length) return '';
        return '<optgroup label="' + html(name) + '">' + proposals.map(card => {
          const value = card.person + ':' + card.area;
          return '<option value="' + html(value) + '"' + (value === selected ? ' selected' : '') + '>' +
            html(memberLabel(card.person) + (card.idea ? '' : ' · Audio')) + '</option>';
        }).join('') + '</optgroup>';
      }).join('');
  }

  function fearProgress() {
    const replied = new Set(data.cards.filter(hasProposal).map(card => card.person));
    const pending = data.members.filter(person => !replied.has(person.id));
    return { count: data.members.length - pending.length, pending };
  }

  function fearActionForm() {
    if (isCoach()) return '<p>El equipo ya compartió sus propuestas. Cuando un integrante guarde la acción acordada, se abrirá la matriz.</p>';
    return '<p>Comparen las propuestas y elijan quién registrará la acción acordada. Si un tema tiene varios aportes, seleccionen el de la persona que propuso la acción elegida.</p>' +
      '<label class="field">Propuesta elegida (opcional)<select data-reto-choice>' + ideaChoices(drafts.action?.proposal) + '</select></label>' +
      '<p role="status" data-reto-choice-help></p>' +
      form('action', noteField('action', 'Acción acordada', 'Pueden adaptar la propuesta elegida o combinar ideas. Escriban qué harán.', drafts.action?.action),
        'Confirmar acción y abrir la matriz');
  }

  function sharedBoard() {
    return '<section class="panel stacked" id="reto-shared-ideas"><h3>Propuestas del equipo</h3>' +
      '<p>Lean o escuchen los aportes por tema. Cada propuesta muestra quién la hizo y cómo usará su fortaleza.</p>' +
      '<p class="muted" data-reto-shared-empty' + (data.cards.some(hasProposal) ? ' hidden' : '') + '>Los aportes aparecerán aquí a medida que se compartan.</p>' +
      [...fearAreas, openContribution].map(([name], index) => sharedIdeas(name, index)).join('') + '</section>';
  }

  function sharedIdeas(name, index) {
    return '<section class="spaced" data-reto-shared-area' + (byArea(index).some(hasProposal) ? '' : ' hidden') +
      '><h4>' + name + '</h4><div data-reto-ideas="' + index + '">' + ideaList(index) + '</div></section>';
  }

  function updateFearAdvance() {
    const panel = root()?.querySelector('[data-reto-fear-advance]');
    if (!panel) return;
    const { count, pending } = fearProgress();
    const progress = panel.querySelector('[data-reto-fear-progress]');
    const text = count + ' de ' + data.members.length + ' integrantes compartieron una propuesta';
    if (progress.textContent !== text) progress.textContent = text;
    const next = panel.querySelector('[data-reto-fear-action]');
    const ready = data.members.length > 0 && !pending.length;
    const open = panel.querySelector('details[data-reto-fear-pending]')?.open;
    const signature = JSON.stringify([ready, pending]);
    if (next.dataset.signature === signature) return;
    if (ready) next.innerHTML = fearActionForm();
    else next.innerHTML = '<p>Para continuar, cada integrante debe compartir al menos una propuesta.</p>' +
      (pending.length ? '<details data-reto-fear-pending' + (open ? ' open' : '') + '><summary>Ver quiénes faltan</summary><ul>' +
        pending.map(person => '<li>' + html(person.name) + '</li>').join('') + '</ul></details>' : '');
    next.dataset.signature = signature;
  }

  function boardPanel() {
    const canSelect = !isCoach() && !readOnly() && data.plan?.step === 2;
    const advance = !readOnly() && data.plan?.step === 2 ? '<section class="panel stacked" data-reto-fear-advance>' +
      '<h3>Acuerden una acción</h3><p class="score-state" role="status" data-reto-fear-progress></p><div data-reto-fear-action></div></section>' : '';
    if (canSelect && myCards) {
      return '<section class="reto-lead"><h3 tabindex="-1">Mis aportes</h3>' +
        '<p>Escribe o graba tu propuesta. Luego elige una de tus cinco fortalezas y explica cómo la usarás antes de compartir.</p>' +
        '<button class="button" type="button" data-retos-allocate>Volver al reparto</button></section>' +
        fearAreas.map((_, index) => ownCard(index) ? cardEditor(index, true) : '').join('') +
        (canSendOpenContribution() ? cardEditor(openContributionArea, true) : '') + sharedBoard() + advance;
    }
    const personal = canSelect ? '<p class="reto-selection" data-reto-selection role="status"></p>' : '';
    const cards = fearAreas.map(([name, prompt, tone], index) =>
      '<article class="reto-card" data-tone="' + tone + '"><' + (canSelect ? 'div' : 'button type="button"') +
      ' class="reto-card-open" data-reto-card="' + index + '"' + (canSelect ? '' :
        ' aria-expanded="' + (area === index) + '" aria-controls="reto-card-editor"') +
      '><span class="reto-card-icon" aria-hidden="true">' + cardIcons[index] + '</span><strong>' + name + '</strong><span>' + prompt + '</span><span data-reto-card-status>' + cardStatus(index) + '</span></' +
      (canSelect ? 'div' : 'button') + '>' +
      (canSelect ? '<label class="reto-pick"><input type="checkbox" data-reto-pick="' + index + '" aria-label="Reservar ' + name + '">' +
        '<span data-pick-label>Elegir tarjeta</span></label>' : '') + '</article>').join('');
    return personal + '<section class="reto-board" aria-label="Círculo FEAR">' + cards + '</section>' +
      (canSelect ? '<button class="button primary" type="button" data-retos-work>Trabajar en mis tarjetas</button>' +
        '<button class="button" type="button" data-retos-open-contribution hidden>Compartir un aporte sin tarjeta</button>' :
        '<div id="reto-card-editor">' + (area === null ? '<p>Pulsa una tarjeta para revisar sus aportes.</p>' : cardEditor(area)) +
        '</div>') + sharedBoard() + advance;
  }

  const matrixSummary = notes => '<dl class="reto-details">' + matrixFields.map(([key, label]) =>
    item(label, notes?.[key] || 'Sin anotaciones')).join('') + '</dl>';

  function matrixContributions() {
    const entries = (data.matrixNotes || []).filter(entry => Object.values(entry.notes).some(Boolean));
    return entries.map(entry => '<details class="team-result" data-matrix-person="' + html(entry.person) +
      '"><summary>' + html(memberLabel(entry.person)) + '</summary>' + matrixSummary(entry.notes) + '</details>').join('');
  }

  function recorder(stage) {
    const plan = data.plan;
    if (plan?.step !== 3 || Boolean(plan.matrix) !== (stage === 'goal')) {
      return '<p class="callout">Esta etapa se abrirá cuando el equipo complete el paso anterior.</p>';
    }
    const writer = plan.workMember;
    const isWriter = writer === data.own?.id;
    const owner = html(memberLabel(writer));
    const next = stage === 'matrix' ? 'se abrirá la meta SMART' : 'se abrirán los compromisos';
    const status = writer ?
      (isWriter ? 'Tú registras el acuerdo. Cuando lo guardes, ' + next + ' para todo el equipo.' :
        '<strong>' + owner + '</strong> registra el acuerdo. Cuando guarde, ' + next + ' para todos.') :
      'Elijan a una persona para escribir y continuar.';
    if (isCoach() || readOnly()) return '<p class="callout" role="status">' + status + '</p>';

    const candidates = data.members.filter(person => person.canLeadFocus).map(person => [person.id, memberLabel(person.id)]);
    const hiddenStage = '<input type="hidden" name="stage" value="' + stage + '">';
    const self = isWriter ? '' : form('work-member', hiddenStage +
      '<input type="hidden" name="member" value="' + html(data.own.id) + '">',
      stage === 'matrix' ? 'Yo escribiré los acuerdos' : 'Yo escribiré la meta');
    const chooser = candidates.length > 1 ? '<details><summary>Elegir a otro integrante</summary>' + form('work-member',
      select('member', 'Persona que registrará el acuerdo', candidates, drafts['work-member']?.member ?? writer,
        'Selecciona a un integrante') + hiddenStage, 'Confirmar quién escribe') + '</details>' : '';
    return '<div class="reto-writer"><p role="status">' + status + '</p>' +
      (isWriter ? '' : '<p>' + (writer ?
        'Si el equipo acuerda que otra persona escriba, pueden cambiarla aquí.' :
        'Si el equipo te eligió, abre las tarjetas desde tu pantalla.') + '</p>') + self + chooser + '</div>';
  }

  function matrixCards(notes, editable) {
    return '<div class="reto-fields reto-matrix-cards">' + matrixFields.map(([key, label, help]) => {
      const content = editable ? '<label class="field"><strong>' + label + '</strong>' +
        '<span>' + help + '</span><textarea name="' + key + '" rows="4" maxlength="600">' +
        html(notes?.[key] || '') + '</textarea></label>' :
        '<h4>' + label + '</h4><p>' + help + '</p>' +
        (notes ? '<p class="reto-matrix-note">' + html(notes[key] || 'Sin anotaciones') + '</p>' : '');
      return '<div class="reto-matrix-card">' + content + '</div>';
    }).join('') + '</div>';
  }

  function matrixPanel() {
    const teamNotes = data.plan?.matrix;
    const current = data.plan?.step === 3 && !teamNotes;
    const memberEditing = current && !isCoach() && !readOnly();
    const canWrite = memberEditing && data.plan.workMember === data.own?.id;
    const oldNotes = data.matrixNotes?.find(entry => entry.person === data.own?.id)?.notes;
    const draft = drafts.matrix || oldNotes;
    const notes = isCoach() ? matrixContributions() : '';
    const nextLabel = 'Continuar a la meta SMART';
    const cards = canWrite ? form('matrix', matrixCards(draft, true), nextLabel) :
      matrixCards(teamNotes, false) + (memberEditing ?
        '<div class="actions"><button class="button" type="button" disabled>' + nextLabel + '</button></div>' : '');
    return '<section class="panel"><h3 tabindex="-1">De la acción a la meta</h3>' +
      '<p class="reto-question">¿Qué queremos mantener y qué queremos hacer diferente?</p>' +
      '<p>Conversen sobre las cuatro preguntas. Pueden dejar todas las tarjetas en blanco. Quien escriba pulsa «Continuar a la meta SMART» para abrir el paso a todo el equipo.</p>' +
      (teamNotes ? '<h4>Acuerdos del equipo</h4>' : recorder('matrix')) + cards + '</section>' +
      (notes ? '<section class="panel stacked"><h3>Anotaciones de sesiones anteriores</h3>' +
        '<div data-reto-matrix-notes>' + notes + '</div></section>' : '');
  }

  function goalPreview(fields) {
    const result = fields.objective?.trim();
    const indicator = fields.indicator?.trim();
    return result && indicator && fields.deadline ?
      'Para el ' + dateLabel(fields.deadline) + ', nos proponemos: ' + result + '. Mediremos el avance con: ' + indicator + '.' :
      'Al escribir el resultado, el indicador y el plazo verán aquí la meta completa.';
  }

  function executionFields(rows, deadline) {
    const candidates = data.members.filter(person => person.canLeadFocus).map(person => [person.id, memberLabel(person.id)]);
    return rows.map((row, index) => '<fieldset class="reto-execution"><legend>Acción ' + (index + 1) + '</legend>' +
      noteField('execution', 'Qué haremos y cómo', 'Escribe el primer paso concreto para cumplir la meta.', row.action) +
      '<div class="reto-fields">' + select('owner', 'Quién se encarga', candidates, row.owner, 'Elige un responsable') +
      dateField('due', 'Fecha de ejecución', row.due, deadline) + '</div>' +
      (rows.length > 1 ? '<button class="button" type="button" data-reto-remove-action="' + index + '">Quitar acción ' + (index + 1) +
        '</button>' : '') + '</fieldset>').join('');
  }

  function smartPanel() {
    if (data.plan?.goal) return showGoal(data.plan.goal);
    const canWrite = !isCoach() && !readOnly() && data.plan?.step === 3 && data.plan.matrix &&
      data.plan.workMember === data.own?.id;
    const draft = drafts.goal || {};
    const rows = draft.actions?.length ? draft.actions : [emptyAction];
    const guidance = '<p class="reto-question">¿Cómo sabremos que el equipo mejoró?</p>' +
      '<p>Acuerden un resultado específico, medible y realista para el equipo. Definan cuándo lo cumplirán y cómo van a revisar si funcionó.</p>' +
      '<details class="spaced"><summary>Ver ejemplo de una meta SMART</summary>' +
      '<p>Durante cuatro semanas, registrar un responsable y una fecha para al menos 9 de cada 10 acuerdos de la reunión semanal. En la primera reunión, la persona designada prepara el registro y al cierre de la cuarta semana revisa el indicador con el equipo.</p></details>';
    const formFields = noteField('objective', 'Qué se compromete a lograr el equipo', 'Describan el resultado que quieren alcanzar.', draft.objective) +
      noteField('indicator', 'Cómo sabremos que lo logramos', 'Indiquen qué van a medir y qué valor esperan alcanzar.', draft.indicator) +
      '<div class="reto-fields">' + dateField('deadline', 'Fecha límite de la meta', draft.deadline) +
      dateField('date', 'Fecha de revisión del equipo', draft.date) + '</div>' +
      '<div class="reto-preview"><h4>Así queda su meta</h4><p data-reto-goal-preview>' + html(goalPreview(draft)) + '</p></div>' +
      '<h4 class="spaced">Plan de ejecución</h4><p>Registren al menos una acción. Acuerden qué harán, quién se encarga y en qué fecha.</p>' +
      '<div data-reto-execution>' + executionFields(rows, draft.deadline) + '</div>' +
      '<button class="button" type="button" data-reto-add-action' + (rows.length >= 100 ? ' disabled' : '') +
      '>Agregar otra acción</button>';
    return '<section class="panel"><h3 tabindex="-1">Formulen la meta SMART</h3>' + guidance + recorder('goal') +
      (canWrite ? form('goal', formFields, 'Guardar meta y abrir compromisos') : '') +
      (data.plan?.matrix ? '<details class="spaced"><summary>Consultar la matriz de acuerdos</summary>' +
        matrixSummary(data.plan.matrix) + '</details>' : '') + '</section>';
  }

  function showGoal(goal) {
    const actions = goal.actions || [];
    return '<section class="panel reto-goal"><h3>Meta del equipo</h3><dl class="reto-details">' +
      item('Resultado esperado', goal.objective) + item('Indicador', goal.indicator) +
      (goal.deadline ? item('Fecha límite', dateLabel(goal.deadline)) : '') + item('Fecha de revisión', dateLabel(goal.date)) + '</dl>' +
      (actions.length ? '<h4 class="spaced">Plan de ejecución</h4><ol class="reto-action-list">' +
        actions.map(row => '<li><strong>' + html(row.action) + '</strong><p>' + html(row.ownerName + ' · ' + dateLabel(row.due)) +
          '</p></li>').join('') + '</ol>' : '') + '</section>';
  }

  function teamCommitments() {
    const byMember = new Map(data.commitments.map(row => [row.person, row]));
    const roster = data.members.map(person => {
      const row = byMember.get(person.id);
      if (!row) return '<li class="reto-commit-status"><strong>' + html(memberLabel(person.id)) + '</strong><span>Pendiente</span></li>';
      return '<li><details class="team-result" data-reto-person="' + html(person.id) + '"><summary>' +
        html(memberLabel(person.id)) + ' · Recibido</summary><dl class="reto-details">' +
        item('Fortaleza', strengths[row.strength]) + commitmentFields.map(([name, label]) => item(label, row[name])).join('') +
        item('Fecha del compromiso', dateLabel(row.date)) + item('Compañero de seguimiento', row.buddyName) +
        (isCoach() ? (row.weeks || []).map((week, index) => item('Semana ' + (index + 1), week || 'Pendiente')).join('') : '') +
        '</dl></details></li>';
    }).join('');
    return '<p class="score-state" role="status">' + data.commitmentCount + ' de ' + data.members.length +
      ' compromisos recibidos</p>' + (roster ? '<ul class="session-list">' + roster + '</ul>' : '<p>Aún no hay integrantes registrados.</p>');
  }

  function closingPanel() {
    return allCommitted() ? '<section class="panel reto-closing"><h3>El equipo ya tiene un plan</h3>' +
      '<p>Todos registraron su compromiso. Descarguen la sesión completa para revisar las acciones, fechas y acuerdos en su próxima reunión.</p>' +
      '<button class="button primary" type="button" data-reto-pdf>Descargar sesión en PDF</button></section>' : '';
  }

  function commitmentsPanel() {
    if (!data.plan || data.plan.step < 4) {
      return '<section class="panel"><h3>Compromisos del equipo</h3><p>Los integrantes podrán registrar sus compromisos cuando el equipo guarde su meta SMART.</p></section>';
    }
    const teamGoal = showGoal(data.plan.goal);
    const shared = '<section class="panel stacked"><h3>Compromisos del equipo</h3><p>Revisen qué aportará cada integrante y para cuándo.</p>' +
      '<div data-reto-commitments>' + teamCommitments() + '</div></section><div data-reto-closing>' + closingPanel() + '</div>';
    if (isCoach()) return teamGoal + shared;
    const saved = data.commitments.find(row => row.person === data.own.id);
    const draft = drafts.commitment || saved || {};
    const buddies = data.members.filter(person => person.id !== data.own.id).map(person => [person.id, memberLabel(person.id)]);
    buddies.push(['coach', 'Mi coach']);
    const fields = strengthSelect(draft.strength) + commitmentFields.map(([key, label, help]) =>
      noteField(key, label, help, draft[key])).join('') +
      dateField('date', 'Fecha para cumplir mi compromiso', draft.date) +
      select('buddy', 'Compañero de seguimiento', buddies, draft.buddy, 'Elige con quién revisarás tus avances');
    const personal = readOnly() ? '' : '<section class="panel stacked"><h3>Mi contribución</h3>' +
      '<p class="reto-question">¿Qué fortaleza puedo convertir en una acción concreta?</p>' +
      '<p>Registra tu compromiso durante las próximas 24 horas. Tu equipo podrá consultar lo que acuerdes aquí.</p>' +
      form('commitment', fields, saved ? 'Actualizar mi compromiso' : 'Guardar mi compromiso') + '</section>';
    const weeks = saved ? '<section class="panel stacked"><h3>Seguimiento con ' + html(saved.buddyName) + '</h3>' +
      '<p>Anota qué hiciste, qué observaste y qué ajustarás en la próxima semana.</p>' +
      (readOnly() ? '<dl class="reto-details">' + saved.weeks.map((week, index) => item('Semana ' + (index + 1), week || 'Pendiente')).join('') + '</dl>' :
        form('weeks', saved.weeks.map((week, index) => noteField('week' + index, 'Semana ' + (index + 1), '',
          drafts.weeks?.['week' + index] ?? week, false)).join(''), 'Guardar avances')) + '</section>' : '';
    return teamGoal + personal + shared + weeks;
  }

  function pdfReport() {
    const { team, wheel, plan } = data;
    const scores = wheel.factors.flatMap((factor, index) => {
      const row = wheel.summary[index];
      return row && Number.isFinite(row.current) && Number.isFinite(row.goal) ?
        [{ factor, current: row.current, goal: row.goal }] : [];
    });
    const proposalGroups = [...fearAreas, openContribution].map(([theme], index) => ({
      theme,
      proposals: byArea(index).filter(hasProposal).map(card => ({
        author: memberLabel(card.person), idea: card.idea, strength: strengths[card.strength],
        contribution: card.contribution, hasAudio: card.hasAudio,
      })),
    })).filter(group => group.proposals.length);
    const { goal, chosenProposal } = plan;
    const commitments = new Map(data.commitments.map(row => [row.person, row]));
    return {
      team,
      focus: plan.focus,
      reason: plan.reason,
      scores,
      action: plan.action,
      reference: chosenProposal && chosenProposal.name + ' · ' + fearArea(chosenProposal.area)[0],
      proposalGroups,
      matrix: matrixFields.map(([key, label]) => [label, plan.matrix?.[key]]),
      goal: {
        objective: goal.objective,
        indicator: goal.indicator,
        deadline: dateLabel(goal.deadline),
        review: dateLabel(goal.date),
        actions: (goal.actions || []).map(row => [row.action, row.ownerName, dateLabel(row.due)]),
      },
      commitments: data.members.map(person => {
        const row = commitments.get(person.id);
        return {
          member: memberLabel(person.id),
          fields: [
            ['Fortaleza', strengths[row.strength]],
            ...commitmentFields.map(([key, label]) => [label, row[key]]),
            ['Fecha del compromiso', dateLabel(row.date)],
            ['Compañero de seguimiento', row.buddyName],
          ],
        };
      }),
    };
  }

  function accessPanel() {
    if (!isCoach() || !data.plan || readOnly()) return '';
    const items = data.members.map(member => '<li>' + html(member.name) + ' · ' + member.number + '</li>').join('');
    const pending = data.pending || [];
    const requests = pending.map(entry => {
      const reviewing = approvalRequest === entry.id;
      const actions = '<div class="reto-request-actions"><button class="button" type="button" data-reto-approve="' + html(entry.id) +
        '" aria-expanded="' + reviewing + '" aria-label="Aceptar a ' + html(entry.name) + '">Aceptar</button>' +
        '<button class="button" type="button" data-reto-reject="' + html(entry.id) +
        '" aria-label="Rechazar a ' + html(entry.name) + '">Rechazar</button></div>';
      const approval = reviewing ? form('verify', '<input type="hidden" name="request" value="' + html(entry.id) + '">' +
        select('member', 'Vincular con el registro de la Rueda',
          [...data.members.map(person => [person.id, person.name + ' · ' + person.number]),
            ['new', 'Autorizar como integrante nuevo']], approvalMember, 'Elige a la persona o autoriza un nuevo integrante'),
        'Confirmar acceso') : '';
      return '<tr><th scope="row">' + html(entry.name) + '</th><td>' + actions + approval + '</td></tr>';
    }).join('');
    return '<section class="panel retos-share"><h3 tabindex="-1">Solicitudes de acceso (' + pending.length + ')</h3>' +
      (requests ? '<p>Verifica quién solicita acceso antes de vincularlo con su registro.</p>' +
        '<table class="rating-table reto-requests"><thead><tr><th scope="col">Nombre</th><th scope="col">Decisión</th></tr></thead><tbody>' +
        requests + '</tbody></table>' : '<p>No hay solicitudes pendientes.</p>') +
      '<details class="spaced"><summary>Integrantes registrados (' + data.members.length + ')</summary>' +
      '<ol class="retos-members">' + items + '</ol></details></section>';
  }

  function markCards() {
    const target = root();
    if (!target) return;
    const chosen = [];
    const maxCards = cardsPerMember();
    const guidance = target.querySelector('[data-reto-board-guidance]');
    if (guidance && guidance.textContent !== boardGuidance()) guidance.textContent = boardGuidance();
    const ownCount = data.cards.filter(entry => entry.person === data.own?.id && entry.area < openContributionArea).length;
    target.querySelectorAll('[data-reto-card]').forEach(control => {
      const index = Number(control.dataset.retoCard);
      const card = control.closest('.reto-card');
      const selected = ownCard(index);
      if (control.tagName === 'BUTTON') control.setAttribute('aria-expanded', String(index === area));
      card.classList.toggle('mine', Boolean(selected));
      control.querySelector('[data-reto-card-status]').innerHTML = cardStatus(index);
      if (selected) chosen.push(fearAreas[index][0]);
      const checkbox = card.querySelector('[data-reto-pick]');
      if (checkbox) {
        if (!pendingCards.has(index)) checkbox.checked = Boolean(selected);
        const occupied = !selected && topicIsFull(index);
        checkbox.disabled = pendingCards.has(index) || occupied || Boolean(selected?.idea || selected?.hasAudio) ||
          (!selected && ownCount >= maxCards);
        card.querySelector('[data-pick-label]').textContent = occupied ? (spacesPerTopic() > 1 ? 'Sin espacios' : 'Reservada por otra persona') :
          selected?.idea || selected?.hasAudio ? 'Propuesta compartida' :
          checkbox.checked ? 'Tarjeta elegida' : 'Elegir tarjeta';
      }
    });
    const summary = target.querySelector('[data-reto-selection]');
    const work = target.querySelector('[data-retos-work]');
    if (work) work.disabled = !chosen.length;
    const extra = target.querySelector('[data-retos-open-contribution]');
    if (extra) {
      extra.hidden = !canSendOpenContribution();
      extra.textContent = ownCard(openContributionArea) ? 'Ver mi aporte sin tarjeta' : 'Compartir un aporte sin tarjeta';
    }
    if (summary) {
      const names = chosen.length ? chosen.join(', ') : 'Elige tu primera tarjeta.';
      const content = '<strong>Mis tarjetas (' + chosen.length + ')</strong> ' + html(names);
      if (summary.innerHTML !== content) summary.innerHTML = content;
    }
  }

  function render() {
    const target = root();
    if (!target || !data) return;
    const step = data.plan?.step || 0;
    const stage = activeStage();
    const displayed = isCoach() ? coachStage ?? stage : memberStage ?? stage;
    target.dataset.step = step;
    const room = data.wheel || target.retosRoom;
    const wheel = target.retosWheel;
    const canRestart = isCoach() && !readOnly() && step > 0;
    const back = practice ? '' : standalone ? '<a class="button" href="/retos-del-equipo">Cambiar de equipo</a>' :
      button('shared-dialogo', 'Volver al diálogo');
    const intro = '<header class="reto-header"><div class="reto-header-actions">' + back +
      (canRestart ? '<button class="button" type="button" data-reto-reset>Reiniciar Retos</button>' : '') + '</div>' +
      '<div><p>' + html(data.team) + '</p><h2 tabindex="-1">Retos del equipo</h2></div>' +
      (isCoach() ? '<p class="score-state" role="status" data-reto-coach-progress>' +
        (allCommitted() ? 'Sesión completa · Seguimiento' : stage ? 'Etapa del equipo · ' +
          steps[stage - 1] : 'Retos aún no ha iniciado') + '</p>' +
        '<nav class="tabs" aria-label="Consultar etapas de Retos">' + steps.map((name, index) =>
          '<button type="button" class="tab' + (displayed === index + 1 ? ' active' : '') + '" data-reto-stage="' + (index + 1) +
          '"' + (displayed === index + 1 ? ' aria-current="page"' : '') + '>' + name + '</button>').join('') +
        (coachStage !== null ? '<button type="button" class="tab" data-reto-stage="live">Seguir etapa activa</button>' : '') + '</nav>' :
        data.accessState ? '' :
        '<p class="reto-progress" data-reto-member-progress>' + (allCommitted() ? 'Sesión completa · 5 de 5 pasos' :
          'Paso ' + stage + ' de ' + steps.length) + '</p><ol class="reto-steps" aria-label="Avance de la sesión">' + steps.map((name, index) => {
          const position = index + 1;
          const done = position < stage || allCommitted();
          const label = '<span aria-hidden="true">' + (done ? '✓' : position) + '</span>' + name;
          return '<li' + (position === displayed ? ' aria-current="step"' : '') + (done ? ' class="done"' : '') + '>' +
            (position < stage ? '<button class="reto-previous" type="button" data-reto-stage="' + position + '">' + label + '</button>' : label) +
            '</li>';
        }).join('') + '</ol>' +
        (memberStage !== null ? '<button class="button" type="button" data-reto-stage="live">Volver al paso actual</button>' : '')) + '</header>';
    const context = step > 1 ? '<section class="reto-context"><dl class="reto-details">' +
      item('Foco del equipo', data.plan.focus) + (data.plan.reason ? item('Por qué lo elegimos', data.plan.reason) : '') +
      (data.plan.action ? item('Acción acordada', data.plan.action) : '') +
      (data.plan.chosenProposal ? item('Propuesta de referencia', data.plan.chosenProposal.name + ' · ' + fearArea(data.plan.chosenProposal.area)[0]) : '') +
      '</dl></section>' : '';
    const views = [
      () => '<section class="panel"><h3>Del diagnóstico a la acción</h3><p>Elijan una prioridad de la Rueda y conviértanla en una meta de equipo con compromisos concretos.</p>' +
        (isCoach() && !readOnly() ? data.canStart ? form('start', '', 'Iniciar y generar código') :
          '<p>Concluye el diálogo de la Rueda para iniciar Retos y generar su código.</p>' :
          '<p>La actividad estará disponible cuando la inicie el coach.</p>') + '</section>',
      () => focusPanel(room, '<div data-reto-wheel></div>'),
      () => '<section class="reto-lead"><h3>Ideas para mejorar el foco</h3>' +
        '<p class="reto-question">¿Qué podemos hacer con las fortalezas que ya tenemos?</p>' +
        '<p data-reto-board-guidance>' + boardGuidance() + '</p></section>' + boardPanel(),
      matrixPanel,
      smartPanel,
      commitmentsPanel,
    ];
    const accessForm = (label, name = '') => form('join',
      '<label class="field">Tu primer nombre<input name="name" autocomplete="given-name" maxlength="100" required value="' +
      html(drafts.join?.name ?? name) + '"></label>', label);
    const access = {
      name: () => '<section class="panel flow-panel"><h3>Solicitar acceso</h3><p>Escribe tu primer nombre. Tu coach verificará tu registro.</p>' +
        accessForm('Solicitar acceso') + '</section>',
      pending: () => '<section class="panel"><h3>Esperando la aprobación del coach</h3><p>Cuando tu coach autorice el ingreso, Retos se abrirá aquí automáticamente.</p></section>',
      denied: () => '<section class="panel flow-panel"><h3>Tu solicitud de acceso fue rechazada</h3>' +
        '<p>Revisa tu nombre y vuelve a solicitar acceso aquí. Tu coach deberá aprobar la nueva solicitud.</p>' +
        accessForm('Volver a solicitar acceso', data.requestedName) + '</section>',
      strengths: () => '<section class="panel"><h3>Completa tu perfil de fortalezas</h3>' +
        '<p>Usarás una de estas cinco fortalezas en cada propuesta del equipo.</p>' +
        form('strengths', strengthChoices(drafts.strengths?.strengths ?? data.own.strengths), 'Guardar mis cinco fortalezas') + '</section>',
    };
    const invite = isCoach() && !readOnly() && data.accessCode ? shareInvite(data.accessCode) : '';
    target.innerHTML = intro + invite + '<div data-reto-access-panel>' + accessPanel() + '</div>' +
      (isCoach() && !step && displayed ? views[0]() : '') + context +
      (data.accessState ? access[data.accessState]() : views[displayed]());
    if (!data.accessState && displayed === 1 && room.summary.length && wheel) target.querySelector('[data-reto-wheel]').replaceWith(wheel);
    if (data.accessState === 'strengths') updateStrengthChoices(target.querySelector('[data-reto-form="strengths"]'));
    markCards();
    updateFearAdvance();
    onRender(data.wheel);
  }

  function patch() {
    markCards();
    updateFearAdvance();
    const target = root();
    const panel = target?.querySelector('[data-reto-access-panel]');
    const accessSignature = JSON.stringify([data.pending, data.members]);
    const waiting = target?.querySelector('[data-reto-shared-empty]');
    if (waiting) waiting.hidden = data.cards.some(hasProposal);
    const closing = target?.querySelector('[data-reto-closing]');
    if (closing && Boolean(closing.firstElementChild) !== allCommitted()) closing.innerHTML = closingPanel();
    if (isCoach() && panel && panel.dataset.signature !== accessSignature) {
      const open = panel.querySelector('details')?.open;
      if (!data.pending?.some(entry => entry.id === approvalRequest)) {
        approvalRequest = null;
        approvalMember = '';
      }
      panel.innerHTML = accessPanel();
      if (open && panel.querySelector('details')) panel.querySelector('details').open = true;
      panel.dataset.signature = accessSignature;
    }
    target?.querySelectorAll('[data-reto-ideas]').forEach(ideas => {
      const index = Number(ideas.dataset.retoIdeas);
      const cards = byArea(index);
      const section = ideas.closest('[data-reto-shared-area]');
      if (section) section.hidden = !cards.some(hasProposal);
      const next = JSON.stringify(cards);
      if (ideas.dataset.signature === next) return;
      const player = ideas.querySelector('[data-reto-player]:has(audio)');
      const author = player?.previousElementSibling.dataset.retoPlay;
      ideas.innerHTML = ideaList(index);
      if (author) {
        const control = [...ideas.querySelectorAll('[data-reto-play]')].find(button => button.dataset.retoPlay === author);
        control?.nextElementSibling.replaceWith(player);
      }
      ideas.dataset.signature = next;
    });
    const choice = target?.querySelector('[data-reto-choice]');
    if (choice) {
      const selected = choice.value;
      const next = ideaChoices(selected);
      if (choice.dataset.options !== next) {
        choice.innerHTML = next;
        choice.dataset.options = next;
      }
    }
    const updateList = (selector, key, content, relevant) => {
      const list = target?.querySelector(selector);
      const signature = JSON.stringify(relevant);
      if (!list || list.dataset.signature === signature) return;
      const open = new Set([...list.querySelectorAll('details[open]')].map(item => item.getAttribute(key)));
      list.innerHTML = content();
      list.querySelectorAll('details').forEach(item => { item.open = open.has(item.getAttribute(key)); });
      list.dataset.signature = signature;
    };
    updateList('[data-reto-commitments]', 'data-reto-person', teamCommitments, [data.members, data.commitments]);
    updateList('[data-reto-matrix-notes]', 'data-matrix-person', matrixContributions, data.matrixNotes);
  }

  async function refresh(force = false, rebuild = force) {
    const target = root();
    if (!target || (writing && !force)) return;
    if (reading) {
      if (!force) return;
      await reading.catch(() => {});
    }
    const job = (async () => {
      const next = await request('/room-retos');
      if (target !== root() || (writing && !force)) return;
      const roundChanged = Boolean(next.plan && next.plan.round !== draftRound);
      if (roundChanged) {
        draftRound = next.plan.round;
        drafts = {};
        area = null;
        myCards = false;
        coachStage = null;
        memberStage = null;
        closeCapture(false);
        recordings.clear();
        storeDrafts();
      }
      const advanced = next.plan?.step !== data?.plan?.step || Boolean(next.plan?.matrix) !== Boolean(data?.plan?.matrix);
      if (advanced) memberStage = null;
      const completed = room => room?.plan?.step >= 4 && room.members.length > 0 && room.commitmentCount === room.members.length;
      const rosterChanged = JSON.stringify(next.members) !== JSON.stringify(data?.members);
      const reset = rebuild || !data || roundChanged || advanced || completed(next) !== completed(data) ||
        next.plan?.focusMember !== data.plan?.focusMember || next.plan?.workMember !== data.plan?.workMember ||
        (rosterChanged && next.plan?.step !== 2) ||
        next.archived !== data.archived || next.canStart !== data.canStart || next.accessState !== data.accessState;
      const changed = JSON.stringify(next) !== JSON.stringify(data);
      data = next;
      if (reset) {
        if (next.plan?.step !== 2) closeCapture(false);
        render();
      }
      else if (changed) patch();
    })();
    reading = job;
    try {
      await job;
    } catch (error) {
      const loading = target.querySelector('[data-reto-loading]');
      if (loading && target === root()) loading.textContent = error.message;
      throw error;
    } finally {
      if (reading === job) reading = null;
    }
  }

  async function save(payload, control, draftKey = '') {
    if (writing) return;
    writing = true;
    if (control) control.disabled = true;
    notify();
    try {
      await request('/room-retos', 'PUT', { ...payload, round: data.plan?.round });
      if (draftKey) setDraft(draftKey, null);
      if (payload.kind === 'idea') recordings.delete(payload.area);
      if (payload.kind === 'verify') {
        approvalRequest = null;
        approvalMember = '';
      }
      await refresh(true);
      if (payload.kind === 'verify') root()?.querySelector('[data-reto-access-panel] h3')?.focus({ preventScroll: true });
      else if (payload.kind === 'matrix') root()?.querySelector('h3[tabindex="-1"]:not([data-reto-access-panel] h3)')?.focus();
      else if (payload.kind === 'work-member') {
        const panel = root();
        const field = panel?.querySelector('[data-reto-form="matrix"] textarea, [data-reto-form="goal"] textarea');
        (field || panel?.querySelector('h3[tabindex="-1"]:not([data-reto-access-panel] h3)'))?.focus();
      }
      else if (payload.kind === 'idea') root()?.querySelector('#reto-card-title-' + payload.area)?.focus();
      else if (payload.kind === 'focus-member') root()?.querySelector('#reto-focus-title')?.focus();
      else if (['join', 'start', 'focus', 'action', 'goal', 'finish', 'reset'].includes(payload.kind)) root()?.querySelector('h2')?.focus();
      const messages = { idea: 'Idea compartida con el equipo.', join: 'Solicitud enviada al coach.',
        'focus-member': 'El equipo ya tiene a quien registre el foco.', focus: 'Foco confirmado. El Círculo FEAR ya está abierto.',
        action: 'Acción confirmada. La matriz ya está abierta para el equipo.',
        'work-member': 'El equipo ya tiene a quien registre el acuerdo.',
        matrix: 'Acuerdos guardados. El equipo ya puede formular su meta SMART.',
        goal: 'Meta guardada. Todos pueden registrar su compromiso.',
        commitment: 'Compromiso compartido con el equipo.',
        verify: payload.member === 'reject' ? 'Solicitud rechazada.' : 'Acceso aprobado.',
        reset: 'Retos se reinició. Elijan el foco para comenzar de nuevo.' };
      notify(messages[payload.kind] || 'Cambios guardados.');
    } catch (error) {
      notify(error.message, true);
    } finally {
      writing = false;
      if (control) control.disabled = false;
    }
  }

  app.addEventListener('input', event => {
    const editor = event.target.closest('[data-reto-form]');
    if (!editor) return;
    const { retoForm, area } = editor.dataset;
    if (retoForm === 'verify') {
      if (event.target.name === 'member') approvalMember = event.target.value;
      return;
    }
    const fields = new FormData(editor);
    if (retoForm === 'strengths') {
      setDraft(retoForm, { strengths: fields.getAll('strength').map(Number) });
      updateStrengthChoices(editor);
      return;
    }
    if (retoForm === 'goal') {
      const draft = goalFields(fields);
      editor.querySelector('[data-reto-goal-preview]').textContent = goalPreview(draft);
      editor.querySelectorAll('[name="due"]').forEach(input => { input.max = draft.deadline; });
      setDraft('goal', draft);
      return;
    }
    const draft = Object.fromEntries(fields);
    if (retoForm === 'action') draft.proposal = drafts.action?.proposal ?? '';
    setDraft(retoForm === 'idea' ? 'idea-' + area : retoForm, draft);
  });

  app.addEventListener('change', event => {
    if (!event.target.matches('[data-reto-choice]')) return;
    const proposal = event.target.value;
    const [person, index] = proposal.split(':');
    const selected = data.cards.find(card => card.person === person && card.area === Number(index));
    const input = root().querySelector('[name="action"]');
    const help = root().querySelector('[data-reto-choice-help]');
    if (selected?.idea) {
      input.value = selected.idea.slice(0, 600);
      help.textContent = 'La propuesta se copió en Acción acordada. Pueden ajustar el texto antes de guardar.';
    } else {
      help.textContent = selected ? 'Escuchen la propuesta y escriban la acción que acordó el equipo.' : '';
    }
    setDraft('action', { action: input.value, proposal });
  });

  app.addEventListener('submit', event => {
    const { retoForm: kind, area } = event.target.dataset;
    if (!kind) return;
    event.preventDefault();
    if (capture) { notify('Detén la grabación antes de compartir.', true); return; }
    const submitted = new FormData(event.target);
    const fields = kind === 'goal' ? goalFields(submitted) : Object.fromEntries(submitted);
    if (kind === 'strengths') {
      fields.strengths = submitted.getAll('strength').map(Number);
      if (fields.strengths.length !== strengthCount) {
        notify('Selecciona cinco fortalezas para continuar.', true);
        event.target.querySelector('[name="strength"]:not(:checked)')?.focus();
        return;
      }
    }
    if (kind === 'idea') {
      fields.area = Number(area);
      fields.audio = recordings.get(fields.area) || null;
      if (!fields.idea.trim() && !fields.audio && !ownCard(fields.area)?.hasAudio) {
        notify('Escribe la propuesta o graba un audio antes de compartirla.', true);
        return;
      }
    }
    if (['idea', 'commitment'].includes(kind)) fields.strength = Number(fields.strength);
    if (kind === 'weeks') fields.weeks = [fields.week0, fields.week1, fields.week2];
    if (kind === 'work-member') fields.previous = data.plan.workMember;
    if (kind === 'action') fields.proposal = drafts.action?.proposal ?? '';
    const payload = kind === 'matrix' ? { kind, notes: fields } : { kind, ...fields };
    save(payload, event.submitter, kind === 'idea' ? 'idea-' + area : kind);
  });

  app.addEventListener('change', async event => {
    const checkbox = event.target.closest('[data-reto-pick]');
    if (!checkbox || !data) return;
    if (writing) { markCards(); return; }
    const index = Number(checkbox.dataset.retoPick);
    pendingCards.add(index);
    markCards();
    try {
      await request('/room-retos', 'PUT', { kind: 'select', round: data.plan.round, area: index, selected: checkbox.checked });
      await refresh(true, false);
    } catch (error) {
      notify(error.message, true);
    } finally {
      pendingCards.delete(index);
      markCards();
    }
  });

  function base64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  function closeCapture(keep) {
    if (!capture) return;
    const state = capture;
    state.keep = keep;
    clearTimeout(state.limit);
    try { state.recognition?.stop(); } catch {}
    if (state.recorder.state !== 'inactive') state.recorder.stop();
    state.stream.getTracks().forEach(track => track.stop());
  }

  async function recordAudio(control) {
    const index = Number(control.dataset.retoRecord);
    if (capture) {
      if (capture.index === index) closeCapture(true);
      else notify('Detén la grabación en la otra tarjeta antes de comenzar.', true);
      return;
    }
    const form = control.closest('form');
    const message = form.querySelector('[data-reto-record-status]');
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      message.textContent = 'Este navegador no permite grabar aquí. Puedes escribir tu propuesta.';
      return;
    }
    control.disabled = true;
    let stream;
    const startingRound = data.plan.round;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!form.isConnected || data.plan?.round !== startingRound || capture) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      const types = ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4'];
      const mimeType = types.find(type => MediaRecorder.isTypeSupported(type));
      const recorder = new MediaRecorder(stream, { ...(mimeType ? { mimeType } : {}), audioBitsPerSecond: 24000 });
      const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      const recognition = Recognition ? new Recognition() : null;
      const state = { index, recorder, stream, recognition, keep: true };
      capture = state;
      const chunks = [];
      const input = form.elements.idea;
      const originalText = input.value;
      const live = result => {
        if (!form.isConnected || data.plan?.round !== startingRound) return;
        const spoken = [...result.results].map(entry => entry[0].transcript).join(' ');
        input.value = [originalText, spoken.trim()].filter(Boolean).join(' ').slice(0, 600);
        input.dispatchEvent(new Event('input', { bubbles: true }));
      };
      if (recognition) {
        recognition.lang = 'es-CO';
        recognition.interimResults = true;
        recognition.continuous = true;
        recognition.onresult = live;
        recognition.onerror = () => {
          message.textContent = 'El reconocimiento de voz no está disponible. El audio sigue grabándose y puedes editar el texto.';
        };
      }
      recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
      recorder.onstop = async () => {
        try {
          if (!state.keep || !form.isConnected || data.plan?.round !== startingRound) return;
          const clip = new Blob(chunks, { type: recorder.mimeType.split(';')[0] || 'audio/webm' });
          if (!clip.size || clip.size > 295000) {
            message.textContent = 'Prueba con un audio más corto o escribe tu propuesta.';
            return;
          }
          const uri = await base64(clip);
          if (data.plan?.round !== startingRound) return;
          recordings.set(index, uri);
          const player = document.createElement('audio');
          player.controls = true;
          player.src = uri;
          form.querySelector('[data-reto-preview]').replaceChildren(player);
          message.textContent = input.value.trim() ? 'Audio listo. Escúchalo y revisa el texto antes de compartir.' :
            'Audio listo. Si el texto quedó vacío, puedes completar la propuesta por escrito.';
        } catch {
          message.textContent = 'No pudimos preparar el audio. Intenta grabarlo de nuevo.';
        } finally {
          if (capture === state) capture = null;
          control.textContent = 'Volver a grabar';
        }
      };
      recorder.start();
      state.limit = setTimeout(() => { if (capture === state) closeCapture(true); }, 25000);
      control.textContent = 'Detener grabación';
      message.textContent = recognition ? 'Grabando y transcribiendo…' :
        'Grabando. Puedes escribir el texto si tu navegador no ofrece transcripción en vivo.';
      try { recognition?.start(); } catch {
        message.textContent = 'Grabando. Puedes escribir o corregir el texto manualmente.';
      }
    } catch {
      stream?.getTracks().forEach(track => track.stop());
      capture = null;
      message.textContent = 'No pudimos usar el micrófono. Revisa el permiso o escribe tu propuesta.';
    } finally {
      control.disabled = false;
    }
  }

  app.addEventListener('click', async event => {
    const control = event.target.closest('button[data-reto-card], [data-reto-stage], [data-reto-reset], [data-retos-work], ' +
      '[data-retos-allocate], [data-retos-open-contribution], [data-reto-record], [data-reto-play], [data-reto-approve], [data-reto-reject], ' +
      '[data-reto-add-action], [data-reto-remove-action], [data-reto-pdf]');
    if (!control || !data || writing) return;
    if (control.matches('[data-reto-pdf]')) {
      if (!allCommitted()) return;
      control.disabled = true;
      try {
        const report = pdfReport();
        const module = new URL('./informe.js', import.meta.url);
        module.search = new URL(import.meta.url).search;
        const { saveRetosPdf } = await import(module);
        await saveRetosPdf(report);
      } catch {
        notify('No pudimos descargar el PDF. Intenta de nuevo.', true);
      } finally {
        control.disabled = false;
      }
      return;
    }
    if (control.matches('[data-reto-add-action], [data-reto-remove-action]')) {
      const editor = control.closest('[data-reto-form="goal"]');
      const draft = goalFields(new FormData(editor));
      const add = control.matches('[data-reto-add-action]');
      const index = add ? draft.actions.length : Number(control.dataset.retoRemoveAction);
      if (add && draft.actions.length < 100) draft.actions.push({ ...emptyAction });
      if (!add && draft.actions.length > 1) draft.actions.splice(index, 1);
      setDraft('goal', draft);
      editor.querySelector('[data-reto-execution]').innerHTML = executionFields(draft.actions, draft.deadline);
      editor.querySelector('[data-reto-add-action]').disabled = draft.actions.length >= 100;
      editor.querySelectorAll('[name="execution"]')[Math.min(index, draft.actions.length - 1)]?.focus();
      return;
    }
    if (control.matches('[data-reto-reject]')) {
      save({ kind: 'verify', request: control.dataset.retoReject, member: 'reject' }, control);
      return;
    }
    if (control.matches('[data-reto-approve]')) {
      const requestId = control.dataset.retoApprove;
      approvalRequest = approvalRequest === requestId ? null : requestId;
      approvalMember = '';
      const panel = root().querySelector('[data-reto-access-panel]');
      panel.innerHTML = accessPanel();
      (panel.querySelector('select') || panel.querySelector('[data-reto-approve="' + requestId + '"]'))?.focus();
      return;
    }
    if (control.matches('[data-reto-stage]')) {
      const selected = control.dataset.retoStage === 'live' ? null : Number(control.dataset.retoStage);
      if (isCoach()) coachStage = selected;
      else {
        if (capture) { notify('Detén la grabación antes de cambiar de pantalla.', true); return; }
        if (selected !== null && (selected < 1 || selected >= activeStage())) return;
        memberStage = selected;
      }
      render();
      const active = root().querySelector('[data-reto-stage][aria-current], .reto-steps [aria-current] button');
      (active || root().querySelector('.reto-header h2'))?.focus();
      return;
    }
    if (control.matches('[data-reto-record]')) { await recordAudio(control); return; }
    if (control.matches('[data-reto-play]')) {
      try {
        const query = new URLSearchParams({ audio: control.dataset.audioArea, autor: control.dataset.retoPlay });
        const { audio } = await request('/room-retos?' + query);
        const player = document.createElement('audio');
        player.controls = true;
        player.src = audio;
        control.nextElementSibling.replaceChildren(player);
        player.play().catch(() => {});
      } catch (error) { notify(error.message, true); }
      return;
    }
    if (control.matches('[data-retos-work], [data-retos-allocate], [data-retos-open-contribution]')) {
      if (capture) { notify('Detén la grabación antes de cambiar de pantalla.', true); return; }
      myCards = !control.matches('[data-retos-allocate]');
      render();
      root().querySelector(myCards ? '.reto-lead h3' : '[data-reto-pick]')?.focus();
      return;
    }
    if (control.matches('[data-reto-reset]')) {
      const message = '¿Reiniciar Retos de ' + data.team + '? Se borrarán el foco, las tarjetas, las propuestas y audios, la matriz, la meta, los compromisos y los avances. El equipo conservará su código.';
      if (window.confirm(message)) save({ kind: 'reset' }, control);
      return;
    }
    area = Number(control.dataset.retoCard);
    root().querySelector('#reto-card-editor').innerHTML = cardEditor(area);
    markCards();
    root().querySelector('#reto-card-title-' + area).focus();
  });

  return {
    async mount(room, wheel, initial) {
      const target = root();
      if (!target) return;
      target.retosRoom = room;
      target.retosWheel = target.querySelector('[data-reto-wheel]');
      target.retosWheel.hidden = false;
      target.retosWheel.innerHTML = wheel;
      if (initial) {
        data = initial;
        if (initial.plan && initial.plan.round !== draftRound) {
          draftRound = initial.plan.round;
          drafts = {};
          storeDrafts();
        }
      }
      if (data) render();
      if (!initial) await refresh();
    },
    refresh,
  };
}

export function createPracticeWheel(factors) {
  return { factors, summary: [7, 6, 8, 5, 7, 8, 6, 9].map(current => ({ current, goal: 10 })) };
}

export function createPracticeRetosRequest(factors) {
  const member = { id: 'coach', name: 'Coach en práctica', number: 1, canLeadFocus: true };
  const wheel = createPracticeWheel(factors);
  const plan = { round: 1, step: 1, focusMember: member.id, workMember: member.id };
  const cards = [];
  const commitments = [];
  const data = {
    team: 'Equipo de ejemplo', members: [member], own: { id: member.id, strengths: [0, 2, 7, 12, 20] },
    wheel, plan, cards, commitments, commitmentCount: 0, matrixNotes: [], archived: false,
  };
  return async (_path, method = 'GET', entry) => {
    if (method === 'GET') return structuredClone(data);
    const { kind, round, ...fields } = entry;
    const card = cards.find(row => row.area === fields.area);
    switch (kind) {
      case 'focus':
        Object.assign(plan, { focus: fields.focus, reason: fields.reason, step: 2 });
        break;
      case 'select':
        if (fields.selected && !card) cards.push({ area: fields.area, person: member.id });
        if (!fields.selected && card) cards.splice(cards.indexOf(card), 1);
        break;
      case 'idea':
        if (!card || !fields.idea?.trim()) throw new Error('Escribe una propuesta antes de continuar.');
        Object.assign(card, { idea: fields.idea.trim(), strength: fields.strength, contribution: fields.contribution });
        break;
      case 'action': {
        const selected = cards.find(row => member.id + ':' + row.area === fields.proposal);
        const chosenProposal = selected ? { name: member.name + ' · ' + member.number, area: selected.area } : null;
        Object.assign(plan, { action: fields.action, chosenProposal, step: 3 });
        break;
      }
      case 'work-member':
        plan.workMember = member.id;
        break;
      case 'matrix':
        plan.matrix = fields.notes;
        break;
      case 'goal':
        if (fields.actions.some(row => row.due > fields.deadline)) throw new Error('Las acciones deben quedar dentro del plazo de la meta.');
        plan.goal = { objective: fields.objective, indicator: fields.indicator, deadline: fields.deadline, date: fields.date,
          actions: fields.actions.map(row => ({ ...row, ownerName: member.name })) };
        plan.step = 4;
        break;
      case 'commitment':
        commitments[0] = { ...fields, person: member.id, buddyName: 'Mi coach', weeks: commitments[0]?.weeks ?? ['', '', ''] };
        data.commitmentCount = 1;
        plan.step = 5;
        break;
      case 'weeks':
        commitments[0].weeks = fields.weeks;
        break;
      default:
        throw new Error('Esta acción no está disponible en la exploración.');
    }
    return { saved: true };
  };
}
