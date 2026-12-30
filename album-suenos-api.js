const albumToken = () => crypto.randomUUID().replaceAll('-', '');
const albumReply = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
const albumFailure = (message, status = 400) => albumReply({ error: message }, status);
const albumIdPattern = /^[a-f0-9]{32}$/;
const albumCode = value => typeof value === 'string' ? value.replace(/[-\s]/g, '').toLowerCase() : '';
const albumCodePattern = /^(?:alb|ano)[a-f0-9]{16}$/;
const albumYear = value => Number.isInteger(value) && value >= 2020 && value <= 2100;
const albumText = (value, limit, required = false) => {
  if (typeof value !== 'string') return required ? null : '';
  const clean = value.trim().normalize('NFC');
  return clean.length <= limit && (!required || clean.length > 0) ? clean : null;
};
const albumJson = raw => {
  try { const parsed = raw ? JSON.parse(raw) : {}; return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}; }
  catch { return {}; }
};

function albumPublic(row, year) {
  const content = albumJson(year.content);
  return {
    id: row.id, participantName: row.participant_name, year: year.year,
    yearCode: year.year_code, content, finalizedAt: year.finalized_at || null,
    updatedAt: year.updated_at,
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
  const rawCode = url.searchParams.get('codigo') || '';
  const participantKey = request.headers.get('X-Participant-Key') || '';
  const found = rawCode ? await albumFind(db, rawCode) : null;

  if (path === '/api/album-suenos-access') {
    if (method !== 'POST') return albumFailure('Operación no disponible.', 405);
    const body = await request.json().catch(() => ({}));
    const entry = await albumFind(db, body.code);
    if (!entry) return albumFailure('No encontramos un álbum con ese código.', 404);
    const selected = entry.year || await db.first('SELECT * FROM album_suenos_years WHERE album_id = ? ORDER BY year DESC', entry.row.id);
    return albumReply({ id: entry.row.id, participantKey: entry.row.participant_key,
      year: selected?.year || 2027, yearCode: selected?.year_code || null,
      destination: '/album-de-los-suenos?codigo=' + encodeURIComponent(body.code) });
  }

  if (path === '/api/album-suenos' && coach) {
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
        COUNT(y.id) AS years, SUM(CASE WHEN y.finalized_at IS NOT NULL THEN 1 ELSE 0 END) AS finalizedYears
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
      await db.batch([
        ['INSERT INTO album_suenos_albums (id, access_code, participant_key, participant_name, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)', id, code, key, name, now, now],
        ['INSERT INTO album_suenos_years (id, album_id, year, year_code, content, created_at, updated_at) VALUES (?, ?, 2027, ?, ?, ?, ?)', albumToken(), id, 'ano' + albumToken().slice(0, 16), '{}', now, now],
      ]);
      const year = await db.first('SELECT * FROM album_suenos_years WHERE album_id = ? AND year = 2027', id);
      return albumReply({ album: { id, accessCode: code, participantName: name, yearCode: year.year_code } }, 201);
    }
    if (method === 'DELETE') {
      const id = url.searchParams.get('id') || '';
      if (!albumIdPattern.test(id)) return albumFailure('No encontramos ese álbum.', 404);
      const result = await db.run('DELETE FROM album_suenos_albums WHERE id = ?', id);
      return Number(result.meta?.changes ?? result.changes) ? albumReply({ deleted: true }) : albumFailure('No encontramos ese álbum.', 404);
    }
    return albumFailure('Operación no disponible.', 405);
  }

  if (path !== '/api/album-suenos' && path !== '/api/album-suenos/') return albumFailure('La dirección solicitada no existe.', 404);
  if (!found || !participantKey || participantKey !== found.row.participant_key) return albumFailure('El acceso al álbum no es válido.', 403);
  const requestedYear = Number(url.searchParams.get('year') || found.year?.year || 2027);
  if (found.year && requestedYear !== found.year.year) return albumFailure('Este código anual corresponde a otro año.', 409);
  const yearValue = found.year?.year || requestedYear;
  if (!albumYear(yearValue)) return albumFailure('Selecciona un año válido.');
  let year = await db.first('SELECT * FROM album_suenos_years WHERE album_id = ? AND year = ?', found.row.id, yearValue);
  if (!year) {
    const now = Date.now();
    await db.run('INSERT INTO album_suenos_years (id, album_id, year, year_code, content, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      albumToken(), found.row.id, yearValue, 'ano' + albumToken().slice(0, 16), '{}', now, now);
    year = await db.first('SELECT * FROM album_suenos_years WHERE album_id = ? AND year = ?', found.row.id, yearValue);
  }
  if (method === 'GET') return albumReply(albumPublic(found.row, year));
  if (method !== 'PUT' || year.finalized_at) return albumFailure(year.finalized_at ? 'Este álbum anual está finalizado y solo se puede consultar.' : 'Operación no disponible.', year.finalized_at ? 409 : 405);
  const body = await request.json().catch(() => ({}));
  const content = body.content && typeof body.content === 'object' && !Array.isArray(body.content)
    ? body.content
    : {
      title: albumText(body.title, 160) || '',
      dreams: albumText(body.dreams, 5000) || '',
      firstStep: albumText(body.firstStep, 2000) || '',
      resources: albumText(body.resources, 2000) || '',
    };
  let serialized;
  try { serialized = JSON.stringify(content); } catch { return albumFailure('El contenido del álbum no es válido.'); }
  if (serialized.length > 500000) return albumFailure('El álbum supera el tamaño máximo permitido.', 413);
  const now = Date.now();
  const finalize = body.finalize === true;
  await db.run('UPDATE album_suenos_years SET content = ?, updated_at = ?, finalized_at = ? WHERE id = ? AND finalized_at IS NULL',
    serialized, now, finalize ? now : null, year.id);
  await db.run('UPDATE album_suenos_albums SET updated_at = ? WHERE id = ?', now, found.row.id);
  const saved = await db.first('SELECT * FROM album_suenos_years WHERE id = ?', year.id);
  return albumReply({ saved: true, album: albumPublic(found.row, saved) });
}
