// Backend de la Sesión de logros (Coaching de Equipos, versión 117).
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

const lgrBlankData = () => ({
  satisfaction: '',
  confianza: '', preguntas: '', respeto: '', escucha: '',
  otrasPreguntas: '', diferente: '', mejor: '', resultados: '', recomendaciones: '',
  referrals: [], iclInterest: '', declaration: false,
});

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
  const referrals = input.referrals ?? [];
  if (!Array.isArray(referrals) || referrals.length > 3) {
    return { error: 'Registra como máximo 3 empresas referidas.' };
  }
  for (const [index, referral] of referrals.entries()) {
    if (referral === null || referral === undefined) continue;
    if (typeof referral !== 'object' || Array.isArray(referral)) {
      return { error: 'Revisa los datos de las empresas referidas.' };
    }
    const row = {};
    for (const [key, max] of [['name', 120], ['phone', 40], ['email', 120]]) {
      const value = referral[key] ?? '';
      if (typeof value !== 'string' || value.length > max) return { error: 'Revisa los datos de las empresas referidas.' };
      row[key] = value.trim();
    }
    if (!row.name && !row.phone && !row.email) continue;
    if (!row.name) return { error: 'Escribe el nombre de la empresa referida ' + (index + 1) + '.' };
    if (!row.phone && !row.email) return { error: 'Agrega celular o mail de la empresa referida ' + (index + 1) + '.' };
    if (row.phone && !/^[0-9+()\s.-]{7,30}$/.test(row.phone)) return { error: 'Revisa el celular de la empresa referida ' + (index + 1) + '.' };
    if (row.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email)) return { error: 'Revisa el mail de la empresa referida ' + (index + 1) + '.' };
    data.referrals.push(row);
  }
  const icl = typeof input.iclInterest === 'string' ? input.iclInterest : '';
  if (icl && !['si', 'no'].includes(icl)) return { error: 'Indica si te gustaría formar parte de la Red ICL.' };
  data.iclInterest = icl;
  data.declaration = input.declaration === true;
  if (strict) {
    if (!data.satisfaction) return { error: 'Selecciona tu nivel de satisfacción con el proceso.' };
    for (const [key, label] of lgrTextFields) {
      if (!data[key]) return { error: 'Responde: ' + label + '.' };
    }
    if (!data.iclInterest) return { error: 'Indica si te gustaría formar parte de la Red de Liderazgo y Coaching de la ICL.' };
    if (!data.declaration) return { error: 'Marca la declaración para firmar y enviar tu formato.' };
  }
  return { data };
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

async function lgrDetail(db, id) {
  const row = await db.first('SELECT * FROM logros_sessions WHERE id = ?', id);
  if (!row) return null;
  const noteRows = await db.all(`SELECT note_id, kind, author_name, note, created_at, updated_at
    FROM logros_notes WHERE session_id = ? ORDER BY created_at, rowid`, id);
  const obsRows = await db.all(`SELECT m.member_key, m.name, m.created_at AS member_created_at,
      o.data, o.submitted_at, o.updated_at AS saved_at
    FROM logros_members m LEFT JOIN logros_observations o
      ON o.session_id = m.session_id AND o.member_key = m.member_key
    WHERE m.session_id = ? ORDER BY m.created_at, m.rowid`, id);
  const observations = await Promise.all(obsRows.map(async item => {
    let parsed = {};
    try { parsed = item.data ? JSON.parse(item.data) : {}; } catch { parsed = {}; }
    const source = parsed.source === 'paper' ? 'paper' : 'digital';
    delete parsed.source;
    return {
      id: await lgrMemberId(id, item.member_key),
      name: item.name,
      source,
      savedAt: item.saved_at ?? null,
      submittedAt: item.submitted_at ?? null,
      data: { ...lgrBlankData(), ...parsed },
    };
  }));
  const summary = {
    members: observations.length,
    submitted: 0,
    satisfaction: { muy: 0, satisfecho: 0, poco: 0, nada: 0 },
    icl: { si: 0, no: 0 },
    referrals: 0,
  };
  for (const observation of observations) {
    if (!observation.submittedAt) continue;
    summary.submitted++;
    if (lgrSatisfaction.includes(observation.data.satisfaction)) summary.satisfaction[observation.data.satisfaction]++;
    if (['si', 'no'].includes(observation.data.iclInterest)) summary.icl[observation.data.iclInterest]++;
    summary.referrals += observation.data.referrals.length;
  }
  return {
    ...lgrSessionView(row),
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

async function lgrParticipantForm(request, url, method, db) {
  const key = request.headers.get('X-Participant-Key') || '';
  if (method === 'GET') {
    const rawCode = url.searchParams.get('codigo') || '';
    const session = await lgrSessionByCode(db, rawCode);
    if (!session) return lgrFailure('No encontramos una sesión de logros con ese código.', 404);
    if (!lgrKeyPattern.test(key)) return lgrFailure('Actualiza la página para abrir tu formato.', 403);
    if (!session.enabled || session.archived) return lgrFailure('La sesión de logros está cerrada. Contacta a tu coach.', 410);
    const member = await db.first('SELECT name FROM logros_members WHERE session_id = ? AND member_key = ?', session.id, key);
    const observation = member
      ? await db.first('SELECT data, submitted_at, updated_at FROM logros_observations WHERE session_id = ? AND member_key = ?', session.id, key)
      : null;
    let data = lgrBlankData();
    if (observation?.data) {
      try {
        const parsed = JSON.parse(observation.data);
        delete parsed.source;
        data = { ...data, ...parsed };
      } catch { data = lgrBlankData(); }
    }
    return lgrReply({
      saved: false,
      session: lgrAccessView(session),
      own: member ? {
        name: member.name,
        data,
        submittedAt: observation?.submitted_at ?? null,
        updatedAt: observation?.updated_at ?? null,
      } : null,
    });
  }
  if (method !== 'PUT') return lgrFailure('Operación no disponible.', 405);
  if (!lgrKeyPattern.test(key)) return lgrFailure('Actualiza la página para guardar tu formato.', 403);
  const payload = await lgrBody(request);
  const session = await lgrSessionByCode(db, payload.code);
  if (!session) return lgrFailure('No encontramos una sesión de logros con ese código.', 404);
  if (!session.enabled || session.archived) return lgrFailure('La sesión de logros está cerrada. Contacta a tu coach.', 410);
  const action = payload.action === 'submit' ? 'submit' : payload.action === 'save' ? 'save' : '';
  if (!action) return lgrFailure('Indica si quieres guardar o enviar tu formato.');
  const name = typeof payload.name === 'string' ? payload.name.trim().replace(/\s+/g, ' ') : '';
  if (!name || name.length > 100) return lgrFailure('Escribe tu nombre (hasta 100 caracteres).');
  const normalized = lgrNormalizeData(payload.data, action === 'submit');
  if (normalized.error) return lgrFailure(normalized.error);
  const now = Date.now();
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
  const rows = await db.all(`SELECT s.*,
      (SELECT COUNT(*) FROM logros_members m WHERE m.session_id = s.id) AS members,
      (SELECT COUNT(*) FROM logros_observations o WHERE o.session_id = s.id AND o.submitted_at IS NOT NULL) AS submitted
    FROM logros_sessions s ORDER BY s.created_at DESC, s.rowid DESC`);
  return lgrReply({
    saved: false,
    sessions: rows.map(row => ({ ...lgrSessionView(row), members: row.members, submitted: row.submitted })),
  });
}

async function lgrCoachCreate(request, db) {
  const payload = await lgrBody(request);
  const checked = lgrMeta(payload);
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
  await db.run(`INSERT INTO logros_sessions (id, access_code, organization, team_name, coach_name, leader_name,
      session_date, enabled, archived, closing, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1, 0, '{}', ?, ?)`,
  id, code, organization, teamName, coachName, leaderName, sessionDate, now, now);
  return lgrReply({ saved: true, id, code: lgrFormatCode(code) }, 201);
}

async function lgrCoachUpdate(request, db, id) {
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
    ['DELETE FROM logros_observations WHERE session_id = ?', id],
    ['DELETE FROM logros_members WHERE session_id = ?', id],
    ['DELETE FROM logros_notes WHERE session_id = ?', id],
    ['DELETE FROM logros_sessions WHERE id = ?', id],
  ]);
  return lgrReply({ deleted: true });
}

export async function logrosApi({ request, url, method, db, coach = false }) {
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
      if (method === 'POST') return await lgrCoachCreate(request, db);
      return lgrFailure('Operación no disponible.', 405);
    }
    const match = url.pathname.match(/^\/api\/coach-logros\/([a-f0-9]{32})$/);
    if (!match) return lgrFailure('La dirección solicitada no existe.', 404);
    if (method === 'GET') {
      const detail = await lgrDetail(db, match[1]);
      return detail ? lgrReply(detail) : lgrFailure('No encontramos esa sesión de logros.', 404);
    }
    if (method === 'PUT') return await lgrCoachUpdate(request, db, match[1]);
    if (method === 'DELETE') return await lgrCoachDelete(request, db, match[1]);
    return lgrFailure('Operación no disponible.', 405);
  } catch (error) {
    if (error instanceof SyntaxError) return lgrFailure('Revisa la información enviada.');
    if (error?.lgrStatus) return lgrFailure(error.message, error.lgrStatus);
    console.error(error);
    return lgrFailure('No se pudo completar la solicitud de la sesión de logros.', 500);
  }
}
