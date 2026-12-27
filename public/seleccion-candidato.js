// Página pública del candidato para el Test DISC de procesos de selección.
// Módulo reconstruido: el original no se recuperó. Conserva las respuestas solo en memoria.
import { discBlocks, discEdition } from './disc-model.js';

const candidateRoot = document.querySelector('#selection-candidate');
const candidateCleanCode = value => String(value ?? '').replace(/[-\s]/g, '').toLowerCase();
const candidateCodePattern = /^[a-f0-9]{16}$/;
const candidateGroupedCode = code => candidateCleanCode(code).toUpperCase().replace(/(.{4})(?=.)/g, '$1-');
const candidateDisplayCode = value => candidateCodePattern.test(candidateCleanCode(value)) ?
  candidateGroupedCode(value) : String(value ?? '').replace(/[-\s]/g, '').toUpperCase();
const candidateHtml = value => String(value ?? '').replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[character]));
const candidateSteps = ['Me considero más', 'Me considero menos', 'Revisión'];
const emptyAnswers = () => discBlocks.map(block => Array(block.groups.length).fill(null));

const state = {
  code: '',
  name: '',
  processName: '',
  answers: emptyAnswers(),
  view: 'access',
  block: 0,
  checking: false,
  busy: false,
  message: '',
  error: false,
};

async function candidateRequest(path, payload) {
  const response = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'No se pudo completar la solicitud.');
  return data;
}

function candidateHeader() {
  return '<header class="sel-candidate-header"><a class="brand" href="/">' +
    '<span class="mark" aria-hidden="true"><span></span></span> Herramientas de Coaching</a></header>';
}

function statusHtml() {
  return '<p class="sel-status' + (state.error ? ' error' : '') + '" data-cand-status role="status" aria-live="polite">' +
    candidateHtml(state.message) + '</p>';
}

function updateStatus() {
  const status = candidateRoot?.querySelector('[data-cand-status]');
  if (!status) return;
  status.textContent = state.message || '';
  status.classList.toggle('error', Boolean(state.error));
}

function stepOffset(blockIndex) {
  return discBlocks.slice(0, blockIndex).reduce((total, block) => total + block.groups.length, 0);
}

function blockComplete(blockIndex) {
  return discBlocks[blockIndex].groups.every((options, groupIndex) => {
    const answer = state.answers[blockIndex]?.[groupIndex];
    return Number.isInteger(answer) && answer >= 0 && answer < options.length;
  });
}

function selStepper() {
  const activeIndex = state.view === 'review' || state.view === 'done' ? 2 : state.block;
  return '<ol class="sel-steps" aria-label="Etapas del cuestionario">' +
    candidateSteps.map((label, index) => '<li' + (index === activeIndex ? ' class="active" aria-current="step"' : '') + '>' +
      '<span class="sel-step-number" aria-hidden="true">' + (index + 1) + '</span>' +
      '<span>' + candidateHtml(label) + '</span></li>').join('') + '</ol>';
}

function renderAccess() {
  if (state.checking) {
    return candidateHeader() +
      '<section class="panel sel-access">' +
      '<p class="sel-badge sel-badge-rebuilt">Módulo reconstruido · Selección DISC</p>' +
      '<h1 tabindex="-1">Cuestionario DISC de selección</h1>' +
      statusHtml() +
      '</section>';
  }
  return candidateHeader() +
    '<section class="panel sel-access">' +
    '<p class="sel-badge sel-badge-rebuilt">Módulo reconstruido · Selección DISC</p>' +
    '<h1 tabindex="-1">Cuestionario DISC de selección</h1>' +
    '<p>Ingresa el código individual que te compartió tu coach para responder el cuestionario.</p>' +
    '<form id="sel-candidate-access" novalidate>' +
    '<label class="field">Código de acceso' +
    '<input name="code" value="' + candidateHtml(candidateDisplayCode(state.code)) + '" maxlength="40" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX" required aria-describedby="sel-candidate-status">' +
    '</label>' + statusHtml() +
    '<div class="actions"><button class="button primary" type="submit">Entrar al cuestionario</button></div>' +
    '</form>' +
    '<p class="small muted">El código aparece en el enlace o mensaje que te compartió tu coach. Si no lo tienes, pídeselo.</p>' +
    '</section>';
}

function renderIntro() {
  return candidateHeader() +
    '<section class="panel sel-access">' +
    '<p class="sel-badge sel-badge-rebuilt">Módulo reconstruido · Selección DISC</p>' +
    '<h1 tabindex="-1">Hola, ' + candidateHtml(state.name) + '</h1>' +
    '<p>Tu coach te invitó a responder el cuestionario DISC de selección' +
    (state.processName ? ' del proceso «' + candidateHtml(state.processName) + '»' : '') + '.</p>' +
    '<div class="callout sel-intro-note">' +
    '<p>El cuestionario tiene 20 grupos de cuatro palabras, organizados en dos bloques de 10. En cada grupo elige <strong>una sola opción</strong>: la que mejor te describa.</p>' +
    '<p>No hay respuestas correctas o incorrectas. Responde según cómo te reconoces habitualmente, no como te gustaría ser.</p>' +
    '</div>' +
    '<p class="small muted">Tus respuestas se conservan solo en esta página mientras la tengas abierta. Si la recargas antes de enviar, deberás responder de nuevo. Al enviar recibirás una confirmación; el informe DISC lo revisará tu coach.</p>' +
    '<div class="actions"><button class="button primary" type="button" data-cand-start>Comenzar cuestionario</button>' +
    '<button class="button" type="button" data-cand-change-code>Usar otro código</button></div>' +
    '</section>';
}

function renderBlock() {
  const block = discBlocks[state.block];
  const answers = state.answers[state.block];
  const offset = stepOffset(state.block);
  const answered = answers.filter((value, groupIndex) => Number.isInteger(value) &&
    value >= 0 && value < block.groups[groupIndex].length).length;
  const last = state.block === discBlocks.length - 1;
  const groups = block.groups.map((options, groupIndex) => {
    const selected = answers[groupIndex];
    const name = 'sel-b' + state.block + '-g' + groupIndex;
    const number = offset + groupIndex + 1;
    return '<fieldset class="sel-group"' + (Number.isInteger(selected) ? ' data-answered' : '') +
      ' data-sel-group="' + state.block + '-' + groupIndex + '">' +
      '<legend>Grupo ' + number + '<span class="sel-group-hint"> · elige una opción</span></legend>' +
      '<div class="sel-options">' + options.map((option, optionIndex) =>
        '<label class="sel-option"><input type="radio" name="' + name + '" value="' + optionIndex + '"' +
        (selected === optionIndex ? ' checked' : '') + '><span>' + candidateHtml(option) + '</span></label>').join('') +
      '</div></fieldset>';
  }).join('');
  return candidateHeader() + selStepper() +
    '<section class="panel sel-questionnaire">' +
    '<p class="sel-badge sel-badge-rebuilt">Módulo reconstruido · Selección DISC</p>' +
    '<h1 tabindex="-1">' + candidateHtml(block.title) + '</h1>' +
    '<p>En cada grupo elige la palabra que mejor te describa. Puedes cambiar tu elección antes de avanzar.</p>' +
    '<p class="sel-progress" data-cand-progress role="status" aria-live="polite">' + answered + ' de ' +
    block.groups.length + ' respondidas en este bloque</p>' +
    '<form id="sel-candidate-block" novalidate>' + groups + statusHtml() +
    '<div class="actions">' +
    (state.block > 0 ? '<button class="button" type="button" data-cand-back>Atrás</button>' : '') +
    '<button class="button primary" type="submit">' + (last ? 'Revisar respuestas' :
      'Continuar a «' + candidateHtml(discBlocks[state.block + 1].title) + '»') + '</button>' +
    '</div></form></section>';
}

function renderReview() {
  const blocks = discBlocks.map((block, blockIndex) => {
    const offset = stepOffset(blockIndex);
    return '<section class="sel-review-block"><div class="sel-review-head"><h3>' + candidateHtml(block.title) + '</h3>' +
      '<button class="button" type="button" data-cand-edit-block="' + blockIndex + '">Corregir</button></div>' +
      '<ol class="sel-review-list">' + block.groups.map((options, groupIndex) => {
        const answer = state.answers[blockIndex]?.[groupIndex];
        const text = Number.isInteger(answer) && options[answer] ? options[answer] : 'Sin respuesta';
        return '<li><span class="sel-review-number">' + (offset + groupIndex + 1) + '</span><span>' +
          candidateHtml(text) + '</span></li>';
      }).join('') + '</ol></section>';
  }).join('');
  return candidateHeader() + selStepper() +
    '<section class="panel">' +
    '<p class="sel-badge sel-badge-rebuilt">Módulo reconstruido · Selección DISC</p>' +
    '<h1 tabindex="-1">Revisa tus respuestas</h1>' +
    '<p>Confirma tu nombre y revisa las 20 elecciones antes de enviar. Si algo no coincide, corrige el bloque correspondiente.</p>' +
    '<form id="sel-candidate-review" novalidate>' +
    '<label class="field">Nombre y apellidos' +
    '<input name="name" required maxlength="100" autocomplete="name" value="' + candidateHtml(state.name) + '"></label>' +
    '<p class="small muted">Así aparecerá tu nombre en el informe que revisará tu coach. Si es necesario, corrige la escritura.</p>' +
    '<div class="sel-review">' + blocks + '</div>' + statusHtml() +
    '<div class="actions"><button class="button primary" type="submit">Enviar evaluación</button></div>' +
    '</form></section>';
}

function renderDone() {
  return candidateHeader() +
    '<section class="panel sel-access sel-done">' +
    '<p class="sel-badge sel-badge-rebuilt">Módulo reconstruido · Selección DISC</p>' +
    '<h1 tabindex="-1">Tu evaluación fue recibida</h1>' +
    '<p>Gracias, ' + candidateHtml(state.name) + '. Tus respuestas quedaron registradas' +
    (state.processName ? ' en el proceso «' + candidateHtml(state.processName) + '»' : '') + '.</p>' +
    '<p>Tu coach revisará el informe DISC. Por tratarse de un proceso de selección, aquí no se muestran resultados.</p>' +
    '<p class="small muted">Ya puedes cerrar esta página.</p>' +
    '</section>';
}

function viewHtml() {
  if (state.view === 'intro') return renderIntro();
  if (state.view === 'block') return renderBlock();
  if (state.view === 'review') return renderReview();
  if (state.view === 'done') return renderDone();
  return renderAccess();
}

async function checkAccess(rawCode) {
  const code = candidateCleanCode(rawCode);
  if (!candidateCodePattern.test(code)) {
    state.code = String(rawCode ?? '').replace(/[-\s]/g, '').toUpperCase();
    state.checking = false;
    state.view = 'access';
    state.message = 'Escribe el código de 16 caracteres que te compartió tu coach.';
    state.error = true;
    render();
    candidateRoot.querySelector('input[name="code"]')?.focus();
    return;
  }
  state.code = code;
  state.checking = true;
  state.view = 'access';
  state.message = 'Comprobando código…';
  state.error = false;
  render();
  try {
    const data = await candidateRequest('/api/selection/access', { code });
    state.name = data.name || '';
    state.processName = data.process || '';
    state.answers = emptyAnswers();
    state.block = 0;
    state.view = 'intro';
    state.message = '';
    state.error = false;
    const url = new URL(location.href);
    url.searchParams.set('codigo', code);
    history.replaceState(null, '', url);
  } catch (error) {
    state.view = 'access';
    state.message = error.message;
    state.error = true;
  } finally {
    state.checking = false;
    render({ focus: true });
  }
}

function goToBlock(blockIndex) {
  state.block = Math.min(Math.max(blockIndex, 0), discBlocks.length - 1);
  state.view = 'block';
  state.message = '';
  state.error = false;
  render({ focus: true });
}

function bindAccess() {
  const form = candidateRoot.querySelector('#sel-candidate-access');
  form?.addEventListener('submit', event => {
    event.preventDefault();
    if (state.checking) return;
    checkAccess(form.elements.namedItem('code').value);
  });
}

function bindIntro() {
  candidateRoot.querySelector('[data-cand-start]')?.addEventListener('click', () => goToBlock(0));
  candidateRoot.querySelector('[data-cand-change-code]')?.addEventListener('click', () => {
    state.view = 'access';
    state.code = '';
    state.name = '';
    state.processName = '';
    state.answers = emptyAnswers();
    state.block = 0;
    state.message = '';
    state.error = false;
    const url = new URL(location.href);
    url.searchParams.delete('codigo');
    history.replaceState(null, '', url);
    render({ focus: true });
  });
}

function bindBlock() {
  const form = candidateRoot.querySelector('#sel-candidate-block');
  if (!form) return;
  form.addEventListener('change', event => {
    const input = event.target.closest('input[type="radio"]');
    if (!input) return;
    const fieldset = input.closest('[data-sel-group]');
    const [blockIndex, groupIndex] = (fieldset?.dataset.selGroup || '').split('-').map(Number);
    if (!Number.isInteger(blockIndex) || !Number.isInteger(groupIndex) || blockIndex !== state.block) return;
    state.answers[blockIndex][groupIndex] = Number(input.value);
    fieldset.dataset.answered = '';
    if (state.message) {
      state.message = '';
      state.error = false;
      updateStatus();
    }
    const answered = state.answers[blockIndex].filter((value, index) => Number.isInteger(value) &&
      value >= 0 && value < discBlocks[blockIndex].groups[index].length).length;
    const progress = form.querySelector('[data-cand-progress]');
    if (progress) progress.textContent = answered + ' de ' + discBlocks[blockIndex].groups.length + ' respondidas en este bloque';
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (state.busy) return;
    const block = discBlocks[state.block];
    const missing = state.answers[state.block].findIndex((value, groupIndex) => {
      return !Number.isInteger(value) || value < 0 || value >= block.groups[groupIndex].length;
    });
    if (missing >= 0) {
      state.message = 'Responde los ' + block.groups.length + ' grupos de este bloque antes de continuar.';
      state.error = true;
      updateStatus();
      const fieldset = form.querySelector('[data-sel-group="' + state.block + '-' + missing + '"]');
      fieldset?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      fieldset?.querySelector('input')?.focus({ preventScroll: true });
      return;
    }
    if (state.block < discBlocks.length - 1) {
      goToBlock(state.block + 1);
      return;
    }
    state.view = 'review';
    state.message = '';
    state.error = false;
    render({ focus: true });
  });
  form.querySelector('[data-cand-back]')?.addEventListener('click', () => goToBlock(state.block - 1));
}

function bindReview() {
  const form = candidateRoot.querySelector('#sel-candidate-review');
  if (!form) return;
  for (const button of candidateRoot.querySelectorAll('[data-cand-edit-block]')) {
    button.addEventListener('click', () => goToBlock(Number(button.dataset.candEditBlock)));
  }
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (state.busy) return;
    const nameInput = form.elements.namedItem('name');
    const name = nameInput.value.trim();
    if (!name) {
      state.message = 'Escribe tu nombre y apellidos antes de enviar.';
      state.error = true;
      updateStatus();
      nameInput.focus();
      return;
    }
    if (!discBlocks.every((_, blockIndex) => blockComplete(blockIndex))) {
      state.message = 'Faltan respuestas por completar. Corrige el bloque correspondiente antes de enviar.';
      state.error = true;
      updateStatus();
      return;
    }
    const buttons = [...form.querySelectorAll('button')];
    const submit = form.querySelector('button[type="submit"]');
    state.busy = true;
    state.error = false;
    state.message = 'Enviando tu evaluación…';
    for (const button of buttons) button.disabled = true;
    submit.textContent = 'Enviando…';
    updateStatus();
    try {
      await candidateRequest('/api/selection/apply', {
        code: state.code, name, answers: state.answers, edition: discEdition,
      });
      state.name = name;
      state.answers = emptyAnswers();
      state.block = 0;
      state.view = 'done';
      state.busy = false;
      state.message = '';
      state.error = false;
      render({ focus: true });
    } catch (error) {
      state.busy = false;
      state.message = error.message;
      state.error = true;
      for (const button of buttons) button.disabled = false;
      submit.textContent = 'Enviar evaluación';
      updateStatus();
    }
  });
}

function bindView() {
  if (state.view === 'access') bindAccess();
  else if (state.view === 'intro') bindIntro();
  else if (state.view === 'block') bindBlock();
  else if (state.view === 'review') bindReview();
}

function render({ focus = false } = {}) {
  if (!candidateRoot) return;
  candidateRoot.removeAttribute('aria-busy');
  candidateRoot.innerHTML = viewHtml();
  bindView();
  if (focus) {
    const heading = candidateRoot.querySelector('h1');
    if (heading) {
      heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
    }
    window.scrollTo(0, 0);
  }
}

const initialCode = new URLSearchParams(location.search).get('codigo') || '';
if (initialCode) {
  state.code = initialCode;
  checkAccess(initialCode);
} else {
  render();
}
