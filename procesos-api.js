// Backend de Procesos / Folios de Coaching en 6 Etapas (versión 126).
// Sin imports: se concatena en dist/server/index.js y también se importa desde api.js en Node.

const prcModalities = ['vida', 'ejecutivo', 'equipos'];
const prcStatuses = ['activo', 'pausado', 'cerrado', 'archivado', 'papelera'];
const prcEditableStatuses = ['activo', 'pausado', 'cerrado'];
const prcStageKeys = ['acercamiento', 'diagnostico', 'retos', 'reinvencion', 'logros', 'informe'];
const prcStageStates = ['pendiente', 'en_curso', 'completada'];
const prcIdPattern = /^[a-f0-9]{32}$/;
const prcNitWeights = [3, 7, 13, 17, 19, 23, 29, 37, 41, 43, 47, 53, 59, 67, 71];

const prcToolMeta = {
  'inscripcion-vida': { label: 'Inscripción y Acuerdo de Coaching', modality: ['vida', 'ejecutivo'], stage: 'acercamiento', creatable: true },
  'prediagnostico-vida': { label: 'Prediagnóstico de Coaching', modality: ['vida'], stage: 'acercamiento', creatable: true },
  'rueda-vida': { label: 'Rueda de la Vida', modality: ['vida'], stage: 'diagnostico', creatable: true },
  'dafo-vida': { label: 'DAFO Personal', modality: ['vida'], stage: 'diagnostico', creatable: true },
  'arbol': { label: 'Árbol de la Vida', modality: ['vida'], stage: 'diagnostico', creatable: true },
  'disc': { label: 'Test DISC', modality: ['vida', 'ejecutivo'], stage: 'diagnostico', creatable: true },
  'metas-vida': { label: 'Matriz de Metas', modality: ['vida', 'ejecutivo'], stage: 'reinvencion', creatable: true },
  'comunicacion-ejecutiva': { label: 'Comunicación y Regulación Emocional', modality: ['ejecutivo'], stage: 'diagnostico', creatable: true },
  'sesion-ejecutiva': { label: 'Conversaciones de Liderazgo', modality: ['ejecutivo'], stage: 'retos', creatable: true },
  'equipos': { label: 'Organización del Equipo', modality: ['equipos'], stage: 'acercamiento', creatable: false },
  'rueda': { label: 'Rueda de Equipos', modality: ['equipos'], stage: 'diagnostico', creatable: false },
  'diagnostico': { label: 'Diagnóstico Individual del Equipo', modality: ['equipos'], stage: 'diagnostico', creatable: true },
  'adn': { label: 'ADN del Equipo', modality: ['equipos'], stage: 'diagnostico', creatable: false },
  'retos': { label: 'Retos del Equipo', modality: ['equipos'], stage: 'retos', creatable: false },
  'reinvencion': { label: 'Reinvención (PHVA)', modality: ['equipos'], stage: 'reinvencion', creatable: false },
  'logros': { label: 'Sesión de Logros y Cierre', modality: ['equipos'], stage: 'logros', creatable: true },
};

const prcStagesCatalog = {
  vida: [
    { key: 'acercamiento', number: 1, label: '1. Acercamiento', description: 'Inscripción, acuerdo de coaching y prediagnóstico inicial.', defaultTools: ['inscripcion-vida', 'prediagnostico-vida'], selectableTools: ['inscripcion-vida', 'prediagnostico-vida'] },
    { key: 'diagnostico', number: 2, label: '2. Diagnóstico', description: 'Selección flexible de herramientas de diagnóstico personal.', defaultTools: ['rueda-vida', 'dafo-vida', 'arbol', 'disc'], selectableTools: ['rueda-vida', 'dafo-vida', 'arbol', 'disc'] },
    { key: 'retos', number: 3, label: '3. Retos', description: 'Etapa modular de retos personales (lista para herramientas futuras y notas del coach).', defaultTools: [], selectableTools: [] },
    { key: 'reinvencion', number: 4, label: '4. Reinvención', description: 'Plan de acción, nuevos hábitos y Matriz de metas personales.', defaultTools: ['metas-vida'], selectableTools: ['metas-vida'] },
    { key: 'logros', number: 5, label: '5. Logros', description: 'Verificación de logros, aprendizajes y cierre del proceso.', defaultTools: [], selectableTools: [] },
    { key: 'informe', number: 6, label: '6. Informe final', description: 'Consolidado ejecutivo (Dossier PDF) del proceso completo.', defaultTools: ['dossier'], selectableTools: ['dossier'] },
  ],
  ejecutivo: [
    { key: 'acercamiento', number: 1, label: '1. Acercamiento', description: 'Encuadre, acuerdo ejecutivo y expectativas de liderazgo.', defaultTools: ['inscripcion-vida'], selectableTools: ['inscripcion-vida'] },
    { key: 'diagnostico', number: 2, label: '2. Diagnóstico', description: 'Perfil de comunicación, regulación emocional y estilo DISC.', defaultTools: ['comunicacion-ejecutiva', 'disc'], selectableTools: ['comunicacion-ejecutiva', 'disc'] },
    { key: 'retos', number: 3, label: '3. Retos', description: 'Conversaciones de liderazgo y desafíos clave del rol.', defaultTools: ['sesion-ejecutiva'], selectableTools: ['sesion-ejecutiva'] },
    { key: 'reinvencion', number: 4, label: '4. Reinvención', description: 'Matriz de metas ejecutivas y plan de desarrollo.', defaultTools: ['metas-vida'], selectableTools: ['metas-vida'] },
    { key: 'logros', number: 5, label: '5. Logros', description: 'Resultados observables, aprendizajes y seguimiento ejecutivo.', defaultTools: [], selectableTools: [] },
    { key: 'informe', number: 6, label: '6. Informe final', description: 'Consolidado ejecutivo (Dossier PDF) del proceso completo.', defaultTools: ['dossier'], selectableTools: ['dossier'] },
  ],
  equipos: [
    { key: 'acercamiento', number: 1, label: '1. Acercamiento', description: 'Conformación del equipo, integrantes y contexto organizacional.', defaultTools: ['equipos'], selectableTools: ['equipos'] },
    { key: 'diagnostico', number: 2, label: '2. Diagnóstico', description: 'Rueda de Equipos, diagnóstico individual y ADN del equipo.', defaultTools: ['rueda', 'diagnostico', 'adn'], selectableTools: ['rueda', 'diagnostico', 'adn'] },
    { key: 'retos', number: 3, label: '3. Retos', description: 'Foco del equipo, Círculo FEAR, matriz y compromisos.', defaultTools: ['retos'], selectableTools: ['retos'] },
    { key: 'reinvencion', number: 4, label: '4. Reinvención', description: 'Ciclo PHVA y ajustes de hábitos colectivos.', defaultTools: ['reinvencion'], selectableTools: ['reinvencion'] },
    { key: 'logros', number: 5, label: '5. Logros', description: 'Fortalezas, Rueda Final consolidada, Saboteadores/Sabio, 5 Superpoderes y Observador.', defaultTools: ['logros'], selectableTools: ['logros'] },
    { key: 'informe', number: 6, label: '6. Informe final', description: 'Dossier consolidado del equipo con las 6 etapas.', defaultTools: ['dossier'], selectableTools: ['dossier'] },
  ],
};

const prcReply = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
const prcFailure = (message, status = 400) => prcReply({ error: message }, status);
const prcToken = () => crypto.randomUUID().replaceAll('-', '');
const prcParseJson = (raw, fallback) => {
  try { return raw ? JSON.parse(raw) : fallback; } catch { return fallback; }
};
const prcMissingTable = err => /no such table/i.test(String(err?.message || err || ''));
const prcSafeQuery = (fn, fallback) => Promise.resolve().then(fn).catch(error => {
  if (prcMissingTable(error)) return fallback;
  throw error;
});
const prcText = (value, limit, optional = false) => {
  if (typeof value !== 'string') return null;
  const clean = value.replace(/\r\n?/g, '\n').trim().normalize('NFC');
  if (clean.length > limit) return null;
  if (!optional && !clean) return null;
  return clean;
};

async function prcBody(request, limit = 80000) {
  const raw = await request.text();
  if (raw.length > limit) throw Object.assign(new Error('La información enviada es demasiado grande.'), { prcStatus: 413 });
  if (!raw) return {};
  const data = JSON.parse(raw);
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw Object.assign(new Error('Revisa la información enviada.'), { prcStatus: 400 });
  }
  return data;
}

// ---------------------------------------------------------------------------
// Identificación alfanumérica (documento / NIT) y generación de Folio
// Acepta letras y números, sin límite de dígitos (hasta 80 caracteres).
// Se normaliza a MAYÚSCULAS A-Z0-9 para comparar duplicados.
// ---------------------------------------------------------------------------
const prcIdMaxLength = 80;
function prcNormalizeId(value) {
  return String(value ?? '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
}

function prcNitCheckDigit(digits) {
  const clean = String(digits || '').replace(/\D/g, '');
  if (clean.length < 6 || clean.length > 15) return '';
  let sum = 0;
  for (let i = 0; i < clean.length; i++) {
    sum += Number(clean[clean.length - 1 - i]) * prcNitWeights[i];
  }
  const rem = sum % 11;
  return String(rem > 1 ? 11 - rem : rem);
}

function prcFormatNit(digits, dv = '') {
  const clean = String(digits || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!clean) return '';
  const grouped = /^\d+$/.test(clean) ? clean.replace(/\B(?=(\d{3})+(?!\d))/g, '.') : clean;
  return dv !== '' ? grouped + '-' + dv : grouped;
}

// Devuelve { docId, nitDv } normalizados o { error }.
function prcCleanNitInput(rawValue, rawDv = '') {
  let raw = typeof rawValue === 'string' ? rawValue : String(rawValue ?? '');
  raw = raw.trim().replace(/^nit\s*[:.\-]?\s*/i, '');
  let dv = prcNormalizeId(rawDv).slice(0, 1);
  const dashMatch = raw.match(/^([0-9][0-9.\s]*?)\s*[-\u2013]\s*([0-9A-Za-z])$/);
  if (dashMatch) {
    raw = dashMatch[1];
    if (!dv) dv = dashMatch[2].toUpperCase();
  }
  const docId = prcNormalizeId(raw);
  if (!docId) return { error: 'Ingresa el NIT o identificador del equipo (letras o números, sin límite de dígitos).' };
  if (docId.length > prcIdMaxLength) return { error: 'El NIT o identificador admite hasta ' + prcIdMaxLength + ' caracteres.' };
  if (!dv && /^\d{6,15}$/.test(docId)) dv = prcNitCheckDigit(docId);
  return { docId, nitDv: dv };
}

function prcFolioKeyMatchesDoc(folioKey, docId) {
  if (!folioKey || !docId) return false;
  const key = String(folioKey).toUpperCase();
  return key === docId || key.startsWith(docId + '-');
}

function prcSameName(a, b) {
  const clean = value => String(value || '').normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase();
  return Boolean(clean(a)) && clean(a) === clean(b);
}

function prcSlugCode(value, fallback = '01', maxLen = 18) {
  const clean = String(value || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '')
    .slice(0, maxLen);
  return clean || fallback;
}

function prcCleanCycle(raw) {
  const clean = String(raw || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '')
    .slice(0, 10);
  return clean;
}

function prcBuildFolio(input) {
  const modality = typeof input.modality === 'string' ? input.modality.trim().toLowerCase() : '';
  if (!prcModalities.includes(modality)) return { error: 'Selecciona una modalidad válida (vida, ejecutivo o equipos).' };
  const displayName = prcText(input.displayName ?? input.name ?? '', 120, false);
  if (!displayName) return { error: modality === 'equipos' ? 'Escribe el nombre del equipo (hasta 120 caracteres).' : 'Escribe el nombre del coachee (hasta 120 caracteres).' };
  const cycleLabel = prcCleanCycle(input.cycleLabel || '');
  const organization = prcText(input.organization ?? '', 120, true);
  const email = prcText(input.email ?? '', 180, true);
  const leaderName = prcText(input.leaderName ?? '', 100, true);
  const notes = prcText(input.notes ?? '', 2000, true);
  if ([organization, email, leaderName, notes].includes(null)) {
    return { error: 'Revisa la longitud de los campos opcionales del folio.' };
  }

  if (modality === 'equipos') {
    const nitParsed = prcCleanNitInput(input.docId ?? input.nit ?? '', typeof input.nitDv === 'string' ? input.nitDv : '');
    if (nitParsed.error) return { error: nitParsed.error };
    const { docId, nitDv } = nitParsed;
    const teamCode = prcSlugCode(input.teamCode || displayName, 'EQUIPO', 18);
    const folioKey = docId + '-EQ-' + teamCode + (cycleLabel ? '-' + cycleLabel : '');
    const nitFormatted = prcFormatNit(docId, nitDv);
    return {
      folio: {
        modality,
        folioKey,
        displayName,
        docId,
        nitDv,
        teamCode,
        cycleLabel,
        organization: organization || displayName,
        email,
        leaderName,
        notes,
        nitFormatted,
        displayLabel: displayName + ' · NIT ' + nitFormatted,
      },
    };
  }

  // Vida o Ejecutivo: documento alfanumérico obligatorio en carpetas nuevas
  const docId = prcNormalizeId(input.docId ?? '');
  if (!docId) {
    return { error: 'Ingresa la cédula o documento del coachee (letras o números, sin límite de dígitos).' };
  }
  if (docId.length > prcIdMaxLength) {
    return { error: 'La cédula o documento admite hasta ' + prcIdMaxLength + ' caracteres.' };
  }
  const folioKey = docId + (cycleLabel ? '-' + cycleLabel : '');
  return {
    folio: {
      modality,
      folioKey,
      displayName,
      docId,
      nitDv: '',
      teamCode: '',
      cycleLabel,
      organization,
      email,
      leaderName,
      notes,
      nitFormatted: '',
      displayLabel: displayName + ' · Doc. ' + docId,
    },
  };
}

function prcFormatFolioHeader(row) {
  const nitFormatted = row.modality === 'equipos' && row.doc_id
    ? prcFormatNit(row.doc_id, row.nit_dv || prcNitCheckDigit(row.doc_id))
    : '';
  const docFormatted = row.modality !== 'equipos' && row.doc_id ? prcNormalizeId(row.doc_id) : '';
  const displayLabel = row.modality === 'equipos' && nitFormatted
    ? row.display_name + ' · NIT ' + nitFormatted
    : docFormatted
      ? row.display_name + ' · Doc. ' + docFormatted
      : row.display_name + ' · ID ' + row.folio_key;
  return {
    id: row.id,
    modality: row.modality,
    folioKey: row.folio_key,
    displayName: row.display_name,
    displayLabel,
    docId: row.doc_id || '',
    nitDv: row.nit_dv || '',
    nitFormatted,
    teamCode: row.team_code || '',
    cycleLabel: row.cycle_label || '',
    organization: row.organization || '',
    email: row.email || '',
    leaderName: row.leader_name || '',
    teamId: row.team_id || null,
    notes: row.notes || '',
    status: row.status,
    archivedAt: row.archived_at ?? null,
    trashedAt: row.trashed_at ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function prcReadStageConfig(raw, modality) {
  const parsed = prcParseJson(raw, {});
  const catalog = prcStagesCatalog[modality] || prcStagesCatalog.vida;
  const enabledTools = {};
  const stageStates = {};
  const stageNotes = {};
  for (const stage of catalog) {
    const customTools = parsed?.enabledTools?.[stage.key];
    enabledTools[stage.key] = Array.isArray(customTools)
      ? customTools.filter(t => stage.selectableTools.includes(t))
      : [...stage.defaultTools];
    const manualState = parsed?.stageStates?.[stage.key];
    if (prcStageStates.includes(manualState)) stageStates[stage.key] = manualState;
    if (typeof parsed?.stageNotes?.[stage.key] === 'string') stageNotes[stage.key] = parsed.stageNotes[stage.key];
  }
  return { enabledTools, stageStates, stageNotes };
}

function prcReadDossier(raw) {
  const parsed = prcParseJson(raw, {});
  return {
    title: typeof parsed.title === 'string' ? parsed.title : '',
    executiveSummary: typeof parsed.executiveSummary === 'string' ? parsed.executiveSummary : '',
    conclusions: typeof parsed.conclusions === 'string' ? parsed.conclusions : '',
    recommendations: typeof parsed.recommendations === 'string' ? parsed.recommendations : '',
    includedStages: Array.isArray(parsed.includedStages)
      ? parsed.includedStages.filter(k => prcStageKeys.includes(k))
      : ['acercamiento', 'diagnostico', 'retos', 'reinvencion', 'logros'],
    excludedSessions: Array.isArray(parsed.excludedSessions) ? parsed.excludedSessions.map(String).slice(0, 100) : [],
    finalizedAt: Number.isFinite(Number(parsed.finalizedAt)) && Number(parsed.finalizedAt) > 0 ? Number(parsed.finalizedAt) : null,
  };
}

function prcReadTimeline(raw) {
  const list = prcParseJson(raw, []);
  return Array.isArray(list) ? list.filter(item => item && typeof item === 'object').slice(0, 120) : [];
}

function prcAppendTimeline(raw, { kind = 'hito', stageKey = '', title = '', detail = '', at = Date.now() }) {
  const list = prcReadTimeline(raw);
  list.push({
    id: prcToken().slice(0, 16),
    kind,
    stageKey,
    title: String(title || '').slice(0, 160),
    detail: String(detail || '').slice(0, 500),
    at,
  });
  return JSON.stringify(list.slice(-120));
}

// ---------------------------------------------------------------------------
// Enriquecimiento en vivo de sesiones vinculadas (sin modificar datos reales)
// ---------------------------------------------------------------------------
async function prcEnrichLink(db, link) {
  try {
    return await prcEnrichLinkUnsafe(db, link);
  } catch (error) {
    console.error('prcEnrichLink', link?.tool_key, error);
    const meta = prcToolMeta[link?.tool_key] || { label: link?.tool_key || 'Sesión', stage: link?.stage_key };
    return {
      processId: link?.process_id || '',
      stageKey: link?.stage_key || meta.stage,
      toolKey: link?.tool_key || '',
      toolLabel: meta.label,
      sessionId: link?.session_id || '',
      title: link?.title || meta.label,
      accessCode: link?.access_code || '',
      accessUrl: '',
      coachUrl: '',
      liveStatus: 'pendiente',
      submittedAt: null,
      updatedAt: link?.updated_at || link?.created_at || 0,
      createdAt: link?.created_at || 0,
      exists: false,
      unavailable: true,
      summary: {},
    };
  }
}

async function prcEnrichLinkUnsafe(db, link) {
  const tool = link.tool_key;
  const sid = link.session_id;
  const meta = prcToolMeta[tool] || { label: tool, stage: link.stage_key };
  const base = {
    processId: link.process_id,
    stageKey: link.stage_key,
    toolKey: tool,
    toolLabel: meta.label,
    sessionId: sid,
    title: link.title || meta.label,
    accessCode: link.access_code || '',
    accessUrl: '',
    coachUrl: '/coach?herramienta=' + encodeURIComponent(tool),
    liveStatus: prcStageStates.includes(link.status) ? link.status : 'pendiente',
    submittedAt: null,
    updatedAt: link.updated_at || link.created_at,
    createdAt: link.created_at,
    exists: true,
    summary: {},
  };

  if (tool === 'inscripcion-vida' || tool === 'prediagnostico-vida') {
    const row = await prcSafeQuery(() => db.first(
      `SELECT id, code, name, created_at, agreement_at, diagnosis_at, agreement_updated_at, diagnosis_updated_at,
        coach_approved_at, archived_at, agreement, diagnosis FROM life_intake_processes WHERE id = ?`, sid
    ), null);
    if (!row) return { ...base, exists: false };
    const isPre = tool === 'prediagnostico-vida';
    const doneAt = isPre ? row.diagnosis_at : row.agreement_at;
    const updAt = isPre ? row.diagnosis_updated_at : row.agreement_updated_at;
    const ag = prcParseJson(row.agreement, {});
    const diag = prcParseJson(row.diagnosis, {});
    return {
      ...base,
      title: row.name || base.title,
      accessCode: row.code,
      accessUrl: '/ingreso-coaching-vida?codigo=' + encodeURIComponent(row.code),
      coachUrl: '/coach?herramienta=' + encodeURIComponent(tool) + '&proceso=' + encodeURIComponent(sid),
      liveStatus: doneAt ? 'completada' : updAt ? 'en_curso' : 'pendiente',
      submittedAt: doneAt ?? null,
      updatedAt: updAt || doneAt || row.created_at,
      summary: isPre
        ? { completed: Boolean(doneAt), learningStyle: diag.aprendizaje || '', answered: Array.isArray(diag.respuestas) ? diag.respuestas.filter(Boolean).length : 0 }
        : { completed: Boolean(doneAt), approved: Boolean(row.coach_approved_at), coach: ag.coach || '', goal: ag.objetivo || '' },
    };
  }

  const singleTableMap = {
    'rueda-vida': { table: 'life_wheel_sessions', entry: '/rueda-de-la-vida' },
    'dafo-vida': { table: 'life_dafo_sessions', entry: '/dafo-de-la-vida' },
    'arbol': { table: 'life_tree_sessions', entry: '/arbol-de-la-vida' },
    'comunicacion-ejecutiva': { table: 'executive_communication_sessions', entry: '/comunicacion-ejecutiva' },
    'sesion-ejecutiva': { table: 'executive_leadership_sessions', entry: '/sesion-ejecutiva' },
  };
  if (singleTableMap[tool]) {
    const { table, entry } = singleTableMap[tool];
    const row = await prcSafeQuery(() => db.first(
      `SELECT id, code, label, participant, created_at, updated_at, submitted_at, stage, payload FROM ${table} WHERE id = ?`, sid
    ), null);
    if (!row) return { ...base, exists: false };
    const payload = prcParseJson(row.payload, null);
    let summary = {};
    if (payload && tool === 'rueda-vida') {
      const scores = Array.isArray(payload.scores) ? payload.scores.filter(v => typeof v === 'number') : [];
      const avg = scores.length ? Number((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(2)) : null;
      summary = { average: avg, scores: payload.scores || [], focus: payload.focus, step: payload.step || '', review: payload.review || '' };
    } else if (payload && tool === 'dafo-vida') {
      summary = { topic: payload.topic || '', cardsCount: Array.isArray(payload.cards) ? payload.cards.length : 0, action: payload.plan?.action || '', date: payload.plan?.date || '' };
    } else if (payload && tool === 'arbol') {
      const noteCount = payload.notes ? Object.values(payload.notes).reduce((s, arr) => s + (Array.isArray(arr) ? arr.length : 0), 0) : 0;
      summary = { focus: payload.focus || '', strength: payload.strength || '', insight: payload.insight || '', step: payload.step || '', noteCount };
    } else if (payload && tool === 'comunicacion-ejecutiva') {
      summary = { competence: payload.plan?.competence || '', behavior: payload.plan?.behavior || '', evidence: payload.plan?.evidence || '' };
    } else if (payload && tool === 'sesion-ejecutiva') {
      summary = { situation: payload.situation || '', goal: payload.goal || '', practice: payload.practice || '', outcome: payload.outcome || '' };
    }
    return {
      ...base,
      title: row.label || row.participant || base.title,
      accessCode: row.code,
      accessUrl: entry + '?codigo=' + encodeURIComponent(row.code),
      liveStatus: row.submitted_at ? 'completada' : (row.updated_at || row.participant) ? 'en_curso' : 'pendiente',
      submittedAt: row.submitted_at ?? null,
      updatedAt: row.submitted_at || row.updated_at || row.created_at,
      summary,
    };
  }

  if (tool === 'disc') {
    const row = await prcSafeQuery(() => db.first(
      `SELECT i.id, i.code, i.created_at, s.name, s.submitted_at, s.counts, t.team
       FROM disc_invitations i
       LEFT JOIN disc_submissions s ON s.id = i.id
       LEFT JOIN disc_teams t ON t.invitation_id = i.id
       WHERE i.id = ?`, sid
    ), null);
    if (!row) return { ...base, exists: false };
    const counts = prcParseJson(row.counts, null);
    return {
      ...base,
      title: row.name || row.team || base.title,
      accessCode: row.code,
      accessUrl: '/test-disc#codigo=' + encodeURIComponent(row.code),
      liveStatus: row.submitted_at ? 'completada' : 'pendiente',
      submittedAt: row.submitted_at ?? null,
      updatedAt: row.submitted_at || row.created_at,
      summary: { participant: row.name || '', counts },
    };
  }

  if (tool === 'metas-vida') {
    const row = await prcSafeQuery(() => db.first('SELECT id, name, created_at, updated_at FROM life_goal_processes WHERE id = ?', sid), null);
    if (!row) return { ...base, exists: false };
    const goals = await prcSafeQuery(() => db.all('SELECT area, goal, indicator, deadline, status FROM life_goals WHERE process_id = ? ORDER BY position, rowid', sid), []);
    const done = goals.filter(g => g.status === 'Lograda').length;
    const status = goals.length === 0 ? 'pendiente' : done === goals.length ? 'completada' : 'en_curso';
    return {
      ...base,
      title: row.name || base.title,
      accessCode: '',
      accessUrl: '',
      liveStatus: status,
      updatedAt: row.updated_at || row.created_at,
      summary: { totalGoals: goals.length, achieved: done, goals: goals.slice(0, 12) },
    };
  }

  if (tool === 'rueda') {
    const row = await prcSafeQuery(() => db.first(
      `SELECT s.id, s.name, s.archived_at, r.sent_at, r.finished_at, r.payload,
        (SELECT COUNT(*) FROM participants p WHERE p.session_id = s.id) AS responses
       FROM sessions s LEFT JOIN room_results r ON r.session_id = s.id WHERE s.id = ?`, sid
    ), null);
    if (!row) return { ...base, exists: false };
    const payload = prcParseJson(row.payload, null);
    const shortCode = row.id.slice(0, 16);
    return {
      ...base,
      title: row.name || base.title,
      accessCode: shortCode,
      accessUrl: '/rueda-de-equipos?sesion=' + encodeURIComponent(row.id) + '#sala',
      coachUrl: '/coach?herramienta=rueda&sesion=' + encodeURIComponent(row.id),
      liveStatus: row.finished_at ? 'completada' : (row.sent_at || row.responses > 0) ? 'en_curso' : 'pendiente',
      submittedAt: row.finished_at ?? row.sent_at ?? null,
      updatedAt: row.finished_at || row.sent_at || link.updated_at,
      summary: { responses: row.responses || 0, factors: payload?.factors || [], summary: payload?.summary || [] },
    };
  }

  if (tool === 'diagnostico') {
    const row = await prcSafeQuery(() => db.first(
      `SELECT s.id, s.code, s.name, s.created_at,
        (SELECT COUNT(*) FROM diagnosis_responses r WHERE r.session_id = s.id) AS responses
       FROM diagnosis_sessions s WHERE s.id = ?`, sid
    ), null);
    if (!row) return { ...base, exists: false };
    return {
      ...base,
      title: row.name || base.title,
      accessCode: row.code,
      accessUrl: '/diagnostico-individual?codigo=' + encodeURIComponent(row.code),
      liveStatus: row.responses > 0 ? 'completada' : 'pendiente',
      updatedAt: row.created_at,
      summary: { responses: row.responses || 0 },
    };
  }

  if (tool === 'adn') {
    const row = await prcSafeQuery(() => db.first('SELECT id, name, phase, team_key, team_size FROM adn_games WHERE id = ?', sid), null);
    if (!row) return { ...base, exists: false };
    return {
      ...base,
      title: row.name || base.title,
      accessCode: row.team_key || '',
      accessUrl: row.team_key ? '/coaching-de-equipos?adn=' + encodeURIComponent(row.id) + '#equipo=' + encodeURIComponent(row.team_key) : '',
      liveStatus: row.phase === 'reveal' ? 'completada' : row.phase === 'play' ? 'en_curso' : 'pendiente',
      summary: { phase: row.phase, teamSize: row.team_size || 0 },
    };
  }

  if (tool === 'retos') {
    const row = await prcSafeQuery(() => db.first(
      `SELECT c.session_id, c.access_code, c.step, c.focus, c.goal, s.name
       FROM team_challenges c JOIN sessions s ON s.id = c.session_id WHERE c.session_id = ?`, sid
    ), null);
    if (!row) return { ...base, exists: false };
    const goal = prcParseJson(row.goal, null);
    return {
      ...base,
      title: row.name ? 'Retos · ' + row.name : base.title,
      accessCode: row.access_code ? 'ret' + row.access_code : '',
      accessUrl: row.access_code ? '/retos-del-equipo?codigo=ret' + encodeURIComponent(row.access_code) : '',
      coachUrl: '/coach?herramienta=retos&sesion=' + encodeURIComponent(row.session_id),
      liveStatus: row.step >= 5 ? 'completada' : row.step >= 1 ? 'en_curso' : 'pendiente',
      summary: { step: row.step, focus: row.focus || '', objective: goal?.objective || '', indicator: goal?.indicator || '' },
    };
  }

  if (tool === 'reinvencion') {
    const row = await prcSafeQuery(() => db.first(
      `SELECT r.session_id, r.access_code, r.enabled, r.archived, r.updated_at, r.board, s.name
       FROM reinvencion_rounds r JOIN sessions s ON s.id = r.session_id WHERE r.session_id = ?`, sid
    ), null);
    if (!row) return { ...base, exists: false };
    const board = prcParseJson(row.board, {});
    return {
      ...base,
      title: row.name ? 'Reinvención · ' + row.name : base.title,
      accessCode: row.access_code ? 'ret' + row.access_code : '',
      accessUrl: row.access_code ? '/reinvencion-del-equipo?codigo=ret' + encodeURIComponent(row.access_code) : '',
      coachUrl: '/coach?herramienta=reinvencion&sesion=' + encodeURIComponent(row.session_id),
      liveStatus: row.archived ? 'completada' : row.enabled ? 'en_curso' : 'pendiente',
      updatedAt: row.updated_at || link.updated_at,
      summary: { archived: Boolean(row.archived), enabled: Boolean(row.enabled), bridge: board.bridgeToLogros || '' },
    };
  }

  if (tool === 'logros') {
    const row = await prcSafeQuery(() => db.first(
      `SELECT s.id, s.access_code, s.team_name, s.session_date, s.enabled, s.archived, s.updated_at, s.closing,
        (SELECT COUNT(*) FROM logros_observations o WHERE o.session_id = s.id AND o.submitted_at IS NOT NULL) AS submitted,
        (SELECT COUNT(*) FROM logros_member_contributions c WHERE c.session_id = s.id) AS contribs
       FROM logros_sessions s WHERE s.id = ?`, sid
    ), null);
    if (!row) return { ...base, exists: false };
    const rawLogrosCode = String(row.access_code || '').toUpperCase();
    const fmtCode = rawLogrosCode ? 'LOG-' + (rawLogrosCode.match(/.{1,4}/g) || [rawLogrosCode]).join('-') : '';
    const closing = prcParseJson(row.closing, {});
    return {
      ...base,
      title: row.team_name || base.title,
      accessCode: fmtCode,
      accessUrl: '/logros-del-equipo?codigo=' + encodeURIComponent(fmtCode),
      coachUrl: '/coach?herramienta=logros&id=' + encodeURIComponent(row.id),
      liveStatus: (row.archived || row.submitted > 0) ? 'completada' : row.contribs > 0 ? 'en_curso' : 'pendiente',
      updatedAt: row.updated_at,
      summary: { submitted: row.submitted || 0, contributions: row.contribs || 0, sessionDate: row.session_date, closing },
    };
  }

  return base;
}

function prcComputeStageTrafficLight(modality, stageConfig, enrichedLinks, dossier) {
  const catalog = prcStagesCatalog[modality] || prcStagesCatalog.vida;
  return catalog.map(stage => {
    const sessions = enrichedLinks.filter(item => item.stageKey === stage.key && item.exists);
    const manual = stageConfig.stageStates?.[stage.key];
    let status = 'pendiente';
    if (manual && prcStageStates.includes(manual)) {
      status = manual;
    } else if (stage.key === 'informe') {
      if (dossier.finalizedAt || (dossier.executiveSummary && dossier.conclusions)) status = 'completada';
      else if (dossier.executiveSummary || dossier.conclusions || dossier.recommendations) status = 'en_curso';
      else status = 'pendiente';
    } else if (sessions.length > 0) {
      status = sessions.every(s => s.liveStatus === 'completada') ? 'completada' : 'en_curso';
    }
    return {
      key: stage.key,
      number: stage.number,
      label: stage.label,
      description: stage.description,
      status,
      enabledTools: stageConfig.enabledTools?.[stage.key] || stage.defaultTools,
      selectableTools: stage.selectableTools,
      note: stageConfig.stageNotes?.[stage.key] || '',
      sessions,
    };
  });
}

// ---------------------------------------------------------------------------
// Sesiones existentes sin vincular disponibles para este folio
// ---------------------------------------------------------------------------
async function prcAvailableSessions(db, modality) {
  const linkedRows = await prcSafeQuery(() => db.all('SELECT tool_key, session_id FROM process_session_links'), []);
  const taken = new Set(linkedRows.map(r => r.tool_key + ':' + r.session_id));
  const out = [];
  const push = (toolKey, stageKey, sessionId, title, code, createdAt) => {
    if (taken.has(toolKey + ':' + sessionId)) return;
    out.push({ toolKey, toolLabel: prcToolMeta[toolKey]?.label || toolKey, stageKey, sessionId, title: title || toolKey, accessCode: code || '', createdAt: createdAt || 0 });
  };

  if (modality === 'vida' || modality === 'ejecutivo') {
    const intakes = await prcSafeQuery(() => db.all('SELECT id, code, name, created_at FROM life_intake_processes ORDER BY created_at DESC LIMIT 30'), []);
    for (const r of intakes) push('inscripcion-vida', 'acercamiento', r.id, r.name, r.code, r.created_at);
    const discs = await prcSafeQuery(() => db.all('SELECT i.id, i.code, i.created_at, COALESCE(s.name, t.team, i.code) AS title FROM disc_invitations i LEFT JOIN disc_submissions s ON s.id = i.id LEFT JOIN disc_teams t ON t.invitation_id = i.id ORDER BY i.created_at DESC LIMIT 30'), []);
    for (const r of discs) push('disc', 'diagnostico', r.id, r.title, r.code, r.created_at);
    const goals = await prcSafeQuery(() => db.all('SELECT id, name, created_at FROM life_goal_processes ORDER BY created_at DESC LIMIT 30'), []);
    for (const r of goals) push('metas-vida', 'reinvencion', r.id, r.name, '', r.created_at);
  }
  if (modality === 'vida') {
    const [wheels, dafos, trees] = await Promise.all([
      prcSafeQuery(() => db.all('SELECT id, code, label, created_at FROM life_wheel_sessions ORDER BY created_at DESC LIMIT 30'), []),
      prcSafeQuery(() => db.all('SELECT id, code, label, created_at FROM life_dafo_sessions ORDER BY created_at DESC LIMIT 30'), []),
      prcSafeQuery(() => db.all('SELECT id, code, label, created_at FROM life_tree_sessions ORDER BY created_at DESC LIMIT 30'), []),
    ]);
    for (const r of wheels) push('rueda-vida', 'diagnostico', r.id, r.label, r.code, r.created_at);
    for (const r of dafos) push('dafo-vida', 'diagnostico', r.id, r.label, r.code, r.created_at);
    for (const r of trees) push('arbol', 'diagnostico', r.id, r.label, r.code, r.created_at);
  }
  if (modality === 'ejecutivo') {
    const [comms, leads] = await Promise.all([
      prcSafeQuery(() => db.all('SELECT id, code, label, created_at FROM executive_communication_sessions ORDER BY created_at DESC LIMIT 30'), []),
      prcSafeQuery(() => db.all('SELECT id, code, label, created_at FROM executive_leadership_sessions ORDER BY created_at DESC LIMIT 30'), []),
    ]);
    for (const r of comms) push('comunicacion-ejecutiva', 'diagnostico', r.id, r.label, r.code, r.created_at);
    for (const r of leads) push('sesion-ejecutiva', 'retos', r.id, r.label, r.code, r.created_at);
  }
  if (modality === 'equipos') {
    const [wheels, diags, adns, logros] = await Promise.all([
      prcSafeQuery(() => db.all("SELECT id, name FROM sessions WHERE coach_owned = 1 AND id <> '00000000000000000000000000000000' ORDER BY rowid DESC LIMIT 30"), []),
      prcSafeQuery(() => db.all('SELECT id, code, name, created_at FROM diagnosis_sessions ORDER BY created_at DESC LIMIT 30'), []),
      prcSafeQuery(() => db.all('SELECT id, name, team_key FROM adn_games ORDER BY rowid DESC LIMIT 30'), []),
      prcSafeQuery(() => db.all('SELECT id, access_code, team_name, created_at FROM logros_sessions ORDER BY created_at DESC LIMIT 30'), []),
    ]);
    for (const r of wheels) push('rueda', 'diagnostico', r.id, r.name, r.id.slice(0, 16), 0);
    for (const r of diags) push('diagnostico', 'diagnostico', r.id, r.name, r.code, r.created_at);
    for (const r of adns) push('adn', 'diagnostico', r.id, r.name, r.team_key || '', 0);
    for (const r of logros) push('logros', 'logros', r.id, r.team_name, 'LOG-' + r.access_code.toUpperCase().match(/.{4}/g).join('-'), r.created_at);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Creación directa de una sesión de herramienta dentro de un folio
// ---------------------------------------------------------------------------
async function prcCreateToolSession(db, folioRow, payload, teamHelpers) {
  const toolKey = typeof payload.toolKey === 'string' ? payload.toolKey.trim() : '';
  const meta = prcToolMeta[toolKey];
  if (!meta || !meta.creatable) {
    return { error: 'Esta herramienta se crea desde su propio panel o se vincula como sesión existente.' };
  }
  const stageKey = prcStageKeys.includes(payload.stageKey) ? payload.stageKey : meta.stage;
  const label = prcText(payload.title || payload.label || folioRow.display_name, 100, false);
  if (!label) return { error: 'Indica un título válido para la sesión.' };
  const now = Date.now();

  let sessionId = prcToken();
  let accessCode = '';
  let accessUrl = '';

  const singleTableMap = {
    'rueda-vida': { table: 'life_wheel_sessions', entry: '/rueda-de-la-vida' },
    'dafo-vida': { table: 'life_dafo_sessions', entry: '/dafo-de-la-vida' },
    'arbol': { table: 'life_tree_sessions', entry: '/arbol-de-la-vida' },
    'comunicacion-ejecutiva': { table: 'executive_communication_sessions', entry: '/comunicacion-ejecutiva' },
    'sesion-ejecutiva': { table: 'executive_leadership_sessions', entry: '/sesion-ejecutiva' },
  };

  if (singleTableMap[toolKey]) {
    const { table, entry } = singleTableMap[toolKey];
    accessCode = prcToken().slice(0, 24);
    await db.run(`INSERT INTO ${table} (id, code, label, created_at) VALUES (?, ?, ?, ?)`, sessionId, accessCode, label, now);
    accessUrl = entry + '?codigo=' + encodeURIComponent(accessCode);
  } else if (toolKey === 'disc') {
    accessCode = prcToken().slice(0, 16);
    const statements = [['INSERT INTO disc_invitations (id, code, created_at) VALUES (?, ?, ?)', sessionId, accessCode, now]];
    if (label) statements.push(['INSERT INTO disc_teams (invitation_id, team) VALUES (?, ?)', sessionId, label]);
    await db.batch(statements);
    accessUrl = '/test-disc#codigo=' + encodeURIComponent(accessCode);
  } else if (toolKey === 'metas-vida') {
    await db.run('INSERT INTO life_goal_processes (id, name, created_at, updated_at) VALUES (?, ?, ?, ?)', sessionId, label, now, now);
  } else if (toolKey === 'inscripcion-vida' || toolKey === 'prediagnostico-vida') {
    const rawEmail = String(payload.email || folioRow.email || '').trim().toLowerCase();
    const emailKey = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)
      ? rawEmail
      : (folioRow.folio_key.toLowerCase().replace(/[^a-z0-9.-]/g, '') + '@folio.local');
    const coachName = prcText(payload.coachName || 'Paola Andrea Peña', 100, false) || 'Paola Andrea Peña';
    const existing = await db.first('SELECT id, code FROM life_intake_processes WHERE email_key = ?', emailKey);
    if (existing) {
      sessionId = existing.id;
      accessCode = existing.code;
    } else {
      accessCode = 'vida' + prcToken();
      const agreement = {
        nombre: folioRow.display_name, correo: emailKey, telefono: '', documento: folioRow.doc_id || '',
        ciudad: '', coach: coachName, sesiones: 8, modalidad: 'Virtual', valor: '', privacidad: '', agenda: [],
      };
      const diagnosis = { respuestas: Array(14).fill(''), aprendizaje: '' };
      await db.run(
        `INSERT INTO life_intake_processes (id, code, email_key, name, created_at, agreement, diagnosis)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        sessionId, accessCode, emailKey, folioRow.display_name, now, JSON.stringify(agreement), JSON.stringify(diagnosis)
      );
    }
    accessUrl = '/ingreso-coaching-vida?codigo=' + encodeURIComponent(accessCode) +
      (toolKey === 'prediagnostico-vida' ? '&tipo=pre' : '');
  } else if (toolKey === 'diagnostico') {
    accessCode = prcToken().slice(0, 16);
    await db.run('INSERT INTO diagnosis_sessions (id, code, name, created_at) VALUES (?, ?, ?, ?)', sessionId, accessCode, label, now);
    accessUrl = '/diagnostico-individual?codigo=' + encodeURIComponent(accessCode);
    if (folioRow.team_id && teamHelpers?.teamsLinkSession) {
      await teamHelpers.teamsLinkSession(db, folioRow.team_id, 'diagnostico', sessionId);
    }
  } else if (toolKey === 'logros') {
    const rawCode = prcToken().slice(0, 16);
    accessCode = 'LOG-' + rawCode.toUpperCase().match(/.{4}/g).join('-');
    const sessionDate = typeof payload.sessionDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(payload.sessionDate)
      ? payload.sessionDate
      : new Date().toISOString().slice(0, 10);
    const snapshot = folioRow.team_id && teamHelpers?.teamsLogrosSnapshot
      ? await teamHelpers.teamsLogrosSnapshot(db, folioRow.team_id) : null;
    const wheelBaseline = snapshot?.wheelBaseline?.length
      ? snapshot.wheelBaseline
      : ['Comunicación y resolución de conflictos', 'Trabajo en equipo', 'Liderazgo', 'Organización y proyección', 'Manejo del tiempo', 'Confianza', 'Propósito', 'Positividad'].map(name => ({ name, score: null }));
    const board = {
      strengthsGroupNote: '', saboteurSignal: '', saboteurGroupNote: '', sageAntidotes: [], sageGroupNote: '',
      superpowers: {
        theme: 'Nuestro siguiente paso como equipo en ' + label,
        cards: {
          intuicion: { cardIndex: 0, drawn: false, answer: '', slot: '', customQuestion: '', order: 0 },
          emociones: { cardIndex: 0, drawn: false, answer: '', slot: '', customQuestion: '', order: 1 },
          accion: { cardIndex: 0, drawn: false, answer: '', slot: '', customQuestion: '', order: 2 },
          pensamientos: { cardIndex: 0, drawn: false, answer: '', slot: '', customQuestion: '', order: 3 },
          palabras: { cardIndex: 0, drawn: false, answer: '', slot: '', customQuestion: '', order: 4 },
        },
        continuityPlan: '',
      },
      sync: { revision: 0, updatedAt: 0, actor: '', actionLabel: '', eventId: '', eventKind: '', activeDeck: '', timer: { seconds: 180, running: false, updatedAt: 0 } },
    };
    await db.batch([
      [`INSERT INTO logros_sessions (id, access_code, organization, team_name, coach_name, leader_name,
          session_date, enabled, archived, closing, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, 1, 0, '{}', ?, ?)`,
        sessionId, rawCode, folioRow.organization || label, label, 'Paola Andrea Peña', folioRow.leader_name || '', sessionDate, now, now],
      [`INSERT INTO logros_team_context (session_id, team_id, wheel_baseline_json, context_json, board_json, updated_at)
        VALUES (?, ?, ?, ?, ?, ?)`,
        sessionId, folioRow.team_id || null, JSON.stringify(wheelBaseline), JSON.stringify(snapshot?.context || {}), JSON.stringify(board), now],
    ]);
    if (folioRow.team_id && teamHelpers?.teamsLinkSession) {
      await teamHelpers.teamsLinkSession(db, folioRow.team_id, 'logros', sessionId);
    }
    accessUrl = '/logros-del-equipo?codigo=' + encodeURIComponent(accessCode);
  }

  const nextOrderRow = await db.first('SELECT COALESCE(MAX(sort_order), -1) + 1 AS nextOrder FROM process_session_links WHERE process_id = ? AND stage_key = ?', folioRow.id, stageKey);
  const timeline = prcAppendTimeline(folioRow.timeline_json, {
    kind: 'sesion',
    stageKey,
    title: 'Sesión creada: ' + meta.label,
    detail: label + (accessCode ? ' · Código ' + accessCode : ''),
    at: now,
  });
  await db.batch([
    [`INSERT INTO process_session_links (process_id, stage_key, tool_key, session_id, title, access_code, status, sort_order, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, 'pendiente', ?, ?, ?)
      ON CONFLICT(tool_key, session_id) DO UPDATE SET process_id = excluded.process_id, stage_key = excluded.stage_key, title = excluded.title, updated_at = excluded.updated_at`,
      folioRow.id, stageKey, toolKey, sessionId, label, accessCode, nextOrderRow?.nextOrder ?? 0, now, now],
    ['UPDATE coaching_processes SET timeline_json = ?, updated_at = ? WHERE id = ?', timeline, now, folioRow.id],
  ]);

  return { session: { toolKey, stageKey, sessionId, title: label, accessCode, accessUrl } };
}

// ---------------------------------------------------------------------------
// Detalle completo y listado de folios
// ---------------------------------------------------------------------------
async function prcDetail(db, id) {
  const row = await db.first('SELECT * FROM coaching_processes WHERE id = ?', id);
  if (!row) return null;
  const links = await db.all(
    'SELECT * FROM process_session_links WHERE process_id = ? ORDER BY stage_key, sort_order, created_at', id
  );
  const enriched = await Promise.all(links.map(link => prcEnrichLink(db, link)));
  const stageConfig = prcReadStageConfig(row.stage_config_json, row.modality);
  const dossier = prcReadDossier(row.dossier_json);
  const stages = prcComputeStageTrafficLight(row.modality, stageConfig, enriched, dossier);
  const manualTimeline = prcReadTimeline(row.timeline_json);
  const sessionEvents = enriched.filter(s => s.exists && s.submittedAt).map(s => ({
    id: 'sub-' + s.toolKey + '-' + s.sessionId,
    kind: 'completada',
    stageKey: s.stageKey,
    title: 'Completada: ' + s.toolLabel,
    detail: s.title,
    at: s.submittedAt,
  }));
  const timeline = [...manualTimeline, ...sessionEvents].sort((a, b) => (b.at || 0) - (a.at || 0));
  const availableSessions = await prcAvailableSessions(db, row.modality);

  return {
    ...prcFormatFolioHeader(row),
    stageConfig,
    stages,
    stageProgress: stages.map(s => ({ key: s.key, number: s.number, label: s.label, status: s.status, count: s.sessions.length })),
    timeline,
    dossier,
    availableSessions,
  };
}

async function prcList(url, db) {
  const q = (url.searchParams.get('q') || '').trim().toLowerCase();
  const modality = (url.searchParams.get('modality') || '').trim().toLowerCase();
  const statusFilter = (url.searchParams.get('status') || '').trim().toLowerCase();

  const where = [];
  const args = [];
  if (prcModalities.includes(modality)) {
    where.push('modality = ?');
    args.push(modality);
  }
  if (statusFilter === 'all') {
    // include everything
  } else if (prcStatuses.includes(statusFilter)) {
    where.push('status = ?');
    args.push(statusFilter);
  } else {
    where.push("status <> 'papelera'");
  }
  if (q) {
    const like = '%' + q + '%';
    where.push('(lower(folio_key) LIKE ? OR lower(display_name) LIKE ? OR lower(doc_id) LIKE ? OR lower(organization) LIKE ? OR lower(email) LIKE ?)');
    args.push(like, like, like, like, like);
  }
  const sql = 'SELECT * FROM coaching_processes' + (where.length ? ' WHERE ' + where.join(' AND ') : '') + ' ORDER BY updated_at DESC, created_at DESC';
  const rows = await db.all(sql, ...args);
  const allLinks = rows.length
    ? await db.all('SELECT * FROM process_session_links ORDER BY stage_key, sort_order, created_at')
    : [];
  const byProcess = new Map();
  for (const link of allLinks) {
    if (!byProcess.has(link.process_id)) byProcess.set(link.process_id, []);
    byProcess.get(link.process_id).push(link);
  }

  const processes = await Promise.all(rows.map(async row => {
    const links = byProcess.get(row.id) || [];
    const enriched = await Promise.all(links.map(l => prcEnrichLink(db, l)));
    const stageConfig = prcReadStageConfig(row.stage_config_json, row.modality);
    const dossier = prcReadDossier(row.dossier_json);
    const stages = prcComputeStageTrafficLight(row.modality, stageConfig, enriched, dossier);
    return {
      ...prcFormatFolioHeader(row),
      sessionCount: enriched.filter(s => s.exists).length,
      stageProgress: stages.map(s => ({ key: s.key, number: s.number, label: s.label, status: s.status, count: s.sessions.length })),
    };
  }));

  // Equipos existentes en coaching_teams aún sin folio (ej. Discamus) para importación segura en 1 clic
  const unlinkedTeams = await prcSafeQuery(() => db.all(
    `SELECT t.id, t.name, t.organization, t.leader_name AS leaderName, t.notes,
      (SELECT COUNT(*) FROM team_session_links l WHERE l.team_id = t.id) AS linkedSessions
     FROM coaching_teams t
     WHERE NOT EXISTS (SELECT 1 FROM coaching_processes p WHERE p.team_id = t.id AND p.status <> 'papelera')
     ORDER BY t.updated_at DESC`
  ), []);

  return prcReply({ processes, unlinkedTeams, catalog: prcStagesCatalog });
}

async function prcCreate(request, db) {
  const payload = await prcBody(request);
  const importTeamId = typeof payload.importTeamId === 'string' ? payload.importTeamId.trim() : '';
  let teamRow = null;
  if (importTeamId) {
    teamRow = await prcSafeQuery(() => db.first('SELECT * FROM coaching_teams WHERE id = ?', importTeamId), null);
    if (!teamRow) return prcFailure('No encontramos ese equipo para importar.', 404);
  }

  const built = prcBuildFolio({
    modality: teamRow ? 'equipos' : payload.modality,
    displayName: payload.displayName || teamRow?.name || '',
    docId: payload.docId ?? payload.nit ?? '',
    nitDv: payload.nitDv ?? '',
    teamCode: payload.teamCode || '',
    cycleLabel: payload.cycleLabel || '',
    organization: payload.organization || teamRow?.organization || '',
    email: payload.email || '',
    leaderName: payload.leaderName || teamRow?.leader_name || '',
    notes: payload.notes || teamRow?.notes || '',
  });
  if (built.error) return prcFailure(built.error);

  const f = built.folio;
  const duplicate = await db.first('SELECT id, folio_key, status FROM coaching_processes WHERE folio_key = ?', f.folioKey);
  if (duplicate) {
    return prcFailure(
      'Ya existe un folio con la clave ' + duplicate.folio_key +
      (duplicate.status === 'papelera' ? ' (en Papelera; puedes restaurarlo desde allí)' : '. Abre el folio existente o agrega un sufijo de ciclo (ej. C2).'),
      409
    );
  }

  const id = prcToken();
  const now = Date.now();
  const timeline = prcAppendTimeline('[]', {
    kind: 'folio',
    stageKey: 'acercamiento',
    title: teamRow ? 'Folio importado desde Equipos (' + teamRow.name + ')' : 'Folio creado',
    detail: f.displayLabel,
    at: now,
  });

  const statements = [[
    `INSERT INTO coaching_processes (id, modality, folio_key, display_name, doc_id, nit_dv, team_code, cycle_label,
      organization, email, leader_name, team_id, notes, status, stage_config_json, timeline_json, dossier_json, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'activo', '{}', ?, '{}', ?, ?)`,
    id, f.modality, f.folioKey, f.displayName, f.docId, f.nitDv, f.teamCode, f.cycleLabel,
    f.organization, f.email, f.leaderName, teamRow ? teamRow.id : null, f.notes, timeline, now, now,
  ]];

  // Si importa equipo existente, vincular automáticamente sus sesiones existentes sin borrar ni duplicar
  if (teamRow) {
    const teamLinks = await prcSafeQuery(() => db.all('SELECT tool, session_id FROM team_session_links WHERE team_id = ? ORDER BY linked_at', teamRow.id), []);
    let order = 0;
    for (const tl of teamLinks) {
      const stageKey = tl.tool === 'logros' ? 'logros' : 'diagnostico';
      statements.push([
        `INSERT OR IGNORE INTO process_session_links (process_id, stage_key, tool_key, session_id, title, access_code, status, sort_order, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, '', 'pendiente', ?, ?, ?)`,
        id, stageKey, tl.tool, tl.session_id, teamRow.name, order++, now, now,
      ]);
      if (tl.tool === 'rueda') {
        const hasRetos = await prcSafeQuery(() => db.first('SELECT session_id FROM team_challenges WHERE session_id = ?', tl.session_id), null);
        if (hasRetos) {
          statements.push([
            `INSERT OR IGNORE INTO process_session_links (process_id, stage_key, tool_key, session_id, title, access_code, status, sort_order, created_at, updated_at)
             VALUES (?, 'retos', 'retos', ?, ?, '', 'pendiente', ?, ?, ?)`,
            id, tl.session_id, 'Retos · ' + teamRow.name, order++, now, now,
          ]);
        }
        const hasReinv = await prcSafeQuery(() => db.first('SELECT session_id FROM reinvencion_rounds WHERE session_id = ?', tl.session_id), null);
        if (hasReinv) {
          statements.push([
            `INSERT OR IGNORE INTO process_session_links (process_id, stage_key, tool_key, session_id, title, access_code, status, sort_order, created_at, updated_at)
             VALUES (?, 'reinvencion', 'reinvencion', ?, ?, '', 'pendiente', ?, ?, ?)`,
            id, tl.session_id, 'Reinvención · ' + teamRow.name, order++, now, now,
          ]);
        }
      }
    }
  }

  await db.batch(statements);
  const detail = await prcDetail(db, id);
  return prcReply({ saved: true, id, folioKey: f.folioKey, process: detail }, 201);
}

async function prcUpdate(request, db, id, teamHelpers) {
  const row = await db.first('SELECT * FROM coaching_processes WHERE id = ?', id);
  if (!row) return prcFailure('No encontramos ese folio de proceso.', 404);
  const payload = await prcBody(request);
  const action = payload.action;
  const now = Date.now();

  if (action === 'update') {
    const displayName = payload.displayName !== undefined ? prcText(payload.displayName, 120, false) : row.display_name;
    const organization = payload.organization !== undefined ? prcText(payload.organization, 120, true) : row.organization;
    const email = payload.email !== undefined ? prcText(payload.email, 180, true) : row.email;
    const leaderName = payload.leaderName !== undefined ? prcText(payload.leaderName, 100, true) : row.leader_name;
    const notes = payload.notes !== undefined ? prcText(payload.notes, 2000, true) : row.notes;
    const nextStatus = payload.status !== undefined ? String(payload.status).trim() : row.status;
    if ([displayName, organization, email, leaderName, notes].includes(null)) return prcFailure('Revisa los datos del folio.');
    if (!prcEditableStatuses.includes(nextStatus) && nextStatus !== row.status) {
      return prcFailure('Usa las acciones de archivar o papelera para cambiar a ese estado.');
    }
    await db.run(
      `UPDATE coaching_processes SET display_name = ?, organization = ?, email = ?, leader_name = ?, notes = ?, status = ?, updated_at = ? WHERE id = ?`,
      displayName, organization, email, leaderName, notes, nextStatus, now, id
    );
    return prcReply({ saved: true, process: await prcDetail(db, id) });
  }

  if (action === 'stage-config') {
    const current = prcReadStageConfig(row.stage_config_json, row.modality);
    const catalog = prcStagesCatalog[row.modality] || prcStagesCatalog.vida;
    const stageKey = typeof payload.stageKey === 'string' ? payload.stageKey : '';
    const stageDef = catalog.find(s => s.key === stageKey);
    if (!stageDef) return prcFailure('Indica una etapa válida (1 a 6).');
    if (Array.isArray(payload.enabledTools)) {
      current.enabledTools[stageKey] = payload.enabledTools.filter(t => stageDef.selectableTools.includes(t));
    }
    if (payload.manualState === '' || payload.manualState === null) {
      delete current.stageStates[stageKey];
    } else if (prcStageStates.includes(payload.manualState)) {
      current.stageStates[stageKey] = payload.manualState;
    }
    if (payload.note !== undefined) {
      const cleanNote = prcText(payload.note ?? '', 2000, true);
      if (cleanNote === null) return prcFailure('La nota de etapa admite hasta 2000 caracteres.');
      current.stageNotes[stageKey] = cleanNote;
    }
    await db.run('UPDATE coaching_processes SET stage_config_json = ?, updated_at = ? WHERE id = ?', JSON.stringify(current), now, id);
    return prcReply({ saved: true, process: await prcDetail(db, id) });
  }

  if (action === 'create-session') {
    const res = await prcCreateToolSession(db, row, payload, teamHelpers);
    if (res.error) return prcFailure(res.error);
    return prcReply({ saved: true, session: res.session, process: await prcDetail(db, id) }, 201);
  }

  if (action === 'link-session') {
    const toolKey = typeof payload.toolKey === 'string' ? payload.toolKey.trim() : '';
    const sessionId = typeof payload.sessionId === 'string' ? payload.sessionId.trim() : '';
    const meta = prcToolMeta[toolKey];
    if (!meta || !sessionId || sessionId.length > 64) return prcFailure('Indica una herramienta y una sesión válidas.');
    const stageKey = prcStageKeys.includes(payload.stageKey) ? payload.stageKey : meta.stage;
    const title = prcText(payload.title || meta.label, 120, true) || meta.label;
    const accessCode = prcText(payload.accessCode || '', 80, true) || '';
    const nextOrderRow = await db.first('SELECT COALESCE(MAX(sort_order), -1) + 1 AS nextOrder FROM process_session_links WHERE process_id = ? AND stage_key = ?', id, stageKey);
    const timeline = prcAppendTimeline(row.timeline_json, {
      kind: 'vinculo', stageKey, title: 'Sesión vinculada: ' + meta.label, detail: title, at: now,
    });
    await db.batch([
      [`INSERT INTO process_session_links (process_id, stage_key, tool_key, session_id, title, access_code, status, sort_order, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, 'pendiente', ?, ?, ?)
        ON CONFLICT(tool_key, session_id) DO UPDATE SET process_id = excluded.process_id, stage_key = excluded.stage_key, title = excluded.title, updated_at = excluded.updated_at`,
        id, stageKey, toolKey, sessionId, title, accessCode, nextOrderRow?.nextOrder ?? 0, now, now],
      ['UPDATE coaching_processes SET timeline_json = ?, updated_at = ? WHERE id = ?', timeline, now, id],
    ]);
    return prcReply({ saved: true, process: await prcDetail(db, id) });
  }

  if (action === 'unlink-session') {
    const toolKey = typeof payload.toolKey === 'string' ? payload.toolKey.trim() : '';
    const sessionId = typeof payload.sessionId === 'string' ? payload.sessionId.trim() : '';
    if (!toolKey || !sessionId) return prcFailure('Indica la sesión que quieres desvincular.');
    await db.batch([
      ['DELETE FROM process_session_links WHERE process_id = ? AND tool_key = ? AND session_id = ?', id, toolKey, sessionId],
      ['UPDATE coaching_processes SET updated_at = ? WHERE id = ?', now, id],
    ]);
    return prcReply({ saved: true, process: await prcDetail(db, id) });
  }

  if (action === 'timeline-note') {
    if (payload.deleteId) {
      const list = prcReadTimeline(row.timeline_json).filter(item => item.id !== payload.deleteId);
      await db.run('UPDATE coaching_processes SET timeline_json = ?, updated_at = ? WHERE id = ?', JSON.stringify(list), now, id);
      return prcReply({ saved: true, process: await prcDetail(db, id) });
    }
    const title = prcText(payload.title || 'Nota de seguimiento', 160, false);
    const detail = prcText(payload.detail ?? '', 500, true);
    const stageKey = prcStageKeys.includes(payload.stageKey) ? payload.stageKey : '';
    if (!title || detail === null) return prcFailure('Escribe la nota de seguimiento (hasta 500 caracteres).');
    const timeline = prcAppendTimeline(row.timeline_json, { kind: 'nota', stageKey, title, detail, at: now });
    await db.run('UPDATE coaching_processes SET timeline_json = ?, updated_at = ? WHERE id = ?', timeline, now, id);
    return prcReply({ saved: true, process: await prcDetail(db, id) });
  }

  if (action === 'dossier-save') {
    const current = prcReadDossier(row.dossier_json);
    const title = payload.title !== undefined ? prcText(payload.title, 180, true) : current.title;
    const executiveSummary = payload.executiveSummary !== undefined ? prcText(payload.executiveSummary, 4000, true) : current.executiveSummary;
    const conclusions = payload.conclusions !== undefined ? prcText(payload.conclusions, 4000, true) : current.conclusions;
    const recommendations = payload.recommendations !== undefined ? prcText(payload.recommendations, 4000, true) : current.recommendations;
    if ([title, executiveSummary, conclusions, recommendations].includes(null)) {
      return prcFailure('Revisa los textos del Informe Final (hasta 4000 caracteres por sección).');
    }
    const includedStages = Array.isArray(payload.includedStages)
      ? payload.includedStages.filter(k => prcStageKeys.includes(k))
      : current.includedStages;
    const excludedSessions = Array.isArray(payload.excludedSessions)
      ? payload.excludedSessions.map(String).slice(0, 100)
      : current.excludedSessions;
    const finalizedAt = payload.finalize === true ? now : payload.finalize === false ? null : current.finalizedAt;
    const nextDossier = { title, executiveSummary, conclusions, recommendations, includedStages, excludedSessions, finalizedAt };
    await db.run('UPDATE coaching_processes SET dossier_json = ?, updated_at = ? WHERE id = ?', JSON.stringify(nextDossier), now, id);
    return prcReply({ saved: true, dossier: nextDossier, process: await prcDetail(db, id) });
  }

  if (action === 'archive') {
    const timeline = prcAppendTimeline(row.timeline_json, { kind: 'estado', title: 'Folio archivado', at: now });
    await db.run("UPDATE coaching_processes SET status = 'archivado', archived_at = ?, timeline_json = ?, updated_at = ? WHERE id = ?", now, timeline, now, id);
    return prcReply({ saved: true, process: await prcDetail(db, id) });
  }
  if (action === 'unarchive') {
    const timeline = prcAppendTimeline(row.timeline_json, { kind: 'estado', title: 'Folio reactivado', at: now });
    await db.run("UPDATE coaching_processes SET status = 'activo', archived_at = NULL, timeline_json = ?, updated_at = ? WHERE id = ?", timeline, now, id);
    return prcReply({ saved: true, process: await prcDetail(db, id) });
  }
  if (action === 'trash') {
    const timeline = prcAppendTimeline(row.timeline_json, { kind: 'estado', title: 'Folio enviado a Papelera', at: now });
    await db.run("UPDATE coaching_processes SET status = 'papelera', trashed_at = ?, timeline_json = ?, updated_at = ? WHERE id = ?", now, timeline, now, id);
    return prcReply({ saved: true, process: await prcDetail(db, id) });
  }
  if (action === 'restore') {
    const timeline = prcAppendTimeline(row.timeline_json, { kind: 'estado', title: 'Folio restaurado desde Papelera', at: now });
    await db.run("UPDATE coaching_processes SET status = 'activo', trashed_at = NULL, archived_at = NULL, timeline_json = ?, updated_at = ? WHERE id = ?", timeline, now, id);
    return prcReply({ saved: true, process: await prcDetail(db, id) });
  }

  return prcFailure('Acción no disponible para el folio.');
}

async function prcDelete(request, db, id) {
  const row = await db.first('SELECT id, folio_key FROM coaching_processes WHERE id = ?', id);
  if (!row) return prcFailure('No encontramos ese folio.', 404);
  const payload = await prcBody(request);
  const confirm = String(payload.confirm || '').trim().toUpperCase();
  if (!confirm || confirm !== row.folio_key.toUpperCase()) {
    return prcFailure('Escribe exactamente la clave del folio (' + row.folio_key + ') para confirmar el borrado definitivo.');
  }
  // Borra SOLO el folio y sus enlaces; preserva intactas todas las sesiones reales existentes.
  await db.batch([
    ['DELETE FROM process_session_links WHERE process_id = ?', id],
    ['DELETE FROM coaching_processes WHERE id = ?', id],
  ]);
  return prcReply({ deleted: true, id, folioKey: row.folio_key });
}

// ---------------------------------------------------------------------------
// Auto-vínculo de sesiones y equipos a folios (sin importación ni vínculo manual)
// Cada sesión nueva crea o reutiliza el folio de su coachee / equipo y queda
// enlazada a su etapa. Estas funciones nunca deben romper la operación principal.
// ---------------------------------------------------------------------------
function prcFolioKeyForTeam(docId, teamCode, cycleLabel = '') {
  const base = (docId ? docId + '-EQ-' : 'EQ-') + (teamCode || 'EQUIPO');
  return base + (cycleLabel ? '-' + cycleLabel : '');
}

async function prcNextSortOrder(db, processId, stageKey) {
  const row = await prcSafeQuery(() => db.first(
    'SELECT COALESCE(MAX(sort_order), -1) + 1 AS nextOrder FROM process_session_links WHERE process_id = ? AND stage_key = ?',
    processId, stageKey
  ), { nextOrder: 0 });
  return row?.nextOrder ?? 0;
}

async function prcAttachSession(db, processId, toolKey, sessionId, title = '', accessCode = '') {
  const meta = prcToolMeta[toolKey];
  if (!meta || !processId || !sessionId) return false;
  const existing = await prcSafeQuery(() => db.first(
    'SELECT process_id FROM process_session_links WHERE tool_key = ? AND session_id = ?', toolKey, sessionId
  ), null);
  if (existing) return existing.process_id === processId;
  const stageKey = meta.stage;
  const order = await prcNextSortOrder(db, processId, stageKey);
  const now = Date.now();
  const label = prcText(title || meta.label, 120, true) || meta.label;
  const result = await db.run(
    `INSERT OR IGNORE INTO process_session_links (process_id, stage_key, tool_key, session_id, title, access_code, status, sort_order, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, 'pendiente', ?, ?, ?)`,
    processId, stageKey, toolKey, sessionId, label, accessCode || '', order, now, now
  );
  const changed = Number(result?.meta?.changes ?? result?.changes ?? 0) > 0;
  if (changed) {
    try {
      const proc = await db.first('SELECT timeline_json FROM coaching_processes WHERE id = ?', processId);
      if (proc) {
        const timeline = prcAppendTimeline(proc.timeline_json, {
          kind: 'sesion', stageKey, title: 'Sesión vinculada: ' + meta.label, detail: label, at: now,
        });
        await db.run('UPDATE coaching_processes SET timeline_json = ?, updated_at = ? WHERE id = ?', timeline, now, processId);
      }
    } catch {}
  }
  return true;
}

async function prcAttachIntakeLinks(db, processId, intakeId, modality = 'vida', title = '') {
  await prcAttachSession(db, processId, 'inscripcion-vida', intakeId, title || 'Inscripción y acuerdo');
  if (modality === 'vida') {
    await prcAttachSession(db, processId, 'prediagnostico-vida', intakeId, title || 'Prediagnóstico');
  }
}

async function prcEnsureProcessHasDoc(db, processId, docId, email) {
  try {
    const row = await db.first('SELECT id, doc_id, email FROM coaching_processes WHERE id = ?', processId);
    if (!row) return;
    const cleanDoc = prcNormalizeId(docId || '').slice(0, prcIdMaxLength);
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const updates = [];
    const args = [];
    if (cleanDoc && !prcNormalizeId(row.doc_id)) { updates.push('doc_id = ?'); args.push(cleanDoc); }
    if (cleanEmail && !row.email) { updates.push('email = ?'); args.push(cleanEmail); }
    if (updates.length) {
      await db.run('UPDATE coaching_processes SET ' + updates.join(', ') + ', updated_at = ? WHERE id = ?', ...args, Date.now(), processId);
    }
  } catch {}
}

async function prcSyncPersonProcess(db, { toolKey, sessionId, modality, docId, name, email, title, createdAt }) {
  const meta = prcToolMeta[toolKey];
  if (!meta) return null;
  const mod = prcModalities.includes(modality) ? modality : 'vida';
  const existingLink = await prcSafeQuery(() => db.first(
    'SELECT process_id FROM process_session_links WHERE tool_key = ? AND session_id = ?', toolKey, sessionId
  ), null);
  if (existingLink) {
    await prcEnsureProcessHasDoc(db, existingLink.process_id, docId, email);
    if (toolKey === 'inscripcion-vida' || toolKey === 'prediagnostico-vida') {
      await prcAttachIntakeLinks(db, existingLink.process_id, sessionId, mod, name || title || '');
    }
    return existingLink.process_id;
  }
  const cleanDoc = prcNormalizeId(docId || '').slice(0, prcIdMaxLength);
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const cleanName = prcText(name || '', 120, true) || '';
  const rows = await prcSafeQuery(() => db.all(
    "SELECT * FROM coaching_processes WHERE modality = ? ORDER BY CASE WHEN status = 'papelera' THEN 1 ELSE 0 END, updated_at DESC", mod
  ), []);
  let target = null;
  if (cleanDoc) {
    target = rows.find(r => prcNormalizeId(r.doc_id) === cleanDoc || prcFolioKeyMatchesDoc(r.folio_key, cleanDoc)) || null;
  }
  const noDocRows = rows.filter(r => !prcNormalizeId(r.doc_id));
  if (!target && cleanEmail) {
    target = noDocRows.find(r => String(r.email || '').toLowerCase() === cleanEmail) || null;
  }
  if (!target && cleanName) {
    target = noDocRows.find(r => prcSameName(r.display_name, cleanName)) || null;
  }
  const now = Date.now();
  let processId;
  if (target) {
    processId = target.id;
    const updates = [];
    const args = [];
    if (cleanDoc && !prcNormalizeId(target.doc_id)) { updates.push('doc_id = ?'); args.push(cleanDoc); }
    if (cleanEmail && !target.email) { updates.push('email = ?'); args.push(cleanEmail); }
    if (updates.length) {
      await db.run('UPDATE coaching_processes SET ' + updates.join(', ') + ', updated_at = ? WHERE id = ?', ...args, now, processId);
    }
  } else {
    const year = new Date(createdAt || now).getUTCFullYear();
    const prefix = mod === 'vida' ? 'VID' : 'EJE';
    const existingKeys = new Set(rows.map(r => r.folio_key));
    let folioKey;
    if (cleanDoc) {
      folioKey = cleanDoc;
      if (existingKeys.has(folioKey)) {
        let n = 2;
        while (existingKeys.has(folioKey + '-' + n)) n++;
        folioKey = folioKey + '-' + n;
      }
    } else {
      let tries = 0;
      do {
        folioKey = prefix + '-' + year + '-' + prcToken().slice(0, 4).toUpperCase();
        tries++;
      } while (existingKeys.has(folioKey) && tries < 25);
    }
    processId = prcToken();
    const display = cleanName || meta.label;
    const seed = [{ id: prcToken().slice(0, 16), kind: 'folio', stageKey: 'acercamiento', title: 'Folio creado automáticamente', detail: display + (cleanDoc ? ' · Doc. ' + cleanDoc : ''), at: now }];
    await db.run(
      `INSERT INTO coaching_processes (id, modality, folio_key, display_name, doc_id, nit_dv, team_code, cycle_label,
        organization, email, leader_name, team_id, notes, status, stage_config_json, timeline_json, dossier_json, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, '', '', '', '', ?, '', NULL, '', 'activo', '{}', ?, '{}', ?, ?)`,
      processId, mod, folioKey, display, cleanDoc, cleanEmail, JSON.stringify(seed), now, now
    );
  }
  const linkTitle = cleanName || title || meta.label;
  if (toolKey === 'inscripcion-vida' || toolKey === 'prediagnostico-vida') {
    await prcAttachIntakeLinks(db, processId, sessionId, mod, linkTitle);
  } else {
    await prcAttachSession(db, processId, toolKey, sessionId, linkTitle);
  }
  return processId;
}

async function prcAttachRuedaDerived(db, processId, ruedaSessionId, label = '') {
  try {
    const retos = await prcSafeQuery(() => db.first('SELECT session_id FROM team_challenges WHERE session_id = ?', ruedaSessionId), null);
    if (retos) await prcAttachSession(db, processId, 'retos', ruedaSessionId, label ? 'Retos · ' + label : 'Retos del equipo');
    const reinv = await prcSafeQuery(() => db.first('SELECT session_id FROM reinvencion_rounds WHERE session_id = ?', ruedaSessionId), null);
    if (reinv) await prcAttachSession(db, processId, 'reinvencion', ruedaSessionId, label ? 'Reinvención · ' + label : 'Reinvención (PHVA)');
  } catch {}
}

async function prcFindTeamByNit(db, nitDoc, exceptId = '') {
  if (!nitDoc) return null;
  const teams = await prcSafeQuery(() => db.all('SELECT * FROM coaching_teams'), []);
  const byNit = teams.find(t => t.id !== exceptId && prcNormalizeId(t.nit || '') === nitDoc);
  if (byNit) return byNit;
  const proc = await prcSafeQuery(() => db.first(
    "SELECT team_id FROM coaching_processes WHERE modality = 'equipos' AND doc_id = ? AND team_id IS NOT NULL AND team_id <> ''", nitDoc
  ), null);
  if (proc?.team_id && proc.team_id !== exceptId) {
    const team = await prcSafeQuery(() => db.first('SELECT * FROM coaching_teams WHERE id = ?', proc.team_id), null);
    if (team) return team;
  }
  return null;
}

async function procesosFindTeamByNit(db, nit, exceptId = '') {
  try {
    return await prcFindTeamByNit(db, prcNormalizeId(nit || ''), exceptId || '');
  } catch {
    return null;
  }
}

async function prcTeamInsert(db, row) {
  try {
    await db.run(
      `INSERT INTO coaching_teams (id, name, organization, leader_name, notes, members_json, baseline_json, created_at, updated_at, nit, nit_dv)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      row.id, row.name, row.organization, row.leaderName, row.notes, row.membersJson, row.baselineJson,
      row.createdAt, row.updatedAt, row.nit, row.nitDv
    );
  } catch (error) {
    if (!/no such column/i.test(String(error?.message || error))) throw error;
    await db.run(
      `INSERT INTO coaching_teams (id, name, organization, leader_name, notes, members_json, baseline_json, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      row.id, row.name, row.organization, row.leaderName, row.notes, row.membersJson, row.baselineJson, row.createdAt, row.updatedAt
    );
  }
}

async function prcTeamSetNit(db, teamId, nitDoc, nitDv) {
  try {
    await db.run('UPDATE coaching_teams SET nit = ?, nit_dv = ? WHERE id = ?', nitDoc, nitDv, teamId);
  } catch (error) {
    if (!/no such column/i.test(String(error?.message || error))) throw error;
  }
}

async function procesosSyncTeam(db, teamId, nit) {
  try {
    const team = await prcSafeQuery(() => db.first('SELECT * FROM coaching_teams WHERE id = ?', String(teamId || '')), null);
    if (!team) return null;
    const suppliedNit = nit !== undefined && nit !== null && String(nit).trim() !== '' ? nit : '';
    const rawNit = suppliedNit || team.nit || '';
    const parsed = prcCleanNitInput(rawNit, team.nit_dv || '');
    const nitDoc = parsed.error ? '' : parsed.docId;
    const nitDv = parsed.error ? '' : parsed.nitDv;
    if (nitDoc && suppliedNit && !prcNormalizeId(team.nit || '')) {
      await prcTeamSetNit(db, team.id, nitDoc, nitDv);
      team.nit = nitDoc;
      team.nit_dv = nitDv;
    }
    const rows = await prcSafeQuery(() => db.all(
      "SELECT * FROM coaching_processes WHERE modality = 'equipos' ORDER BY CASE WHEN status = 'papelera' THEN 1 ELSE 0 END, updated_at DESC"
    ), []);
    let target = rows.find(r => r.team_id === team.id) || null;
    if (!target && nitDoc) target = rows.find(r => prcNormalizeId(r.doc_id) === nitDoc) || null;
    if (!target) target = rows.find(r => !prcNormalizeId(r.doc_id) && !r.team_id && prcSameName(r.display_name, team.name)) || null;
    const now = Date.now();
    let processId;
    if (target) {
      processId = target.id;
      const updates = [];
      const args = [];
      if (target.team_id !== team.id) { updates.push('team_id = ?'); args.push(team.id); }
      if (nitDoc && prcNormalizeId(target.doc_id) !== nitDoc) {
        updates.push('doc_id = ?'); args.push(nitDoc);
        updates.push('nit_dv = ?'); args.push(nitDv);
      } else if (nitDoc && (target.nit_dv || '') !== nitDv) {
        updates.push('nit_dv = ?'); args.push(nitDv);
      }
      if (updates.length) {
        await db.run('UPDATE coaching_processes SET ' + updates.join(', ') + ', updated_at = ? WHERE id = ?', ...args, now, processId);
      }
    } else {
      const teamCode = prcSlugCode(team.name, 'EQUIPO', 18);
      const existingKeys = new Set(rows.map(r => r.folio_key));
      let folioKey = prcFolioKeyForTeam(nitDoc, teamCode);
      if (existingKeys.has(folioKey)) {
        let n = 2;
        while (existingKeys.has(folioKey + '-' + n)) n++;
        folioKey = folioKey + '-' + n;
      }
      processId = prcToken();
      const label = team.name + (nitDoc ? ' · NIT ' + prcFormatNit(nitDoc, nitDv) : '');
      const seed = [{ id: prcToken().slice(0, 16), kind: 'folio', stageKey: 'acercamiento', title: 'Folio creado automáticamente', detail: label, at: now }];
      await db.run(
        `INSERT INTO coaching_processes (id, modality, folio_key, display_name, doc_id, nit_dv, team_code, cycle_label,
          organization, email, leader_name, team_id, notes, status, stage_config_json, timeline_json, dossier_json, created_at, updated_at)
         VALUES (?, 'equipos', ?, ?, ?, ?, ?, '', ?, '', ?, ?, ?, 'activo', '{}', ?, '{}', ?, ?)`,
        processId, folioKey, team.name, nitDoc, nitDv, teamCode, team.organization || '', team.leader_name || '', team.id,
        team.notes || '', JSON.stringify(seed), now, now
      );
    }
    const links = await prcSafeQuery(() => db.all(
      'SELECT tool, session_id FROM team_session_links WHERE team_id = ? ORDER BY linked_at', team.id
    ), []);
    for (const link of links) {
      if (!prcToolMeta[link.tool]) continue;
      await prcAttachSession(db, processId, link.tool, link.session_id, team.name);
      if (link.tool === 'rueda') await prcAttachRuedaDerived(db, processId, link.session_id, team.name);
    }
    return processId;
  } catch (error) {
    console.error('procesosSyncTeam', error);
    return null;
  }
}

async function procesosEnsureTeam(db, { teamId = '', nit = '', name = '' } = {}) {
  try {
    const existingId = typeof teamId === 'string' ? teamId.trim() : '';
    if (existingId) {
      const team = await prcSafeQuery(() => db.first('SELECT * FROM coaching_teams WHERE id = ?', existingId), null);
      if (team) {
        if (!prcNormalizeId(team.nit || '') && nit) {
          const parsed = prcCleanNitInput(nit, '');
          if (!parsed.error) {
            const dup = await prcFindTeamByNit(db, parsed.docId, team.id);
            if (!dup) {
              await prcTeamSetNit(db, team.id, parsed.docId, parsed.nitDv);
              await procesosSyncTeam(db, team.id, parsed.docId);
            }
          }
        } else {
          await procesosSyncTeam(db, team.id, team.nit || '');
        }
        return team.id;
      }
    }
    const parsed = prcCleanNitInput(nit || '', '');
    if (parsed.error) return '';
    const cleanName = prcText(name || '', 100, true) || '';
    if (!cleanName) return '';
    const dup = await prcFindTeamByNit(db, parsed.docId, '');
    if (dup) {
      await procesosSyncTeam(db, dup.id, parsed.docId);
      return dup.id;
    }
    const id = 'team_' + prcToken().slice(0, 16);
    const now = Date.now();
    await prcTeamInsert(db, {
      id, name: cleanName, organization: '', leaderName: '', notes: '', membersJson: '[]', baselineJson: '{}',
      createdAt: now, updatedAt: now, nit: parsed.docId, nitDv: parsed.nitDv,
    });
    await procesosSyncTeam(db, id, parsed.docId);
    return id;
  } catch (error) {
    console.error('procesosEnsureTeam', error);
    return '';
  }
}

async function procesosSyncSession(db, opts = {}) {
  try {
    const toolKey = typeof opts.toolKey === 'string' ? opts.toolKey.trim() : '';
    const meta = prcToolMeta[toolKey];
    const sessionId = typeof opts.sessionId === 'string' ? opts.sessionId.trim() : '';
    if (!meta || !sessionId) return null;
    const teamTools = ['rueda', 'diagnostico', 'adn', 'retos', 'reinvencion', 'logros'];
    if (teamTools.includes(toolKey)) {
      if (toolKey === 'retos' || toolKey === 'reinvencion') {
        const ruedaLink = await prcSafeQuery(() => db.first(
          "SELECT process_id FROM process_session_links WHERE tool_key = 'rueda' AND session_id = ?", sessionId
        ), null);
        if (ruedaLink) {
          await prcAttachSession(db, ruedaLink.process_id, toolKey, sessionId, opts.title || '');
          return ruedaLink.process_id;
        }
      }
      let teamId = typeof opts.teamId === 'string' ? opts.teamId.trim() : '';
      if (teamId) {
        const team = await prcSafeQuery(() => db.first('SELECT id FROM coaching_teams WHERE id = ?', teamId), null);
        if (!team) teamId = '';
      }
      if (!teamId) {
        const linkTool = toolKey === 'retos' || toolKey === 'reinvencion' ? 'rueda' : toolKey;
        const link = await prcSafeQuery(() => db.first(
          'SELECT team_id FROM team_session_links WHERE tool = ? AND session_id = ?', linkTool, sessionId
        ), null);
        if (link) teamId = link.team_id;
      }
      if (!teamId && toolKey === 'logros') {
        const ctx = await prcSafeQuery(() => db.first('SELECT team_id FROM logros_team_context WHERE session_id = ?', sessionId), null);
        if (ctx?.team_id) teamId = ctx.team_id;
      }
      if (!teamId) {
        if (opts.teamId) return null;
        return null;
      }
      const processId = await procesosSyncTeam(db, teamId, opts.nit);
      if (!processId) return null;
      await prcAttachSession(db, processId, toolKey, sessionId, opts.title || '');
      if (toolKey === 'rueda') await prcAttachRuedaDerived(db, processId, sessionId, opts.name || '');
      return processId;
    }
    return await prcSyncPersonProcess(db, {
      toolKey, sessionId,
      modality: opts.modality,
      docId: opts.docId,
      name: opts.name,
      email: opts.email,
      title: opts.title,
      createdAt: opts.createdAt,
    });
  } catch (error) {
    console.error('procesosSyncSession', error);
    return null;
  }
}

let prcReconcileActive = false;
async function prcReconcile(db) {
  if (prcReconcileActive) return;
  prcReconcileActive = true;
  try {
    // 1. Equipos de trabajo sin folio o con NIT pendiente de reflejar
    const teams = await prcSafeQuery(() => db.all('SELECT * FROM coaching_teams ORDER BY updated_at DESC'), []);
    const teamById = new Map(teams.map(t => [t.id, t]));
    for (const team of teams) {
      await procesosSyncTeam(db, team.id, team.nit || '');
    }
    // 2. Retos / Reinvención derivados de Ruedas ya vinculadas
    const ruedaLinks = await prcSafeQuery(() => db.all("SELECT process_id, session_id FROM process_session_links WHERE tool_key = 'rueda'"), []);
    for (const link of ruedaLinks) {
      await prcAttachRuedaDerived(db, link.process_id, link.session_id, '');
    }
    // 3. Inscripciones y prediagnósticos
    const intakeLinks = await prcSafeQuery(() => db.all(
      `SELECT l.process_id, l.session_id, l.title FROM process_session_links l
       JOIN coaching_processes p ON p.id = l.process_id
       WHERE l.tool_key = 'inscripcion-vida' AND p.modality = 'vida'`
    ), []);
    for (const link of intakeLinks) {
      await prcAttachSession(db, link.process_id, 'prediagnostico-vida', link.session_id, link.title || 'Prediagnóstico');
    }
    const intakes = await prcSafeQuery(() => db.all(
      `SELECT p.id, p.name, p.email_key, p.created_at, p.agreement FROM life_intake_processes p
       WHERE NOT EXISTS (SELECT 1 FROM process_session_links l
         WHERE l.tool_key IN ('inscripcion-vida', 'prediagnostico-vida') AND l.session_id = p.id)
       ORDER BY p.created_at LIMIT 200`
    ), []);
    for (const intake of intakes) {
      const ag = prcParseJson(intake.agreement, {});
      await prcSyncPersonProcess(db, {
        toolKey: 'inscripcion-vida', sessionId: intake.id, modality: 'vida',
        docId: ag.documento || '', name: intake.name, email: intake.email_key, title: intake.name, createdAt: intake.created_at,
      });
    }
    // 4. Sesiones personales sin vincular: coincidencia exacta y no ambigua por nombre
    const processes = await prcSafeQuery(() => db.all(
      "SELECT id, modality, display_name, doc_id, status FROM coaching_processes WHERE status <> 'papelera'"
    ), []);
    const matchProcess = (name, allowedModalities) => {
      const candidates = processes.filter(p => allowedModalities.includes(p.modality) && prcSameName(p.display_name, name));
      return candidates.length === 1 ? candidates[0] : null;
    };
    const personSources = [
      ['rueda-vida', 'life_wheel_sessions', 'SELECT id, label AS name FROM life_wheel_sessions t WHERE NOT EXISTS (SELECT 1 FROM process_session_links l WHERE l.tool_key = ? AND l.session_id = t.id) ORDER BY created_at DESC LIMIT 100', ['vida']],
      ['dafo-vida', 'life_dafo_sessions', 'SELECT id, label AS name FROM life_dafo_sessions t WHERE NOT EXISTS (SELECT 1 FROM process_session_links l WHERE l.tool_key = ? AND l.session_id = t.id) ORDER BY created_at DESC LIMIT 100', ['vida']],
      ['arbol', 'life_tree_sessions', 'SELECT id, label AS name FROM life_tree_sessions t WHERE NOT EXISTS (SELECT 1 FROM process_session_links l WHERE l.tool_key = ? AND l.session_id = t.id) ORDER BY created_at DESC LIMIT 100', ['vida']],
      ['comunicacion-ejecutiva', 'executive_communication_sessions', 'SELECT id, label AS name FROM executive_communication_sessions t WHERE NOT EXISTS (SELECT 1 FROM process_session_links l WHERE l.tool_key = ? AND l.session_id = t.id) ORDER BY created_at DESC LIMIT 100', ['ejecutivo']],
      ['sesion-ejecutiva', 'executive_leadership_sessions', 'SELECT id, label AS name FROM executive_leadership_sessions t WHERE NOT EXISTS (SELECT 1 FROM process_session_links l WHERE l.tool_key = ? AND l.session_id = t.id) ORDER BY created_at DESC LIMIT 100', ['ejecutivo']],
      ['metas-vida', 'life_goal_processes', 'SELECT id, name FROM life_goal_processes t WHERE NOT EXISTS (SELECT 1 FROM process_session_links l WHERE l.tool_key = ? AND l.session_id = t.id) ORDER BY created_at DESC LIMIT 100', ['vida', 'ejecutivo']],
      ['disc', 'disc_invitations', "SELECT i.id, COALESCE(s.name, t.team) AS name FROM disc_invitations i LEFT JOIN disc_submissions s ON s.id = i.id LEFT JOIN disc_teams t ON t.invitation_id = i.id WHERE NOT EXISTS (SELECT 1 FROM process_session_links l WHERE l.tool_key = ? AND l.session_id = i.id) ORDER BY i.created_at DESC LIMIT 100", ['vida', 'ejecutivo']],
    ];
    for (const [toolKey, , sql, allowed] of personSources) {
      const rows = await prcSafeQuery(() => db.all(sql, toolKey), []);
      for (const row of rows) {
        if (!row.name) continue;
        const candidate = matchProcess(row.name, allowed);
        if (candidate) await prcAttachSession(db, candidate.id, toolKey, row.id, row.name);
      }
    }
    // 5. Sesiones de equipos sin vínculo: coincidencia exacta por nombre de equipo
    const matchTeam = name => {
      const candidates = teams.filter(t => prcSameName(t.name, name));
      return candidates.length === 1 ? candidates[0] : null;
    };
    const teamSources = [
      ['rueda', "SELECT s.id, s.name FROM sessions s WHERE s.coach_owned = 1 AND s.id <> '00000000000000000000000000000000' AND NOT EXISTS (SELECT 1 FROM team_session_links l WHERE l.session_id = s.id) AND NOT EXISTS (SELECT 1 FROM process_session_links l WHERE l.tool_key = 'rueda' AND l.session_id = s.id) ORDER BY s.rowid DESC LIMIT 100"],
      ['diagnostico', 'SELECT d.id, d.name FROM diagnosis_sessions d WHERE NOT EXISTS (SELECT 1 FROM team_session_links l WHERE l.session_id = d.id) AND NOT EXISTS (SELECT 1 FROM process_session_links l WHERE l.tool_key = ? AND l.session_id = d.id) ORDER BY d.created_at DESC LIMIT 100'],
      ['adn', 'SELECT a.id, a.name FROM adn_games a WHERE NOT EXISTS (SELECT 1 FROM team_session_links l WHERE l.session_id = a.id) AND NOT EXISTS (SELECT 1 FROM process_session_links l WHERE l.tool_key = ? AND l.session_id = a.id) ORDER BY a.rowid DESC LIMIT 100'],
      ['logros', 'SELECT g.id, g.team_name AS name FROM logros_sessions g WHERE NOT EXISTS (SELECT 1 FROM team_session_links l WHERE l.session_id = g.id) AND NOT EXISTS (SELECT 1 FROM process_session_links l WHERE l.tool_key = ? AND l.session_id = g.id) ORDER BY g.created_at DESC LIMIT 100'],
    ];
    for (const [toolKey, sql] of teamSources) {
      const rows = await prcSafeQuery(() => toolKey === 'rueda' ? db.all(sql) : db.all(sql, toolKey), []);
      for (const row of rows) {
        const team = matchTeam(row.name);
        if (!team) continue;
        await db.run('INSERT OR IGNORE INTO team_session_links (team_id, tool, session_id, linked_at) VALUES (?, ?, ?, ?)',
          team.id, toolKey, row.id, Date.now());
        if (toolKey === 'logros') {
          await prcSafeQuery(() => db.run(
            `INSERT INTO logros_team_context (session_id, team_id, updated_at) VALUES (?, ?, ?)
             ON CONFLICT(session_id) DO UPDATE SET team_id = excluded.team_id, updated_at = excluded.updated_at`,
            row.id, team.id, Date.now()
          ), null);
        }
        await procesosSyncTeam(db, team.id, team.nit || '');
      }
    }
  } catch (error) {
    console.error('prcReconcile', error);
  } finally {
    prcReconcileActive = false;
  }
}

export async function procesosApi({ request, url, method, db, teamHelpers = null }) {
  const origin = request.headers.get('Origin');
  if (method !== 'GET' && origin && origin !== url.origin) return prcFailure('Solicitud no válida.', 403);
  try {
    if (url.pathname === '/api/coach-processes') {
      if (method === 'GET') {
        await prcReconcile(db);
        return await prcList(url, db);
      }
      if (method === 'POST') return await prcCreate(request, db);
      return prcFailure('Operación no disponible.', 405);
    }
    const match = url.pathname.match(/^\/api\/coach-processes\/([a-f0-9]{32})$/);
    if (!match) return prcFailure('La dirección solicitada no existe.', 404);
    if (method === 'GET') {
      await prcReconcile(db);
      const detail = await prcDetail(db, match[1]);
      return detail ? prcReply(detail) : prcFailure('No encontramos ese folio.', 404);
    }
    if (method === 'PUT') return await prcUpdate(request, db, match[1], teamHelpers);
    if (method === 'DELETE') return await prcDelete(request, db, match[1]);
    return prcFailure('Operación no disponible.', 405);
  } catch (error) {
    if (error instanceof SyntaxError) return prcFailure('Revisa la información enviada.');
    if (error?.prcStatus) return prcFailure(error.message, error.prcStatus);
    if (prcMissingTable(error)) {
      return prcFailure('Falta aplicar la migración 0034_procesos_folios.sql en Cloudflare D1 para gestionar folios en 6 etapas.', 503);
    }
    console.error(error);
    return prcFailure('No se pudo completar la solicitud del folio.', 500);
  }
}

export { procesosSyncSession, procesosEnsureTeam, procesosFindTeamByNit, prcReconcile };
