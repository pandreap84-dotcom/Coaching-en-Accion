const keyPattern = /^[a-f0-9]{32}$/;
const score = value => Number.isInteger(value) && value >= 1 && value <= 10;
const textField = (value, limit) => typeof value === 'string' && value.trim().length > 0 && value.length <= limit;
const optionalText = value => typeof value === 'string' && value.length <= 2000;
const listOf = (values, count, accepts) => Array.isArray(values) && values.length === count && values.every(accepts);
const ratings = values => listOf(values, 8, row => row && score(row.current) && score(row.goal));
const unique = values => new Set(values).size === values.length;
const token = () => crypto.randomUUID().replaceAll('-', '');
const reply = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
const failure = (message, status = 400) => reply({ error: message }, status);

export async function api(request, db) {
  const path = new URL(request.url).pathname;
  const method = request.method;
  async function body() {
    const raw = await request.text();
    if (raw.length > 40000) throw new RangeError();
    return JSON.parse(raw);
  }

  try {
    if (path === '/api/sessions' && method === 'POST') {
      const { name, factors } = await body();
      if (!textField(name, 100) || !listOf(factors, 8, value => textField(value, 70)) ||
          !unique(factors.map(value => value.trim().normalize('NFC').toLowerCase()))) {
        return failure('Escribe el nombre del equipo y ocho áreas distintas.');
      }
      const id = token();
      const coachKey = token();
      await db.run('INSERT INTO sessions (id, coach_key, name, factors) VALUES (?, ?, ?, ?)',
        id, coachKey, name.trim(), JSON.stringify(factors.map(value => value.trim())));
      return reply({ id, coachKey }, 201);
    }

    const match = path.match(/^\/api\/sessions\/([a-f0-9]{32})(?:\/(participant|group))?$/);
    if (!match) return failure('La dirección solicitada no existe.', 404);
    const [, id, section] = match;
    const session = await db.first('SELECT * FROM sessions WHERE id = ?', id);
    if (!session) return failure('No encontramos esa sesión.', 404);
    const coach = request.headers.get('X-Coach-Key') === session.coach_key;
    const participantKey = request.headers.get('X-Participant-Key') || '';
    const factors = JSON.parse(session.factors);

    if (method === 'GET' && !section) {
      const data = { name: session.name, factors };
      if (coach) {
        const rows = await db.all('SELECT participant_key, response FROM participants WHERE session_id = ? ORDER BY rowid', id);
        data.participants = rows.map((row, index) => ({ ...JSON.parse(row.response), id: row.participant_key, order: index + 1 }));
        data.group = session.group_result ? JSON.parse(session.group_result) : null;
      } else if (keyPattern.test(participantKey)) {
        const row = await db.first('SELECT response FROM participants WHERE session_id = ? AND participant_key = ?', id, participantKey);
        data.response = row ? JSON.parse(row.response) : null;
      }
      return reply(data);
    }

    if (method === 'PUT' && section === 'participant') {
      if (!keyPattern.test(participantKey)) return failure('Falta el acceso individual.', 403);
      const { name, scores, strengths, contribution } = await body();
      if (!textField(name, 100) || !ratings(scores) || !Array.isArray(strengths) ||
          (strengths.length !== 0 && (strengths.length < 5 || strengths.length > 7)) ||
          !strengths.every(index => Number.isInteger(index) && index >= 0 && index < 24) ||
          !unique(strengths) || !optionalText(contribution)) {
        return failure('Revisa las ocho calificaciones y la selección de fortalezas.');
      }
      await db.run(`INSERT INTO participants (session_id, participant_key, response) VALUES (?, ?, ?)
        ON CONFLICT(session_id, participant_key) DO UPDATE SET response = excluded.response`,
        id, participantKey, JSON.stringify({ name: name.trim(), scores, strengths, contribution }));
      return reply({ saved: true });
    }

    if (method === 'PUT' && section === 'group') {
      if (!coach) return failure('Se necesita el enlace del coach.', 403);
      const { scores, extra, priorities, reflections, assignments } = await body();
      const validExtra = row => row && textField(row.name, 70) && score(row.current) && score(row.goal);
      const validTarget = target => Number.isInteger(target) && target >= 0 && target < 8 + (Array.isArray(extra) ? extra.length : 0);
      if (!ratings(scores) || !Array.isArray(extra) || extra.length > 2 || !extra.every(validExtra) ||
          !unique([...factors, ...extra.map(row => row.name)].map(value => value.trim().normalize('NFC').toLowerCase())) ||
          !Array.isArray(priorities) || priorities.length > 2 || !priorities.every(validTarget) || !unique(priorities) ||
          !listOf(reflections, 8, optionalText) ||
          !Array.isArray(assignments) || assignments.length > 560 || !assignments.every(row => row &&
            validTarget(row.target) && ['aplicada', 'mejora'].includes(row.use) && keyPattern.test(row.person || '') &&
            Number.isInteger(row.strength) && row.strength >= 0 && row.strength < 24) ||
          !unique(assignments.map(row => [row.target, row.use, row.person, row.strength].join(':')))) {
        return failure('Revisa las calificaciones, los factores adicionales y las prioridades.');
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
