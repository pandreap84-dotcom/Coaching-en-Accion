// Panel de gestión de Equipos de trabajo y sesiones conectadas (Coaching de Equipos, versión 120).
import { coachTabs, setupCoachTabs } from './coach-tabs.js';
import { logrosFormatScore } from './logros-model.js';

const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[ch]);

async function teamsReq(path, method = 'GET', payload) {
  const response = await fetch(path, {
    method,
    credentials: 'same-origin',
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json', 'X-Coach-Mode': '1' },
    ...(payload !== undefined ? { body: JSON.stringify(payload) } : {}),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'No se pudo completar la solicitud.');
  return data;
}

export async function fetchCoachTeams() {
  try {
    const data = await teamsReq('/api/coach-teams');
    return Array.isArray(data.teams) ? data.teams : [];
  } catch {
    return [];
  }
}

function parseMembers(raw) {
  return String(raw || '').split('\n').map(l => l.trim()).filter(Boolean).map(line => {
    const [name, role = '', strengthsRaw = ''] = line.split('|').map(s => s.trim());
    return {
      name,
      role,
      strengths: strengthsRaw ? strengthsRaw.split(',').map(s => s.trim()).filter(Boolean).slice(0, 5) : [],
    };
  }).filter(m => m.name);
}

function formatMembers(members = []) {
  return (members || []).map(m => {
    const parts = [m.name || ''];
    if (m.role || (m.strengths && m.strengths.length)) parts.push(m.role || '');
    if (m.strengths && m.strengths.length) parts.push(m.strengths.join(', '));
    return parts.join(' | ');
  }).join('\n');
}

function parseWheelLines(raw) {
  return String(raw || '').split('\n').map(l => l.trim()).filter(Boolean).map(line => {
    const [name, scoreRaw = ''] = line.split('|').map(s => s.trim());
    const num = Number(scoreRaw.replace(',', '.'));
    return { name, score: Number.isFinite(num) && num >= 1 && num <= 10 ? num : null };
  }).filter(item => item.name);
}

function formatWheelLines(factors = []) {
  return (factors || []).map(f => f.name + (typeof f.score === 'number' ? ' | ' + f.score : '')).join('\n');
}

const toolTitle = tool => ({
  rueda: 'Rueda de Equipos',
  diagnostico: 'Diagnóstico individual',
  adn: 'ADN del equipo',
  logros: 'Sesión de logros',
}[tool] || tool);

export async function setupCoachTeams(root, { notify } = {}) {
  const state = { teams: [], unlinked: [], archives: [], editingId: '' };

  async function reload(activeTab = 'equipos-lista') {
    const data = await teamsReq('/api/coach-teams');
    state.teams = data.teams || [];
    state.unlinked = data.unlinked || [];
    state.archives = data.archives || [];
    render(activeTab);
  }

  function renderTeam(team) {
    const linked = [
      ...(team.sessions?.rueda || []),
      ...(team.sessions?.adn || []),
      ...(team.sessions?.diagnostico || []),
      ...(team.sessions?.logros || []),
    ];
    const ruedaCount = team.sessions?.rueda?.length || 0;
    const retosCount = (team.sessions?.rueda || []).filter(s => s.retosStep > 0).length;
    const reinvCount = (team.sessions?.rueda || []).filter(s => s.hasReinvencion).length;
    const adnCount = team.sessions?.adn?.length || 0;
    const diagCount = team.sessions?.diagnostico?.length || 0;
    const logrosCount = team.sessions?.logros?.length || 0;
    const baseline = team.baseline || {};
    const wheelFactors = baseline.wheel?.factors || [];
    const wheelAvg = wheelFactors.length && wheelFactors.every(f => typeof f.score === 'number')
      ? logrosFormatScore(wheelFactors.reduce((acc, f) => acc + f.score, 0) / wheelFactors.length)
      : '';
    const archiveDocs = Array.isArray(baseline.archive?.documents) ? baseline.archive.documents : [];
    const archiveBaseUrl = baseline.archive?.url || '/coach?herramienta=discamus-recuperacion';

    return '<details class="team-result"' + (state.editingId === team.id || state.teams.length === 1 ? ' open' : '') + '>' +
      '<summary><strong>' + esc(team.name) + '</strong>' + (team.organization ? ' · ' + esc(team.organization) : '') +
      ' — ' + (team.members?.length || 0) + ' integrantes · ' + linked.length + ' sesiones conectadas' +
      (archiveDocs.length ? ' · ' + archiveDocs.length + ' doc. recuperados' : '') + '</summary>' +
      '<div class="team-round">' +
      (team.leaderName ? '<p class="small"><strong>Líder de equipo:</strong> ' + esc(team.leaderName) + '</p>' : '') +
      (team.notes ? '<p class="small muted">' + esc(team.notes) + '</p>' : '') +
      '<div class="actions" style="margin-bottom:.85rem">' +
      '<button class="button primary" type="button" data-team-new-logros="' + esc(team.id) + '">Crear Sesión de logros</button>' +
      '<a class="button" href="/coach?herramienta=rueda&amp;equipo=' + encodeURIComponent(team.id) + '#crear">Nueva Rueda</a>' +
      '<button class="button" type="button" data-team-edit="' + esc(team.id) + '">' + (state.editingId === team.id ? 'Cerrar edición' : 'Editar ficha y línea base') + '</button>' +
      '</div>' +
      (team.members?.length ? '<div style="margin-bottom:.8rem"><strong>Integrantes y fortalezas</strong><ul class="session-list" style="margin-top:.35rem">' +
        team.members.map(m => '<li><div><strong>' + esc(m.name) + '</strong>' + (m.role ? ' <span class="small muted">(' + esc(m.role) + ')</span>' : '') +
          (m.strengths?.length ? '<div class="small muted">✦ ' + m.strengths.map(esc).join(' · ') + '</div>' : '') + '</div></li>').join('') +
        '</ul></div>' : '') +
      ((wheelFactors.length || baseline.retos?.focus || baseline.reinvencion?.bridgeToLogros)
        ? '<div style="background:#f7f4ee;border:1px solid #e7e0d5;border-radius:12px;padding:.75rem .95rem;margin-bottom:.85rem">' +
          '<strong>Línea base registrada del equipo</strong>' +
          (wheelFactors.length ? '<p class="small" style="margin:.3rem 0 0"><strong>Rueda inicial:</strong> ' + wheelFactors.length + ' factores' + (wheelAvg ? ' · Promedio ' + esc(wheelAvg) + ' / 10' : '') + '</p>' : '') +
          (baseline.retos?.focus ? '<p class="small" style="margin:.25rem 0 0"><strong>Retos:</strong> ' + esc(baseline.retos.focus) + (baseline.retos.smartGoal ? ' · ' + esc(baseline.retos.smartGoal) : '') + '</p>' : '') +
          (baseline.reinvencion?.bridgeToLogros ? '<p class="small muted" style="margin:.25rem 0 0"><strong>Puente de Reinvención:</strong> ' + esc(baseline.reinvencion.bridgeToLogros) + '</p>' : '') +
          '</div>' : '') +
      (archiveDocs.length
        ? '<div style="background:#f2f7f5;border:1px solid #cfe0d9;border-radius:12px;padding:.75rem .95rem;margin-bottom:.85rem">' +
          '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:.5rem">' +
          '<strong>Sesiones recuperadas integradas (' + archiveDocs.length + ' documentos privados)</strong>' +
          '<a class="small" href="' + esc(archiveBaseUrl) + '">Abrir archivo completo →</a></div>' +
          '<ul class="session-list" style="margin-top:.45rem">' +
          archiveDocs.map(doc => '<li><a href="' + esc(archiveBaseUrl + '&documento=' + encodeURIComponent(doc.docKey || doc.id)) + '"><strong>' +
            esc(doc.title) + '</strong>' + (doc.fidelity ? '<span>' + esc(doc.fidelity) + '</span>' : '') + '</a></li>').join('') +
          '</ul></div>' : '') +
      '<p class="small muted"><strong>Sesiones activas en plataforma:</strong> Rueda (' + ruedaCount + ') · Retos (' + retosCount + ') · Reinvención (' + reinvCount + ') · ADN (' + adnCount + ') · Diagnóstico (' + diagCount + ') · Logros (' + logrosCount + ')</p>' +
      (linked.length ? '<ul class="session-list">' + linked.map(s => '<li><a href="' + esc(s.coachUrl) + '"><strong>' + esc(toolTitle(s.tool)) + '</strong><span>' +
        esc(s.name) + ' · ' + s.responses + (s.responses === 1 ? ' respuesta' : ' respuestas') + '</span></a>' +
        (s.retosUrl ? '<a href="' + esc(s.retosUrl) + '">Retos</a>' : '') +
        (s.reinvencionUrl ? '<a href="' + esc(s.reinvencionUrl) + '">Reinvención</a>' : '') +
        '<button class="button" type="button" data-unlink-team="' + esc(team.id) + '" data-unlink-tool="' + esc(s.tool) + '" data-unlink-id="' + esc(s.id) + '">Desvincular</button></li>').join('') + '</ul>'
        : '<p class="small muted">Aún no hay sesiones de la plataforma vinculadas a este equipo.</p>') +
      (state.unlinked.length ? '<form data-link-form="' + esc(team.id) + '" class="spaced" style="display:flex;flex-wrap:wrap;gap:.5rem;align-items:flex-end">' +
        '<label class="field" style="flex:1;min-width:230px;margin:0">Vincular sesión existente<select name="target" required><option value="">Selecciona una sesión…</option>' +
        state.unlinked.map(item => '<option value="' + esc(item.tool + '::' + item.id) + '">[' + esc(toolTitle(item.tool)) + '] ' + esc(item.name) + ' (' + item.responses + ' resp.)</option>').join('') +
        '</select></label><button class="button" type="submit">Vincular</button></form>' : '') +
      (state.editingId === team.id ? '<form data-edit-team-form="' + esc(team.id) + '" class="spaced" style="border-top:1px solid #e7e0d5;padding-top:.9rem">' +
        '<h4>Editar ' + esc(team.name) + '</h4>' +
        '<label class="field">Nombre del equipo *<input name="name" required maxlength="100" value="' + esc(team.name) + '"></label>' +
        '<label class="field">Organización<input name="organization" maxlength="120" value="' + esc(team.organization || '') + '"></label>' +
        '<label class="field">Líder de equipo<input name="leaderName" maxlength="100" value="' + esc(team.leaderName || '') + '"></label>' +
        '<label class="field">Notas del proceso<textarea name="notes" rows="2" maxlength="800">' + esc(team.notes || '') + '</textarea></label>' +
        '<label class="field">Integrantes (uno por línea: <code>Nombre | Rol | Fortaleza 1, Fortaleza 2...</code>)<textarea name="members" rows="4">' + esc(formatMembers(team.members)) + '</textarea></label>' +
        '<label class="field">Rueda inicial recuperada (opcional, uno por línea: <code>Factor | puntaje</code>)<textarea name="wheel" rows="4" placeholder="Estrategia | 6.5">' + esc(formatWheelLines(wheelFactors)) + '</textarea></label>' +
        '<label class="field">Foco de Retos (opcional)<input name="focus" maxlength="120" value="' + esc(baseline.retos?.focus || '') + '"></label>' +
        '<label class="field">Meta SMART de Retos (opcional)<input name="smartGoal" maxlength="600" value="' + esc(baseline.retos?.smartGoal || '') + '"></label>' +
        '<label class="field">Puente desde Reinvención hacia Logros (opcional)<textarea name="bridge" rows="2" maxlength="900">' + esc(baseline.reinvencion?.bridgeToLogros || '') + '</textarea></label>' +
        '<div class="actions"><button class="button primary" type="submit">Guardar cambios</button>' +
        '<button class="button" type="button" data-delete-team="' + esc(team.id) + '">Eliminar ficha</button></div></form>' : '') +
      '</div></details>';
  }

  function renderPendingArchives() {
    const pending = (state.archives || []).filter(arc => !arc.linkedTeamId);
    if (!pending.length) return '';
    return pending.map(arc =>
      '<div style="background:#f2f7f5;border:1px solid #b8d4c9;border-radius:14px;padding:1rem 1.15rem;margin-bottom:1rem">' +
      '<h3 style="margin:0 0 .35rem">Integrar equipo desde tu archivo privado: ' + esc(arc.label) + '</h3>' +
      '<p class="small muted" style="margin:0 0 .65rem">Encontramos <strong>' + arc.documentCount +
      ' documentos recuperados</strong> en tu base privada D1. Puedes crear la ficha unificada del equipo (con su Rueda base, integrantes, Retos, Reinvención y sesiones recuperadas) en un clic para pasar a la Sesión de logros.</p>' +
      '<div class="actions">' +
      '<button class="button primary" type="button" data-import-archive="' + esc(arc.collection) + '" data-import-open-logros="1">Integrar ' + esc(arc.label) + ' y crear Sesión de logros</button>' +
      '<button class="button" type="button" data-import-archive="' + esc(arc.collection) + '">Solo integrar ficha de ' + esc(arc.label) + '</button>' +
      '</div></div>'
    ).join('');
  }

  function render(initialTab = 'equipos-lista') {
    const pendingArchives = renderPendingArchives();
    root.innerHTML = '<h2>Equipos de trabajo</h2>' +
      '<p class="muted">Organiza y conecta por equipo todas las sesiones de Rueda de Equipos, Retos, Reinvención, ADN, Diagnóstico individual y Sesión de logros. Los datos que registres aquí se guardan únicamente en tu base privada.</p>' +
      coachTabs('Opciones de Equipos de trabajo', [['equipos-lista', 'Equipos (' + state.teams.length + ')'], ['equipos-crear', 'Agregar equipo']]) +
      '<section class="panel stacked" id="equipos-lista">' +
      pendingArchives +
      (state.teams.length ? state.teams.map(renderTeam).join('') : (!pendingArchives ? '<p class="muted">Todavía no has registrado equipos. Usa la pestaña «Agregar equipo» para crear el primero.</p>' : '')) +
      '</section>' +
      '<section class="panel stacked" id="equipos-crear" hidden><h3>Agregar nuevo equipo de trabajo</h3>' +
      '<form id="create-team-form">' +
      '<label class="field">Nombre del equipo *<input name="name" required maxlength="100" placeholder="Ej. Equipo Comercial o Comité Directivo"></label>' +
      '<label class="field">Organización<input name="organization" maxlength="120" placeholder="Ej. Empresa / Área"></label>' +
      '<label class="field">Líder de equipo (opcional)<input name="leaderName" maxlength="100"></label>' +
      '<label class="field">Notas del proceso<textarea name="notes" rows="2" maxlength="800"></textarea></label>' +
      '<label class="field">Integrantes (opcional, uno por línea: <code>Nombre | Rol | Fortaleza 1, Fortaleza 2...</code>)<textarea name="members" rows="4" placeholder="Nombre | Rol | Honestidad, Creatividad, Equidad"></textarea></label>' +
      '<label class="field">Rueda inicial recuperada (opcional, uno por línea: <code>Factor | puntaje</code>)<textarea name="wheel" rows="4" placeholder="Comunicación y resolución de conflictos | 7.5\nEstrategia | 6.5"></textarea></label>' +
      '<label class="field">Foco de Retos (opcional)<input name="focus" maxlength="120"></label>' +
      '<label class="field">Meta SMART de Retos (opcional)<input name="smartGoal" maxlength="600"></label>' +
      '<label class="field">Puente desde Reinvención hacia Logros (opcional)<textarea name="bridge" rows="2" maxlength="900"></textarea></label>' +
      '<div class="actions"><button class="button primary" type="submit">Guardar equipo</button></div></form></section>';

    setupCoachTabs(root, initialTab);

    root.querySelector('#create-team-form')?.addEventListener('submit', async event => {
      event.preventDefault();
      const form = event.target;
      const wheelFactors = parseWheelLines(form.elements.wheel.value);
      const focus = form.elements.focus.value.trim();
      const smartGoal = form.elements.smartGoal.value.trim();
      const bridge = form.elements.bridge.value.trim();
      const baseline = {};
      if (wheelFactors.length) baseline.wheel = { date: '', note: 'Rueda inicial registrada en la ficha del equipo.', factors: wheelFactors };
      if (focus || smartGoal) baseline.retos = { focus, smartGoal, indicator: '' };
      if (bridge) baseline.reinvencion = { date: '', bridgeToLogros: bridge };
      try {
        await teamsReq('/api/coach-teams', 'POST', {
          name: form.elements.name.value.trim(),
          organization: form.elements.organization.value.trim(),
          leaderName: form.elements.leaderName.value.trim(),
          notes: form.elements.notes.value.trim(),
          members: parseMembers(form.elements.members.value),
          baseline,
        });
        notify?.('Equipo creado correctamente.');
        await reload('equipos-lista');
      } catch (error) { notify?.(error.message, true); }
    });

    root.querySelectorAll('[data-team-edit]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.editingId = state.editingId === btn.dataset.teamEdit ? '' : btn.dataset.teamEdit;
        render('equipos-lista');
      });
    });

    root.querySelectorAll('[data-edit-team-form]').forEach(form => {
      form.addEventListener('submit', async event => {
        event.preventDefault();
        const id = form.dataset.editTeamForm;
        const wheelFactors = parseWheelLines(form.elements.wheel.value);
        const focus = form.elements.focus.value.trim();
        const smartGoal = form.elements.smartGoal.value.trim();
        const bridge = form.elements.bridge.value.trim();
        const baseline = {};
        if (wheelFactors.length) baseline.wheel = { date: '', note: 'Rueda inicial registrada en la ficha del equipo.', factors: wheelFactors };
        if (focus || smartGoal) baseline.retos = { focus, smartGoal, indicator: '' };
        if (bridge) baseline.reinvencion = { date: '', bridgeToLogros: bridge };
        try {
          await teamsReq('/api/coach-teams/' + encodeURIComponent(id), 'PUT', {
            name: form.elements.name.value.trim(),
            organization: form.elements.organization.value.trim(),
            leaderName: form.elements.leaderName.value.trim(),
            notes: form.elements.notes.value.trim(),
            members: parseMembers(form.elements.members.value),
            baseline,
          });
          state.editingId = '';
          notify?.('Equipo actualizado.');
          await reload('equipos-lista');
        } catch (error) { notify?.(error.message, true); }
      });
    });

    root.querySelectorAll('[data-delete-team]').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (!confirm('¿Eliminar esta ficha de equipo? Las sesiones existentes se conservan sin perder datos.')) return;
        try {
          await teamsReq('/api/coach-teams/' + encodeURIComponent(btn.dataset.deleteTeam), 'DELETE');
          state.editingId = '';
          notify?.('Ficha de equipo eliminada.');
          await reload('equipos-lista');
        } catch (error) { notify?.(error.message, true); }
      });
    });

    root.querySelectorAll('[data-link-form]').forEach(form => {
      form.addEventListener('submit', async event => {
        event.preventDefault();
        const teamId = form.dataset.linkForm;
        const [tool, sessionId] = String(form.elements.target.value || '').split('::');
        if (!tool || !sessionId) return;
        try {
          await teamsReq('/api/coach-teams/' + encodeURIComponent(teamId) + '/links', 'POST', { tool, sessionId });
          notify?.('Sesión vinculada al equipo.');
          await reload('equipos-lista');
        } catch (error) { notify?.(error.message, true); }
      });
    });

    root.querySelectorAll('[data-unlink-team]').forEach(btn => {
      btn.addEventListener('click', async () => {
        try {
          await teamsReq('/api/coach-teams/' + encodeURIComponent(btn.dataset.unlinkTeam) + '/links', 'DELETE', {
            tool: btn.dataset.unlinkTool,
            sessionId: btn.dataset.unlinkId,
          });
          notify?.('Sesión desvinculada.');
          await reload('equipos-lista');
        } catch (error) { notify?.(error.message, true); }
      });
    });

    root.querySelectorAll('[data-import-archive]').forEach(btn => {
      btn.addEventListener('click', async () => {
        btn.disabled = true;
        try {
          const imported = await teamsReq('/api/coach-teams/import-archive', 'POST', {
            collection: btn.dataset.importArchive || '',
          });
          if (btn.dataset.importOpenLogros === '1') {
            const created = await teamsReq('/api/coach-logros', 'POST', { teamId: imported.id });
            location.assign('/coach?herramienta=logros&id=' + encodeURIComponent(created.id));
            return;
          }
          notify?.('Equipo ' + imported.name + ' integrado desde tu archivo privado.');
          await reload('equipos-lista');
        } catch (error) {
          btn.disabled = false;
          notify?.(error.message, true);
        }
      });
    });

    root.querySelectorAll('[data-team-new-logros]').forEach(btn => {
      btn.addEventListener('click', async () => {
        try {
          const created = await teamsReq('/api/coach-logros', 'POST', { teamId: btn.dataset.teamNewLogros });
          location.assign('/coach?herramienta=logros&id=' + encodeURIComponent(created.id));
        } catch (error) { notify?.(error.message, true); }
      });
    });
  }

  await reload();
}
