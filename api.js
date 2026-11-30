import { coachAuth, hasCoachSession } from './coach-auth.js';

const keyPattern = /^[a-f0-9]{32}$/;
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
    const response = JSON.parse(row.response);
    return { ...response, scores: fixedGoals(response.scores), strengths: response.strengths.slice(0, 5), id, order: index + 1 };
  }));
  return { participants, legacyIds: new Map(rows.map((row, index) => [row.participant_key, participants[index].id])) };
}
const token = () => crypto.randomUUID().replaceAll('-', '');
const reply = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
const failure = (message, status = 400) => reply({ error: message }, status);
const closedSession = () => failure('Esta sesión se cerró. Pide a tu coach el código de la ronda vigente.', 410);
const savedIfOpen = result => Number(result.meta?.changes ?? result.changes) ? reply({ saved: true }) : closedSession();

export async function api(request, db, settings = {}) {
  const denyCoach = () => failure('Inicia sesión con tu usuario y contraseña.', 401);
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method;
  async function body() {
    const raw = await request.text();
    if (raw.length > 40000) throw new RangeError();
    return JSON.parse(raw);
  }

  try {
    if (path === '/api/coach-auth') return await coachAuth(request, db, settings, body);
    const coachRequest = ['/api/coach', '/api/inbox', '/api/sessions'].includes(path) ||
      request.headers.get('X-Coach-Mode') === '1' || /\/(?:group|claim|archive|restart|response-admin)$/.test(path);
    const origin = request.headers.get('Origin');
    if (coachRequest && method !== 'GET' && origin && origin !== url.origin) {
      return failure('Solicitud del coach no válida.', 403);
    }
    const owner = coachRequest && await hasCoachSession(request, db, settings);

    if (path === '/api/join' && method === 'GET') {
      const code = (url.searchParams.get('codigo') || '').replace(/[-\s]/g, '').toLowerCase();
      if (!/^[a-f0-9]{16}$/.test(code)) return failure('Escribe el código de 16 caracteres que compartió tu coach.');
      const matches = await db.all('SELECT id FROM sessions WHERE coach_owned = 1 AND archived_at IS NULL AND id >= ? AND id < ? LIMIT 2',
        code, code + 'g');
      if (matches.length !== 1) return failure('No encontramos una sesión con ese código.', 404);
      return reply({ id: matches[0].id });
    }

    if (path === '/api/inbox' && method === 'GET') {
      if (!owner) return denyCoach();
      const records = await db.all(`SELECT s.id AS sessionId, s.name AS team, s.archived_at AS archivedAt,
        p.participant_key, p.response FROM participants p JOIN sessions s ON s.id = p.session_id
        WHERE s.coach_owned = 1 ORDER BY p.rowid DESC`);
      const responses = await Promise.all(records.map(async row => ({
        id: await responseId(row.sessionId, row.participant_key), sessionId: row.sessionId,
        team: row.team, archivedAt: row.archivedAt, name: JSON.parse(row.response).name,
      })));
      return reply({ responses });
    }

    if (path === '/api/coach' && method === 'GET') {
      if (!owner) return denyCoach();
      const sessions = await db.all(`SELECT s.id, s.name, s.archived_at AS archivedAt, COUNT(p.participant_key) AS responses
        FROM sessions s LEFT JOIN participants p ON p.session_id = s.id
        WHERE s.coach_owned = 1 GROUP BY s.id, s.name, s.archived_at ORDER BY s.rowid DESC`);
      return reply({ sessions });
    }

    if (path === '/api/sessions' && method === 'POST') {
      if (!owner) return denyCoach();
      const { name, factors } = await body();
      if (!textField(name, 100) || !listOf(factors, 8, value => textField(value, 70)) ||
          !unique(factors.map(value => value.trim().normalize('NFC').toLowerCase()))) {
        return failure('Escribe el nombre del equipo y ocho áreas distintas.');
      }
      const id = token();
      await db.run('INSERT INTO sessions (id, coach_key, name, factors, coach_owned) VALUES (?, ?, ?, ?, 1)',
        id, token(), name.trim(), JSON.stringify(factors.map(value => value.trim())));
      return reply({ id }, 201);
    }

    const match = path.match(/^\/api\/sessions\/([a-f0-9]{32})(?:\/(participant|group|claim|room|room-ballot|room-cards|room-team-cards|archive|restart|response-admin))?$/);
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
    const coachMode = request.headers.get('X-Coach-Mode') === '1' || ['group', 'archive', 'restart', 'response-admin'].includes(section);
    if (coachMode && !owner) return denyCoach();
    if (coachMode && !session.coach_owned) return failure('Abre el enlace original de coach para incorporar esta sesión a tu panel.', 403);
    if (method === 'POST' && section === 'archive') {
      await db.run('UPDATE sessions SET archived_at = COALESCE(archived_at, ?) WHERE id = ?', Date.now(), id);
      return reply({ saved: true });
    }
    if (method === 'POST' && section === 'restart') {
      const next = token();
      await db.batch([
        ['UPDATE sessions SET archived_at = COALESCE(archived_at, ?) WHERE id = ?', Date.now(), id],
        [`INSERT INTO sessions (id, coach_key, name, factors, coach_owned, previous_id) VALUES (?, ?, ?, ?, 1, ?)
          ON CONFLICT(previous_id) DO NOTHING`, next, token(), session.name, session.factors, id],
        [`INSERT INTO rooms (session_id, extra_factors)
          SELECT next.id, previous.extra_factors FROM sessions next JOIN rooms previous ON previous.session_id = ?
          WHERE next.id = ? ON CONFLICT(session_id) DO NOTHING`, id, next],
      ]);
      const fresh = await db.first('SELECT id FROM sessions WHERE previous_id = ?', id);
      return reply({ id: fresh.id }, 201);
    }
    if (section === 'response-admin' && method === 'POST') {
      const { response, action } = await body();
      if (!keyPattern.test(response || '') || !['reset', 'delete'].includes(action)) {
        return failure('Selecciona una respuesta y una operación válidas.');
      }
      if (action === 'reset' && session.archived_at) return failure('Crea una nueva ronda para volver a evaluar un equipo archivado.', 409);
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
      return closedSession();
    }
    const participantKey = request.headers.get('X-Participant-Key') || '';
    const factors = JSON.parse(session.factors);

    if (section?.startsWith('room')) {
      const personal = !coachMode && keyPattern.test(participantKey) ? await db.first(
        'SELECT response FROM participants WHERE session_id = ? AND participant_key = ?', id, participantKey) : null;
      if (!coachMode && !personal) return failure('Completa tu rueda individual para entrar a la sala.', 403);

      const settings = await db.first('SELECT extra_factors FROM rooms WHERE session_id = ?', id);
      const extraFactors = settings ? JSON.parse(settings.extra_factors) : [];
      const activeFactors = [...factors, ...extraFactors];
      if (section === 'room' && method === 'GET') {
        const entries = await db.all('SELECT participant_key, ballot, cards FROM room_entries WHERE session_id = ?', id);
        const ballots = entries.filter(entry => entry.ballot).map(entry => JSON.parse(entry.ballot));
        const own = entries.find(entry => entry.participant_key === participantKey);
        const roster = await db.all('SELECT response FROM participants WHERE session_id = ?', id);
        const agreed = await db.all('SELECT factor, strength, use FROM room_team_cards WHERE session_id = ?', id);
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
        const summary = activeFactors.map((factor, index) => {
          const values = ballots.map(ballot => index < 8 ? ballot.scores[index] :
            ballot.extra.find(row => row.name === factor)?.current).filter(score);
          return { current: values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null, goal: 10, count: values.length };
        });
        return reply({ factors: activeFactors, summary, responseCount: ballots.length, proposals: [...proposals.values()], cards,
          teamStrengths: teamStrengths(roster), participantCount: roster.length,
          teamCards: agreed.filter(card => activeFactors.includes(card.factor)),
          discussions: Array.from({ length: 6 }, (_, index) => ballots.map(ballot => ballot.reflections[index]).filter(Boolean)),
          own: own ? { ballot: own.ballot ? JSON.parse(own.ballot) : null, cards: JSON.parse(own.cards) } : null });
      }

      if (section === 'room' && method === 'PUT' && coachMode) {
        const { extra } = await body();
        if (!validNames(extra, factors) || extra.length !== 2) return failure('Escribe los dos factores acordados, distintos entre sí y de los ocho iniciales.');
        return savedIfOpen(await db.run(`INSERT INTO rooms (session_id, extra_factors)
          SELECT id, ? FROM sessions WHERE id = ? AND archived_at IS NULL
          ON CONFLICT(session_id) DO UPDATE SET extra_factors = excluded.extra_factors`, JSON.stringify(extra.map(name => name.trim())), id));
      }

      if (section === 'room-ballot' && method === 'PUT' && !coachMode) {
        const { scores, extra, proposals, reflections } = await body();
        if (!listOf(scores, 8, score) || !validExtraScores(extra, factors) ||
            extra.length !== extraFactors.length || !extraFactors.every(name => extra.some(row => row.name === name)) ||
            !validNames(proposals, factors) || !listOf(reflections, 6, optionalText)) {
          return failure('Completa los puntajes y revisa los factores de la sala. Si cambiaron, actualiza la sala e inténtalo otra vez.');
        }
        return savedIfOpen(await db.run(`INSERT INTO room_entries (session_id, participant_key, ballot)
          SELECT id, ?, ? FROM sessions WHERE id = ? AND archived_at IS NULL
          ON CONFLICT(session_id, participant_key) DO UPDATE SET ballot = excluded.ballot`, participantKey,
          JSON.stringify({ scores, extra, proposals: proposals.map(name => name.trim()), reflections }), id));
      }

      if (section === 'room-team-cards' && ['PUT', 'DELETE'].includes(method)) {
        const { factor, strength, use } = await body();
        if (!activeFactors.includes(factor) || !strengthIndex(strength) || !['aplicada', 'mejora'].includes(use)) {
          return failure('Elige un factor y una fortaleza del equipo.');
        }
        if (!await db.first('SELECT 1 FROM room_entries WHERE session_id = ? AND ballot IS NOT NULL LIMIT 1', id)) {
          return failure('Envía las calificaciones del equipo antes de acordar sus fortalezas.', 409);
        }
        if (method === 'DELETE') {
          await db.run(`DELETE FROM room_team_cards WHERE session_id = ? AND factor = ? AND strength = ? AND use = ?
            AND EXISTS (SELECT 1 FROM sessions WHERE id = ? AND archived_at IS NULL)`, id, factor, strength, use, id);
        } else {
          const roster = await db.all('SELECT response FROM participants WHERE session_id = ?', id);
          if (!teamStrengths(roster).some(item => item.strength === strength)) {
            return failure('Esa fortaleza aún no aparece en los perfiles del equipo.');
          }
          await db.run(`INSERT OR IGNORE INTO room_team_cards (session_id, factor, strength, use)
            SELECT id, ?, ?, ? FROM sessions WHERE id = ? AND archived_at IS NULL`, factor, strength, use, id);
        }
        return reply({ saved: true });
      }

      if (section === 'room-cards' && method === 'PUT' && !coachMode) {
        const entry = await db.first('SELECT ballot FROM room_entries WHERE session_id = ? AND participant_key = ?', id, participantKey);
        if (!entry?.ballot) return failure('Envía tu calificación grupal antes de vincular fortalezas.', 403);
        const { cards } = await body();
        const ownStrengths = JSON.parse(personal.response).strengths.slice(0, 5);
        if (!Array.isArray(cards) || cards.length > 100 || !cards.every(card => card && activeFactors.includes(card.factor) &&
            ownStrengths.includes(card.strength) && ['aplicada', 'mejora'].includes(card.use)) ||
            !unique(cards.map(card => JSON.stringify([card.factor, card.strength, card.use])))) {
          return failure('Usa tus propias fortalezas y las áreas vigentes de esta sala.');
        }
        return savedIfOpen(await db.run(`UPDATE room_entries SET cards = ? WHERE session_id = ? AND participant_key = ?
          AND EXISTS (SELECT 1 FROM sessions WHERE id = room_entries.session_id AND archived_at IS NULL)`,
          JSON.stringify(cards.map(({ factor, strength, use }) => ({ factor, strength, use }))), id, participantKey));
      }
      return failure('Operación no disponible.', 405);
    }

    if (method === 'GET' && !section) {
      const data = { name: session.name, factors };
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
      return savedIfOpen(await db.run(`INSERT INTO participants (session_id, participant_key, response)
        SELECT id, ?, ? FROM sessions WHERE id = ? AND archived_at IS NULL
          AND COALESCE((SELECT revision FROM response_revisions WHERE session_id = sessions.id AND participant_key = ?), '') = ?
        ON CONFLICT(session_id, participant_key) DO UPDATE SET response = excluded.response`,
        participantKey, JSON.stringify({ name: name.trim(), scores, strengths, contribution,
          extra: extra.map(row => ({ ...row, name: row.name.trim() })) }), id, participantKey, revision));
    }

    if (method === 'PUT' && section === 'group') {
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
      return savedIfOpen(await db.run('UPDATE sessions SET group_result = ? WHERE id = ? AND archived_at IS NULL',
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
