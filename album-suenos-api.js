const albumToken = () => crypto.randomUUID().replaceAll('-', '');
const albumReply = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
const albumFailure = (message, status = 400) => albumReply({ error: message }, status);
const albumIdPattern = /^[a-f0-9]{32}$/;
const albumCode = value => typeof value === 'string' ? value.replace(/[-\s]/g, '').toLowerCase() : '';
const albumCodePattern = /^(?:alb|ano)[a-f0-9]{16}$/;
const albumYear = value => Number.isInteger(value) && value >= 2020 && value <= 2100;
const albumHexPattern = /^#[0-9a-f]{3}([0-9a-f]{3})?$/i;
const albumImageDataPattern = /^data:image\/(jpeg|jpg|png|webp|svg\+xml);(base64|charset=utf-8),/i;
const albumRemoteImagePattern = /^https:\/\/album-suenos-fotos\.pages\.dev\/[a-z0-9-]+\/[a-z0-9-]+\.webp$/;
let albumSchemaReady = false;

async function albumEnsureTables(db) {
  if (albumSchemaReady) return;
  const statements = [
    `CREATE TABLE IF NOT EXISTS album_suenos_sessions (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      year INTEGER NOT NULL,
      access_code TEXT NOT NULL UNIQUE,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS album_suenos_entries (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL REFERENCES album_suenos_sessions(id) ON DELETE CASCADE,
      entry_code TEXT NOT NULL UNIQUE,
      participant_key TEXT NOT NULL,
      participant_name TEXT NOT NULL,
      content TEXT NOT NULL DEFAULT '{}',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      finalized_at INTEGER
    )`,
    `CREATE INDEX IF NOT EXISTS album_suenos_entries_session_idx
      ON album_suenos_entries (session_id, updated_at DESC)`,
  ];
  for (const sql of statements) await db.run(sql);
  albumSchemaReady = true;
}

const albumText = (value, limit, required = false) => {
  if (typeof value !== 'string') return required ? null : '';
  const clean = value.trim().normalize('NFC');
  return clean.length <= limit && (!required || clean.length > 0) ? clean : null;
};

const albumCleanText = (value, limit) => {
  if (typeof value !== 'string') return '';
  return value.normalize('NFC').slice(0, limit);
};

const albumSafeColor = (value, fallback) =>
  typeof value === 'string' && albumHexPattern.test(value.trim()) ? value.trim() : fallback;

const albumSafePhoto = (value, maxLength = 120000) => {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > maxLength) return '';
  return albumImageDataPattern.test(trimmed) || albumRemoteImagePattern.test(trimmed) ? trimmed : '';
};

const albumSafeWheel = (values, fallback) => {
  const source = Array.isArray(values) ? values : [];
  return Array.from({ length: 9 }, (_, index) => {
    const num = Math.round(Number(source[index]));
    return Number.isFinite(num) && num >= 1 && num <= 10 ? num : fallback[index];
  });
};

const albumSafeScratch = raw => {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const rawOrder = Array.isArray(src.order) ? src.order.map(n => Math.trunc(Number(n))) : [];
  const validOrder = rawOrder.length === 12 &&
    rawOrder.every(n => Number.isInteger(n) && n >= 0 && n < 12) &&
    new Set(rawOrder).size === 12;
  const order = validOrder ? rawOrder : Array.from({ length: 12 }, (_, i) => i);
  const revealedSource = Array.isArray(src.revealed) ? src.revealed : [];
  const revealed = Array.from({ length: 12 }, (_, i) => Boolean(revealedSource[i]));
  const activeRaw = Math.trunc(Number(src.activeMonth));
  const activeMonth = Number.isInteger(activeRaw) && activeRaw >= 0 && activeRaw < 12 ? activeRaw : 0;
  return { order, revealed, activeMonth };
};

const albumSafeAreaPages = rawPages => {
  const source = Array.isArray(rawPages) ? rawPages : [];
  return Array.from({ length: 9 }, (_, index) => {
    const item = source[index] && typeof source[index] === 'object' && !Array.isArray(source[index]) ? source[index] : {};
    const photosSrc = Array.isArray(item.photos) ? item.photos.slice(0, 10) : [];
    const photos = photosSrc.map(p => {
      const obj = p && typeof p === 'object' ? p : {};
      return {
        src: albumSafePhoto(obj.src, 85000),
        caption: albumCleanText(obj.caption, 120),
      };
    }).filter(p => p.src || p.caption);
    return {
      title: albumCleanText(item.title, 140),
      reflection: albumCleanText(item.reflection, 3000),
      step: albumCleanText(item.step, 500),
      owner: albumCleanText(item.owner, 160),
      photos,
    };
  });
};

const albumSafeTravelDestinations = rawList => {
  const source = Array.isArray(rawList) ? rawList.slice(0, 20) : [];
  return source.map(item => {
    const obj = item && typeof item === 'object' && !Array.isArray(item) ? item : {};
    const xNum = Number(obj.x);
    const yNum = Number(obj.y);
    const country = albumCleanText(obj.country, 80).trim();
    const place = albumCleanText(obj.place, 120).trim();
    if (!country && !place) return null;
    return {
      id: albumCleanText(obj.id, 40) || albumToken().slice(0, 12),
      country: country || 'Destino',
      place,
      region: albumCleanText(obj.region, 60).trim(),
      note: albumCleanText(obj.note, 200).trim(),
      x: Number.isFinite(xNum) ? Math.max(2, Math.min(98, Math.round(xNum * 10) / 10)) : 50,
      y: Number.isFinite(yNum) ? Math.max(4, Math.min(96, Math.round(yNum * 10) / 10)) : 50,
    };
  }).filter(Boolean);
};

const albumSafeTravelPage = rawPage => {
  const source = rawPage && typeof rawPage === 'object' && !Array.isArray(rawPage) ? rawPage : {};
  const photos = (Array.isArray(source.photos) ? source.photos : []).slice(0, 10).map(photo => ({
    src: albumSafePhoto(photo?.src, 85000),
    caption: albumCleanText(photo?.caption, 120),
  })).filter(photo => photo.src || photo.caption);
  return {
    title: albumCleanText(source.title, 140),
    reflection: albumCleanText(source.reflection, 3000),
    step: albumCleanText(source.step, 500),
    owner: albumCleanText(source.owner, 160),
    photos,
    destinations: albumSafeTravelDestinations(source.destinations),
  };
};

const albumSanitizeMode = (raw, fallbackCurrent, fallbackExpected) => {
  const source = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const letterSource = source.letter && typeof source.letter === 'object' && !Array.isArray(source.letter) ? source.letter : {};
  const monthsSource = Array.isArray(source.months) ? source.months : [];
  const travelSource = source.travel && typeof source.travel === 'object' && !Array.isArray(source.travel) ? source.travel : {};
  const travelPicks = Array.isArray(travelSource.picks)
    ? [...new Set(travelSource.picks.filter(item => typeof item === 'string' && /^(?:viajes-nacionales|viajes-internacionales)\/[a-z0-9-]+\.webp$/.test(item)).slice(0, 100))]
    : [];

  return {
    ownerName: albumCleanText(source.ownerName, 120),
    title: albumCleanText(source.title, 160),
    gratitude2026: albumCleanText(source.gratitude2026, 4000),
    yearAnswer: albumCleanText(source.yearAnswer, 4000),
    coverPhoto: albumSafePhoto(source.coverPhoto, 120000),
    wheelCurrent: albumSafeWheel(source.wheelCurrent, fallbackCurrent),
    wheelExpected: albumSafeWheel(source.wheelExpected, fallbackExpected),
    wheelReflection: albumCleanText(source.wheelReflection, 4000),
    colorCurrent: albumSafeColor(source.colorCurrent, '#263F34'),
    colorExpected: albumSafeColor(source.colorExpected, '#B3904F'),
    letter: {
      body: albumCleanText(letterSource.body, 6000),
      signature: albumCleanText(letterSource.signature, 160),
      sealed: Boolean(letterSource.sealed),
    },
    areaPages: albumSafeAreaPages(source.areaPages),
    travelPage: albumSafeTravelPage(source.travelPage),
    scratch: albumSafeScratch(source.scratch),
    travel: {
      picks: travelPicks,
      notes: albumCleanText(travelSource.notes, 3000),
    },
    months: Array.from({ length: 12 }, (_, index) => {
      const item = monthsSource[index] && typeof monthsSource[index] === 'object' ? monthsSource[index] : {};
      const text = albumCleanText(item.text, 1500);
      return { text, done: Boolean(item.done && text.trim()) };
    }),
    closing: (() => {
      const cs = source.closing && typeof source.closing === 'object' && !Array.isArray(source.closing) ? source.closing : {};
      const candleLitAt = Number(cs.candleLitAt);
      return {
        word: albumCleanText(cs.word, 200),
        prayer: albumCleanText(cs.prayer, 4000),
        gratitude: albumCleanText(cs.gratitude, 2000),
        candleLitAt: Number.isFinite(candleLitAt) && candleLitAt > 0 ? Math.floor(candleLitAt) : null,
      };
    })(),
  };
};

const albumSanitizeContent = raw => {
  const source = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const modes = source.modes && typeof source.modes === 'object' && !Array.isArray(source.modes) ? source.modes : null;
  const fallbackCurrent = [8, 7, 7, 8, 6, 7, 7, 7, 8];
  const fallbackExpected = [10, 9, 9, 10, 9, 9, 9, 9, 10];
  return {
    selectedMode: source.selectedMode === 'personal' ? 'personal' : 'familiar',
    modes: {
      familiar: albumSanitizeMode(modes ? modes.familiar : source, fallbackCurrent, fallbackExpected),
      personal: albumSanitizeMode(modes ? modes.personal : {}, fallbackCurrent, fallbackExpected),
    },
  };
};

const albumJson = raw => {
  try {
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
};

function albumEntryPublic(session, entry) {
  return {
    kind: 'entry',
    id: entry.id,
    sessionId: session.id,
    sessionTitle: session.title,
    sessionCode: session.access_code,
    year: session.year,
    entryCode: entry.entry_code,
    participantName: entry.participant_name,
    content: albumJson(entry.content),
    finalizedAt: entry.finalized_at || null,
    updatedAt: entry.updated_at || null,
    createdAt: entry.created_at || null,
  };
}

async function albumResolveCode(db, rawCode) {
  await albumEnsureTables(db);
  const code = albumCode(rawCode);
  if (!albumCodePattern.test(code)) return null;

  const entry = await db.first(
    `SELECT e.*, s.title AS session_title, s.year AS session_year, s.access_code AS session_code
     FROM album_suenos_entries e
     JOIN album_suenos_sessions s ON s.id = e.session_id
     WHERE e.entry_code = ?`,
    code,
  );
  if (entry) {
    return {
      kind: 'entry',
      session: { id: entry.session_id, title: entry.session_title, year: entry.session_year, access_code: entry.session_code },
      entry,
    };
  }

  const session = await db.first('SELECT * FROM album_suenos_sessions WHERE access_code = ?', code);
  if (session) return { kind: 'session', session };

  // Compatibilidad con tablas previas 0036 si ya existieran en D1 remoto
  try {
    const legacyYear = await db.first(
      `SELECT y.*, a.participant_name, a.participant_key, a.access_code
       FROM album_suenos_years y JOIN album_suenos_albums a ON a.id = y.album_id
       WHERE y.year_code = ?`,
      code,
    );
    if (legacyYear) return { kind: 'legacy-year', legacyYear };
    const legacyAlbum = await db.first('SELECT * FROM album_suenos_albums WHERE access_code = ?', code);
    if (legacyAlbum) {
      const firstYear = await db.first('SELECT * FROM album_suenos_years WHERE album_id = ? ORDER BY year DESC', legacyAlbum.id);
      return { kind: 'legacy-album', legacyAlbum, legacyYear: firstYear };
    }
  } catch {}
  return null;
}

export async function albumResolveSessionEntry(db, rawCode) {
  const found = await albumResolveCode(db, rawCode);
  if (!found) return null;
  const code = albumCode(rawCode);
  return '/album-de-los-suenos?codigo=' + encodeURIComponent(code);
}

export async function albumSuenosApi({ request, url, method, db, coach }) {
  await albumEnsureTables(db);
  const path = url.pathname;
  const isRootPath = path === '/api/album-suenos' || path === '/api/album-suenos/';
  const rawCode = url.searchParams.get('codigo') || '';
  const participantKey = request.headers.get('X-Participant-Key') || '';

  if (path === '/api/album-suenos-access') {
    if (method !== 'POST') return albumFailure('Operación no disponible.', 405);
    const body = await request.json().catch(() => ({}));
    const found = await albumResolveCode(db, body.code);
    if (!found) return albumFailure('No encontramos una sesión o álbum con ese código.', 404);
    const normalizedCode = albumCode(body.code);

    if (found.kind === 'session') {
      const resumeCode = albumCode(body.entryCode || '');
      const resumeKey = typeof body.participantKey === 'string' ? body.participantKey.trim() : '';
      if (resumeCode && resumeKey) {
        const existing = await db.first(
          'SELECT * FROM album_suenos_entries WHERE session_id = ? AND entry_code = ? AND participant_key = ?',
          found.session.id, resumeCode, resumeKey,
        );
        if (existing) {
          return albumReply({
            ...albumEntryPublic(found.session, existing),
            participantKey: existing.participant_key,
            destination: '/album-de-los-suenos?codigo=' + encodeURIComponent(existing.entry_code),
          });
        }
      }
      return albumReply({
        kind: 'session',
        sessionId: found.session.id,
        sessionTitle: found.session.title,
        year: found.session.year,
        sessionCode: found.session.access_code,
        destination: '/album-de-los-suenos?codigo=' + encodeURIComponent(normalizedCode),
      });
    }

    if (found.kind === 'entry') {
      return albumReply({
        ...albumEntryPublic(found.session, found.entry),
        participantKey: found.entry.participant_key,
        destination: '/album-de-los-suenos?codigo=' + encodeURIComponent(found.entry.entry_code),
      });
    }

    // Retrocompatibilidad 0036
    const legacy = found.legacyAlbum || {
      id: found.legacyYear.album_id,
      participant_name: found.legacyYear.participant_name,
      participant_key: found.legacyYear.participant_key,
      access_code: found.legacyYear.access_code,
    };
    const yr = found.legacyYear;
    return albumReply({
      kind: 'legacy',
      id: legacy.id,
      sessionTitle: 'Álbum de los Sueños ' + (yr?.year || 2027),
      year: yr?.year || 2027,
      entryCode: yr?.year_code || legacy.access_code,
      participantName: legacy.participant_name,
      participantKey: legacy.participant_key,
      content: albumJson(yr?.content),
      finalizedAt: yr?.finalized_at || (found.kind === 'legacy-year' ? Date.now() : null),
      updatedAt: yr?.updated_at || null,
      destination: '/album-de-los-suenos?codigo=' + encodeURIComponent(normalizedCode),
    });
  }

  // ==================== RUTAS PRIVADAS DEL COACH ====================
  if (isRootPath && coach) {
    if (method === 'GET') {
      const sessionId = url.searchParams.get('session') || '';
      if (sessionId) {
        if (!albumIdPattern.test(sessionId)) return albumFailure('No encontramos esa sesión.', 404);
        const session = await db.first(
          'SELECT id, title, year, access_code AS accessCode, created_at AS createdAt, updated_at AS updatedAt FROM album_suenos_sessions WHERE id = ?',
          sessionId,
        );
        if (!session) return albumFailure('No encontramos esa sesión.', 404);
        const entries = await db.all(
          `SELECT id, entry_code AS entryCode, participant_name AS participantName, content,
                  created_at AS createdAt, updated_at AS updatedAt, finalized_at AS finalizedAt
           FROM album_suenos_entries WHERE session_id = ? ORDER BY updated_at DESC`,
          sessionId,
        );
        return albumReply({
          session,
          entries: entries.map(item => ({ ...item, content: albumJson(item.content) })),
        });
      }

      const sessions = await db.all(
        `SELECT s.id, s.title, s.year, s.access_code AS accessCode,
                s.created_at AS createdAt, s.updated_at AS updatedAt,
                COUNT(e.id) AS entriesCount,
                COALESCE(SUM(CASE WHEN e.finalized_at IS NOT NULL THEN 1 ELSE 0 END), 0) AS finalizedCount
         FROM album_suenos_sessions s
         LEFT JOIN album_suenos_entries e ON e.session_id = s.id
         GROUP BY s.id
         ORDER BY s.year DESC, s.created_at DESC`,
      );
      return albumReply({ sessions });
    }

    if (method === 'POST') {
      const body = await request.json().catch(() => ({}));
      const parsedYear = Number(body.year ?? 2027);
      if (!albumYear(parsedYear)) return albumFailure('Elige un año válido entre 2020 y 2100.');
      const defaultTitle = `Álbum de los Sueños ${parsedYear}`;
      const title = albumText(body.title || defaultTitle, 120, true);
      if (!title) return albumFailure('Escribe un nombre para la sesión.');
      const id = albumToken();
      const accessCode = 'alb' + albumToken().slice(0, 16);
      const now = Date.now();
      await db.run(
        'INSERT INTO album_suenos_sessions (id, title, year, access_code, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
        id, title, parsedYear, accessCode, now, now,
      );
      return albumReply({ session: { id, title, year: parsedYear, accessCode, createdAt: now, updatedAt: now } }, 201);
    }

    if (method === 'PATCH') {
      const entryId = url.searchParams.get('entry') || '';
      if (!albumIdPattern.test(entryId)) return albumFailure('No encontramos ese álbum.', 404);
      const body = await request.json().catch(() => ({}));
      if (body.action !== 'reopen') return albumFailure('Operación no válida.');
      const now = Date.now();
      const res = await db.run('UPDATE album_suenos_entries SET finalized_at = NULL, updated_at = ? WHERE id = ?', now, entryId);
      if (!Number(res.meta?.changes ?? res.changes)) return albumFailure('No encontramos ese álbum.', 404);
      return albumReply({ reopened: true });
    }

    if (method === 'DELETE') {
      const sessionId = url.searchParams.get('session') || '';
      const entryId = url.searchParams.get('entry') || '';
      if (sessionId) {
        if (!albumIdPattern.test(sessionId)) return albumFailure('No encontramos esa sesión.', 404);
        const exists = await db.first('SELECT id FROM album_suenos_sessions WHERE id = ?', sessionId);
        if (!exists) return albumFailure('No encontramos esa sesión.', 404);
        await db.batch([
          ['DELETE FROM album_suenos_entries WHERE session_id = ?', sessionId],
          ['DELETE FROM album_suenos_sessions WHERE id = ?', sessionId],
        ]);
        return albumReply({ deleted: true });
      }
      if (entryId) {
        if (!albumIdPattern.test(entryId)) return albumFailure('No encontramos ese álbum.', 404);
        const res = await db.run('DELETE FROM album_suenos_entries WHERE id = ?', entryId);
        return Number(res.meta?.changes ?? res.changes)
          ? albumReply({ deleted: true })
          : albumFailure('No encontramos ese álbum.', 404);
      }
      return albumFailure('Indica qué sesión o participante deseas eliminar.');
    }

    return albumFailure('Operación no disponible.', 405);
  }

  // ==================== RUTAS DE PARTICIPANTE ====================
  if (!isRootPath) return albumFailure('La dirección solicitada no existe.', 404);
  const found = rawCode ? await albumResolveCode(db, rawCode) : null;
  if (!found) return albumFailure('El acceso a la sesión o álbum no es válido.', 403);

  // Registro inicial de una persona/familia dentro de una sesión anual (ALB-...)
  if (found.kind === 'session') {
    if (method !== 'POST') return albumFailure('Guarda primero tu nombre para registrar tu álbum en esta sesión.', 405);
    const body = await request.json().catch(() => ({}));
    const content = albumSanitizeContent(body.content);
    const activeMode = content.modes[content.selectedMode] || content.modes.familiar;
    const rawName = body.participantName || activeMode.ownerName || content.modes.familiar.ownerName || content.modes.personal.ownerName;
    const participantName = albumText(rawName, 120, true);
    if (!participantName) {
      return albumFailure('Escribe primero el nombre de tu familia o tu nombre en la portada para guardar tu álbum.');
    }
    if (!content.modes.familiar.ownerName) content.modes.familiar.ownerName = participantName;
    if (!content.modes.personal.ownerName) content.modes.personal.ownerName = participantName;

    let serialized;
    try { serialized = JSON.stringify(content); } catch { return albumFailure('El contenido del álbum no es válido.'); }
    if (serialized.length > 850000) return albumFailure('El álbum supera el tamaño máximo permitido. Prueba con fotos más livianas.', 413);

    const id = albumToken();
    const entryCode = 'ano' + albumToken().slice(0, 16);
    const key = albumToken();
    const now = Date.now();
    const finalize = body.finalize === true;
    await db.batch([
      [
        `INSERT INTO album_suenos_entries
          (id, session_id, entry_code, participant_key, participant_name, content, created_at, updated_at, finalized_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        id, found.session.id, entryCode, key, participantName, serialized, now, now, finalize ? now : null,
      ],
      ['UPDATE album_suenos_sessions SET updated_at = ? WHERE id = ?', now, found.session.id],
    ]);
    const saved = await db.first('SELECT * FROM album_suenos_entries WHERE id = ?', id);
    return albumReply({
      saved: true,
      registered: true,
      participantKey: key,
      entryCode,
      album: albumEntryPublic(found.session, saved),
    }, 201);
  }

  // Consulta o actualización de un álbum ya registrado (ANO-...)
  if (found.kind === 'entry') {
    if (!participantKey || participantKey !== found.entry.participant_key) {
      return albumFailure('El acceso al álbum no es válido.', 403);
    }
    if (method === 'GET') {
      return albumReply(albumEntryPublic(found.session, found.entry));
    }
    if (method !== 'PUT') return albumFailure('Operación no disponible.', 405);
    const body = await request.json().catch(() => ({}));
    const now = Date.now();

    if (found.entry.finalized_at) {
      if (body.progressOnly !== true) {
        return albumFailure('Este álbum está finalizado. Solo puedes continuar con Raspa y Gana y tus Agradecimientos mensuales.', 409);
      }
      const existing = albumSanitizeContent(albumJson(found.entry.content));
      const incoming = albumSanitizeContent(body.content);
      const merged = {
        selectedMode: incoming.selectedMode,
        modes: {
          familiar: {
            ...existing.modes.familiar,
            scratch: incoming.modes.familiar.scratch,
            months: incoming.modes.familiar.months,
          },
          personal: {
            ...existing.modes.personal,
            scratch: incoming.modes.personal.scratch,
            months: incoming.modes.personal.months,
          },
        },
      };
      let serializedMerged;
      try { serializedMerged = JSON.stringify(merged); } catch { return albumFailure('El contenido del álbum no es válido.'); }
      if (serializedMerged.length > 850000) return albumFailure('El álbum supera el tamaño máximo permitido.', 413);
      await db.run(
        'UPDATE album_suenos_entries SET content = ?, updated_at = ? WHERE id = ?',
        serializedMerged, now, found.entry.id,
      );
      await db.run('UPDATE album_suenos_sessions SET updated_at = ? WHERE id = ?', now, found.session.id);
      const saved = await db.first('SELECT * FROM album_suenos_entries WHERE id = ?', found.entry.id);
      return albumReply({ saved: true, progressOnly: true, album: albumEntryPublic(found.session, saved) });
    }

    const content = albumSanitizeContent(body.content);
    const activeMode = content.modes[content.selectedMode] || content.modes.familiar;
    const candidateName = albumText(body.participantName || activeMode.ownerName || found.entry.participant_name, 120, true)
      || found.entry.participant_name;

    let serialized;
    try { serialized = JSON.stringify(content); } catch { return albumFailure('El contenido del álbum no es válido.'); }
    if (serialized.length > 850000) return albumFailure('El álbum supera el tamaño máximo permitido. Prueba con fotos más livianas.', 413);

    const finalize = body.finalize === true;
    const updated = await db.run(
      `UPDATE album_suenos_entries
       SET participant_name = ?, content = ?, updated_at = ?, finalized_at = ?
       WHERE id = ? AND finalized_at IS NULL`,
      candidateName, serialized, now, finalize ? now : null, found.entry.id,
    );
    if (!Number(updated.meta?.changes ?? updated.changes)) {
      return albumFailure('Este álbum está finalizado. Solo puedes continuar con Raspa y Gana y tus Agradecimientos mensuales.', 409);
    }
    await db.run('UPDATE album_suenos_sessions SET updated_at = ? WHERE id = ?', now, found.session.id);
    const saved = await db.first('SELECT * FROM album_suenos_entries WHERE id = ?', found.entry.id);
    return albumReply({ saved: true, album: albumEntryPublic(found.session, saved) });
  }

  // Retrocompatibilidad con álbumes creados con el esquema 0036
  const legacy = found.legacyAlbum || {
    id: found.legacyYear.album_id,
    participant_name: found.legacyYear.participant_name,
    participant_key: found.legacyYear.participant_key,
  };
  if (!participantKey || participantKey !== legacy.participant_key) {
    return albumFailure('El acceso al álbum no es válido.', 403);
  }
  const yr = found.legacyYear;
  if (!yr) return albumFailure('No encontramos el año de este álbum.', 404);
  if (method === 'GET') {
    return albumReply({
      kind: 'legacy',
      id: legacy.id,
      sessionTitle: 'Álbum de los Sueños ' + yr.year,
      year: yr.year,
      entryCode: yr.year_code,
      participantName: legacy.participant_name,
      content: albumJson(yr.content),
      finalizedAt: yr.finalized_at || null,
      updatedAt: yr.updated_at || null,
    });
  }
  if (method !== 'PUT' || yr.finalized_at) {
    return albumFailure(yr.finalized_at ? 'Este álbum anual está finalizado y solo se puede consultar.' : 'Operación no disponible.', yr.finalized_at ? 409 : 405);
  }
  const body = await request.json().catch(() => ({}));
  const content = albumSanitizeContent(body.content);
  const serialized = JSON.stringify(content);
  if (serialized.length > 850000) return albumFailure('El álbum supera el tamaño máximo permitido.', 413);
  const now = Date.now();
  const finalize = body.finalize === true;
  await db.run(
    'UPDATE album_suenos_years SET content = ?, updated_at = ?, finalized_at = ? WHERE id = ? AND finalized_at IS NULL',
    serialized, now, finalize ? now : null, yr.id,
  );
  const saved = await db.first('SELECT * FROM album_suenos_years WHERE id = ?', yr.id);
  return albumReply({
    saved: true,
    album: {
      kind: 'legacy',
      id: legacy.id,
      sessionTitle: 'Álbum de los Sueños ' + saved.year,
      year: saved.year,
      entryCode: saved.year_code,
      participantName: legacy.participant_name,
      content: albumJson(saved.content),
      finalizedAt: saved.finalized_at || null,
      updatedAt: saved.updated_at || null,
    },
  });
}
