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
const codePattern = /^[a-f0-9]{24}$/;
const normalizeCode = code => code.replace(/[-\s]/g, '').toLowerCase();
const formatCode = code => code.match(/.{1,4}/g).join('-').toUpperCase();

async function call(suffix = '', method = 'GET', data) {
  const response = await fetch(endpoint + suffix, {
    method, headers: data ? { 'Content-Type': 'application/json' } : undefined,
    body: data ? JSON.stringify(data) : undefined,
  });
  const result = await response.json();
  if (!response.ok) {
    const error = new Error(result.error || 'No pudimos completar la solicitud. Intenta de nuevo.');
    error.status = response.status;
    throw error;
  }
  return result;
}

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

  function display(content, showChart = false, focus = true) {
    root.innerHTML = '<div class="' + (showChart ? 'layout' : '') + '"><section class="panel">' +
      content + '</section>' + (showChart ? chartPanel : '') + '</div>';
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
        '<form data-life-rating>' + labelField(practice ? 'Nombre de prueba (opcional)' : 'Tu nombre',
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
      '<p class="callout">' + (practice ? 'Exploración finalizada.' : 'Resultado enviado al coach.') + '</p>' +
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
      readFocus(control.form);
      run(control.form, control, () => move('rating'));
    }
    if (control?.hasAttribute('data-life-print')) window.print();
    if (control?.hasAttribute('data-life-restart')) {
      state = { name: '', payload: startPayload(), stage: 'rating', revision: 0 };
      render();
    }
  });

  if (practice) render(false);
  else showAccess();
}

export async function setupCoachLifeWheel(root, { html, chart, chartPanel }) {
  const response = new URLSearchParams(location.search).get('respuesta');
  if (response !== null) {
    try {
      const result = await call('?respuesta=' + encodeURIComponent(response));
      root.innerHTML = '<div class="layout"><section class="panel"><h2>' + html(result.label) + '</h2>' +
        (result.submittedAt && result.payload ? '<p class="callout">Resultado de ' + html(result.name) + '</p>' + summary(result.payload, html) :
          '<p>El resultado estará disponible cuando el participante lo envíe.</p>') +
        '<div class="actions"><a class="button" href="' + coachPath + '">Volver a sesiones</a></div></section>' +
        (result.submittedAt && result.payload ? chartPanel : '') + '</div>';
      if (result.submittedAt && result.payload) chart(root, areaNames, result.payload.scores);
    } catch (error) {
      if (error.status === 401) throw error;
      root.innerHTML = '<section class="panel"><h2>' + html(error.message) + '</h2>' +
        '<a class="button" href="' + coachPath + '">Volver a sesiones</a></section>';
    }
    return;
  }

  const { sessions } = await call();
  root.innerHTML = '<section class="panel"><h2>Rueda de la Vida</h2>' +
    '<p>Crea una sesión individual y comparte el enlace o el código con la persona que acompañas.</p>' +
    '<form data-life-create>' + labelField('Nombre de la sesión', '<input name="label" maxlength="80" required>') +
    errorBox + submitButton('Crear sesión y generar código') + '</form></section>' +
    '<section class="panel stacked"><h3>Sesiones</h3>' + (sessions.length ?
      '<ul class="session-list">' + sessions.map(session => {
        const link = wheelPath + '?codigo=' + encodeURIComponent(session.code);
        const url = new URL(link, location.origin);
        return '<li><div><strong>' + html(session.label) + '</strong><p class="muted">' +
          (session.submittedAt ? 'Resultado recibido' : session.updatedAt ? 'En curso' : 'Pendiente') + '</p>' +
          (session.submittedAt ? '<a href="' + coachPath + '&amp;respuesta=' + encodeURIComponent(session.id) + '">Ver resultado</a>' :
            '<details' + (session.id === new URLSearchParams(location.search).get('creada') ? ' open' : '') + '><summary>Compartir invitación</summary>' +
            labelField('Código', '<input readonly value="' + html(formatCode(session.code)) + '">') +
            labelField('Enlace', '<input readonly data-life-invite value="' + html(url.href) + '">') +
            '<button type="button" class="button" data-life-copy>Copiar enlace</button><span role="status"></span></details>') + '</div></li>';
      }).join('') + '</ul>' : '<p>Aún no hay sesiones.</p>') + '</section>';

  const form = root.querySelector('[data-life-create]');
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const control = event.submitter;
    const box = form.querySelector('[role="alert"]');
    box.hidden = true;
    if (control.disabled) return;
    control.disabled = true;
    try {
      const created = await call('', 'POST', { label: form.elements.label.value });
      location.assign(coachPath + '&creada=' + encodeURIComponent(created.id));
    } catch (error) { showError(form, error); }
    finally { control.disabled = false; }
  });
  root.addEventListener('click', async event => {
    const control = event.target.closest('[data-life-copy]');
    if (!control) return;
    const details = control.closest('details');
    const invite = details.querySelector('[data-life-invite]');
    try {
      await navigator.clipboard.writeText(invite.value);
      details.querySelector('[role="status"]').textContent = ' Enlace copiado.';
    } catch {
      invite.focus();
      invite.select();
      details.querySelector('[role="status"]').textContent = ' Enlace seleccionado. Cópialo con tu teclado.';
    }
  });
}
