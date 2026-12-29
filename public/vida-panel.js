import { coachingShowConfirmToast, coachingShowDeleteModal } from './coaching-ui.js';

export const codePattern = /^[a-f0-9]{24}$/;
export const normalizeCode = code => code.replace(/[-\s]/g, '').toLowerCase();
export const formatCode = code => code.match(/.{1,4}/g).join('-').toUpperCase();

export async function lifeToolRequest(endpoint, suffix = '', method = 'GET', data) {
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

const field = (label, control) => '<label class="field">' + label + control + '</label>';
const submit = label => '<button class="button primary" type="submit">' + label + '</button>';
const errorBox = '<p class="inline-error" role="alert" hidden></p>';

export async function setupCoachLifePanel(root, { html, call, title, participantPath, coachPath, resultView, afterResult, resultHref, showProgress = false }) {
  const response = new URLSearchParams(location.search).get('respuesta');
  if (response !== null) {
    if (resultHref) { location.replace(resultHref(response)); return; }
    try {
      const result = await call('?respuesta=' + encodeURIComponent(response));
      const back = '<div class="actions"><a class="button" href="' + coachPath + '">Volver a sesiones</a></div>';
      root.innerHTML = resultView(result, back);
      afterResult?.(result);
    } catch (error) {
      if (error.status === 401) throw error;
      root.innerHTML = '<section class="panel"><h2>' + html(error.message) + '</h2>' +
        '<a class="button" href="' + coachPath + '">Volver a sesiones</a></section>';
    }
    return;
  }

  const { sessions } = await call();
  root.innerHTML = '<section class="panel"><h2>' + title + '</h2>' +
    '<p>Crea una sesión individual y comparte el enlace o el código con la persona que acompañas.</p>' +
    '<form data-life-create>' + field('Nombre de la sesión', '<input name="label" maxlength="80" required>') +
    errorBox + submit('Crear sesión y generar código') + '</form></section>' +
    '<section class="panel stacked"><h3>Sesiones</h3>' + (sessions.length ?
      '<ul class="session-list">' + sessions.map(session => {
        const link = participantPath + '?codigo=' + encodeURIComponent(session.code);
        const url = new URL(link, location.origin);
        return '<li style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:.75rem;"><div style="flex:1 1 240px;"><strong>' + html(session.label) + '</strong><p class="muted">' +
          (session.submittedAt ? 'Resultado recibido' : session.updatedAt ? 'En curso' : 'Pendiente') + '</p>' +
          (session.submittedAt || (showProgress && session.updatedAt) ?
            '<p><a href="' + html(resultHref ? resultHref(session.id) :
              coachPath + '&respuesta=' + encodeURIComponent(session.id)) + '">' +
              (session.submittedAt ? 'Ver resultado' : 'Ver avance') + '</a></p>' : '') +
          (session.submittedAt ? '' :
            '<details' + (session.id === new URLSearchParams(location.search).get('creada') ? ' open' : '') + '><summary>Compartir invitación</summary>' +
            field('Código', '<input readonly value="' + html(formatCode(session.code)) + '">') +
            field('Enlace', '<input readonly data-life-invite value="' + html(url.href) + '">') +
            '<button type="button" class="button" data-life-copy>Copiar enlace</button><span role="status"></span></details>') + '</div>' +
          '<button type="button" class="button danger" data-life-delete="' + html(session.id) + '" data-life-delete-label="' + html(session.label) + '">Eliminar</button></li>';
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
    } catch (error) {
      box.textContent = error.message || 'No pudimos crear la sesión. Intenta de nuevo.';
      box.hidden = false;
    }
    finally { control.disabled = false; }
  });
  root.onclick = async event => {
    const delBtn = event.target.closest('[data-life-delete]');
    if (delBtn) {
      const id = delBtn.dataset.lifeDelete;
      const label = delBtn.dataset.lifeDeleteLabel || 'Sesión';
      await coachingShowDeleteModal({
        title: 'Eliminar sesión definitivamente',
        entityLabel: label,
        warning: 'Esta acción elimina la sesión y todas sus respuestas de forma permanente.',
        expectedText: 'ELIMINAR',
        confirmLabel: 'Eliminar sesión',
        onConfirm: async () => {
          await call('?sesion=' + encodeURIComponent(id), 'DELETE', { id, confirm: 'ELIMINAR' });
          coachingShowConfirmToast({ title: 'Sesión eliminada con éxito', message: 'Se eliminó «' + label + '».' });
          await setupCoachLifePanel(root, { html, call, title, participantPath, coachPath, resultView, afterResult, resultHref, showProgress });
        },
      });
      return;
    }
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
  };
}
