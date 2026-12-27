// Backend de Reinvención del equipo (reconstruido desde el contrato de public/reinvencion.js v115).
// Sin imports: se concatena en dist/server/index.js y también se importa desde api.js en Node.

const rinSaboteurs = ['juez', 'evitador', 'controlador', 'logro', 'racional', 'vigilante', 'complaciente', 'inquieto', 'perfeccionista', 'victima'];
const rinPowers = ['empatia', 'explorar', 'innovar', 'navegar', 'activar'];
const rinBoardPhases = ['review', 'plan', 'do', 'check', 'act'];
const rinNotePhases = ['plan', 'do', 'check', 'act'];
const rinReviewRatings = ['attendance', 'challenges', 'credibility', 'openness', 'agreements', 'progress', 'perspective',
  'followThrough', 'mutualBenefit', 'trust', 'communication', 'honesty', 'alignment', 'differences'];
const rinReviewNotes = ['opportunity', 'behavior', 'commitment'];
const rinDecisions = ['Mantener', 'Ajustar', 'Probar otra práctica'];

const rinReply = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
const rinFailure = (message, status = 400) => rinReply({ error: message }, status);
const rinToken = () => crypto.randomUUID().replaceAll('-', '');
const rinKeyPattern = /^[a-f0-9]{32}$/;
const rinCleanCode = value => typeof value === 'string' ? value.replace(/[-\s]/g, '').toLowerCase() : '';
const rinRetosCode = value => /^ret[a-f0-9]{16}$/.test(rinCleanCode(value)) ? rinCleanCode(value).slice(3) : '';
const rinText = (value, limit, optional = false) => typeof value === 'string' && value.length <= limit &&
  (optional || value.trim().length > 0);
const rinScore = value => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 10;
const rinStrengthIndex = value => Number.isInteger(value) && value >= 0 && value < 24;
const rinValidDate = date => typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) &&
  Number.isFinite(Date.parse(date)) && new Date(date).toISOString().slice(0, 10) === date;

async function rinResponseId(sessionId, participantKey) {
  const value = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(sessionId + ':' + participantKey));
  return Array.from(new Uint8Array(value).slice(0, 16), byte => byte.toString(16).padStart(2, '0')).join('');
}

async function rinRoster(db, sessionId) {
  const rows = await db.all(`SELECT p.participant_key AS member_key, json_extract(p.response, '$.name') AS name,
      json_extract(p.response, '$.strengths') AS strengths, n.number, 0 AS guest
    FROM participants p JOIN retos_roster n ON n.session_id = p.session_id AND n.member_key = p.participant_key
    WHERE p.session_id = ?
    UNION ALL
    SELECT g.participant_key, g.name, g.strengths, n.number, 1 AS guest FROM challenge_guests g
      JOIN retos_roster n ON n.session_id = g.session_id AND n.member_key = g.participant_key
    WHERE g.session_id = ? ORDER BY number`, sessionId, sessionId);
  return Promise.all(rows.map(async row => ({
    key: row.member_key,
    id: await rinResponseId(sessionId, row.member_key),
    name: row.name ?? 'Integrante',
    number: row.number,
    guest: Boolean(row.guest),
    storedStrengths: row.strengths,
    strengths: [...new Set(JSON.parse(row.strengths || '[]') || [])].filter(rinStrengthIndex).slice(0, 5),
  })));
}

async function rinReceipt(db, sessionId) {
  const row = await db.first('SELECT * FROM room_results WHERE session_id = ?', sessionId);
  if (!row) return null;
  const analysis = JSON.parse(row.analysis);
  const result = JSON.parse(row.payload);
  return {
    ...result,
    sentAt: row.sent_at,
    finishedAt: row.finished_at,
    reflections: Array.isArray(analysis) ? analysis : (analysis.reflections || []),
    plan: analysis.plan ?? null,
    conclusions: analysis.conclusions ?? [],
    selections: analysis.selections ?? null,
    dialogueAt: analysis.dialogueAt ?? null,
    version: row.analysis_version,
  };
}

function rinRetosActions(retos) {
  const actions = Array.isArray(retos.goal?.actions)
    ? retos.goal.actions.filter(item => typeof item?.action === 'string' && item.action.trim()) : [];
  if (!actions.length && typeof retos.action === 'string' && retos.action.trim()) actions.push({ action: retos.action });
  return actions;
}

async function rinContext(db, sessionId, receipt, members) {
  const wheel = {
    factors: Array.isArray(receipt?.factors) ? receipt.factors : [],
    summary: Array.isArray(receipt?.summary) ? receipt.summary : [],
    conclusions: receipt?.conclusions ?? [],
    plan: receipt?.plan ?? [],
  };
  const row = await db.first(`SELECT round, step, focus, reason, action, matrix, goal, chosen_proposal
    FROM team_challenges WHERE session_id = ?`, sessionId);
  if (!row || row.step < 4 || !row.goal) return { eligible: false, wheel, retos: null };
  const goal = JSON.parse(row.goal);
  let chosen = row.chosen_proposal ? JSON.parse(row.chosen_proposal) : null;
  if (chosen && chosen.idea === undefined && chosen.contribution === undefined) {
    const cards = await db.all('SELECT participant_key, area, strength, idea, contribution FROM challenge_cards WHERE session_id = ?', sessionId);
    const author = members.find(person => (person.name + ' · ' + person.number) === chosen.name);
    const card = author ? cards.find(item => item.participant_key === author.key && item.area === chosen.area) : null;
    if (card) chosen = { ...chosen, idea: card.idea, contribution: card.contribution, strength: card.strength };
  }
  const commitmentRows = await db.all('SELECT participant_key, commitment FROM challenge_commitments WHERE session_id = ? ORDER BY rowid', sessionId);
  const byKey = new Map(members.map(person => [person.key, person]));
  return {
    eligible: true,
    wheel,
    retos: {
      focus: row.focus,
      reason: row.reason,
      action: row.action,
      matrix: row.matrix ? JSON.parse(row.matrix) : {},
      chosen,
      goal: {
        objective: goal.objective,
        indicator: goal.indicator,
        deadline: goal.deadline,
        date: goal.date,
        actions: Array.isArray(goal.actions) ? goal.actions : [],
      },
      commitments: commitmentRows.filter(item => byKey.has(item.participant_key)).map(item => {
        const stored = JSON.parse(item.commitment);
        return {
          member: byKey.get(item.participant_key).id,
          behavior: stored.behavior,
          date: stored.date,
          learn: stored.learn,
          when: stored.when,
          evidence: stored.evidence,
          strength: stored.strength,
          buddy: stored.buddy,
          buddyName: stored.buddyName,
        };
      }),
    },
  };
}

async function rinState(db, session, roundRow, coach, members, ownMember, ownRow, context) {
  const rows = await db.all('SELECT member_key, reflection, shared FROM reinvencion_own WHERE session_id = ?', session.id);
  const byKey = new Map(rows.map(row => [row.member_key, row]));
  const noteRows = await db.all(`SELECT phase, author_name, note FROM reinvencion_notes
    WHERE session_id = ? ORDER BY created_at, rowid`, session.id);
  const cards = [];
  const processReviews = [];
  const progress = [];
  for (const person of members) {
    const stored = byKey.get(person.key);
    let reflection = {};
    let shared = null;
    try { reflection = stored ? JSON.parse(stored.reflection || '{}') : {}; } catch { reflection = {}; }
    try { shared = stored?.shared ? JSON.parse(stored.shared) : null; } catch { shared = null; }
    if (shared) cards.push({ member: person.id, ...shared });
    if (reflection.processReviewSent) processReviews.push({ member: person.id, ...reflection.processReviewSent });
    progress.push({
      member: person.id,
      reflected: Array.isArray(reflection.scores) && reflection.scores.length > 0,
      practiced: Object.values(reflection.answers ?? {}).some(answer => answer && answer.power && answer.nextResponse),
      reviewed: Boolean(reflection.processReview),
    });
  }
  let own = null;
  if (!coach && ownMember) {
    let reflection = null;
    let shared = null;
    if (ownRow) {
      const parsed = JSON.parse(ownRow.reflection || '{}');
      reflection = Object.keys(parsed).length ? parsed : null;
      shared = ownRow.shared ? JSON.parse(ownRow.shared) : null;
    }
    own = { id: ownMember.id, reflection, shared };
  }
  return {
    team: session.name,
    enabled: Boolean(roundRow.enabled),
    round: roundRow.round,
    revision: roundRow.revision,
    archived: Boolean(roundRow.archived || session.archived_at),
    openedAt: roundRow.opened_at ?? null,
    code: roundRow.enabled ? 'RET-' + roundRow.access_code : null,
    context,
    roster: members.map(({ id, name, strengths }) => ({ id, name, strengths })),
    own,
    cards,
    phaseNotes: noteRows.map(row => ({ phase: row.phase, author: row.author_name, note: row.note })),
    board: JSON.parse(roundRow.board || '{}'),
    progress,
    processReviews: coach ? processReviews : [],
  };
}

export async function reinvencionHandler({ request, url, method, db, session, coach }) {
  const id = session.id;
  const origin = request.headers.get('Origin');
  if (method !== 'GET' && origin && origin !== url.origin) return rinFailure('Solicitud no válida.', 403);
  let roundRow = await db.first('SELECT * FROM reinvencion_rounds WHERE session_id = ?', id);
  const members = await rinRoster(db, id);
  const browserKey = request.headers.get('X-Participant-Key') || '';
  const submittedCode = rinRetosCode(request.headers.get('X-Retos-Code') || '');
  const ownMember = members.find(person => person.key === browserKey) || null;

  if (method === 'GET') {
    if (!coach) {
      if (!rinKeyPattern.test(browserKey)) return rinFailure('Ingresa con el código de Retos de tu equipo.', 403);
      if (!roundRow || !roundRow.enabled || roundRow.access_code !== submittedCode) {
        return rinFailure('Ingresa con el código de Reinvención de tu equipo.', 403);
      }
      if (!ownMember) return rinFailure('Primero completa tu acceso en Retos del equipo.', 403);
      if (session.archived_at || session.group_deleted_at) {
        return rinFailure('La ronda de Reinvención está archivada o cerrada.', 410);
      }
    }
    const receipt = await rinReceipt(db, id);
    const context = await rinContext(db, id, receipt, members);
    if (!context.eligible) return rinFailure('El equipo aún no ha guardado la meta SMART en Retos.', 409);
    if (!roundRow) {
      if (!coach) return rinFailure('Reinvención todavía no está habilitada para este equipo.', 409);
      const now = Date.now();
      await db.run(`INSERT INTO reinvencion_rounds (session_id, access_code, enabled, round, revision, archived, board, created_at, updated_at)
        VALUES (?, ?, 0, 1, 0, 0, '{}', ?, ?) ON CONFLICT(session_id) DO NOTHING`, id, rinToken().slice(0, 16), now, now);
      roundRow = await db.first('SELECT * FROM reinvencion_rounds WHERE session_id = ?', id);
    }
    if (!coach && !roundRow.enabled) return rinFailure('Reinvención todavía no está habilitada para este equipo.', 409);
    const ownRow = ownMember
      ? await db.first('SELECT * FROM reinvencion_own WHERE session_id = ? AND member_key = ?', id, ownMember.key) : null;
    return rinReply(await rinState(db, session, roundRow, coach, members, ownMember, ownRow, context));
  }

  if (method !== 'PUT') return rinFailure('Operación no disponible.', 405);
  let payload;
  try {
    const raw = await request.text();
    if (raw.length > 80000) return rinFailure('La información enviada es demasiado grande.');
    payload = JSON.parse(raw || '{}');
  } catch {
    return rinFailure('Revisa la información enviada.');
  }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return rinFailure('Revisa la información enviada.');

  if (payload.kind === 'enable') {
    if (!coach) return rinFailure('Solo el coach puede habilitar Reinvención.', 403);
    const context = await rinContext(db, id, await rinReceipt(db, id), members);
    if (!context.eligible) return rinFailure('Primero el equipo debe guardar la meta SMART en Retos.', 409);
    if (session.archived_at || session.group_deleted_at) return rinFailure('La sesión ya no está disponible.', 410);
    if (!roundRow) {
      const now = Date.now();
      await db.run(`INSERT INTO reinvencion_rounds (session_id, access_code, enabled, round, revision, archived, board, created_at, updated_at)
        VALUES (?, ?, 0, 1, 0, 0, '{}', ?, ?) ON CONFLICT(session_id) DO NOTHING`, id, rinToken().slice(0, 16), now, now);
      roundRow = await db.first('SELECT * FROM reinvencion_rounds WHERE session_id = ?', id);
    }
    if (!Number.isInteger(payload.round) || payload.round !== roundRow.round) {
      return rinFailure('La ronda cambió. Actualiza la pantalla para continuar.', 409);
    }
    const now = Date.now();
    await db.run(`UPDATE reinvencion_rounds SET enabled = 1, opened_at = COALESCE(opened_at, ?), updated_at = ?, revision = revision + 1
      WHERE session_id = ?`, now, now, id);
    return rinReply({ saved: true });
  }

  if (!roundRow) return rinFailure('Reinvención todavía no está habilitada para este equipo.', 409);
  const invitation = Boolean(roundRow.enabled && roundRow.access_code === submittedCode &&
    !session.archived_at && !session.group_deleted_at);
  if (!coach) {
    if (!rinKeyPattern.test(browserKey) || !submittedCode || !invitation) {
      return rinFailure('Ingresa con el código de Reinvención de tu equipo.', 403);
    }
    if (!ownMember) return rinFailure('Primero completa tu acceso en Retos del equipo.', 403);
  }
  if (!Number.isInteger(payload.round) || payload.round !== roundRow.round) {
    return rinFailure('La ronda cambió. Actualiza la pantalla para continuar.', 409);
  }
  if (!roundRow.enabled) return rinFailure('Reinvención todavía no está habilitada para este equipo.', 409);
  if (roundRow.archived || session.archived_at || session.group_deleted_at) {
    return rinFailure('La ronda de Reinvención está archivada o cerrada.', 410);
  }

  const bump = () => db.run('UPDATE reinvencion_rounds SET revision = revision + 1, updated_at = ? WHERE session_id = ?', Date.now(), id);
  const loadOwn = async () => {
    const row = await db.first('SELECT reflection, shared FROM reinvencion_own WHERE session_id = ? AND member_key = ?', id, ownMember.key);
    return {
      reflection: row ? JSON.parse(row.reflection || '{}') : {},
      shared: row?.shared ? JSON.parse(row.shared) : null,
    };
  };
  const saveOwn = own => db.run(`INSERT INTO reinvencion_own (session_id, member_key, reflection, shared, updated_at)
    VALUES (?, ?, ?, ?, ?) ON CONFLICT(session_id, member_key) DO UPDATE SET
      reflection = excluded.reflection, shared = excluded.shared, updated_at = excluded.updated_at`,
  id, ownMember.key, JSON.stringify(own.reflection), own.shared ? JSON.stringify(own.shared) : null, Date.now());

  if (payload.kind === 'board') {
    if (!coach) return rinFailure('Solo el coach puede guardar el tablero PHVA.', 403);
    const { phase, values, revision } = payload;
    if (!rinBoardPhases.includes(phase)) return rinFailure('La fase del PHVA no es válida.');
    if (!Number.isInteger(revision)) return rinFailure('Revisa la versión del tablero antes de guardar.');
    if (revision !== roundRow.revision) {
      return rinFailure('El tablero cambió. Actualiza la pantalla antes de guardar.', 409);
    }
    const board = JSON.parse(roundRow.board || '{}');
    const position = rinBoardPhases.indexOf(phase);
    if (board[phase] || (position > 0 && !board[rinBoardPhases[position - 1]])) {
      return rinFailure('Completa los pasos del PHVA en orden antes de guardar esta fase.', 409);
    }
    if (!values || typeof values !== 'object' || Array.isArray(values)) return rinFailure('Revisa la información de la fase.');
    let saved;
    if (phase === 'review') {
      if (!['progress', 'evidence', 'situation'].every(key => rinText(values[key], 900))) {
        return rinFailure('Completa los tres campos de la revisión (hasta 900 caracteres cada uno).');
      }
      saved = { progress: values.progress.trim(), evidence: values.evidence.trim(), situation: values.situation.trim() };
    } else if (phase === 'plan') {
      if (!['behavior', 'baseline', 'target'].every(key => rinText(values[key], 900))) {
        return rinFailure('Completa la conducta, el punto de partida y el resultado esperado (hasta 900 caracteres cada uno).');
      }
      const context = await rinContext(db, id, await rinReceipt(db, id), members);
      if (!context.eligible) return rinFailure('La meta SMART de Retos ya no está disponible.', 409);
      const actions = rinRetosActions(context.retos);
      const actionId = typeof values.actionId === 'string' ? values.actionId : String(values.actionId ?? '');
      const chosen = actions.find((_, index) => String(index) === actionId);
      if (!chosen) return rinFailure('Elige una acción de Retos para retomar en el plan.');
      const owner = members.find(person => person.id === values.owner);
      if (!owner) return rinFailure('Elige un responsable del equipo.');
      const strength = Number(values.strength);
      const allowedStrengths = new Set(members.flatMap(person => person.strengths));
      if (!Number.isInteger(strength) || !allowedStrengths.has(strength)) {
        return rinFailure('Elige una fortaleza de carácter del equipo.');
      }
      if (!rinPowers.includes(values.power)) return rinFailure('Elige un poder del Sabio.');
      if (!rinValidDate(values.date)) return rinFailure('Indica una fecha de revisión válida.');
      saved = {
        actionId, sourceAction: chosen.action, objective: context.retos.goal.objective, indicator: context.retos.goal.indicator,
        behavior: values.behavior.trim(), baseline: values.baseline.trim(), target: values.target.trim(),
        owner: owner.id, strength, power: values.power, date: values.date,
      };
    } else if (phase === 'do') {
      if (!rinText(values.trial, 900)) return rinFailure('Cuenta qué hicimos, cuándo y qué ocurrió (hasta 900 caracteres).');
      saved = { trial: values.trial.trim() };
    } else if (phase === 'check') {
      if (!['result', 'evidence'].every(key => rinText(values[key], 900))) {
        return rinFailure('Completa el resultado observado y la evidencia (hasta 900 caracteres cada uno).');
      }
      saved = { result: values.result.trim(), evidence: values.evidence.trim() };
    } else {
      if (!rinDecisions.includes(values.decision)) return rinFailure('Elige la decisión del equipo.');
      if (!rinText(values.next, 900)) return rinFailure('Escribe el siguiente paso para revisar en Logros (hasta 900 caracteres).');
      saved = { decision: values.decision, next: values.next.trim() };
    }
    board[phase] = saved;
    const result = await db.run(`UPDATE reinvencion_rounds SET board = ?, revision = revision + 1, updated_at = ?
      WHERE session_id = ? AND revision = ?`, JSON.stringify(board), Date.now(), id, revision);
    if (!Number(result.meta?.changes ?? result.changes)) {
      return rinFailure('El tablero cambió. Actualiza la pantalla antes de guardar.', 409);
    }
    return rinReply({ saved: true });
  }

  if (payload.kind === 'phase-note') {
    const { phase, noteId, note } = payload;
    if (!rinNotePhases.includes(phase)) return rinFailure('La nota debe pertenecer a una fase del PHVA.');
    if (typeof noteId !== 'string' || !/^[a-f0-9]{32}$/.test(noteId)) return rinFailure('Actualiza la pantalla para guardar la nota.');
    if (!rinText(note, 1600)) return rinFailure('Escribe una nota de hasta 1600 caracteres antes de guardarla.');
    const authorKind = coach ? 'coach' : 'member';
    const authorKey = coach ? 'coach' : ownMember.key;
    const authorName = coach ? 'Coach' : ownMember.name;
    const existing = await db.first('SELECT author_kind, author_key FROM reinvencion_notes WHERE session_id = ? AND note_id = ?', id, noteId);
    const now = Date.now();
    if (existing) {
      if (existing.author_kind !== authorKind || existing.author_key !== authorKey) {
        return rinFailure('Esa nota pertenece a otra persona.', 403);
      }
      await db.run('UPDATE reinvencion_notes SET note = ?, updated_at = ? WHERE session_id = ? AND note_id = ?',
        note.trim(), now, id, noteId);
    } else {
      await db.run(`INSERT INTO reinvencion_notes (session_id, note_id, phase, author_kind, author_key, author_name, note, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`, id, noteId, phase, authorKind, authorKey, authorName, note.trim(), now, now);
    }
    await bump();
    return rinReply({ saved: true });
  }

  if (['profile', 'practice', 'share', 'withdraw', 'process-review'].includes(payload.kind) && coach) {
    return rinFailure('Esta acción corresponde a un integrante del equipo.', 403);
  }

  if (payload.kind === 'profile') {
    const { scores, answers } = payload;
    if (!Array.isArray(scores) || !scores.length || scores.length > rinSaboteurs.length) {
      return rinFailure('Selecciona los saboteadores que quieres registrar.');
    }
    const seen = new Set();
    for (const row of scores) {
      if (!row || !rinSaboteurs.includes(row.id) || seen.has(row.id) || !rinScore(row.score)) {
        return rinFailure('Revisa los saboteadores y sus puntajes (0 a 10).');
      }
      seen.add(row.id);
    }
    if (!answers || typeof answers !== 'object' || Array.isArray(answers)) return rinFailure('Responde las preguntas de reflexión.');
    const prior = await loadOwn();
    const oldAnswers = prior.reflection.answers ?? {};
    const nextAnswers = {};
    for (const { id: saboteur } of scores) {
      const input = answers[saboteur];
      if (!input || typeof input !== 'object' || !['situation', 'reaction', 'teamEffect'].every(key =>
        typeof input[key] === 'string' && input[key].length <= 600)) {
        return rinFailure('Escribe tu reflexión de hasta 600 caracteres por pregunta.');
      }
      const previous = oldAnswers[saboteur] ?? {};
      const next = { ...previous };
      for (const key of ['situation', 'reaction', 'teamEffect']) next[key] = input[key].trim();
      nextAnswers[saboteur] = next;
    }
    prior.reflection = { ...prior.reflection, scores: scores.map(({ id: saboteur, score }) => ({ id: saboteur, score })), answers: nextAnswers };
    prior.shared = null;
    await saveOwn(prior);
    await bump();
    return rinReply({ saved: true });
  }

  if (payload.kind === 'practice') {
    const own = await loadOwn();
    const scores = own.reflection.scores ?? [];
    if (!scores.length) return rinFailure('Guarda primero tu reflexión para elegir qué practicar.');
    const exercises = payload.exercises;
    if (!exercises || typeof exercises !== 'object' || Array.isArray(exercises)) {
      return rinFailure('Elige un poder y escribe qué dirías o harías.');
    }
    const ids = scores.map(row => row.id);
    const entries = Object.entries(exercises);
    if (!entries.length) return rinFailure('Elige un poder y escribe qué dirías o harías para guardar tu primer ensayo.');
    for (const [saboteur, exercise] of entries) {
      if (!ids.includes(saboteur) || !exercise || typeof exercise !== 'object' || Array.isArray(exercise)) {
        return rinFailure('Revisa los ensayos: el saboteador ya no está en tu ficha.');
      }
      const power = exercise.power ?? '';
      const nextResponse = exercise.nextResponse ?? '';
      if ((power !== '' && !rinPowers.includes(power)) || typeof nextResponse !== 'string' || nextResponse.length > 600 ||
          (!power && !nextResponse.trim())) {
        return rinFailure('Elige un poder del Sabio y escribe tu respuesta de hasta 600 caracteres.');
      }
      const prior = own.reflection.answers?.[saboteur] ?? {};
      own.reflection.answers = {
        ...(own.reflection.answers ?? {}),
        [saboteur]: { ...prior, power, nextResponse: nextResponse.trim() },
      };
    }
    await saveOwn(own);
    await bump();
    return rinReply({ saved: true });
  }

  if (payload.kind === 'share') {
    const own = await loadOwn();
    const scores = own.reflection.scores ?? [];
    const row = scores.find(item => item.id === payload.saboteur);
    if (!row) return rinFailure('Guarda primero tu ficha personal para preparar esta tarjeta.');
    if (!ownMember.strengths.includes(payload.strength)) return rinFailure('Elige una de tus fortalezas de carácter.');
    if (!rinPowers.includes(payload.power)) return rinFailure('Elige un poder del Sabio.');
    if (![payload.behavior, payload.response, payload.support].every(value => rinText(value, 600))) {
      return rinFailure('Completa cómo se manifiesta, tu respuesta y la ayuda que pides (hasta 600 caracteres).');
    }
    if (payload.showScore !== undefined && typeof payload.showScore !== 'boolean') return rinFailure('Revisa la tarjeta que quieres compartir.');
    const card = {
      saboteur: payload.saboteur,
      strength: payload.strength,
      power: payload.power,
      behavior: payload.behavior.trim(),
      response: payload.response.trim(),
      support: payload.support.trim(),
    };
    if (payload.showScore === true) card.score = row.score;
    own.shared = card;
    await saveOwn(own);
    await bump();
    return rinReply({ saved: true });
  }

  if (payload.kind === 'withdraw') {
    const own = await loadOwn();
    own.shared = null;
    await saveOwn(own);
    await bump();
    return rinReply({ saved: true });
  }

  if (payload.kind === 'process-review') {
    const { ratings, notes, send } = payload;
    if (!ratings || typeof ratings !== 'object' || Array.isArray(ratings) || !rinReviewRatings.every(key =>
      Number.isInteger(ratings[key]) && ratings[key] >= 1 && ratings[key] <= 100)) {
      return rinFailure('Califica cada enunciado con un número entero de 1 a 100.');
    }
    if (!notes || typeof notes !== 'object' || Array.isArray(notes) || !rinReviewNotes.every(key => rinText(notes[key], 600))) {
      return rinFailure('Completa tu próximo paso: qué mejorar, qué comportamiento practicar y tu compromiso.');
    }
    const review = {
      ratings: Object.fromEntries(rinReviewRatings.map(key => [key, ratings[key]])),
      notes: Object.fromEntries(rinReviewNotes.map(key => [key, notes[key].trim()])),
      at: Date.now(),
    };
    const own = await loadOwn();
    own.reflection = {
      ...own.reflection,
      processReview: review,
      ...(send === true ? { processReviewSent: review } : {}),
    };
    await saveOwn(own);
    await bump();
    return rinReply({ saved: true });
  }

  return rinFailure('Esta acción corresponde a otro rol o paso de la sesión.', 403);
}
