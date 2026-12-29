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
  if (input.archive && typeof input.archive === 'object') {
    const collection = tmsText(input.archive.collection ?? '', 80) || '';
    const url = tmsText(input.archive.url ?? '', 180) || '';
    const documents = Array.isArray(input.archive.documents)
      ? input.archive.documents
        .filter(d => d && typeof d === 'object')
        .map(d => ({
          id: tmsText(d.id ?? '', 80) || '',
          docKey: tmsText(d.docKey ?? '', 80) || '',
          title: tmsText(d.title ?? '', 160) || '',
          fidelity: tmsText(d.fidelity ?? '', 120) || '',
        }))
        .filter(d => d.title)
        .slice(0, 30)
      : [];
    if (collection || documents.length) out.archive = { collection, url, documents };
  }
  return out;
}

const tmsMissingTable = err => /no such table/i.test(String(err?.message || err || ''));
const tmsSafeQuery = (fn, fallback) => Promise.resolve().then(fn).catch(error => {
  if (tmsMissingTable(error)) return fallback;
  throw error;
});

function tmsDecodeUtf8Base64(base64) {
  const binary = atob(String(base64 || '').replace(/\s+/g, ''));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder('utf-8').decode(bytes);
}

function tmsStripMd(text) {
  return String(text || '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function tmsParseScore(raw) {
  const m = String(raw || '').trim().match(/^(\d{1,2}(?:[.,]\d{1,2})?)(?:\s*\/\s*10)?$/);
  if (!m) return null;
  const num = Number(m[1].replace(',', '.'));
  return Number.isFinite(num) && num >= 1 && num <= 10 ? Number(num.toFixed(2)) : null;
}

function tmsCollectionLabel(collection) {
  const first = String(collection || '').split(/[_-]+/).filter(Boolean)[0] || 'Equipo';
  return first.charAt(0).toUpperCase() + first.slice(1);
}

async function tmsListArchives(db) {
  const rows = await tmsSafeQuery(() => db.all(
    'SELECT id, collection, doc_key AS docKey, title, fidelity FROM coach_archive_documents ORDER BY sort_order, id'
  ), []);
  const byCol = new Map();
  for (const row of rows) {
    if (!byCol.has(row.collection)) {
      byCol.set(row.collection, {
        collection: row.collection,
        label: tmsCollectionLabel(row.collection),
        documentCount: 0,
        documents: [],
      });
    }
    const entry = byCol.get(row.collection);
    entry.documentCount++;
    entry.documents.push({ id: row.id, docKey: row.docKey, title: row.title, fidelity: row.fidelity || '' });
  }
  return [...byCol.values()];
}

function tmsExtractFromArchive(collection, docs, jsonPayloads) {
  const allMd = docs.map(d => ({
    key: String(d.doc_key || d.docKey || '').toLowerCase(),
    title: String(d.title || '').toLowerCase(),
    text: String(d.preview_markdown || d.previewMarkdown || '').replace(/\r\n?/g, '\n'),
  }));
  const byPriority = [...allMd].sort((a, b) => {
    const rank = item => /rueda/.test(item.key + ' ' + item.title) ? 0
      : /reinvenc/.test(item.key + ' ' + item.title) ? 1
        : /retos/.test(item.key + ' ' + item.title) ? 2 : 3;
    return rank(a) - rank(b);
  });

  let teamName = '';
  for (const payload of jsonPayloads) {
    const candidate = payload?.team?.name || payload?.teamName || payload?.equipo || payload?.team;
    if (typeof candidate === 'string' && candidate.trim()) { teamName = candidate.trim(); break; }
  }
  if (!teamName) {
    for (const doc of allMd) {
      const m = doc.text.match(/^\s*(?:\*\*|[-*]\s*\*\*)?Equipo(?:\*\*)?:\s*(.+)$/im);
      if (m && tmsStripMd(m[1]).length <= 80) { teamName = tmsStripMd(m[1]); break; }
    }
  }
  if (!teamName) teamName = tmsCollectionLabel(collection);

  // Extract Wheel baseline factors (from JSON or Markdown tables / bullet lists / line pairs)
  const factorMap = new Map();
  const ignoreFactor = name => !name || name.length < 3 || name.length > 75
    || /^(factor|área|area|dimensi[oó]n|promedio|nota|meta|total|resumen|documento|archivo|estado|fecha|sesi[oó]n|puntaje|indicador|nivel|paso|etapa|acción|accion|responsable)$/i.test(name)
    || /^\d/.test(name) || /^[-:]+$/.test(name);
  const addFactor = (rawName, rawScore) => {
    const name = tmsStripMd(rawName).replace(/^[-*•]\s*/, '').replace(/:$/, '').trim();
    const score = typeof rawScore === 'number' ? (rawScore >= 1 && rawScore <= 10 ? Number(rawScore.toFixed(2)) : null) : tmsParseScore(rawScore);
    if (ignoreFactor(name) || score === null) return;
    const key = name.toLowerCase();
    if (!factorMap.has(key) && factorMap.size < 14) factorMap.set(key, { name, score });
  };

  for (const payload of jsonPayloads) {
    const walk = obj => {
      if (!obj || typeof obj !== 'object') return;
      if (Array.isArray(obj)) {
        for (const item of obj) {
          if (item && typeof item === 'object') {
            const fname = item.factor || item.name || item.label || item.area;
            const fscore = item.score ?? item.puntaje ?? item.promedio ?? item.current ?? item.value;
            if (typeof fname === 'string' && (typeof fscore === 'number' || typeof fscore === 'string')) addFactor(fname, fscore);
            walk(item);
          }
        }
        return;
      }
      for (const [k, v] of Object.entries(obj)) {
        if (/rueda|wheel|factors|factores|puntajes|scores/i.test(k) && v && typeof v === 'object') {
          if (!Array.isArray(v)) {
            for (const [fk, fv] of Object.entries(v)) {
              if (typeof fv === 'number' || typeof fv === 'string') addFactor(fk, fv);
            }
          }
        }
        walk(v);
      }
    };
    walk(payload);
  }

  for (const doc of byPriority) {
    const lines = doc.text.split('\n');
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      if (line.startsWith('|')) {
        const cells = line.replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => tmsStripMd(c));
        if (cells.length >= 2 && !/^[-:]+$/.test(cells[0])) {
          const sc = tmsParseScore(cells[1]);
          if (sc !== null) addFactor(cells[0], sc);
        }
        continue;
      }
      const colon = line.match(/^[-*•]?\s*(?:\*\*)?([^:*|\n]{3,68})(?:\*\*)?\s*[:·—–-]\s*(\d{1,2}(?:[.,]\d{1,2})?(?:\s*\/\s*10)?)\s*$/);
      if (colon) {
        addFactor(colon[1], colon[2]);
        continue;
      }
      if (i + 1 < lines.length && !line.startsWith('#') && !line.startsWith('>') && !line.startsWith('-')) {
        const nextScore = tmsParseScore(lines[i + 1].trim());
        if (nextScore !== null && line.length <= 68 && !/[.!?]$/.test(line)) {
          addFactor(line, nextScore);
        }
      }
    }
    if (factorMap.size >= 8) break;
  }
  const wheelFactors = [...factorMap.values()];

  // Extract Members & character strengths
  const memberMap = new Map();
  const addMember = (rawName, rawRole = '', rawStrengths = []) => {
    const name = tmsStripMd(rawName).replace(/\s*·\s*\d+$/, '').trim();
    if (!name || name.length < 2 || name.length > 80) return;
    if (/^(fortalezas|integrantes|equipo|participantes|compromisos|planear|hacer|verificar|actuar|resumen|foco|meta|indicador|conservar|cambiar|lograr|alcanzar|evitar|rueda|retos|reinvenci)/i.test(name)) return;
    const key = name.toLowerCase();
    const cleaned = (Array.isArray(rawStrengths) ? rawStrengths : [])
      .map(s => tmsStripMd(s))
      .filter(s => s && s.length >= 3 && s.length <= 55)
      .slice(0, 5);
    const prev = memberMap.get(key);
    if (!prev) {
      memberMap.set(key, { name, role: tmsStripMd(rawRole) || 'Integrante', strengths: cleaned });
    } else if (cleaned.length > prev.strengths.length) {
      prev.strengths = cleaned;
    }
  };

  for (const payload of jsonPayloads) {
    const walk = obj => {
      if (!obj || typeof obj !== 'object') return;
      if (Array.isArray(obj)) {
        for (const item of obj) {
          if (item && typeof item === 'object') {
            const mname = item.name || item.nombre;
            const mstr = item.strengths || item.fortalezas;
            if (typeof mname === 'string' && Array.isArray(mstr) && mstr.length) {
              addMember(mname, item.role || item.rol || '', mstr);
            }
            walk(item);
          }
        }
        return;
      }
      for (const v of Object.values(obj)) walk(v);
    };
    walk(payload);
  }

  for (const doc of byPriority) {
    const lines = doc.text.split('\n');
    let inStrengthsSection = false;
    for (let i = 0; i < lines.length; i++) {
      const raw = lines[i].trim();
      if (!raw) continue;
      if (/^#{1,4}\s+/.test(raw)) {
        const heading = tmsStripMd(raw.replace(/^#{1,4}\s+/, ''));
        if (/fortalezas|integrantes|participantes/i.test(heading)) { inStrengthsSection = true; continue; }
        if (inStrengthsSection && /^(planear|hacer|verificar|actuar|matriz|meta|rueda|resumen|acuerdos|conclusiones|foco|compromisos|observaciones)/i.test(heading)) {
          inStrengthsSection = false;
          continue;
        }
      }
      if (inStrengthsSection) {
        if (raw.startsWith('|')) {
          const cells = raw.replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => tmsStripMd(c));
          if (cells.length >= 2 && !/^[-:]+$/.test(cells[0]) && !/^nombre|integrante|persona/i.test(cells[0])) {
            const list = (cells[cells.length - 1] || '').split(/[·,;]+/).map(s => s.trim()).filter(Boolean);
            if (list.length >= 2) addMember(cells[0], cells.length >= 3 ? cells[1] : 'Integrante', list);
          }
          continue;
        }
        const inline = raw.match(/^[-*•]?\s*(?:\*\*)?([^:*|\n]{2,60})(?:\*\*)?\s*[:—–-]\s*(.+)$/);
        if (inline) {
          const parts = inline[2].split(/[·,;]+/).map(s => tmsStripMd(s)).filter(Boolean);
          if (parts.length >= 2 && parts.length <= 6 && parts.every(p => p.length <= 45)) {
            addMember(inline[1], 'Integrante', parts);
            continue;
          }
        }
        if (i + 1 < lines.length) {
          const next = lines[i + 1].trim();
          const parts = next.split(/[·,;]+/).map(s => tmsStripMd(s)).filter(Boolean);
          if (parts.length >= 2 && parts.length <= 6 && parts.every(p => p.length <= 45) && !next.startsWith('#') && !next.startsWith('|')) {
            const candName = tmsStripMd(raw.replace(/^#{1,4}\s+/, '').replace(/^[-*•]\s+/, ''));
            if (candName.length >= 2 && candName.length <= 60 && !candName.includes(':')) {
              addMember(candName, 'Integrante', parts);
              i++;
            }
          }
        }
      }
    }
  }
  const members = [...memberMap.values()].slice(0, 30);

  // Extract Retos (focus, smartGoal, indicator) and Reinvención bridge to Logros
  const extractLabeled = (docsList, labelRegex, maxLen) => {
    for (const doc of docsList) {
      const lines = doc.text.split('\n');
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        const clean = tmsStripMd(line.replace(/^#{1,4}\s+/, '').replace(/^[-*•]\s+/, ''));
        const sameLine = clean.match(new RegExp('^' + labelRegex.source + '\\s*[:—–-]\\s*(.+)$', 'i'));
        if (sameLine && sameLine[1].trim().length >= 3) return sameLine[1].trim().slice(0, maxLen);
        if (new RegExp('^' + labelRegex.source + ':?$', 'i').test(clean)) {
          for (let j = i + 1; j < Math.min(i + 4, lines.length); j++) {
            const nxt = tmsStripMd(lines[j].trim().replace(/^[-*•>]\s*/, ''));
            if (!nxt || /^#{1,4}\s+/.test(lines[j].trim())) continue;
            if (nxt.length >= 3) return nxt.slice(0, maxLen);
          }
        }
      }
    }
    return '';
  };

  const retosDocs = byPriority.filter(d => /retos|reinvenc/.test(d.key + ' ' + d.title));
  const reinvDocs = byPriority.filter(d => /reinvenc/.test(d.key + ' ' + d.title));
  const focus = extractLabeled(retosDocs.length ? retosDocs : allMd, /(?:foco acordado|foco)/, 120);
  const smartGoal = extractLabeled(retosDocs.length ? retosDocs : allMd, /(?:meta smart|meta del equipo|meta)/, 600);
  const indicator = extractLabeled(retosDocs.length ? retosDocs : allMd, /(?:indicador de [eé]xito|indicador de retos|indicador)/, 400);

  let bridgeToLogros = '';
  for (const doc of (reinvDocs.length ? reinvDocs : allMd)) {
    const m = doc.text.match(/(?:siguiente paso para logros|puente(?: hacia| para)? logros)\s*[:.—–-]\s*([^\n]+(?:\n(?![#\n])[^\n]+)*)/i);
    if (m) {
      bridgeToLogros = tmsStripMd(m[1]).slice(0, 900);
      break;
    }
  }
  if (!bridgeToLogros) {
    bridgeToLogros = extractLabeled(reinvDocs, /(?:actuar|siguiente paso)/, 900);
  }

  const baseline = {};
  if (wheelFactors.length) {
    baseline.wheel = {
      date: '',
      note: 'Rueda base integrada automáticamente desde tu archivo privado en D1.',
      factors: wheelFactors,
    };
  }
  if (focus || smartGoal || indicator) {
    baseline.retos = { focus, smartGoal, indicator };
  }
  if (bridgeToLogros) {
    baseline.reinvencion = { date: '', bridgeToLogros };
  }
  baseline.archive = {
    collection,
    url: '/coach?herramienta=discamus-recuperacion',
    documents: docs.map(d => ({
      id: d.id,
      docKey: d.doc_key || d.docKey || '',
      title: d.title,
      fidelity: d.fidelity || '',
    })),
  };

  return {
    name: teamName,
    organization: '',
    leaderName: '',
    notes: 'Integrado desde archivo privado en D1 (' + docs.length + ' documentos recuperados).',
    members,
    baseline,
  };
}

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
        const [teamRows, catalog, archiveList] = await Promise.all([
          db.all('SELECT * FROM coaching_teams ORDER BY updated_at DESC, name ASC'),
          tmsListCatalog(db),
          tmsListArchives(db),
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
        const archives = archiveList.map(arc => {
          const matchTeam = teams.find(t => t.baseline?.archive?.collection === arc.collection
            || t.name.toLowerCase() === arc.label.toLowerCase());
          return { ...arc, linkedTeamId: matchTeam?.id || null };
        });
        const unlinked = allItems.filter(item => !item.teamId);
        return tmsReply({ teams, unlinked, archives });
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

    if (url.pathname === '/api/coach-teams/import-archive') {
      if (method !== 'POST') return tmsFailure('Operación no disponible.', 405);
      const data = await tmsBody(request);
      const requested = typeof data.collection === 'string' ? data.collection.trim() : '';
      const archiveDocs = requested
        ? await tmsSafeQuery(() => db.all(
          `SELECT id, collection, doc_key, title, summary, kind, fidelity, preview_markdown
           FROM coach_archive_documents WHERE collection = ? ORDER BY sort_order, id`, requested), [])
        : await tmsSafeQuery(() => db.all(
          `SELECT id, collection, doc_key, title, summary, kind, fidelity, preview_markdown
           FROM coach_archive_documents ORDER BY sort_order, id`), []);
      if (!archiveDocs.length) {
        return tmsFailure('No encontramos documentos recuperados en tu archivo privado de D1.', 404);
      }
      const collection = archiveDocs[0].collection;
      const collectionDocs = archiveDocs.filter(d => d.collection === collection);
      const docIds = collectionDocs.map(d => d.id);
      const jsonPayloads = [];
      const files = await tmsSafeQuery(() => db.all(
        `SELECT id, document_id, file_name, mime_type FROM coach_archive_files
         WHERE mime_type LIKE '%json%' OR lower(file_name) LIKE '%.json' ORDER BY sort_order, id`
      ), []);
      for (const file of files) {
        if (!docIds.includes(file.document_id)) continue;
        const chunks = await tmsSafeQuery(() => db.all(
          'SELECT body_base64 FROM coach_archive_file_chunks WHERE file_id = ? ORDER BY chunk_index', file.id
        ), []);
        if (!chunks.length) continue;
        try {
          const parsed = JSON.parse(tmsDecodeUtf8Base64(chunks.map(c => c.body_base64).join('')));
          if (parsed && typeof parsed === 'object') jsonPayloads.push(parsed);
        } catch {}
      }

      const extracted = tmsExtractFromArchive(collection, collectionDocs, jsonPayloads);
      const existingRows = await db.all('SELECT * FROM coaching_teams');
      const existing = existingRows.find(row => {
        const base = tmsParse(row.baseline_json, {});
        return base?.archive?.collection === collection || row.name.trim().toLowerCase() === extracted.name.trim().toLowerCase();
      });

      const now = Date.now();
      let teamId = '';
      let created = false;
      let finalMembers = extracted.members;
      let finalBaseline = extracted.baseline;
      if (existing) {
        teamId = existing.id;
        const prevMembers = tmsParse(existing.members_json, []);
        const prevBase = tmsParse(existing.baseline_json, {});
        finalMembers = prevMembers.length ? prevMembers : extracted.members;
        finalBaseline = {
          ...prevBase,
          ...extracted.baseline,
          wheel: prevBase.wheel?.factors?.length ? prevBase.wheel : extracted.baseline.wheel,
          retos: prevBase.retos?.focus || prevBase.retos?.smartGoal ? prevBase.retos : extracted.baseline.retos,
          reinvencion: prevBase.reinvencion?.bridgeToLogros ? prevBase.reinvencion : extracted.baseline.reinvencion,
          archive: extracted.baseline.archive,
        };
        await db.run(
          'UPDATE coaching_teams SET members_json = ?, baseline_json = ?, updated_at = ? WHERE id = ?',
          JSON.stringify(finalMembers), JSON.stringify(finalBaseline), now, teamId
        );
      } else {
        teamId = 'team_' + tmsToken().slice(0, 16);
        created = true;
        await db.run(
          `INSERT INTO coaching_teams (id, name, organization, leader_name, notes, members_json, baseline_json, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          teamId, extracted.name, extracted.organization, extracted.leaderName, extracted.notes,
          JSON.stringify(finalMembers), JSON.stringify(finalBaseline), now, now
        );
      }

      // Auto-link any existing unlinked sessions whose name matches the imported team
      const catalog = await tmsListCatalog(db);
      const targetLower = extracted.name.trim().toLowerCase();
      let linkedCount = 0;
      for (const item of [...catalog.rueda, ...catalog.diagnostico, ...catalog.adn, ...catalog.logros]) {
        if (!item.teamId && String(item.name || '').trim().toLowerCase().includes(targetLower)) {
          await teamsLinkSession(db, teamId, item.tool, item.id);
          if (item.tool === 'logros') {
            await tmsSafeQuery(() => db.run(
              `INSERT INTO logros_team_context (session_id, team_id, updated_at) VALUES (?, ?, ?)
               ON CONFLICT(session_id) DO UPDATE SET team_id = excluded.team_id, updated_at = excluded.updated_at`,
              item.id, teamId, now
            ), null);
          }
          linkedCount++;
        }
      }

      return tmsReply({
        id: teamId,
        name: existing ? existing.name : extracted.name,
        members: finalMembers,
        baseline: finalBaseline,
        linkedCount,
        created,
        importedFrom: collection,
      }, created ? 201 : 200);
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
      const prevBaseline = tmsParse(teamRow.baseline_json, {});
      let baseline = data.baseline !== undefined ? tmsCleanBaseline(data.baseline) : prevBaseline;
      if (data.baseline !== undefined && !baseline.archive && prevBaseline.archive) {
        baseline = { ...baseline, archive: prevBaseline.archive };
      }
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
