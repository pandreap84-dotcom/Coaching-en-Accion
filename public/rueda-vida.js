import { explorerStages } from './explorador.js';
import { codePattern, normalizeCode, formatCode, lifeToolRequest, setupCoachLifePanel } from './vida-panel.js';

const areas = [
  ['Salud y bienestar', 'Cómo te sientes con tu cuidado físico, tu descanso y tu energía.'],
  ['Familia', 'Cómo te sientes con los vínculos familiares que son importantes para ti.'],
  ['Relaciones y apoyo', 'La conexión y el apoyo que encuentras en tus relaciones cercanas.'],
  ['Trabajo o estudios', 'Cómo vives las actividades a las que dedicas tu tiempo y esfuerzo.'],
  ['Finanzas', 'Cómo te sientes con el manejo de tu dinero y tus compromisos actuales.'],
  ['Crecimiento personal', 'El espacio que das a aprender y desarrollar lo que te interesa.'],
  ['Ocio y disfrute', 'El tiempo que tienes para disfrutar, descansar o hacer algo por gusto.'],
  ['Propósito y valores', 'Cuánto se parecen tus decisiones cotidianas a lo que te importa.'],
];
const areaNames = areas.map(([name]) => name);
const endpoint = '/api/life-wheel';
const wheelPath = '/rueda-de-la-vida';
const coachPath = '/coach?herramienta=rueda-vida';
const call = (suffix, method, data) => lifeToolRequest(endpoint, suffix, method, data);

const startPayload = () => ({
  scores: Array(areas.length).fill(null), focus: null, reason: '', step: '', review: '',
});
const labelField = (label, control) => '<label class="field">' + label + control + '</label>';
const submitButton = label => '<button class="button primary" type="submit">' + label + '</button>';
const backButton = '<button type="button" class="button" data-life-back>Anterior</button>';
const errorBox = '<p class="inline-error" role="alert" hidden></p>';

function scoreTable(payload, html, editing = false) {
  return '<div class="score-wrap"><table class="rating-table life-wheel-scale"><thead><tr>' +
    '<th scope="col">Área de vida</th><th scope="col">Puntaje</th></tr></thead><tbody>' +
    areas.map(([name, description], index) => '<tr><th scope="row">' + name +
      (editing ? '<div class="small muted" id="life-area-' + index + '">' + description + '</div>' : '') + '</th><td>' +
      (editing ? '<input type="number" inputmode="numeric" name="score-' + index + '" min="1" max="10" step="1" required aria-label="' +
        name + '" aria-describedby="life-area-' + index + '" value="' + html(payload.scores[index] ?? '') + '">' :
        html(payload.scores[index] ?? '—')) + '</td></tr>').join('') + '</tbody></table></div>';
}

function summary(payload, html) {
  const items = [
    ['Área elegida', areaNames[payload.focus]], ['Por qué importa', payload.reason],
    ['Primer paso', payload.step], ['Cómo y cuándo lo voy a revisar', payload.review],
  ].filter(([, value]) => value);
  return scoreTable(payload, html) +
    (items.length ? '<dl class="life-wheel-result">' + items.map(([label, value]) =>
      '<dt>' + label + '</dt><dd>' + html(value) + '</dd>').join('') + '</dl>' : '');
}

function showError(form, error) {
  const box = form.querySelector('[role="alert"]');
  box.textContent = error.message || 'No pudimos completar la solicitud. Intenta de nuevo.';
  box.hidden = false;
}

export function setupLifeWheel(root, { practice = false, html, chart, chartPanel }) {
  let state = { name: '', payload: startPayload(), stage: 'rating', revision: 0 };
  let code = '';
  let key = '';
  let inFlight = false;
  let explore;

  function display(content, showChart = false, focus = true) {
    root.innerHTML = '<div class="' + (showChart ? 'layout' : '') + '"><section class="panel">' +
      content + '</section>' + (showChart ? chartPanel : '') + '</div>';
    if (practice) root.querySelectorAll('form').forEach(form => { form.noValidate = true; });
    if (showChart) chart(root, areaNames, state.payload.scores);
    if (focus) root.querySelector('h2')?.focus();
  }

  function showAccess() {
    const invited = normalizeCode(new URLSearchParams(location.search).get('codigo') || '');
    display('<h2 tabindex="-1">Entra con tu código</h2><p>Ingresa el código que te compartió tu coach.</p>' +
      '<form data-life-access>' + labelField('Código de la sesión',
        '<input name="code" maxlength="40" autocomplete="off" autocapitalize="characters" required value="' +
        html(codePattern.test(invited) ? formatCode(invited) : '') + '">') +
      errorBox + submitButton('Entrar a mi rueda') + '</form>', false, false);
  }

  function render(focus = true) {
    const { name, payload, stage } = state;
    if (stage === 'rating') {
      display('<h2 tabindex="-1">Califica tus áreas de vida</h2>' +
        '<p>Piensa en cómo estás hoy. Usa 1 para muy baja satisfacción y 10 para muy alta satisfacción.</p>' +
        '<form data-life-rating>' + labelField('Tu nombre',
          '<input name="name" maxlength="80" value="' + html(name) + '"' + (practice ? '' : ' required') + '>') +
        scoreTable(payload, html, true) + errorBox +
        '<div class="actions">' + submitButton('Ver mi rueda') + '</div></form>', true, focus);
      return;
    }
    if (stage === 'focus') {
      const text = (label, field, required = false) => labelField(label,
        '<textarea name="' + field + '" maxlength="2000"' + (required ? ' required' : '') + '>' + html(payload[field]) + '</textarea>');
      display('<h2 tabindex="-1">Elige un área para trabajar</h2>' +
        '<p>Mira tu rueda y elige el área a la que quieres dedicar atención en esta sesión.</p>' +
        scoreTable(payload, html) + '<form class="spaced" data-life-focus>' +
        labelField('Área prioritaria', '<select name="focus" required><option value="">Selecciona un área</option>' +
          areaNames.map((area, index) => '<option value="' + index + '"' +
            (index === payload.focus ? ' selected' : '') + '>' + area + '</option>').join('') + '</select>') +
        text('¿Por qué te importa esta área? (opcional)', 'reason') +
        text('¿Qué paso concreto vas a dar?', 'step', true) +
        text('¿Cuándo y cómo vas a revisar tu avance?', 'review', true) +
        (practice ? '' : '<p class="muted">Tu coach podrá consultar el resultado cuando lo envíes.</p>') + errorBox +
        '<div class="actions">' + backButton + submitButton(practice ? 'Finalizar exploración' : 'Enviar resultado al coach') + '</div></form>',
      true, focus);
      return;
    }
    display('<h2 tabindex="-1">Mi Rueda de la Vida</h2>' +
      '<p class="callout">' + (practice ? 'Aquí puedes revisar la rueda y el plan de acción.' : 'Resultado enviado al coach.') + '</p>' +
      summary(payload, html) + '<div class="actions">' +
      '<button type="button" class="button" data-life-print>Imprimir rueda</button>' + (practice ?
        '<button type="button" class="button primary" data-life-restart>Empezar otra exploración</button>' :
        '<a class="button" href="/coaching-de-vida">Volver a Coaching de Vida</a>') + '</div>', true, focus);
  }

  function readFocus(form) {
    const { focus, reason, step, review } = form.elements;
    Object.assign(state.payload, {
      focus: focus.value === '' ? null : Number(focus.value),
      reason: reason.value.trim(), step: step.value.trim(), review: review.value.trim(),
    });
  }

  async function move(stage) {
    if (!practice) {
      const final = stage === 'closing';
      const { name, payload, revision } = state;
      const receipt = await call(final ? '-submit' : '-progress', final ? 'POST' : 'PUT',
        { code, key, name, payload, revision, stage });
      state.revision = receipt.revision;
    }
    state.stage = stage;
    render();
  }

  async function run(form, control, action) {
    if (inFlight) return;
    inFlight = true;
    form.querySelector('[role="alert"]').hidden = true;
    for (const field of form.elements) field.disabled = true;
    try { await action(); }
    catch (error) {
      showError(form, error);
      if (error.status === 409 && !form.hasAttribute('data-life-access')) {
        const box = form.querySelector('[role="alert"]');
        const link = document.createElement('a');
        link.href = wheelPath + '?codigo=' + encodeURIComponent(code);
        link.textContent = 'Volver a abrir la sesión';
        box.append(' ', link);
      }
    } finally {
      for (const field of form.elements) field.disabled = false;
      if (control?.isConnected) control.focus();
      inFlight = false;
    }
  }

  root.addEventListener('input', event => {
    const { name, valueAsNumber } = event.target;
    event.target.setCustomValidity('');
    if (name.startsWith('score-')) {
      const value = Number.isInteger(valueAsNumber) && valueAsNumber >= 1 && valueAsNumber <= 10 ? valueAsNumber : null;
      state.payload.scores[Number(name.slice(6))] = value;
      chart(root, areaNames, state.payload.scores);
    }
  });

  root.addEventListener('submit', event => {
    event.preventDefault();
    const form = event.target;
    const control = event.submitter;
    if (practice) {
      if (form.hasAttribute('data-life-access')) explore('rating');
      if (form.hasAttribute('data-life-rating')) explore('focus');
      if (form.hasAttribute('data-life-focus')) explore('closing');
      return;
    }
    if (form.hasAttribute('data-life-access')) {
      const input = form.elements.code;
      const entered = normalizeCode(input.value);
      if (!codePattern.test(entered)) {
        input.setCustomValidity('Ingresa el código de 24 caracteres que te compartió tu coach.');
        input.reportValidity();
        return;
      }
      run(form, control, async () => {
        code = entered;
        const storageKey = 'vida-rueda-participante-' + code;
        try {
          key = localStorage.getItem(storageKey) || crypto.randomUUID().replaceAll('-', '');
          localStorage.setItem(storageKey, key);
        } catch {
          throw new Error('Habilita el almacenamiento del navegador para poder retomar tu sesión.');
        }
        const restored = await call('-access', 'POST', { code, key });
        state = { ...restored, payload: restored.payload || startPayload() };
        if (restored.submittedAt) state.stage = 'closing';
        history.replaceState(null, '', wheelPath + '?codigo=' + encodeURIComponent(code));
        render();
      });
    } else if (form.hasAttribute('data-life-rating')) {
      const input = form.elements.name;
      state.name = input.value.trim();
      if (!state.name && !practice) {
        input.setCustomValidity('Escribe tu nombre para continuar.');
        input.reportValidity();
        return;
      }
      state.payload.scores = areas.map((_, index) => form.elements['score-' + index].valueAsNumber);
      run(form, control, () => move('focus'));
    } else if (form.hasAttribute('data-life-focus')) {
      for (const name of ['step', 'review']) {
        const input = form.elements[name];
        if (input.value.trim()) continue;
        input.setCustomValidity('Escribe una respuesta para continuar.');
        input.reportValidity();
        return;
      }
      readFocus(form);
      run(form, control, () => move('closing'));
    }
  });

  root.addEventListener('click', event => {
    const control = event.target.closest('button');
    if (control?.hasAttribute('data-life-back')) {
      if (practice) { explore('rating'); return; }
      readFocus(control.form);
      run(control.form, control, () => move('rating'));
    }
    if (control?.hasAttribute('data-life-print')) window.print();
    if (control?.hasAttribute('data-life-restart')) {
      state = { name: '', payload: startPayload(), stage: 'rating', revision: 0 };
      explore('rating');
    }
  });

  if (practice) {
    explore = explorerStages(root, [['access', 'Acceso'], ['rating', 'Calificación'],
      ['focus', 'Área prioritaria'], ['closing', 'Resultado']], stage => {
      const form = root.querySelector('form');
      if (form?.hasAttribute('data-life-rating')) state.name = form.elements.name.value.trim();
      if (form?.hasAttribute('data-life-focus')) readFocus(form);
      state.stage = stage;
      if (stage === 'access') showAccess();
      else render(false);
    }, 'rating');
  }
  else {
    showAccess();
    const form = root.querySelector('[data-life-access]');
    if (form.elements.code.value) form.requestSubmit(form.querySelector('button[type="submit"]'));
  }
}

export function setupCoachLifeWheel(root, { html, chart, chartPanel }) {
  return setupCoachLifePanel(root, {
    html, call, title: 'Rueda de la Vida', participantPath: wheelPath, coachPath,
    resultView(result, back) {
      return '<div class="layout"><section class="panel"><h2>' + html(result.label) + '</h2>' +
        (result.submittedAt && result.payload ? '<p class="callout">Resultado de ' + html(result.name) + '</p>' + summary(result.payload, html) :
          '<p>El resultado estará disponible cuando el participante lo envíe.</p>') +
        back + '</section>' + (result.submittedAt && result.payload ? chartPanel : '') + '</div>';
    },
    afterResult(result) {
      if (result.submittedAt && result.payload) chart(root, areaNames, result.payload.scores);
    },
  });
}
