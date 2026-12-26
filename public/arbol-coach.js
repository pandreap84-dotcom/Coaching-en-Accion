import { treeOrder, treeParts, treeStrengthLinks, emptyTreePayload } from './arbol-model.js';
import { downloadTreePdf } from './arbol-pdf.js';

const treePath = '/coach?herramienta=arbol';
const formatDate = new Intl.DateTimeFormat('es-CO', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Bogota',
});

async function treeRequest(path = '', payload) {
  const response = await fetch('/api/life-tree' + path, payload ? {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  } : undefined);
  const data = await response.json();
  if (!response.ok) throw Object.assign(new Error(data.error || 'No pudimos cargar el Árbol de la Vida.'), { status: response.status });
  return data;
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function anchor(text, href, className) {
  const link = element('a', text, className);
  link.href = href;
  return link;
}

function invitationLink(code) {
  return new URL('/arbol-de-la-vida#codigo=' + code, location.origin).href;
}

function phase(record) {
  if (record.submittedAt !== null) return 'Finalizado';
  if (record.updatedAt === null) return 'Pendiente de iniciar';
  const section = record.stage === 'closing' ? 'Cierre' : treeParts[record.stage]?.label;
  return section ? 'En progreso · ' + section : 'En progreso';
}

function renderDetail(root, record) {
  const { name, label, submittedAt, updatedAt, createdAt } = record;
  const payload = record.payload || emptyTreePayload();
  const report = element('section', '', 'panel');
  report.append(anchor('Volver a sesiones y resultados', treePath), element('h2', name || label, 'spaced'),
    element('p', (name ? label + ' · ' : '') + phase(record), 'score-state'),
    element('p', updatedAt || submittedAt ? 'Último cambio · ' + formatDate.format(submittedAt ?? updatedAt) :
      'Sesión creada · ' + formatDate.format(createdAt), 'muted'));

  function textBlock(title, text) {
    const copy = element('p', text || 'Sin respuesta');
    copy.style.whiteSpace = 'pre-wrap';
    copy.style.overflowWrap = 'anywhere';
    report.append(element('h3', title), copy);
  }

  textBlock('Foco de la sesión', payload.focus);
  const notes = element('div', '', 'factor-grid coach-tree-notes');
  for (const key of treeOrder) {
    const { label, meaning } = treeParts[key];
    const box = element('section', '', 'callout');
    box.append(element('h3', label + ' · ' + meaning));
    const list = element('ul');
    if (key === 'trunk' && payload.strength) list.append(element('li', payload.strength));
    payload.notes[key].forEach(item => list.append(element('li', item.text)));
    box.append(list.childElementCount ? list : element('p', 'Sin notas'));
    notes.append(box);
  }
  report.append(notes);
  if (payload.strength) {
    const { used, next } = treeStrengthLinks(payload);
    textBlock('Fortaleza en acción', [
      payload.strength, used && 'La usó cuando: ' + used, next && 'Quiere aplicarla para: ' + next,
    ].filter(Boolean).join('\n'));
  }
  textBlock('Lo que descubrió', payload.insight);
  textBlock('Su próximo paso', payload.step);
  const pdf = element('button', 'Descargar PDF', 'button primary');
  pdf.type = 'button';
  const status = element('p');
  status.setAttribute('role', 'status');
  pdf.addEventListener('click', async () => {
    pdf.disabled = true;
    status.textContent = 'Preparando el PDF…';
    try {
      await downloadTreePdf(payload, { name, date: new Date(submittedAt ?? updatedAt ?? createdAt) });
      status.textContent = 'PDF preparado.';
    } catch {
      status.textContent = 'No pudimos preparar el PDF. Intenta nuevamente.';
    } finally {
      pdf.disabled = false;
    }
  });
  report.append(pdf, status);
  pdf.disabled = !record.payload;
  root.replaceChildren(report);
}

function watchTree(root, refresh) {
  let updating = false;
  async function update() {
    if (!root.isConnected || document.hidden || updating) return;
    updating = true;
    try {
      await refresh();
    } catch {} finally {
      updating = false;
    }
  }
  const timer = setInterval(() => {
    if (!root.isConnected) {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', update);
      return;
    }
    update();
  }, 2500);
  document.addEventListener('visibilitychange', update);
}

export async function setupCoachTree(root, selected) {
  if (selected) {
    try {
      const path = '?respuesta=' + encodeURIComponent(selected);
      let current = await treeRequest(path);
      renderDetail(root, current);
      watchTree(root, async () => {
        const next = await treeRequest(path);
        if (next.revision === current.revision && next.updatedAt === current.updatedAt && next.submittedAt === current.submittedAt) return;
        current = next;
        renderDetail(root, next);
      });
    } catch (error) {
      if (error.status === 401) throw error;
      const panel = element('section', '', 'panel');
      panel.append(element('p', error.message), anchor('Volver a invitaciones y resultados', treePath, 'button'));
      root.replaceChildren(panel);
    }
    return;
  }

  root.innerHTML = `
    <section class="panel">
      <h2>Árbol de la Vida</h2>
      <h3>Crear invitación</h3>
      <p>Comparte el código o el enlace de la sesión. El avance y los resultados se actualizan automáticamente.</p>
      <form id="tree-invitation">
        <label class="field">Nombre de la sesión<input name="label" maxlength="100" required></label>
        <button type="submit" class="button primary">Crear invitación</button>
      </form>
      <div id="tree-created" class="spaced" hidden></div>
      <p id="coach-tree-status" role="status"></p>
    </section>
    <section class="panel stacked">
      <h3>Resultados recibidos</h3>
      <button type="button" class="button" id="tree-refresh">Actualizar</button>
      <ul class="participants spaced" id="tree-results"></ul>
      <p class="muted" id="tree-no-results">Todavía no hay resultados recibidos.</p>
    </section>
    <section class="panel stacked">
      <h3>Sesiones en progreso</h3>
      <ul class="participants spaced" id="tree-active"></ul>
      <p class="muted" id="tree-no-active">Todavía no hay sesiones en progreso.</p>
    </section>
    <section class="panel stacked">
      <h3>Invitaciones pendientes</h3>
      <div class="spaced" id="tree-pending"></div>
      <p class="muted" id="tree-no-pending">Todavía no hay invitaciones pendientes.</p>
    </section>`;
  const find = selector => root.querySelector(selector);
  const form = find('#tree-invitation');
  const created = find('#tree-created');
  const refreshButton = find('#tree-refresh');
  const status = find('#coach-tree-status');

  function showInvitation(target, code, title) {
    const label = element('label', title, 'field');
    const input = element('input');
    input.readOnly = true;
    input.value = invitationLink(code);
    label.append(input);
    const copy = element('button', 'Copiar enlace', 'button');
    copy.type = 'button';
    const feedback = element('p');
    feedback.setAttribute('role', 'status');
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(input.value);
        feedback.textContent = 'Enlace copiado.';
      } catch {
        input.focus();
        input.select();
        feedback.textContent = 'El enlace está seleccionado. Cópialo con tu navegador.';
      }
    });
    target.append(label, element('p', 'Código · ' + code, 'score-state'), copy, feedback);
  }

  let previousSignature = '';
  let refreshing;
  function refresh() {
    if (refreshing) return refreshing;
    refreshing = treeRequest().then(({ sessions }) => {
      const signature = JSON.stringify(sessions);
      if (signature === previousSignature) return;
      previousSignature = signature;
      const results = find('#tree-results');
      const active = find('#tree-active');
      const pending = find('#tree-pending');
      results.replaceChildren();
      active.replaceChildren();
      pending.replaceChildren();
      for (const session of sessions) {
        const path = treePath + '&respuesta=' + encodeURIComponent(session.id);
        if (session.submittedAt !== null || session.updatedAt !== null) {
          const final = session.submittedAt !== null;
          const time = final ? formatDate.format(session.submittedAt) : phase(session);
          const item = element('li');
          item.append(anchor([session.name, session.label, time].filter(Boolean).join(' · '), path, 'button'));
          (final ? results : active).append(item);
        } else {
          const row = element('div', '', 'callout spaced');
          showInvitation(row, session.code, session.label);
          row.append(anchor('Ver sesión', path, 'button'));
          pending.append(row);
        }
      }
      find('#tree-no-results').hidden = Boolean(results.childElementCount);
      find('#tree-no-active').hidden = Boolean(active.childElementCount);
      find('#tree-no-pending').hidden = Boolean(pending.childElementCount);
    }).finally(() => { refreshing = null; });
    return refreshing;
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const button = form.querySelector('button');
    button.disabled = true;
    try {
      const { code } = await treeRequest('', { label: new FormData(form).get('label') });
      form.reset();
      created.replaceChildren();
      showInvitation(created, code, 'Enlace de la sesión');
      created.hidden = false;
      status.textContent = 'Invitación creada.';
      await refresh();
    } catch (error) {
      status.textContent = error.message;
    } finally {
      button.disabled = false;
    }
  });

  refreshButton.addEventListener('click', async () => {
    refreshButton.disabled = true;
    try {
      await refresh();
      status.textContent = 'Resultados actualizados.';
    } catch (error) {
      status.textContent = error.message;
    } finally {
      refreshButton.disabled = false;
    }
  });

  await refresh();
  watchTree(root, refresh);
}
