import { jsPDF } from 'jspdf';
import { construirPdfIngreso } from './public/vida-ingreso-pdf.js';
import { ingresoAcuerdoVacio, ingresoAprendizaje, ingresoCondicionesCampos, ingresoEstados, ingresoInscripcionLista, ingresoModalidades, ingresoNombrePdf, ingresoOpciones, ingresoPreVacio, ingresoPreguntas, ingresoTipos } from './public/vida-ingreso-model.js';

const ingresoEndpoint = '/api/life-intake';
const ingresoClave = /^[a-f0-9]{32}$/;
const ingresoCodigoPattern = /^vida[a-f0-9]{32}$/;
const ingresoEmailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ingresoId = () => crypto.randomUUID().replaceAll('-', '');
const ingresoNormalizaCodigo = value => String(value ?? '').replace(/[-\s]/g, '').toLowerCase();
const ingresoEmail = value => typeof value === 'string' ? value.trim().normalize('NFC').toLowerCase() : '';
const ingresoResponse = (data, status = 200, headers = {}) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
const ingresoError = (message, status = 400) => ingresoResponse({ error: message }, status);
const ingresoMissing = () => ingresoError('No encontramos un expediente autorizado.', 404);
const ingresoConflict = () => ingresoError('El expediente cambió. Abre de nuevo la herramienta y revisa los datos antes de guardar.', 409);
const ingresoCambio = result => Number(result.meta?.changes ?? result.changes);
const ingresoHash = async text => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))),
  byte => byte.toString(16).padStart(2, '0')).join('');

export async function ingresoDestino(db, rawCode) {
  const code = ingresoNormalizaCodigo(rawCode);
  if (!ingresoCodigoPattern.test(code)) return null;
  const row = await db.first('SELECT 1 FROM life_intake_processes WHERE code = ? AND archived_at IS NULL', code);
  return row ? ingresoResponse({ destination: '/ingreso-coaching-vida#codigo=' + code }) : ingresoMissing();
}

function ingresoTexto(value, limit) {
  return typeof value === 'string' && value.length <= limit ? value.trim().normalize('NFC') : null;
}

const ingresoFechaValida = value => /^\d{4}-\d{2}-\d{2}$/.test(value) && !isNaN(Date.parse(value)) &&
  new Date(value).toISOString().startsWith(value);
const ingresoHora = value => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
const ingresoNumero = value => /^(?:[1-9]|[1-9]\d|100)$/.test(value);

function ingresoCleanAgreement(value) {
  if (!value || !Array.isArray(value.agenda) || value.agenda.length > 50 ||
      !Array.isArray(value.expectativas) || value.expectativas.length !== 3) return null;
  const fields = Object.fromEntries([
    ['fecha', 10], ['tipo', 45], ['modalidad', 25], ['coach', 100], ['nombre', 100], ['correo', 180],
    ['telefono', 35], ['ciudad', 100], ['organizacion', 150], ['numero', 3],
    ...ingresoCondicionesCampos.map(([key, , limit]) => [key, limit]),
  ].map(([key, limit]) => [key, ingresoTexto(value[key], limit)]));
  if (Object.values(fields).includes(null) || !ingresoTipos.includes(fields.tipo) ||
      (fields.fecha && !ingresoFechaValida(fields.fecha)) ||
      (fields.modalidad && !ingresoModalidades.includes(fields.modalidad)) ||
      (fields.numero && !ingresoNumero(fields.numero))) return null;
  if (fields.privacidad) {
    try { if (new URL(fields.privacidad).protocol !== 'https:') return null; } catch { return null; }
  }
  const expectativas = value.expectativas.map(item => ingresoTexto(item, 850));
  if (expectativas.includes(null)) return null;
  const agenda = value.agenda.map(item => {
    if (!item || typeof item !== 'object') return null;
    const { numero, fecha, inicio, fin, modalidad, estado } = item;
    if (![numero, fecha, inicio, fin, modalidad, estado].every(field => typeof field === 'string') ||
        (numero && !ingresoNumero(numero)) || (fecha && !ingresoFechaValida(fecha)) ||
        (inicio && !ingresoHora(inicio)) || (fin && !ingresoHora(fin)) ||
        (inicio && fin && inicio >= fin) || !ingresoModalidades.includes(modalidad) || !ingresoEstados.includes(estado)) return null;
    return { numero, fecha, inicio, fin, modalidad, estado };
  });
  if (agenda.includes(null)) return null;
  return { ...fields, expectativas, agenda };
}

function ingresoCleanDiagnosis(value) {
  if (!value || !Array.isArray(value.respuestas) || value.respuestas.length !== ingresoPreguntas.length ||
      !value.respuestas.every(answer => answer === '' || ingresoOpciones.includes(answer)) ||
      (value.aprendizaje !== '' && !ingresoAprendizaje.includes(value.aprendizaje))) return null;
  return { respuestas: value.respuestas, aprendizaje: value.aprendizaje };
}

function ingresoCompleteAgreement(value) {
  return ingresoInscripcionLista(value) && value.numero && ingresoEmailPattern.test(value.correo) &&
    value.agenda.every(session => ['numero', 'fecha', 'inicio', 'fin'].every(key => session[key])) &&
    new Set(value.agenda.map(session => session.numero)).size === value.agenda.length;
}

const ingresoAccessCookieName = id => 'cp_vida_' + id;
const ingresoCookieKey = (request, id) => (request.headers.get('Cookie') || '').split(/;\s*/)
  .find(part => part.startsWith(ingresoAccessCookieName(id) + '='))?.split('=')[1];
const ingresoCookie = (id, key, secure) => ingresoAccessCookieName(id) + '=' + key +
  '; Path=' + ingresoEndpoint + '; HttpOnly; SameSite=Strict; Max-Age=15552000' + (secure ? '; Secure' : '');

function ingresoView(row) {
  return {
    id: row.id, codigo: row.code, nombre: row.name, creado: row.created_at, archivado: row.archived_at,
    revision: row.revision, acuerdo: JSON.parse(row.agreement), pre: JSON.parse(row.diagnosis),
    acuerdoPaso: row.agreement_step, prePaso: row.diagnosis_step,
    acuerdoAvance: row.agreement_updated_at, preAvance: row.diagnosis_updated_at,
    acuerdoFecha: row.agreement_at, preFecha: row.diagnosis_at, aprobacion: row.coach_approved_at,
    vinculado: Boolean(row.participant_hash),
  };
}

async function ingresoAccess(db, request, data, secureCookies) {
  const code = ingresoNormalizaCodigo(data?.codigo);
  const email = ingresoEmail(data?.correo);
  if (!ingresoCodigoPattern.test(code) || !ingresoEmailPattern.test(email) || email.length > 180) {
    return ingresoError('Escribe tu código y el correo que registró tu coach.');
  }
  const row = await db.first('SELECT * FROM life_intake_processes WHERE code = ? AND email_key = ? AND archived_at IS NULL', code, email);
  if (!row) return ingresoMissing();
  const prior = ingresoCookieKey(request, row.id);
  if (row.participant_hash) {
    return prior && await ingresoHash(prior) === row.participant_hash
      ? ingresoResponse({ id: row.id }) : ingresoError('Abre el expediente en el navegador que usaste al ingresar. Si cambiaste de dispositivo, solicita a tu coach que renueve el acceso.', 403);
  }
  const key = ingresoId() + ingresoId();
  const updated = await db.run(`UPDATE life_intake_processes SET participant_hash = ?
    WHERE id = ? AND code = ? AND email_key = ? AND participant_hash IS NULL AND archived_at IS NULL`,
    await ingresoHash(key), row.id, code, email);
  return ingresoCambio(updated) ? ingresoResponse({ id: row.id }, 200, { 'Set-Cookie': ingresoCookie(row.id, key, secureCookies) }) : ingresoConflict();
}

function ingresoBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 8192) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
  }
  return btoa(binary);
}

export async function ingresoApi(request, db, settings, authorizedCoach) {
  const url = new URL(request.url);
  const action = url.pathname.slice(ingresoEndpoint.length);
  const method = request.method;
  const origin = request.headers.get('Origin');
  if (method !== 'GET' && ((origin && origin !== url.origin) || !request.headers.get('Content-Type')?.startsWith('application/json'))) {
    return ingresoError('Solicitud no válida.', 403);
  }
  let data;
  if (method !== 'GET') {
    if (Number(request.headers.get('Content-Length')) > 45000) return ingresoError('El expediente supera el tamaño permitido.', 413);
    try {
      const raw = await request.text();
      if (raw.length > 45000) return ingresoError('El expediente supera el tamaño permitido.', 413);
      data = JSON.parse(raw);
    } catch { return ingresoError('Revisa los datos de la solicitud.'); }
    if (!data || typeof data !== 'object' || Array.isArray(data)) return ingresoError('Revisa los datos de la solicitud.');
  }
  if (action === '/acceso' && method === 'POST') return ingresoAccess(db, request, data, settings.secureCookies !== false);

  const coach = url.searchParams.get('vista') === 'coach';
  if (coach && !(await authorizedCoach())) return ingresoError('Inicia sesión en el panel del coach.', 401);
  const id = url.searchParams.get('id');
  if (!id && coach && !action) {
    if (method === 'GET') {
      return ingresoResponse({ procesos: await db.all(`SELECT id, name AS nombre, code AS codigo, created_at AS creado,
        agreement_at AS acuerdoFecha, diagnosis_at AS preFecha, archived_at AS archivado,
        agreement_step AS acuerdoPaso, diagnosis_step AS prePaso, agreement_updated_at AS acuerdoAvance,
        diagnosis_updated_at AS preAvance, json_extract(agreement, '$.coach') AS coach
        FROM life_intake_processes ORDER BY archived_at IS NOT NULL, name COLLATE NOCASE, created_at DESC`) });
    }
    if (method === 'POST') {
      const name = ingresoTexto(data.nombre, 100);
      const email = ingresoEmail(data.correo);
      const coachName = ingresoTexto(data.coach, 100);
      if (!name || !coachName || !ingresoEmailPattern.test(email) || email.length > 180) {
        return ingresoError('Completa el nombre, el correo y el nombre del coach responsable.');
      }
      const nextId = ingresoId();
      const code = 'vida' + ingresoId();
      const agreement = { ...ingresoAcuerdoVacio(name, email), coach: coachName };
      const inserted = await db.first(`INSERT INTO life_intake_processes (id, code, email_key, name, created_at, agreement, diagnosis)
        VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(email_key) DO NOTHING RETURNING id`,
        nextId, code, email, name, Date.now(), JSON.stringify(agreement), JSON.stringify(ingresoPreVacio()));
      if (inserted) return ingresoResponse({ id: nextId }, 201);
      const existing = await db.first('SELECT id FROM life_intake_processes WHERE email_key = ?', email);
      return ingresoResponse({ id: existing.id, existente: true });
    }
  }
  if (!ingresoClave.test(id ?? '')) return ingresoMissing();
  const row = await db.first('SELECT * FROM life_intake_processes WHERE id = ?', id);
  if (!row) return ingresoMissing();
  if (!coach) {
    const browserKey = ingresoCookieKey(request, id);
    if (row.archived_at || !row.participant_hash || !/^[a-f0-9]{64}$/.test(browserKey ?? '') ||
        await ingresoHash(browserKey) !== row.participant_hash) return ingresoMissing();
  }
  const tipo = url.searchParams.get('tipo');
  if (action === '/pdf' && method === 'GET' && ['acuerdo', 'pre'].includes(tipo)) {
    const doc = await db.first('SELECT pdf_base64 FROM life_intake_documents WHERE process_id = ? AND kind = ?', id, tipo);
    if (!doc) return ingresoError('El PDF estará disponible después de finalizar la herramienta.', 404);
    return new Response(Uint8Array.from(atob(doc.pdf_base64), character => character.charCodeAt(0)), {
      headers: { 'Cache-Control': 'no-store', 'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename="' + ingresoNombrePdf(tipo) + '"', 'X-Content-Type-Options': 'nosniff' },
    });
  }
  if (!action && method === 'GET') {
    const view = ingresoView(row);
    if (coach) view.agendaHistorial = (await db.all(`SELECT changed_at AS fecha, agenda FROM life_intake_agenda_history
      WHERE process_id = ? ORDER BY revision DESC`, id)).map(item => ({ ...item, agenda: JSON.parse(item.agenda) }));
    return ingresoResponse(view);
  }
  if (action === '/coach' && coach && ((method === 'POST' && data.accion === 'eliminar') || method === 'DELETE')) {
    if (data.confirm !== 'ELIMINAR') return ingresoError('Escribe ELIMINAR para confirmar el borrado definitivo.');
    await db.batch([
      ['DELETE FROM life_intake_documents WHERE process_id = ?', id],
      ['DELETE FROM life_intake_agenda_history WHERE process_id = ?', id],
      ['DELETE FROM life_intake_processes WHERE id = ?', id],
    ]);
    await Promise.resolve()
      .then(() => db.run("DELETE FROM process_session_links WHERE tool_key IN ('inscripcion-vida', 'prediagnostico-vida') AND session_id = ?", id))
      .catch(err => (/no such table/i.test(String(err?.message || err || '')) ? null : Promise.reject(err)));
    return ingresoResponse({ deleted: true, eliminado: true });
  }
  if (row.archived_at) return ingresoError('El expediente está archivado.', 409);
  if (action === '/coach' && coach && method === 'POST') {
    if (data.accion === 'archivar') {
      await db.run(`UPDATE life_intake_processes SET archived_at = ?, participant_hash = NULL,
        revision = revision + 1 WHERE id = ? AND archived_at IS NULL`, Date.now(), id);
      return ingresoResponse({ archivado: true });
    }
    if (data.accion === 'renovar') {
      await db.run(`UPDATE life_intake_processes SET participant_hash = NULL,
        revision = revision + 1 WHERE id = ? AND archived_at IS NULL`, id);
      return ingresoResponse({ renovado: true });
    }
    if (data.accion === 'aprobar' && row.agreement_at) {
      await db.run(`UPDATE life_intake_processes SET coach_approved_at = COALESCE(coach_approved_at, ?)
        WHERE id = ? AND archived_at IS NULL`, Date.now(), id);
      return ingresoResponse({ aprobado: true });
    }
    return ingresoError('No se pudo aplicar ese cambio al expediente.');
  }
  if (!['acuerdo', 'pre'].includes(tipo) || method !== 'POST' || !['/guardar', '/finalizar'].includes(action)) {
    return ingresoError('Operación no disponible.', 405);
  }
  const agreement = tipo === 'acuerdo';
  const closed = agreement ? row.agreement_at : row.diagnosis_at;
  if (closed) return ingresoError('La herramienta ya está finalizada.', 409);
  if (data.revision !== row.revision) return ingresoConflict();
  const view = ingresoView(row);
  const next = agreement ? ingresoCleanAgreement(data.payload) : ingresoCleanDiagnosis(data.payload);
  const step = data.paso;
  if (!next || !Number.isInteger(step) || step < 0 || step > (agreement ? 4 : 3)) {
    return ingresoError('Revisa los campos. Las fechas y horas de la agenda deben ser válidas y el enlace de privacidad debe comenzar con https.');
  }
  if (agreement) {
    if (ingresoEmail(next.correo) !== row.email_key) return ingresoError('El correo debe coincidir con el del expediente.');
    if (!coach) next.coach = view.acuerdo.coach;
  }
  if (coach && !agreement) return ingresoError('El prediagnóstico lo responde el coachee.', 403);
  const statements = [];
  const now = Date.now();
  const guards = 'id = ? AND revision = ? AND archived_at IS NULL';
  const guardArgs = [id, row.revision];
  if (action === '/finalizar') {
    if (coach) return ingresoError('La finalización corresponde al coachee.', 403);
    if (agreement && (!ingresoCompleteAgreement(next) || data.acepta !== true)) {
      return ingresoError('Completa los datos, revisa la agenda y confirma tu aceptación antes de finalizar.');
    }
    if (!agreement && (!next.respuestas.every(Boolean) || !next.aprendizaje)) {
      return ingresoError('Responde las 14 preguntas y elige tu preferencia de aprendizaje antes de finalizar.');
    }
    const snapshot = { acuerdo: agreement ? next : view.acuerdo, pre: agreement ? null : next, codigo: row.code, fecha: now,
      aceptacion: agreement ? { nombre: next.nombre, correo: row.email_key, fecha: now, formato: 1, metodo: 'aceptación en la plataforma' } : null };
    const serialized = JSON.stringify(snapshot);
    const pdf = ingresoBase64(construirPdfIngreso(jsPDF, tipo, snapshot).output('arraybuffer'));
    statements.push([`INSERT INTO life_intake_documents (process_id, kind, created_at, snapshot, digest, pdf_base64)
      SELECT id, ?, ?, ?, ?, ? FROM life_intake_processes WHERE ${guards}`,
      tipo, now, serialized, await ingresoHash(serialized), pdf, ...guardArgs]);
  }
  if (agreement && JSON.stringify(next.agenda) !== JSON.stringify(view.acuerdo.agenda)) {
    statements.push([`INSERT INTO life_intake_agenda_history (process_id, revision, changed_at, agenda)
      SELECT id, revision + 1, ?, ? FROM life_intake_processes WHERE ${guards}`, now, JSON.stringify(next.agenda), ...guardArgs]);
  }
  const payloadColumn = agreement ? 'agreement' : 'diagnosis';
  const stageColumn = agreement ? 'agreement_step' : 'diagnosis_step';
  const dateColumn = agreement ? 'agreement_at' : 'diagnosis_at';
  const updatedColumn = agreement ? 'agreement_updated_at' : 'diagnosis_updated_at';
  statements.push([`UPDATE life_intake_processes SET ${payloadColumn} = ?, ${stageColumn} = ?,
    ${dateColumn} = ?, ${updatedColumn} = ?, revision = revision + 1${agreement ? ', name = ?' : ''} WHERE ${guards}`,
    JSON.stringify(next), step, action === '/finalizar' ? now : null, now, ...(agreement ? [next.nombre || row.name] : []), ...guardArgs]);
  const updates = await db.batch(statements);
  if (!ingresoCambio(updates.at(-1))) return ingresoConflict();
  return ingresoResponse(ingresoView(await db.first('SELECT * FROM life_intake_processes WHERE id = ?', id)));
}
