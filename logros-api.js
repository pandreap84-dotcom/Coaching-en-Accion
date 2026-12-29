// Backend de la Sesión de logros (Coaching de Equipos, versión 124).
// Sin imports: se concatena en dist/server/index.js y también se importa desde api.js en Node.

const lgrSatisfaction = ['muy', 'satisfecho', 'poco', 'nada'];
const lgrSatisfactionLabels = {
  muy: 'Muy satisfecho', satisfecho: 'Satisfecho', poco: 'Poco satisfecho', nada: 'Nada satisfecho',
};
const lgrTextFields = [
  ['confianza', '¿Dentro del proceso se construyó confianza? ¿Por qué?'],
  ['preguntas', '¿Se generaron preguntas asertivas y lo llevaron a la reflexión?'],
  ['respeto', '¿Se sintió respetado? ¿Por qué?'],
  ['escucha', '¿Se sintió escuchado? ¿Por qué?'],
  ['otrasPreguntas', 'Si usted fuera el coach, ¿qué preguntas no establecidas se hubiera realizado?'],
  ['diferente', '¿Qué haría diferente si volviéramos a empezar el proceso?'],
  ['mejor', '¿Qué ha sido lo mejor de este proceso?'],
  ['resultados', 'Mencione uno o dos resultados concretos del proceso de coaching'],
  ['recomendaciones', 'Recomendaciones, sugerencias y requerimientos'],
];
const lgrNoteKinds = ['repaso', 'individual', 'colectivo', 'vivencial'];
const lgrClosingFields = ['feedback', 'gratitude', 'commitment'];
const lgrTextLimit = 1500;
const lgrClosingLimit = 5000;
const lgrNoteLimit = 2000;

const lgrDefaultWheel = [
  'Comunicación y resolución de conflictos',
  'Trabajo en equipo',
  'Liderazgo',
  'Organización y proyección',
  'Manejo del tiempo',
  'Confianza',
  'Propósito',
  'Positividad',
];
const lgrCriticAreaIds = new Set(['', 'self', 'others', 'circumstances']);
const lgrSaboteurIds = new Set(['insistente', 'complaciente', 'hiperrealizador', 'victima', 'hiperracional', 'hipervigilante', 'inquieto', 'controlador', 'evasor']);
const lgrSagePowerIds = new Set(['empatizar', 'explorar', 'innovar', 'navegar', 'activar']);
const lgrSuperpowerIds = ['intuicion', 'emociones', 'accion', 'pensamientos', 'palabras'];
const lgrSuperpowerSet = new Set(lgrSuperpowerIds);
const lgrTimelineSlotIds = new Set(['', 'pasado', 'presente', 'futuro']);
const lgrSyncEventKinds = new Set([
  '', 'shuffle', 'shuffle-all', 'roulette', 'flip', 'flip-back',
  'slot', 'reorder', 'reset', 'celebrate', 'timer', 'text', 'save', 'group-note', 'sage',
]);

const lgrReply = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
const lgrFailure = (message, status = 400) => lgrReply({ error: message }, status);
const lgrToken = () => crypto.randomUUID().replaceAll('-', '');
const lgrKeyPattern = /^[a-f0-9]{32}$/;
const lgrFormatCode = raw => 'LOG-' + raw.toUpperCase().match(/.{4}/g).join('-');
const lgrParseCode = value => {
  if (typeof value !== 'string') return '';
  const clean = value.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const match = clean.match(/^(?:LOG)?([A-F0-9]{16})$/);
  return match ? match[1].toLowerCase() : '';
};
const lgrText = (value, limit, optional = false) => typeof value === 'string' &&
  value.length <= limit && (optional || value.trim().length > 0);
const lgrValidDate = date => typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) &&
  Number.isFinite(Date.parse(date)) && new Date(date).toISOString().slice(0, 10) === date;
const lgrParseJson = (raw, fallback) => {
  try { return raw ? JSON.parse(raw) : fallback; } catch { return fallback; }
};

const lgrBlankData = () => ({
  satisfaction: '',
  confianza: '', preguntas: '', respeto: '', escucha: '',
  otrasPreguntas: '', diferente: '', mejor: '', resultados: '', recomendaciones: '',
  declaration: false,
});

const lgrBlankBoard = () => ({
  strengthsGroupNote: '',
  saboteurSignal: '',
  saboteurGroupNote: '',
  sageAntidotes: [],
  sageGroupNote: '',
  superpowers: {
    theme: '',
    cards: Object.fromEntries(lgrSuperpowerIds.map((id, idx) => [id, {
      cardIndex: 0, drawn: false, answer: '', slot: '', customQuestion: '', order: idx,
    }])),
    continuityPlan: '',
  },
  sync: {
    revision: 0,
    updatedAt: 0,
    actor: '',
    actionLabel: '',
    eventId: '',
    eventKind: '',
    activeDeck: '',
    timer: { seconds: 180, running: false, updatedAt: 0 },
  },
});

const lgrBlankContribution = () => ({
  strengths: { used: [], note: '' },
  wheelScores: [],
  saboteurs: { criticArea: '', criticNote: '', accomplices: [], triggerNote: '' },
  sage: { powers: [], note: '' },
});

function lgrReadBoard(raw) {
  const blank = lgrBlankBoard();
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const cards = {};
  lgrSuperpowerIds.forEach((id, defaultOrder) => {
    const c = src.superpowers?.cards?.[id];
    cards[id] = {
      cardIndex: Number.isInteger(c?.cardIndex) && c.cardIndex >= 0 && c.cardIndex < 5 ? c.cardIndex : 0,
      drawn: Boolean(c?.drawn),
      answer: typeof c?.answer === 'string' ? c.answer : '',
      slot: typeof c?.slot === 'string' && lgrTimelineSlotIds.has(c.slot) ? c.slot : '',
      customQuestion: typeof c?.customQuestion === 'string' ? c.customQuestion : '',
      order: Number.isInteger(c?.order) && c.order >= 0 && c.order <= 20 ? c.order : defaultOrder,
    };
  });
  const srcSync = src.sync && typeof src.sync === 'object' ? src.sync : {};
  const srcTimer = srcSync.timer && typeof srcSync.timer === 'object' ? srcSync.timer : {};
  return {
    strengthsGroupNote: typeof src.strengthsGroupNote === 'string' ? src.strengthsGroupNote : '',
    saboteurSignal: typeof src.saboteurSignal === 'string' ? src.saboteurSignal : '',
    saboteurGroupNote: typeof src.saboteurGroupNote === 'string' ? src.saboteurGroupNote : '',
    sageAntidotes: Array.isArray(src.sageAntidotes) ? src.sageAntidotes : [],
    sageGroupNote: typeof src.sageGroupNote === 'string' ? src.sageGroupNote : '',
    superpowers: {
      theme: typeof src.superpowers?.theme === 'string' ? src.superpowers.theme : '',
      cards,
      continuityPlan: typeof src.superpowers?.continuityPlan === 'string' ? src.superpowers.continuityPlan : '',
    },
    sync: {
      revision: Number.isInteger(srcSync.revision) && srcSync.revision >= 0 ? srcSync.revision : 0,
      updatedAt: Number.isFinite(Number(srcSync.updatedAt)) ? Number(srcSync.updatedAt) : 0,
      actor: typeof srcSync.actor === 'string' ? srcSync.actor : '',
      actionLabel: typeof srcSync.actionLabel === 'string' ? srcSync.actionLabel : '',
      eventId: typeof srcSync.eventId === 'string' ? srcSync.eventId : '',
      eventKind: typeof srcSync.eventKind === 'string' && lgrSyncEventKinds.has(srcSync.eventKind) ? srcSync.eventKind : '',
      activeDeck: typeof srcSync.activeDeck === 'string' && (srcSync.activeDeck === '' || lgrSuperpowerSet.has(srcSync.activeDeck)) ? srcSync.activeDeck : '',
      timer: {
        seconds: Number.isInteger(srcTimer.seconds) && srcTimer.seconds >= 0 && srcTimer.seconds <= 3600 ? srcTimer.seconds : blank.sync.timer.seconds,
        running: Boolean(srcTimer.running),
        updatedAt: Number.isFinite(Number(srcTimer.updatedAt)) ? Number(srcTimer.updatedAt) : 0,
      },
    },
  };
}

function lgrReadSaboteursAndSage(raw) {
  const parsed = typeof raw === 'string' ? lgrParseJson(raw, {}) : (raw && typeof raw === 'object' ? raw : {});
  const saboteurs = {
    criticArea: typeof parsed.criticArea === 'string' && lgrCriticAreaIds.has(parsed.criticArea) ? parsed.criticArea : '',
    criticNote: typeof parsed.criticNote === 'string' ? parsed.criticNote : '',
    accomplices: Array.isArray(parsed.accomplices) ? parsed.accomplices.filter(id => lgrSaboteurIds.has(id)).slice(0, 2) : [],
    triggerNote: typeof parsed.triggerNote === 'string' ? parsed.triggerNote : '',
  };
  const sage = {
    powers: Array.isArray(parsed.sagePowers) ? [...new Set(parsed.sagePowers.filter(id => lgrSagePowerIds.has(id)))].slice(0, 3) : [],
    note: typeof parsed.sageNote === 'string' ? parsed.sageNote : '',
  };
  return { saboteurs, sage };
}

function lgrReadData(input) {
  const source = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  const data = lgrBlankData();
  if (lgrSatisfaction.includes(source.satisfaction)) data.satisfaction = source.satisfaction;
  for (const [key] of lgrTextFields) {
    if (typeof source[key] === 'string') data[key] = source[key];
  }
  data.declaration = source.declaration === true;
  return data;
}

function lgrNormalizeData(input, strict = false) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { error: 'Revisa las respuestas del formato.' };
  }
  const data = lgrBlankData();
  const satisfaction = typeof input.satisfaction === 'string' ? input.satisfaction : '';
  if (satisfaction && !lgrSatisfaction.includes(satisfaction)) {
    return { error: 'Selecciona un nivel de satisfacción válido.' };
  }
  data.satisfaction = satisfaction;
  for (const [key, label] of lgrTextFields) {
    const value = input[key] ?? '';
    if (typeof value !== 'string') return { error: 'Revisa el campo «' + label + '».' };
    const text = value.replace(/\r\n?/g, '\n').trim();
    if (text.length > lgrTextLimit) return { error: 'El campo «' + label + '» admite hasta ' + lgrTextLimit + ' caracteres.' };
    data[key] = text;
  }
  data.declaration = input.declaration === true;
  if (strict) {
    if (!data.satisfaction) return { error: 'Selecciona tu nivel de satisfacción con el proceso.' };
    for (const [key, label] of lgrTextFields) {
      if (!data[key]) return { error: 'Responde: ' + label + '.' };
    }
    if (!data.declaration) return { error: 'Marca la declaración para firmar y enviar tu formato.' };
  }
  return { data };
}

function lgrNormalizeBoard(input, existing = lgrBlankBoard(), { now = Date.now(), fallbackActor = '' } = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return { error: 'Revisa el tablero compartido.' };
  const base = lgrReadBoard(existing);
  const strengthsGroupNote = input.strengthsGroupNote !== undefined
    ? String(input.strengthsGroupNote ?? '').replace(/\r\n?/g, '\n').trim().slice(0, 1500)
    : base.strengthsGroupNote;
  const signal = input.saboteurSignal !== undefined
    ? String(input.saboteurSignal ?? '').trim()
    : base.saboteurSignal;
  if (signal.length > 260) return { error: 'La señal amable admite hasta 260 caracteres.' };
  const saboteurGroupNote = input.saboteurGroupNote !== undefined
    ? String(input.saboteurGroupNote ?? '').replace(/\r\n?/g, '\n').trim().slice(0, 1500)
    : base.saboteurGroupNote;
  const sageGroupNote = input.sageGroupNote !== undefined
    ? String(input.sageGroupNote ?? '').replace(/\r\n?/g, '\n').trim().slice(0, 1500)
    : base.sageGroupNote;

  let antidotes = Array.isArray(base.sageAntidotes) ? base.sageAntidotes : [];
  if (Array.isArray(input.sageAntidotes)) {
    antidotes = input.sageAntidotes
      .filter(item => item && lgrSaboteurIds.has(item.saboteurId) && lgrSagePowerIds.has(item.sagePowerId))
      .slice(0, 12)
      .map(item => ({
        saboteurId: item.saboteurId,
        sagePowerId: item.sagePowerId,
        teamAction: String(item.teamAction ?? '').trim().slice(0, 450),
      }));
  }

  const prevSp = base.superpowers;
  const incSp = input.superpowers && typeof input.superpowers === 'object' ? input.superpowers : null;
  const incPatchCards = input.patchCards && typeof input.patchCards === 'object'
    ? input.patchCards
    : (incSp?.patchCards && typeof incSp.patchCards === 'object' ? incSp.patchCards : null);
  const incCards = incPatchCards || (incSp?.cards && typeof incSp.cards === 'object' ? incSp.cards : null);

  const theme = incSp && incSp.theme !== undefined
    ? String(incSp.theme ?? '').trim().slice(0, 260)
    : prevSp.theme;
  const continuityPlan = incSp && incSp.continuityPlan !== undefined
    ? String(incSp.continuityPlan ?? '').replace(/\r\n?/g, '\n').trim().slice(0, 1500)
    : prevSp.continuityPlan;
  const cards = {};
  lgrSuperpowerIds.forEach((id, defaultOrder) => {
    const prevCard = prevSp.cards[id] || { cardIndex: 0, drawn: false, answer: '', slot: '', customQuestion: '', order: defaultOrder };
    const inc = incCards?.[id];
    if (!inc || typeof inc !== 'object') {
      cards[id] = prevCard;
    } else {
      const cardIndex = inc.cardIndex !== undefined && Number.isInteger(inc.cardIndex) && inc.cardIndex >= 0 && inc.cardIndex < 5
        ? inc.cardIndex : prevCard.cardIndex;
      const drawn = inc.drawn !== undefined ? Boolean(inc.drawn) : Boolean(prevCard.drawn);
      const answer = inc.answer !== undefined
        ? String(inc.answer ?? '').replace(/\r\n?/g, '\n').trim().slice(0, 800)
        : prevCard.answer;
      const slot = inc.slot !== undefined && typeof inc.slot === 'string' && lgrTimelineSlotIds.has(inc.slot)
        ? inc.slot : prevCard.slot;
      const customQuestion = inc.customQuestion !== undefined
        ? String(inc.customQuestion ?? '').trim().slice(0, 300)
        : prevCard.customQuestion;
      const order = inc.order !== undefined && Number.isInteger(inc.order) && inc.order >= 0 && inc.order <= 20
        ? inc.order
        : (Number.isInteger(prevCard.order) ? prevCard.order : defaultOrder);
      cards[id] = { cardIndex, drawn, answer, slot, customQuestion, order };
    }
  });
  const sp = { theme, cards, continuityPlan };

  const prevSync = base.sync;
  const incSync = input.sync && typeof input.sync === 'object' ? input.sync : {};
  const actor = String(incSync.actor ?? fallbackActor ?? prevSync.actor ?? '').trim().slice(0, 80);
  const actionLabel = incSync.actionLabel !== undefined
    ? String(incSync.actionLabel ?? '').trim().slice(0, 160)
    : (actor ? actor + ' actualizó el tablero compartido' : 'Tablero actualizado');
  const eventId = typeof incSync.eventId === 'string' && incSync.eventId.trim()
    ? incSync.eventId.trim().slice(0, 64)
    : lgrToken().slice(0, 16);
  const eventKind = typeof incSync.eventKind === 'string' && lgrSyncEventKinds.has(incSync.eventKind)
    ? incSync.eventKind : 'save';
  const activeDeck = incSync.activeDeck !== undefined
    ? (typeof incSync.activeDeck === 'string' && (incSync.activeDeck === '' || lgrSuperpowerSet.has(incSync.activeDeck)) ? incSync.activeDeck : prevSync.activeDeck)
    : prevSync.activeDeck;
  let timer = prevSync.timer;
  if (incSync.timer && typeof incSync.timer === 'object') {
    const secs = Number(incSync.timer.seconds);
    timer = {
      seconds: Number.isInteger(secs) && secs >= 0 && secs <= 3600 ? secs : prevSync.timer.seconds,
      running: incSync.timer.running !== undefined ? Boolean(incSync.timer.running) : prevSync.timer.running,
      updatedAt: now,
    };
  }
  const sync = {
    revision: prevSync.revision + 1,
    updatedAt: now,
    actor,
    actionLabel,
    eventId,
    eventKind,
    activeDeck,
    timer,
  };

  return {
    board: {
      strengthsGroupNote,
      saboteurSignal: signal,
      saboteurGroupNote,
      sageAntidotes: antidotes,
      sageGroupNote,
      superpowers: sp,
      sync,
    },
  };
}

function lgrNormalizeContribution(input, baselineFactors = [], existing = null) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return { error: 'Revisa los aportes enviados.' };
  const base = existing || lgrBlankContribution();

  let strengths = base.strengths;
  if (input.strengths !== undefined) {
    const strengthsUsed = Array.isArray(input.strengths?.used)
      ? [...new Set(input.strengths.used.map(v => String(v ?? '').trim()).filter(Boolean))].slice(0, 8)
      : (base.strengths?.used || []);
    const strengthNote = input.strengths?.note !== undefined
      ? String(input.strengths.note ?? '').replace(/\r\n?/g, '\n').trim().slice(0, 700)
      : (base.strengths?.note || '');
    strengths = { used: strengthsUsed, note: strengthNote };
  }

  let wheelScores = base.wheelScores;
  if (input.wheelScores !== undefined) {
    const expectedNames = new Set((baselineFactors || []).map(f => f.name));
    const rawWheel = Array.isArray(input.wheelScores) ? input.wheelScores : [];
    wheelScores = rawWheel
      .filter(item => item && typeof item === 'object')
      .map(item => ({ name: String(item.name ?? '').trim().slice(0, 80), score: Number(item.score) }))
      .filter(item => item.name && (!expectedNames.size || expectedNames.has(item.name)) && Number.isInteger(item.score) && item.score >= 1 && item.score <= 10)
      .slice(0, 14);
  }

  let saboteurs = base.saboteurs;
  if (input.saboteurs !== undefined && input.saboteurs && typeof input.saboteurs === 'object') {
    const criticArea = input.saboteurs.criticArea !== undefined
      ? (typeof input.saboteurs.criticArea === 'string' && lgrCriticAreaIds.has(input.saboteurs.criticArea) ? input.saboteurs.criticArea : '')
      : base.saboteurs.criticArea;
    const criticNote = input.saboteurs.criticNote !== undefined
      ? String(input.saboteurs.criticNote ?? '').trim().slice(0, 500)
      : base.saboteurs.criticNote;
    const accomplices = input.saboteurs.accomplices !== undefined
      ? (Array.isArray(input.saboteurs.accomplices)
        ? [...new Set(input.saboteurs.accomplices.filter(id => lgrSaboteurIds.has(id)))].slice(0, 2)
        : [])
      : base.saboteurs.accomplices;
    const triggerNote = input.saboteurs.triggerNote !== undefined
      ? String(input.saboteurs.triggerNote ?? '').replace(/\r\n?/g, '\n').trim().slice(0, 500)
      : base.saboteurs.triggerNote;
    saboteurs = { criticArea, criticNote, accomplices, triggerNote };
  }

  let sage = base.sage || { powers: [], note: '' };
  const hasSageInput = input.sage !== undefined || input.saboteurs?.sagePowers !== undefined || input.saboteurs?.sageNote !== undefined;
  if (hasSageInput) {
    const rawPowers = input.sage?.powers ?? input.saboteurs?.sagePowers;
    const rawNote = input.sage?.note ?? input.saboteurs?.sageNote;
    const powers = rawPowers !== undefined
      ? (Array.isArray(rawPowers) ? [...new Set(rawPowers.filter(id => lgrSagePowerIds.has(id)))].slice(0, 3) : [])
      : sage.powers;
    const note = rawNote !== undefined
      ? String(rawNote ?? '').replace(/\r\n?/g, '\n').trim().slice(0, 600)
      : sage.note;
    sage = { powers, note };
  }

  return {
    contribution: { strengths, wheelScores, saboteurs, sage },
    saboteursDbPayload: { ...saboteurs, sagePowers: sage.powers, sageNote: sage.note },
  };
}

function lgrComputeAggregates(baseline, contributionRows) {
  const base = Array.isArray(baseline) && baseline.length
    ? baseline
    : lgrDefaultWheel.map(name => ({ name, score: null }));
  const parsed = contributionRows.map(row => {
    const { saboteurs, sage } = lgrReadSaboteursAndSage(row.saboteurs_json);
    return {
      name: row.name,
      strengths: lgrParseJson(row.strengths_json, { used: [], note: '' }),
      wheelScores: lgrParseJson(row.wheel_scores_json, []),
      saboteurs,
      sage,
      updatedAt: row.updated_at,
    };
  });
  const voterRows = parsed.filter(item => Array.isArray(item.wheelScores) && item.wheelScores.length > 0);
  const voters = voterRows.map(item => item.name).filter(Boolean);
  const wheelRows = base.map((factor, idx) => {
    const initial = typeof factor.score === 'number' && !Number.isNaN(factor.score) ? Number(factor.score) : null;
    const vals = [];
    for (const item of voterRows) {
      const found = item.wheelScores.find(r => r && r.name === factor.name) || item.wheelScores[idx];
      if (found && typeof found.score === 'number' && found.score >= 1 && found.score <= 10) vals.push(Number(found.score));
    }
    const current = vals.length ? Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2)) : null;
    const delta = initial !== null && current !== null ? Number((current - initial).toFixed(2)) : null;
    return { name: factor.name, initial, current, delta, count: vals.length };
  });
  const initValid = wheelRows.filter(r => r.initial !== null);
  const curValid = wheelRows.filter(r => r.current !== null);
  const initialAverage = initValid.length ? Number((initValid.reduce((a, r) => a + r.initial, 0) / initValid.length).toFixed(2)) : null;
  const currentAverage = curValid.length ? Number((curValid.reduce((a, r) => a + r.current, 0) / curValid.length).toFixed(2)) : null;
  const deltaAverage = initialAverage !== null && currentAverage !== null ? Number((currentAverage - initialAverage).toFixed(2)) : null;

  const strengthCounts = new Map();
  const sabCounts = new Map();
  const sageCounts = new Map();
  const criticCounts = { self: 0, others: 0, circumstances: 0 };
  let sabResponded = 0;
  let sageResponded = 0;
  for (const item of parsed) {
    for (const s of item.strengths?.used || []) strengthCounts.set(s, (strengthCounts.get(s) || 0) + 1);
    const sab = item.saboteurs || {};
    if (sab.criticArea || sab.criticNote || (sab.accomplices && sab.accomplices.length)) sabResponded++;
    if (sab.criticArea && Object.hasOwn(criticCounts, sab.criticArea)) criticCounts[sab.criticArea]++;
    for (const id of sab.accomplices || []) sabCounts.set(id, (sabCounts.get(id) || 0) + 1);
    const sg = item.sage || {};
    if ((sg.powers && sg.powers.length) || sg.note) sageResponded++;
    for (const id of sg.powers || []) sageCounts.set(id, (sageCounts.get(id) || 0) + 1);
  }
  return {
    parsed,
    wheelComparison: { rows: wheelRows, voterCount: voterRows.length, voters, initialAverage, currentAverage, deltaAverage },
    strengthsSummary: [...strengthCounts.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
    saboteurSummary: {
      responded: sabResponded,
      ranking: [...sabCounts.entries()].map(([id, count]) => ({ id, count })).sort((a, b) => b.count - a.count),
      criticCounts,
    },
    sageSummary: {
      responded: sageResponded,
      ranking: [...sageCounts.entries()].map(([id, count]) => ({ id, count })).sort((a, b) => b.count - a.count),
    },
  };
}

function lgrMeta(input) {
  const organization = typeof input.organization === 'string' ? input.organization.trim() : '';
  const teamName = typeof input.teamName === 'string' ? input.teamName.trim() : '';
  const coachName = typeof input.coachName === 'string' ? input.coachName.trim() : '';
  const leaderName = typeof input.leaderName === 'string' ? input.leaderName.trim() : '';
  const sessionDate = typeof input.sessionDate === 'string' ? input.sessionDate.trim() : '';
  if (!organization || organization.length > 120) return { error: 'Escribe la organización (hasta 120 caracteres).' };
  if (!teamName || teamName.length > 100) return { error: 'Escribe el nombre del equipo (hasta 100 caracteres).' };
  if (coachName.length > 100) return { error: 'El nombre del coach admite hasta 100 caracteres.' };
  if (leaderName.length > 100) return { error: 'El nombre del líder de equipo admite hasta 100 caracteres.' };
  if (!lgrValidDate(sessionDate)) return { error: 'Indica una fecha válida.' };
  return { meta: { organization, teamName, coachName, leaderName, sessionDate } };
}

function lgrParseClosing(raw) {
  let parsed = {};
  try { parsed = JSON.parse(raw || '{}') || {}; } catch { parsed = {}; }
  return Object.fromEntries(lgrClosingFields.map(key => [key, typeof parsed[key] === 'string' ? parsed[key] : '']));
}

async function lgrDigest(text) {
  const value = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(value).slice(0, 16), byte => byte.toString(16).padStart(2, '0')).join('');
}
const lgrMemberId = (sessionId, memberKey) => lgrDigest(sessionId + ':logros:' + memberKey);

function lgrSessionView(row) {
  return {
    id: row.id,
    code: lgrFormatCode(row.access_code),
    organization: row.organization,
    teamName: row.team_name,
    coachName: row.coach_name,
    leaderName: row.leader_name,
    sessionDate: row.session_date,
    enabled: Boolean(row.enabled),
    archived: Boolean(row.archived),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    closing: lgrParseClosing(row.closing),
  };
}

const lgrMissingTable = err => /no such table/i.test(String(err?.message || err || ''));
const lgrSafeQuery = (fn, fallback) => Promise.resolve().then(fn).catch(error => {
  if (lgrMissingTable(error)) return fallback;
  throw error;
});

async function lgrEnsureTeamContext(db, sessionId) {
  const row = await lgrSafeQuery(() => db.first('SELECT * FROM logros_team_context WHERE session_id = ?', sessionId), null);
  if (row) {
    const rawWheel = lgrParseJson(row.wheel_baseline_json, []);
    const wheelBaseline = Array.isArray(rawWheel) && rawWheel.length
      ? rawWheel
      : lgrDefaultWheel.map(name => ({ name, score: null }));
    return {
      teamId: row.team_id || null,
      wheelBaseline,
      context: lgrParseJson(row.context_json, {}),
      board: lgrReadBoard(lgrParseJson(row.board_json, {})),
    };
  }
  return {
    teamId: null,
    wheelBaseline: lgrDefaultWheel.map(name => ({ name, score: null })),
    context: {},
    board: lgrBlankBoard(),
  };
}

async function lgrDetail(db, id) {
  const row = await db.first('SELECT * FROM logros_sessions WHERE id = ?', id);
  if (!row) return null;
  const [noteRows, obsRows, teamCtx, contribRows] = await Promise.all([
    db.all(`SELECT note_id, kind, author_name, note, created_at, updated_at
      FROM logros_notes WHERE session_id = ? ORDER BY created_at, rowid`, id),
    db.all(`SELECT m.member_key, m.name, m.created_at AS member_created_at,
        o.data, o.submitted_at, o.updated_at AS saved_at
      FROM logros_members m LEFT JOIN logros_observations o
        ON o.session_id = m.session_id AND o.member_key = m.member_key
      WHERE m.session_id = ? ORDER BY m.created_at, m.rowid`, id),
    lgrEnsureTeamContext(db, id),
    lgrSafeQuery(() => db.all(`SELECT m.name, c.strengths_json, c.wheel_scores_json, c.saboteurs_json, c.updated_at
      FROM logros_member_contributions c JOIN logros_members m
        ON m.session_id = c.session_id AND m.member_key = c.member_key
      WHERE c.session_id = ? ORDER BY c.updated_at ASC`, id), []),
  ]);
  const observations = await Promise.all(obsRows.map(async item => {
    let parsed = {};
    try { parsed = item.data ? JSON.parse(item.data) : {}; } catch { parsed = {}; }
    const source = parsed?.source === 'paper' ? 'paper' : 'digital';
    return {
      id: await lgrMemberId(id, item.member_key),
      name: item.name,
      source,
      savedAt: item.saved_at ?? null,
      submittedAt: item.submitted_at ?? null,
      data: lgrReadData(parsed),
    };
  }));
  const summary = {
    members: observations.length,
    submitted: 0,
    satisfaction: { muy: 0, satisfecho: 0, poco: 0, nada: 0 },
  };
  for (const observation of observations) {
    if (!observation.submittedAt) continue;
    summary.submitted++;
    if (lgrSatisfaction.includes(observation.data.satisfaction)) summary.satisfaction[observation.data.satisfaction]++;
  }
  const agg = lgrComputeAggregates(teamCtx.wheelBaseline, contribRows);
  return {
    ...lgrSessionView(row),
    teamId: teamCtx.teamId,
    wheelBaseline: teamCtx.wheelBaseline,
    context: teamCtx.context,
    board: teamCtx.board,
    wheelComparison: agg.wheelComparison,
    strengthsSummary: agg.strengthsSummary,
    saboteurSummary: agg.saboteurSummary,
    sageSummary: agg.sageSummary,
    contributions: agg.parsed.map(item => ({
      name: item.name,
      strengths: item.strengths,
      saboteurs: item.saboteurs,
      sage: item.sage,
      hasWheel: item.wheelScores.length > 0,
      updatedAt: item.updatedAt,
    })),
    notes: noteRows.map(note => ({
      id: note.note_id, kind: note.kind, authorName: note.author_name, note: note.note,
      createdAt: note.created_at, updatedAt: note.updated_at,
    })),
    observations,
    summary,
  };
}

async function lgrBody(request, limit = 80000) {
  const raw = await request.text();
  if (raw.length > limit) throw Object.assign(new Error('La información enviada es demasiado grande.'), { lgrStatus: 413 });
  if (!raw) return {};
  const data = JSON.parse(raw);
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw Object.assign(new Error('Revisa la información enviada.'), { lgrStatus: 400 });
  }
  return data;
}

const lgrSessionByCode = async (db, rawCode) => {
  const code = lgrParseCode(rawCode);
  if (!code) return null;
  return await db.first('SELECT * FROM logros_sessions WHERE access_code = ?', code);
};

const lgrAccessView = row => ({
  code: lgrFormatCode(row.access_code),
  organization: row.organization,
  teamName: row.team_name,
  coachName: row.coach_name,
  leaderName: row.leader_name,
  sessionDate: row.session_date,
  open: Boolean(row.enabled && !row.archived),
  archived: Boolean(row.archived),
});

async function lgrParticipantAccess(url, db) {
  const rawCode = url.searchParams.get('codigo') || '';
  if (!lgrParseCode(rawCode)) return lgrFailure('Escribe el código de la sesión de logros que empieza por LOG.', 400);
  const session = await lgrSessionByCode(db, rawCode);
  if (!session) return lgrFailure('No encontramos una sesión de logros con ese código.', 404);
  return lgrReply({ saved: false, ...lgrAccessView(session) });
}

async function lgrParticipantActivityPayload(db, session, memberKey) {
  const sessionId = typeof session === 'string' ? session : session.id;
  const [teamCtx, contribRows, ownContrib, noteRows, closingRow] = await Promise.all([
    lgrEnsureTeamContext(db, sessionId),
    lgrSafeQuery(() => db.all(`SELECT m.name, c.strengths_json, c.wheel_scores_json, c.saboteurs_json, c.updated_at
      FROM logros_member_contributions c JOIN logros_members m
        ON m.session_id = c.session_id AND m.member_key = c.member_key
      WHERE c.session_id = ? ORDER BY c.updated_at ASC`, sessionId), []),
    lgrSafeQuery(() => db.first('SELECT strengths_json, wheel_scores_json, saboteurs_json, updated_at FROM logros_member_contributions WHERE session_id = ? AND member_key = ?', sessionId, memberKey), null),
    lgrSafeQuery(() => db.all(`SELECT note_id, kind, author_name, note, created_at, updated_at
      FROM logros_notes WHERE session_id = ? ORDER BY created_at, rowid`, sessionId), []),
    typeof session === 'object' && session !== null && Object.hasOwn(session, 'closing')
      ? Promise.resolve({ closing: session.closing })
      : db.first('SELECT closing FROM logros_sessions WHERE id = ?', sessionId),
  ]);
  const agg = lgrComputeAggregates(teamCtx.wheelBaseline, contribRows);
  const ownSabSage = ownContrib ? lgrReadSaboteursAndSage(ownContrib.saboteurs_json) : {
    saboteurs: lgrBlankContribution().saboteurs,
    sage: lgrBlankContribution().sage,
  };
  return {
    wheelBaseline: teamCtx.wheelBaseline,
    context: {
      members: Array.isArray(teamCtx.context?.members) ? teamCtx.context.members : [],
      retos: teamCtx.context?.retos || null,
      reinvencion: teamCtx.context?.reinvencion || null,
      wheelNote: teamCtx.context?.wheelNote || '',
    },
    board: teamCtx.board,
    wheelComparison: agg.wheelComparison,
    strengthsSummary: agg.strengthsSummary,
    saboteurSummary: agg.saboteurSummary,
    sageSummary: agg.sageSummary,
    contributions: agg.parsed.map(item => ({
      name: item.name,
      strengths: item.strengths,
      saboteurs: item.saboteurs,
      sage: item.sage,
      hasWheel: item.wheelScores.length > 0,
      updatedAt: item.updatedAt,
    })),
    notes: noteRows.map(note => ({
      id: note.note_id,
      kind: note.kind,
      authorName: note.author_name,
      note: note.note,
      createdAt: note.created_at,
      updatedAt: note.updated_at,
    })),
    closing: lgrParseClosing(closingRow?.closing),
    ownContribution: ownContrib ? {
      strengths: lgrParseJson(ownContrib.strengths_json, { used: [], note: '' }),
      wheelScores: lgrParseJson(ownContrib.wheel_scores_json, []),
      saboteurs: ownSabSage.saboteurs,
      sage: ownSabSage.sage,
      updatedAt: ownContrib.updated_at,
    } : lgrBlankContribution(),
  };
}

async function lgrParticipantForm(request, url, method, db) {
  const key = request.headers.get('X-Participant-Key') || '';
  if (method === 'GET') {
    const rawCode = url.searchParams.get('codigo') || '';
    const session = await lgrSessionByCode(db, rawCode);
    if (!session) return lgrFailure('No encontramos una sesión de logros con ese código.', 404);
    if (!lgrKeyPattern.test(key)) return lgrFailure('Actualiza la página para abrir tu formato.', 403);
    if (!session.enabled || session.archived) return lgrFailure('La sesión de logros está cerrada. Contacta a tu coach.', 410);
    const syncOnly = url.searchParams.get('sync') === '1';
    if (syncOnly) {
      const activity = await lgrParticipantActivityPayload(db, session, key);
      return lgrReply({
        saved: false,
        revision: activity.board?.sync?.revision || 0,
        session: lgrAccessView(session),
        activity,
      });
    }
    const [member, activity] = await Promise.all([
      db.first('SELECT name FROM logros_members WHERE session_id = ? AND member_key = ?', session.id, key),
      lgrParticipantActivityPayload(db, session, key),
    ]);
    const observation = member
      ? await db.first('SELECT data, submitted_at, updated_at FROM logros_observations WHERE session_id = ? AND member_key = ?', session.id, key)
      : null;
    let data = lgrBlankData();
    if (observation?.data) {
      try { data = lgrReadData(JSON.parse(observation.data)); } catch { data = lgrBlankData(); }
    }
    return lgrReply({
      saved: false,
      revision: activity.board?.sync?.revision || 0,
      session: lgrAccessView(session),
      own: member ? {
        name: member.name,
        data,
        submittedAt: observation?.submitted_at ?? null,
        updatedAt: observation?.updated_at ?? null,
      } : null,
      activity,
    });
  }
  if (method !== 'PUT') return lgrFailure('Operación no disponible.', 405);
  if (!lgrKeyPattern.test(key)) return lgrFailure('Actualiza la página para guardar tu formato.', 403);
  const payload = await lgrBody(request);
  const session = await lgrSessionByCode(db, payload.code);
  if (!session) return lgrFailure('No encontramos una sesión de logros con ese código.', 404);
  if (!session.enabled || session.archived) return lgrFailure('La sesión de logros está cerrada. Contacta a tu coach.', 410);
  const now = Date.now();

  if (payload.action === 'board') {
    const [teamCtx, memberRow] = await Promise.all([
      lgrEnsureTeamContext(db, session.id),
      db.first('SELECT name FROM logros_members WHERE session_id = ? AND member_key = ?', session.id, key),
    ]);
    const fallbackActor = String(payload.actor || memberRow?.name || 'Integrante').trim().slice(0, 80);
    const normalized = lgrNormalizeBoard(payload.board, teamCtx.board, { now, fallbackActor });
    if (normalized.error) return lgrFailure(normalized.error);
    await db.batch([
      [`INSERT INTO logros_team_context (session_id, team_id, wheel_baseline_json, context_json, board_json, updated_at)
        VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(session_id) DO UPDATE SET board_json = excluded.board_json, updated_at = excluded.updated_at`,
        session.id, teamCtx.teamId, JSON.stringify(teamCtx.wheelBaseline), JSON.stringify(teamCtx.context), JSON.stringify(normalized.board), now],
      ['UPDATE logros_sessions SET updated_at = ? WHERE id = ?', now, session.id],
    ]);
    const activity = await lgrParticipantActivityPayload(db, session, key);
    return lgrReply({ saved: true, revision: normalized.board.sync.revision, board: normalized.board, activity });
  }

  if (payload.action === 'activity') {
    const name = typeof payload.name === 'string' ? payload.name.trim().replace(/\s+/g, ' ') : '';
    if (!name || name.length > 100) return lgrFailure('Escribe tu nombre (hasta 100 caracteres).');
    const [teamCtx, existingRow] = await Promise.all([
      lgrEnsureTeamContext(db, session.id),
      lgrSafeQuery(() => db.first('SELECT strengths_json, wheel_scores_json, saboteurs_json FROM logros_member_contributions WHERE session_id = ? AND member_key = ?', session.id, key), null),
    ]);
    const existingSabSage = existingRow ? lgrReadSaboteursAndSage(existingRow.saboteurs_json) : {
      saboteurs: lgrBlankContribution().saboteurs,
      sage: lgrBlankContribution().sage,
    };
    const existingContrib = existingRow ? {
      strengths: lgrParseJson(existingRow.strengths_json, { used: [], note: '' }),
      wheelScores: lgrParseJson(existingRow.wheel_scores_json, []),
      saboteurs: existingSabSage.saboteurs,
      sage: existingSabSage.sage,
    } : lgrBlankContribution();
    const checked = lgrNormalizeContribution(payload.contribution, teamCtx.wheelBaseline, existingContrib);
    if (checked.error) return lgrFailure(checked.error);
    const c = checked.contribution;
    await db.batch([
      [`INSERT INTO logros_members (session_id, member_key, name, created_at, updated_at) VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(session_id, member_key) DO UPDATE SET name = excluded.name, updated_at = excluded.updated_at`,
        session.id, key, name, now, now],
      [`INSERT INTO logros_member_contributions (session_id, member_key, strengths_json, wheel_scores_json, saboteurs_json, updated_at)
        VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(session_id, member_key) DO UPDATE SET
          strengths_json = excluded.strengths_json,
          wheel_scores_json = excluded.wheel_scores_json,
          saboteurs_json = excluded.saboteurs_json,
          updated_at = excluded.updated_at`,
        session.id, key, JSON.stringify(c.strengths), JSON.stringify(c.wheelScores), JSON.stringify(checked.saboteursDbPayload), now],
      ['UPDATE logros_sessions SET updated_at = ? WHERE id = ?', now, session.id],
    ]);
    return lgrReply({ saved: true, updatedAt: now, activity: await lgrParticipantActivityPayload(db, session, key) });
  }

  const action = payload.action === 'submit' ? 'submit' : payload.action === 'save' ? 'save' : '';
  if (!action) return lgrFailure('Indica si quieres guardar o enviar tu formato.');
  const name = typeof payload.name === 'string' ? payload.name.trim().replace(/\s+/g, ' ') : '';
  if (!name || name.length > 100) return lgrFailure('Escribe tu nombre (hasta 100 caracteres).');
  const normalized = lgrNormalizeData(payload.data, action === 'submit');
  if (normalized.error) return lgrFailure(normalized.error);
  const submittedAt = action === 'submit' ? now : null;
  await db.batch([
    [`INSERT INTO logros_members (session_id, member_key, name, created_at, updated_at) VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(session_id, member_key) DO UPDATE SET name = excluded.name, updated_at = excluded.updated_at`,
      session.id, key, name, now, now],
    [`INSERT INTO logros_observations (session_id, member_key, data, submitted_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(session_id, member_key) DO UPDATE SET data = excluded.data, submitted_at = excluded.submitted_at, updated_at = excluded.updated_at`,
      session.id, key, JSON.stringify(normalized.data), submittedAt, now, now],
    ['UPDATE logros_sessions SET updated_at = ? WHERE id = ?', now, session.id],
  ]);
  return lgrReply({ saved: true, submittedAt, updatedAt: now });
}

async function lgrCoachList(db) {
  let rows;
  try {
    rows = await db.all(`SELECT s.*,
        (SELECT COUNT(*) FROM logros_members m WHERE m.session_id = s.id) AS members,
        (SELECT COUNT(*) FROM logros_observations o WHERE o.session_id = s.id AND o.submitted_at IS NOT NULL) AS submitted,
        (SELECT team_id FROM logros_team_context c WHERE c.session_id = s.id) AS team_id
      FROM logros_sessions s ORDER BY s.created_at DESC, s.rowid DESC`);
  } catch (error) {
    if (!lgrMissingTable(error)) throw error;
    rows = await db.all(`SELECT s.*,
        (SELECT COUNT(*) FROM logros_members m WHERE m.session_id = s.id) AS members,
        (SELECT COUNT(*) FROM logros_observations o WHERE o.session_id = s.id AND o.submitted_at IS NOT NULL) AS submitted,
        NULL AS team_id
      FROM logros_sessions s ORDER BY s.created_at DESC, s.rowid DESC`);
  }
  return lgrReply({
    saved: false,
    sessions: rows.map(row => ({ ...lgrSessionView(row), teamId: row.team_id || null, members: row.members, submitted: row.submitted })),
  });
}

async function lgrCoachCreate(request, db, teamHelpers) {
  const payload = await lgrBody(request);
  const teamId = typeof payload.teamId === 'string' ? payload.teamId.trim() : '';
  const snapshot = teamId && teamHelpers?.teamsLogrosSnapshot ? await teamHelpers.teamsLogrosSnapshot(db, teamId) : null;
  const merged = {
    organization: payload.organization || snapshot?.context?.organization || snapshot?.team?.name || '',
    teamName: payload.teamName || snapshot?.team?.name || '',
    coachName: payload.coachName || 'Paola Andrea Peña',
    leaderName: payload.leaderName || snapshot?.context?.leaderName || '',
    sessionDate: payload.sessionDate || new Date().toISOString().slice(0, 10),
  };
  const checked = lgrMeta(merged);
  if (checked.error) return lgrFailure(checked.error);
  const id = lgrToken();
  let code = lgrToken().slice(0, 16);
  for (let attempt = 0; attempt < 3; attempt++) {
    const existing = await db.first('SELECT 1 AS found FROM logros_sessions WHERE access_code = ?', code);
    if (!existing) break;
    code = lgrToken().slice(0, 16);
  }
  const now = Date.now();
  const { organization, teamName, coachName, leaderName, sessionDate } = checked.meta;
  const wheelBaseline = snapshot?.wheelBaseline?.length
    ? snapshot.wheelBaseline
    : lgrDefaultWheel.map(name => ({ name, score: null }));
  const context = snapshot?.context || {};
  const board = lgrBlankBoard();
  board.superpowers.theme = 'Nuestro siguiente paso como equipo en ' + teamName;
  const statements = [
    [`INSERT INTO logros_sessions (id, access_code, organization, team_name, coach_name, leader_name,
        session_date, enabled, archived, closing, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1, 0, '{}', ?, ?)`,
      id, code, organization, teamName, coachName, leaderName, sessionDate, now, now],
    [`INSERT INTO logros_team_context (session_id, team_id, wheel_baseline_json, context_json, board_json, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)`,
      id, snapshot?.team?.id || null, JSON.stringify(wheelBaseline), JSON.stringify(context), JSON.stringify(board), now],
  ];
  await db.batch(statements);
  if (snapshot?.team?.id && teamHelpers?.teamsLinkSession) {
    await teamHelpers.teamsLinkSession(db, snapshot.team.id, 'logros', id);
  }
  return lgrReply({ saved: true, id, code: lgrFormatCode(code) }, 201);
}

async function lgrCoachUpdate(request, db, id, teamHelpers) {
  const session = await db.first('SELECT * FROM logros_sessions WHERE id = ?', id);
  if (!session) return lgrFailure('No encontramos esa sesión de logros.', 404);
  const payload = await lgrBody(request);
  const action = payload.action;
  const now = Date.now();
  if (action === 'update') {
    const checked = lgrMeta(payload);
    if (checked.error) return lgrFailure(checked.error);
    const { organization, teamName, coachName, leaderName, sessionDate } = checked.meta;
    await db.run(`UPDATE logros_sessions SET organization = ?, team_name = ?, coach_name = ?, leader_name = ?,
      session_date = ?, updated_at = ? WHERE id = ?`, organization, teamName, coachName, leaderName, sessionDate, now, id);
    return lgrReply({ saved: true });
  }
  if (action === 'board') {
    const teamCtx = await lgrEnsureTeamContext(db, id);
    const fallbackActor = String(payload.actor || session.coach_name || 'Coach').trim().slice(0, 80);
    const normalized = lgrNormalizeBoard(payload.board, teamCtx.board, { now, fallbackActor });
    if (normalized.error) return lgrFailure(normalized.error);
    await db.batch([
      [`INSERT INTO logros_team_context (session_id, team_id, wheel_baseline_json, context_json, board_json, updated_at)
        VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(session_id) DO UPDATE SET board_json = excluded.board_json, updated_at = excluded.updated_at`,
        id, teamCtx.teamId, JSON.stringify(teamCtx.wheelBaseline), JSON.stringify(teamCtx.context), JSON.stringify(normalized.board), now],
      ['UPDATE logros_sessions SET updated_at = ? WHERE id = ?', now, id],
    ]);
    return lgrReply({ saved: true, revision: normalized.board.sync.revision, board: normalized.board });
  }
  if (action === 'team-link') {
    const teamId = typeof payload.teamId === 'string' ? payload.teamId.trim() : '';
    const teamCtx = await lgrEnsureTeamContext(db, id);
    if (!teamId) {
      await db.batch([
        ['DELETE FROM team_session_links WHERE tool = ? AND session_id = ?', 'logros', id],
        ['UPDATE logros_team_context SET team_id = NULL, updated_at = ? WHERE session_id = ?', now, id],
      ]);
      return lgrReply({ saved: true });
    }
    const snapshot = teamHelpers?.teamsLogrosSnapshot ? await teamHelpers.teamsLogrosSnapshot(db, teamId) : null;
    if (!snapshot) return lgrFailure('No encontramos ese equipo.', 404);
    const wheelBaseline = snapshot.wheelBaseline?.length ? snapshot.wheelBaseline : teamCtx.wheelBaseline;
    await db.run(
      `INSERT INTO logros_team_context (session_id, team_id, wheel_baseline_json, context_json, board_json, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(session_id) DO UPDATE SET
         team_id = excluded.team_id,
         wheel_baseline_json = excluded.wheel_baseline_json,
         context_json = excluded.context_json,
         updated_at = excluded.updated_at`,
      id, snapshot.team.id, JSON.stringify(wheelBaseline), JSON.stringify(snapshot.context), JSON.stringify(teamCtx.board), now
    );
    if (teamHelpers?.teamsLinkSession) await teamHelpers.teamsLinkSession(db, snapshot.team.id, 'logros', id);
    return lgrReply({ saved: true });
  }
  if (action === 'closing') {
    const closing = {};
    for (const key of lgrClosingFields) {
      const value = payload[key] ?? '';
      if (!lgrText(value, lgrClosingLimit, true)) return lgrFailure('Cada campo de cierre admite hasta ' + lgrClosingLimit + ' caracteres.');
      closing[key] = value.replace(/\r\n?/g, '\n').trim();
    }
    await db.run('UPDATE logros_sessions SET closing = ?, updated_at = ? WHERE id = ?', JSON.stringify(closing), now, id);
    return lgrReply({ saved: true, closing });
  }
  if (action === 'enabled' || action === 'archive') {
    if (typeof payload.value !== 'boolean') return lgrFailure('Indica el estado que quieres guardar.');
    if (action === 'enabled') {
      await db.run('UPDATE logros_sessions SET enabled = ?, updated_at = ? WHERE id = ?', payload.value ? 1 : 0, now, id);
    } else {
      await db.run('UPDATE logros_sessions SET archived = ?, updated_at = ? WHERE id = ?', payload.value ? 1 : 0, now, id);
    }
    return lgrReply({ saved: true });
  }
  if (action === 'note-add') {
    if (!lgrNoteKinds.includes(payload.kind)) return lgrFailure('Elige el tipo de nota de avance.');
    if (!lgrText(payload.note, lgrNoteLimit)) return lgrFailure('Escribe la nota (hasta ' + lgrNoteLimit + ' caracteres).');
    const note = payload.note.replace(/\r\n?/g, '\n').trim();
    const noteId = payload.noteId === undefined || payload.noteId === null || payload.noteId === '' ? lgrToken() : payload.noteId;
    if (typeof noteId !== 'string' || !lgrKeyPattern.test(noteId)) return lgrFailure('Actualiza la pantalla para guardar la nota.');
    const existing = await db.first('SELECT 1 AS found FROM logros_notes WHERE session_id = ? AND note_id = ?', id, noteId);
    if (existing) {
      await db.run('UPDATE logros_notes SET kind = ?, note = ?, updated_at = ? WHERE session_id = ? AND note_id = ?',
        payload.kind, note, now, id, noteId);
    } else {
      await db.run(`INSERT INTO logros_notes (session_id, note_id, kind, author_name, note, created_at, updated_at)
        VALUES (?, ?, ?, 'Coach', ?, ?, ?)`, id, noteId, payload.kind, note, now, now);
    }
    await db.run('UPDATE logros_sessions SET updated_at = ? WHERE id = ?', now, id);
    return lgrReply({ saved: true, id: noteId });
  }
  if (action === 'note-delete') {
    if (typeof payload.noteId !== 'string' || !lgrKeyPattern.test(payload.noteId)) return lgrFailure('No encontramos esa nota.');
    const result = await db.run('DELETE FROM logros_notes WHERE session_id = ? AND note_id = ?', id, payload.noteId);
    if (!Number(result.meta?.changes ?? result.changes)) return lgrFailure('No encontramos esa nota.', 404);
    await db.run('UPDATE logros_sessions SET updated_at = ? WHERE id = ?', now, id);
    return lgrReply({ saved: true });
  }
  if (action === 'paper-observation') {
    const name = typeof payload.name === 'string' ? payload.name.trim().replace(/\s+/g, ' ') : '';
    if (!name || name.length > 100) return lgrFailure('Escribe el nombre del integrante (hasta 100 caracteres).');
    const normalized = lgrNormalizeData({ ...(payload.data || {}), declaration: true }, true);
    if (normalized.error) return lgrFailure(normalized.error);
    const memberKey = 'p' + lgrToken().slice(0, 31);
    normalized.data.source = 'paper';
    await db.batch([
      ['INSERT INTO logros_members (session_id, member_key, name, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
        id, memberKey, name, now, now],
      [`INSERT INTO logros_observations (session_id, member_key, data, submitted_at, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?)`, id, memberKey, JSON.stringify(normalized.data), now, now, now],
      ['UPDATE logros_sessions SET updated_at = ? WHERE id = ?', now, id],
    ]);
    return lgrReply({ saved: true });
  }
  return lgrFailure('Esta acción no está disponible para la sesión de logros.');
}

async function lgrCoachDelete(request, db, id) {
  const session = await db.first('SELECT id FROM logros_sessions WHERE id = ?', id);
  if (!session) return lgrFailure('No encontramos esa sesión de logros.', 404);
  const payload = await lgrBody(request);
  if (payload.confirm !== 'ELIMINAR') return lgrFailure('Escribe ELIMINAR para confirmar el borrado.');
  await db.batch([
    ['DELETE FROM team_session_links WHERE tool = ? AND session_id = ?', 'logros', id],
    ['DELETE FROM logros_member_contributions WHERE session_id = ?', id],
    ['DELETE FROM logros_team_context WHERE session_id = ?', id],
    ['DELETE FROM logros_observations WHERE session_id = ?', id],
    ['DELETE FROM logros_members WHERE session_id = ?', id],
    ['DELETE FROM logros_notes WHERE session_id = ?', id],
    ['DELETE FROM logros_sessions WHERE id = ?', id],
  ]);
  await lgrSafeQuery(() => db.run('DELETE FROM process_session_links WHERE tool_key = ? AND session_id = ?', 'logros', id), null);
  return lgrReply({ deleted: true });
}

export async function logrosApi({ request, url, method, db, coach = false, teamHelpers = null }) {
  const origin = request.headers.get('Origin');
  if (method !== 'GET' && origin && origin !== url.origin) return lgrFailure('Solicitud no válida.', 403);
  try {
    if (!coach) {
      if (url.pathname === '/api/logros-access') {
        if (method !== 'GET') return lgrFailure('Operación no disponible.', 405);
        return await lgrParticipantAccess(url, db);
      }
      if (url.pathname === '/api/logros-form') return await lgrParticipantForm(request, url, method, db);
      return lgrFailure('La dirección solicitada no existe.', 404);
    }
    if (url.pathname === '/api/coach-logros') {
      if (method === 'GET') return await lgrCoachList(db);
      if (method === 'POST') return await lgrCoachCreate(request, db, teamHelpers);
      return lgrFailure('Operación no disponible.', 405);
    }
    const match = url.pathname.match(/^\/api\/coach-logros\/([a-f0-9]{32})$/);
    if (!match) return lgrFailure('La dirección solicitada no existe.', 404);
    if (method === 'GET') {
      const detail = await lgrDetail(db, match[1]);
      return detail ? lgrReply(detail) : lgrFailure('No encontramos esa sesión de logros.', 404);
    }
    if (method === 'PUT') return await lgrCoachUpdate(request, db, match[1], teamHelpers);
    if (method === 'DELETE') return await lgrCoachDelete(request, db, match[1]);
    return lgrFailure('Operación no disponible.', 405);
  } catch (error) {
    if (error instanceof SyntaxError) return lgrFailure('Revisa la información enviada.');
    if (error?.lgrStatus) return lgrFailure(error.message, error.lgrStatus);
    if (lgrMissingTable(error)) {
      return lgrFailure('Falta aplicar la migración 0033_teams_and_logros_v120.sql en Cloudflare D1 para guardar actividades de la versión 120.', 503);
    }
    console.error(error);
    return lgrFailure('No se pudo completar la solicitud de la sesión de logros.', 500);
  }
}
