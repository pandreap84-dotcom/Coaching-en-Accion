import { ingresoApi, ingresoDestino } from './vida-ingreso-api.js';
import { coachAuth, hasCoachSession } from './coach-auth.js';
import { discCounts, discEdition } from './public/disc-model.js';
import { strengths } from './public/strengths.js';
import { treeOrder, treeLimits } from './public/arbol-model.js';
import { selectionApi } from './seleccion-api.js';
import { lifeGoalsApi } from './vida-metas-api.js';
import { reinvencionHandler } from './reinvencion-api.js';
import { teamsApi, teamsLinkSession, teamsLogrosSnapshot } from './teams-api.js';
import { logrosApi } from './logros-api.js';
import { procesosApi } from './procesos-api.js';
import { albumSuenosApi } from './album-suenos-api.js';

const discCode = value => typeof value === 'string' ? value.replace(/[-\s]/g, '').toLowerCase() : '';
const discCodePattern = /^[a-f0-9]{16}$/;
const retosCode = value => /^ret[a-f0-9]{16}$/.test(discCode(value)) ? discCode(value).slice(3) : '';
const logrosCode = value => /^log[a-f0-9]{16}$/.test(discCode(value)) ? discCode(value).slice(3) : '';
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
const fiveStrengths = values => listOf(values, 5, strengthIndex) && unique(values);
const matrixKeys = ['keep', 'change', 'achieve', 'avoid'];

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
    const { development: _personalPlan, ...response } = JSON.parse(row.response);
    return { ...response, scores: fixedGoals(response.scores), strengths: response.strengths.slice(0, 5), id, order: index + 1 };
  }));
  return { participants, legacyIds: new Map(rows.map((row, index) => [row.participant_key, participants[index].id])) };
}
const token = () => crypto.randomUUID().replaceAll('-', '');
const reply = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
const failure = (message, status = 400) => reply({ error: message }, status);
const archiveFileId = /^[a-z0-9][a-z0-9-]{2,79}$/;
const archiveBytes = text => {
  const binary = atob(text);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
  return bytes;
};
const archiveHex = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
  byte => byte.toString(16).padStart(2, '0')).join('');
const archiveDisposition = name => {
  const fallback = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9._-]/g, '_') || 'archivo';
  const encoded = encodeURIComponent(name).replace(/['()*]/g, character => '%' + character.charCodeAt(0).toString(16).toUpperCase());
  return `attachment; filename="${fallback}"; filename*=UTF-8''${encoded}`;
};

async function coachArchiveApi(url, db, method) {
  if (method !== 'GET') return failure('Operación no disponible.', 405);
  const path = url.pathname;
  if (path === '/api/coach-archive') {
    const documents = await db.all(`SELECT id, collection, doc_key AS docKey, title, summary, kind, fidelity,
      sort_order AS sortOrder FROM coach_archive_documents ORDER BY sort_order, id`);
    const files = await db.all(`SELECT id, document_id AS documentId, file_name AS fileName, mime_type AS mimeType,
      size_bytes AS sizeBytes, sha256, sort_order AS sortOrder FROM coach_archive_files ORDER BY document_id, sort_order, id`);
    const byDocument = new Map(documents.map(document => [document.id, { ...document, files: [] }]));
    for (const file of files) byDocument.get(file.documentId)?.files.push(file);
    return reply({
      collection: documents[0]?.collection || 'discamus_recuperacion',
      documents: documents.map(({ collection, ...document }) => ({ ...document, files: document ? byDocument.get(document.id).files : [] })),
    });
  }
  const fileMatch = path.match(/^\/api\/coach-archive\/file\/([a-z0-9-]{3,80})$/);
  if (fileMatch) {
    const file = await db.first(`SELECT id, file_name AS fileName, mime_type AS mimeType, size_bytes AS sizeBytes, sha256
      FROM coach_archive_files WHERE id = ?`, fileMatch[1]);
    if (!file) return failure('No encontramos ese archivo del archivo privado.', 404);
    const chunks = await db.all('SELECT body_base64 FROM coach_archive_file_chunks WHERE file_id = ? ORDER BY chunk_index', file.id);
    if (!chunks.length) return failure('El archivo no tiene contenido disponible.', 404);
    let bytes;
    try { bytes = archiveBytes(chunks.map(chunk => chunk.body_base64).join('')); }
    catch { return failure('No se pudo leer el archivo solicitado.', 500); }
    if (bytes.length !== file.sizeBytes || (await archiveHex(bytes)) !== file.sha256) {
      return failure('El archivo no supera la verificación de integridad.', 500);
    }
    return new Response(bytes, {
      status: 200,
      headers: {
        'Content-Type': file.mimeType || 'application/octet-stream',
        'Content-Length': String(bytes.length),
        'Content-Disposition': archiveDisposition(file.fileName),
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  }
  const detailMatch = path.match(/^\/api\/coach-archive\/([A-Za-z0-9._-]{1,80})$/);
  if (detailMatch) {
    const document = await db.first(`SELECT id, collection, doc_key AS docKey, title, summary, kind, fidelity,
      preview_markdown AS previewMarkdown, sort_order AS sortOrder FROM coach_archive_documents WHERE id = ? OR doc_key = ?`,
    detailMatch[1], detailMatch[1]);
    if (!document) return failure('No encontramos ese documento del archivo privado.', 404);
    document.files = await db.all(`SELECT id, file_name AS fileName, mime_type AS mimeType, size_bytes AS sizeBytes,
      sha256, sort_order AS sortOrder FROM coach_archive_files WHERE document_id = ? ORDER BY sort_order, id`, document.id);
    return reply(document);
  }
  return failure('La dirección solicitada no existe.', 404);
}
const closedSession = () => failure('Esta sesión se cerró. Pide a tu coach el código de la ronda vigente.', 410);
const savedIfOpen = result => Number(result.meta?.changes ?? result.changes) ? reply({ saved: true }) : closedSession();

const individualIntake = '00000000000000000000000000000000';

const teamInvitations = (db, code) => db.all(
  'SELECT id FROM sessions WHERE coach_owned = 1 AND archived_at IS NULL AND id <> ? AND id >= ? AND id < ? LIMIT 2',
  individualIntake, code, code + 'g');
const challengeInvitation = (db, code) => db.first(`SELECT c.session_id AS id FROM team_challenges c
  JOIN sessions s ON s.id = c.session_id AND s.coach_owned = 1
  WHERE c.access_code = ? AND s.archived_at IS NULL AND s.group_deleted_at IS NULL`, code);
const reinvencionInvitation = (db, code) => db.first(`SELECT r.session_id AS id FROM reinvencion_rounds r
  JOIN sessions s ON s.id = r.session_id AND s.coach_owned = 1
  WHERE r.access_code = ? AND r.enabled = 1 AND r.archived = 0
    AND s.archived_at IS NULL AND s.group_deleted_at IS NULL`, code);
// Etapas del panel del coach reconstruidas: no se recuperaron las etiquetas originales.
const coachStages = {
  vida: [
    { id: 'acercamiento', label: '1. Acercamiento', tools: ['inscripcion-vida', 'prediagnostico-vida'] },
    { id: 'diagnostico', label: '2. Diagnóstico', tools: ['rueda-vida', 'dafo-vida', 'arbol', 'disc'] },
    { id: 'retos', label: '3. Retos', tools: [] },
    { id: 'reinvencion', label: '4. Reinvención', tools: ['metas-vida'] },
    { id: 'logros', label: '5. Logros', tools: [] },
    { id: 'informe', label: '6. Informe final', tools: ['procesos'] },
  ],
  equipos: [
    { id: 'equipos-gestion', label: 'Organización por equipos', tools: ['equipos'] },
    { id: 'diagnostico', label: 'Diagnóstico del equipo', tools: ['rueda', 'diagnostico', 'adn'] },
    { id: 'retos', label: 'Retos y Reinvención', tools: ['retos', 'reinvencion'] },
    { id: 'logros', label: 'Logros y cierre', tools: ['logros'] },
  ],
  ejecutivo: [
    { id: 'comunicacion', label: 'Comunicación y regulación emocional', tools: ['comunicacion-ejecutiva'] },
    { id: 'liderazgo', label: 'Conversaciones de liderazgo', tools: ['sesion-ejecutiva'] },
  ],
};
const discInvitation = (db, code) => db.first(`SELECT s.id AS submitted, i.result_deleted_at AS deletedAt FROM disc_invitations i
  LEFT JOIN disc_submissions s ON s.id = i.id WHERE i.code = ?`, code);
const selectionCandidateInvitation = (db, code) => Promise.resolve()
  .then(() => db.first('SELECT code FROM selection_candidates WHERE code = ?', code))
  .catch(err => (/no such table/i.test(String(err?.message || err || '')) ? null : Promise.reject(err)));
const cleanOptionalLink = (db, sql, ...args) => Promise.resolve()
  .then(() => db.run(sql, ...args))
  .catch(err => (/no such table/i.test(String(err?.message || err || '')) ? null : Promise.reject(err)));
const diagnosisInvitation = (db, code) => db.first('SELECT id, name FROM diagnosis_sessions WHERE code = ?', code);
const adnInvitation = (db, code) => db.first('SELECT id FROM adn_games WHERE team_key = ?', code);
const roomBallots = `SELECT json_group_array(json_array(participant_key, ballot)) AS ballots
  FROM (SELECT participant_key, ballot FROM room_entries WHERE session_id = ? AND ballot IS NOT NULL ORDER BY participant_key)`;
const roomRoster = `SELECT json_group_array(participant_key) AS roster
  FROM (SELECT participant_key FROM participants WHERE session_id = ? ORDER BY participant_key)`;
const roomFactorQuery = "SELECT COALESCE((SELECT extra_factors FROM rooms WHERE session_id = ?), '[]') AS extra";

function ballotComplete(ballot, extraFactors) {
  return ballot && ballot.extra.length === extraFactors.length && listOf(ballot.scores, 8, score) &&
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

const roomStrengthCount = 'SELECT COUNT(*) FROM room_strength_profiles WHERE session_id = s.id';
const roomStrengthProfile = 'SELECT name, strengths FROM room_strength_profiles WHERE session_id = ? AND participant_key = ?';
const strengthsPending = () => failure('La calificación se habilita cuando todos los integrantes guardan sus cinco fortalezas.', 409);
const remainingSelf = "SELECT COUNT(*) FROM participants WHERE session_id = ? AND COALESCE(json_array_length(response, '$.selfScores'), 0) <> ?";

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
  if (url.pathname === '/api/individual-send' && request.method === 'PUT') {
    return failure('Usa el código o enlace de una sesión habilitada por tu coach.', 403);
  }
  const path = url.pathname === '/api/individual-status' && request.method === 'GET' ? '/api/sessions/' + individualIntake : url.pathname;
  const method = request.method;
  const lifeTool = Object.values(lifeTools).find(tool =>
    ['', '-access', '-progress', '-submit'].some(suffix => path === tool.path + suffix));
  async function body() {
    const raw = await request.text();
    if (raw.length > (path.endsWith('/room-retos') ? 410000 : lifeTool === lifeTools.tree ? 120000 : 40000)) throw new RangeError();
    return JSON.parse(raw);
  }

  try {
    if (path === '/api/session-entry') {
      if (method !== 'POST') return failure('Operación no disponible.', 405);
      const origin = request.headers.get('Origin');
      if (origin && origin !== url.origin) return failure('Solicitud no válida.', 403);
      const { code } = await body() ?? {};
      return await ingresoDestino(db, code) ?? await resolveSessionEntry(db, code);
    }
    if (path === '/api/album-suenos-access') {
      const origin = request.headers.get('Origin');
      if (origin && origin !== url.origin) return failure('Solicitud no válida.', 403);
      return await albumSuenosApi({ request, url, method, db, coach: false });
    }
    if (path === '/api/album-suenos' || path === '/api/album-suenos/') {
      const origin = request.headers.get('Origin');
      if (method !== 'GET' && origin && origin !== url.origin) return failure('Solicitud no válida.', 403);
      const participantRequest = Boolean(url.searchParams.get('codigo') || request.headers.get('X-Participant-Key'));
      if (participantRequest) return await albumSuenosApi({ request, url, method, db, coach: false });
      if (!(await hasCoachSession(request, db, settings))) return denyCoach();
      return await albumSuenosApi({ request, url, method, db, coach: true });
    }
    if (path === '/api/life-intake' || path.startsWith('/api/life-intake/')) {
      return await ingresoApi(request, db, settings, () => hasCoachSession(request, db, settings));
    }
    if (path === '/api/coach-auth') return await coachAuth(request, db, settings, body);
    if (path === '/api/coach-archive' || path.startsWith('/api/coach-archive/')) {
      if (!(await hasCoachSession(request, db, settings))) return denyCoach();
      return await coachArchiveApi(url, db, method);
    }
    if (path === '/api/coach-teams' || path.startsWith('/api/coach-teams/')) {
      if (!(await hasCoachSession(request, db, settings))) return denyCoach();
      return await teamsApi({ request, url, method, db });
    }
    if (path === '/api/coach-processes' || path.startsWith('/api/coach-processes/')) {
      if (!(await hasCoachSession(request, db, settings))) return denyCoach();
      return await procesosApi({ request, url, method, db, teamHelpers: { teamsLinkSession, teamsLogrosSnapshot } });
    }
    if (path === '/api/logros-access' || path === '/api/logros-form') {
      return await logrosApi({ request, url, method, db, coach: false });
    }
    if (path === '/api/coach-logros' || path.startsWith('/api/coach-logros/')) {
      if (!(await hasCoachSession(request, db, settings))) return denyCoach();
      return await logrosApi({ request, url, method, db, coach: true, teamHelpers: { teamsLinkSession, teamsLogrosSnapshot } });
    }
    if (path === '/api/coach-practice' && method === 'GET') {
      return await hasCoachSession(request, db, settings) ? reply({ allowed: true }) : denyCoach();
    }
    if (lifeTool) {
      const origin = request.headers.get('Origin');
      if (method !== 'GET' && origin && origin !== url.origin) return failure('Solicitud no válida.', 403);
      if (path === lifeTool.path && !(await hasCoachSession(request, db, settings))) return denyCoach();
      return await lifeSession(url, method, db, body, lifeTool);
    }
    if (['/api/disc', '/api/disc-access'].includes(path) && method === 'POST') {
      const origin = request.headers.get('Origin');
      if (origin && origin !== url.origin) return failure('Solicitud no válida.', 403);
      const { code: rawCode, name, answers, edition } = await body();
      const code = discCode(rawCode);
      if (!discCodePattern.test(code)) return failure('Escribe el código de 16 caracteres que te compartió tu coach.');

      if (path === '/api/disc-access') {
        const invitation = await discInvitation(db, code);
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

    const diagnosisRoute = path === '/api/diagnosis' || path === '/api/diagnosis-access';
    const discInbox = path === '/api/disc-inbox';
    const discInvitations = path === '/api/disc-invitations';
    const coachRequest = path === '/api/diagnosis' || discInbox || discInvitations || ['/api/coach', '/api/inbox', '/api/group-inbox', '/api/sessions'].includes(path) ||
      request.headers.get('X-Coach-Mode') === '1' || /\/(?:group|claim|archive|restart|response-admin|delete-group-result|delete-session)$/.test(path);
    const origin = request.headers.get('Origin');
    if (coachRequest && method !== 'GET' && origin && origin !== url.origin) {
      return failure('Solicitud del coach no válida.', 403);
    }
    const owner = coachRequest && await hasCoachSession(request, db, settings);
    if (path === '/api/selection' || path.startsWith('/api/selection/')) {
      return await selectionApi(request, db, { coach: await hasCoachSession(request, db, settings) });
    }
    if (path === '/api/life-goals') {
      return await lifeGoalsApi(request, db, { coach: await hasCoachSession(request, db, settings) });
    }
    if (path === '/api/adn-access' && method === 'POST') {
      if (origin && origin !== url.origin) return failure('Solicitud no válida.', 403);
      const { code: raw } = await body() ?? {};
      const code = typeof raw === 'string' ? raw.replace(/[-\s]/g, '').toLowerCase() : '';
      if (!keyPattern.test(code)) return failure('Ingresa el código de ADN que te compartió tu coach.');
      const game = await adnInvitation(db, code);
      return game ? reply({ id: game.id }) : failure('No encontramos una actividad con ese código.', 404);
    }
    if (path === '/api/adn' || path.startsWith('/api/adn/')) {
      const coach = request.headers.get('X-Coach-Mode') === '1';
      if (coach && !owner) return denyCoach();
      return await adn(request, db, coach, body);
    }

    if (diagnosisRoute) {
      if (path === '/api/diagnosis' && !owner) return denyCoach();
      if (method !== 'GET' && origin && origin !== url.origin) return failure('Solicitud no válida.', 403);
      return await diagnosis(request, db, body);
    }

    if (discInvitations) {
      if (!owner) return denyCoach();
      if (method === 'DELETE') {
        const code = discCode(url.searchParams.get('codigo'));
        if (!discCodePattern.test(code)) return failure('No encontramos ese código.', 404);
        const invitation = await db.first('SELECT id FROM disc_invitations WHERE code = ?', code);
        if (invitation) {
          await db.batch([
            ['DELETE FROM disc_invitations WHERE id = ?', invitation.id],
            ['DELETE FROM disc_teams WHERE invitation_id = ? AND NOT EXISTS (SELECT 1 FROM disc_submissions WHERE id = ?)', invitation.id, invitation.id],
          ]);
          await cleanOptionalLink(db, 'DELETE FROM process_session_links WHERE tool_key = ? AND session_id = ?', 'disc', invitation.id);
        }
        return reply({ deleted: true });
      }
      if (method === 'POST') {
        const id = token();
        const code = token().slice(0, 16);
        const createdAt = Date.now();
        const raw = await request.text();
        if (raw.length > 40000) throw new RangeError();
        const team = (raw ? JSON.parse(raw).team : '') ?? '';
        if (typeof team !== 'string' || team.length > 100) return failure('Escribe un nombre de equipo de hasta 100 caracteres.');
        const cleanTeam = team.trim();
        const statements = [['INSERT INTO disc_invitations (id, code, created_at) VALUES (?, ?, ?)', id, code, createdAt]];
        if (cleanTeam) statements.push(['INSERT INTO disc_teams (invitation_id, team) VALUES (?, ?)', id, cleanTeam]);
        await db.batch(statements);
        return reply({ code, team: cleanTeam, createdAt, submittedAt: null }, 201);
      }
      if (method === 'GET') {
        const invitations = await db.all(`SELECT i.code, i.created_at AS createdAt, s.submitted_at AS submittedAt, i.result_deleted_at AS deletedAt, t.team
          FROM disc_invitations i LEFT JOIN disc_submissions s ON s.id = i.id LEFT JOIN disc_teams t ON t.invitation_id = i.id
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
          ['DELETE FROM disc_teams WHERE invitation_id = ? AND NOT EXISTS (SELECT 1 FROM disc_invitations WHERE id = ?)', id, id],
        ]);
        if (!Number(deleted.meta?.changes ?? deleted.changes)) return failure('No encontramos esa evaluación.', 404);
        return reply({ deleted: true });
      }
      if (method === 'DELETE') {
      let id = url.searchParams.get('sesion') || '';
      let payload = null;
      try { payload = await body(); } catch { payload = null; }
      if (!id && payload?.id) id = String(payload.id).trim();
      if (payload && payload.confirm !== undefined && payload.confirm !== 'ELIMINAR') {
        return failure('Escribe ELIMINAR para confirmar el borrado.');
      }
      if (!url.searchParams.get('sesion') && payload?.confirm !== 'ELIMINAR') {
        return failure('Escribe ELIMINAR para confirmar el borrado.');
      }
      if (!keyPattern.test(id)) return failure('No encontramos esa sesión.', 404);
      const deleted = await db.run(`DELETE FROM ${table} WHERE id = ?`, id);
      if (!Number(deleted.meta?.changes ?? deleted.changes)) return failure('No encontramos esa sesión.', 404);
      if (tool.toolKey) {
        await cleanOptionalLink(db, 'DELETE FROM process_session_links WHERE tool_key = ? AND session_id = ?', tool.toolKey, id);
      }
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
      const records = await db.all(`SELECT s.id, s.name, s.submitted_at AS submittedAt, t.team
        FROM disc_submissions s LEFT JOIN disc_teams t ON t.invitation_id = s.id ORDER BY s.submitted_at DESC, s.id DESC`);
      return reply({ records });
    }

    if (path === '/api/retos-access' && method === 'GET') {
      const code = retosCode(url.searchParams.get('codigo'));
      if (!code) return failure('Ingresa el código de Retos que empieza por RET.');
      const result = await challengeInvitation(db, code) || await reinvencionInvitation(db, code);
      if (!result) return failure('Ese código de Retos no está disponible. Revisa el código con tu coach.', 404);
      return reply({ id: result.id });
    }

    if (path === '/api/join' && method === 'GET') {
      const code = (url.searchParams.get('codigo') || '').replace(/[-\s]/g, '').toLowerCase();
      if (!/^[a-f0-9]{16}$/.test(code)) return failure('Escribe el código de 16 caracteres que compartió tu coach.');
      const matches = await teamInvitations(db, code);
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
        json_extract(r.payload, '$.method') AS method,
        json_extract(r.analysis, '$.dialogueAt') AS dialogueAt, c.step AS challengeStep, c.access_code AS challengeCode
        FROM room_results r JOIN sessions s ON s.id = r.session_id
        LEFT JOIN team_challenges c ON c.session_id = r.session_id
        WHERE s.coach_owned = 1 ORDER BY r.sent_at DESC`);
      return reply({ rooms });
    }

    if (path === '/api/coach' && method === 'GET') {
      if (!owner) return denyCoach();
      const sessions = await db.all(`SELECT s.id, s.name, s.archived_at AS archivedAt, COUNT(p.participant_key) AS responses
        FROM sessions s LEFT JOIN participants p ON p.session_id = s.id
        WHERE s.coach_owned = 1 AND s.id <> ? GROUP BY s.id, s.name, s.archived_at ORDER BY s.rowid DESC`, individualIntake);
      return reply({ sessions, stages: coachStages });
    }

    if (path === '/api/sessions' && method === 'POST') {
      if (!owner) return denyCoach();
      const { name, factors, expectedCount, teamId } = await body();
      if (!textField(name, 100) || !listOf(factors, 8, value => textField(value, 70)) ||
          !unique(factors.map(value => value.trim().normalize('NFC').toLowerCase()))) {
        return failure('Escribe el nombre del equipo y ocho áreas distintas.');
      }
      if (!validTeamSize(expectedCount)) return failure('Indica cuántas personas van a calificar, entre 1 y 100.');
      const id = token();
      await db.run('INSERT INTO sessions (id, coach_key, name, factors, coach_owned, expected_count) VALUES (?, ?, ?, ?, 1, ?)',
        id, token(), name.trim(), JSON.stringify(factors.map(value => value.trim())), expectedCount);
      if (teamId) await teamsLinkSession(db, teamId, 'rueda', id);
      return reply({ id }, 201);
    }

    const match = path.match(/^\/api\/sessions\/([a-f0-9]{32})(?:\/(participant|group|claim|room|room-strengths|room-ballot|room-factors|room-self|room-dialogue|room-cards|room-team-cards|room-send|room-analysis|room-retos|room-reinvencion|archive|restart|response-admin|delete-group-result|delete-session))?$/);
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
    if (section === 'room-reinvencion') {
      return await reinvencionHandler({ request, url, method, db, session, coach: coachMode });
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
        ['DELETE FROM team_challenges WHERE session_id = ? AND EXISTS (SELECT 1 FROM sessions WHERE id = ? AND group_deleted_at IS NOT NULL)', id, id],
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
        ['DELETE FROM team_challenges WHERE session_id = ?', id],
        ['DELETE FROM room_results WHERE session_id = ?', id],
        ['DELETE FROM response_revisions WHERE session_id = ?', id],
        ['DELETE FROM room_factor_descriptions WHERE session_id = ?', id],
        ['DELETE FROM room_strength_profiles WHERE session_id = ?', id],
        ['DELETE FROM rooms WHERE session_id = ?', id],
        ['DELETE FROM participants WHERE session_id = ?', id],
        ['DELETE FROM reinvencion_notes WHERE session_id = ?', id],
        ['DELETE FROM reinvencion_own WHERE session_id = ?', id],
        ['DELETE FROM reinvencion_rounds WHERE session_id = ?', id],
        ['UPDATE sessions SET previous_id = NULL WHERE previous_id = ?', id],
        ['DELETE FROM sessions WHERE id = ?', id],
      ]);
      await cleanOptionalLink(db, 'DELETE FROM team_session_links WHERE tool = ? AND session_id = ?', 'rueda', id);
      await cleanOptionalLink(db, "DELETE FROM process_session_links WHERE tool_key IN ('rueda', 'retos', 'reinvencion') AND session_id = ?", id);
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
        ['DELETE FROM challenge_cards WHERE session_id = ? AND participant_key = ?', id, participant],
        ['DELETE FROM challenge_commitments WHERE session_id = ? AND participant_key = ?', id, participant],
        ['DELETE FROM challenge_matrix_notes WHERE session_id = ? AND participant_key = ?', id, participant],
        ['UPDATE team_challenges SET work_member_key = NULL WHERE session_id = ? AND step = 3 AND work_member_key = ?', id, participant],
        ['UPDATE team_challenges SET focus_member_key = NULL WHERE session_id = ? AND step = 1 AND focus_member_key = ?', id, participant],
        ['DELETE FROM participants WHERE session_id = ? AND participant_key = ?', id, participant],
        ['DELETE FROM room_strength_profiles WHERE session_id = ? AND participant_key = ?', id, participant],
        [`UPDATE sessions SET group_result = json_set(group_result, '$.assignments', json(
          (SELECT json_group_array(json(value)) FROM json_each(group_result, '$.assignments')
            WHERE json_extract(value, '$.person') NOT IN (?, ?))))
          WHERE id = ? AND group_result IS NOT NULL`, response, participant, id],
      ]);
      return reply({ saved: true });
    }

    if (session.archived_at && (!coachMode || method !== 'GET')) {
      const key = request.headers.get('X-Participant-Key') || '';
      const canRead = method === 'GET' && (!section || ['room', 'room-retos'].includes(section)) && keyPattern.test(key) &&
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

    if (section === 'room-retos') {
      if (method !== 'GET' && origin && origin !== url.origin) return failure('Solicitud no válida.', 403);
      return teamChallenges(request, db, body, session, receipt, coachMode, participantKey);
    }
    if (section === 'room-strengths') {
      if (!unified || coachMode || method !== 'PUT') return failure('Operación no disponible.', 405);
      if (origin && origin !== url.origin) return failure('Solicitud no válida.', 403);
      if (!keyPattern.test(participantKey)) return failure('Ingresa a la sesión para guardar tus fortalezas.', 403);
      const { name, strengths, revision = '' } = await body();
      if (!textField(name, 100) || !fiveStrengths(strengths)) return failure('Escribe tu nombre y selecciona cinco fortalezas distintas.');
      const profile = { name: name.trim(), strengths };
      const saved = await db.run(`INSERT INTO room_strength_profiles (session_id, participant_key, name, strengths)
        SELECT s.id, ?, ?, ? FROM sessions s
        WHERE s.id = ? AND s.archived_at IS NULL AND s.group_deleted_at IS NULL
          AND NOT EXISTS (SELECT 1 FROM room_results WHERE session_id = s.id)
          AND (${roomStrengthCount}) < s.expected_count
          AND COALESCE((SELECT revision FROM response_revisions WHERE session_id = s.id AND participant_key = ?), '') = ?
          AND NOT EXISTS (SELECT 1 FROM response_revisions WHERE session_id = s.id AND participant_key = ? AND removed = 1)
        ON CONFLICT(session_id, participant_key) DO NOTHING`,
        participantKey, profile.name, JSON.stringify(strengths), id, participantKey, revision, participantKey);
      if (Number(saved.meta?.changes ?? saved.changes)) return reply({ profile });
      const existing = await db.first(roomStrengthProfile, id, participantKey);
      if (existing) return reply({ profile: { name: existing.name, strengths: JSON.parse(existing.strengths) } });
      return failure('La sesión está cerrada o ya se registraron todos los integrantes previstos.', 409);
    }
    if (section?.startsWith('room')) {
      const personal = !coachMode && keyPattern.test(participantKey) ? await db.first(
        'SELECT response FROM participants WHERE session_id = ? AND participant_key = ?', id, participantKey) : null;
      if (!coachMode && !personal && !(unified && keyPattern.test(participantKey) &&
          ['room', 'room-factors'].includes(section))) return failure('Completa tu rueda individual para entrar a la sala.', 403);

      const settings = await db.first(`SELECT r.extra_factors, d.descriptions FROM rooms r
        LEFT JOIN room_factor_descriptions d ON d.session_id = r.session_id WHERE r.session_id = ?`, id);
      const extraFactors = settings ? JSON.parse(settings.extra_factors) : [];
      const activeFactors = receipt?.factors || [...factors, ...extraFactors];
      const lockedBallot = receipt && ['room', 'room-ballot'].includes(section) && method !== 'GET';
      if (lockedBallot) return failure('Los resultados grupales ya fueron enviados. Continúen con el análisis.', 409);
      if (receipt?.finishedAt && method !== 'GET') return failure('La sesión ya se finalizó. Sus resultados están disponibles para consulta.', 409);
      if (unified && ['room-ballot', 'room-send'].includes(section)) {
        return failure('El promedio se guarda automáticamente al recibir todas las calificaciones.', 409);
      }
      if (section === 'room-factors' && method === 'PUT') {
        const { names, descriptions } = await body();
        if (!validNames(names, factors) || (descriptions !== undefined && !listOf(descriptions, names.length,
            value => typeof value === 'string' && value.length <= 180))) {
          return failure('Puedes agregar hasta dos factores distintos de los ocho iniciales.');
        }
        const agreed = JSON.stringify(names.map(name => name.trim()));
        const notes = JSON.stringify((descriptions || names.map(() => '')).map(value => value.trim()));
        if (unified && !(await db.first(`SELECT 1 FROM sessions s WHERE s.id = ?
          AND (${roomStrengthCount}) >= s.expected_count
          AND (? = 1 OR EXISTS (SELECT 1 FROM room_strength_profiles WHERE session_id = s.id AND participant_key = ?))`,
          id, Number(coachMode), participantKey))) return strengthsPending();
        await db.batch([
          [`INSERT INTO rooms (session_id, extra_factors)
            SELECT s.id, ? FROM sessions s WHERE s.id = ? AND s.archived_at IS NULL AND s.group_deleted_at IS NULL
              AND NOT EXISTS (SELECT 1 FROM room_results WHERE session_id = s.id)
              AND (s.expected_count IS NULL OR ((${roomStrengthCount}) >= s.expected_count
                AND (? = 1 OR EXISTS (SELECT 1 FROM room_strength_profiles WHERE session_id = s.id AND participant_key = ?))))
            ON CONFLICT(session_id) DO NOTHING`, agreed, id, Number(coachMode), participantKey],
          [`INSERT INTO room_factor_descriptions (session_id, descriptions)
            SELECT r.session_id, ? FROM rooms r JOIN sessions s ON s.id = r.session_id
            WHERE r.session_id = ? AND r.extra_factors = ? AND s.archived_at IS NULL AND s.group_deleted_at IS NULL
              AND NOT EXISTS (SELECT 1 FROM room_results WHERE session_id = s.id)
            ON CONFLICT(session_id) DO NOTHING`, notes, id, agreed],
        ]);
        const current = await db.first(roomFactorQuery, id);
        return current.extra === agreed && await db.first('SELECT 1 FROM rooms WHERE session_id = ?', id) ? reply({ saved: true }) :
          failure('Otro integrante ya guardó los factores. Revisa los nombres de la rueda compartida.', 409);
      }
      if (section === 'room-self' && method === 'PUT' && !coachMode) {
        const { scores } = await body();
        if (!receipt || (receipt.dialogueAt && (unified || JSON.parse(personal.response).selfScores))) return failure('La autoevaluación se realiza después del promedio grupal.', 409);
        if (!listOf(scores, receipt.factors.length, score)) return failure('Califica tu propio aporte en todos los factores de esta sesión.');
        const result = await db.run(`UPDATE participants SET response = json_set(response, '$.selfScores', json(?))
          WHERE session_id = ? AND participant_key = ? AND EXISTS (SELECT 1 FROM room_results r
            WHERE r.session_id = participants.session_id AND r.finished_at IS NULL
              AND (? = 0 OR json_extract(r.analysis, '$.dialogueAt') IS NULL))
            AND EXISTS (SELECT 1 FROM sessions s WHERE s.id = participants.session_id AND s.archived_at IS NULL AND s.group_deleted_at IS NULL)`,
          JSON.stringify(scores), id, participantKey, Number(unified));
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
            reflections: receipt.reflections, dialogueAt: Date.now() }), id, version, Number(unified), id, receipt.factors.length);
        return Number(completed.meta?.changes ?? completed.changes) ? reply({ saved: true }) :
          failure('Para continuar, comprueben que todos guardaron la autoevaluación y actualicen la sala.', 409);
      }
      if (section === 'room' && method === 'GET') {
        const [entries, roster, agreed, challenges, registered, strengthTotal] = await Promise.all([
          db.all('SELECT participant_key, ballot, cards FROM room_entries WHERE session_id = ?', id),
          db.all('SELECT participant_key, response FROM participants WHERE session_id = ? ORDER BY rowid', id),
          db.all('SELECT factor, strength, use FROM room_team_cards WHERE session_id = ?', id),
          receipt?.dialogueAt ? db.first('SELECT step FROM team_challenges WHERE session_id = ?', id) : null,
          unified && coachMode ? db.all('SELECT participant_key, name FROM room_strength_profiles WHERE session_id = ? ORDER BY rowid', id) : [],
          unified ? db.first('SELECT COUNT(*) AS total FROM room_strength_profiles WHERE session_id = ?', id) : null,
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
        const summary = receipt?.summary || resultSummary(activeFactors, unified || !coachMode ? [] : ballots);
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
        const selfCount = roster.filter(row => listOf(JSON.parse(row.response).selfScores, activeFactors.length, score)).length;
        const people = coachMode ? await Promise.all(roster.map(async row => {
          const response = JSON.parse(row.response);
          const ballot = entries.find(entry => entry.participant_key === row.participant_key)?.ballot;
          return { id: await responseId(id, row.participant_key), name: response.name,
            submitted: unified || Boolean(ballot), selfReady: listOf(response.selfScores, activeFactors.length, score) };
        })) : undefined;
        if (unified && people) {
          const rated = new Set(roster.map(row => row.participant_key));
          for (const person of registered) {
            if (!rated.has(person.participant_key)) people.push({ name: person.name, submitted: false, selfReady: false });
          }
        }
        const personalNumber = profile ? await db.first('SELECT number FROM retos_roster WHERE session_id = ? AND member_key = ?', id, participantKey) : null;
        const attendance = { participantNumber: personalNumber?.number ?? null, challengesStarted: Boolean(challenges), people, selfScores: profile?.selfScores ?? null, selfCount, selfExpected: roster.length,
          factorsReady: Boolean(settings || receipt), extraDescriptions: settings?.descriptions ? JSON.parse(settings.descriptions) : [] };
        if (unified) {
          return reply({ factors: activeFactors, summary, responseCount: roster.length,
            readyCount: roster.length, participantCount: expectedCount, receipt, expectedCount,
            ...attendance, strengthCount: strengthTotal.total, strengthsReady: Boolean(receipt) || strengthTotal.total >= expectedCount,
            ownReady: Boolean(profile), archived: Boolean(session.archived_at), groupDeleted: Boolean(session.group_deleted_at),
            teamStrengths: teamStrengths(roster), teamCards: agreed, cards, discussions: [],
            own: own ? { ballot: null, cards: JSON.parse(own.cards) } : null });
        }
        const readyCount = ballots.filter(ballot => ballotComplete(ballot, extraFactors)).length;
        return reply({ ...attendance, factors: activeFactors, summary, responseCount: receipt?.responseCount ?? ballots.length, readyCount, receipt, archived: Boolean(session.archived_at), groupDeleted: Boolean(session.group_deleted_at),
          ownReady: Boolean(own?.ballot && ballotComplete(JSON.parse(own.ballot), extraFactors)), proposals: [...proposals.values()], cards,
          teamStrengths: teamStrengths(roster), participantCount: roster.length,
          teamCards: agreed.filter(card => activeFactors.includes(card.factor)),
          discussions: coachMode ? Array.from({ length: 6 }, (_, index) => ballots.map(ballot => ballot.reflections[index]).filter(Boolean)) : [],
          own: own ? { ballot: null, cards: JSON.parse(own.cards) } : null });
      }

      if (section === 'room-ballot' && method === 'PUT' && !coachMode) {
        const { scores, extra, proposals, reflections } = await body();
        if (!listOf(scores, 8, score) || !validExtraScores(extra, factors) ||
            !validNames(proposals, factors) || !listOf(reflections, 6, optionalText)) {
          return failure('Completa la calificación de cada factor de la sesión.');
        }
        if (!settings || extra.length !== extraFactors.length || extra.some((row, index) => row.name !== extraFactors[index])) {
          return failure('Revisa los factores compartidos antes de calificar.', 409);
        }
        const ballot = JSON.stringify({ scores, extra, proposals, reflections });
        const saved = await db.run(`INSERT INTO room_entries (session_id, participant_key, ballot)
          SELECT p.session_id, p.participant_key, ? FROM participants p JOIN sessions s ON s.id = p.session_id
          WHERE p.session_id = ? AND p.participant_key = ? AND s.archived_at IS NULL AND s.group_deleted_at IS NULL
            AND NOT EXISTS (SELECT 1 FROM room_results WHERE session_id = s.id)
            AND EXISTS (SELECT 1 FROM rooms WHERE session_id = s.id AND extra_factors = ?)
          ON CONFLICT(session_id, participant_key) DO UPDATE SET ballot = excluded.ballot
          WHERE room_entries.ballot IS NULL OR room_entries.ballot = excluded.ballot`,
          ballot, id, participantKey, JSON.stringify(extraFactors));
        if (Number(saved.meta?.changes ?? saved.changes)) return reply({ saved: true });
        return failure('La calificación ya se registró o la actividad cambió de etapa.', 409);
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
        if (!settings || !memberKeys.length) {
          return failure('El equipo debe confirmar los factores y enviar al menos un perfil individual.', 409);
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
        if (!unified && id !== individualIntake) {
          const entries = await db.all('SELECT participant_key, ballot FROM room_entries WHERE session_id = ? AND ballot IS NOT NULL', id);
          const byId = new Map(entries.map(row => [legacyIds.get(row.participant_key), JSON.parse(row.ballot)]));
          for (const person of participants) person.teamBallot = byId.get(person.id);
        }
        data.archivedAt = session.archived_at;
        if (receipt?.dialogueAt && !session.archived_at) {
          const challenge = await db.first('SELECT access_code FROM team_challenges WHERE session_id = ?', id);
          data.challengeCode = challenge?.access_code ?? null;
        }
        data.group = session.group_result ? JSON.parse(session.group_result) : null;
        if (data.group) {
          data.group.scores = fixedGoals(data.group.scores);
          data.group.extra = fixedGoals(data.group.extra);
          data.group.assignments = data.group.assignments.map(row => ({ ...row, person: legacyIds.get(row.person) || row.person }));
        }
      } else if (keyPattern.test(participantKey)) {
        const row = await db.first('SELECT response FROM participants WHERE session_id = ? AND participant_key = ?', id, participantKey);
        data.response = row ? JSON.parse(row.response) : null;
        if (unified && !row) {
          const profile = await db.first(roomStrengthProfile, id, participantKey);
          data.strengthProfile = profile ? { name: profile.name, strengths: JSON.parse(profile.strengths) } : null;
        }
        const control = await db.first('SELECT revision, removed FROM response_revisions WHERE session_id = ? AND participant_key = ?', id, participantKey);
        data.revision = control?.revision || '';
        if (row && id !== individualIntake) {
          const member = await db.first('SELECT number FROM retos_roster WHERE session_id = ? AND member_key = ?', id, participantKey);
          data.participantNumber = member?.number ?? null;
        }
        data.responseRemoved = Boolean(control?.removed);
        if (data.response) {
          data.response.scores = fixedGoals(data.response.scores);
          data.response.strengths = data.response.strengths.slice(0, 5);
          data.response.extra = data.response.extra || [];
          if (unified) {
            delete data.response.scores;
            delete data.response.extra;
          }
        }
      }
      return reply(data);
    }

    if (method === 'PUT' && section === 'participant') {
      if (id === individualIntake) return failure('Usa una invitación nueva de tu coach.', 403);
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
        const profile = await db.first(`SELECT r.name, r.strengths FROM room_strength_profiles r JOIN sessions s ON s.id = r.session_id
          WHERE s.id = ? AND r.participant_key = ? AND (${roomStrengthCount}) >= s.expected_count`, id, participantKey);
        if (!profile) return strengthsPending();
        const agreed = await db.first(roomFactorQuery, id);
        const names = JSON.parse(agreed.extra);
        if (extra.length !== names.length || extra.some((row, index) => row.name !== names[index])) {
          return failure('Revisa los factores compartidos antes de enviar tu calificación.', 409);
        }
        const submittedAt = Date.now();
        const outcome = JSON.stringify({ name: profile.name, scores, strengths: JSON.parse(profile.strengths), contribution, extra, submittedAt });
        const allNames = JSON.stringify([...factors, ...names]);
        const [saved] = await db.batch([
          [`INSERT INTO participants (session_id, participant_key, response)
            SELECT s.id, ?, ? FROM sessions s WHERE s.id = ? AND s.archived_at IS NULL AND s.group_deleted_at IS NULL
              AND NOT EXISTS (SELECT 1 FROM room_results WHERE session_id = s.id)
              AND (SELECT COUNT(*) FROM participants WHERE session_id = s.id) < s.expected_count
              AND (${roomStrengthCount}) >= s.expected_count
              AND EXISTS (SELECT 1 FROM room_strength_profiles WHERE session_id = s.id AND participant_key = ?)
              AND COALESCE((SELECT revision FROM response_revisions WHERE session_id = s.id AND participant_key = ?), '') = ?
              AND EXISTS (SELECT 1 FROM rooms WHERE session_id = s.id AND extra_factors = ?)
            ON CONFLICT(session_id, participant_key) DO NOTHING`,
            participantKey, outcome, id, participantKey, participantKey, revision, agreed.extra],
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

const lifeSessionCodePattern = /^[a-f0-9]{24}$/;

function treePayload(input) {
  if (!input || typeof input !== 'object' || !input.notes || typeof input.notes !== 'object') return null;
  const clean = (value, limit) => typeof value === 'string' && value.length <= limit ? value.trim().normalize('NFC') : null;
  const focus = clean(input.focus, treeLimits.focus);
  const insight = clean(input.insight, treeLimits.reflection);
  const step = clean(input.step, treeLimits.reflection);
  if ([focus, insight, step].includes(null) || (input.strength !== '' && !strengths.includes(input.strength))) return null;
  const notes = {};
  const seen = new Set();
  for (const key of treeOrder) {
    const entries = input.notes[key];
    if (!Array.isArray(entries) || entries.length > treeLimits.perPart) return null;
    notes[key] = [];
    for (const item of entries) {
      if (typeof item?.id !== 'string' || !/^[0-9]{1,9}$/.test(item.id) || seen.has(item.id)) return null;
      const text = clean(item.text, treeLimits.note);
      if (!text) return null;
      seen.add(item.id);
      notes[key].push({ id: item.id, text });
    }
  }
  const { strength, experience, goal } = input;
  if (experience !== '' && (!strength || ![...notes.fruits, ...notes.leaves].some(note => note.id === experience))) return null;
  if (goal !== '' && (!strength || !notes.branches.some(note => note.id === goal))) return null;
  return { focus, insight, step, notes, strength, experience, goal };
}

function lifeWheelPayload(input) {
  if (!input || !listOf(input.scores, 8, value => value === null || score(value)) ||
      (input.focus !== null && !(Number.isInteger(input.focus) && input.focus >= 0 && input.focus < 8)) ||
      !optionalText(input.reason) || !optionalText(input.step) || !optionalText(input.review)) return null;
  return {
    scores: input.scores, focus: input.focus, reason: input.reason.trim(),
    step: input.step.trim(), review: input.review.trim(),
  };
}

function lifeDafoPayload(input) {
  if (!input || typeof input.topic !== 'string' || input.topic.length > 200 || !Array.isArray(input.cards) ||
      input.cards.length > 80 || !input.picked || !input.plan) return null;
  const cards = [];
  const byId = new Map();
  for (const card of input.cards) {
    if (!card || !Number.isSafeInteger(card.id) || card.id < 1 || byId.has(card.id) ||
        !['F', 'D', 'O', 'A'].includes(card.kind) || !textField(card.text, 180)) return null;
    const cleanCard = { id: card.id, kind: card.kind, text: card.text.trim() };
    cards.push(cleanCard);
    byId.set(card.id, cleanCard);
  }
  const { own, outside } = input.picked;
  if (own !== null && !['F', 'D'].includes(byId.get(own)?.kind)) return null;
  if (outside !== null && !['O', 'A'].includes(byId.get(outside)?.kind)) return null;
  const { action, owner, date, evidence } = input.plan;
  if (typeof action !== 'string' || action.length > 500 || typeof owner !== 'string' || owner.length > 100 ||
      typeof evidence !== 'string' || evidence.length > 500 || typeof date !== 'string') return null;
  if (date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
    const parsed = new Date(date + 'T12:00:00Z');
    if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) return null;
  }
  return {
    topic: input.topic.trim(), cards, picked: { own, outside },
    plan: { action: action.trim(), owner: owner.trim(), date, evidence: evidence.trim() },
  };
}

const executivePlanFields = {
  competence: 60, date: 10, baseline: 400, behavior: 400, evidence: 400, owner: 100,
  startLevel: 1, goalLevel: 1, followLevel: 1, keepDoing: 400, improve: 400,
};
const executiveLeadershipFields = {
  sessionDate: 10, situation: 450, behavior: 450, response: 450, goal: 450, rehearsal: 450,
  adjustment: 450, practice: 450, baseline: 160, target: 160, evidence: 450,
  checkIn: 10, reviewDate: 10, outcome: 450,
};

function sessionFields(input, limits, dates) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const entries = [];
  for (const [name, limit] of Object.entries(limits)) {
    const value = input[name] ?? '';
    if (typeof value !== 'string' || value.length > limit) return null;
    if (value && dates.includes(name)) {
      const time = new Date(value + 'T12:00:00Z');
      if (!Number.isFinite(time.getTime()) || time.toISOString().slice(0, 10) !== value) return null;
    }
    entries.push([name, value.trim()]);
  }
  return Object.fromEntries(entries);
}

function executiveCommunicationPayload(input) {
  if (!input || !listOf(input.disc, 15, row => listOf(row, 4, value => value === null ||
      Number.isInteger(value) && value >= 1 && value <= 4) && unique(row.filter(value => value !== null))) ||
      !listOf(input.erq, 10, value => value === null || Number.isInteger(value) && value >= 1 && value <= 7) ||
      typeof input.published !== 'boolean' || !Number.isInteger(input.discIndex) || input.discIndex < 0 ||
      input.discIndex >= 15 || !Number.isInteger(input.erqIndex) || input.erqIndex < 0 || input.erqIndex >= 10) return null;
  const plan = sessionFields(input.plan, executivePlanFields, ['date']);
  if (!plan || ['startLevel', 'goalLevel', 'followLevel'].some(name => plan[name] && !/^[1-4]$/.test(plan[name]))) return null;
  return { disc: input.disc, erq: input.erq, published: input.published, discIndex: input.discIndex,
    erqIndex: input.erqIndex, plan };
}

const lifeTools = {
  communication: {
    toolKey: 'comunicacion-ejecutiva',
    path: '/api/executive-communication', table: 'executive_communication_sessions', entry: '/comunicacion-ejecutiva',
    stages: ['disc', 'erq', 'results', 'plan', 'closing'], clean: executiveCommunicationPayload, shareDraft: true,
    complete: payload => payload.disc.every(row => row.every(Boolean)) && payload.erq.every(Boolean),
    invalid: 'Revisa las respuestas y el plan antes de guardar.',
    incomplete: 'Escribe tu nombre y responde todos los bloques de Comunicación y Regulación emocional.',
  },
  leadership: {
    toolKey: 'sesion-ejecutiva',
    path: '/api/executive-leadership', table: 'executive_leadership_sessions', entry: '/sesion-ejecutiva',
    stages: ['conversation', 'rehearsal', 'plan', 'closing'], shareDraft: true,
    clean: input => sessionFields(input, executiveLeadershipFields, ['sessionDate', 'checkIn', 'reviewDate']),
    complete: payload => Boolean(payload.situation),
    invalid: 'Revisa los datos de la conversación antes de guardar.',
    incomplete: 'Escribe tu nombre y describe la conversación antes de enviar.',
  },
  tree: {
    toolKey: 'arbol',
    path: '/api/life-tree', table: 'life_tree_sessions', entry: '/arbol-de-la-vida', stages: [...treeOrder, 'closing'], clean: treePayload, shareDraft: true,
    complete: payload => Object.values(payload.notes).some(list => list.length) || payload.strength || payload.insight || payload.step,
    invalid: 'Revisa las respuestas del árbol antes de guardar.',
    incomplete: 'Escribe tu nombre y añade una nota, una fortaleza o una reflexión antes de finalizar.',
  },
  wheel: {
    toolKey: 'rueda-vida',
    path: '/api/life-wheel', table: 'life_wheel_sessions', entry: '/rueda-de-la-vida', stages: ['rating', 'focus', 'closing'], clean: lifeWheelPayload,
    complete: payload => payload.scores.every(score) && payload.focus !== null && payload.step && payload.review,
    invalid: 'Revisa las respuestas de la rueda antes de guardar.',
    incomplete: 'Completa los ocho puntajes, el área prioritaria, el primer paso y cómo lo revisarás.',
  },
  dafo: {
    toolKey: 'dafo-vida',
    path: '/api/life-dafo', table: 'life_dafo_sessions', entry: '/dafo-de-la-vida',
    stages: ['tema', 'matriz', 'cruce', 'acuerdo', 'closing'], clean: lifeDafoPayload,
    complete: payload => payload.topic && payload.picked.own !== null &&
      payload.picked.outside !== null && payload.plan.action,
    invalid: 'Revisa el tema, las tarjetas y el acuerdo antes de guardar.',
    incomplete: 'Para enviar el DAFO, escribe tu nombre y el tema, cruza dos tarjetas y define el primer paso.',
  },
};

async function resolveSessionEntry(db, rawCode) {
  const code = discCode(rawCode);
  const unavailable = () => failure('No encontramos una sesión activa con ese código. Revísalo o pide el enlace a tu coach.', 404);
  const ambiguous = () => failure('El código coincide con más de una sesión. Pide a tu coach el enlace directo.', 409);
  if (/^(?:alb|ano)[a-f0-9]{16}$/.test(code)) {
    const album = await db.first(`SELECT a.id, y.year FROM album_suenos_albums a
      LEFT JOIN album_suenos_years y ON y.album_id = a.id AND y.year_code = ?
      WHERE a.access_code = ? OR y.year_code = ?`, code, code, code);
    if (!album) return unavailable();
    return reply({ destination: '/album-de-los-suenos?codigo=' + encodeURIComponent(code) });
  }
  const logros = logrosCode(code);
  if (logros) {
    const active = await db.first('SELECT id FROM logros_sessions WHERE access_code = ? AND enabled = 1 AND archived = 0', logros);
    if (!active) return unavailable();
    const formatted = 'LOG-' + logros.toUpperCase().match(/.{1,4}/g).join('-');
    return reply({ destination: '/logros-del-equipo?codigo=' + encodeURIComponent(formatted) });
  }
  const challenge = retosCode(code);
  if (challenge) {
    if (await challengeInvitation(db, challenge)) return reply({ destination: '/retos-del-equipo?codigo=ret' + challenge });
    if (await reinvencionInvitation(db, challenge)) return reply({ destination: '/reinvencion-del-equipo?codigo=ret' + challenge });
    return unavailable();
  }
  if (keyPattern.test(code)) {
    const game = await adnInvitation(db, code);
    return game ? reply({ destination: '/coaching-de-equipos?adn=' + game.id + '#equipo=' + code }) : unavailable();
  }
  if (lifeSessionCodePattern.test(code)) {
    const tools = Object.values(lifeTools);
    const query = tools.map(({ entry, table }) =>
      `SELECT '${entry}' AS destination FROM ${table} WHERE code = ?`).join(' UNION ALL ');
    const candidates = await db.all(query, ...tools.map(() => code));
    if (candidates.length > 1) return ambiguous();
    return candidates.length ? reply({ destination: candidates[0].destination + '?codigo=' + code }) : unavailable();
  }
  if (discCodePattern.test(code)) {
    const [teams, disc, diagnosis, selection] = await Promise.all([
      teamInvitations(db, code), discInvitation(db, code), diagnosisInvitation(db, code), selectionCandidateInvitation(db, code),
    ]);
    const candidates = teams.map(({ id }) => '/rueda-de-equipos?sesion=' + id + '#sala');
    if (disc && !disc.submitted && !disc.deletedAt) candidates.push('/test-disc#codigo=' + code);
    if (diagnosis) candidates.push('/diagnostico-individual?codigo=' + code);
    if (selection) candidates.push('/seleccion-disc?codigo=' + code);
    if (candidates.length > 1) return ambiguous();
    if (candidates.length === 1) return reply({ destination: candidates[0] });
    return disc ? failure('Esta invitación ya se usó. Pide un código nuevo a tu coach.', 409) : unavailable();
  }
  return failure('Escribe el código completo que te compartió tu coach.');
}

const lifeSessions = `SELECT id, label, participant AS name, created_at AS createdAt, updated_at AS updatedAt,
  submitted_at AS submittedAt, CASE WHEN submitted_at IS NOT NULL THEN 'closing' ELSE stage END AS stage,
  revision`;

async function lifeSession(url, method, db, body, tool) {
  const { table, path, stages } = tool;
  if (url.pathname === path) {
    if (method === 'POST') {
      const { label } = await body() ?? {};
      if (!textField(label, treeLimits.name)) return failure('Escribe un nombre para la sesión.');
      const id = token();
      const code = token().slice(0, 24);
      await db.run(`INSERT INTO ${table} (id, code, label, created_at) VALUES (?, ?, ?, ?)`,
        id, code, label.trim(), Date.now());
      return reply({ id, code }, 201);
    }
    if (method === 'DELETE') {
      let id = url.searchParams.get('sesion') || '';
      let payload = null;
      try { payload = await body(); } catch { payload = null; }
      if (!id && payload?.id) id = String(payload.id).trim();
      if (payload && payload.confirm !== undefined && payload.confirm !== 'ELIMINAR') {
        return failure('Escribe ELIMINAR para confirmar el borrado.');
      }
      if (!url.searchParams.get('sesion') && payload?.confirm !== 'ELIMINAR') {
        return failure('Escribe ELIMINAR para confirmar el borrado.');
      }
      if (!keyPattern.test(id)) return failure('No encontramos esa sesión.', 404);
      const deleted = await db.run(`DELETE FROM ${table} WHERE id = ?`, id);
      if (!Number(deleted.meta?.changes ?? deleted.changes)) return failure('No encontramos esa sesión.', 404);
      if (tool.toolKey) {
        await cleanOptionalLink(db, 'DELETE FROM process_session_links WHERE tool_key = ? AND session_id = ?', tool.toolKey, id);
      }
      return reply({ deleted: true });
    }
    if (method !== 'GET') return failure('Operación no disponible.', 405);
    const id = url.searchParams.get('respuesta');
    if (id !== null) {
      if (!keyPattern.test(id)) return failure('No encontramos esa sesión.', 404);
      const record = await db.first(lifeSessions + `, payload FROM ${table} WHERE id = ?`, id);
      if (!record) return failure('No encontramos esa sesión.', 404);
      const canViewPayload = tool.shareDraft || record.submittedAt !== null;
      return reply({ ...record, payload: canViewPayload && record.payload ? JSON.parse(record.payload) : null });
    }
    const sessions = await db.all(lifeSessions + `, code FROM ${table} ORDER BY created_at DESC, id DESC`);
    return reply({ sessions });
  }

  const action = url.pathname.slice(path.length + 1);
  if (method !== (action === 'progress' ? 'PUT' : 'POST')) return failure('Operación no disponible.', 405);
  const { code: rawCode, key, name, payload, stage, revision } = await body() ?? {};
  const code = discCode(rawCode);
  if (!lifeSessionCodePattern.test(code)) return failure('Ingresa el código de 24 caracteres que te compartió tu coach.');
  if (typeof key !== 'string' || !keyPattern.test(key)) return failure('Vuelve a abrir el enlace para iniciar la sesión.');

  if (action === 'access') {
    await db.run(`UPDATE ${table} SET participant_key = ?, updated_at = ?
      WHERE code = ? AND participant_key IS NULL AND submitted_at IS NULL`, key, Date.now(), code);
  }
  const row = await db.first(`SELECT participant_key AS participantKey, participant AS name, payload,
    stage, revision, submitted_at AS submittedAt FROM ${table} WHERE code = ?`, code);
  if (!row) return failure('No encontramos esa invitación. Revisa tu código.', 404);
  if (row.participantKey !== key) {
    return failure(row.submittedAt !== null ? 'Esta invitación ya se finalizó.' :
      'Esta invitación ya se abrió en otro navegador. Usa el navegador donde comenzaste o pide un nuevo enlace a tu coach.', 409);
  }
  if (action === 'access') {
    return reply({ name: row.name ?? '', payload: row.payload ? JSON.parse(row.payload) : null,
      stage: row.stage, revision: row.revision, submittedAt: row.submittedAt });
  }

  const final = action === 'submit';
  const cleaned = tool.clean(payload);
  if (!cleaned || typeof name !== 'string' || name.length > treeLimits.name ||
      !Number.isSafeInteger(revision) || revision < 0 || !stages.includes(stage)) {
    return failure(tool.invalid);
  }
  const participant = name.trim().normalize('NFC');
  if (final && (!participant || !tool.complete(cleaned))) return failure(tool.incomplete);
  const nextStage = final ? 'closing' : stage;
  const encoded = JSON.stringify(cleaned);
  const timestamp = Date.now();
  const saved = await db.first(`UPDATE ${table}
    SET participant = ?, payload = ?, stage = ?, updated_at = ?, submitted_at = ?, revision = revision + 1
    WHERE code = ? AND participant_key = ? AND revision = ? AND submitted_at IS NULL
    RETURNING revision, submitted_at AS submittedAt`, participant, encoded, nextStage, timestamp, final ? timestamp : null,
  code, key, revision);
  if (saved) return reply(saved);

  const latest = await db.first(`SELECT participant AS name, payload, stage, revision, submitted_at AS submittedAt
    FROM ${table} WHERE code = ? AND participant_key = ?`, code, key);
  if (latest && latest.revision === revision + 1 && latest.name === participant &&
      latest.payload === encoded && latest.stage === nextStage && (latest.submittedAt !== null) === final) {
    return reply({ revision: latest.revision, submittedAt: latest.submittedAt });
  }
  return failure(latest?.submittedAt ? 'La sesión ya se finalizó. Abre nuevamente el enlace para ver el resultado.' :
    'Esta sesión cambió en otra pestaña. Vuelve a abrir el enlace antes de continuar.', 409);
}

async function diagnosis(request, db, body) {
  const url = new URL(request.url);
  if (url.pathname === '/api/diagnosis') {
    if (request.method === 'GET') {
      const sessions = await db.all('SELECT id, code, name, created_at AS createdAt FROM diagnosis_sessions ORDER BY created_at DESC');
      const responses = await db.all(`SELECT session_id AS sessionId, name, answers, strengths, submitted_at AS submittedAt
        FROM diagnosis_responses ORDER BY submitted_at DESC`);
      return reply({ sessions, responses: responses.map(row => ({
        ...row, answers: JSON.parse(row.answers), strengths: JSON.parse(row.strengths),
      })) });
    }
    if (request.method === 'POST') {
      const { name, teamId } = await body();
      if (!textField(name, 100)) return failure('Escribe el nombre del equipo.');
      const id = token();
      const code = token().slice(0, 16);
      await db.run('INSERT INTO diagnosis_sessions VALUES (?, ?, ?, ?)', id, code, name.trim(), Date.now());
      if (teamId) await teamsLinkSession(db, teamId, 'diagnostico', id);
      return reply({ id, code }, 201);
    }
    if (request.method === 'DELETE') {
      const id = url.searchParams.get('sesion') || '';
      if (!keyPattern.test(id)) return failure('No encontramos esa sesión de diagnóstico.', 404);
      await db.batch([
        ['DELETE FROM diagnosis_responses WHERE session_id = ?', id],
        ['DELETE FROM diagnosis_sessions WHERE id = ?', id],
      ]);
      await cleanOptionalLink(db, 'DELETE FROM team_session_links WHERE tool = ? AND session_id = ?', 'diagnostico', id);
      await cleanOptionalLink(db, 'DELETE FROM process_session_links WHERE tool_key = ? AND session_id = ?', 'diagnostico', id);
      return reply({ deleted: true });
    }
    return failure('Operación no disponible.', 405);
  }

  if (!['GET', 'POST'].includes(request.method)) return failure('Operación no disponible.', 405);
  const code = discCode(url.searchParams.get('codigo'));
  if (!discCodePattern.test(code)) return failure('Escribe el código de 16 caracteres que te compartió tu coach.');
  const session = await diagnosisInvitation(db, code);
  if (!session) return failure('No encontramos una sesión con ese código.', 404);
  if (request.method === 'GET') return reply({ name: session.name });
  const { participantKey, name, answers, strengths } = await body();
  if (typeof participantKey !== 'string' || !keyPattern.test(participantKey) || !textField(name, 100) ||
      !listOf(answers, 14, value => Number.isInteger(value) && value >= 0 && value <= 3)) {
    return failure('Escribe tu nombre y completa el diagnóstico.');
  }
  if (!fiveStrengths(strengths)) return failure('Selecciona cinco fortalezas distintas.');
  const cleanName = name.trim().normalize('NFC');
  const values = JSON.stringify(answers);
  const profile = JSON.stringify(strengths);
  const saved = await db.first(`INSERT INTO diagnosis_responses (session_id, participant_key, name, answers, submitted_at, strengths)
    SELECT id, ?, ?, ?, ?, ? FROM diagnosis_sessions WHERE id = ?
    ON CONFLICT(session_id, participant_key) DO UPDATE SET strengths = excluded.strengths
    WHERE diagnosis_responses.strengths IS NULL AND diagnosis_responses.name = excluded.name
      AND diagnosis_responses.answers = excluded.answers RETURNING name`,
  participantKey, cleanName, values, Date.now(), profile, session.id);
  if (saved) return reply({ saved: true });
  const existing = await db.first(`SELECT r.name, r.answers, r.strengths FROM diagnosis_sessions s
    LEFT JOIN diagnosis_responses r ON r.session_id = s.id AND r.participant_key = ? WHERE s.id = ?`, participantKey, session.id);
  if (!existing) return failure('No encontramos una sesión con ese código.', 404);
  return existing.name === cleanName && existing.answers === values && existing.strengths === profile ? reply({ saved: true }) :
    failure('Ya enviaste tu diagnóstico para esta sesión.', 409);
}

async function adn(request, db, coach, body) {
  const path = new URL(request.url).pathname;
  const route = /^\/api\/adn(?:\/([a-f0-9]{32})(?:\/(advance|strengths|guess))?)?$/.exec(path);
  if (!route) return failure('Código inválido.', 404);
  const [, id, action] = route;
  const method = request.method;
  const key = request.headers.get('X-Participant-Key') || '';
  const teamKey = request.headers.get('X-Team-Key') || '';
  const missingInvite = () => failure('Abre el enlace que te compartió tu coach.', 403);
  const phaseChanged = () => failure('La actividad cambió de etapa. Actualiza la página.', 409);
  const saved = () => reply({ saved: true });

  if (!id) {
    if (!coach) return missingInvite();
    if (method === 'GET') return reply({ games: await db.all('SELECT id, name, phase FROM adn_games ORDER BY rowid DESC') });
    if (method !== 'POST') return failure('Operación no disponible.', 405);
    const { name, count, teamId } = await body();
    if (!textField(name, 100) || !Number.isInteger(count) || count < 2 || count > 50) {
      return failure('Escribe el nombre del equipo e indica entre 2 y 50 participantes.');
    }
    const gameId = token();
    await db.run('INSERT INTO adn_games (id, name, phase, team_key, team_size) VALUES (?, ?, ?, ?, ?)',
      gameId, name.trim(), 'collect', token(), count);
    if (teamId) await teamsLinkSession(db, teamId, 'adn', gameId);
    return reply({ id: gameId }, 201);
  }

  if (!coach && !keyPattern.test(key)) return missingInvite();
  const record = await db.first('SELECT id, name, phase, team_key, team_size FROM adn_games WHERE id = ?', id);
  if (!record) return failure('Actividad no encontrada.', 404);
  const { team_key: invite, team_size: size, ...game } = record;
  const shared = Boolean(invite && invite === teamKey);
  if (!coach && invite && !shared) return missingInvite();
  const people = await db.all('SELECT id, name, secret, strengths, guesses FROM adn_people WHERE game = ? ORDER BY rowid', id);
  const me = coach ? null : people.find(person => person.secret === key);
  if (!coach && !me && !shared) return missingInvite();
  const submitted = people.filter(person => person.strengths !== null).length;
  const finished = people.filter(person => person.guesses !== null).length;
  const total = size ?? people.length;

  if (shared && !coach && !me) {
    if (method === 'GET' && !action) return reply({ game, submitted, finished, total, canJoin: game.phase === 'collect' && submitted < total });
    if (method !== 'POST' || action !== 'strengths') return failure('Registra tus fortalezas para participar.', 403);
    if (game.phase !== 'collect') return phaseChanged();
    const { name, values } = await body();
    if (!textField(name, 100)) return failure('Escribe tu nombre.');
    if (!listOf(values, 5, strengthIndex) || !unique(values)) return failure('Elige cinco fortalezas distintas.');
    const strengths = JSON.stringify(values);
    const nameKey = canonical(name);
    const joined = await db.first(`INSERT INTO adn_people (game, id, name, secret, strengths, name_key)
      SELECT g.id, ?, ?, ?, ?, ? FROM adn_games g WHERE g.id = ? AND g.phase = 'collect'
        AND (SELECT COUNT(*) FROM adn_people p WHERE p.game = g.id) < g.team_size
        AND NOT EXISTS (SELECT 1 FROM adn_people p WHERE p.game = g.id AND (p.secret = ? OR p.name_key = ?))
      RETURNING id`, token(), name.trim().normalize('NFC'), key, strengths, nameKey, id, key, nameKey);
    if (joined) return saved();
    const existing = await db.first('SELECT name_key, strengths FROM adn_people WHERE game = ? AND secret = ?', id, key);
    if (existing?.name_key === nameKey && existing.strengths === strengths) return saved();
    const taken = await db.first('SELECT id FROM adn_people WHERE game = ? AND name_key = ?', id, nameKey);
    if (taken && !existing) return failure('Ese nombre ya está registrado. Si tienes un homónimo, agrega tu segundo apellido.');
    return failure('No hay cupos disponibles o el registro ya cerró.', 409);
  }

  if (coach && method === 'DELETE' && !action) {
    await db.batch([
      ['DELETE FROM adn_people WHERE game = ?', id],
      ['DELETE FROM adn_games WHERE id = ?', id],
    ]);
    await cleanOptionalLink(db, 'DELETE FROM team_session_links WHERE tool = ? AND session_id = ?', 'adn', id);
    await cleanOptionalLink(db, 'DELETE FROM process_session_links WHERE tool_key = ? AND session_id = ?', 'adn', id);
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
    data.invite = invite;
    data.people = people.map(person => ({ name: person.name, ...(invite ? {} : { invite: person.secret }),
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

const fearCardCount = 6;
// The extra area stores contributions from members who could not reserve a card.
const fearOpenContribution = fearCardCount;
const activeRetosMembers = `SELECT n.member_key FROM retos_roster n WHERE n.session_id = ?
  AND (EXISTS (SELECT 1 FROM participants p WHERE p.session_id = n.session_id AND p.participant_key = n.member_key)
    OR EXISTS (SELECT 1 FROM challenge_guests g WHERE g.session_id = n.session_id AND g.participant_key = n.member_key))`;

const fearReservationLimits = `
  SELECT (size + ${fearCardCount} - 1) / ${fearCardCount} AS per_topic,
    (${fearCardCount} + size - 1) / size AS per_member
  FROM (SELECT MAX(COUNT(*), 1) AS size FROM active_members)`;

async function teamChallenges(request, db, body, session, receipt, coach, browserKey) {
  const id = session.id;
  if (!receipt?.dialogueAt && !(coach && request.method === 'GET')) {
    return failure('Primero concluyan el diálogo de la Rueda de Equipos.', 409);
  }
  const row = await db.first('SELECT round, step, focus, reason, action, matrix, goal, access_code, focus_member_key, work_member_key, chosen_proposal FROM team_challenges WHERE session_id = ?', id);
  const { access_code: accessCode, focus_member_key: focusMemberKey, work_member_key: workMemberKey, chosen_proposal: chosenProposal, ...planFields } = row || {};
  const plan = row && planFields;
  const submittedCode = request.headers.get('X-Retos-Code');
  let invitation = Boolean(!coach && accessCode && submittedCode && retosCode(submittedCode) === accessCode &&
    !session.archived_at && !session.group_deleted_at);
  if (!coach && !invitation && submittedCode && !session.archived_at && !session.group_deleted_at) {
    const reinventionCode = retosCode(submittedCode);
    if (reinventionCode) {
      invitation = Boolean(await db.first(`SELECT 1 FROM reinvencion_rounds
        WHERE session_id = ? AND access_code = ? AND enabled = 1 AND archived = 0`, id, reinventionCode));
    }
  }
  if (!coach && (!keyPattern.test(browserKey) || (submittedCode && !invitation))) {
    return failure('Ingresa con el código de Retos de tu equipo.', 403);
  }
  const roster = await db.all(`SELECT p.participant_key, json_extract(p.response, '$.name') AS name,
      json_extract(p.response, '$.strengths') AS strengths, n.number, 0 AS guest
    FROM participants p JOIN retos_roster n ON n.session_id = p.session_id AND n.member_key = p.participant_key WHERE p.session_id = ?
    UNION ALL
    SELECT g.participant_key, g.name, g.strengths, n.number, 1 AS guest FROM challenge_guests g JOIN retos_roster n
      ON n.session_id = g.session_id AND n.member_key = g.participant_key WHERE g.session_id = ? ORDER BY number`, id, id);
  const members = await Promise.all(roster.map(async person => ({
    key: person.participant_key, id: await responseId(id, person.participant_key), name: person.name, number: person.number,
    guest: Boolean(person.guest), storedStrengths: person.strengths,
    strengths: [...new Set(JSON.parse(person.strengths || '[]') || [])].filter(strengthIndex).slice(0, 5),
  })));
  const byKey = new Map(members.map(person => [person.key, person]));
  const access = invitation ? await db.first(
    'SELECT member_key, denied, name FROM retos_access_requests WHERE session_id = ? AND browser_key = ?', id, browserKey) : null;
  const own = byKey.get(access?.member_key || browserKey);
  const key = own?.key;
  const ownProfile = coach || own?.strengths.length === 5;
  if (!coach && !invitation && !own) return failure('Ingresa con el código de Retos de tu equipo.', 403);
  const isOwnStrength = index => strengthIndex(index) && own.strengths.includes(index);

  if (request.method === 'GET') {
    const audioArea = new URL(request.url).searchParams.get('audio');
    if (audioArea !== null && !ownProfile) return failure('Tu coach debe autorizar tu entrada a Retos.', 403);
    if (!coach && !own) {
      const state = access?.denied ? 'denied' : access ? 'pending' : 'name';
      return reply({ team: session.name, accessState: state, requestedName: access?.name,
        plan: null, cards: [], members: [], commitments: [] });
    }
    if (!ownProfile) return reply({ team: session.name, accessState: 'strengths', own: { strengths: own.strengths },
      plan: null, cards: [], members: [], commitments: [] });
    if (audioArea !== null) {
      if (!/^[0-6]$/.test(audioArea)) return failure('Elige una propuesta.');
      const author = new URL(request.url).searchParams.get('autor');
      const person = members.find(member => member.id === author);
      if (!person) return failure('Este audio no está disponible.', 404);
      const result = await db.first('SELECT audio FROM challenge_cards WHERE session_id = ? AND participant_key = ? AND area = ?', id, person.key, Number(audioArea));
      return result?.audio ? reply({ audio: result.audio }) : failure('Este audio no está disponible.', 404);
    }
    const cards = plan && plan.step >= 2 ? await db.all(
      'SELECT participant_key, area, strength, idea, contribution, audio IS NOT NULL AS hasAudio FROM challenge_cards WHERE session_id = ? ORDER BY rowid', id) : [];
    const commitments = plan && plan.step >= 4 ? await db.all(
      'SELECT participant_key, commitment FROM challenge_commitments WHERE session_id = ? ORDER BY rowid', id) : [];
    const pending = coach && plan ? await db.all(
      'SELECT browser_key, name, attempt FROM retos_access_requests WHERE session_id = ? AND member_key IS NULL AND denied = 0 ORDER BY rowid', id) : [];
    const notes = plan && plan.step >= 3 ? await db.all(
      'SELECT participant_key, notes FROM challenge_matrix_notes WHERE session_id = ? AND (? OR participant_key = ?)',
      id, Number(coach), key ?? '') : [];
    const reinvention = !coach && plan && plan.step >= 4 ? await db.first(
      'SELECT access_code FROM reinvencion_rounds WHERE session_id = ? AND enabled = 1 AND archived = 0', id) : null;
    return reply({
      team: session.name,
      ...(reinvention ? { reinventionAccess: reinvention.access_code } : {}),
      ...(coach ? { accessCode: accessCode ?? null, pending: await Promise.all(pending.map(async entry => ({
        id: await responseId(id, 'retos-solicitud:' + entry.browser_key + ':' + entry.attempt), name: entry.name,
      }))) } : {}),
      wheel: receipt ? { factors: receipt.factors, summary: receipt.summary } :
        { factors: JSON.parse(session.factors).filter(Boolean), summary: [] },
      ...(coach ? { canStart: Boolean(receipt?.dialogueAt) } : {}),
      archived: Boolean(session.archived_at),
      plan: plan ? { ...plan, goal: JSON.parse(plan.goal), matrix: JSON.parse(plan.matrix),
        focusMember: byKey.get(focusMemberKey)?.id ?? null, workMember: byKey.get(workMemberKey)?.id ?? null,
        chosenProposal: JSON.parse(chosenProposal) } : null,
      matrixNotes: notes.filter(row => byKey.has(row.participant_key)).map(row => ({
        person: byKey.get(row.participant_key).id, notes: JSON.parse(row.notes),
      })),
      own: !coach ? { id: own.id, strengths: own.strengths, number: own.number } : null,
      members: members.map(({ id, name, number, strengths }) => ({ id, name, number, canLeadFocus: strengths.length === 5 })),
      cards: cards.filter(row => byKey.has(row.participant_key)).map(row => {
        const person = byKey.get(row.participant_key);
        return { person: person.id, name: person.name, number: person.number, area: row.area, strength: row.strength,
          idea: row.idea, contribution: row.contribution, hasAudio: Boolean(row.hasAudio) };
      }),
      commitmentCount: commitments.filter(row => byKey.has(row.participant_key)).length,
      commitments: commitments.filter(row => byKey.has(row.participant_key)).map(row => {
        const { weeks, ...agreement } = JSON.parse(row.commitment);
        return { person: byKey.get(row.participant_key).id, ...agreement,
          ...(coach || row.participant_key === key ? { weeks: weeks ?? ['', '', ''] } : {}) };
      }),
    });
  }

  if (request.method !== 'PUT') return failure('Operación no disponible.', 405);
  if (session.archived_at || session.group_deleted_at) return closedSession();
  const { kind, round, ...values } = await body();
  const open = 'EXISTS (SELECT 1 FROM sessions s WHERE s.id = ? AND s.archived_at IS NULL AND s.group_deleted_at IS NULL)';
  const changed = result => Number(result.meta?.changes ?? result.changes) ? reply({ saved: true }) :
    failure('La sesión avanzó o el aporte cambió. Revisa la pantalla y vuelve a intentarlo.', 409);
  const clean = (fields, source = values) => Object.fromEntries(fields.map(field => [field, source[field].trim()]));
  const validDate = date => typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    Number.isFinite(Date.parse(date)) && new Date(date).toISOString().slice(0, 10) === date;
  const validMatrix = notes => notes && matrixKeys.every(field => typeof notes[field] === 'string' && notes[field].length <= 600);

  if (coach && kind === 'start') {
    await db.run(`INSERT INTO team_challenges (session_id, access_code)
      SELECT r.session_id, lower(hex(randomblob(8))) FROM room_results r WHERE r.session_id = ? AND ${open}
        AND json_extract(r.analysis, '$.dialogueAt') IS NOT NULL
      ON CONFLICT(session_id) DO NOTHING`, id, id);
    return reply({ saved: true });
  }
  if (!plan) return failure('Tu coach debe iniciar Retos del equipo.', 409);
  if (invitation && kind === 'join') {
    if (!textField(values.name, 100)) return failure('Escribe tu primer nombre para solicitar acceso.');
    if (own) return reply({ saved: true });
    await db.run(`INSERT INTO retos_access_requests (session_id, browser_key, name)
      SELECT c.session_id, ?, ? FROM team_challenges c WHERE c.session_id = ? AND c.access_code = ? AND ${open}
      ON CONFLICT(session_id, browser_key) DO UPDATE SET name = excluded.name, denied = 0, attempt = retos_access_requests.attempt + 1
      WHERE retos_access_requests.denied = 1 AND retos_access_requests.member_key IS NULL`,
    browserKey, values.name.trim().normalize('NFC'), id, accessCode, id);
    return reply({ saved: true });
  }
  if (coach && kind === 'verify') {
    const pending = await db.all('SELECT browser_key, attempt FROM retos_access_requests WHERE session_id = ? AND member_key IS NULL AND denied = 0', id);
    const hashes = await Promise.all(pending.map(entry => responseId(id, 'retos-solicitud:' + entry.browser_key + ':' + entry.attempt)));
    const entry = pending[hashes.indexOf(values.request)];
    if (!entry) return failure('La solicitud ya fue atendida.', 409);
    const waiting = `session_id = ? AND browser_key = ? AND attempt = ? AND member_key IS NULL AND denied = 0 AND ${open}`;
    const waitingArgs = [id, entry.browser_key, entry.attempt, id];
    if (values.member === 'reject') return changed(await db.run(
      `UPDATE retos_access_requests SET denied = 1 WHERE ${waiting}`, ...waitingArgs));
    const existing = members.find(member => member.id === values.member);
    if (existing) return changed(await db.run(
      `UPDATE retos_access_requests SET member_key = ? WHERE ${waiting}`, existing.key, ...waitingArgs));
    if (values.member !== 'new') return failure('Elige el registro de la Rueda o autoriza un integrante nuevo.');
    const [, , approved] = await db.batch([
      [`INSERT INTO challenge_guests (session_id, participant_key, name)
        SELECT session_id, browser_key, name FROM retos_access_requests WHERE ${waiting}
        ON CONFLICT(session_id, participant_key) DO NOTHING`, ...waitingArgs],
      [`INSERT INTO retos_roster (session_id, member_key, number)
        SELECT ?, ?, (SELECT COALESCE(MAX(number), 0) + 1 FROM retos_roster WHERE session_id = ?)
        FROM retos_access_requests WHERE ${waiting}
        ON CONFLICT(session_id, member_key) DO NOTHING`, id, entry.browser_key, id, ...waitingArgs],
      [`UPDATE retos_access_requests SET member_key = browser_key WHERE ${waiting}`, ...waitingArgs],
    ]);
    return changed(approved);
  }
  if (!coach && !own) return failure('Tu coach debe autorizar tu entrada a Retos.', 403);
  if (!coach && kind === 'strengths' && !ownProfile) {
    if (!fiveStrengths(values.strengths)) return failure('Selecciona cinco fortalezas distintas.');
    const profile = JSON.stringify(values.strengths);
    const query = own.guest ? `UPDATE challenge_guests SET strengths = ? WHERE session_id = ? AND participant_key = ?
      AND strengths IS ? AND ${open}` : `UPDATE participants SET response = json_set(response, '$.strengths', json(?))
      WHERE session_id = ? AND participant_key = ? AND json_extract(response, '$.strengths') IS ? AND ${open}`;
    return changed(await db.run(query, profile, id, key, own.storedStrengths, id));
  }
  if (!ownProfile) return failure('Registra tus fortalezas para continuar.', 403);
  if (round !== plan.round) return failure('Retos se reinició. Actualiza la pantalla para continuar.', 409);
  const current = `${open} AND EXISTS (SELECT 1 FROM team_challenges WHERE session_id = ? AND round = ?)`;
  const guards = [id, id, round];

  if (coach && kind === 'reset') {
    const [, , , reset] = await db.batch([
      [`DELETE FROM challenge_cards WHERE session_id = ? AND ${current}`, id, ...guards],
      [`DELETE FROM challenge_commitments WHERE session_id = ? AND ${current}`, id, ...guards],
      [`DELETE FROM challenge_matrix_notes WHERE session_id = ? AND ${current}`, id, ...guards],
      [`UPDATE team_challenges SET round = round + 1, step = 1, focus = NULL, reason = NULL, action = NULL,
        matrix = NULL, goal = NULL, focus_member_key = NULL, work_member_key = NULL, chosen_proposal = NULL WHERE session_id = ? AND ${current}`, id, ...guards],
    ]);
    return changed(reset);
  }

  if (kind === 'focus-member') {
    const chosen = members.find(member => member.id === values.member && member.strengths.length === 5);
    if (!chosen) return failure('Elige a un integrante que haya completado su perfil en Retos.');
    return changed(await db.run(`UPDATE team_challenges SET focus_member_key = ?
      WHERE session_id = ? AND step = 1 AND ${current}
        AND (? = 1 OR focus_member_key IS NULL OR focus_member_key = ?)
        AND EXISTS (SELECT 1 FROM ${chosen.guest ? 'challenge_guests' : 'participants'} WHERE session_id = ? AND participant_key = ?)`,
    chosen.key, id, ...guards, Number(coach), chosen.key, id, chosen.key));
  }

  if (kind === 'focus') {
    if (coach || focusMemberKey !== key) return failure('La persona designada por el equipo debe confirmar el foco.', 403);
    const reason = values.reason ?? '';
    if (!receipt.factors.includes(values.focus) || typeof reason !== 'string' || reason.length > 600) {
      return failure('Elige un factor de la rueda y escribe hasta 600 caracteres si quieres anotar el motivo.');
    }
    const ownTable = own.guest ? 'challenge_guests' : 'participants';
    return changed(await db.run(`UPDATE team_challenges SET focus = ?, reason = ?, step = 2
      WHERE session_id = ? AND step = 1 AND focus_member_key = ? AND ${current}
        AND EXISTS (SELECT 1 FROM ${ownTable} WHERE session_id = ? AND participant_key = ?)`,
    values.focus, reason.trim(), id, key, ...guards, id, key));
  }

  if (!coach && kind === 'action') {
    if (!textField(values.action, 600)) return failure('Escribe la acción que el equipo acordó.');
    if (plan.step !== 2) return failure('El Círculo FEAR ya se cerró o todavía no está abierto.', 409);
    const reference = values.proposal ?? '';
    if (typeof reference !== 'string' || (reference && !/^[a-f0-9]{32}:[0-6]$/.test(reference))) {
      return failure('Selecciona una propuesta válida del tablero.');
    }
    const [author, index] = reference.split(':');
    const selected = members.find(member => member.id === author);
    if (reference && !selected) return failure('La propuesta ya no está disponible.', 409);
    const attribution = selected ? JSON.stringify({ name: selected.name + ' · ' + selected.number, area: Number(index) }) : null;
    const result = await db.run(`WITH active_members AS (${activeRetosMembers})
      UPDATE team_challenges SET action = ?, chosen_proposal = ?, step = 3
      WHERE session_id = ? AND step = 2 AND ${current}
        AND EXISTS (SELECT 1 FROM active_members)
        AND EXISTS (SELECT 1 FROM active_members WHERE member_key = ?)
        AND (? IS NULL OR EXISTS (
          SELECT 1 FROM challenge_cards c JOIN active_members m ON m.member_key = c.participant_key
          WHERE c.session_id = team_challenges.session_id AND c.participant_key = ? AND c.area = ?
            AND (NULLIF(trim(c.idea), '') IS NOT NULL OR c.audio IS NOT NULL)))
        AND NOT EXISTS (SELECT 1 FROM active_members m WHERE NOT EXISTS (
          SELECT 1 FROM challenge_cards c WHERE c.session_id = team_challenges.session_id
            AND c.participant_key = m.member_key AND (NULLIF(trim(c.idea), '') IS NOT NULL OR c.audio IS NOT NULL)))`,
    id, values.action.trim(), attribution, id, ...guards, key, attribution, selected?.key ?? '', Number(index ?? 0));
    return Number(result.meta?.changes ?? result.changes) ? reply({ saved: true }) :
      failure('Cada integrante debe compartir una propuesta antes de continuar. Revisa el avance del equipo.', 409);
  }

  if (!coach && kind === 'work-member') {
    const chosen = members.find(member => member.id === values.member && member.strengths.length === 5);
    if (!chosen) return failure('Elige a un integrante con su perfil de fortalezas completo.');
    const previous = byKey.get(workMemberKey)?.id ?? null;
    if (values.previous !== previous || values.stage !== (plan.matrix ? 'goal' : 'matrix')) {
      return failure('La etapa o la persona designada cambió. Revisa el acuerdo del equipo.', 409);
    }
    const matrixState = plan.matrix ? 'matrix IS NOT NULL' : 'matrix IS NULL';
    return changed(await db.run(`WITH active_members AS (${activeRetosMembers})
      UPDATE team_challenges SET work_member_key = ?
      WHERE session_id = ? AND step = 3 AND ${matrixState} AND work_member_key IS ? AND ${current}
        AND EXISTS (SELECT 1 FROM active_members WHERE member_key = ?)
        AND EXISTS (SELECT 1 FROM active_members WHERE member_key = ?)`,
    id, chosen.key, id, workMemberKey, ...guards, key, chosen.key));
  }

  if (!coach && kind === 'matrix') {
    if (workMemberKey !== key) return failure('La persona designada por el equipo debe guardar la matriz.', 403);
    if (!validMatrix(values.notes)) return failure('Escribe hasta 600 caracteres por recuadro.');
    return changed(await db.run(`WITH active_members AS (${activeRetosMembers})
      UPDATE team_challenges SET matrix = ?
      WHERE session_id = ? AND step = 3 AND matrix IS NULL AND work_member_key = ? AND ${current}
        AND EXISTS (SELECT 1 FROM active_members WHERE member_key = ?)`,
    id, JSON.stringify(clean(matrixKeys, values.notes)), id, key, ...guards, key));
  }

  if (!coach && kind === 'goal') {
    if (workMemberKey !== key) return failure('La persona designada por el equipo debe guardar la meta.', 403);
    const fields = ['objective', 'indicator'];
    if (!fields.every(field => textField(values[field], 600)) || !validDate(values.deadline) || !validDate(values.date)) {
      return failure('Completa el resultado, el indicador, el plazo y la fecha de revisión.');
    }
    const { actions } = values;
    const byId = new Map(members.filter(member => member.strengths.length === 5).map(member => [member.id, member]));
    if (!Array.isArray(actions) || !actions.length || actions.length > 100 || !actions.every(row =>
      row && textField(row.action, 600) && byId.has(row.owner) && validDate(row.due) && row.due <= values.deadline)) {
      return failure('Registra al menos una acción con responsable y fecha dentro del plazo de la meta.');
    }
    const goal = { ...clean(fields), deadline: values.deadline, date: values.date,
      actions: actions.map(row => ({ action: row.action.trim(), owner: row.owner, ownerName: byId.get(row.owner).name, due: row.due })) };
    const owners = [...new Set(actions.map(row => byId.get(row.owner).key))];
    return changed(await db.run(`WITH active_members AS (${activeRetosMembers})
      UPDATE team_challenges SET goal = ?, step = 4
      WHERE session_id = ? AND step = 3 AND matrix IS NOT NULL AND work_member_key = ? AND ${current}
        AND EXISTS (SELECT 1 FROM active_members WHERE member_key = ?)
        AND (SELECT COUNT(*) FROM active_members WHERE member_key IN (SELECT value FROM json_each(?))) = ?`,
    id, JSON.stringify(goal), id, key, ...guards, key, JSON.stringify(owners), owners.length));
  }

  if (!coach && ['select', 'idea'].includes(kind)) {
    const { area, strength, idea, contribution, selected, audio = null } = values;
    const validAudio = audio === null || (typeof audio === 'string' && audio.length <= 400000 &&
      /^data:audio\/(?:webm|ogg|mp4|aac|mpeg|x-m4a|wav)(?:;codecs=[a-z0-9.]+)?;base64,[A-Za-z0-9+/]+=*$/i.test(audio));
    const maxArea = kind === 'idea' ? fearOpenContribution : fearCardCount - 1;
    if (!Number.isInteger(area) || area < 0 || area > maxArea ||
        (kind === 'idea' && (!isOwnStrength(strength) || !optionalText(idea) || !textField(contribution, 600) ||
          !validAudio)) || (kind === 'select' && typeof selected !== 'boolean')) {
      return failure('Revisa la propuesta o el audio y explica cómo vas a usar tu fortaleza.');
    }
    if (plan.step !== 2) return failure('El equipo ya eligió su acción.', 409);
    if (kind === 'idea' && area === fearOpenContribution) {
      const extra = await db.run(`WITH active_members AS (${activeRetosMembers}),
        limits AS (${fearReservationLimits})
        INSERT INTO challenge_cards (session_id, participant_key, area, strength, idea, contribution, audio)
        SELECT c.session_id, ?, ?, ?, ?, ?, ? FROM team_challenges c
        WHERE c.session_id = ? AND c.step = 2 AND ${current}
          AND EXISTS (SELECT 1 FROM active_members WHERE member_key = ?)
          AND (
            EXISTS (SELECT 1 FROM challenge_cards x WHERE x.session_id = c.session_id AND x.participant_key = ? AND x.area = ?)
            OR (NOT EXISTS (SELECT 1 FROM challenge_cards x WHERE x.session_id = c.session_id AND x.participant_key = ? AND x.area < ?)
              AND (SELECT COUNT(*) FROM (
                SELECT x.area FROM challenge_cards x JOIN active_members m ON m.member_key = x.participant_key
                WHERE x.session_id = c.session_id AND x.area < ?
                GROUP BY x.area HAVING COUNT(*) >= (SELECT per_topic FROM limits)
              )) = ?)
          )
          AND (? <> '' OR ? IS NOT NULL OR EXISTS (
            SELECT 1 FROM challenge_cards x WHERE x.session_id = c.session_id AND x.participant_key = ? AND x.area = ? AND x.audio IS NOT NULL))
        ON CONFLICT(session_id, participant_key, area) DO UPDATE SET strength = excluded.strength, idea = excluded.idea,
          contribution = excluded.contribution, audio = COALESCE(excluded.audio, challenge_cards.audio)`,
      id, key, area, strength, idea.trim(), contribution.trim(), audio, id, ...guards, key, key, area,
      key, fearCardCount, fearCardCount, fearCardCount, idea.trim(), audio, key, area);
      return Number(extra.meta?.changes ?? extra.changes) ? reply({ saved: true }) :
        failure('El aporte sin tarjeta se habilita cuando todos los espacios están ocupados y todavía no tienes una tarjeta.', 409);
    }
    if (kind === 'idea') {
      return changed(await db.run(`UPDATE challenge_cards SET strength = ?, idea = ?, contribution = ?,
          audio = CASE WHEN ? IS NULL THEN audio ELSE ? END WHERE session_id = ? AND participant_key = ? AND area = ?
          AND EXISTS (SELECT 1 FROM team_challenges WHERE session_id = ? AND step = 2) AND ${current}
          AND (? <> '' OR ? IS NOT NULL OR audio IS NOT NULL)`,
        strength, idea.trim(), contribution.trim(), audio, audio, id, key, area, id, ...guards, idea.trim(), audio));
    }
    if (!selected) {
      await db.run(`DELETE FROM challenge_cards WHERE session_id = ? AND participant_key = ? AND area = ?
        AND idea IS NULL AND audio IS NULL AND EXISTS (SELECT 1 FROM team_challenges WHERE session_id = ? AND step = 2) AND ${current}`,
      id, key, area, id, ...guards);
      return reply({ saved: true });
    }
    const claimed = await db.run(`WITH active_members AS (${activeRetosMembers}),
      limits AS (${fearReservationLimits})
      INSERT INTO challenge_cards (session_id, participant_key, area)
      SELECT c.session_id, ?, ? FROM team_challenges c
      WHERE c.session_id = ? AND c.step = 2 AND ${current}
        AND EXISTS (SELECT 1 FROM active_members WHERE member_key = ?)
        AND (SELECT COUNT(*) FROM challenge_cards x JOIN active_members m ON m.member_key = x.participant_key
          WHERE x.session_id = c.session_id AND x.area = ?) < (SELECT per_topic FROM limits)
        AND (SELECT COUNT(*) FROM challenge_cards x WHERE x.session_id = c.session_id AND x.participant_key = ?
          AND x.area < ?) < (SELECT per_member FROM limits)
      ON CONFLICT(session_id, participant_key, area) DO NOTHING`,
    id, key, area, id, ...guards, key, area, key, fearCardCount);
    if (Number(claimed.meta?.changes ?? claimed.changes)) return reply({ saved: true });
    return failure('Se agotaron los espacios de este tema o ya alcanzaste tu máximo de tarjetas.', 409);
  }

  if (!coach && kind === 'commitment') {
    const fields = ['learn', 'behavior', 'when', 'evidence'];
    const buddy = members.find(person => person.id === values.buddy && person.key !== key);
    if (!isOwnStrength(values.strength) || !fields.every(field => textField(values[field], 600)) ||
        (!buddy && values.buddy !== 'coach') || !validDate(values.date)) {
      return failure('Completa el compromiso con una fortaleza, una fecha y una persona para el seguimiento.');
    }
    const commitment = { ...clean(fields), strength: values.strength, buddy: buddy?.id || 'coach',
      buddyName: buddy?.name || 'Mi coach', date: values.date, weeks: ['', '', ''] };
    const [saved] = await db.batch([[
      `WITH active_members AS (${activeRetosMembers})
      INSERT INTO challenge_commitments (session_id, participant_key, commitment)
      SELECT c.session_id, p.member_key, ? FROM active_members p
      JOIN team_challenges c ON c.session_id = ? AND c.step IN (4, 5)
      WHERE p.member_key = ? AND ${current}
      ON CONFLICT(session_id, participant_key) DO UPDATE SET commitment =
        json_set(excluded.commitment, '$.weeks', json_extract(challenge_commitments.commitment, '$.weeks'))`,
      id, JSON.stringify(commitment), id, key, ...guards,
    ], [
      `WITH active_members AS (${activeRetosMembers})
      UPDATE team_challenges SET step = 5 WHERE session_id = ? AND step = 4 AND ${current}
        AND EXISTS (SELECT 1 FROM active_members)
        AND NOT EXISTS (SELECT 1 FROM active_members p WHERE NOT EXISTS (
          SELECT 1 FROM challenge_commitments c WHERE c.session_id = team_challenges.session_id AND c.participant_key = p.member_key))`,
      id, id, ...guards,
    ]]);
    return changed(saved);
  }

  if (!coach && kind === 'weeks') {
    if (!listOf(values.weeks, 3, value => typeof value === 'string' && value.length <= 600)) {
      return failure('Escribe hasta 600 caracteres por semana.');
    }
    return changed(await db.run(`UPDATE challenge_commitments SET commitment = json_set(commitment, '$.weeks', json(?))
      WHERE session_id = ? AND participant_key = ?
        AND EXISTS (SELECT 1 FROM team_challenges WHERE session_id = ? AND step IN (4, 5)) AND ${current}`,
    JSON.stringify(values.weeks.map(value => value.trim())), id, key, id, ...guards));
  }
  return failure('Esta acción corresponde a otro rol o paso de la sesión.', 403);
}
