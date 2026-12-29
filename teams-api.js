// Backend de Equipos de trabajo y vínculos entre sesiones (Coaching de Equipos, versión 120).
// Sin imports: se concatena en dist/server/index.js y también se importa desde api.js en Node.

const tmsTools = ['rueda', 'diagnostico', 'adn', 'logros'];
const tmsIdPattern = /^[a-z0-9_]{6,48}$/;
const tmsReply = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
const tmsFailure = (message, status = 400) => tmsReply({ error: message }, status);
const tmsToken = () => crypto.randomUUID().replaceAll('-', '');
const tmsText = (value, limit) => typeof value === 'string' && value.length <= limit ? value.trim().normalize('NFC') : null;
const tmsParse = (raw, fallback) => {
  try { return raw ? JSON.parse(raw) : fallback; } catch { return fallback; }
};

async function tmsBody(request, limit = 80000) {
  const raw = await request.text();
  if (raw.length > limit) throw Object.assign(new Error('La información enviada es demasiado grande.'), { tmsStatus: 413 });
  if (!raw) return {};
  const data = JSON.parse(raw);
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw Object.assign(new Error('Revisa la información enviada.'), { tmsStatus: 400 });
  }
  return data;
}

function tmsCleanMembers(input) {
  if (!Array.isArray(input) || input.length > 50) return null;
  const members = [];
  for (const item of input) {
    if (!item || typeof item !== 'object') return null;
    const name = tmsText(item.name ?? '', 100);
    const role = tmsText(item.role ?? '', 120);
    if (!name || role === null) return null;
    const rawStrengths = Array.isArray(item.strengths) ? item.strengths : [];
    const strengths = rawStrengths.map(v => tmsText(v, 80)).filter(Boolean).slice(0, 5);
    members.push({ name, role, strengths });
  }
  return members;
}

function tmsCleanBaseline(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return {};
  const out = {};
  if (input.wheel && typeof input.wheel === 'object') {
    const factors = Array.isArray(input.wheel.factors)
      ? input.wheel.factors
        .filter(item => item && typeof item === 'object')
        .map(item => ({
          name: tmsText(item.name ?? '', 80) || '',
          score: typeof item.score === 'number' && item.score >= 1 && item.score <= 10 ? Number(item.score) : null,
        }))
        .filter(item => item.name)
        .slice(0, 14)
      : [];
    out.wheel = {
      date: tmsText(input.wheel.date ?? '', 40) || '',
      note: tmsText(input.wheel.note ?? '', 400) || '',
      factors,
    };
  }
  if (input.retos && typeof input.retos === 'object') {
    out.retos = {
      focus: tmsText(input.retos.focus ?? '', 120) || '',
      smartGoal: tmsText(input.retos.smartGoal ?? '', 600) || '',
      indicator: tmsText(input.retos.indicator ?? '', 400) || '',
    };
  }
  if (input.reinvencion && typeof input.reinvencion === 'object') {
    out.reinvencion = {
      date: tmsText(input.reinvencion.date ?? '', 40) || '',
      bridgeToLogros: tmsText(input.reinvencion.bridgeToLogros ?? '', 900) || '',
    };
  }
  return out;
}

const tmsMissingTable = err => /no such table/i.test(String(err?.message || err || ''));

export async function teamsLinkSession(db, teamId, tool, sessionId) {
  if (!teamId || !tmsIdPattern.test(teamId) || !tmsTools.includes(tool) || !sessionId) return false;
  try {
    const team = await db.first('SELECT id FROM coaching_teams WHERE id = ?', teamId);
    if (!team) return false;
    await db.run(
      `INSERT INTO team_session_links (team_id, tool, session_id, linked_at) VALUES (?, ?, ?, ?)
       ON CONFLICT(tool, session_id) DO UPDATE SET team_id = excluded.team_id, linked_at = excluded.linked_at`,
      teamId, tool, String(sessionId), Date.now()
    );
    return true;
  } catch (error) {
    if (tmsMissingTable(error)) return false;
    throw error;
  }
}

export async function teamsLogrosSnapshot(db, teamId) {
  if (!teamId || !tmsIdPattern.test(teamId)) return null;
  let team = null;
  try {
    team = await db.first('SELECT * FROM coaching_teams WHERE id = ?', teamId);
  } catch (error) {
    if (tmsMissingTable(error)) return null;
    throw error;
  }
  if (!team) return null;
  const members = tmsParse(team.members_json, []);
  const baseline = tmsParse(team.baseline_json, {});
  let wheelBaseline = Array.isArray(baseline.wheel?.factors) && baseline.wheel.factors.length
    ? baseline.wheel.factors
    : [];
  const context = {
    teamName: team.name,
    organization: team.organization || '',
    leaderName: team.leader_name || '',
    members: Array.isArray(members) ? members : [],
    retos: baseline.retos || null,
    reinvencion: baseline.reinvencion || null,
    wheelNote: baseline.wheel?.note || '',
    wheelDate: baseline.wheel?.date || '',
    linkedSources: [],
  };

  const links = await db.all('SELECT tool, session_id AS sessionId FROM team_session_links WHERE team_id = ? ORDER BY linked_at DESC', teamId);
  const ruedaLink = links.find(item => item.tool === 'rueda');
  if (ruedaLink) {
    const [sessionRow, roomResult, challenge, reinvencion, profiles] = await Promise.all([
      db.first('SELECT id, name, factors FROM sessions WHERE id = ?', ruedaLink.sessionId),
      db.first('SELECT sent_at AS sentAt, payload FROM room_results WHERE session_id = ?', ruedaLink.sessionId),
      db.first('SELECT focus, reason, action, goal FROM team_challenges WHERE session_id = ?', ruedaLink.sessionId),
      db.first('SELECT updated_at AS updatedAt FROM reinvencion_rounds WHERE session_id = ?', ruedaLink.sessionId),
      db.all('SELECT name, strengths FROM room_strength_profiles WHERE session_id = ?', ruedaLink.sessionId),
    ]);
    if (sessionRow && roomResult?.payload) {
      const payload = tmsParse(roomResult.payload, null);
      const summary = payload?.summary || payload?.scores;
      const names = payload?.factors || tmsParse(sessionRow.factors, []);
      if (Array.isArray(summary) && summary.length) {
        wheelBaseline = summary.map((row, idx) => ({
          name: row.name || names[idx] || ('Área ' + (idx + 1)),
          score: typeof row.current === 'number' ? Number(row.current) : null,
        })).filter(item => item.name);
        context.wheelNote = 'Rueda de Equipos vinculada desde ' + sessionRow.name + '.';
        context.wheelDate = roomResult.sentAt ? new Date(roomResult.sentAt).toISOString().slice(0, 10) : '';
        context.linkedSources.push('Rueda de Equipos');
      }
    }
    if (challenge && (challenge.focus || challenge.goal || challenge.action)) {
      const parsedGoal = tmsParse(challenge.goal, null);
      const smartGoal = typeof parsedGoal === 'object' && parsedGoal ? (parsedGoal.goal || parsedGoal.text || '') : (challenge.goal || '');
      const indicator = typeof parsedGoal === 'object' && parsedGoal ? (parsedGoal.indicator || '') : '';
      context.retos = {
        ...(context.retos || {}),
        focus: challenge.focus || context.retos?.focus || '',
        smartGoal: smartGoal || context.retos?.smartGoal || '',
        indicator: indicator || context.retos?.indicator || '',
      };
      context.linkedSources.push('Retos del equipo');
    }
    if (reinvencion) {
      context.linkedSources.push('Reinvención del equipo');
      const actNote = await db.first(
        "SELECT note FROM reinvencion_notes WHERE session_id = ? AND phase = 'act' ORDER BY updated_at DESC LIMIT 1",
        ruedaLink.sessionId
      );
      context.reinvencion = {
        ...(context.reinvencion || {}),
        date: reinvencion.updatedAt ? new Date(reinvencion.updatedAt).toISOString().slice(0, 10) : (context.reinvencion?.date || ''),
        bridgeToLogros: context.reinvencion?.bridgeToLogros || actNote?.note || '',
      };
    }
    if (profiles?.length && !context.members.length) {
      context.members = profiles.map(p => ({ name: p.name, role: 'Integrante', strengths: tmsParse(p.strengths, []) }));
    }
  }

  const adnLink = links.find(item => item.tool === 'adn');
  if (adnLink) {
    const people = await db.all('SELECT name, strengths FROM adn_people WHERE game = ?', adnLink.sessionId);
    if (people?.length) {
      context.linkedSources.push('ADN del equipo');
      if (!context.members.length) {
        context.members = people.map(p => ({ name: p.name, role: 'Integrante', strengths: tmsParse(p.strengths, []) }));
      }
    }
  }

  return { team, wheelBaseline, context };
}

async function tmsListCatalog(db) {
  const [ruedaRows, diagRows, adnRows, logrosRows, links] = await Promise.all([
    db.all(`SELECT s.id, s.name, s.archived_at AS archivedAt,
      (SELECT COUNT(*) FROM participants p WHERE p.session_id = s.id) AS responses,
      (SELECT sent_at FROM room_results r WHERE r.session_id = s.id) AS groupSentAt,
      (SELECT step FROM team_challenges c WHERE c.session_id = s.id) AS retosStep,
      (SELECT 1 FROM reinvencion_rounds rv WHERE rv.session_id = s.id) AS hasReinvencion
      FROM sessions s WHERE s.coach_owned = 1 AND s.id <> '00000000000000000000000000000000' ORDER BY s.rowid DESC`),
    db.all(`SELECT d.id, d.code, d.name, d.created_at AS createdAt,
      (SELECT COUNT(*) FROM diagnosis_responses r WHERE r.session_id = d.id) AS responses
      FROM diagnosis_sessions d ORDER BY d.created_at DESC`),
    db.all(`SELECT g.id, g.name, g.phase,
      (SELECT COUNT(*) FROM adn_people p WHERE p.game = g.id) AS responses
      FROM adn_games g ORDER BY g.rowid DESC`),
    db.all(`SELECT l.id, l.team_name AS name, l.organization, l.access_code AS code, l.enabled, l.archived,
      l.session_date AS sessionDate, l.created_at AS createdAt,
      (SELECT COUNT(*) FROM logros_members m WHERE m.session_id = l.id) AS responses,
      (SELECT COUNT(*) FROM logros_observations o WHERE o.session_id = l.id AND o.submitted_at IS NOT NULL) AS submitted
      FROM logros_sessions l ORDER BY l.created_at DESC`),
    db.all('SELECT team_id AS teamId, tool, session_id AS sessionId, linked_at AS linkedAt FROM team_session_links'),
  ]);
  const linkByKey = new Map(links.map(l => [l.tool + ':' + l.sessionId, l.teamId]));
  return {
    rueda: ruedaRows.map(row => ({
      tool: 'rueda', id: row.id, name: row.name, responses: row.responses,
      archivedAt: row.archivedAt, groupSentAt: row.groupSentAt,
      retosStep: row.retosStep || 0, hasReinvencion: Boolean(row.hasReinvencion),
      teamId: linkByKey.get('rueda:' + row.id) || null,
      coachUrl: '/coach?sesion=' + encodeURIComponent(row.id) + '&vista=grupal',
      retosUrl: row.retosStep ? '/coach?sesion=' + encodeURIComponent(row.id) + '&vista=retos' : '',
      reinvencionUrl: row.hasReinvencion ? '/coach?herramienta=reinvencion&ronda=' + encodeURIComponent(row.id) : '',
    })),
    diagnostico: diagRows.map(row => ({
      tool: 'diagnostico', id: row.id, name: row.name, code: row.code, responses: row.responses,
      createdAt: row.createdAt, teamId: linkByKey.get('diagnostico:' + row.id) || null,
      coachUrl: '/coach?herramienta=diagnostico',
    })),
    adn: adnRows.map(row => ({
      tool: 'adn', id: row.id, name: row.name, phase: row.phase, responses: row.responses,
      teamId: linkByKey.get('adn:' + row.id) || null,
      coachUrl: '/coach?adn=' + encodeURIComponent(row.id),
    })),
    logros: logrosRows.map(row => ({
      tool: 'logros', id: row.id, name: row.name, organization: row.organization,
      sessionDate: row.sessionDate, enabled: Boolean(row.enabled), archived: Boolean(row.archived),
      responses: row.responses, submitted: row.submitted,
      teamId: linkByKey.get('logros:' + row.id) || null,
      coachUrl: '/coach?herramienta=logros&id=' + encodeURIComponent(row.id),
    })),
  };
}

export async function teamsApi({ request, url, method, db }) {
  const origin = request.headers.get('Origin');
  if (method !== 'GET' && origin && origin !== url.origin) return tmsFailure('Solicitud no válida.', 403);
  try {
    if (url.pathname === '/api/coach-teams') {
      if (method === 'GET') {
        const [teamRows, catalog] = await Promise.all([
          db.all('SELECT * FROM coaching_teams ORDER BY updated_at DESC, name ASC'),
          tmsListCatalog(db),
        ]);
        const allItems = [...catalog.rueda, ...catalog.diagnostico, ...catalog.adn, ...catalog.logros];
        const teams = teamRows.map(row => ({
          id: row.id,
          name: row.name,
          organization: row.organization,
          leaderName: row.leader_name,
          notes: row.notes,
          members: tmsParse(row.members_json, []),
          baseline: tmsParse(row.baseline_json, {}),
          createdAt: row.created_at,
          updatedAt: row.updated_at,
          sessions: {
            rueda: catalog.rueda.filter(item => item.teamId === row.id),
            diagnostico: catalog.diagnostico.filter(item => item.teamId === row.id),
            adn: catalog.adn.filter(item => item.teamId === row.id),
            logros: catalog.logros.filter(item => item.teamId === row.id),
          },
        }));
        const unlinked = allItems.filter(item => !item.teamId);
        return tmsReply({ teams, unlinked });
      }
      if (method === 'POST') {
        const data = await tmsBody(request);
        const name = tmsText(data.name, 100);
        const organization = tmsText(data.organization ?? '', 120);
        const leaderName = tmsText(data.leaderName ?? '', 100);
        const notes = tmsText(data.notes ?? '', 800);
        const members = tmsCleanMembers(data.members ?? []);
        if (!name || organization === null || leaderName === null || notes === null || members === null) {
          return tmsFailure('Escribe el nombre del equipo y revisa los datos ingresados.');
        }
        const baseline = tmsCleanBaseline(data.baseline ?? {});
        const id = 'team_' + tmsToken().slice(0, 16);
        const now = Date.now();
        await db.run(
          `INSERT INTO coaching_teams (id, name, organization, leader_name, notes, members_json, baseline_json, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          id, name, organization, leaderName, notes, JSON.stringify(members), JSON.stringify(baseline), now, now
        );
        return tmsReply({ id, name, organization, leaderName, notes, members, baseline, createdAt: now, updatedAt: now }, 201);
      }
      return tmsFailure('Operación no disponible.', 405);
    }

    const match = url.pathname.match(/^\/api\/coach-teams\/([a-z0-9_]{6,48})(?:\/(links))?$/);
    if (!match) return tmsFailure('La dirección solicitada no existe.', 404);
    const [, teamId, sub] = match;
    const teamRow = await db.first('SELECT * FROM coaching_teams WHERE id = ?', teamId);
    if (!teamRow) return tmsFailure('No encontramos ese equipo.', 404);

    if (sub === 'links') {
      const data = await tmsBody(request);
      const tool = String(data.tool || '');
      const sessionId = String(data.sessionId || '').trim();
      if (!tmsTools.includes(tool) || !sessionId) return tmsFailure('Indica la herramienta y la sesión a vincular.');
      if (method === 'POST') {
        await teamsLinkSession(db, teamId, tool, sessionId);
        if (tool === 'logros') {
          await db.run(
            `INSERT INTO logros_team_context (session_id, team_id, updated_at) VALUES (?, ?, ?)
             ON CONFLICT(session_id) DO UPDATE SET team_id = excluded.team_id, updated_at = excluded.updated_at`,
            sessionId, teamId, Date.now()
          );
        }
        return tmsReply({ linked: true });
      }
      if (method === 'DELETE') {
        await db.run('DELETE FROM team_session_links WHERE team_id = ? AND tool = ? AND session_id = ?', teamId, tool, sessionId);
        if (tool === 'logros') {
          await db.run('UPDATE logros_team_context SET team_id = NULL, updated_at = ? WHERE session_id = ? AND team_id = ?', Date.now(), sessionId, teamId);
        }
        return tmsReply({ linked: false });
      }
      return tmsFailure('Operación no disponible.', 405);
    }

    if (method === 'PUT') {
      const data = await tmsBody(request);
      const name = tmsText(data.name ?? teamRow.name, 100);
      const organization = tmsText(data.organization ?? teamRow.organization, 120);
      const leaderName = tmsText(data.leaderName ?? teamRow.leader_name, 100);
      const notes = tmsText(data.notes ?? teamRow.notes, 800);
      const members = data.members !== undefined ? tmsCleanMembers(data.members) : tmsParse(teamRow.members_json, []);
      if (!name || organization === null || leaderName === null || notes === null || members === null) {
        return tmsFailure('Revisa los datos del equipo e integrantes.');
      }
      const baseline = data.baseline !== undefined ? tmsCleanBaseline(data.baseline) : tmsParse(teamRow.baseline_json, {});
      const now = Date.now();
      await db.run(
        `UPDATE coaching_teams SET name = ?, organization = ?, leader_name = ?, notes = ?, members_json = ?, baseline_json = ?, updated_at = ?
         WHERE id = ?`,
        name, organization, leaderName, notes, JSON.stringify(members), JSON.stringify(baseline), now, teamId
      );
      return tmsReply({ id: teamId, name, organization, leaderName, notes, members, baseline, updatedAt: now });
    }

    if (method === 'DELETE') {
      await db.run('DELETE FROM coaching_teams WHERE id = ?', teamId);
      return tmsReply({ deleted: true });
    }
    return tmsFailure('Operación no disponible.', 405);
  } catch (error) {
    if (error instanceof SyntaxError) return tmsFailure('Revisa la información enviada.');
    if (error?.tmsStatus) return tmsFailure(error.message, error.tmsStatus);
    if (tmsMissingTable(error)) {
      if (method === 'GET' && url.pathname === '/api/coach-teams') {
        return tmsReply({ teams: [], unlinked: [], migrationPending: true });
      }
      return tmsFailure('Falta aplicar la migración 0033_teams_and_logros_v120.sql en Cloudflare D1 antes de guardar equipos.', 503);
    }
    console.error(error);
    return tmsFailure('No se pudo completar la solicitud de equipos.', 500);
  }
}
