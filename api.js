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
    if (path === '/api/adn' || path.startsWith('/api/adn/')) { if(request.headers.get('X-Coach-Mode') === '1' && !owner) return denyCoach(); return await adn(request, db, owner); }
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

async function adn(request, db, owner) {
  const path = new URL(request.url).pathname.split('/').filter(Boolean);
  const id = path[2], action = path[3], method = request.method;
  const key = request.headers.get('X-Participant-Key') || '';
  await db.run('CREATE TABLE IF NOT EXISTS adn_games (id TEXT PRIMARY KEY, name TEXT NOT NULL, phase TEXT NOT NULL)');
  await db.run('CREATE TABLE IF NOT EXISTS adn_people (game TEXT NOT NULL, id TEXT NOT NULL, name TEXT NOT NULL, secret TEXT NOT NULL, strengths TEXT, guesses TEXT, PRIMARY KEY(game,id))');
  const coach = request.headers.get('X-Coach-Mode') === '1';
  if (coach && !owner) return failure('Acceso reservado al coach.',403);
  if (!id && coach && method === 'GET') return reply({games:await db.all('SELECT * FROM adn_games ORDER BY rowid DESC')});
  const raw = method === 'POST' ? await request.text() : '{}';
  if(raw.length > 40000) return failure('Solicitud demasiado extensa.');
  const input = JSON.parse(raw);
  if (!id && coach && method === 'POST') {
    const names = input.names;
    if (!textField(input.name,100) || !Array.isArray(names) || names.length<2 || names.length>50 || !names.every(n=>textField(n,100)) || !unique(names.map(n=>n.trim().toLowerCase()))) return failure('Registra entre 2 y 50 nombres distintos.');
    const game = token();
    await db.run('INSERT INTO adn_games VALUES (?, ?, ?)',game,input.name.trim(),'collect');
    for (const name of names) await db.run('INSERT INTO adn_people VALUES (?, ?, ?, ?, NULL, NULL)',game,token(),name.trim(),token());
    return reply({id:game},201);
  }
  if (!keyPattern.test(id || '')) return failure('Código inválido.',404);
  const game = await db.first('SELECT * FROM adn_games WHERE id=?',id);
  if (!game) return failure('Sesión no encontrada.',404);
  const people = await db.all('SELECT * FROM adn_people WHERE game=? ORDER BY id',id);
  const me = people.find(p=>p.secret===key);
  const submitted = people.filter(p=>p.strengths).length, finished = people.filter(p=>p.guesses).length;
  if (coach && method==='DELETE') {
    await db.run('DELETE FROM adn_people WHERE game=?',id);
    await db.run('DELETE FROM adn_games WHERE id=?',id);
    return reply({saved:true});
  }
  if (coach && method==='POST' && action==='advance') {
    const next = game.phase==='collect' && submitted===people.length ? 'play' : game.phase==='play' && finished===people.length ? 'reveal' : null;
    if (!next) return failure('Espera a que todos terminen.');
    await db.run('UPDATE adn_games SET phase=? WHERE id=? AND phase=?',next,id,game.phase);
    return reply({saved:true});
  }
  if (!coach && !me) return failure('Abre tu enlace individual de invitación.',403);
  if (!coach && method==='POST' && action==='strengths' && game.phase==='collect') {
    if (!listOf(input.values,5,strengthIndex)||!unique(input.values)) return failure('Elige cinco fortalezas distintas.');
    await db.run('UPDATE adn_people SET strengths=? WHERE game=? AND id=?',JSON.stringify(input.values),id,me.id);
    return reply({saved:true});
  }
  if (!coach && method==='POST' && action==='guess' && game.phase==='play') {
    const others=people.filter(p=>p.id!==me.id);
    const cards=await Promise.all(others.map(p=>adnCard(id,p.secret)));
    const values=input.values;
    if (!values || Object.keys(values).length!==others.length || !cards.every(c=>others.some(p=>p.id===values[c])) || !unique(Object.values(values))) return failure('Asocia cada tarjeta con un nombre distinto.');
    const points=100*others.filter((p,i)=>values[cards[i]]===p.id).length;
    await db.run('UPDATE adn_people SET guesses=? WHERE game=? AND id=? AND guesses IS NULL',JSON.stringify({points}),id,me.id);
    return reply({saved:true});
  }
  if (method!=='GET') return failure('Operación no disponible.',405);
  const data={game,submitted,finished,total:people.length};
  if (coach) data.people=people.map(p=>({id:p.id,name:p.name,invite:p.secret,submitted:!!p.strengths,finished:!!p.guesses}));
  else {
    data.me={name:me.name,submitted:!!me.strengths,finished:!!me.guesses,values:JSON.parse(me.strengths||'[]')};
    if(game.phase==='play'&&!me.guesses) {
      const others=people.filter(p=>p.id!==me.id);
      // Card identifiers must not expose participant credentials.
      data.names=others.map(p=>({id:p.id,name:p.name})).sort((a,b)=>a.name.localeCompare(b.name));
      data.cards=(await Promise.all(others.map(async p=>({id:await adnCard(id,p.secret),values:JSON.parse(p.strengths)})))).sort((a,b)=>a.id.localeCompare(b.id));
    }
  }
  if(game.phase==='reveal') data.results=people.map(p=>({name:p.name,values:JSON.parse(p.strengths),points:JSON.parse(p.guesses).points})).sort((a,b)=>b.points-a.points);
  return reply(data);
}

async function adnCard(game,secret){const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('card:'+game+':'+secret));return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');}
