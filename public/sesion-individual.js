import { codePattern, normalizeCode, lifeToolRequest, setupCoachLifePanel } from './vida-panel.js';
import { coachingShowConfirmToast } from './coaching-ui.js';

export const executiveSessions = {
  'comunicacion-ejecutiva': {
    title: 'Comunicación y regulación emocional', path: '/comunicacion-ejecutiva', endpoint: '/api/executive-communication',
  },
  'sesion-ejecutiva': {
    title: 'Conversaciones de liderazgo', path: '/sesion-ejecutiva', endpoint: '/api/executive-leadership',
  },
};

export function setupExecutiveCoach(root, id, html) {
  const tool = executiveSessions[id];
  return setupCoachLifePanel(root, {
    html, call: (...args) => lifeToolRequest(tool.endpoint, ...args),
    title: tool.title, participantPath: tool.path, coachPath: '/coach?herramienta=' + id,
    showProgress: true,
    resultHref: id => tool.path + '?resultado=' + encodeURIComponent(id),
  });
}

export async function openIndividualSession(id, { access, activity, sync, finalButton, read, load }) {
  const tool = executiveSessions[id];
  const params = new URLSearchParams(location.search);
  const form = access.querySelector('form');
  const status = access.querySelector('[role="status"]');
  const codeInput = form.elements.code;
  const call = (...args) => lifeToolRequest(tool.endpoint, ...args);
  let code, key, revision, timer, inFlight, retry, finalSnapshot;
  let saved = '';
  let editable = false;
  let finalizing = false;
  let ready = false;

  function open(record, mode, result = false) {
    access.hidden = true;
    activity.hidden = false;
    editable = mode === 'session' && !record?.submittedAt;
    load(record, mode, !editable && mode !== 'explore', result);
    ready = true;
    finalButton.hidden = !editable;
    if (mode === 'session') {
      saved = JSON.stringify(read());
      sync.textContent = editable ? 'Tu coach puede consultar el avance de esta sesión.' : 'Resultado enviado al coach.';
    }
  }

  function post(suffix, method, data) {
    return call(suffix, method, { ...data, code, key, revision });
  }

  function flush() {
    if (inFlight) return inFlight;
    const data = retry ?? read();
    const signature = JSON.stringify(data);
    if (signature === saved) return Promise.resolve();
    retry = data;
    inFlight = post('-progress', 'PUT', data).then(result => {
      revision = result.revision;
      saved = signature;
      retry = null;
    }).finally(() => { inFlight = null; });
    return inFlight;
  }

  function changed() {
    if (!ready || !editable || finalizing || finalSnapshot) return;
    clearTimeout(timer);
    timer = setTimeout(async () => {
      try {
        await flush();
        if (JSON.stringify(read()) !== saved) changed();
        else if (!finalizing && editable) sync.textContent = 'Avance guardado.';
      } catch (error) {
        sync.textContent = error.status && error.status < 500 ? error.message :
          'El avance se guardará cuando se restablezca la conexión.';
        if (!error.status || error.status >= 500) changed();
      }
    }, 700);
  }

  function holdActivity(hold) {
    const fields = [...activity.querySelectorAll('input, select, textarea, button, a')].filter(node =>
      node !== finalButton && !node.contains(finalButton));
    for (const node of fields) {
      if (hold && !node.inert) {
        node.inert = true;
        node.dataset.sessionHeld = '1';
      } else if (!hold && node.dataset.sessionHeld) {
        node.inert = false;
        delete node.dataset.sessionHeld;
      }
    }
  }

  async function finish() {
    if (!editable || finalizing) return;
    if (!finalSnapshot && !read().name.trim()) {
      sync.textContent = 'Escribe tu nombre antes de enviar el resultado.';
      activity.querySelector('[data-session-name]')?.focus();
      return;
    }
    clearTimeout(timer);
    finalizing = true;
    finalButton.disabled = true;
    holdActivity(true);
    try {
      if (inFlight) await inFlight;
      if (retry) await flush();
      finalSnapshot ??= read();
      const result = await post('-submit', 'POST', finalSnapshot);
      revision = result.revision;
      const completed = { ...finalSnapshot, submittedAt: result.submittedAt };
      finalSnapshot = null;
      holdActivity(false);
      open(completed, 'session');
      coachingShowConfirmToast({ title: 'Se envió con éxito', message: 'Tu resultado de «' + tool.title + '» fue enviado al coach.', variant: 'sent' });
    } catch (error) {
      if (error.status && error.status < 500) finalSnapshot = null;
      if (!finalSnapshot) holdActivity(false);
      sync.textContent = error.status && error.status < 500 ? error.message :
        'El envío quedó pendiente. Pulsa «Enviar al coach» para confirmarlo.';
    } finally {
      finalizing = false;
      finalButton.disabled = false;
    }
  }

  finalButton.addEventListener('click', finish);
  activity.addEventListener('input', changed);
  activity.addEventListener('change', changed);

  async function enter() {
    const control = form.querySelector('button');
    if (control.disabled) return;
    const proposed = normalizeCode(codeInput.value);
    if (!codePattern.test(proposed)) {
      status.textContent = 'Ingresa el código de invitación que te compartió tu coach.';
      return;
    }
    control.disabled = true;
    status.textContent = 'Verificando la invitación…';
    try {
      const storageKey = id + ':' + proposed;
      let browserKey;
      try { browserKey = localStorage.getItem(storageKey); } catch {}
      if (!/^[a-f0-9]{32}$/.test(browserKey || '')) {
        browserKey = crypto.randomUUID().replaceAll('-', '');
        try { localStorage.setItem(storageKey, browserKey); } catch {}
      }
      const record = await call('-access', 'POST', {code:proposed, key:browserKey});
      code = proposed;
      key = browserKey;
      revision = record.revision;
      history.replaceState(null, '', tool.path + '#codigo=' + encodeURIComponent(code));
      open(record, 'session');
    } catch (error) {
      status.textContent = error.status ? error.message : 'No pudimos verificar la invitación. Inténtalo de nuevo.';
    } finally { control.disabled = false; }
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    enter();
  });

  try {
    if (params.has('resultado')) {
      const record = await call('?respuesta=' + encodeURIComponent(params.get('resultado')));
      open(record, 'coach', true);
    } else if (params.get('explorar') === '1') {
      await lifeToolRequest('/api/coach-practice');
      open(null, 'explore');
    } else {
      const fromHash = new URLSearchParams(location.hash.slice(1)).get('codigo');
      const invitation = fromHash || params.get('codigo');
      if (invitation) {
        codeInput.value = invitation;
        await enter();
      }
    }
  } catch (error) {
    status.textContent = error.status === 401 ? 'Inicia sesión en el panel del coach para abrir esta vista.' :
      error.message || 'No se pudo abrir la vista solicitada.';
  }

  return changed;
}
