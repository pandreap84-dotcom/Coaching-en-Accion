import {
  coachingEsc,
  coachingScrollTop,
  coachingStepNavHtml,
  coachingShowConfirmToast,
  coachingShowDeleteModal,
  coachingPdfLibrary,
  coachingCreatePdfWriter,
} from './coaching-ui.js';

const modalityLabels = {
  vida: 'Coaching de Vida',
  ejecutivo: 'Coaching Ejecutivo',
  equipos: 'Coaching de Equipos',
};

const statusLabels = {
  activo: 'Activo',
  pausado: 'Pausado',
  cerrado: 'Cerrado',
  archivado: 'Archivado',
  papelera: 'En papelera',
};

const stageStateLabels = {
  pendiente: 'Pendiente',
  en_curso: 'En curso',
  completada: 'Completada',
};

const toolLabels = {
  'inscripcion-vida': 'Inscripción y Acuerdo de Coaching',
  'prediagnostico-vida': 'Prediagnóstico de Coaching',
  'rueda-vida': 'Rueda de la Vida',
  'dafo-vida': 'DAFO Personal',
  'arbol': 'Árbol de la Vida',
  'disc': 'Test DISC',
  'metas-vida': 'Matriz de Metas',
  'comunicacion-ejecutiva': 'Comunicación y Regulación Emocional',
  'sesion-ejecutiva': 'Conversaciones de Liderazgo',
  'equipos': 'Organización del Equipo',
  'rueda': 'Rueda de Equipos',
  'diagnostico': 'Diagnóstico Individual del Equipo',
  'adn': 'ADN del Equipo',
  'retos': 'Retos del Equipo',
  'reinvencion': 'Reinvención (PHVA)',
  'logros': 'Sesión de Logros y Cierre',
};

const creatableTools = new Set([
  'inscripcion-vida', 'prediagnostico-vida', 'rueda-vida', 'dafo-vida', 'arbol', 'disc',
  'metas-vida', 'comunicacion-ejecutiva', 'sesion-ejecutiva', 'diagnostico', 'logros',
]);

const quickExploreByModality = {
  vida: [
    ['Inscripción y acuerdo', 'inscripcion-vida'],
    ['Prediagnóstico', 'prediagnostico-vida'],
    ['Rueda de la Vida', 'rueda-vida'],
    ['DAFO de vida', 'dafo-vida'],
    ['Árbol de la Vida', 'arbol'],
    ['Test DISC', 'disc'],
    ['Matriz de metas', 'metas-vida'],
  ],
  ejecutivo: [
    ['Comunicación y regulación', 'comunicacion-ejecutiva'],
    ['Conversaciones de liderazgo', 'sesion-ejecutiva'],
    ['Test DISC', 'disc'],
    ['Matriz de metas', 'metas-vida'],
  ],
  equipos: [
    ['Rueda de Equipos', 'rueda'],
    ['Diagnóstico individual', 'diagnostico'],
    ['ADN del equipo', 'adn'],
    ['Retos del equipo', 'retos'],
    ['Reinvención del equipo', 'reinvencion'],
    ['Sesión de logros', 'logros'],
  ],
};

const nitWeights = [3, 7, 13, 17, 19, 23, 29, 37, 41, 43, 47, 53, 59, 67, 71];

function calcNitDv(digits) {
  const clean = String(digits || '').replace(/\D/g, '');
  if (clean.length < 6 || clean.length > 15) return '';
  let sum = 0;
  for (let i = 0; i < clean.length; i++) sum += Number(clean[clean.length - 1 - i]) * nitWeights[i];
  const rem = sum % 11;
  return String(rem > 1 ? 11 - rem : rem);
}

function formatNit(digits, dv) {
  const clean = String(digits || '').replace(/\D/g, '');
  if (!clean) return '';
  const grouped = clean.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return dv !== '' ? grouped + '-' + dv : grouped;
}

function slugCode(val, fallback = '01') {
  return String(val || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toUpperCase().replace(/[^A-Z0-9]+/g, '').slice(0, 18) || fallback;
}

function formatDate(ts) {
  if (!ts) return '—';
  try {
    return new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(ts));
  } catch {
    return new Date(ts).toISOString().slice(0, 10);
  }
}

function formatShortDate(ts) {
  if (!ts) return '—';
  try {
    return new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium' }).format(new Date(ts));
  } catch {
    return new Date(ts).toISOString().slice(0, 10);
  }
}

async function apiJson(path, method = 'GET', body = null) {
  const response = await fetch(path, {
    method,
    headers: {
      'X-Coach-Mode': '1',
      ...(body !== null ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body !== null ? JSON.stringify(body) : undefined,
  });
  let data = {};
  try { data = await response.json(); } catch {}
  if (!response.ok) {
    const error = new Error(data.error || 'No se pudo completar la operación.');
    error.status = response.status;
    throw error;
  }
  return data;
}

async function deleteUnderlyingSession(toolKey, sessionId) {
  const enc = encodeURIComponent(sessionId);
  const lifeMap = {
    'rueda-vida': '/api/life-wheel',
    'dafo-vida': '/api/life-dafo',
    'arbol': '/api/life-tree',
    'comunicacion-ejecutiva': '/api/executive-communication',
    'sesion-ejecutiva': '/api/executive-leadership',
  };
  if (lifeMap[toolKey]) {
    return apiJson(lifeMap[toolKey] + '?sesion=' + enc, 'DELETE', { id: sessionId, confirm: 'ELIMINAR' });
  }
  if (toolKey === 'disc') {
    return apiJson('/api/disc-invitations', 'DELETE', { id: sessionId });
  }
  if (toolKey === 'metas-vida') {
    return apiJson('/api/life-goals?proceso=' + enc, 'DELETE');
  }
  if (toolKey === 'inscripcion-vida' || toolKey === 'prediagnostico-vida') {
    return apiJson('/api/life-intake/coach', 'POST', { id: sessionId, accion: 'eliminar', confirm: 'ELIMINAR' });
  }
  if (toolKey === 'diagnostico') {
    return apiJson('/api/diagnosis', 'DELETE', { id: sessionId });
  }
  if (toolKey === 'adn') {
    return apiJson('/api/adn/' + enc, 'DELETE');
  }
  if (toolKey === 'logros') {
    return apiJson('/api/coach-logros/' + enc, 'DELETE', { confirm: 'ELIMINAR' });
  }
  if (['rueda', 'retos', 'reinvencion'].includes(toolKey)) {
    return apiJson('/api/sessions/' + enc + '/delete-session', 'DELETE', { confirmation: 'ELIMINAR' });
  }
  throw new Error('Esta sesión debe eliminarse desde su herramienta correspondiente.');
}

async function copyToClipboard(text, label) {
  try {
    await navigator.clipboard.writeText(text);
    coachingShowConfirmToast({ title: 'Copiado', message: label + ' copiado al portapapeles.', duration: 2800 });
  } catch {
    coachingShowConfirmToast({ title: 'Copia manual', message: text, duration: 5000 });
  }
}

function summarizeSessionForDossier(session) {
  const s = session.summary || {};
  const lines = [];
  if (session.accessCode) lines.push({ label: 'Código de acceso', value: session.accessCode });
  if (session.submittedAt) lines.push({ label: 'Completada el', value: formatShortDate(session.submittedAt) });
  if (s.average != null) lines.push({ label: 'Promedio general', value: String(s.average) + ' / 10' });
  if (s.focus) lines.push({ label: 'Foco principal', value: String(s.focus) });
  if (s.goalCount != null) lines.push({ label: 'Metas registradas', value: String(s.goalCount) });
  if (s.total != null) lines.push({ label: 'Avance de respuestas', value: String(s.done ?? s.answered ?? 0) + ' de ' + String(s.total) });
  if (s.participantName) lines.push({ label: 'Participante', value: String(s.participantName) });
  if (s.dominant) lines.push({ label: 'Perfil dominante', value: String(s.dominant) });
  if (s.objective) lines.push({ label: 'Objetivo acordado', value: String(s.objective) });
  if (s.indicator) lines.push({ label: 'Indicador', value: String(s.indicator) });
  if (s.bridge) lines.push({ label: 'Puente a Logros', value: String(s.bridge) });
  if (s.contributions != null) lines.push({ label: 'Participantes con aportes', value: String(s.contributions) });
  if (s.submitted != null) lines.push({ label: 'Formatos de Observador recibidos', value: String(s.submitted) });
  if (s.closing?.learning) lines.push({ label: 'Aprendizaje de cierre', value: String(s.closing.learning) });
  if (s.closing?.agreement) lines.push({ label: 'Acuerdo de continuidad', value: String(s.closing.agreement) });
  if (!lines.length) {
    lines.push({ label: 'Estado actual', value: stageStateLabels[session.liveStatus] || session.liveStatus || 'Pendiente' });
  }
  return lines;
}

// ---------------------------------------------------------------------------
// Exportación PDF Ejecutiva del Dossier de Proceso (Etapa 6)
// ---------------------------------------------------------------------------
export function buildProcessDossierPdf(Pdf, detail, config = null) {
  const dossier = config || detail.dossier || {};
  const includedSet = new Set(
    Array.isArray(dossier.includedStages) && dossier.includedStages.length
      ? dossier.includedStages
      : ['acercamiento', 'diagnostico', 'retos', 'reinvencion', 'logros']
  );
  const excludedSessions = new Set(Array.isArray(dossier.excludedSessions) ? dossier.excludedSessions : []);
  const modalityName = modalityLabels[detail.modality] || detail.modality;
  const stages = Array.isArray(detail.stages) ? detail.stages : [];
  const completedStages = stages.filter(s => s.status === 'completada').length;
  const totalSessions = stages.reduce((acc, s) => acc + (s.sessions?.length || 0), 0);
  const completedSessions = stages.reduce(
    (acc, s) => acc + (s.sessions || []).filter(item => item.liveStatus === 'completada').length,
    0
  );

  const w = coachingCreatePdfWriter(Pdf, 'Informe Final de Proceso · ' + modalityName);

  const title = dossier.title?.trim() || ('Dossier Ejecutivo de ' + modalityName);
  const subtitle = 'Folio ' + detail.folioKey + ' · Consolidado integral de las 6 etapas del proceso de coaching.';
  const metaPairs = [
    ['Modalidad', modalityName],
    ['Identificación / Folio', detail.displayLabel],
    ['Clave técnica', detail.folioKey],
    ['Estado del proceso', statusLabels[detail.status] || detail.status],
    ['Organización', detail.organization || (detail.modality === 'equipos' ? detail.displayName : 'Proceso individual')],
    ['Líder / Contacto', detail.leaderName || detail.email || '—'],
    ['Fecha de apertura', formatShortDate(detail.createdAt)],
    ['Fecha del informe', formatShortDate(Date.now())],
  ];
  const kpis = [
    { label: 'Etapas completadas', value: completedStages + ' / 6', note: 'Ruta oficial de 6 etapas', accent: w.colors.green },
    { label: 'Sesiones registradas', value: String(totalSessions), note: completedSessions + ' completadas', accent: w.colors.greenMid },
    { label: 'Hitos en bitácora', value: String((detail.timeline || []).length), note: 'Seguimiento cronológico', accent: w.colors.goldDark },
    { label: 'Estado del folio', value: statusLabels[detail.status] || 'Activo', note: detail.cycleLabel ? 'Ciclo ' + detail.cycleLabel : 'Ciclo principal', accent: w.colors.green },
  ];

  w.coverHeader({ title, subtitle, metaPairs, kpis });

  // Sección 1: Resumen Ejecutivo y Semáforo de las 6 Etapas
  w.sectionHeader('1', 'Panorama General y Semáforo de las 6 Etapas',
    'Estado actual de avance en cada etapa del proceso y síntesis ejecutiva del coach.');

  if (dossier.executiveSummary?.trim()) {
    w.drawCard({
      title: 'Resumen ejecutivo del proceso',
      badge: modalityName,
      accent: w.colors.green,
      fill: w.colors.paper,
      body: dossier.executiveSummary,
    });
  } else if (detail.notes?.trim()) {
    w.drawCard({
      title: 'Contexto del folio',
      badge: 'Referencia',
      accent: w.colors.gold,
      fill: w.colors.paper,
      body: detail.notes,
    });
  }

  const stageRows = stages.map(st => [
    st.label,
    stageStateLabels[st.status] || st.status,
    String((st.sessions || []).length),
    st.note?.trim() || st.description || '—',
  ]);
  w.drawTable(
    ['Etapa', 'Estado', 'Sesiones', 'Síntesis / Alcance'],
    stageRows,
    [40, 26, 20, w.contentWidth - 86],
    ['left', 'center', 'center', 'left']
  );

  // Sección 2: Detalle por Etapa Seleccionada
  let sectionNum = 2;
  const selectedStages = stages.filter(st => st.key !== 'informe' && includedSet.has(st.key));
  if (selectedStages.length) {
    w.ensure(95);
    w.sectionHeader(String(sectionNum++), 'Recorrido Detallado por Etapa',
      'Evidencia de herramientas aplicadas, avances y observaciones registradas en el folio.');
    for (const st of selectedStages) {
      const visibleSessions = (st.sessions || []).filter(
        sess => !excludedSessions.has(sess.toolKey + ':' + sess.sessionId)
      );
      w.ensure(visibleSessions.length ? 76 : 36);
      w.subHeading(st.label, stageStateLabels[st.status] || st.status, st.status);
      if (st.note?.trim()) {
        w.paragraph('Observación del coach: ' + st.note, { muted: false });
      }
      if (!visibleSessions.length) {
        w.paragraph('Sin sesiones registradas o seleccionadas en esta etapa.', { muted: true });
        continue;
      }
      for (const sess of visibleSessions) {
        w.drawCard({
          title: sess.title || sess.toolLabel,
          badge: stageStateLabels[sess.liveStatus] || sess.liveStatus || 'Pendiente',
          accent: sess.liveStatus === 'completada' ? w.colors.green : w.colors.gold,
          fill: w.colors.paper,
          meta: 'Herramienta: ' + (sess.toolLabel || toolLabels[sess.toolKey] || sess.toolKey),
          lines: summarizeSessionForDossier(sess),
        });
      }
    }
  }

  // Sección 3: Línea de tiempo del folio
  const timeline = Array.isArray(detail.timeline) ? detail.timeline.slice(0, 18) : [];
  if (timeline.length) {
    w.sectionHeader(String(sectionNum++), 'Línea de Tiempo del Proceso',
      'Registro cronológico de aperturas, sesiones completadas y notas de seguimiento.');
    const tRows = timeline.map(ev => [
      formatShortDate(ev.at),
      ev.stageKey ? ev.stageKey.toUpperCase() : 'FOLIO',
      ev.title || 'Hito',
      ev.detail || '—',
    ]);
    w.drawTable(
      ['Fecha', 'Etapa', 'Evento / Hito', 'Detalle'],
      tRows,
      [28, 28, 54, w.contentWidth - 110],
      ['left', 'center', 'left', 'left']
    );
  }

  // Sección 4: Conclusiones y Recomendaciones
  w.sectionHeader(String(sectionNum++), 'Conclusiones y Recomendaciones de Continuidad',
    'Hallazgos clave del proceso y próximos pasos sugeridos para sostener los logros.');
  w.drawCard({
    title: 'Conclusiones principales',
    badge: 'Cierre',
    accent: w.colors.green,
    fill: w.colors.paper,
    body: dossier.conclusions?.trim() || 'Pendiente por documentar conclusiones finales en Etapa 6.',
  });
  w.drawCard({
    title: 'Recomendaciones y próximos pasos',
    badge: 'Continuidad',
    accent: w.colors.gold,
    fill: w.colors.sand,
    body: dossier.recommendations?.trim() || 'Pendiente por documentar recomendaciones de seguimiento.',
  });

  return w.finish('Paola Andrea Peña · Dossier ' + detail.folioKey);
}

// ---------------------------------------------------------------------------
// Interfaz Principal de Procesos + Explorador Navegable de 6 Etapas
// ---------------------------------------------------------------------------
export async function setupCoachProcesos(root, { html = coachingEsc } = {}) {
  const esc = html || coachingEsc;
  const state = {
    view: 'list',
    folioId: null,
    stageKey: 'acercamiento',
    showTimeline: false,
    showCreate: false,
    showEditMeta: false,
    filters: { q: '', modality: '', status: 'activo' },
    listData: null,
    detail: null,
    lastCreatedSession: null,
    dossierDraft: null,
    importOpenId: null,
  };

  function readUrlState() {
    const p = new URLSearchParams(location.search);
    const folio = p.get('folio');
    const etapa = p.get('etapa');
    if (folio && /^[a-f0-9]{32}$/.test(folio)) {
      state.view = 'detail';
      state.folioId = folio;
      state.stageKey = ['acercamiento', 'diagnostico', 'retos', 'reinvencion', 'logros', 'informe'].includes(etapa)
        ? etapa : 'acercamiento';
      state.showTimeline = p.get('vista') === 'linea-tiempo';
    } else {
      state.view = 'list';
      state.folioId = null;
      state.showTimeline = false;
    }
  }

  function pushUrlState() {
    const u = new URL('/coach', location.origin);
    u.searchParams.set('herramienta', 'procesos');
    if (state.view === 'detail' && state.folioId) {
      u.searchParams.set('folio', state.folioId);
      u.searchParams.set('etapa', state.stageKey);
      if (state.showTimeline) u.searchParams.set('vista', 'linea-tiempo');
    }
    history.replaceState(null, '', u.pathname + u.search);
  }

  async function loadList() {
    const qs = new URLSearchParams();
    if (state.filters.q.trim()) qs.set('q', state.filters.q.trim());
    if (state.filters.modality) qs.set('modality', state.filters.modality);
    if (state.filters.status) qs.set('status', state.filters.status);
    state.listData = await apiJson('/api/coach-processes' + (qs.toString() ? '?' + qs.toString() : ''));
  }

  async function loadDetail(id) {
    state.detail = await apiJson('/api/coach-processes/' + encodeURIComponent(id));
    state.dossierDraft = {
      title: state.detail.dossier.title || '',
      executiveSummary: state.detail.dossier.executiveSummary || '',
      conclusions: state.detail.dossier.conclusions || '',
      recommendations: state.detail.dossier.recommendations || '',
      includedStages: [...(state.detail.dossier.includedStages || ['acercamiento', 'diagnostico', 'retos', 'reinvencion', 'logros'])],
      excludedSessions: [...(state.detail.dossier.excludedSessions || [])],
    };
  }

  function trafficLightHtml(progress) {
    return '<div class="prc-traffic-row" aria-label="Semáforo de 6 etapas">' +
      progress.map(st =>
        '<span class="prc-stage-pill prc-stage-pill--' + esc(st.status) + '" title="' + esc(st.label + ': ' + (stageStateLabels[st.status] || st.status)) + '">' +
          '<span class="prc-dot prc-dot--' + esc(st.status) + '" aria-hidden="true"></span>' +
          esc(st.number + '. ' + st.label.replace(/^\d+\.\s*/, '')) +
          (st.count ? ' (' + st.count + ')' : '') +
        '</span>'
      ).join('') +
    '</div>';
  }

  function renderCreateForm() {
    if (!state.showCreate) return '';
    return '<section class="panel stacked" id="prc-create-panel" aria-labelledby="prc-create-title">' +
      '<div class="prc-header"><div><h3 id="prc-create-title">Crear nuevo folio de proceso</h3>' +
      '<p>Cada folio agrupa el proceso completo en 6 etapas con clave única por ID o NIT.</p></div>' +
      '<button class="button" type="button" data-prc-toggle-create>Cerrar</button></div>' +
      '<form id="prc-create-form" class="stacked">' +
        '<div class="prc-form-grid">' +
          '<label class="field">Modalidad *' +
            '<select name="modality" data-prc-create-mod>' +
              '<option value="vida">Coaching de Vida</option>' +
              '<option value="ejecutivo">Coaching Ejecutivo</option>' +
              '<option value="equipos">Coaching de Equipos</option>' +
            '</select>' +
          '</label>' +
          '<label class="field"><span data-prc-name-label>Nombre completo del coachee *</span>' +
            '<input name="displayName" required maxlength="120" placeholder="Ej. Ana María Gómez">' +
          '</label>' +
          '<label class="field"><span data-prc-doc-label>Cédula / ID (opcional: vacío genera folio automático)</span>' +
            '<input name="docId" maxlength="30" placeholder="Ej. 1023456789">' +
          '</label>' +
          '<label class="field" data-prc-team-only hidden>Código corto del equipo (opcional)' +
            '<input name="teamCode" maxlength="18" placeholder="Ej. DISCAMUS o 01">' +
          '</label>' +
          '<label class="field" data-prc-team-only hidden>Organización' +
            '<input name="organization" maxlength="120" placeholder="Nombre de la empresa">' +
          '</label>' +
          '<label class="field" data-prc-team-only hidden>Líder del equipo' +
            '<input name="leaderName" maxlength="100" placeholder="Nombre del líder">' +
          '</label>' +
          '<label class="field" data-prc-person-only>Correo electrónico' +
            '<input name="email" type="email" maxlength="180" placeholder="coachee@correo.com">' +
          '</label>' +
          '<label class="field">Ciclo opcional (si repite proceso)' +
            '<input name="cycleLabel" maxlength="10" placeholder="Ej. C2">' +
          '</label>' +
        '</div>' +
        '<label class="field">Notas iniciales del proceso' +
          '<textarea name="notes" rows="2" maxlength="2000" placeholder="Contexto, objetivos iniciales o acuerdos generales"></textarea>' +
        '</label>' +
        '<div class="prc-preview-box" data-prc-preview>' +
          '<span>Vista previa del folio: <strong>Completa el nombre para ver la etiqueta</strong></span>' +
          '<span class="prc-code" data-prc-preview-key>—</span>' +
        '</div>' +
        '<p class="muted" role="alert" data-prc-create-error hidden></p>' +
        '<div class="actions">' +
          '<button class="button primary" type="submit">Crear folio y abrir 6 etapas</button>' +
          '<button class="button" type="button" data-prc-toggle-create>Cancelar</button>' +
        '</div>' +
      '</form>' +
    '</section>';
  }

  function renderListView() {
    const data = state.listData || { processes: [], unlinkedTeams: [] };
    const unlinked = data.unlinkedTeams || [];
    const processes = data.processes || [];

    const importBanner = unlinked.length
      ? '<section class="prc-import-banner" aria-label="Equipos existentes sin folio">' +
          '<div><p class="prc-kicker">Migración segura sin pérdida de datos</p>' +
          '<strong>Equipos existentes disponibles para importar a un folio de 6 etapas</strong>' +
          '<p class="muted">Vincula automáticamente sus sesiones previas (Rueda, Diagnóstico, ADN, Retos, Reinvención, Logros) sin duplicar ni borrar nada.</p></div>' +
          unlinked.map(t => {
            const open = state.importOpenId === t.id;
            return '<div class="prc-import-row">' +
              '<div><strong>' + esc(t.name) + '</strong>' +
                (t.organization ? ' · <span class="muted">' + esc(t.organization) + '</span>' : '') +
                '<br><span class="muted">' + esc(String(t.linkedSessions || 0)) + ' sesiones previas vinculadas en Equipos</span></div>' +
              (open
                ? '<form class="prc-import-inline" data-prc-import-form="' + esc(t.id) + '">' +
                    '<input name="docId" required placeholder="NIT (ej. 900123456)" aria-label="NIT de ' + esc(t.name) + '">' +
                    '<button class="button primary" type="submit">Crear folio e importar</button>' +
                    '<button class="button" type="button" data-prc-import-cancel>Cancelar</button>' +
                  '</form>'
                : '<button class="button primary" type="button" data-prc-import-open="' + esc(t.id) + '">Importar equipo en 1 clic</button>') +
            '</div>';
          }).join('') +
        '</section>'
      : '';

    const cardsHtml = processes.length
      ? '<div class="prc-folio-list">' + processes.map(p => {
          const isArchived = p.status === 'archivado';
          const isTrash = p.status === 'papelera';
          return '<article class="prc-folio-card">' +
            '<div class="prc-folio-top">' +
              '<div class="prc-folio-info">' +
                '<h3 class="prc-folio-title"><a href="/coach?herramienta=procesos&folio=' + esc(p.id) + '" data-prc-open="' + esc(p.id) + '">' + esc(p.displayLabel) + '</a></h3>' +
                '<div class="prc-folio-meta">' +
                  '<span class="prc-badge prc-badge--' + esc(p.modality) + '">' + esc(modalityLabels[p.modality] || p.modality) + '</span>' +
                  '<span class="prc-code">' + esc(p.folioKey) + '</span>' +
                  '<span class="prc-badge ' + (isTrash ? 'prc-badge--papelera' : 'prc-badge--status') + '">' + esc(statusLabels[p.status] || p.status) + '</span>' +
                  '<span>' + esc(String(p.sessionCount || 0)) + ' ' + (p.sessionCount === 1 ? 'sesión' : 'sesiones') + '</span>' +
                  '<span>Actualizado: ' + esc(formatShortDate(p.updatedAt)) + '</span>' +
                '</div>' +
              '</div>' +
              '<div class="prc-folio-actions">' +
                '<button class="button primary" type="button" data-prc-open="' + esc(p.id) + '">Abrir</button>' +
                (!isTrash
                  ? '<button class="button" type="button" data-prc-folio-action="' + (isArchived ? 'unarchive' : 'archive') + '" data-prc-id="' + esc(p.id) + '">' + (isArchived ? 'Reactivar' : 'Archivar') + '</button>'
                  : '') +
                '<button class="button" type="button" data-prc-folio-action="' + (isTrash ? 'restore' : 'trash') + '" data-prc-id="' + esc(p.id) + '">' + (isTrash ? 'Restaurar' : 'Papelera') + '</button>' +
                '<button class="button danger" type="button" data-prc-delete-folio="' + esc(p.id) + '" data-prc-delete-key="' + esc(p.folioKey) + '" data-prc-delete-label="' + esc(p.displayLabel) + '">Eliminar</button>' +
              '</div>' +
            '</div>' +
            trafficLightHtml(p.stageProgress || []) +
          '</article>';
        }).join('') + '</div>'
      : '<section class="panel"><p class="muted">No hay folios que coincidan con este filtro. Crea uno nuevo con «+ Nuevo folio» o cambia el estado de búsqueda.</p></section>';

    root.innerHTML =
      '<div class="prc-shell">' +
        '<section class="panel">' +
          '<div class="prc-header">' +
            '<div>' +
              '<p class="prc-kicker">Panel centralizado · Ruta oficial de 6 etapas</p>' +
              '<h2>Procesos de Coaching (Folios)</h2>' +
              '<p>Organiza cada coachee o equipo por ID o NIT con semáforo de avance, línea de tiempo y Dossier PDF final.</p>' +
            '</div>' +
            '<div class="actions">' +
              '<button class="button primary" type="button" data-prc-toggle-create>' + (state.showCreate ? 'Ocultar formulario' : '+ Nuevo folio') + '</button>' +
            '</div>' +
          '</div>' +
        '</section>' +
        renderCreateForm() +
        importBanner +
        '<section class="panel prc-toolbar">' +
          '<div class="prc-search-row">' +
            '<input type="search" id="prc-search-input" value="' + esc(state.filters.q) + '" placeholder="Buscar por nombre, cédula/ID, NIT, empresa o correo…" aria-label="Buscar folios">' +
            '<div class="prc-pills" role="group" aria-label="Filtrar por estado">' +
              [['activo', 'Activos'], ['archivado', 'Archivados'], ['papelera', 'Papelera'], ['all', 'Todos']].map(([val, lbl]) =>
                '<button type="button" class="prc-pill' + (state.filters.status === val ? ' active' : '') + '" data-prc-status-filter="' + val + '">' + lbl + '</button>'
              ).join('') +
            '</div>' +
          '</div>' +
          '<div class="prc-pills" role="group" aria-label="Filtrar por modalidad">' +
            [['', 'Todas las modalidades'], ['vida', 'Coaching de Vida'], ['ejecutivo', 'Coaching Ejecutivo'], ['equipos', 'Coaching de Equipos']].map(([val, lbl]) =>
              '<button type="button" class="prc-pill' + (state.filters.modality === val ? ' active' : '') + '" data-prc-mod-filter="' + val + '">' + lbl + '</button>'
            ).join('') +
          '</div>' +
          '<div class="prc-legend">' +
            '<span><span class="prc-dot"></span> Pendiente</span>' +
            '<span><span class="prc-dot prc-dot--en_curso"></span> En curso</span>' +
            '<span><span class="prc-dot prc-dot--completada"></span> Completada</span>' +
          '</div>' +
        '</section>' +
        cardsHtml +
      '</div>';

    wireCreatePreview();
  }

  function wireCreatePreview() {
    const form = root.querySelector('#prc-create-form');
    if (!form) return;
    const modSel = form.querySelector('[data-prc-create-mod]');
    const update = () => {
      const mod = modSel.value;
      const isTeam = mod === 'equipos';
      form.querySelector('[data-prc-name-label]').textContent = isTeam ? 'Nombre del equipo *' : 'Nombre completo del coachee *';
      form.querySelector('[data-prc-doc-label]').textContent = isTeam
        ? 'NIT de la empresa * (6 a 15 dígitos, con o sin DV)'
        : 'Cédula / ID (opcional: vacío genera folio automático)';
      form.querySelectorAll('[data-prc-team-only]').forEach(el => { el.hidden = !isTeam; });
      form.querySelectorAll('[data-prc-person-only]').forEach(el => { el.hidden = isTeam; });
      const name = (form.elements.displayName.value || '').trim();
      const rawDoc = (form.elements.docId.value || '').trim();
      const cycle = slugCode(form.elements.cycleLabel.value || '', '').slice(0, 10);
      const previewEl = form.querySelector('[data-prc-preview]');
      if (!name) {
        previewEl.innerHTML = '<span>Vista previa del folio: <strong>Completa el nombre para ver la etiqueta</strong></span><span class="prc-code">—</span>';
        return;
      }
      if (isTeam) {
        const base = rawDoc.includes('-') ? rawDoc.split('-')[0] : rawDoc;
        const digits = base.replace(/\D/g, '');
        const dv = calcNitDv(digits);
        const tCode = slugCode(form.elements.teamCode.value || name, '01');
        const key = digits.length >= 6 ? digits + '-EQ-' + tCode + (cycle ? '-' + cycle : '') : 'Ingresa el NIT (6-15 dígitos)';
        const label = digits.length >= 6 ? name + ' · NIT ' + formatNit(digits, dv) : name;
        previewEl.innerHTML = '<span>Etiqueta: <strong>' + esc(label) + '</strong></span><span class="prc-code">' + esc(key) + '</span>';
      } else {
        const cleanDoc = rawDoc.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]/g, '');
        const prefix = mod === 'vida' ? 'VID' : 'EJE';
        const key = cleanDoc ? cleanDoc + (cycle ? '-' + cycle : '') : prefix + '-' + new Date().getFullYear() + '-AUTO' + (cycle ? '-' + cycle : '');
        previewEl.innerHTML = '<span>Etiqueta: <strong>' + esc(name + ' · ID ' + key) + '</strong></span><span class="prc-code">' + esc(key) + '</span>';
      }
    };
    form.addEventListener('input', update);
    modSel.addEventListener('change', update);
    update();
  }

  function renderDetailView() {
    const d = state.detail;
    if (!d) return;
    const stages = d.stages || [];
    const currentStage = stages.find(s => s.key === state.stageKey) || stages[0];
    const modTitle = modalityLabels[d.modality] || d.modality;
    const quickTools = quickExploreByModality[d.modality] || [];
    const navSteps = stages.map(s => ({ id: s.key, label: s.label, shortLabel: s.label.replace(/^\d+\.\s*/, '') }));

    const breadcrumbs =
      '<nav class="prc-breadcrumbs" aria-label="Migas de pan">' +
        '<button type="button" data-prc-back-list>Procesos</button>' +
        '<span aria-hidden="true">›</span>' +
        '<span>' + esc(modTitle) + '</span>' +
        '<span aria-hidden="true">›</span>' +
        '<button type="button" data-prc-stage="acercamiento">' + esc(d.displayLabel) + '</button>' +
        '<span aria-hidden="true">›</span>' +
        '<strong>' + esc(state.showTimeline ? 'Línea de tiempo' : currentStage.label) + '</strong>' +
      '</nav>';

    const sidebar =
      '<aside class="prc-sidebar">' +
        '<div class="prc-sidebar-card">' +
          '<div class="prc-folio-meta">' +
            '<span class="prc-badge prc-badge--' + esc(d.modality) + '">' + esc(modTitle) + '</span>' +
            '<span class="prc-badge ' + (d.status === 'papelera' ? 'prc-badge--papelera' : 'prc-badge--status') + '">' + esc(statusLabels[d.status] || d.status) + '</span>' +
          '</div>' +
          '<h3>' + esc(d.displayLabel) + '</h3>' +
          '<span class="prc-code">' + esc(d.folioKey) + '</span>' +
          (d.organization ? '<p class="muted" style="margin:0;font-size:.85rem;">Org.: ' + esc(d.organization) + '</p>' : '') +
          (d.email ? '<p class="muted" style="margin:0;font-size:.85rem;">' + esc(d.email) + '</p>' : '') +
          '<div class="prc-folio-actions">' +
            '<button class="button" type="button" data-prc-toggle-edit>' + (state.showEditMeta ? 'Cerrar edición' : 'Editar datos') + '</button>' +
            (d.status !== 'papelera'
              ? '<button class="button" type="button" data-prc-folio-action="' + (d.status === 'archivado' ? 'unarchive' : 'archive') + '" data-prc-id="' + esc(d.id) + '">' + (d.status === 'archivado' ? 'Reactivar' : 'Archivar') + '</button>'
              : '') +
            '<button class="button" type="button" data-prc-folio-action="' + (d.status === 'papelera' ? 'restore' : 'trash') + '" data-prc-id="' + esc(d.id) + '">' + (d.status === 'papelera' ? 'Restaurar' : 'Papelera') + '</button>' +
            '<button class="button danger" type="button" data-prc-delete-folio="' + esc(d.id) + '" data-prc-delete-key="' + esc(d.folioKey) + '" data-prc-delete-label="' + esc(d.displayLabel) + '">Eliminar</button>' +
          '</div>' +
        '</div>' +
        '<div class="prc-sidebar-card">' +
          '<h3>Etapas del proceso</h3>' +
          '<nav class="prc-stage-nav" aria-label="6 etapas del folio">' +
            stages.map(st =>
              '<button type="button" class="prc-stage-btn' + (!state.showTimeline && st.key === currentStage.key ? ' active' : '') + '" data-prc-stage="' + esc(st.key) + '">' +
                '<span class="prc-stage-btn-left"><span class="prc-dot prc-dot--' + esc(st.status) + '"></span>' + esc(st.label) + '</span>' +
                '<span class="prc-count">' + esc(String(st.sessions.length)) + '</span>' +
              '</button>'
            ).join('') +
            '<button type="button" class="prc-stage-btn' + (state.showTimeline ? ' active' : '') + '" data-prc-open-timeline>' +
              '<span class="prc-stage-btn-left"><span class="prc-dot prc-dot--completada"></span>Línea de tiempo</span>' +
              '<span class="prc-count">' + esc(String((d.timeline || []).length)) + '</span>' +
            '</button>' +
          '</nav>' +
        '</div>' +
        '<div class="prc-sidebar-card">' +
          '<h3>Explorador rápido (práctica)</h3>' +
          '<p class="muted" style="margin:0;font-size:.82rem;">Abre la vista del cliente sin crear sesiones reales.</p>' +
          '<div class="prc-quick-links">' +
            quickTools.map(([lbl, key]) =>
              '<a href="/coach?explorar=' + esc(key) + '" target="_blank" rel="noopener"><span>' + esc(lbl) + '</span><span aria-hidden="true">↗</span></a>'
            ).join('') +
          '</div>' +
        '</div>' +
      '</aside>';

    const editMetaHtml = state.showEditMeta
      ? '<section class="panel stacked">' +
          '<h3>Editar datos del folio</h3>' +
          '<form id="prc-edit-meta-form" class="stacked">' +
            '<div class="prc-form-grid">' +
              '<label class="field">Nombre visible *<input name="displayName" required maxlength="120" value="' + esc(d.displayName) + '"></label>' +
              '<label class="field">Organización<input name="organization" maxlength="120" value="' + esc(d.organization) + '"></label>' +
              '<label class="field">Correo electrónico<input name="email" maxlength="180" value="' + esc(d.email) + '"></label>' +
              '<label class="field">Líder / Contacto<input name="leaderName" maxlength="100" value="' + esc(d.leaderName) + '"></label>' +
              '<label class="field">Estado operativo<select name="status">' +
                ['activo', 'pausado', 'cerrado'].map(st => '<option value="' + st + '"' + (d.status === st ? ' selected' : '') + '>' + statusLabels[st] + '</option>').join('') +
              '</select></label>' +
            '</div>' +
            '<label class="field">Notas generales<textarea name="notes" rows="2" maxlength="2000">' + esc(d.notes) + '</textarea></label>' +
            '<div class="actions">' +
              '<button class="button primary" type="submit">Guardar datos del folio</button>' +
              '<button class="button" type="button" data-prc-toggle-edit>Cancelar</button>' +
            '</div>' +
          '</form>' +
        '</section>'
      : '';

    let mainBody = '';
    if (state.showTimeline) {
      mainBody = renderTimelinePanel(d);
    } else if (currentStage.key === 'informe') {
      mainBody = renderDossierStage(d, currentStage, navSteps);
    } else {
      mainBody = renderOperationalStage(d, currentStage, navSteps);
    }

    root.innerHTML =
      '<div class="prc-shell">' +
        breadcrumbs +
        '<div class="prc-explorer-grid">' +
          sidebar +
          '<div class="prc-main">' + editMetaHtml + mainBody + '</div>' +
        '</div>' +
      '</div>';
  }

  function renderTimelinePanel(d) {
    const events = d.timeline || [];
    return '<section class="panel stacked">' +
      '<div class="prc-stage-head"><div><h2>Línea de tiempo del folio</h2>' +
      '<p class="muted">Cronología completa de sesiones, cambios de estado y notas del coach.</p></div>' +
      '<button class="button" type="button" data-prc-stage="' + esc(state.stageKey) + '">Volver a la etapa</button></div>' +
      '<form id="prc-timeline-form" class="stacked">' +
        '<div class="prc-form-grid">' +
          '<label class="field">Título del hito o nota *<input name="title" required maxlength="160" placeholder="Ej. Sesión de seguimiento mensual"></label>' +
          '<label class="field">Etapa asociada<select name="stageKey"><option value="">General del folio</option>' +
            (d.stages || []).map(st => '<option value="' + esc(st.key) + '">' + esc(st.label) + '</option>').join('') +
          '</select></label>' +
        '</div>' +
        '<label class="field">Detalle<textarea name="detail" rows="2" maxlength="500" placeholder="Acuerdos, hallazgos o tareas para la próxima sesión"></textarea></label>' +
        '<div class="actions"><button class="button primary" type="submit">Agregar a la línea de tiempo</button></div>' +
      '</form>' +
      (events.length
        ? '<ul class="prc-timeline-list">' + events.map(ev =>
            '<li class="prc-timeline-item">' +
              '<div><strong>' + esc(ev.title) + '</strong>' +
                (ev.stageKey ? ' <span class="prc-badge prc-badge--status">' + esc(ev.stageKey) + '</span>' : '') +
                (ev.detail ? '<p style="margin:.25rem 0 0;font-size:.9rem;">' + esc(ev.detail) + '</p>' : '') +
                '<p class="muted" style="margin:.2rem 0 0;font-size:.8rem;">' + esc(formatDate(ev.at)) + '</p>' +
              '</div>' +
              (ev.kind === 'nota'
                ? '<button class="button" type="button" data-prc-del-timeline="' + esc(ev.id) + '">Quitar</button>'
                : '') +
            '</li>'
          ).join('') + '</ul>'
        : '<p class="muted">Aún no hay hitos registrados.</p>') +
    '</section>';
  }

  function renderOperationalStage(d, stage, navSteps) {
    const manualState = d.stageConfig?.stageStates?.[stage.key] || '';
    const creatableInStage = (stage.enabledTools || []).filter(t => creatableTools.has(t));
    const fallbackCreatable = (stage.selectableTools || []).filter(t => creatableTools.has(t));
    const toolChoices = creatableInStage.length ? creatableInStage : fallbackCreatable;

    const createdBanner = state.lastCreatedSession && state.lastCreatedSession.stageKey === stage.key
      ? '<div class="prc-created-banner" role="status">' +
          '<strong>Sesión creada y vinculada al folio: ' + esc(state.lastCreatedSession.title) + '</strong>' +
          (state.lastCreatedSession.accessCode
            ? '<div class="prc-folio-meta"><span>Código:</span><span class="prc-code">' + esc(state.lastCreatedSession.accessCode) + '</span>' +
              '<button class="button" type="button" data-prc-copy="' + esc(state.lastCreatedSession.accessCode) + '" data-prc-copy-label="Código">Copiar código</button>' +
              (state.lastCreatedSession.accessUrl
                ? '<button class="button primary" type="button" data-prc-copy="' + esc(new URL(state.lastCreatedSession.accessUrl, location.origin).href) + '" data-prc-copy-label="Enlace de acceso">Copiar enlace único</button>'
                : '') +
            '</div>'
            : '<p class="muted" style="margin:0;">Lista para gestionar desde el panel del coach.</p>') +
        '</div>'
      : '';

    const flexibleToolsHtml = stage.selectableTools.length > 1
      ? '<div class="stacked"><label class="field"><span>Herramientas habilitadas en esta etapa (selección flexible)</span></label>' +
          '<div class="prc-checks-grid">' +
            stage.selectableTools.map(tk =>
              '<label class="prc-check-chip">' +
                '<input type="checkbox" name="enabledTools" value="' + esc(tk) + '"' + ((stage.enabledTools || []).includes(tk) ? ' checked' : '') + '>' +
                '<span>' + esc(toolLabels[tk] || tk) + '</span>' +
              '</label>'
            ).join('') +
          '</div></div>'
      : '';

    const modularNotice = !stage.selectableTools.length
      ? '<div class="prc-modular-box">' +
          '<strong>Etapa preparada modularmente</strong>' +
          '<p class="muted" style="margin:.35rem 0 0;">Esta etapa ya hace parte de la estructura de 6 etapas del folio. Mientras se incorporan herramientas interactivas adicionales en la siguiente fase, puedes registrar notas de etapa, hitos en la línea de tiempo o vincular sesiones existentes.</p>' +
        '</div>'
      : '';

    const createSessionBox = toolChoices.length
      ? '<section class="panel stacked">' +
          '<h3>Crear nueva sesión en ' + esc(stage.label) + '</h3>' +
          '<form id="prc-create-session-form" class="prc-inline-form">' +
            '<label class="field">Herramienta' +
              '<select name="toolKey">' +
                toolChoices.map(tk => '<option value="' + esc(tk) + '">' + esc(toolLabels[tk] || tk) + '</option>').join('') +
              '</select>' +
            '</label>' +
            '<label class="field">Nombre de la sesión' +
              '<input name="title" maxlength="100" value="' + esc(d.displayName) + '" required>' +
            '</label>' +
            '<button class="button primary" type="submit">Crear sesión y generar código</button>' +
          '</form>' +
        '</section>'
      : '';

    const available = (d.availableSessions || []);
    const linkExistingBox = available.length
      ? '<section class="panel stacked">' +
          '<h3>Vincular sesión existente (sin perder historial)</h3>' +
          '<form id="prc-link-session-form" class="prc-inline-form">' +
            '<label class="field">Sesión disponible' +
              '<select name="existing">' +
                available.map(item =>
                  '<option value="' + esc(item.toolKey + '::' + item.sessionId) + '" data-title="' + esc(item.title) + '" data-code="' + esc(item.accessCode) + '">' +
                    esc(item.toolLabel + ' — ' + item.title + (item.accessCode ? ' (' + item.accessCode + ')' : '')) +
                  '</option>'
                ).join('') +
              '</select>' +
            '</label>' +
            '<button class="button" type="submit">Vincular a esta etapa</button>' +
          '</form>' +
        '</section>'
      : '';

    const sessionsHtml = stage.sessions.length
      ? '<div class="stacked">' + stage.sessions.map(sess => {
          const fullUrl = sess.accessUrl ? new URL(sess.accessUrl, location.origin).href : '';
          return '<div class="prc-session-row">' +
            '<div class="prc-session-meta">' +
              '<strong>' + esc(sess.title || sess.toolLabel) + '</strong>' +
              '<div class="prc-folio-meta">' +
                '<span class="prc-badge prc-badge--status">' + esc(sess.toolLabel) + '</span>' +
                '<span class="prc-stage-pill prc-stage-pill--' + esc(sess.liveStatus) + '"><span class="prc-dot prc-dot--' + esc(sess.liveStatus) + '"></span>' + esc(stageStateLabels[sess.liveStatus] || sess.liveStatus) + '</span>' +
                (sess.accessCode ? '<span class="prc-code">' + esc(sess.accessCode) + '</span>' : '') +
              '</div>' +
            '</div>' +
            '<div class="prc-session-actions">' +
              (sess.accessCode ? '<button class="button" type="button" data-prc-copy="' + esc(sess.accessCode) + '" data-prc-copy-label="Código">Copiar código</button>' : '') +
              (fullUrl ? '<button class="button" type="button" data-prc-copy="' + esc(fullUrl) + '" data-prc-copy-label="Enlace">Copiar enlace</button>' : '') +
              (sess.coachUrl ? '<a class="button primary" href="' + esc(sess.coachUrl) + '">Abrir</a>' : '') +
              '<button class="button" type="button" data-prc-unlink-tool="' + esc(sess.toolKey) + '" data-prc-unlink-id="' + esc(sess.sessionId) + '">Desvincular</button>' +
              '<button class="button danger" type="button" data-prc-del-session-tool="' + esc(sess.toolKey) + '" data-prc-del-session-id="' + esc(sess.sessionId) + '" data-prc-del-session-title="' + esc(sess.title || sess.toolLabel) + '">Eliminar</button>' +
            '</div>' +
          '</div>';
        }).join('') + '</div>'
      : '<p class="muted">Todavía no hay sesiones vinculadas en esta etapa.</p>';

    return '<section class="panel stacked">' +
      '<div class="prc-stage-head">' +
        '<div>' +
          '<span class="prc-stage-pill prc-stage-pill--' + esc(stage.status) + '"><span class="prc-dot prc-dot--' + esc(stage.status) + '"></span>' + esc(stageStateLabels[stage.status] || stage.status) + '</span>' +
          '<h2 style="margin-top:.4rem;">' + esc(stage.label) + '</h2>' +
          '<p class="muted" style="margin:0;">' + esc(stage.description) + '</p>' +
        '</div>' +
      '</div>' +
      createdBanner +
      modularNotice +
      '<form id="prc-stage-config-form" class="stacked">' +
        flexibleToolsHtml +
        '<div class="prc-form-grid">' +
          '<label class="field">Estado de la etapa' +
            '<select name="manualState">' +
              '<option value=""' + (!manualState ? ' selected' : '') + '>Automático según sesiones</option>' +
              '<option value="pendiente"' + (manualState === 'pendiente' ? ' selected' : '') + '>Pendiente (manual)</option>' +
              '<option value="en_curso"' + (manualState === 'en_curso' ? ' selected' : '') + '>En curso (manual)</option>' +
              '<option value="completada"' + (manualState === 'completada' ? ' selected' : '') + '>Completada (manual)</option>' +
            '</select>' +
          '</label>' +
          '<label class="field">Nota de seguimiento de esta etapa' +
            '<input name="note" maxlength="2000" value="' + esc(stage.note || '') + '" placeholder="Hallazgo breve o acuerdo de esta etapa">' +
          '</label>' +
        '</div>' +
        '<div class="actions"><button class="button primary" type="submit">Guardar configuración de etapa</button></div>' +
      '</form>' +
    '</section>' +
    createSessionBox +
    '<section class="panel stacked">' +
      '<h3>Sesiones de ' + esc(stage.label) + ' (' + esc(String(stage.sessions.length)) + ')</h3>' +
      sessionsHtml +
    '</section>' +
    linkExistingBox +
    coachingStepNavHtml(navSteps, stage.key, 'prc-step');
  }

  function renderDossierStage(d, stage, navSteps) {
    const draft = state.dossierDraft || d.dossier;
    const includedSet = new Set(draft.includedStages || []);
    const excludedSet = new Set(draft.excludedSessions || []);
    const stages15 = (d.stages || []).filter(s => s.key !== 'informe');
    const allSessions = stages15.flatMap(s => (s.sessions || []).map(sess => ({ ...sess, stageLabel: s.label })));
    const completedCount = (d.stages || []).filter(s => s.status === 'completada').length;

    return '<section class="panel stacked">' +
      '<div class="prc-stage-head">' +
        '<div>' +
          '<span class="prc-stage-pill prc-stage-pill--' + esc(stage.status) + '"><span class="prc-dot prc-dot--' + esc(stage.status) + '"></span>' + esc(stageStateLabels[stage.status] || stage.status) + '</span>' +
          '<h2 style="margin-top:.4rem;">6. Informe Final (Dossier PDF)</h2>' +
          '<p class="muted" style="margin:0;">Configura las etapas y conclusiones, revisa la vista previa estructurada y descarga el Dossier ejecutivo en PDF.</p>' +
        '</div>' +
        '<button class="button primary" type="button" data-prc-download-pdf>Descargar Dossier Completo en PDF</button>' +
      '</div>' +
      '<form id="prc-dossier-form" class="stacked">' +
        '<label class="field">Título del Dossier' +
          '<input name="title" maxlength="180" value="' + esc(draft.title || ('Dossier Ejecutivo · ' + d.displayName)) + '">' +
        '</label>' +
        '<div class="stacked">' +
          '<strong style="font-size:.92rem;">Etapas a incluir en el PDF</strong>' +
          '<div class="prc-checks-grid">' +
            stages15.map(st =>
              '<label class="prc-check-chip">' +
                '<input type="checkbox" name="includedStages" value="' + esc(st.key) + '"' + (includedSet.has(st.key) ? ' checked' : '') + '>' +
                '<span>' + esc(st.label) + ' (' + esc(String(st.sessions.length)) + ')</span>' +
              '</label>'
            ).join('') +
          '</div>' +
        '</div>' +
        (allSessions.length
          ? '<div class="stacked">' +
              '<strong style="font-size:.92rem;">Sesiones incluidas en el informe</strong>' +
              '<div class="prc-checks-grid">' +
                allSessions.map(sess => {
                  const key = sess.toolKey + ':' + sess.sessionId;
                  return '<label class="prc-check-chip">' +
                    '<input type="checkbox" name="includedSessionKey" value="' + esc(key) + '"' + (!excludedSet.has(key) ? ' checked' : '') + '>' +
                    '<span>' + esc(sess.title || sess.toolLabel) + ' · <small class="muted">' + esc(sess.stageLabel.replace(/^\d+\.\s*/, '')) + '</small></span>' +
                  '</label>';
                }).join('') +
              '</div>' +
            '</div>'
          : '') +
        '<label class="field">Resumen ejecutivo del proceso' +
          '<textarea name="executiveSummary" rows="3" maxlength="4000" placeholder="Síntesis del punto de partida, evolución y logros generales…">' + esc(draft.executiveSummary) + '</textarea>' +
        '</label>' +
        '<label class="field">Conclusiones principales' +
          '<textarea name="conclusions" rows="3" maxlength="4000" placeholder="Principales aprendizajes, fortalezas consolidadas y cambios observables…">' + esc(draft.conclusions) + '</textarea>' +
        '</label>' +
        '<label class="field">Recomendaciones y próximos pasos' +
          '<textarea name="recommendations" rows="3" maxlength="4000" placeholder="Acciones de seguimiento, hábitos a sostener y sugerencias de continuidad…">' + esc(draft.recommendations) + '</textarea>' +
        '</label>' +
        '<div class="actions">' +
          '<button class="button primary" type="submit">Guardar dossier</button>' +
          '<button class="button" type="button" data-prc-download-pdf>Descargar Dossier Completo en PDF</button>' +
        '</div>' +
      '</form>' +
    '</section>' +
    '<section class="prc-dossier-preview" aria-label="Vista previa del dossier">' +
      '<div class="prc-dossier-preview-head">' +
        '<p class="prc-kicker">Vista previa estructurada del Informe Final</p>' +
        '<h3 style="margin:.15rem 0;">' + esc(draft.title || ('Dossier Ejecutivo · ' + d.displayName)) + '</h3>' +
        '<p class="muted" style="margin:0;">' + esc(d.displayLabel + ' · ' + (modalityLabels[d.modality] || d.modality)) + '</p>' +
      '</div>' +
      '<div class="prc-dossier-grid">' +
        '<div class="prc-dossier-kpi"><small class="muted">Etapas completadas</small><br><strong>' + esc(completedCount + ' de 6') + '</strong></div>' +
        '<div class="prc-dossier-kpi"><small class="muted">Sesiones registradas</small><br><strong>' + esc(String(allSessions.length)) + '</strong></div>' +
        '<div class="prc-dossier-kpi"><small class="muted">Hitos en bitácora</small><br><strong>' + esc(String((d.timeline || []).length)) + '</strong></div>' +
        '<div class="prc-dossier-kpi"><small class="muted">Clave de folio</small><br><span class="prc-code">' + esc(d.folioKey) + '</span></div>' +
      '</div>' +
      trafficLightHtml(d.stageProgress || []) +
      (draft.executiveSummary ? '<div><strong>Resumen ejecutivo</strong><p style="margin:.25rem 0 0;">' + esc(draft.executiveSummary) + '</p></div>' : '') +
      (stages15.filter(s => includedSet.has(s.key)).map(st => {
        const list = (st.sessions || []).filter(sess => !excludedSet.has(sess.toolKey + ':' + sess.sessionId));
        return '<div style="padding:.65rem .8rem;background:var(--coaching-paper);border-radius:10px;border:1px solid var(--coaching-line);">' +
          '<strong>' + esc(st.label) + '</strong> · <span class="muted">' + esc(stageStateLabels[st.status] || st.status) + '</span>' +
          (st.note ? '<p style="margin:.25rem 0 0;font-size:.9rem;">' + esc(st.note) + '</p>' : '') +
          (list.length
            ? '<ul style="margin:.35rem 0 0 1.1rem;font-size:.88rem;">' + list.map(s => '<li>' + esc((s.title || s.toolLabel) + ' (' + (stageStateLabels[s.liveStatus] || s.liveStatus) + ')') + '</li>').join('') + '</ul>'
            : '<p class="muted" style="margin:.25rem 0 0;font-size:.85rem;">Sin sesiones seleccionadas en esta etapa.</p>') +
        '</div>';
      }).join('')) +
      (draft.conclusions ? '<div><strong>Conclusiones principales</strong><p style="margin:.25rem 0 0;">' + esc(draft.conclusions) + '</p></div>' : '') +
      (draft.recommendations ? '<div><strong>Recomendaciones y próximos pasos</strong><p style="margin:.25rem 0 0;">' + esc(draft.recommendations) + '</p></div>' : '') +
    '</section>' +
    coachingStepNavHtml(navSteps, 'informe', 'prc-step');
  }

  function readDossierFormIntoDraft() {
    const form = root.querySelector('#prc-dossier-form');
    if (!form || !state.detail) return state.dossierDraft;
    const includedStages = [...form.querySelectorAll('input[name="includedStages"]:checked')].map(el => el.value);
    const allSessionInputs = [...form.querySelectorAll('input[name="includedSessionKey"]')];
    const excludedSessions = allSessionInputs.filter(el => !el.checked).map(el => el.value);
    state.dossierDraft = {
      title: form.elements.title.value.trim(),
      executiveSummary: form.elements.executiveSummary.value.trim(),
      conclusions: form.elements.conclusions.value.trim(),
      recommendations: form.elements.recommendations.value.trim(),
      includedStages,
      excludedSessions,
    };
    return state.dossierDraft;
  }

  async function render() {
    if (state.view === 'detail' && state.folioId) {
      renderDetailView();
    } else {
      renderListView();
    }
  }

  async function openFolio(id, stageKey = 'acercamiento') {
    state.view = 'detail';
    state.folioId = id;
    state.stageKey = stageKey;
    state.showTimeline = false;
    state.showEditMeta = false;
    state.lastCreatedSession = null;
    pushUrlState();
    root.innerHTML = '<section class="panel"><p class="muted" role="status">Abriendo folio…</p></section>';
    await loadDetail(id);
    await render();
    coachingScrollTop(root);
  }

  async function backToList() {
    state.view = 'list';
    state.folioId = null;
    state.showTimeline = false;
    state.showEditMeta = false;
    pushUrlState();
    await loadList();
    await render();
    coachingScrollTop(root);
  }

  let searchTimer = null;
  root.addEventListener('input', event => {
    if (event.target.id === 'prc-search-input') {
      state.filters.q = event.target.value;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(async () => {
        try {
          await loadList();
          await render();
          const input = root.querySelector('#prc-search-input');
          if (input) {
            input.focus();
            input.setSelectionRange(input.value.length, input.value.length);
          }
        } catch {}
      }, 260);
    }
  });

  root.addEventListener('click', async event => {
    const toggleCreate = event.target.closest('[data-prc-toggle-create]');
    if (toggleCreate) {
      state.showCreate = !state.showCreate;
      await render();
      return;
    }
    const statusFilter = event.target.closest('[data-prc-status-filter]');
    if (statusFilter) {
      state.filters.status = statusFilter.dataset.prcStatusFilter;
      await loadList();
      await render();
      return;
    }
    const modFilter = event.target.closest('[data-prc-mod-filter]');
    if (modFilter) {
      state.filters.modality = modFilter.dataset.prcModFilter;
      await loadList();
      await render();
      return;
    }
    const importOpen = event.target.closest('[data-prc-import-open]');
    if (importOpen) {
      state.importOpenId = importOpen.dataset.prcImportOpen;
      await render();
      return;
    }
    if (event.target.closest('[data-prc-import-cancel]')) {
      state.importOpenId = null;
      await render();
      return;
    }
    const openBtn = event.target.closest('[data-prc-open]');
    if (openBtn) {
      event.preventDefault();
      await openFolio(openBtn.dataset.prcOpen);
      return;
    }
    if (event.target.closest('[data-prc-back-list]')) {
      await backToList();
      return;
    }
    const stageBtn = event.target.closest('[data-prc-stage], [data-prc-step]');
    if (stageBtn) {
      const targetStage = stageBtn.dataset.prcStage || stageBtn.dataset.prcStep;
      state.stageKey = targetStage;
      state.showTimeline = false;
      pushUrlState();
      await render();
      coachingScrollTop(root);
      return;
    }
    if (event.target.closest('[data-prc-open-timeline]')) {
      state.showTimeline = true;
      pushUrlState();
      await render();
      coachingScrollTop(root);
      return;
    }
    if (event.target.closest('[data-prc-toggle-edit]')) {
      state.showEditMeta = !state.showEditMeta;
      await render();
      return;
    }
    const copyBtn = event.target.closest('[data-prc-copy]');
    if (copyBtn) {
      await copyToClipboard(copyBtn.dataset.prcCopy, copyBtn.dataset.prcCopyLabel || 'Texto');
      return;
    }
    const folioAction = event.target.closest('[data-prc-folio-action]');
    if (folioAction) {
      const action = folioAction.dataset.prcFolioAction;
      const id = folioAction.dataset.prcId;
      folioAction.disabled = true;
      try {
        await apiJson('/api/coach-processes/' + encodeURIComponent(id), 'PUT', { action });
        const labels = {
          archive: 'Folio archivado correctamente.',
          unarchive: 'Folio reactivado.',
          trash: 'Folio enviado a Papelera. Puedes restaurarlo cuando quieras.',
          restore: 'Folio restaurado desde Papelera.',
        };
        coachingShowConfirmToast({ title: 'Guardado con éxito', message: labels[action] || 'Estado actualizado.' });
        if (state.view === 'detail') await loadDetail(state.folioId);
        else await loadList();
        await render();
      } catch (error) {
        coachingShowConfirmToast({ title: 'No se pudo actualizar', message: error.message });
        folioAction.disabled = false;
      }
      return;
    }
    const delFolioBtn = event.target.closest('[data-prc-delete-folio]');
    if (delFolioBtn) {
      const id = delFolioBtn.dataset.prcDeleteFolio;
      const folioKey = delFolioBtn.dataset.prcDeleteKey;
      const label = delFolioBtn.dataset.prcDeleteLabel;
      await coachingShowDeleteModal({
        title: 'Eliminar folio definitivamente',
        entityLabel: label + ' (' + folioKey + ')',
        warning: 'Esta acción elimina la carpeta del folio y sus vínculos. Las sesiones reales de herramientas se conservan intactas en sus módulos.',
        hint: 'Sugerencia: si solo deseas ocultarlo sin borrarlo, usa «Archivar» o «Papelera».',
        expectedText: folioKey,
        confirmLabel: 'Eliminar folio',
        onConfirm: async confirm => {
          await apiJson('/api/coach-processes/' + encodeURIComponent(id), 'DELETE', { confirm });
          coachingShowConfirmToast({ title: 'Folio eliminado con éxito', message: 'Se eliminó la carpeta ' + folioKey + '.' });
          if (state.view === 'detail') await backToList();
          else { await loadList(); await render(); }
        },
      });
      return;
    }
    const unlinkBtn = event.target.closest('[data-prc-unlink-tool]');
    if (unlinkBtn && state.folioId) {
      unlinkBtn.disabled = true;
      try {
        const res = await apiJson('/api/coach-processes/' + encodeURIComponent(state.folioId), 'PUT', {
          action: 'unlink-session',
          toolKey: unlinkBtn.dataset.prcUnlinkTool,
          sessionId: unlinkBtn.dataset.prcUnlinkId,
        });
        state.detail = res.process;
        coachingShowConfirmToast({ title: 'Guardado con éxito', message: 'Sesión desvinculada del folio (no fue eliminada).' });
        await render();
      } catch (error) {
        coachingShowConfirmToast({ title: 'Error', message: error.message });
        unlinkBtn.disabled = false;
      }
      return;
    }
    const delSessBtn = event.target.closest('[data-prc-del-session-tool]');
    if (delSessBtn && state.folioId) {
      const toolKey = delSessBtn.dataset.prcDelSessionTool;
      const sessionId = delSessBtn.dataset.prcDelSessionId;
      const sessTitle = delSessBtn.dataset.prcDelSessionTitle;
      await coachingShowDeleteModal({
        title: 'Eliminar sesión definitivamente',
        entityLabel: sessTitle + ' (' + (toolLabels[toolKey] || toolKey) + ')',
        warning: 'Esta acción elimina la sesión y sus respuestas guardadas de forma permanente.',
        hint: 'Si solo deseas retirarla de este folio sin borrar sus respuestas, usa el botón «Desvincular».',
        expectedText: 'ELIMINAR',
        confirmLabel: 'Eliminar sesión',
        onConfirm: async () => {
          await deleteUnderlyingSession(toolKey, sessionId);
          await loadDetail(state.folioId);
          coachingShowConfirmToast({ title: 'Sesión eliminada con éxito', message: 'Se eliminó «' + sessTitle + '».' });
          await render();
        },
      });
      return;
    }
    const delTimelineBtn = event.target.closest('[data-prc-del-timeline]');
    if (delTimelineBtn && state.folioId) {
      const res = await apiJson('/api/coach-processes/' + encodeURIComponent(state.folioId), 'PUT', {
        action: 'timeline-note',
        deleteId: delTimelineBtn.dataset.prcDelTimeline,
      });
      state.detail = res.process;
      await render();
      return;
    }
    if (event.target.closest('[data-prc-download-pdf]') && state.detail) {
      const btn = event.target.closest('[data-prc-download-pdf]');
      btn.disabled = true;
      try {
        const draft = readDossierFormIntoDraft();
        const Pdf = await coachingPdfLibrary();
        const doc = buildProcessDossierPdf(Pdf, state.detail, draft);
        const filename = state.detail.folioKey.toLowerCase().replace(/[^a-z0-9-]+/g, '-') + '-dossier-coaching.pdf';
        doc.save(filename);
        coachingShowConfirmToast({ title: 'PDF generado con éxito', message: 'Se descargó ' + filename + '.' });
      } catch (error) {
        coachingShowConfirmToast({ title: 'No se pudo generar el PDF', message: error.message });
      } finally {
        btn.disabled = false;
      }
    }
  });

  root.addEventListener('submit', async event => {
    const form = event.target;
    if (form.id === 'prc-create-form') {
      event.preventDefault();
      const btn = form.querySelector('[type="submit"]');
      const errEl = form.querySelector('[data-prc-create-error]');
      btn.disabled = true;
      errEl.hidden = true;
      try {
        const body = Object.fromEntries(new FormData(form));
        const res = await apiJson('/api/coach-processes', 'POST', body);
        state.showCreate = false;
        coachingShowConfirmToast({ title: 'Guardado con éxito', message: 'Folio ' + res.folioKey + ' creado correctamente.' });
        await openFolio(res.id, 'acercamiento');
      } catch (error) {
        errEl.textContent = error.message;
        errEl.hidden = false;
        btn.disabled = false;
      }
      return;
    }
    if (form.matches('[data-prc-import-form]')) {
      event.preventDefault();
      const teamId = form.dataset.prcImportForm;
      const btn = form.querySelector('[type="submit"]');
      btn.disabled = true;
      try {
        const body = { importTeamId: teamId, docId: form.elements.docId.value };
        const res = await apiJson('/api/coach-processes', 'POST', body);
        state.importOpenId = null;
        coachingShowConfirmToast({ title: 'Guardado con éxito', message: 'Equipo importado al folio ' + res.folioKey + ' con sus sesiones vinculadas.' });
        await openFolio(res.id, 'acercamiento');
      } catch (error) {
        coachingShowConfirmToast({ title: 'Revisa el NIT', message: error.message });
        btn.disabled = false;
      }
      return;
    }
    if (form.id === 'prc-edit-meta-form' && state.folioId) {
      event.preventDefault();
      const btn = form.querySelector('[type="submit"]');
      btn.disabled = true;
      try {
        const res = await apiJson('/api/coach-processes/' + encodeURIComponent(state.folioId), 'PUT', {
          action: 'update',
          ...Object.fromEntries(new FormData(form)),
        });
        state.detail = res.process;
        state.showEditMeta = false;
        coachingShowConfirmToast({ title: 'Guardado con éxito', message: 'Datos del folio actualizados.' });
        await render();
      } catch (error) {
        coachingShowConfirmToast({ title: 'No se pudo guardar', message: error.message });
        btn.disabled = false;
      }
      return;
    }
    if (form.id === 'prc-stage-config-form' && state.folioId) {
      event.preventDefault();
      const btn = form.querySelector('[type="submit"]');
      btn.disabled = true;
      try {
        const toolChecks = [...form.querySelectorAll('input[name="enabledTools"]')];
        const body = {
          action: 'stage-config',
          stageKey: state.stageKey,
          manualState: form.elements.manualState.value,
          note: form.elements.note.value,
          ...(toolChecks.length ? { enabledTools: toolChecks.filter(c => c.checked).map(c => c.value) } : {}),
        };
        const res = await apiJson('/api/coach-processes/' + encodeURIComponent(state.folioId), 'PUT', body);
        state.detail = res.process;
        const stages = state.detail.stages || [];
        const idx = stages.findIndex(s => s.key === state.stageKey);
        const nextStage = idx >= 0 && idx < stages.length - 1 ? stages[idx + 1] : null;
        coachingShowConfirmToast({
          title: 'Guardado con éxito',
          message: 'Configuración de etapa actualizada.',
          nextLabel: nextStage ? 'Ir a ' + nextStage.label + ' →' : '',
          onNext: nextStage ? async () => {
            state.stageKey = nextStage.key;
            pushUrlState();
            await render();
            coachingScrollTop(root);
          } : null,
        });
        await render();
      } catch (error) {
        coachingShowConfirmToast({ title: 'No se pudo guardar', message: error.message });
        btn.disabled = false;
      }
      return;
    }
    if (form.id === 'prc-create-session-form' && state.folioId) {
      event.preventDefault();
      const btn = form.querySelector('[type="submit"]');
      btn.disabled = true;
      try {
        const res = await apiJson('/api/coach-processes/' + encodeURIComponent(state.folioId), 'PUT', {
          action: 'create-session',
          stageKey: state.stageKey,
          toolKey: form.elements.toolKey.value,
          title: form.elements.title.value,
        });
        state.detail = res.process;
        state.lastCreatedSession = res.session;
        coachingShowConfirmToast({
          title: 'Guardado con éxito',
          message: 'Sesión creada' + (res.session?.accessCode ? ' · Código ' + res.session.accessCode : '.'),
        });
        await render();
      } catch (error) {
        coachingShowConfirmToast({ title: 'No se pudo crear la sesión', message: error.message });
        btn.disabled = false;
      }
      return;
    }
    if (form.id === 'prc-link-session-form' && state.folioId) {
      event.preventDefault();
      const sel = form.elements.existing;
      const opt = sel.selectedOptions[0];
      const [toolKey, sessionId] = String(sel.value || '').split('::');
      if (!toolKey || !sessionId) return;
      const btn = form.querySelector('[type="submit"]');
      btn.disabled = true;
      try {
        const res = await apiJson('/api/coach-processes/' + encodeURIComponent(state.folioId), 'PUT', {
          action: 'link-session',
          stageKey: state.stageKey,
          toolKey,
          sessionId,
          title: opt?.dataset?.title || '',
          accessCode: opt?.dataset?.code || '',
        });
        state.detail = res.process;
        coachingShowConfirmToast({ title: 'Guardado con éxito', message: 'Sesión vinculada a esta etapa.' });
        await render();
      } catch (error) {
        coachingShowConfirmToast({ title: 'No se pudo vincular', message: error.message });
        btn.disabled = false;
      }
      return;
    }
    if (form.id === 'prc-timeline-form' && state.folioId) {
      event.preventDefault();
      const btn = form.querySelector('[type="submit"]');
      btn.disabled = true;
      try {
        const res = await apiJson('/api/coach-processes/' + encodeURIComponent(state.folioId), 'PUT', {
          action: 'timeline-note',
          ...Object.fromEntries(new FormData(form)),
        });
        state.detail = res.process;
        coachingShowConfirmToast({ title: 'Guardado con éxito', message: 'Hito agregado a la línea de tiempo.' });
        await render();
      } catch (error) {
        coachingShowConfirmToast({ title: 'Error', message: error.message });
        btn.disabled = false;
      }
      return;
    }
    if (form.id === 'prc-dossier-form' && state.folioId) {
      event.preventDefault();
      const btn = form.querySelector('[type="submit"]');
      btn.disabled = true;
      try {
        const draft = readDossierFormIntoDraft();
        const res = await apiJson('/api/coach-processes/' + encodeURIComponent(state.folioId), 'PUT', {
          action: 'dossier-save',
          ...draft,
          finalize: Boolean(draft.executiveSummary && draft.conclusions),
        });
        state.detail = res.process;
        coachingShowConfirmToast({ title: 'Guardado con éxito', message: 'Dossier final guardado y vista previa actualizada.' });
        await render();
      } catch (error) {
        coachingShowConfirmToast({ title: 'No se pudo guardar', message: error.message });
        btn.disabled = false;
      }
    }
  });

  readUrlState();
  root.innerHTML = '<section class="panel"><p class="muted" role="status">Cargando procesos de coaching…</p></section>';
  try {
    if (state.view === 'detail' && state.folioId) {
      await loadDetail(state.folioId);
    } else {
      await loadList();
    }
    await render();
  } catch (error) {
    root.innerHTML = '<section class="panel"><h2>No pudimos cargar los procesos</h2><p>' + esc(error.message) + '</p></section>';
  }
}
