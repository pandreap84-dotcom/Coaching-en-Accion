const albumToken = () => crypto.randomUUID().replaceAll('-', '');
const albumReply = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
const albumFailure = (message, status = 400) => albumReply({ error: message }, status);
const albumIdPattern = /^[a-f0-9]{32}$/;
const albumCode = value => typeof value === 'string' ? value.replace(/[-\s]/g, '').toLowerCase() : '';
const albumCodePattern = /^(?:alb|ano)[a-f0-9]{16}$/;
const albumYear = value => Number.isInteger(value) && value >= 2020 && value <= 2100;
const albumHexPattern = /^#[0-9a-f]{3}([0-9a-f]{3})?$/i;
const albumImageDataPattern = /^data:image\/(jpeg|jpg|png|webp|svg\+xml);(base64|charset=utf-8),/i;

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

const albumSafePhoto = (value, maxLength = 150000) => {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > maxLength) return '';
  return albumImageDataPattern.test(trimmed) ? trimmed : '';
};

const albumSafeWheel = (values, fallback) => {
  const source = Array.isArray(values) ? values : [];
  return Array.from({ length: 9 }, (_, index) => {
    const num = Math.round(Number(source[index]));
    return Number.isFinite(num) && num >= 1 && num <= 10 ? num : fallback[index];
  });
};

const albumSanitizeMode = (raw, fallbackCurrent, fallbackExpected) => {
  const source = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const letterSource = source.letter && typeof source.letter === 'object' && !Array.isArray(source.letter) ? source.letter : {};
  const polaroidsSource = Array.isArray(source.polaroids) ? source.polaroids : [];
  const monthsSource = Array.isArray(source.months) ? source.months : [];
  const challengeRaw = Math.trunc(Number(source.challengeIdx));
  const challengeIdx = Number.isFinite(challengeRaw) && challengeRaw >= 0 && challengeRaw <= 20 ? challengeRaw : 0;

  return {
    title: albumCleanText(source.title, 160),
    gratitude2026: albumCleanText(source.gratitude2026, 4000),
    yearAnswer: albumCleanText(source.yearAnswer, 4000),
    coverPhoto: albumSafePhoto(source.coverPhoto, 160000),
    wheelCurrent: albumSafeWheel(source.wheelCurrent, fallbackCurrent),
    wheelExpected: albumSafeWheel(source.wheelExpected, fallbackExpected),
    colorCurrent: albumSafeColor(source.colorCurrent, '#263F34'),
    colorExpected: albumSafeColor(source.colorExpected, '#B3904F'),
    letter: {
      body: albumCleanText(letterSource.body, 6000),
      signature: albumCleanText(letterSource.signature, 160),
      sealed: Boolean(letterSource.sealed),
    },
    polaroids: Array.from({ length: 4 }, (_, index) => {
      const item = polaroidsSource[index] && typeof polaroidsSource[index] === 'object' ? polaroidsSource[index] : {};
      return {
        title: albumCleanText(item.title, 140),
        why: albumCleanText(item.why, 1000),
        step: albumCleanText(item.step, 500),
        owner: albumCleanText(item.owner, 160),
        photo: albumSafePhoto(item.photo, 120000),
      };
    }),
    challengeIdx,
    months: Array.from({ length: 12 }, (_, index) => {
      const item = monthsSource[index] && typeof monthsSource[index] === 'object' ? monthsSource[index] : {};
      const text = albumCleanText(item.text, 1500);
      return { text, done: Boolean(item.done && text.trim()) };
    }),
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
  try { const parsed = raw ? JSON.parse(raw) : {}; return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}; }
  catch { return {}; }
};

async function albumAvailableYears(db, albumId) {
  return await db.all(
    'SELECT year, year_code AS yearCode, finalized_at AS finalizedAt, updated_at AS updatedAt FROM album_suenos_years WHERE album_id = ? ORDER BY year DESC',
    albumId,
  );
}

function albumPublic(row, year, availableYears = []) {
  const content = year ? albumJson(year.content) : {};
  return {
    id: row.id,
    participantName: row.participant_name,
    year: year.year,
    yearCode: year.year_code || null,
    content,
    finalizedAt: year.finalized_at || null,
    updatedAt: year.updated_at || null,
    exists: Boolean(year.id),
    availableYears,
  };
}

async function albumFind(db, rawCode) {
  const code = albumCode(rawCode);
  if (!albumCodePattern.test(code)) return null;
  const year = await db.first(`SELECT y.*, a.participant_name, a.participant_key
    FROM album_suenos_years y JOIN album_suenos_albums a ON a.id = y.album_id
    WHERE y.year_code = ?`, code);
  if (year) return { row: { id: year.album_id, participant_name: year.participant_name, participant_key: year.participant_key }, year };
  const album = await db.first('SELECT * FROM album_suenos_albums WHERE access_code = ?', code);
  return album ? { row: album, year: null } : null;
}

export async function albumSuenosApi({ request, url, method, db, coach }) {
  const path = url.pathname;
  const isRootPath = path === '/api/album-suenos' || path === '/api/album-suenos/';
  const rawCode = url.searchParams.get('codigo') || '';
  const participantKey = request.headers.get('X-Participant-Key') || '';
  const found = rawCode ? await albumFind(db, rawCode) : null;

  if (path === '/api/album-suenos-access') {
    if (method !== 'POST') return albumFailure('Operación no disponible.', 405);
    const body = await request.json().catch(() => ({}));
    const entry = await albumFind(db, body.code);
    if (!entry) return albumFailure('No encontramos un álbum con ese código.', 404);
    const availableYears = await albumAvailableYears(db, entry.row.id);
    const selected = entry.year || availableYears[0] || null;
    const normalizedCode = albumCode(body.code);
    return albumReply({
      id: entry.row.id,
      participantKey: entry.row.participant_key,
      year: selected?.year || 2027,
      yearCode: selected?.year_code || selected?.yearCode || null,
      annualOnly: Boolean(entry.year),
      availableYears,
      destination: '/album-de-los-suenos?codigo=' + encodeURIComponent(normalizedCode),
    });
  }

  if (isRootPath && coach) {
    if (method === 'GET') {
      const detailId = url.searchParams.get('id') || '';
      if (detailId) {
        if (!albumIdPattern.test(detailId)) return albumFailure('No encontramos ese álbum.', 404);
        const album = await db.first('SELECT id, access_code AS accessCode, participant_name AS participantName, created_at AS createdAt, updated_at AS updatedAt FROM album_suenos_albums WHERE id = ?', detailId);
        if (!album) return albumFailure('No encontramos ese álbum.', 404);
        const years = await db.all('SELECT year, year_code AS yearCode, content, created_at AS createdAt, updated_at AS updatedAt, finalized_at AS finalizedAt FROM album_suenos_years WHERE album_id = ? ORDER BY year DESC', detailId);
        return albumReply({ album, years: years.map(year => ({ ...year, content: albumJson(year.content) })) });
      }
      const albums = await db.all(`SELECT a.id, a.access_code AS accessCode, a.participant_name AS participantName,
        a.created_at AS createdAt, a.updated_at AS updatedAt,
        COUNT(y.id) AS years, COALESCE(SUM(CASE WHEN y.finalized_at IS NOT NULL THEN 1 ELSE 0 END), 0) AS finalizedYears
        FROM album_suenos_albums a LEFT JOIN album_suenos_years y ON y.album_id = a.id
        GROUP BY a.id ORDER BY a.created_at DESC`);
      return albumReply({ albums });
    }
    if (method === 'POST') {
      const body = await request.json().catch(() => ({}));
      const name = albumText(body.participantName, 120, true);
      if (!name) return albumFailure('Escribe el nombre del participante.');
      const id = albumToken();
      const code = 'alb' + albumToken().slice(0, 16);
      const key = albumToken();
      const now = Date.now();
      const yearCode = 'ano' + albumToken().slice(0, 16);
      await db.batch([
        ['INSERT INTO album_suenos_albums (id, access_code, participant_key, participant_name, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)', id, code, key, name, now, now],
        ['INSERT INTO album_suenos_years (id, album_id, year, year_code, content, created_at, updated_at) VALUES (?, ?, 2027, ?, ?, ?, ?)', albumToken(), id, yearCode, '{}', now, now],
      ]);
      return albumReply({ album: { id, accessCode: code, participantName: name, yearCode } }, 201);
    }
    if (method === 'PATCH') {
      const id = url.searchParams.get('id') || '';
      if (!albumIdPattern.test(id)) return albumFailure('No encontramos ese álbum.', 404);
      const body = await request.json().catch(() => ({}));
      const yearValue = Number(body.year);
      if (body.action !== 'reopen' || !albumYear(yearValue)) return albumFailure('Operación no válida.');
      const now = Date.now();
      const result = await db.run(
        'UPDATE album_suenos_years SET finalized_at = NULL, updated_at = ? WHERE album_id = ? AND year = ?',
        now, id, yearValue,
      );
      if (!Number(result.meta?.changes ?? result.changes)) return albumFailure('No encontramos ese año en el álbum.', 404);
      await db.run('UPDATE album_suenos_albums SET updated_at = ? WHERE id = ?', now, id);
      return albumReply({ reopened: true, year: yearValue });
    }
    if (method === 'DELETE') {
      const id = url.searchParams.get('id') || '';
      if (!albumIdPattern.test(id)) return albumFailure('No encontramos ese álbum.', 404);
      const existing = await db.first('SELECT id FROM album_suenos_albums WHERE id = ?', id);
      if (!existing) return albumFailure('No encontramos ese álbum.', 404);
      await db.batch([
        ['DELETE FROM album_suenos_years WHERE album_id = ?', id],
        ['DELETE FROM album_suenos_albums WHERE id = ?', id],
      ]);
      return albumReply({ deleted: true });
    }
    return albumFailure('Operación no disponible.', 405);
  }

  if (!isRootPath) return albumFailure('La dirección solicitada no existe.', 404);
  if (!found || !participantKey || participantKey !== found.row.participant_key) return albumFailure('El acceso al álbum no es válido.', 403);
  const requestedYear = Number(url.searchParams.get('year') || found.year?.year || 2027);
  if (found.year && requestedYear !== found.year.year) return albumFailure('Este código anual corresponde a otro año.', 409);
  const yearValue = found.year?.year || requestedYear;
  if (!albumYear(yearValue)) return albumFailure('Selecciona un año válido.');

  let year = await db.first('SELECT * FROM album_suenos_years WHERE album_id = ? AND year = ?', found.row.id, yearValue);
  if (method === 'GET') {
    const availableYears = await albumAvailableYears(db, found.row.id);
    if (!year) {
      return albumReply(albumPublic(found.row, { year: yearValue, year_code: null, content: '{}', finalized_at: null, updated_at: null }, availableYears));
    }
    return albumReply(albumPublic(found.row, year, availableYears));
  }

  if (method !== 'PUT') return albumFailure('Operación no disponible.', 405);
  if (found.year) return albumFailure('El código anual es solo para consultar ese año.', 403);
  if (year?.finalized_at) return albumFailure('Este álbum anual está finalizado y solo se puede consultar.', 409);

  const body = await request.json().catch(() => ({}));
  const rawContent = body.content && typeof body.content === 'object' && !Array.isArray(body.content)
    ? body.content
    : {
      title: albumCleanText(body.title, 160),
      gratitude2026: albumCleanText(body.dreams, 4000),
      yearAnswer: albumCleanText(body.firstStep, 4000),
    };
  const content = albumSanitizeContent(rawContent);
  let serialized;
  try { serialized = JSON.stringify(content); } catch { return albumFailure('El contenido del álbum no es válido.'); }
  if (serialized.length > 600000) return albumFailure('El álbum supera el tamaño máximo permitido. Prueba con fotos más livianas.', 413);

  const now = Date.now();
  const finalize = body.finalize === true;
  if (!year) {
    const yearId = albumToken();
    const yearCode = 'ano' + albumToken().slice(0, 16);
    await db.batch([
      ['INSERT INTO album_suenos_years (id, album_id, year, year_code, content, created_at, updated_at, finalized_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        yearId, found.row.id, yearValue, yearCode, serialized, now, now, finalize ? now : null],
      ['UPDATE album_suenos_albums SET updated_at = ? WHERE id = ?', now, found.row.id],
    ]);
    year = await db.first('SELECT * FROM album_suenos_years WHERE id = ?', yearId);
  } else {
    const updated = await db.run(
      'UPDATE album_suenos_years SET content = ?, updated_at = ?, finalized_at = ? WHERE id = ? AND finalized_at IS NULL',
      serialized, now, finalize ? now : null, year.id,
    );
    if (!Number(updated.meta?.changes ?? updated.changes)) {
      return albumFailure('Este álbum anual está finalizado y solo se puede consultar.', 409);
    }
    await db.run('UPDATE album_suenos_albums SET updated_at = ? WHERE id = ?', now, found.row.id);
    year = await db.first('SELECT * FROM album_suenos_years WHERE id = ?', year.id);
  }
  const availableYears = await albumAvailableYears(db, found.row.id);
  return albumReply({ saved: true, album: albumPublic(found.row, year, availableYears) });
}
