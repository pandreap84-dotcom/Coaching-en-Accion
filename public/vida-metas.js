import { coachingShowConfirmToast, coachingShowDeleteModal, coachingPdfLibrary, coachingCreatePdfWriter } from './coaching-ui.js';

// Módulo reconstruido de la Matriz de metas personales (vida-metas.js).
// No se recuperó el original; el contrato CRUD se documenta en el informe de recuperación.
const lgStatuses = ['No iniciada', 'En curso', 'Lograda', 'Pausada'];
const lgIdPattern = /^[a-f0-9]{32}$/;
const lgHtml = value => String(value ?? '').replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[character]));
const lgDateTime = new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Bogota' });
const lgDayFormat = new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeZone: 'UTC' });
const lgFormatDate = value => Number.isFinite(value) ? lgDateTime.format(value) : 'Sin fecha';
const lgFormatDay = value => {
  if (!value) return 'Sin fecha';
  const date = new Date(value + 'T12:00:00Z');
  return Number.isNaN(date.getTime()) ? value : lgDayFormat.format(date);
};
const lgStatusClass = status => ({
  'No iniciada': 'lg-status-pending', 'En curso': 'lg-status-progress',
  'Lograda': 'lg-status-done', 'Pausada': 'lg-status-paused',
}[status] || 'lg-status-pending');

async function lgRequest(path, method = 'GET', payload) {
  const response = await fetch(path, {
    method,
    headers: { 'Content-Type': 'application/json', 'X-Coach-Mode': '1' },
    body: payload === undefined ? undefined : JSON.stringify(payload),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'No se pudo completar la solicitud.');
  return data;
}

function lgSetStatus(container, message, error = false) {
  const status = container.querySelector('[data-lg-status]');
  if (!status) return;
  status.textContent = message || '';
  status.classList.toggle('error', Boolean(error));
}

function lgGoalCard(goal, { sample = false } = {}) {
  const disabled = sample ? ' disabled' : '';
  return '<article class="lg-goal">' +
    '<div class="lg-goal-head"><h3>' + lgHtml(goal.area) + '</h3>' +
    '<span class="lg-status-pill ' + lgStatusClass(goal.status) + '">' + lgHtml(goal.status) + '</span></div>' +
    '<p class="lg-goal-text">' + lgHtml(goal.goal) + '</p>' +
    '<dl class="lg-goal-facts">' +
    '<div><dt>Indicador de logro</dt><dd>' + (goal.indicator ? lgHtml(goal.indicator) : '<span class="muted">Sin indicador</span>') + '</dd></div>' +
    '<div><dt>Fecha o plazo</dt><dd>' + lgHtml(lgFormatDay(goal.deadline)) + '</dd></div>' +
    (goal.actions ? '<div class="lg-span-2"><dt>Acciones previstas</dt><dd class="lg-preline">' + lgHtml(goal.actions) + '</dd></div>' : '') +
    '</dl><div class="actions">' +
    '<button type="button" class="button" data-lg-edit-goal="' + lgHtml(goal.id) + '"' + disabled + '>Editar meta</button>' +
    '<button type="button" class="button" data-lg-delete-goal="' + lgHtml(goal.id) + '"' + disabled + '>Eliminar meta</button>' +
    '</div></article>';
}

function lgGoalForm(editing, { sample = false } = {}) {
  const value = editing || { area: '', goal: '', indicator: '', deadline: '', actions: '', status: 'No iniciada' };
  const fields = '<div class="lg-form-grid">' +
    '<label class="field">Área de vida<input name="area" required maxlength="100" placeholder="Ej. Trabajo, salud, vínculos" value="' +
      lgHtml(value.area) + '"' + (sample ? ' disabled' : '') + '></label>' +
    '<label class="field lg-span-2">Meta<textarea name="goal" required maxlength="600" placeholder="¿Qué quieres lograr, de forma concreta y medible?"' +
      (sample ? ' disabled' : '') + '>' + lgHtml(value.goal) + '</textarea></label>' +
    '<label class="field">Indicador de logro<input name="indicator" maxlength="400" placeholder="¿Cómo sabrás que avanzaste?" value="' +
      lgHtml(value.indicator) + '"' + (sample ? ' disabled' : '') + '></label>' +
    '<label class="field">Fecha o plazo<input type="date" name="deadline" value="' + lgHtml(value.deadline) + '"' +
      (sample ? ' disabled' : '') + '></label>' +
    '<label class="field lg-span-2">Acciones previstas<textarea name="actions" maxlength="1200" placeholder="Pasos o hábitos que te acercarán a la meta"' +
      (sample ? ' disabled' : '') + '>' + lgHtml(value.actions) + '</textarea></label>' +
    '<label class="field">Estado<select name="status"' + (sample ? ' disabled' : '') + '>' +
      lgStatuses.map(status => '<option value="' + lgHtml(status) + '"' + (status === value.status ? ' selected' : '') + '>' +
        lgHtml(status) + '</option>').join('') + '</select></label>' +
    '<div class="actions lg-span-2"><button class="button primary" type="' + (sample ? 'button' : 'submit') + '"' +
      (sample ? ' disabled' : '') + '>' + (editing ? 'Actualizar meta' : 'Guardar meta') + '</button>' +
      (editing && !sample ? '<button class="button" type="button" data-lg-cancel-edit>Cancelar edición</button>' : '') +
    '</div></div>';
  if (sample) return '<div role="group" aria-label="Formulario de meta (demostración)">' + fields +
    '<p class="lg-status">Los campos están deshabilitados en el modo exploración.</p></div>';
  return '<form id="lg-goal-form" class="lg-goal-form" novalidate>' +
    (editing ? '<input type="hidden" name="goalId" value="' + lgHtml(editing.id) + '">' : '') +
    fields + '<p class="lg-status" data-lg-status role="status"></p></form>';
}

function lgProcessView(process, { editing = null, sample = false } = {}) {
  const counts = Object.fromEntries(lgStatuses.map(status => [status, process.goals.filter(goal => goal.status === status).length]));
  const disabled = sample ? ' disabled' : '';
  const actions = sample ?
    '<span class="button" aria-disabled="true">Volver a las matrices</span><button type="button" class="button primary" data-lg-pdf>Descargar Matriz en PDF</button>' :
    '<button type="button" class="button" data-lg-back>Volver a las matrices</button><button type="button" class="button primary" data-lg-pdf>Descargar Matriz en PDF</button>';
  const summary = process.goals.length ?
    '<div class="lg-summary">' +
      '<span><strong>' + process.goals.length + '</strong> ' + (process.goals.length === 1 ? 'meta' : 'metas') + '</span>' +
      lgStatuses.filter(status => counts[status]).map(status => '<span class="lg-status-pill ' + lgStatusClass(status) + '">' +
        counts[status] + ' · ' + status + '</span>').join('') +
    '</div>' : '';
  const goals = process.goals.length ?
    '<div class="lg-goal-list">' + process.goals.map(goal => lgGoalCard(goal, { sample })).join('') + '</div>' :
    '<p class="muted">Esta matriz aún no tiene metas. Agrega la primera con el formulario de arriba.</p>';
  const rename = sample ? '' : '<details class="lg-rename"><summary>Renombrar matriz</summary>' +
    '<form class="lg-rename-form" data-lg-rename="' + lgHtml(process.id) + '">' +
    '<label class="field">Nombre de la matriz<input name="name" required maxlength="100" value="' + lgHtml(process.name) + '"></label>' +
    '<button class="button" type="submit">Guardar nombre</button></form></details>';
  const remove = sample ? '' : '<details class="session-delete lg-delete"><summary>Eliminar matriz</summary>' +
    '<p>Se eliminarán la matriz y todas sus metas. Esta acción no se puede deshacer.</p>' +
    '<div class="actions"><button type="button" class="button danger" data-lg-delete-process="' + lgHtml(process.id) + '">Eliminar matriz</button></div></details>';
  return '<section class="panel stacked">' +
    (sample ? '<p class="lg-badge lg-badge-sample">Modo exploración · Muestra ficticia</p>' :
      '<p class="lg-badge">Módulo reconstruido · Matriz de metas personales</p>') +
    '<h2>' + lgHtml(process.name) + '</h2>' +
    '<p class="small muted">Actualizada: ' + lgHtml(lgFormatDate(process.updatedAt)) + '</p>' +
    summary + '<div class="actions">' + actions + '</div>' + rename + remove +
    '</section>' +
    '<section class="panel stacked"><h3>' + (editing ? 'Editar meta' : 'Agregar meta') + '</h3>' +
    '<p>Convierte cada área de tu vida en una meta observable: qué quieres lograr, cómo lo medirás, para cuándo y con qué acciones.</p>' +
    lgGoalForm(editing, { sample }) + '</section>' +
    '<section class="panel stacked"><h3>Metas de la matriz</h3>' + goals + '</section>';
}

function lgListCard(process) {
  const done = process.goals.filter(goal => goal.status === 'Lograda').length;
  const progress = process.goals.filter(goal => goal.status === 'En curso').length;
  return '<article class="lg-card"><div><h3>' + lgHtml(process.name) + '</h3>' +
    '<p class="small muted">' + process.goals.length + (process.goals.length === 1 ? ' meta' : ' metas') +
    ' · ' + progress + ' en curso · ' + done + (done === 1 ? ' lograda' : ' logradas') +
    ' · Actualizada ' + lgHtml(lgFormatDate(process.updatedAt)) + '</p></div>' +
    '<div class="actions"><button type="button" class="button primary" data-lg-open="' + lgHtml(process.id) + '">Abrir matriz</button>' +
    '<button type="button" class="button danger" data-lg-delete-process="' + lgHtml(process.id) + '" data-lg-delete-name="' + lgHtml(process.name) + '">Eliminar</button></div>' +
    '<details class="lg-rename"><summary>Renombrar matriz</summary>' +
    '<form class="lg-rename-form" data-lg-rename="' + lgHtml(process.id) + '">' +
    '<label class="field">Nombre de la matriz<input name="name" required maxlength="100" value="' + lgHtml(process.name) + '"></label>' +
    '<button class="button" type="submit">Guardar nombre</button></form></details></article>';
}

function lgListView(processes) {
  return '<section class="panel stacked">' +
    '<p class="lg-badge">Módulo reconstruido · Matriz de metas personales</p>' +
    '<h2>Matrices de metas personales</h2>' +
    '<p>Crea una matriz para organizar las metas de una persona por áreas de vida. Cada meta registra el resultado esperado, su indicador, el plazo, las acciones previstas y su estado.</p>' +
    '<p class="small muted">Este espacio es privado del coach: las personas participantes no tienen acceso a esta matriz.</p>' +
    '<form id="lg-create-process" class="lg-form-grid" novalidate>' +
    '<label class="field lg-span-2">Nombre de la matriz<input name="name" required maxlength="100" placeholder="Ej. Plan personal 2026 · Nombre" autocomplete="off"></label>' +
    '<div class="actions lg-span-2"><button class="button primary" type="submit">Crear matriz</button></div>' +
    '<p class="lg-status" data-lg-status role="status"></p></form></section>' +
    '<section class="panel stacked"><h3>Matrices creadas</h3>' +
    (processes.length ? '<div class="lg-card-list">' + processes.map(lgListCard).join('') + '</div>' :
      '<p class="muted">Aún no hay matrices de metas. Crea la primera con el formulario de arriba.</p>') +
    '</section>';
}

function lgSampleProcess() {
  return {
    id: '0'.repeat(32), name: 'Matriz de ejemplo (ficticia)', createdAt: Date.parse('2026-01-10T15:00:00Z'),
    updatedAt: Date.parse('2026-01-18T15:00:00Z'),
    goals: [
      { id: '1'.repeat(32), area: 'Trabajo', goal: 'Presentar la propuesta final del proyecto antes del cierre del trimestre.',
        indicator: 'Propuesta aprobada por el comité', deadline: '2026-03-31',
        actions: 'Reservar dos bloques semanales de trabajo enfocado.\nPedir retroalimentación a una colega antes de enviar.',
        status: 'En curso' },
      { id: '2'.repeat(32), area: 'Salud', goal: 'Caminar 30 minutos tres veces por semana durante dos meses.',
        indicator: 'Registro semanal con tres salidas completas', deadline: '2026-04-15',
        actions: 'Agendar las caminatas en el calendario.', status: 'No iniciada' },
      { id: '3'.repeat(32), area: 'Vínculos', goal: 'Llamar a mi familia una vez por semana sin interrupciones.',
        indicator: 'Cuatro llamadas al mes', deadline: '', actions: '', status: 'Lograda' },
    ],
  };
}

async function lgDownloadPdf(process) {
  const Pdf = await coachingPdfLibrary();
  const w = coachingCreatePdfWriter(Pdf, 'Coaching · Matriz de Metas Personales');
  const goals = Array.isArray(process.goals) ? process.goals : [];
  const done = goals.filter(g => g.status === 'Lograda').length;
  const inProg = goals.filter(g => g.status === 'En curso').length;
  w.coverHeader({
    title: 'Matriz de Metas Personales',
    subtitle: 'Plan de acción estructurado por áreas de vida, indicadores, plazos y seguimiento.',
    metaPairs: [
      ['Matriz / Proceso', process.name || '—'],
      ['Última actualización', lgFormatDate(process.updatedAt)],
      ['Total de metas', String(goals.length)],
      ['Fecha de descarga', new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium' }).format(new Date())],
    ],
    kpis: [
      { label: 'Total metas', value: String(goals.length), note: 'Registradas', accent: w.colors.green },
      { label: 'En curso', value: String(inProg), note: 'Activas', accent: w.colors.goldDark },
      { label: 'Logradas', value: String(done), note: 'Completadas', accent: w.colors.greenMid },
    ],
  });
  w.sectionHeader('1', 'Tabla Ejecutiva de Metas', 'Resumen consolidado de objetivos, indicadores y fechas límite.');
  if (goals.length) {
    w.drawTable(
      ['Área', 'Meta observable', 'Indicador', 'Plazo', 'Estado'],
      goals.map(g => [g.area || '—', g.goal || '—', g.indicator || '—', g.deadline || '—', g.status || '—']),
      [28, 62, 42, 24, w.contentWidth - 156],
      ['left', 'left', 'left', 'center', 'center']
    );
    const withActions = goals.filter(g => (g.actions || '').trim());
    if (withActions.length) {
      w.sectionHeader('2', 'Acciones Previstas por Meta', 'Hábitos y pasos concretos definidos para cada objetivo.');
      for (const g of withActions) {
        w.drawCard({
          title: (g.area || 'Meta') + ' · ' + (g.goal || '').slice(0, 72),
          badge: g.status || 'En curso',
          accent: g.status === 'Lograda' ? w.colors.green : w.colors.gold,
          fill: w.colors.paper,
          body: g.actions,
        });
      }
    }
  } else {
    w.paragraph('Esta matriz aún no tiene metas registradas.', { muted: true });
  }
  const slug = (process.name || 'matriz-metas').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  w.finish('Paola Andrea Peña · Matriz de Metas').save((slug || 'matriz-metas') + '-matriz-metas.pdf');
}

export async function gestionarMetas(container) {
  const params = new URLSearchParams(location.search);
  let processId = lgIdPattern.test(params.get('proceso') || '') ? params.get('proceso') : null;
  let editingGoalId = null;
  let processes = [];
  let flash = '';

  const syncUrl = () => {
    const url = new URL(location.href);
    if (processId) url.searchParams.set('proceso', processId);
    else url.searchParams.delete('proceso');
    history.replaceState(null, '', url);
  };
  const load = async () => {
    const data = await lgRequest('/api/life-goals');
    processes = data.processes || [];
    if (processId && !processes.some(process => process.id === processId)) processId = null;
  };
  const render = () => {
    const process = processes.find(item => item.id === processId) || null;
    const editing = process && editingGoalId ? process.goals.find(goal => goal.id === editingGoalId) || null : null;
    if (!editing) editingGoalId = null;
    container.innerHTML = process ? lgProcessView(process, { editing }) : lgListView(processes);
    if (flash) {
      lgSetStatus(container, flash);
      flash = '';
    }
  };
  const refresh = async message => {
    await load();
    flash = message || '';
    render();
  };

  container.onsubmit = async event => {
    const form = event.target.closest('form');
    if (!form || !container.contains(form)) return;
    event.preventDefault();
    if (form.id === 'lg-create-process') {
      if (!form.reportValidity()) return;
      const button = form.querySelector('button[type="submit"]');
      const name = form.elements.namedItem('name').value;
      button.disabled = true;
      lgSetStatus(container, 'Creando matriz…');
      try {
        const created = await lgRequest('/api/life-goals', 'POST', { kind: 'process', name });
        processId = created.process.id;
        editingGoalId = null;
        syncUrl();
        await refresh('Matriz creada. Agrega sus metas.');
        coachingShowConfirmToast({ title: 'Guardado con éxito', message: 'Matriz de metas creada correctamente.' });
      } catch (error) {
        button.disabled = false;
        lgSetStatus(container, error.message, true);
      }
      return;
    }
    if (form.id === 'lg-goal-form') {
      if (!form.reportValidity()) return;
      const values = Object.fromEntries(new FormData(form));
      const goalId = values.goalId || '';
      delete values.goalId;
      const button = form.querySelector('button[type="submit"]');
      button.disabled = true;
      lgSetStatus(container, goalId ? 'Actualizando meta…' : 'Guardando meta…');
      try {
        if (goalId) await lgRequest('/api/life-goals', 'PUT', { kind: 'goal', id: goalId, ...values });
        else await lgRequest('/api/life-goals', 'POST', { kind: 'goal', processId, ...values });
        editingGoalId = null;
        await refresh(goalId ? 'Meta actualizada.' : 'Meta guardada.');
        coachingShowConfirmToast({ title: 'Guardado con éxito', message: goalId ? 'Meta actualizada correctamente.' : 'Nueva meta agregada a la matriz.' });
      } catch (error) {
        button.disabled = false;
        lgSetStatus(container, error.message, true);
      }
      return;
    }
    if (form.matches('[data-lg-rename]')) {
      if (!form.reportValidity()) return;
      const id = form.dataset.lgRename;
      const name = form.elements.namedItem('name').value;
      const button = form.querySelector('button[type="submit"]');
      button.disabled = true;
      try {
        await lgRequest('/api/life-goals', 'PUT', { kind: 'process', id, name });
        await refresh('Nombre de la matriz actualizado.');
        coachingShowConfirmToast({ title: 'Guardado con éxito', message: 'Nombre de la matriz actualizado.' });
      } catch (error) {
        button.disabled = false;
        lgSetStatus(container, error.message, true);
      }
    }
  };

  container.onclick = async event => {
    const target = event.target.closest('button');
    if (!target || target.disabled) return;
    const open = target.dataset.lgOpen;
    if (open) {
      processId = open;
      editingGoalId = null;
      syncUrl();
      render();
      return;
    }
    if (target.hasAttribute('data-lg-back')) {
      processId = null;
      editingGoalId = null;
      syncUrl();
      render();
      return;
    }
    const edit = target.dataset.lgEditGoal;
    if (edit) {
      editingGoalId = edit;
      render();
      container.querySelector('#lg-goal-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (target.hasAttribute('data-lg-cancel-edit')) {
      editingGoalId = null;
      render();
      return;
    }
    const removeGoal = target.dataset.lgDeleteGoal;
    if (removeGoal) {
      if (!window.confirm('¿Eliminar esta meta de la matriz? Esta acción no se puede deshacer.')) return;
      target.disabled = true;
      lgSetStatus(container, 'Eliminando meta…');
      try {
        await lgRequest('/api/life-goals?meta=' + encodeURIComponent(removeGoal), 'DELETE');
        if (editingGoalId === removeGoal) editingGoalId = null;
        await refresh('Meta eliminada.');
      } catch (error) {
        target.disabled = false;
        lgSetStatus(container, error.message, true);
      }
      return;
    }
    if (target.hasAttribute('data-lg-pdf')) {
      const current = processes.find(item => item.id === processId);
      if (!current) return;
      target.disabled = true;
      try { await lgDownloadPdf(current); }
      finally { target.disabled = false; }
      return;
    }
    const removeProcess = target.dataset.lgDeleteProcess;
    if (removeProcess) {
      const name = target.dataset.lgDeleteName || processes.find(p => p.id === removeProcess)?.name || 'Matriz de metas';
      await coachingShowDeleteModal({
        title: 'Eliminar matriz de metas',
        entityLabel: name,
        warning: 'Se eliminarán la matriz y todas sus metas de forma definitiva.',
        expectedText: 'ELIMINAR',
        confirmLabel: 'Eliminar matriz',
        onConfirm: async () => {
          await lgRequest('/api/life-goals?proceso=' + encodeURIComponent(removeProcess), 'DELETE');
          if (processId === removeProcess) processId = null;
          editingGoalId = null;
          syncUrl();
          await refresh('Matriz eliminada.');
          coachingShowConfirmToast({ title: 'Sesión eliminada con éxito', message: 'Se eliminó la matriz «' + name + '».' });
        },
      });
    }
  };

  container.innerHTML = '<section class="panel stacked"><p class="muted" role="status">Cargando matrices de metas…</p></section>';
  try {
    await load();
    render();
  } catch (error) {
    container.innerHTML = '<section class="panel"><h2>No pudimos cargar las matrices de metas</h2><p>' + lgHtml(error.message) +
      '</p><p class="small muted">Inicia sesión de nuevo o recarga la página.</p></section>';
  }
}

export function explorarMetas(target) {
  const sample = lgSampleProcess();
  target.innerHTML = lgProcessView(sample, { sample: true });
  target.onclick = async event => {
    const btn = event.target.closest('[data-lg-pdf]');
    if (!btn) return;
    btn.disabled = true;
    try { await lgDownloadPdf(sample); }
    finally { btn.disabled = false; }
  };
}
