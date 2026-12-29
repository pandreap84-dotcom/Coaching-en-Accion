import { codePattern, normalizeCode, formatCode, lifeToolRequest, setupCoachLifePanel } from './vida-panel.js';
import { coachingShowConfirmToast, coachingPdfLibrary, coachingCreatePdfWriter } from './coaching-ui.js';

const title = 'DAFO de vida';
const endpoint = '/api/life-dafo';
const participantPath = '/dafo-de-la-vida';
const coachPath = '/coach?herramienta=dafo-vida';
const call = (suffix, method, data) => lifeToolRequest(endpoint, suffix, method, data);
const stages = [
  ['tema', 'Tema'], ['matriz', 'Matriz'], ['cruce', 'Cruce'], ['acuerdo', 'Acuerdo'],
];
const quadrants = {
  F: ['Fortalezas', '¿Qué recurso personal ya te ayuda?'],
  O: ['Oportunidades', '¿Qué apoyo o posibilidad tienes disponible?'],
  D: ['Debilidades', '¿Qué hábito o habilidad quieres desarrollar?'],
  A: ['Amenazas', '¿Qué circunstancia externa puede dificultarte el avance?'],
};
const prompts = {
  FO: '¿Cómo puedes usar esta fortaleza para aprovechar la oportunidad?',
  FA: '¿Cómo puedes usar esta fortaleza para reducir el efecto de la amenaza?',
  DO: '¿Cómo puede ayudarte la oportunidad a desarrollar lo que te hace falta?',
  DA: '¿Qué ajuste pequeño te ayudaría a reducir el riesgo que genera esta combinación?',
};
const planLabels = {
  action: 'Primer paso', owner: 'Quién lo hará', date: 'Cuándo', evidence: 'Cómo revisarás el avance',
};
const maxCards = 80;
const empty = () => ({
  topic: '', cards: [], picked: { own: null, outside: null },
  plan: { action: '', owner: '', date: '', evidence: '' },
});
const side = kind => ['F', 'D'].includes(kind) ? 'own' : 'outside';
const selection = payload => ['own', 'outside'].map(key => payload.cards.find(card => card.id === payload.picked[key]));
const crossQuestion = payload => {
  const [own, outside] = selection(payload);
  return own && outside ? prompts[own.kind + outside.kind] : '';
};
const dateFormat = new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeZone: 'UTC' });
const displayDate = value => {
  const parsed = new Date(value + 'T12:00:00Z');
  return Number.isFinite(parsed.getTime()) ? dateFormat.format(parsed) : '';
};
const errorBox = '<p class="inline-error" role="alert" hidden></p>';

async function downloadLifeDafoPdf({ name = '', label = 'DAFO de vida', payload }) {
  const Pdf = await coachingPdfLibrary();
  const w = coachingCreatePdfWriter(Pdf, 'Coaching de Vida · DAFO Personal');
  const cards = Array.isArray(payload?.cards) ? payload.cards : [];
  const picked = selection(payload || empty()).filter(Boolean);
  w.coverHeader({
    title: 'Informe de DAFO Personal',
    subtitle: 'Síntesis de los cuatro cuadrantes, cruce estratégico y acuerdo de sesión.',
    metaPairs: [
      ['Participante', name || '—'],
      ['Sesión', label || 'DAFO de vida'],
      ['Tema trabajado', payload?.topic || '—'],
      ['Fecha de descarga', new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium' }).format(new Date())],
    ],
    kpis: [
      { label: 'Total tarjetas', value: String(cards.length), note: '4 cuadrantes DAFO', accent: w.colors.green },
      { label: 'Cruce elegido', value: picked.map(c => c.kind).join(' + ') || '—', note: 'Interno + Externo', accent: w.colors.goldDark },
    ],
  });
  w.sectionHeader('1', 'Matriz DAFO (4 Cuadrantes)', 'Factores internos y externos identificados en la sesión.');
  const tones = { F: w.colors.green, O: w.colors.greenMid, D: w.colors.goldDark, A: [143, 29, 29] };
  for (const [kind, [qLabel]] of Object.entries(quadrants)) {
    const items = cards.filter(c => c.kind === kind).map(c => ({ value: '- ' + c.text }));
    w.drawCard({
      title: qLabel,
      badge: kind,
      accent: tones[kind] || w.colors.green,
      fill: w.colors.paper,
      lines: items.length ? items : [{ value: 'Sin tarjetas registradas en este cuadrante.' }],
    });
  }
  w.sectionHeader('2', 'Cruce Estratégico y Acuerdo', 'Combinación seleccionada y compromiso concreto.');
  w.drawCard({
    title: 'Cruce elegido',
    badge: picked.map(c => c.kind).join('+') || 'Cruce',
    accent: w.colors.gold,
    fill: w.colors.sand,
    lines: [
      ...picked.map(c => ({ label: quadrants[c.kind][0], value: c.text })),
      { label: 'Pregunta de reflexión', value: crossQuestion(payload || empty()) || '—' },
    ],
  });
  w.drawTable(
    ['Elemento del acuerdo', 'Compromiso'],
    Object.entries(planLabels).map(([k, lbl]) => [lbl, (k === 'date' ? displayDate(payload?.plan?.[k]) : payload?.plan?.[k]) || '—']),
    [52, w.contentWidth - 52],
    ['left', 'left']
  );
  const slug = (name || label || 'dafo-vida').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  w.finish('Paola Andrea Peña · DAFO de Vida').save((slug || 'dafo-vida') + '-dafo-vida.pdf');
}

function planRows(payload, html) {
  return Object.entries(planLabels).map(([key, label]) => {
    const value = payload.plan[key];
    return '<div><dt>' + label + '</dt><dd>' + html((key === 'date' ? displayDate(value) : value) || '—') + '</dd></div>';
  }).join('');
}

function pairCards(payload, html) {
  return selection(payload).filter(Boolean).map(card =>
    '<li class="dafo-note" data-tone="' + card.kind + '"><strong>' + quadrants[card.kind][0] + '</strong>' +
    '<span>' + html(card.text) + '</span></li>').join('');
}

function resultMarkup(payload, html) {
  const matrix = Object.entries(quadrants).map(([kind, [label]]) => {
    const notes = payload.cards.filter(card => card.kind === kind);
    return '<section class="dafo-quadrant" data-tone="' + kind + '"><h3>' + label + '</h3>' +
      (notes.length ? '<ul>' + notes.map(card => '<li>' + html(card.text) + '</li>').join('') + '</ul>' : '<p>—</p>') + '</section>';
  }).join('');
  return '<p class="dafo-result-topic"><strong>Tema de la sesión</strong> · ' + html(payload.topic || '—') + '</p>' +
    '<div class="dafo-grid">' + matrix + '</div>' +
    '<section class="panel stacked"><h3>Cruce elegido</h3><ul class="dafo-notes">' + pairCards(payload, html) + '</ul>' +
    '<p>' + (crossQuestion(payload) || 'Aquí aparecerán las dos tarjetas seleccionadas en el cruce.') + '</p></section>' +
    '<section class="panel stacked"><h3>Acuerdo de sesión</h3><dl class="dafo-summary">' + planRows(payload, html) + '</dl></section>';
}

export function setupLifeDafo(root, { html, practice = false }) {
  let payload = empty();
  let name = '';
  let active = practice ? 'tema' : 'access';
  let completed = false;
  let code = '';
  let key = '';
  let revision = 0;
  let serial = 0;
  let editingId = null;
  let dragId = null;
  let unsaved = false;
  let sending = false;
  const cardInputs = {};

  root.classList.add('life-dafo');
  root.innerHTML = '<nav class="tabs dafo-stages" aria-label="Etapas del DAFO"></nav>' +
    '<p class="muted dafo-topic" hidden></p><div class="dafo-page"></div>' +
    '<div class="actions dafo-actions"></div><p class="dafo-status" role="status"></p>' +
    '<dialog class="dafo-editor" aria-labelledby="dafo-edit-title"><form data-dafo-edit>' +
    '<h2 id="dafo-edit-title">Editar tarjeta</h2><label class="field">Idea<textarea name="idea" maxlength="180" required></textarea></label>' +
    '<label class="field">Cuadrante<select name="kind">' +
    Object.entries(quadrants).map(([kind,[label]]) => '<option value="' + kind + '">' + label + '</option>').join('') +
    '</select></label><div class="actions"><button type="submit" class="button primary">Guardar tarjeta</button>' +
    '<button type="button" class="button" data-close-editor>Cancelar</button>' +
    '<button type="button" class="button" data-remove-card>Eliminar tarjeta</button></div></form></dialog>';

  const nav = root.querySelector('.dafo-stages');
  const topicBar = root.querySelector('.dafo-topic');
  const page = root.querySelector('.dafo-page');
  const actions = root.querySelector('.dafo-actions');
  const status = root.querySelector('.dafo-status');
  const dialog = root.querySelector('dialog');
  const find = id => payload.cards.find(card => card.id === id);
  const stepButton = (stage, label, primary = false) =>
    '<button type="button" class="button' + (primary ? ' primary' : '') + '" data-dafo-stage="' + stage + '">' + label + '</button>';

  function feedback(message = '', error = false) {
    if (status.textContent !== message) status.textContent = message;
    status.classList.toggle('inline-error', error);
  }

  function changed() {
    if (practice) return;
    unsaved = true;
    feedback('Hay cambios por guardar.');
  }

  function access() {
    const parameter = new URLSearchParams(location.search).get('codigo') || '';
    const invited = !practice && codePattern.test(normalizeCode(parameter)) ? formatCode(normalizeCode(parameter)) : '';
    return '<section class="panel flow-panel"><h2 tabindex="-1">Entra con tu código</h2>' +
      '<p>Usa el código que te compartió tu coach.</p><form data-dafo-access' + (practice ? ' novalidate' : '') + '>' +
      '<label class="field">Código de la sesión<input name="code" maxlength="40" autocomplete="off" autocapitalize="characters" required value="' +
      html(invited) + '"></label>' + errorBox + '<button class="button primary" type="submit">Entrar al DAFO</button></form></section>';
  }

  function topic() {
    return '<section class="panel flow-panel"><h2 tabindex="-1">El tema de hoy</h2>' +
      '<label class="field">Tu nombre<input id="dafo-name" maxlength="100" autocomplete="name" value="' + html(name) + '"></label>' +
      '<label class="field">¿Qué situación de tu vida quieres trabajar hoy?<textarea id="dafo-topic" maxlength="200" rows="3">' +
      html(payload.topic) + '</textarea></label><div class="actions">' + stepButton('matriz', 'Abrir matriz', true) + '</div></section>';
  }

  function quadrant(kind, label, prompt) {
    const notes = payload.cards.filter(card => card.kind === kind);
    return '<section class="dafo-quadrant" aria-labelledby="dafo-title-' + kind + '" data-tone="' + kind + '" data-dafo-drop="' + kind + '">' +
      '<h3 id="dafo-title-' + kind + '"><span aria-hidden="true">' + kind + '</span>' + label + '</h3><p>' + prompt + '</p>' +
      '<ul class="dafo-notes">' + notes.map(card =>
        '<li class="dafo-note" draggable="true" data-dafo-card="' + card.id + '"><span>' + html(card.text) + '</span>' +
        '<button type="button" class="dafo-edit-link" data-edit-card="' + card.id + '" aria-label="Editar tarjeta de ' +
        label + ': ' + html(card.text) + '">Editar</button></li>').join('') + '</ul>' +
      '<form class="dafo-note-form" data-add-card="' + kind + '"><label class="sr-only" for="dafo-note-' + kind + '">Nueva tarjeta de ' +
      label + '</label><input id="dafo-note-' + kind + '" name="idea" maxlength="180" placeholder="Escribe una idea" required value="' +
      html(cardInputs[kind] || '') + '"><button class="button" type="submit" aria-label="Añadir tarjeta a ' + label + '">Añadir</button></form></section>';
  }

  function matrix() {
    return '<div class="dafo-heading"><div><h2 tabindex="-1">Tu matriz DAFO</h2>' +
      '<p class="muted">Escribe una idea por tarjeta. Puedes arrastrarla a otro cuadrante o moverla desde «Editar».</p></div>' +
      stepButton('cruce', 'Cruzar tarjetas', true) + '</div><div class="dafo-grid">' +
      '<p class="dafo-column">Factores internos</p><p class="dafo-column">Factores externos</p>' +
      Object.entries(quadrants).map(([kind,[label,prompt]]) => quadrant(kind,label,prompt)).join('') + '</div>';
  }

  function choices(group, label) {
    const cards = payload.cards.filter(card => side(card.kind) === group);
    return '<section class="panel"><h3>' + label + '</h3>' +
      (cards.length ? '<div class="dafo-picks">' + cards.map(card =>
        '<button type="button" class="dafo-pick" data-tone="' + card.kind + '" data-pick-card="' + card.id +
        '" aria-pressed="' + (payload.picked[group] === card.id) + '"><strong>' + quadrants[card.kind][0] + '</strong>' +
        html(card.text) + '</button>').join('') + '</div>' :
        '<p class="muted">Añade una tarjeta de este tipo en la matriz para elegirla aquí.</p>') + '</section>';
  }

  function cross() {
    return '<div class="dafo-heading"><div><h2 tabindex="-1">Cruza dos tarjetas</h2><p class="muted">Elige un factor propio y uno del entorno.</p></div></div>' +
      '<div class="dafo-grid">' + choices('own', 'Un factor interno') + choices('outside', 'Un factor externo') + '</div>' +
      '<section class="panel stacked dafo-question"><h3>Pregunta para conversar</h3><p id="dafo-question" aria-live="polite">' +
      (crossQuestion(payload) || 'La pregunta aparecerá al seleccionar las dos tarjetas.') + '</p></section>' +
      '<div class="actions">' + stepButton('matriz', 'Volver a la matriz') + stepButton('acuerdo', 'Preparar acuerdo', true) + '</div>';
  }

  function agreement() {
    const { plan } = payload;
    return '<div class="dafo-heading"><div><h2 tabindex="-1">Mi acuerdo de sesión</h2><p class="muted">Define un paso que puedas revisar con tu coach.</p></div></div>' +
      '<div class="dafo-grid"><section class="panel"><h3>Preparar el acuerdo</h3>' +
      '<label class="field">' + planLabels.action + '<textarea data-plan="action" maxlength="500" rows="3">' + html(plan.action) + '</textarea></label>' +
      '<label class="field">' + planLabels.owner + '<input data-plan="owner" maxlength="100" value="' + html(plan.owner) + '"></label>' +
      '<label class="field">' + planLabels.date + '<input data-plan="date" type="date" value="' + html(plan.date) + '"></label>' +
      '<label class="field">' + planLabels.evidence + '<textarea data-plan="evidence" maxlength="500" rows="3">' + html(plan.evidence) + '</textarea></label></section>' +
      '<section class="panel"><h3>Vista del acuerdo</h3><ul class="dafo-notes">' + pairCards(payload, html) + '</ul><p class="muted">' +
      crossQuestion(payload) + '</p><dl class="dafo-summary" id="dafo-plan-preview">' + planRows(payload, html) + '</dl></section></div>' +
      '<div class="actions">' + stepButton('cruce', 'Volver al cruce') +
      '<button type="button" class="button primary" data-dafo-send>Enviar resultado al coach</button></div>';
  }

  function closing() {
    return '<section class="dafo-result"><h2 tabindex="-1">Resultado del DAFO</h2>' +
      (completed ? '<p class="muted">Tu resultado está disponible para el coach.</p>' : '') +
      resultMarkup(payload, html) + '<div class="actions">' +
      '<button type="button" class="button primary" data-dafo-pdf>Descargar PDF</button>' +
      '<button type="button" class="button" data-dafo-print>Imprimir resumen</button></div></section>';
  }

  function render(focus = true) {
    const editing = active !== 'access' && !completed;
    const visibleStages = practice ? [['access', 'Acceso'], ...stages, ['closing', 'Resultado']] : editing ? stages : [];
    nav.hidden = visibleStages.length === 0;
    nav.innerHTML = visibleStages.map(([id,label]) => '<button type="button" class="tab' +
      (active === id ? ' active" aria-current="step' : '') + '" data-dafo-stage="' + id + '">' + label + '</button>').join('');
    topicBar.hidden = !editing || ['tema', 'closing'].includes(active);
    topicBar.textContent = 'Tema de la sesión · ' + (payload.topic.trim() || 'Por definir');
    page.innerHTML = { access, tema: topic, matriz: matrix, cruce: cross, acuerdo: agreement, closing }[active]();
    actions.innerHTML = editing && active !== 'closing' ?
      '<button type="button" class="button" data-dafo-draft>Guardar borrador</button>' : '';
    if (focus) page.querySelector('h2')?.focus({ preventScroll: true });
  }

  function go(stage) {
    if (sending || completed) return;
    if (stage !== active && !practice) changed();
    active = stage;
    render();
  }

  function move(card, kind) {
    const oldGroup = side(card.kind);
    if (oldGroup !== side(kind) && payload.picked[oldGroup] === card.id) payload.picked[oldGroup] = null;
    card.kind = kind;
  }

  function focusCard(id) {
    page.querySelector('[data-edit-card="' + id + '"]')?.focus();
  }

  async function run(control, operation, errorTarget = null) {
    if (sending) return;
    sending = true;
    root.setAttribute('aria-busy', 'true');
    root.inert = true;
    if (errorTarget) errorTarget.hidden = true;
    feedback();
    try {
      await operation();
    } catch (error) {
      const message = error.message || 'No pudimos completar la solicitud.';
      if (errorTarget) {
        errorTarget.textContent = message;
        errorTarget.hidden = false;
      } else {
        feedback(message + ' Tus respuestas siguen en esta pestaña.', true);
      }
    } finally {
      sending = false;
      root.inert = false;
      root.removeAttribute('aria-busy');
      (control?.isConnected ? control : page.querySelector('h2'))?.focus({ preventScroll: true });
    }
  }

  async function enter(form, control) {
    const proposed = normalizeCode(form.elements.code.value);
    const issue = form.querySelector('[role="alert"]');
    if (!codePattern.test(proposed)) {
      issue.textContent = 'Ingresa el código de 24 caracteres que te compartió tu coach.';
      issue.hidden = false;
      form.elements.code.focus();
      return;
    }
    await run(control, async () => {
      const storageKey = 'vida-dafo-participante-' + proposed;
      let browserKey;
      try {
        browserKey = localStorage.getItem(storageKey) || crypto.randomUUID().replaceAll('-', '');
        localStorage.setItem(storageKey, browserKey);
      } catch {
        throw new Error('Habilita el almacenamiento del navegador para poder retomar tu sesión.');
      }
      const response = await call('-access', 'POST', { code: proposed, key: browserKey });
      code = proposed;
      key = browserKey;
      revision = response.revision;
      completed = Boolean(response.submittedAt);
      name = response.name;
      payload = response.payload || empty();
      serial = Math.max(0, ...payload.cards.map(card => card.id));
      active = completed ? 'closing' : stages.some(([id]) => id === response.stage) ? response.stage : 'tema';
      history.replaceState(null, '', participantPath + '?codigo=' + encodeURIComponent(code));
      render(false);
    }, issue);
  }

  function save(final, control) {
    if (practice) {
      if (final) go('closing');
      else feedback('Borrador de exploración disponible en esta pantalla.');
      return;
    }
    const missing = final && [
      [name.trim(), 'tema', 'Escribe tu nombre para enviar el resultado.'],
      [payload.topic.trim(), 'tema', 'Define el tema de la sesión.'],
      [crossQuestion(payload), 'cruce', 'Elige un factor interno y uno externo.'],
      [payload.plan.action.trim(), 'acuerdo', 'Escribe el primer paso para completar tu acuerdo.'],
    ].find(([value]) => !value);
    if (missing) {
      go(missing[1]);
      feedback(missing[2], true);
      return;
    }
    run(control, async () => {
      const receipt = await call(final ? '-submit' : '-progress', final ? 'POST' : 'PUT', {
        code, key, name, payload, revision, stage: final ? 'closing' : active,
      });
      revision = receipt.revision;
      unsaved = false;
      if (final) {
        completed = true;
        active = 'closing';
        render(false);
        feedback('Resultado enviado al coach.');
        coachingShowConfirmToast({ title: 'Se envió con éxito', message: 'Tu DAFO personal ya está disponible para tu coach.', variant: 'sent' });
      } else {
        feedback('Borrador guardado. Puedes retomarlo desde tu enlace en este navegador.');
        coachingShowConfirmToast({ title: 'Guardado con éxito', message: 'Borrador del DAFO guardado correctamente.' });
      }
    });
  }

  root.addEventListener('click', event => {
    if (sending) return;
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.dafoStage) { go(button.dataset.dafoStage); return; }
    if (button.dataset.editCard) {
      const card = find(Number(button.dataset.editCard));
      editingId = card.id;
      dialog.querySelector('[name="idea"]').value = card.text;
      dialog.querySelector('[name="kind"]').value = card.kind;
      dialog.showModal();
      return;
    }
    if (button.dataset.pickCard) {
      const card = find(Number(button.dataset.pickCard));
      const group = side(card.kind);
      payload.picked[group] = payload.picked[group] === card.id ? null : card.id;
      page.querySelectorAll('[data-pick-card]').forEach(candidate => candidate.setAttribute('aria-pressed',
        String(Object.values(payload.picked).includes(Number(candidate.dataset.pickCard)))));
      page.querySelector('#dafo-question').textContent = crossQuestion(payload) || 'La pregunta aparecerá al seleccionar las dos tarjetas.';
      changed();
      return;
    }
    if (button.hasAttribute('data-close-editor')) dialog.close();
    if (button.hasAttribute('data-remove-card')) {
      const index = payload.cards.findIndex(card => card.id === editingId);
      const [card] = payload.cards.splice(index, 1);
      const group = side(card.kind);
      if (payload.picked[group] === card.id) payload.picked[group] = null;
      dialog.close();
      changed();
      render(false);
      page.querySelector('#dafo-note-' + card.kind).focus();
    }
    if (button.hasAttribute('data-dafo-draft')) save(false, button);
    if (button.hasAttribute('data-dafo-send')) save(true, button);
    if (button.hasAttribute('data-dafo-pdf')) {
      button.disabled = true;
      downloadLifeDafoPdf({ name, payload }).finally(() => { button.disabled = false; });
    }
    if (button.hasAttribute('data-dafo-print')) window.print();
  });

  root.addEventListener('input', event => {
    const field = event.target;
    if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement)) return;
    field.setCustomValidity('');
    if (field.id === 'dafo-name') { name = field.value; changed(); }
    if (field.id === 'dafo-topic') { payload.topic = field.value; changed(); }
    if (field.dataset.plan) {
      payload.plan[field.dataset.plan] = field.value;
      page.querySelector('#dafo-plan-preview').innerHTML = planRows(payload, html);
      changed();
    }
    const noteKind = field.form?.dataset.addCard;
    if (noteKind) cardInputs[noteKind] = field.value;
  });

  root.addEventListener('submit', event => {
    event.preventDefault();
    const form = event.target;
    if (sending) return;
    if (form.hasAttribute('data-dafo-access')) {
      if (practice) go('tema');
      else enter(form, event.submitter);
      return;
    }
    const kind = form.dataset.addCard;
    const editing = form.hasAttribute('data-dafo-edit');
    if (!kind && !editing) return;
    const field = form.elements.idea;
    const idea = field.value.trim();
    if (!idea) { field.setCustomValidity('Escribe una idea para la tarjeta.'); field.reportValidity(); return; }
    if (kind) {
      if (payload.cards.length >= maxCards) { feedback('La matriz admite hasta ' + maxCards + ' tarjetas.', true); return; }
      payload.cards.push({ id: ++serial, kind, text: idea });
      cardInputs[kind] = '';
    } else {
      const card = find(editingId);
      card.text = idea;
      move(card, form.elements.kind.value);
      dialog.close();
    }
    changed();
    render(false);
    if (kind) page.querySelector('#dafo-note-' + kind).focus();
    else focusCard(editingId);
  });

  page.addEventListener('dragstart', event => {
    const card = event.target.closest('[data-dafo-card]');
    if (!card || sending) return;
    dragId = Number(card.dataset.dafoCard);
    event.dataTransfer.setData('text/plain', String(dragId));
    event.dataTransfer.effectAllowed = 'move';
  });
  page.addEventListener('dragover', event => {
    const area = event.target.closest('[data-dafo-drop]');
    if (!area || !dragId) return;
    event.preventDefault();
    area.classList.add('dafo-over');
    event.dataTransfer.dropEffect = 'move';
  });
  page.addEventListener('dragleave', event => {
    const area = event.target.closest('[data-dafo-drop]');
    if (area && !area.contains(event.relatedTarget)) area.classList.remove('dafo-over');
  });
  page.addEventListener('drop', event => {
    const area = event.target.closest('[data-dafo-drop]');
    const card = find(dragId);
    if (!area || !card) return;
    event.preventDefault();
    move(card, area.dataset.dafoDrop);
    dragId = null;
    changed();
    render(false);
  });
  page.addEventListener('dragend', () => {
    dragId = null;
    page.querySelectorAll('.dafo-over').forEach(area => area.classList.remove('dafo-over'));
  });

  if (!practice) window.addEventListener('beforeunload', event => {
    if (unsaved) { event.preventDefault(); event.returnValue = ''; }
  });

  render(false);
  const inviteForm = root.querySelector('[data-dafo-access]');
  if (!practice && inviteForm?.elements.code.value) {
    inviteForm.requestSubmit(inviteForm.querySelector('button[type="submit"]'));
  }
}

export function setupCoachLifeDafo(root, { html }) {
  let latestResult = null;
  root.classList.add('life-dafo');
  root.addEventListener('click', async event => {
    if (event.target.closest('[data-dafo-print]')) window.print();
    const pdfBtn = event.target.closest('[data-dafo-coach-pdf]');
    if (pdfBtn && latestResult) {
      pdfBtn.disabled = true;
      try { await downloadLifeDafoPdf({ name: latestResult.name, label: latestResult.label, payload: latestResult.payload }); }
      finally { pdfBtn.disabled = false; }
    }
  });
  return setupCoachLifePanel(root, {
    html, call, title, participantPath, coachPath,
    resultView(result, back) {
      latestResult = result;
      return '<div class="panel dafo-result"><h2>' + html(result.label) + '</h2>' +
        (result.submittedAt && result.payload ? '<p class="muted">Resultado de ' + html(result.name) + '</p>' +
          resultMarkup(result.payload, html) +
          '<div class="actions"><button type="button" class="button primary" data-dafo-coach-pdf>Descargar PDF</button><button type="button" class="button" data-dafo-print>Imprimir resumen</button></div>' :
          '<p>El resultado estará disponible cuando el participante lo envíe.</p>') + back + '</div>';
    },
  });
}
