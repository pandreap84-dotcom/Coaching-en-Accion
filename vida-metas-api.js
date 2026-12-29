// Backend reconstruido de la Matriz de metas personales (vida-metas.*).
// No se recuperó el módulo original; este archivo implementa el CRUD documentado en el informe.
// Sin imports: se concatena en dist/server/index.js y también se importa desde api.js en Node.

const lifeGoalStatuses = ['No iniciada', 'En curso', 'Lograda', 'Pausada'];
const lifeGoalIdPattern = /^[a-f0-9]{32}$/;
const lifeGoalToken = () => crypto.randomUUID().replaceAll('-', '');
const lifeGoalJson = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
const lifeGoalFailure = (message, status = 400) => lifeGoalJson({ error: message }, status);
const lifeGoalDate = value => value === '' || (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value);
const lifeGoalText = (value, limit, optional = false) => typeof value === 'string' && value.length <= limit &&
  (optional || value.trim().length > 0);

async function lifeGoalBody(request, limit = 20000) {
  const raw = await request.text();
  if (raw.length > limit) throw new RangeError();
  return raw ? JSON.parse(raw) : {};
}

function lifeGoalFromRow(row) {
  return {
    id: row.id, processId: row.process_id, position: row.position, area: row.area, goal: row.goal,
    indicator: row.indicator, deadline: row.deadline, actions: row.actions, status: row.status,
  };
}

function lifeGoalValidate(payload) {
  if (!lifeGoalText(payload?.area, 100) || !lifeGoalText(payload?.goal, 600) ||
      !lifeGoalText(payload?.indicator ?? '', 400, true) || !lifeGoalText(payload?.actions ?? '', 1200, true) ||
      !lifeGoalDate(payload?.deadline ?? '') || !lifeGoalStatuses.includes(payload?.status)) {
    return null;
  }
  return {
    area: payload.area.trim().normalize('NFC'),
    goal: payload.goal.trim().normalize('NFC'),
    indicator: (payload.indicator ?? '').trim().normalize('NFC'),
    deadline: payload.deadline ?? '',
    actions: (payload.actions ?? '').trim().normalize('NFC'),
    status: payload.status,
  };
}

async function lifeGoalList(db) {
  const [processes, goals] = await Promise.all([
    db.all('SELECT id, name, created_at, updated_at FROM life_goal_processes ORDER BY created_at DESC, rowid DESC'),
    db.all(`SELECT id, process_id, position, area, goal, indicator, deadline, actions, status
      FROM life_goals ORDER BY process_id, position, rowid`),
  ]);
  const byProcess = new Map();
  for (const row of goals) {
    if (!byProcess.has(row.process_id)) byProcess.set(row.process_id, []);
    byProcess.get(row.process_id).push(lifeGoalFromRow(row));
  }
  return processes.map(row => ({
    id: row.id, name: row.name, createdAt: row.created_at, updatedAt: row.updated_at,
    goals: byProcess.get(row.id) || [],
  }));
}

export async function lifeGoalsApi(request, db, { coach = false } = {}) {
  const url = new URL(request.url);
  const method = request.method;
  const origin = request.headers.get('Origin');
  if (method !== 'GET' && origin && origin !== url.origin) return lifeGoalFailure('Solicitud no válida.', 403);
  if (!coach) return lifeGoalFailure('Inicia sesión con tu usuario y contraseña.', 401);

  if (method === 'GET') return lifeGoalJson({ processes: await lifeGoalList(db) });

  if (method === 'POST') {
    let payload;
    try { payload = await lifeGoalBody(request); } catch { return lifeGoalFailure('Revisa los datos enviados.'); }
    if (payload?.kind === 'process') {
      if (!lifeGoalText(payload.name, 100)) return lifeGoalFailure('Escribe el nombre de la matriz (hasta 100 caracteres).');
      const id = lifeGoalToken();
      const now = Date.now();
      const name = payload.name.trim().normalize('NFC');
      await db.run('INSERT INTO life_goal_processes (id, name, created_at, updated_at) VALUES (?, ?, ?, ?)', id, name, now, now);
      return lifeGoalJson({ saved: true, process: { id, name, createdAt: now, updatedAt: now, goals: [] } }, 201);
    }
    if (payload?.kind === 'goal') {
      const processId = payload.processId;
      if (!lifeGoalIdPattern.test(processId || '') || !await db.first('SELECT 1 FROM life_goal_processes WHERE id = ?', processId)) {
        return lifeGoalFailure('Elige una matriz de metas válida.', 404);
      }
      const values = lifeGoalValidate(payload);
      if (!values) {
        return lifeGoalFailure('Revisa área, meta, indicador, plazo, acciones y estado. La meta es obligatoria (hasta 600 caracteres).');
      }
      const next = await db.first('SELECT COALESCE(MAX(position), 0) + 1 AS position FROM life_goals WHERE process_id = ?', processId);
      const id = lifeGoalToken();
      await db.run(`INSERT INTO life_goals (id, process_id, position, area, goal, indicator, deadline, actions, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`, id, processId, next.position, values.area, values.goal,
      values.indicator, values.deadline, values.actions, values.status);
      await db.run('UPDATE life_goal_processes SET updated_at = ? WHERE id = ?', Date.now(), processId);
      return lifeGoalJson({ saved: true, goal: { id, processId, position: next.position, ...values } }, 201);
    }
    return lifeGoalFailure('Indica si quieres crear una matriz o una meta.');
  }

  if (method === 'PUT') {
    let payload;
    try { payload = await lifeGoalBody(request); } catch { return lifeGoalFailure('Revisa los datos enviados.'); }
    if (payload?.kind === 'process') {
      if (!lifeGoalIdPattern.test(payload.id || '')) return lifeGoalFailure('No encontramos esa matriz.', 404);
      if (!lifeGoalText(payload.name, 100)) return lifeGoalFailure('Escribe el nombre de la matriz (hasta 100 caracteres).');
      const result = await db.run('UPDATE life_goal_processes SET name = ?, updated_at = ? WHERE id = ?',
        payload.name.trim().normalize('NFC'), Date.now(), payload.id);
      if (!Number(result.meta?.changes ?? result.changes)) return lifeGoalFailure('No encontramos esa matriz.', 404);
      return lifeGoalJson({ saved: true });
    }
    if (payload?.kind === 'goal') {
      if (!lifeGoalIdPattern.test(payload.id || '')) return lifeGoalFailure('No encontramos esa meta.', 404);
      const existing = await db.first('SELECT * FROM life_goals WHERE id = ?', payload.id);
      if (!existing) return lifeGoalFailure('No encontramos esa meta.', 404);
      const values = lifeGoalValidate({
        area: payload.area ?? existing.area, goal: payload.goal ?? existing.goal,
        indicator: payload.indicator ?? existing.indicator, deadline: payload.deadline ?? existing.deadline,
        actions: payload.actions ?? existing.actions, status: payload.status ?? existing.status,
      });
      if (!values) {
        return lifeGoalFailure('Revisa área, meta, indicador, plazo, acciones y estado. La meta es obligatoria (hasta 600 caracteres).');
      }
      await db.run(`UPDATE life_goals SET area = ?, goal = ?, indicator = ?, deadline = ?, actions = ?, status = ?
        WHERE id = ?`, values.area, values.goal, values.indicator, values.deadline, values.actions, values.status, payload.id);
      await db.run('UPDATE life_goal_processes SET updated_at = ? WHERE id = ?', Date.now(), existing.process_id);
      return lifeGoalJson({ saved: true });
    }
    return lifeGoalFailure('Indica si quieres actualizar una matriz o una meta.');
  }

  if (method === 'DELETE') {
    const processId = url.searchParams.get('proceso');
    const goalId = url.searchParams.get('meta');
    if (goalId !== null) {
      if (!lifeGoalIdPattern.test(goalId)) return lifeGoalFailure('No encontramos esa meta.', 404);
      const goal = await db.first('SELECT process_id FROM life_goals WHERE id = ?', goalId);
      if (!goal) return lifeGoalFailure('No encontramos esa meta.', 404);
      await db.batch([
        ['DELETE FROM life_goals WHERE id = ?', goalId],
        ['UPDATE life_goal_processes SET updated_at = ? WHERE id = ?', Date.now(), goal.process_id],
      ]);
      return lifeGoalJson({ deleted: true });
    }
    if (processId !== null) {
      if (!lifeGoalIdPattern.test(processId)) return lifeGoalFailure('No encontramos esa matriz.', 404);
      const process = await db.first('SELECT 1 FROM life_goal_processes WHERE id = ?', processId);
      if (!process) return lifeGoalFailure('No encontramos esa matriz.', 404);
      await db.batch([
        ['DELETE FROM life_goals WHERE process_id = ?', processId],
        ['DELETE FROM life_goal_processes WHERE id = ?', processId],
      ]);
      await Promise.resolve()
        .then(() => db.run('DELETE FROM process_session_links WHERE tool_key = ? AND session_id = ?', 'metas-vida', processId))
        .catch(err => (/no such table/i.test(String(err?.message || err || '')) ? null : Promise.reject(err)));
      return lifeGoalJson({ deleted: true });
    }
    return lifeGoalFailure('Indica la matriz o la meta que quieres eliminar.');
  }

  return lifeGoalFailure('Operación no disponible.', 405);
}
