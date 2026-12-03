import { coachAuth, hasCoachSession } from './coach-auth.js';
import { discCounts, discEdition } from './public/disc-model.js';

const discCode = value => typeof value === 'string' ? value.replace(/[-\s]/g, '').toLowerCase() : '';
const discCodePattern = /^[a-f0-9]{16}$/;
const keyPattern = /^[a-f0-9]{32}$/;
const validTeamSize = value => Number.isInteger(value) && value >= 1 && value <= 100;
const score = value => Number.isInteger(value) && value >= 1 && value <= 10;
const textField = (value, limit) => typeof value === 'string' && value.trim().length > 0 && value.length <= limit;
const optionalText = value => typeof value === 'string' && value.length <= 2000;
const listOf = (values, count, accepts) => Array.isArray(values) && values.length === count && values.every(accepts);
const ratings = values => listOf(values, 8, row => row && score(row.current) && row.goal === 10);
const unique = values => new Set(values).size === values.length;
const fixedGoals = scores => scores.map(row => ({ ...row, goal: 10 }));
const canonical = value => value.trim().normalize('NFC').toLowerCase();
const validNames = (values, factors) => Array.isArray(values) && values.length <= 2 &&
  values.every(name => textField(name, 70)) && unique([...factors, ...values].map(canonical));
const validExtraScores = (rows, factors) => Array.isArray(rows) &&
  rows.every(row => row && score(row.current) && row.goal === 10) &&
  validNames(rows.map(row => row.name), factors);
const strengthIndex = index => Number.isInteger(index) && index >= 0 && index < 24;

async function responseId(sessionId, participantKey) {
  const value = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(sessionId + ':' + participantKey));
  return Array.from(new Uint8Array(value).slice(0, 16), byte => byte.toString(16).padStart(2, '0')).join('');
}

function teamStrengths(entries) {
  const counts = new Map();
  for (const row of entries) {
    for (const strength of JSON.parse(row.response).strengths.slice(0, 5)) {
      counts.set(strength, (counts.get(strength) || 0) + 1);
    }
  }
  return [...counts].map(([strength, count]) => ({ strength, count }))
    .sort((a, b) => b.count - a.count || a.strength - b.strength);
}

async function coachParticipants(db, sessionId) {
  const rows = await db.all('SELECT participant_key, response FROM participants WHERE session_id = ? ORDER BY rowid', sessionId);
  const participants = await Promise.all(rows.map(async (row, index) => {
    const id = await responseId(sessionId, row.participant_key);
    const { development: _personalPlan, selfScores: _selfScores, ...response } = JSON.parse(row.response);
    return { ...response, scores: fixedGoals(response.scores), strengths: response.strengths.slice(0, 5), id, order: index + 1 };
  }));
  return { participants, legacyIds: new Map(rows.map((row, index) => [row.participant_key, participants[index].id])) };
}
const token = () => crypto.randomUUID().replaceAll('-', '');
const reply = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
const failure = (message, status = 400) => reply({ error: message }, status);
const closedSession = () => failure('Esta sesión se cerró. Pide a tu coach el código de la ronda vigente.', 410);
const savedIfOpen = result => Number(result.meta?.changes ?? result.changes) ? reply({ saved: true }) : closedSession();

const individualIntake = '00000000000000000000000000000000';
const roomBallots = `SELECT json_group_array(json_array(participant_key, ballot)) AS ballots
  FROM (SELECT participant_key, ballot FROM room_entries WHERE session_id = ? AND ballot IS NOT NULL ORDER BY participant_key)`;
const roomRoster = `SELECT json_group_array(participant_key) AS roster
  FROM (SELECT participant_key FROM participants WHERE session_id = ? ORDER BY participant_key)`;
const roomFactorQuery = "SELECT COALESCE((SELECT extra_factors FROM rooms WHERE session_id = ?), '[]') AS extra";

function ballotComplete(ballot, extraFactors) {
  return extraFactors.length === 2 && ballot && listOf(ballot.scores, 8, score) &&
    extraFactors.every(name => ballot.extra.some(row => row.name === name && score(row.current)));
}

function resultSummary(factors, ballots) {
  return factors.map((factor, index) => {
    const values = ballots.map(ballot => index < 8 ? ballot.scores[index] :
      ballot.extra.find(row => row.name === factor)?.current).filter(score);
    return { current: values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null, goal: 10, count: values.length };
  });
}

const saveUnifiedResult = `INSERT OR IGNORE INTO room_results (session_id, sent_at, payload)
  SELECT s.id, ?, json_object(
    'factors', json(?),
    'summary', json((SELECT json_group_array(json(item)) FROM (
      SELECT json_object('current', AVG(json_extract(p.response,
        CASE WHEN f.key < 8 THEN '$.scores[' || f.key || '].current'
          ELSE '$.extra[' || (f.key - 8) || '].current' END)),
        'goal', 10, 'count', COUNT(*)) AS item
      FROM json_each(?) f CROSS JOIN participants p WHERE p.session_id = s.id
      GROUP BY f.key ORDER BY f.key
    ))),
    'responseCount', s.expected_count, 'method', 'promedio')
  FROM sessions s WHERE s.id = ? AND s.archived_at IS NULL AND s.group_deleted_at IS NULL
    AND (SELECT COUNT(*) FROM participants WHERE session_id = s.id) = s.expected_count`;

const remainingSelf = "SELECT COUNT(*) FROM participants WHERE session_id = ? AND COALESCE(json_array_length(response, '$.selfScores'), 0) <> 10";

function roomReceipt(row) {
  if (!row) return null;
  const analysis = JSON.parse(row.analysis);
  const result = JSON.parse(row.payload);
  return { ...result, sentAt: row.sent_at, finishedAt: row.finished_at,
    reflections: Array.isArray(analysis) ? analysis : (analysis.reflections || []),
    plan: analysis.plan ?? null, conclusions: analysis.conclusions ?? [], selections: analysis.selections ?? null,
    dialogueAt: analysis.dialogueAt ?? null, version: row.analysis_version };
}

export async function api(request, db, settings = {}) {
  const denyCoach = () => failure('Inicia sesión con tu usuario y contraseña.', 401);
  const url = new URL(request.url);
  const path = url.pathname === '/api/individual-send' && request.method === 'PUT'
    ? '/api/sessions/' + individualIntake + '/participant' :
    url.pathname === '/api/individual-status' && request.method === 'GET' ? '/api/sessions/' + individualIntake : url.pathname;
  const method = request.method;
  async function body() {
    const raw = await request.text();
    if (raw.length > 40000) throw new RangeError();
    return JSON.parse(raw);
  }

  try {
    if (path === '/api/coach-auth') return await coachAuth(request, db, settings, body);
    if (['/api/disc', '/api/disc-access'].includes(path) && method === 'POST') {
      const origin = request.headers.get('Origin');
      if (origin && origin !== url.origin) return failure('Solicitud no válida.', 403);
      const { code: rawCode, name, answers, edition } = await body();
      const code = discCode(rawCode);
      if (!discCodePattern.test(code)) return failure('Escribe el código de 16 caracteres que te compartió tu coach.');

      if (path === '/api/disc-access') {
        const invitation = await db.first(`SELECT s.id AS submitted, i.result_deleted_at AS deletedAt FROM disc_invitations i
          LEFT JOIN disc_submissions s ON s.id = i.id WHERE i.code = ?`, code);
        if (!invitation) return failure('No encontramos ese código. Revisa que esté completo.', 404);
        if (invitation.submitted || invitation.deletedAt) return failure('Esta invitación ya se usó para enviar una evaluación.', 409);
        return reply({ valid: true });
      }

      if (edition !== discEdition) return failure('Actualiza la página para usar la versión vigente del cuestionario.', 409);
      const counts = discCounts(answers);
      if (!textField(name, 100) || !counts) return failure('Escribe tu nombre y responde los 20 grupos antes de enviar.');
      const cleanName = name.trim().normalize('NFC');
      const savedAnswers = JSON.stringify(answers);
      const inserted = await db.first(`INSERT INTO disc_submissions (id, name, submitted_at, edition, answers, counts)
        SELECT id, ?, ?, ?, ?, ? FROM disc_invitations WHERE code = ? AND result_deleted_at IS NULL ON CONFLICT(id) DO NOTHING RETURNING id`,
        cleanName, Date.now(), edition, savedAnswers, JSON.stringify(counts), code);
      if (inserted) return reply({ saved: true });
      const saved = await db.first(`SELECT s.name, s.edition, s.answers FROM disc_submissions s
        JOIN disc_invitations i ON i.id = s.id WHERE i.code = ?`, code);
      if (!saved) {
        const invitation = await db.first('SELECT result_deleted_at AS deletedAt FROM disc_invitations WHERE code = ?', code);
        return invitation?.deletedAt ? failure('Esta invitación ya se usó. Pide un código nuevo a tu coach.', 409) :
          failure('No encontramos el código de la invitación.', 404);
      }
      if (saved.name !== cleanName || saved.edition !== edition || saved.answers !== savedAnswers) {
        return failure('Esta invitación ya se usó para enviar una evaluación.', 409);
      }
      return reply({ saved: true });
    }

    const discInbox = path === '/api/disc-inbox';
    const discInvitations = path === '/api/disc-invitations';
    const coachRequest = discInbox || discInvitations || ['/api/coach', '/api/inbox', '/api/group-inbox', '/api/sessions'].includes(path) ||
      request.headers.get('X-Coach-Mode') === '1' || /\/(?:group|claim|archive|restart|response-admin|delete-group-result|delete-session)$/.test(path);
    const origin = request.headers.get('Origin');
    if (coachRequest && method !== 'GET' && origin && origin !== url.origin) {
      return failure('Solicitud del coach no válida.', 403);
    }
    const owner = coachRequest && await hasCoachSession(request, db, settings);
    if (path === '/api/adn' || path.startsWith('/api/adn/')) {
      const coach = request.headers.get('X-Coach-Mode') === '1';
      if (coach && !owner) return denyCoach();
      return await adn(request, db, coach, body);
    }

    if (discInvitations) {
      if (!owner) return denyCoach();
      if (method === 'DELETE') {
        const code = discCode(url.searchParams.get('codigo'));
        if (!discCodePattern.test(code)) return failure('No encontramos ese código.', 404);
        await db.run('DELETE FROM disc_invitations WHERE code = ?', code);
        return reply({ deleted: true });
      }
      if (method === 'POST') {
        const id = token();
        const code = token().slice(0, 16);
        const createdAt = Date.now();
        await db.run('INSERT INTO disc_invitations (id, code, created_at) VALUES (?, ?, ?)', id, code, createdAt);
        return reply({ code, createdAt, submittedAt: null }, 201);
      }
      if (method === 'GET') {
        const invitations = await db.all(`SELECT i.code, i.created_at AS createdAt, s.submitted_at AS submittedAt, i.result_deleted_at AS deletedAt
          FROM disc_invitations i LEFT JOIN disc_submissions s ON s.id = i.id
          ORDER BY i.created_at DESC, i.id DESC`);
        return reply({ invitations });
      }
      return failure('Operación no disponible.', 405);
    }

    if (discInbox) {
      if (!owner) return denyCoach();
      const id = url.searchParams.get('respuesta');
      if (method === 'DELETE') {
        if (id === null || !keyPattern.test(id)) return failure('No encontramos esa evaluación.', 404);
        const [, deleted] = await db.batch([
          ['UPDATE disc_invitations SET result_deleted_at = ? WHERE id = ? AND EXISTS (SELECT 1 FROM disc_submissions WHERE id = ?)',
            Date.now(), id, id],
          ['DELETE FROM disc_submissions WHERE id = ?', id],
        ]);
        if (!Number(deleted.meta?.changes ?? deleted.changes)) return failure('No encontramos esa evaluación.', 404);
        return reply({ deleted: true });
      }
      if (method !== 'GET') return failure('Operación no disponible.', 405);
      if (id !== null) {
        if (!keyPattern.test(id)) return failure('No encontramos esa evaluación.', 404);
        const record = await db.first(`SELECT id, name, submitted_at AS submittedAt, edition, answers, counts
          FROM disc_submissions WHERE id = ?`, id);
        if (!record) return failure('No encontramos esa evaluación.', 404);
        return reply({ ...record, answers: JSON.parse(record.answers), counts: JSON.parse(record.counts) });
      }
      const records = await db.all(`SELECT id, name, submitted_at AS submittedAt
        FROM disc_submissions ORDER BY submitted_at DESC, id DESC`);
      return reply({ records });
    }

    if (path === '/api/join' && method === 'GET') {
      const code = (url.searchParams.get('codigo') || '').replace(/[-\s]/g, '').toLowerCase();
      if (!/^[a-f0-9]{16}$/.test(code)) return failure('Escribe el código de 16 caracteres que compartió tu coach.');
      const matches = await db.all('SELECT id FROM sessions WHERE coach_owned = 1 AND archived_at IS NULL AND id <> ? AND id >= ? AND id < ? LIMIT 2',
        individualIntake, code, code + 'g');
      if (matches.length !== 1) return failure('No encontramos una sesión con ese código.', 404);
      return reply({ id: matches[0].id });
    }

    if (path === '/api/inbox' && method === 'GET') {
      if (!owner) return denyCoach();
      const records = await db.all(`SELECT s.id AS sessionId, s.name AS team, s.archived_at AS archivedAt,
        p.participant_key, p.response FROM participants p JOIN sessions s ON s.id = p.session_id
        WHERE s.coach_owned = 1 ORDER BY json_extract(p.response, '$.submittedAt') DESC, p.rowid DESC`);
      const responses = await Promise.all(records.map(async row => {
        const result = JSON.parse(row.response);
        return { id: await responseId(row.sessionId, row.participant_key), sessionId: row.sessionId,
          team: row.team, archivedAt: row.archivedAt, name: result.name, submittedAt: result.submittedAt ?? null };
      }));
      return reply({ responses });
    }

    if (path === '/api/group-inbox' && method === 'GET') {
      if (!owner) return denyCoach();
      const rooms = await db.all(`SELECT r.session_id AS sessionId, s.name AS team, s.archived_at AS archivedAt,
        r.sent_at AS sentAt, r.finished_at AS finishedAt, json_extract(r.payload, '$.responseCount') AS responseCount,
        json_extract(r.payload, '$.method') AS method
        FROM room_results r JOIN sessions s ON s.id = r.session_id WHERE s.coach_owned = 1 ORDER BY r.sent_at DESC`);
      return reply({ rooms });
    }

    if (path === '/api/coach' && method === 'GET') {
      if (!owner) return denyCoach();
      const sessions = await db.all(`SELECT s.id, s.name, s.archived_at AS archivedAt, COUNT(p.participant_key) AS responses
        FROM sessions s LEFT JOIN participants p ON p.session_id = s.id
        WHERE s.coach_owned = 1 AND s.id <> ? GROUP BY s.id, s.name, s.archived_at ORDER BY s.rowid DESC`, individualIntake);
      return reply({ sessions });
    }

    if (path === '/api/sessions' && method === 'POST') {
      if (!owner) return denyCoach();
      const { name, factors, expectedCount } = await body();
      if (!textField(name, 100) || !listOf(factors, 8, value => textField(value, 70)) ||
          !unique(factors.map(value => value.trim().normalize('NFC').toLowerCase()))) {
        return failure('Escribe el nombre del equipo y ocho áreas distintas.');
      }
      if (!validTeamSize(expectedCount)) return failure('Indica cuántas personas van a calificar, entre 1 y 100.');
      const id = token();
      await db.run('INSERT INTO sessions (id, coach_key, name, factors, coach_owned, expected_count) VALUES (?, ?, ?, ?, 1, ?)',
        id, token(), name.trim(), JSON.stringify(factors.map(value => value.trim())), expectedCount);
      return reply({ id }, 201);
    }

    const match = path.match(/^\/api\/sessions\/([a-f0-9]{32})(?:\/(participant|group|claim|room|room-ballot|room-factors|room-self|room-dialogue|room-cards|room-team-cards|room-send|room-analysis|archive|restart|response-admin|delete-group-result|delete-session))?$/);
    if (!match) return failure('La dirección solicitada no existe.', 404);
    const [, id, section] = match;
    const session = await db.first('SELECT * FROM sessions WHERE id = ?', id);
    if (!session) return failure('No encontramos esa sesión.', 404);
    if (section === 'claim' && method === 'POST') {
      if (!owner) return denyCoach();
      if (request.headers.get('X-Coach-Key') !== session.coach_key) return failure('El enlace anterior no corresponde a esta sesión.', 403);
      await db.run('UPDATE sessions SET coach_owned = 1 WHERE id = ?', id);
      return reply({ saved: true });
    }
    const coachMode = request.headers.get('X-Coach-Mode') === '1' || ['group', 'archive', 'restart', 'response-admin', 'delete-group-result', 'delete-session'].includes(section);
    if (coachMode && !owner) return denyCoach();
    if (coachMode && !session.coach_owned) return failure('Abre el enlace original de coach para incorporar esta sesión a tu panel.', 403);
    if (id === individualIntake && (section?.startsWith('room') || ['group', 'archive', 'restart', 'delete-group-result', 'delete-session'].includes(section))) {
      return failure('Esta invitación es para una evaluación individual.', 404);
    }
    if (method === 'POST' && section === 'archive') {
      await db.run('UPDATE sessions SET archived_at = COALESCE(archived_at, ?) WHERE id = ?', Date.now(), id);
      return reply({ saved: true });
    }
    if (method === 'DELETE' && section === 'delete-group-result') {
      const confirmation = await body();
      if (confirmation?.confirm !== 'ELIMINAR') return failure('Confirma la eliminación del diagnóstico grupal.');
      const [marked] = await db.batch([
        [`UPDATE sessions SET group_deleted_at = ?, group_result = NULL
          WHERE id = ? AND group_deleted_at IS NULL AND (group_result IS NOT NULL OR
            EXISTS (SELECT 1 FROM room_results WHERE session_id = sessions.id))`, Date.now(), id],
        ['DELETE FROM room_entries WHERE session_id = ? AND EXISTS (SELECT 1 FROM sessions WHERE id = ? AND group_deleted_at IS NOT NULL)', id, id],
        ['DELETE FROM room_team_cards WHERE session_id = ? AND EXISTS (SELECT 1 FROM sessions WHERE id = ? AND group_deleted_at IS NOT NULL)', id, id],
        ['DELETE FROM room_results WHERE session_id = ? AND EXISTS (SELECT 1 FROM sessions WHERE id = ? AND group_deleted_at IS NOT NULL)', id, id],
      ]);
      return session.group_deleted_at || Number(marked.meta?.changes ?? marked.changes) ? reply({ deleted: true }) :
        failure('Esta sesión no tiene un resultado grupal para eliminar.', 404);
    }
    if (method === 'DELETE' && section === 'delete-session') {
      const confirmation = await body();
      if (confirmation?.confirm !== 'ELIMINAR') return failure('Escribe ELIMINAR para confirmar el borrado.');
      await db.batch([
        ['DELETE FROM room_entries WHERE session_id = ?', id],
        ['DELETE FROM room_team_cards WHERE session_id = ?', id],
        ['DELETE FROM room_results WHERE session_id = ?', id],
        ['DELETE FROM response_revisions WHERE session_id = ?', id],
        ['DELETE FROM rooms WHERE session_id = ?', id],
        ['DELETE FROM participants WHERE session_id = ?', id],
        ['UPDATE sessions SET previous_id = NULL WHERE previous_id = ?', id],
        ['DELETE FROM sessions WHERE id = ?', id],
      ]);
      return reply({ deleted: true });
    }
    if (method === 'POST' && section === 'restart') {
      const { expectedCount } = await body();
      if (!validTeamSize(expectedCount)) return failure('Indica cuántas personas van a calificar, entre 1 y 100.');
      const next = token();
      await db.batch([
        ['UPDATE sessions SET archived_at = COALESCE(archived_at, ?) WHERE id = ?', Date.now(), id],
        [`INSERT INTO sessions (id, coach_key, name, factors, coach_owned, previous_id, expected_count)
          VALUES (?, ?, ?, ?, 1, ?, ?) ON CONFLICT(previous_id) DO NOTHING`,
          next, token(), session.name, session.factors, id, expectedCount],
      ]);
      const fresh = await db.first('SELECT id FROM sessions WHERE previous_id = ?', id);
      return reply({ id: fresh.id }, 201);
    }
    if (section === 'response-admin' && method === 'POST') {
      const { response, action } = await body();
      if (!keyPattern.test(response || '') || !['reset', 'delete'].includes(action)) {
        return failure('Selecciona una respuesta y una operación válidas.');
      }
      if (action === 'reset' && (session.archived_at || await db.first('SELECT 1 FROM room_results WHERE session_id = ?', id))) return failure('Crea una nueva ronda para volver a evaluar un equipo archivado.', 409);
      const { legacyIds } = await coachParticipants(db, id);
      const participant = [...legacyIds].find(([, publicId]) => publicId === response)?.[0];
      if (!participant) return failure('La respuesta individual ya no está disponible.', 404);
      await db.batch([
        [`INSERT INTO response_revisions (session_id, participant_key, revision, removed) VALUES (?, ?, ?, ?)
          ON CONFLICT(session_id, participant_key) DO UPDATE SET revision = excluded.revision, removed = excluded.removed`,
          id, participant, token(), action === 'delete' ? 1 : 0],
        ['DELETE FROM room_entries WHERE session_id = ? AND participant_key = ?', id, participant],
        ['DELETE FROM participants WHERE session_id = ? AND participant_key = ?', id, participant],
        [`UPDATE sessions SET group_result = json_set(group_result, '$.assignments', json(
          (SELECT json_group_array(json(value)) FROM json_each(group_result, '$.assignments')
            WHERE json_extract(value, '$.person') NOT IN (?, ?))))
          WHERE id = ? AND group_result IS NOT NULL`, response, participant, id],
      ]);
      return reply({ saved: true });
    }

    if (session.archived_at && (!coachMode || method !== 'GET')) {
      const key = request.headers.get('X-Participant-Key') || '';
      const canRead = method === 'GET' && (!section || section === 'room') && keyPattern.test(key) &&
        await db.first('SELECT 1 FROM participants WHERE session_id = ? AND participant_key = ?', id, key);
      if (!canRead) return closedSession();
    }
    const storedRoom = id === individualIntake ? null : await db.first('SELECT * FROM room_results WHERE session_id = ?', id);
    const receipt = roomReceipt(storedRoom);
    const participantKey = request.headers.get('X-Participant-Key') || '';
    const factors = JSON.parse(session.factors);
    const expectedCount = session.expected_count;
    const unified = Boolean(expectedCount);

    if (session.group_deleted_at && method !== 'GET' && (section?.startsWith('room') || ['group', 'participant'].includes(section))) {
      return failure('El coach eliminó el resultado grupal. Pide el código de una nueva ronda para volver a evaluar.', 410);
    }

    if (section?.startsWith('room')) {
      const personal = !coachMode && keyPattern.test(participantKey) ? await db.first(
        'SELECT response FROM participants WHERE session_id = ? AND participant_key = ?', id, participantKey) : null;
      if (!coachMode && !personal && !(unified && keyPattern.test(participantKey) &&
          ['room', 'room-factors'].includes(section))) return failure('Completa tu rueda individual para entrar a la sala.', 403);

      const settings = await db.first('SELECT extra_factors FROM rooms WHERE session_id = ?', id);
      const extraFactors = settings ? JSON.parse(settings.extra_factors) : [];
      const activeFactors = receipt?.factors || [...factors, ...extraFactors];
      const lockedBallot = receipt && ['room', 'room-ballot'].includes(section) && method !== 'GET';
      if (lockedBallot) return failure('Los resultados grupales ya fueron enviados. Continúen con el análisis.', 409);
      if (receipt?.finishedAt && method !== 'GET') return failure('La sesión ya se finalizó. Sus resultados están disponibles para consulta.', 409);
      if (unified && ['room-ballot', 'room-send'].includes(section)) {
        return failure('El promedio se guarda automáticamente al recibir todas las calificaciones.', 409);
      }
      if (unified && section === 'room-factors' && method === 'PUT' && !coachMode) {
        const { names } = await body();
        if (!validNames(names, factors) || names.length !== 2) {
          return failure('Escribe dos factores distintos que no repitan los ocho iniciales.');
        }
        const agreed = JSON.stringify(names.map(name => name.trim()));
        await db.run(`INSERT INTO rooms (session_id, extra_factors)
          SELECT id, ? FROM sessions WHERE id = ? AND archived_at IS NULL AND group_deleted_at IS NULL
            AND NOT EXISTS (SELECT 1 FROM room_results WHERE session_id = sessions.id)
          ON CONFLICT(session_id) DO NOTHING`, agreed, id);
        const current = await db.first(roomFactorQuery, id);
        return current.extra === agreed ? reply({ saved: true }) :
          failure('Otro integrante ya guardó los factores. Revisa los nombres de la rueda compartida.', 409);
      }
      if (unified && section === 'room-self' && method === 'PUT' && !coachMode) {
        const { scores } = await body();
        if (!receipt || receipt.dialogueAt) return failure('La autoevaluación se realiza entre el promedio grupal y el diálogo.', 409);
        if (!listOf(scores, receipt.factors.length, score)) return failure('Califica tu propio aporte en los diez factores.');
        const result = await db.run(`UPDATE participants SET response = json_set(response, '$.selfScores', json(?))
          WHERE session_id = ? AND participant_key = ? AND EXISTS (SELECT 1 FROM room_results r
            WHERE r.session_id = participants.session_id AND r.finished_at IS NULL
              AND json_extract(r.analysis, '$.dialogueAt') IS NULL)
            AND EXISTS (SELECT 1 FROM sessions s WHERE s.id = participants.session_id AND s.archived_at IS NULL AND s.group_deleted_at IS NULL)`,
          JSON.stringify(scores), id, participantKey);
        return savedIfOpen(result);
      }
      if (section === 'room-dialogue' && method === 'PUT') {
        if (receipt?.dialogueAt) return reply({ saved: true });
        if (!receipt) return failure('Primero debe estar lista la rueda grupal.', 409);
        const { version } = await body();
        if (!Number.isInteger(version)) return failure('Actualiza la sala para continuar.');
        const previous = JSON.parse(storedRoom.analysis);
        const completed = await db.run(`UPDATE room_results SET analysis = ?, analysis_version = analysis_version + 1
          WHERE session_id = ? AND analysis_version = ? AND finished_at IS NULL
            AND EXISTS (SELECT 1 FROM sessions WHERE id = room_results.session_id AND archived_at IS NULL)
            AND (? = 0 OR (${remainingSelf}) = 0)`,
          JSON.stringify({ ...(Array.isArray(previous) ? {} : previous),
            reflections: receipt.reflections, dialogueAt: Date.now() }), id, version, Number(unified), id);
        return Number(completed.meta?.changes ?? completed.changes) ? reply({ saved: true }) :
          failure('Para continuar, comprueben que todos guardaron la autoevaluación y actualicen la sala.', 409);
      }
      if (section === 'room' && method === 'GET') {
        const [entries, roster, agreed] = await Promise.all([
          db.all('SELECT participant_key, ballot, cards FROM room_entries WHERE session_id = ?', id),
          db.all('SELECT response FROM participants WHERE session_id = ?', id),
          db.all('SELECT factor, strength, use FROM room_team_cards WHERE session_id = ?', id),
        ]);
        const ballots = entries.filter(entry => entry.ballot).map(entry => JSON.parse(entry.ballot));
        const own = entries.find(entry => entry.participant_key === participantKey);
        const cards = entries.flatMap(entry => JSON.parse(entry.cards).filter(card => activeFactors.includes(card.factor)));
        const proposals = new Map();
        for (const ballot of ballots) {
          for (const name of ballot.proposals) {
            const key = canonical(name);
            const item = proposals.get(key) || { name, count: 0 };
            item.count++;
            proposals.set(key, item);
          }
        }
        const summary = receipt?.summary || resultSummary(activeFactors, unified ? [] : ballots);
        const profile = personal ? JSON.parse(personal.response) : null;
        if (receipt && !receipt.selections) {
          const selections = new Map();
          for (const card of agreed.filter(card => activeFactors.includes(card.factor))) {
            const key = JSON.stringify([card.use, card.factor]);
            const item = selections.get(key) || { factor: card.factor, use: card.use, strengths: [], reflection: '', continuation: '' };
            item.strengths.push(card.strength);
            selections.set(key, item);
          }
          receipt.selections = [...selections.values()];
        }
        if (unified) {
          const pending = roster.filter(row => !JSON.parse(row.response).selfScores).length;
          return reply({ factors: activeFactors, summary, responseCount: roster.length,
            readyCount: roster.length, participantCount: expectedCount, receipt, expectedCount,
            ownReady: Boolean(profile), selfScores: profile?.selfScores ?? null, selfCount: roster.length - pending,
            selfExpected: roster.length, archived: Boolean(session.archived_at), groupDeleted: Boolean(session.group_deleted_at),
            teamStrengths: teamStrengths(roster), teamCards: agreed, cards, discussions: [],
            own: own ? { ballot: null, cards: JSON.parse(own.cards) } : null });
        }
        const readyCount = ballots.filter(ballot => ballotComplete(ballot, extraFactors)).length;
        return reply({ factors: activeFactors, summary, responseCount: receipt?.responseCount ?? ballots.length, readyCount, receipt, archived: Boolean(session.archived_at), groupDeleted: Boolean(session.group_deleted_at),
          ownReady: Boolean(own?.ballot && ballotComplete(JSON.parse(own.ballot), extraFactors)), proposals: [...proposals.values()], cards,
          teamStrengths: teamStrengths(roster), participantCount: roster.length,
          teamCards: agreed.filter(card => activeFactors.includes(card.factor)),
          discussions: Array.from({ length: 6 }, (_, index) => ballots.map(ballot => ballot.reflections[index]).filter(Boolean)),
          own: own ? { ballot: own.ballot ? JSON.parse(own.ballot) : null, cards: JSON.parse(own.cards) } : null });
      }

      if (section === 'room-ballot' && method === 'PUT' && !coachMode) {
        const { scores, extra, proposals, reflections } = await body();
        if (!listOf(scores, 8, score) || !validExtraScores(extra, factors) || extra.length !== 2 ||
            !validNames(proposals, factors) || !listOf(reflections, 6, optionalText)) {
          return failure('Califica los diez factores y escribe dos nombres distintos que no repitan las áreas iniciales.');
        }
        const normalized = extra.map(row => ({ name: row.name.trim(), current: row.current, goal: 10 }));
        const chosen = JSON.stringify(normalized.map(row => row.name));
        const ballot = JSON.stringify({ scores, extra: normalized, proposals, reflections });
        const openRoom = `FROM participants p JOIN sessions s ON s.id = p.session_id
          WHERE p.session_id = ? AND p.participant_key = ? AND s.archived_at IS NULL AND s.group_deleted_at IS NULL
            AND NOT EXISTS (SELECT 1 FROM room_results WHERE session_id = s.id)`;
        const [, saved] = await db.batch([
          [`INSERT INTO rooms (session_id, extra_factors) SELECT p.session_id, ? ${openRoom}
            ON CONFLICT(session_id) DO UPDATE SET extra_factors = excluded.extra_factors
            WHERE rooms.extra_factors = '[]'`, chosen, id, participantKey],
          [`INSERT INTO room_entries (session_id, participant_key, ballot)
            SELECT p.session_id, p.participant_key, ? ${openRoom} AND (${roomFactorQuery}) = ?
            ON CONFLICT(session_id, participant_key) DO UPDATE SET ballot = excluded.ballot`, ballot, id, participantKey, id, chosen],
        ]);
        if (Number(saved.meta?.changes ?? saved.changes)) return reply({ saved: true });
        return failure('La sala cambió. Revisa los dos factores acordados y guarda tu calificación.', 409);
      }

      if (section === 'room-send' && method === 'POST') {
        if (receipt) return reply({ sent: true, receipt });
        const [ballotState, rosterState, factorState] = await Promise.all([
          db.first(roomBallots, id), db.first(roomRoster, id), db.first(roomFactorQuery, id),
        ]);
        const currentExtras = JSON.parse(factorState.extra);
        const rows = new Map(JSON.parse(ballotState.ballots).map(([key, value]) => [key, JSON.parse(value)]));
        const memberKeys = JSON.parse(rosterState.roster);
        const memberBallots = memberKeys.map(key => rows.get(key));
        const names = [...factors, ...currentExtras];
        if (currentExtras.length !== 2 || !memberKeys.length) {
          return failure('El equipo debe guardar los dos factores acordados y enviar al menos un perfil individual.', 409);
        }
        const raw = await request.text();
        if (raw.length > 40000) throw new RangeError();
        const consensus = raw ? JSON.parse(raw) : null;
        let summary;
        if (consensus) {
          if (!coachMode) return denyCoach();
          if (!listOf(consensus.factors, names.length, name => typeof name === 'string') ||
              consensus.factors.some((name, index) => name !== names[index]) ||
              !listOf(consensus.scores, names.length, score)) {
            return failure('Revisa los factores vigentes y completa todos los puntajes acordados.', 400);
          }
          summary = consensus.scores.map(current => ({ current, goal: 10, count: 1 }));
        } else {
          if (!memberBallots.every(ballot => ballotComplete(ballot, currentExtras))) {
            return failure('Para enviar el promedio, todos los participantes deben guardar el puntaje de cada factor.', 409);
          }
          summary = resultSummary(names, memberBallots);
        }
        const outcome = { factors: names, summary, responseCount: consensus ? 1 : memberBallots.length,
          method: consensus ? 'consenso' : 'promedio' };
        const sentAt = Date.now();
        const result = await db.run(`INSERT OR IGNORE INTO room_results (session_id, sent_at, payload)
          SELECT id, ?, ? FROM sessions WHERE id = ? AND archived_at IS NULL AND group_deleted_at IS NULL
            AND (${roomBallots}) = ? AND (${roomRoster}) = ? AND (${roomFactorQuery}) = ?`,
          sentAt, JSON.stringify(outcome), id, id, ballotState.ballots, id, rosterState.roster, id, factorState.extra);
        if (Number(result.meta?.changes ?? result.changes)) {
          return reply({ sent: true, receipt: { ...outcome, sentAt, finishedAt: null, reflections: [], plan: null, version: 0 } });
        }
        const concurrent = roomReceipt(await db.first('SELECT * FROM room_results WHERE session_id = ?', id));
        if (concurrent) return reply({ sent: true, receipt: concurrent });
        return failure('La sala cambió mientras se enviaba. Actualiza y vuelve a intentarlo.', 409);
      }

      if (section === 'room-analysis' && method === 'PUT') {
        if (!receipt?.dialogueAt) return failure('Concluyan el diálogo antes de guardar el diagnóstico.', 409);
        const { selections, plan, final, version } = await body();
        if (!Array.isArray(selections) || selections.length > 6 || !selections.every(item =>
          item && ['mejora', 'aplicada'].includes(item.use) && receipt.factors.includes(item.factor) &&
          Array.isArray(item.strengths) && item.strengths.length <= 24 && item.strengths.every(strengthIndex) &&
          unique(item.strengths) && optionalText(item.reflection) && optionalText(item.continuation) &&
          (item.slot === undefined || (Number.isInteger(item.slot) && item.slot >= 0 && item.slot < 3))) ||
          !unique(selections.filter(item => item.slot !== undefined).map(item => JSON.stringify([item.use, item.slot]))) ||
          !unique(selections.map(item => JSON.stringify([item.use, item.factor]))) ||
          ['mejora', 'aplicada'].some(use => selections.filter(item => item.use === use).length > 3)) {
          return failure('Elijan hasta tres factores distintos en cada bloque.');
        }
        if (!listOf(plan, 3, optionalText) ||
            typeof final !== 'boolean' || !Number.isInteger(version)) {
          return failure('Revisa las conclusiones y los acuerdos antes de guardar.');
        }
        const commitments = plan.map(value => value.trim());
        if (final) {
          const blocks = [['mejora', 'Puntajes más bajos'], ['aplicada', 'Puntajes más altos']];
          for (const [use, label] of blocks) {
            const chosen = selections.filter(item => item.use === use);
            if (!chosen.length) return failure('Seleccionen al menos un factor en «' + label + '».');
            const missing = chosen.find(item => !item.strengths.length);
            if (missing) return failure('Marquen al menos una fortaleza para «' + missing.factor + '» en «' + label + '».');
          }
          const missingPlan = commitments.findIndex(value => !value);
          if (missingPlan >= 0) return failure([
            'Escriban la acción concreta y la fortaleza que usarán.',
            'Indiquen quién se encargará de impulsar la acción.',
            'Indiquen cuándo y cómo revisarán el avance.',
          ][missingPlan]);
        }
        const updated = {
          reflections: receipt.reflections,
          dialogueAt: receipt.dialogueAt,
          selections: selections.map(({ factor, use, strengths, reflection, continuation, slot }) => ({
            factor, use, strengths, slot, reflection: reflection.trim(), continuation: use === 'aplicada' ? continuation.trim() : '',
          })),
          conclusions: receipt.conclusions,
          plan: commitments,
        };
        const result = await db.run(`UPDATE room_results SET analysis = ?, analysis_version = analysis_version + 1, finished_at = ?
          WHERE session_id = ? AND analysis_version = ? AND finished_at IS NULL
            AND EXISTS (SELECT 1 FROM sessions WHERE id = room_results.session_id AND archived_at IS NULL)`,
          JSON.stringify(updated), final ? Date.now() : null, id, version);
        return Number(result.meta?.changes ?? result.changes) ? reply({ saved: true }) :
          failure('Otra persona actualizó la sesión. Actualiza la sala antes de volver a guardar.', 409);
      }
      if (section === 'room-team-cards' && ['PUT', 'DELETE'].includes(method)) {
        const selection = await body();
        const { factor, strength, use } = selection;
        if (!['aplicada', 'mejora'].includes(use)) return failure('Indica cómo usarán las fortalezas.');
        if (!receipt) return failure('Envía primero los resultados de la rueda grupal.', 409);
        if (method === 'DELETE') {
          if (!activeFactors.includes(factor) || !strengthIndex(strength)) return failure('Elige un vínculo del equipo.');
          await db.run(`DELETE FROM room_team_cards WHERE session_id = ? AND factor = ? AND strength = ? AND use = ?
            AND EXISTS (SELECT 1 FROM sessions WHERE id = ? AND archived_at IS NULL)
            AND EXISTS (SELECT 1 FROM room_results WHERE session_id = room_team_cards.session_id AND finished_at IS NULL)`, id, factor, strength, use, id);
        } else {
          const { factors: selectedFactors = [factor], strengths: selectedStrengths = [strength] } = selection;
          if (!Array.isArray(selectedFactors) || !selectedFactors.length || selectedFactors.length > activeFactors.length ||
              !selectedFactors.every(name => activeFactors.includes(name)) || !unique(selectedFactors) ||
              !Array.isArray(selectedStrengths) || !selectedStrengths.length || selectedStrengths.length > 24 ||
              !selectedStrengths.every(strengthIndex) || !unique(selectedStrengths)) {
            return failure('Selecciona al menos un factor y una fortaleza del equipo.');
          }
          const roster = await db.all('SELECT response FROM participants WHERE session_id = ?', id);
          const available = new Set(teamStrengths(roster).map(item => item.strength));
          if (!selectedStrengths.every(value => available.has(value))) {
            return failure('Elige fortalezas que aparezcan en los perfiles del equipo.');
          }
          await db.run(`INSERT OR IGNORE INTO room_team_cards (session_id, factor, strength, use)
            SELECT s.id, f.value, k.value, ? FROM sessions s
            CROSS JOIN json_each(?) f CROSS JOIN json_each(?) k
            WHERE s.id = ? AND s.archived_at IS NULL AND s.group_deleted_at IS NULL
              AND EXISTS (SELECT 1 FROM room_results WHERE session_id = s.id AND finished_at IS NULL)`,
            use, JSON.stringify(selectedFactors), JSON.stringify(selectedStrengths), id);
        }
        return reply({ saved: true });
      }

      if (section === 'room-cards' && method === 'PUT' && !coachMode) {
        if (!receipt) return failure('Envía primero los resultados de la rueda grupal.', 409);
        const { cards } = await body();
        const ownStrengths = JSON.parse(personal.response).strengths.slice(0, 5);
        if (!Array.isArray(cards) || cards.length > 100 || !cards.every(card => card && activeFactors.includes(card.factor) &&
            ownStrengths.includes(card.strength) && ['aplicada', 'mejora'].includes(card.use)) ||
            !unique(cards.map(card => JSON.stringify([card.factor, card.strength, card.use])))) {
          return failure('Usa tus propias fortalezas y las áreas vigentes de esta sala.');
        }
        return savedIfOpen(await db.run(`INSERT INTO room_entries (session_id, participant_key, cards)
          SELECT p.session_id, p.participant_key, ? FROM participants p
          JOIN sessions s ON s.id = p.session_id AND s.archived_at IS NULL AND s.group_deleted_at IS NULL
          JOIN room_results r ON r.session_id = p.session_id AND r.finished_at IS NULL
          WHERE p.session_id = ? AND p.participant_key = ?
          ON CONFLICT(session_id, participant_key) DO UPDATE SET cards = excluded.cards`,
          JSON.stringify(cards.map(({ factor, strength, use }) => ({ factor, strength, use }))), id, participantKey));
      }
      return failure('Operación no disponible.', 405);
    }

    if (method === 'GET' && !section) {
      const data = { name: session.name, factors, groupSent: Boolean(receipt), groupDeleted: Boolean(session.group_deleted_at), expectedCount, individualIntake: id === individualIntake };
      if (coachMode) {
        const { participants, legacyIds } = await coachParticipants(db, id);
        data.participants = participants;
        data.archivedAt = session.archived_at;
        data.group = session.group_result ? JSON.parse(session.group_result) : null;
        if (data.group) {
          data.group.scores = fixedGoals(data.group.scores);
          data.group.extra = fixedGoals(data.group.extra);
          data.group.assignments = data.group.assignments.map(row => ({ ...row, person: legacyIds.get(row.person) || row.person }));
        }
      } else if (keyPattern.test(participantKey)) {
        const row = await db.first('SELECT response FROM participants WHERE session_id = ? AND participant_key = ?', id, participantKey);
        data.response = row ? JSON.parse(row.response) : null;
        const control = await db.first('SELECT revision, removed FROM response_revisions WHERE session_id = ? AND participant_key = ?', id, participantKey);
        data.revision = control?.revision || '';
        data.responseRemoved = Boolean(control?.removed);
        if (data.response) {
          data.response.scores = fixedGoals(data.response.scores);
          data.response.strengths = data.response.strengths.slice(0, 5);
          data.response.extra = data.response.extra || [];
        }
      }
      return reply(data);
    }

    if (method === 'PUT' && section === 'participant') {
      if (receipt) {
        const existing = unified && keyPattern.test(participantKey) && await db.first(
          'SELECT response FROM participants WHERE session_id = ? AND participant_key = ?', id, participantKey);
        if (existing) return reply({ saved: true, submittedAt: JSON.parse(existing.response).submittedAt });
        return failure('El equipo ya envió la rueda grupal. Las respuestas de esta ronda están cerradas.', 409);
      }
      if (!keyPattern.test(participantKey)) return failure('Falta el acceso individual.', 403);
      const { name, scores, strengths, contribution, extra = [], revision = '' } = await body();
      const control = await db.first('SELECT revision, removed FROM response_revisions WHERE session_id = ? AND participant_key = ?', id, participantKey);
      if (control?.removed || revision !== (control?.revision || '')) {
        return failure('Tu coach reinició o eliminó esta respuesta. Recarga la página para comenzar de nuevo.', 409);
      }
      if (!textField(name, 100) || !ratings(scores) || !listOf(strengths, 5, strengthIndex) ||
          !unique(strengths) || !optionalText(contribution) || !validExtraScores(extra, factors)) {
        return failure('Revisa las ocho calificaciones y selecciona cinco fortalezas distintas. La meta de cada área es 10.');
      }
      if (unified) {
        const agreed = await db.first(roomFactorQuery, id);
        const names = JSON.parse(agreed.extra);
        if (names.length !== 2 || extra.length !== 2 || extra.some((row, index) => row.name !== names[index])) {
          return failure('Revisa los diez factores compartidos antes de enviar tu calificación.', 409);
        }
        const submittedAt = Date.now();
        const outcome = JSON.stringify({ name: name.trim(), scores, strengths, contribution, extra, submittedAt });
        const allNames = JSON.stringify([...factors, ...names]);
        const [saved] = await db.batch([
          [`INSERT INTO participants (session_id, participant_key, response)
            SELECT s.id, ?, ? FROM sessions s WHERE s.id = ? AND s.archived_at IS NULL AND s.group_deleted_at IS NULL
              AND NOT EXISTS (SELECT 1 FROM room_results WHERE session_id = s.id)
              AND (SELECT COUNT(*) FROM participants WHERE session_id = s.id) < s.expected_count
              AND COALESCE((SELECT revision FROM response_revisions WHERE session_id = s.id AND participant_key = ?), '') = ?
              AND (${roomFactorQuery}) = ?
            ON CONFLICT(session_id, participant_key) DO NOTHING`,
            participantKey, outcome, id, participantKey, revision, id, agreed.extra],
          [saveUnifiedResult, submittedAt, allNames, allNames, id],
        ]);
        if (Number(saved.meta?.changes ?? saved.changes)) return reply({ saved: true, submittedAt });
        const existing = await db.first('SELECT response FROM participants WHERE session_id = ? AND participant_key = ?', id, participantKey);
        if (existing) return reply({ saved: true, submittedAt: JSON.parse(existing.response).submittedAt });
        return failure('La sesión se cerró o ya recibió todas las calificaciones previstas.', 409);
      }
      const submittedAt = Date.now();
      const saved = await db.run(`INSERT INTO participants (session_id, participant_key, response)
        SELECT id, ?, ? FROM sessions WHERE id = ? AND archived_at IS NULL AND group_deleted_at IS NULL
          AND NOT EXISTS (SELECT 1 FROM room_results WHERE session_id = sessions.id)
          AND COALESCE((SELECT revision FROM response_revisions WHERE session_id = sessions.id AND participant_key = ?), '') = ?
        ON CONFLICT(session_id, participant_key) DO UPDATE SET response = excluded.response`,
        participantKey, JSON.stringify({ name: name.trim(), scores, strengths, contribution, submittedAt,
          extra: extra.map(row => ({ ...row, name: row.name.trim() })) }), id, participantKey, revision);
      if (!Number(saved.meta?.changes ?? saved.changes)) return closedSession();
      return reply({ saved: true, submittedAt });
    }

    if (method === 'PUT' && section === 'group') {
      if (unified) return failure('La sesión tiene una sola rueda grupal y su promedio es automático.', 409);
      const { scores, extra, priorities, reflections, assignments } = await body();
      const validExtra = row => row && textField(row.name, 70) && score(row.current) && row.goal === 10;
      const validTarget = target => Number.isInteger(target) && target >= 0 && target < 8 + (Array.isArray(extra) ? extra.length : 0);
      if (!ratings(scores) || !Array.isArray(extra) || extra.length > 2 || !extra.every(validExtra) ||
          !unique([...factors, ...extra.map(row => row.name)].map(value => value.trim().normalize('NFC').toLowerCase())) ||
          !Array.isArray(priorities) || priorities.length > 2 || !priorities.every(validTarget) || !unique(priorities) ||
          !listOf(reflections, 8, optionalText) ||
          !Array.isArray(assignments) || assignments.length > 560 || !assignments.every(row => row &&
            validTarget(row.target) && ['aplicada', 'mejora'].includes(row.use) && keyPattern.test(row.person || '') &&
            strengthIndex(row.strength)) ||
          !unique(assignments.map(row => [row.target, row.use, row.person, row.strength].join(':')))) {
        return failure('Revisa las calificaciones, los factores adicionales y las prioridades.');
      }
      if (assignments.length) {
        const { participants, legacyIds } = await coachParticipants(db, id);
        const byId = new Map(participants.map(person => [person.id, person]));
        const previous = session.group_result ? JSON.parse(session.group_result).assignments : [];
        const hasAssignment = row => previous.some(item =>
          item.target === row.target && item.use === row.use && (legacyIds.get(item.person) || item.person) === row.person && item.strength === row.strength);
        if (!assignments.every(row => byId.get(row.person)?.strengths.includes(row.strength) || hasAssignment(row))) {
          return failure('Actualiza las fortalezas del equipo antes de guardar las tarjetas.');
        }
      }
      return savedIfOpen(await db.run('UPDATE sessions SET group_result = ? WHERE id = ? AND archived_at IS NULL AND group_deleted_at IS NULL',
        JSON.stringify({ scores, extra, priorities, reflections, assignments }), id));
    }
  } catch (error) {
    if (error instanceof SyntaxError || error instanceof RangeError || error instanceof TypeError) {
      return failure('No pudimos leer los datos enviados.');
    }
    throw error;
  }
  return failure('Operación no disponible.', 405);
}

async function adn(request, db, coach, body) {
  const path = new URL(request.url).pathname;
  const route = /^\/api\/adn(?:\/([a-f0-9]{32})(?:\/(advance|strengths|guess))?)?$/.exec(path);
  if (!route) return failure('Código inválido.', 404);
  const [, id, action] = route;
  const method = request.method;
  const key = request.headers.get('X-Participant-Key') || '';
  const missingInvite = () => failure('Abre tu enlace individual de invitación.', 403);
  const phaseChanged = () => failure('La actividad cambió de etapa. Actualiza la página.', 409);
  const saved = () => reply({ saved: true });

  if (!id) {
    if (!coach) return missingInvite();
    if (method === 'GET') return reply({ games: await db.all('SELECT id, name, phase FROM adn_games ORDER BY rowid DESC') });
    if (method !== 'POST') return failure('Operación no disponible.', 405);
    const { name, names } = await body();
    if (!textField(name, 100) || !Array.isArray(names) || names.length < 2 || names.length > 50 ||
        !names.every(person => textField(person, 100)) || !unique(names.map(canonical))) {
      return failure('Escribe el nombre del equipo y registra entre 2 y 50 nombres distintos.');
    }
    const gameId = token();
    await db.batch([
      ['INSERT INTO adn_games (id, name, phase) VALUES (?, ?, ?)', gameId, name.trim(), 'collect'],
      ...names.map(person => ['INSERT INTO adn_people (game, id, name, secret) VALUES (?, ?, ?, ?)',
        gameId, token(), person.trim(), token()]),
    ]);
    return reply({ id: gameId }, 201);
  }

  if (!coach && !keyPattern.test(key)) return missingInvite();
  const game = await db.first('SELECT id, name, phase FROM adn_games WHERE id = ?', id);
  if (!game) return failure('Actividad no encontrada.', 404);
  const people = await db.all('SELECT id, name, secret, strengths, guesses FROM adn_people WHERE game = ? ORDER BY rowid', id);
  const me = coach ? null : people.find(person => person.secret === key);
  if (!coach && !me) return missingInvite();
  const submitted = people.filter(person => person.strengths !== null).length;
  const finished = people.filter(person => person.guesses !== null).length;
  const total = people.length;

  if (coach && method === 'DELETE' && !action) {
    await db.batch([
      ['DELETE FROM adn_people WHERE game = ?', id],
      ['DELETE FROM adn_games WHERE id = ?', id],
    ]);
    return saved();
  }

  if (coach && method === 'POST' && action === 'advance') {
    const next = game.phase === 'collect' && submitted === total ? 'play' :
      game.phase === 'play' && finished === total ? 'reveal' : null;
    if (!next) return failure('Espera a que todos terminen.');
    const changed = await db.first('UPDATE adn_games SET phase = ? WHERE id = ? AND phase = ? RETURNING id',
      next, id, game.phase);
    return changed ? saved() : phaseChanged();
  }

  if (!coach && method === 'POST' && action === 'strengths') {
    if (game.phase !== 'collect') return phaseChanged();
    const { values } = await body();
    if (!listOf(values, 5, strengthIndex) || !unique(values)) return failure('Elige cinco fortalezas distintas.');
    const strengths = JSON.stringify(values);
    const changed = await db.first(`UPDATE adn_people SET strengths = ? WHERE game = ? AND id = ?
      AND (strengths IS NULL OR strengths = ?) AND EXISTS (SELECT 1 FROM adn_games WHERE id = ? AND phase = 'collect') RETURNING id`,
    strengths, id, me.id, strengths, id);
    return changed ? saved() : failure('La selección ya se guardó o la actividad cambió de etapa.', 409);
  }

  if (!coach && method === 'POST' && action === 'guess') {
    if (game.phase !== 'play') return phaseChanged();
    const { values } = await body();
    const others = people.filter(person => person.id !== me.id);
    const cards = await Promise.all(others.map(person => adnCard(id, person.secret)));
    const ids = new Set(others.map(person => person.id));
    if (!values || typeof values !== 'object' || Array.isArray(values) || Object.keys(values).length !== others.length ||
        !cards.every(card => Object.hasOwn(values, card) && ids.has(values[card])) || !unique(Object.values(values))) {
      return failure('Asocia cada tarjeta con un nombre distinto.');
    }
    const points = 100 * others.filter((person, index) => values[cards[index]] === person.id).length;
    const result = JSON.stringify({ points });
    const changed = await db.first(`UPDATE adn_people SET guesses = ? WHERE game = ? AND id = ?
      AND (guesses IS NULL OR guesses = ?) AND EXISTS (SELECT 1 FROM adn_games WHERE id = ? AND phase = 'play') RETURNING id`,
    result, id, me.id, result, id);
    return changed ? saved() : failure('Las respuestas ya se guardaron o la actividad cambió de etapa.', 409);
  }

  if (method !== 'GET' || action) return failure('Operación no disponible.', 405);
  const data = { game, submitted, finished, total };
  if (coach) {
    data.people = people.map(person => ({ name: person.name, invite: person.secret,
      submitted: person.strengths !== null, finished: person.guesses !== null }));
  } else {
    data.me = { submitted: me.strengths !== null, finished: me.guesses !== null };
    if (game.phase === 'play' && !me.guesses) {
      const others = people.filter(person => person.id !== me.id);
      data.names = others.map(person => ({ id: person.id, name: person.name })).sort((a, b) => a.name.localeCompare(b.name, 'es'));
      data.cards = (await Promise.all(others.map(async person => ({
        id: await adnCard(id, person.secret), values: JSON.parse(person.strengths),
      })))).sort((a, b) => a.id.localeCompare(b.id));
    }
  }
  if (game.phase === 'reveal') {
    data.results = people.map(person => ({
      name: person.name, values: JSON.parse(person.strengths), points: JSON.parse(person.guesses).points,
    })).sort((a, b) => b.points - a.points);
  }
  return reply(data);
}

async function adnCard(game, secret) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('card:' + game + ':' + secret));
  return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('');
}
