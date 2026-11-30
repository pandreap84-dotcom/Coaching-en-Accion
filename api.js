const keyPattern = /^[a-f0-9]{32}$/;
const score = value => Number.isInteger(value) && value >= 1 && value <= 10;
const textField = (value, limit) => typeof value === 'string' && value.trim().length > 0 && value.length <= limit;
const optionalText = value => typeof value === 'string' && value.length <= 2000;
const listOf = (values, count, accepts) => Array.isArray(values) && values.length === count && values.every(accepts);
const ratings = values => listOf(values, 8, row => row && score(row.current) && row.goal === 10);
const unique = values => new Set(values).size === values.length;
const fixedGoals = scores => scores.map(row => ({ ...row, goal: 10 }));
const strengthIndex = index => Number.isInteger(index) && index >= 0 && index < 24;

async function coachParticipants(db, sessionId) {
  const rows = await db.all('SELECT participant_key, response FROM participants WHERE session_id = ? ORDER BY rowid', sessionId);
  const participants = await Promise.all(rows.map(async (row, index) => {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(sessionId + ':' + row.participant_key));
    const id = Array.from(new Uint8Array(digest).slice(0, 16), byte => byte.toString(16).padStart(2, '0')).join('');
    const response = JSON.parse(row.response);
    return { ...response, scores: fixedGoals(response.scores), strengths: response.strengths.slice(0, 5), id, order: index + 1 };
  }));
  return { participants, legacyIds: new Map(rows.map((row, index) => [row.participant_key, participants[index].id])) };
}
const token = () => crypto.randomUUID().replaceAll('-', '');
const reply = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
const failure = (message, status = 400) => reply({ error: message }, status);

export async function api(request, db, { coachEmail = '', identity = null } = {}) {
  const owner = Boolean(coachEmail && identity?.id && identity.email?.trim().toLowerCase() === coachEmail.trim().toLowerCase());
  const denyCoach = () => failure(identity?.id ? 'El panel está reservado para la coach.' : 'Inicia sesión para acceder al panel del coach.', identity?.id ? 403 : 401);
  const path = new URL(request.url).pathname;
  const method = request.method;
  async function body() {
    const raw = await request.text();
    if (raw.length > 40000) throw new RangeError();
    return JSON.parse(raw);
  }

  try {
    if (path === '/api/coach' && method === 'GET') {
      if (!owner) return denyCoach();
      const sessions = await db.all(`SELECT s.id, s.name, COUNT(p.participant_key) AS responses
        FROM sessions s LEFT JOIN participants p ON p.session_id = s.id
        WHERE s.coach_owned = 1 GROUP BY s.id, s.name ORDER BY s.rowid DESC`);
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

    const match = path.match(/^\/api\/sessions\/([a-f0-9]{32})(?:\/(participant|group|claim))?$/);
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
    const coachMode = request.headers.get('X-Coach-Mode') === '1' || section === 'group';
    if (coachMode && !owner) return denyCoach();
    if (coachMode && !session.coach_owned) return failure('Abre el enlace original de coach para incorporar esta sesión a tu panel.', 403);
    const participantKey = request.headers.get('X-Participant-Key') || '';
    const factors = JSON.parse(session.factors);

    if (method === 'GET' && !section) {
      const data = { name: session.name, factors };
      if (coachMode) {
        const { participants, legacyIds } = await coachParticipants(db, id);
        data.participants = participants;
        data.group = session.group_result ? JSON.parse(session.group_result) : null;
        if (data.group) {
          data.group.scores = fixedGoals(data.group.scores);
          data.group.extra = fixedGoals(data.group.extra);
          data.group.assignments = data.group.assignments.map(row => ({ ...row, person: legacyIds.get(row.person) || row.person }));
        }
      } else if (keyPattern.test(participantKey)) {
        const row = await db.first('SELECT response FROM participants WHERE session_id = ? AND participant_key = ?', id, participantKey);
        data.response = row ? JSON.parse(row.response) : null;
        if (data.response) {
          data.response.scores = fixedGoals(data.response.scores);
          data.response.strengths = data.response.strengths.slice(0, 5);
        }
      }
      return reply(data);
    }

    if (method === 'PUT' && section === 'participant') {
      if (!keyPattern.test(participantKey)) return failure('Falta el acceso individual.', 403);
      const { name, scores, strengths, contribution } = await body();
      if (!textField(name, 100) || !ratings(scores) || !listOf(strengths, 5, strengthIndex) ||
          !unique(strengths) || !optionalText(contribution)) {
        return failure('Revisa las ocho calificaciones y selecciona cinco fortalezas distintas. La meta de cada área es 10.');
      }
      await db.run(`INSERT INTO participants (session_id, participant_key, response) VALUES (?, ?, ?)
        ON CONFLICT(session_id, participant_key) DO UPDATE SET response = excluded.response`,
        id, participantKey, JSON.stringify({ name: name.trim(), scores, strengths, contribution }));
      return reply({ saved: true });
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
      await db.run('UPDATE sessions SET group_result = ? WHERE id = ?',
        JSON.stringify({ scores, extra, priorities, reflections, assignments }), id);
      return reply({ saved: true });
    }
  } catch (error) {
    if (error instanceof SyntaxError || error instanceof RangeError || error instanceof TypeError) {
      return failure('No pudimos leer los datos enviados.');
    }
    throw error;
  }
  return failure('Operación no disponible.', 405);
}
