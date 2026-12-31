import { jsPDF } from 'jspdf';
import { construirPdfIngreso } from './public/vida-ingreso-pdf.js';
import {
  ingresoAcuerdoVacio, ingresoAprendizaje, ingresoClausulas, ingresoCondicionesCampos, ingresoEstados, ingresoFirmaMetodo,
  ingresoInscripcionLista, ingresoModalidades, ingresoNombrePdf, ingresoOpciones, ingresoPreVacio, ingresoPreguntas,
  ingresoTextoAceptacion, ingresoTextoFirmaElectronica, ingresoTipos, ingresoVersionAcuerdo,
} from './public/vida-ingreso-model.js';
import {
  firmaAnio, firmaCodigoAleatorio, firmaCodigoMaxIntentos, firmaCodigoMaxPorHora, firmaCodigoMinutos, firmaCodigoValido,
  firmaConfigCorreo, firmaDispositivo, firmaEnviarCodigoCorreo, firmaHashCodigo, firmaHashTexto, firmaImagenPngValida, firmaIp,
  firmaNormalizaCodigo, firmaRadicado,
} from './firma-electronica.js';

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
const ingresoHashBytes = async buffer => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', buffer)),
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
    ['fecha', 10], ['tipo', 45], ['modalidad', 25], ['coach', 100], ['nombre', 100], ['documento', 30], ['correo', 180],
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

function ingresoFirmaVista(signature, coach) {
  const evidence = JSON.parse(signature.evidence || '{}');
  const canal = signature.code_channel || evidence.canalCodigo || 'panel';
  const view = {
    estado: 'firmado',
    radicado: signature.radicado,
    firmadoEn: signature.signed_at,
    nombre: evidence.nombre || '',
    documento: evidence.documento || '',
    correo: evidence.correo || '',
    telefono: evidence.telefono || '',
    versionAcuerdo: signature.agreement_version,
    canal,
    metodoVerificacion: ingresoFirmaMetodo(canal),
    solicitadoEn: signature.code_requested_at,
    verificadoEn: signature.code_verified_at,
    hashAcuerdo: signature.agreement_digest,
    hashFirma: signature.signature_digest,
    hashEvidencia: evidence.hashEvidencia || '',
    aceptaTerminos: Boolean(signature.accepted_terms),
    aceptaFirmaElectronica: Boolean(signature.accepted_electronic),
    imagen: signature.signature_data,
  };
  if (coach) {
    view.ip = signature.ip;
    view.userAgent = signature.user_agent;
    view.dispositivo = signature.device;
    view.hashPdf = signature.pdf_digest;
    view.hashDocumento = signature.snapshot_digest;
  }
  return view;
}

async function ingresoVista(db, row, coach) {
  const view = ingresoView(row);
  const now = Date.now();
  const firmaRow = await db.first(`SELECT * FROM life_intake_signatures
    WHERE process_id = ? AND status = 'firmado' ORDER BY signed_at DESC LIMIT 1`, row.id);
  const invalidRow = firmaRow ? null : await db.first(`SELECT radicado, signed_at, invalidated_at, invalidated_reason
    FROM life_intake_signatures WHERE process_id = ? AND status = 'invalidado' ORDER BY invalidated_at DESC LIMIT 1`, row.id);
  view.firma = firmaRow ? ingresoFirmaVista(firmaRow, coach) : null;
  view.firmaEstado = firmaRow ? 'firmado' : row.agreement_at ? 'pendiente' : invalidRow ? 'invalidada' : 'sin_firmar';
  view.radicadoFirma = firmaRow ? firmaRow.radicado : null;
  view.ultimaInvalidacion = invalidRow ? {
    radicado: invalidRow.radicado, firmadoEn: invalidRow.signed_at,
    invalidadaEn: invalidRow.invalidated_at, motivo: invalidRow.invalidated_reason,
  } : null;
  if (coach) {
    view.firmaHistorial = (await db.all(`SELECT radicado, signed_at, status, invalidated_at, invalidated_reason
      FROM life_intake_signatures WHERE process_id = ? ORDER BY signed_at DESC`, row.id)).map(item => ({
      radicado: item.radicado, firmadoEn: item.signed_at, estado: item.status,
      invalidadaEn: item.invalidated_at, motivo: item.invalidated_reason,
    }));
    view.agendaHistorial = (await db.all(`SELECT changed_at AS fecha, agenda FROM life_intake_agenda_history
      WHERE process_id = ? ORDER BY revision DESC`, row.id)).map(item => ({ ...item, agenda: JSON.parse(item.agenda) }));
  }
  const codeRow = await db.first(`SELECT * FROM life_intake_verification_codes
    WHERE process_id = ? AND used_at IS NULL AND revoked_at IS NULL ORDER BY created_at DESC LIMIT 1`, row.id);
  if (codeRow) {
    const active = Boolean(codeRow.code) && codeRow.expires_at > now &&
      codeRow.attempts < firmaCodigoMaxIntentos && !row.agreement_at;
    if (coach) {
      if (active) {
        view.codigoPendiente = {
          codigo: codeRow.code, solicitadoEn: codeRow.created_at, expiraEn: codeRow.expires_at,
          intentos: codeRow.attempts, revision: codeRow.revision,
        };
      } else if (!row.agreement_at) {
        view.codigoEstado = codeRow.attempts >= firmaCodigoMaxIntentos ? 'bloqueado' : 'vencido';
      }
    } else if (!row.agreement_at) {
      view.verificacion = {
        activo: active,
        canal: codeRow.channel,
        solicitadoEn: codeRow.created_at,
        expiraEn: codeRow.expires_at,
        intentos: codeRow.attempts,
        intentosRestantes: Math.max(0, firmaCodigoMaxIntentos - codeRow.attempts),
        bloqueado: codeRow.attempts >= firmaCodigoMaxIntentos,
        revision: codeRow.revision,
      };
    }
  }
  return view;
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
  if (ingresoCambio(updated)) {
    if (typeof procesosSyncSession === 'function') {
      const ag = prcParseJson(row.agreement, {});
      await procesosSyncSession(db, {
        toolKey: 'inscripcion-vida', sessionId: row.id, modality: 'vida',
        docId: ag.documento || '', name: row.name, email: row.email_key, title: row.name,
      });
    }
    return ingresoResponse({ id: row.id }, 200, { 'Set-Cookie': ingresoCookie(row.id, key, secureCookies) });
  }
  return ingresoConflict();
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
  const bodyLimit = action === '/firmar' ? 400000 : 45000;
  let data;
  if (method !== 'GET') {
    if (Number(request.headers.get('Content-Length')) > bodyLimit) return ingresoError('El expediente supera el tamaño permitido.', 413);
    try {
      const raw = await request.text();
      if (raw.length > bodyLimit) return ingresoError('El expediente supera el tamaño permitido.', 413);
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
      return ingresoResponse({ procesos: await db.all(`SELECT p.id, p.name AS nombre, p.code AS codigo, p.created_at AS creado,
        p.agreement_at AS acuerdoFecha, p.diagnosis_at AS preFecha, p.archived_at AS archivado,
        p.agreement_step AS acuerdoPaso, p.diagnosis_step AS prePaso, p.agreement_updated_at AS acuerdoAvance,
        p.diagnosis_updated_at AS preAvance, json_extract(p.agreement, '$.coach') AS coach,
        (SELECT s.radicado FROM life_intake_signatures s WHERE s.process_id = p.id AND s.status = 'firmado'
          ORDER BY s.signed_at DESC LIMIT 1) AS radicadoFirma
        FROM life_intake_processes p ORDER BY p.archived_at IS NOT NULL, p.name COLLATE NOCASE, p.created_at DESC`) });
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
      if (inserted) {
        if (typeof procesosSyncSession === 'function') {
          await procesosSyncSession(db, {
            toolKey: 'inscripcion-vida', sessionId: nextId, modality: 'vida',
            docId: agreement.documento || '', name, email, title: name, createdAt: Date.now(),
          });
        }
        return ingresoResponse({ id: nextId }, 201);
      }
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
  if (!action && method === 'GET') return ingresoResponse(await ingresoVista(db, row, coach));
  if (action === '/coach' && coach && ((method === 'POST' && data.accion === 'eliminar') || method === 'DELETE')) {
    if (data.confirm !== 'ELIMINAR') return ingresoError('Escribe ELIMINAR para confirmar el borrado definitivo.');
    for (const table of ['life_intake_verification_codes', 'life_intake_radicados', 'life_intake_signatures']) {
      await Promise.resolve()
        .then(() => db.run(`DELETE FROM ${table} WHERE process_id = ?`, id))
        .catch(err => (/no such table/i.test(String(err?.message || err || '')) ? null : Promise.reject(err)));
    }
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
    if (data.accion === 'invalidar') {
      const signed = await db.first(`SELECT 1 FROM life_intake_signatures WHERE process_id = ? AND status = 'firmado'`, id);
      if (!row.agreement_at && !signed) return ingresoError('El acuerdo aún no tiene una firma que invalidar.', 400);
      const now = Date.now();
      const reason = ingresoTexto(data.motivo, 200) || 'Corrección solicitada por el coach';
      const statements = [
        [`UPDATE life_intake_signatures SET status = 'invalidado', invalidated_at = ?, invalidated_reason = ?
          WHERE process_id = ? AND status = 'firmado'`, now, reason, id],
        [`UPDATE life_intake_verification_codes SET revoked_at = ?, code = NULL
          WHERE process_id = ? AND used_at IS NULL AND revoked_at IS NULL`, now, id],
        [`DELETE FROM life_intake_documents WHERE process_id = ? AND kind = 'acuerdo'`, id],
        [`UPDATE life_intake_processes SET agreement_at = NULL, coach_approved_at = NULL, agreement_step = 4,
          agreement_updated_at = ?, revision = revision + 1
          WHERE id = ? AND archived_at IS NULL AND (agreement_at IS NOT NULL OR
            EXISTS (SELECT 1 FROM life_intake_signatures WHERE process_id = life_intake_processes.id AND status = 'firmado'))`,
          now, id],
      ];
      const updates = await db.batch(statements);
      if (!ingresoCambio(updates.at(-1))) return ingresoConflict();
      return ingresoResponse({ invalidado: true });
    }
    return ingresoError('No se pudo aplicar ese cambio al expediente.');
  }
  if (action === '/codigo' && method === 'POST') {
    if (coach) return ingresoError('El código de verificación lo solicita el coachee desde su propia pantalla.', 403);
    if (tipo !== 'acuerdo') return ingresoError('Operación no disponible.', 405);
    if (row.agreement_at) return ingresoError('El acuerdo ya está firmado.', 409);
    if (data.revision !== row.revision) return ingresoConflict();
    const agreement = ingresoView(row).acuerdo;
    if (!ingresoCompleteAgreement(agreement)) {
      return ingresoError('Completa los datos y la agenda del acuerdo antes de solicitar el código.');
    }
    if (ingresoEmail(agreement.correo) !== row.email_key) return ingresoError('El correo debe coincidir con el del expediente.');
    if (data.aceptaTerminos !== true || data.aceptaFirmaElectronica !== true) {
      return ingresoError('Marca las dos casillas de aceptación antes de solicitar el código.');
    }
    const now = Date.now();
    const recent = await db.first('SELECT COUNT(*) AS total FROM life_intake_verification_codes WHERE process_id = ? AND created_at > ?', id, now - 3600000);
    if (Number(recent?.total ?? 0) >= firmaCodigoMaxPorHora) {
      return ingresoError('Se solicitaron demasiados códigos en la última hora. Inténtalo de nuevo más tarde.', 429);
    }
    const code = firmaCodigoAleatorio();
    const codeId = ingresoId();
    const expiresAt = now + firmaCodigoMinutos * 60000;
    const userAgent = (request.headers.get('User-Agent') || '').slice(0, 400);
    const ip = firmaIp(request);
    const created = await db.batch([
      [`UPDATE life_intake_verification_codes SET revoked_at = ?, code = NULL
        WHERE process_id = ? AND used_at IS NULL AND revoked_at IS NULL`, now, id],
      [`INSERT INTO life_intake_verification_codes (id, process_id, revision, code, code_hash, created_at, expires_at, channel, requested_ip, requested_user_agent)
        SELECT ?, id, ?, ?, ?, ?, ?, 'panel', ?, ? FROM life_intake_processes
        WHERE id = ? AND revision = ? AND archived_at IS NULL AND agreement_at IS NULL`,
        codeId, row.revision, code, await firmaHashCodigo(id, code), now, expiresAt, ip, userAgent, id, row.revision],
    ]);
    if (!ingresoCambio(created.at(-1))) return ingresoConflict();
    let channel = 'panel';
    if (firmaConfigCorreo(settings) && await firmaEnviarCodigoCorreo(settings, { to: row.email_key, name: row.name, code })) {
      channel = 'correo';
      await db.run('UPDATE life_intake_verification_codes SET channel = ? WHERE id = ?', channel, codeId);
    }
    return ingresoResponse({ solicitado: true, canal: channel, solicitadoEn: now, expiraEn: expiresAt, correoEnviado: channel === 'correo' });
  }
  if (action === '/firmar' && method === 'POST') {
    if (coach) return ingresoError('La firma corresponde al coachee desde su propia pantalla.', 403);
    if (tipo !== 'acuerdo') return ingresoError('Operación no disponible.', 405);
    if (row.agreement_at) return ingresoError('El acuerdo ya está firmado.', 409);
    if (data.revision !== row.revision) return ingresoConflict();
    if (data.aceptaTerminos !== true || data.aceptaFirmaElectronica !== true) {
      return ingresoError('Marca las dos casillas de aceptación antes de firmar.');
    }
    const agreement = ingresoView(row).acuerdo;
    if (ingresoEmail(agreement.correo) !== row.email_key) return ingresoError('El correo debe coincidir con el del expediente.');
    if (!ingresoCompleteAgreement(agreement)) {
      return ingresoError('Completa los datos y la agenda del acuerdo antes de firmar.');
    }
    if (!firmaCodigoValido(data.codigo)) return ingresoError('Escribe el código de verificación de 6 dígitos.');
    if (!firmaImagenPngValida(data.firma)) return ingresoError('Dibuja tu firma en el recuadro antes de firmar.');
    const now = Date.now();
    const codeRow = await db.first(`SELECT * FROM life_intake_verification_codes
      WHERE process_id = ? AND used_at IS NULL AND revoked_at IS NULL ORDER BY created_at DESC LIMIT 1`, id);
    if (!codeRow || !codeRow.code) return ingresoError('Solicita un código de verificación antes de firmar.');
    if (codeRow.revision !== row.revision) {
      return ingresoError('El acuerdo cambió después de solicitar el código. Solicita uno nuevo.', 409);
    }
    if (codeRow.attempts >= firmaCodigoMaxIntentos) {
      return ingresoError('El código quedó bloqueado tras 3 intentos. Solicita uno nuevo.');
    }
    if (codeRow.expires_at <= now) {
      await db.run('UPDATE life_intake_verification_codes SET code = NULL WHERE id = ?', codeRow.id);
      return ingresoError('El código venció. Solicita uno nuevo.');
    }
    const codeHash = await firmaHashCodigo(id, firmaNormalizaCodigo(data.codigo));
    if (codeHash !== codeRow.code_hash) {
      const attempts = codeRow.attempts + 1;
      await db.run(`UPDATE life_intake_verification_codes
        SET attempts = ?, code = CASE WHEN ? >= ? THEN NULL ELSE code END
        WHERE id = ? AND used_at IS NULL`, attempts, attempts, firmaCodigoMaxIntentos, codeRow.id);
      const restantes = firmaCodigoMaxIntentos - attempts;
      return ingresoError(restantes <= 0
        ? 'Código incorrecto. Quedó bloqueado tras 3 intentos; solicita uno nuevo.'
        : 'Código incorrecto. ' + (restantes === 1 ? 'Te queda 1 intento.' : 'Te quedan ' + restantes + ' intentos.'));
    }
    const year = firmaAnio(now);
    const seqRow = await db.first('INSERT INTO life_intake_radicados (year, process_id, created_at) VALUES (?, ?, ?) RETURNING seq', year, id, now);
    let committed = false;
    try {
      const radicado = firmaRadicado(year, seqRow.seq);
      const userAgent = (request.headers.get('User-Agent') || '').slice(0, 400);
      const ip = firmaIp(request);
      const device = firmaDispositivo(userAgent);
      const signatureData = data.firma;
      const hashAcuerdo = await ingresoHash(JSON.stringify(agreement));
      const hashFirma = await ingresoHash(signatureData);
      const textoAcuerdoHash = await firmaHashTexto(JSON.stringify({
        version: ingresoVersionAcuerdo, clausulas: ingresoClausulas,
        aceptacion: ingresoTextoAceptacion, firma: ingresoTextoFirmaElectronica,
      }));
      const evidenceBase = {
        radicado, versionAcuerdo: ingresoVersionAcuerdo, textoAcuerdoHash,
        nombre: agreement.nombre, documento: agreement.documento, correo: row.email_key, telefono: agreement.telefono,
        hashAcuerdo, hashFirma, aceptaTerminos: true, aceptaFirmaElectronica: true,
        canalCodigo: codeRow.channel, codigoSolicitadoEn: codeRow.created_at, codigoVerificadoEn: now, firmadoEn: now,
        ip, userAgent, dispositivo: device,
      };
      const hashEvidencia = await ingresoHash(JSON.stringify(evidenceBase));
      const evidence = { ...evidenceBase, hashEvidencia };
      const firma = {
        radicado, firmadoEn: now, nombre: agreement.nombre, documento: agreement.documento,
        correo: row.email_key, telefono: agreement.telefono, versionAcuerdo: ingresoVersionAcuerdo,
        canal: codeRow.channel, solicitadoEn: codeRow.created_at, verificadoEn: now,
        hashAcuerdo, hashFirma, hashEvidencia, ip, dispositivo: device, userAgent,
        aceptaTerminos: true, aceptaFirmaElectronica: true, imagen: signatureData,
      };
      const snapshot = {
        acuerdo: agreement, pre: null, codigo: row.code, fecha: now,
        aceptacion: {
          nombre: agreement.nombre, documento: agreement.documento, correo: row.email_key, fecha: now, formato: 2,
          metodo: 'firma electrónica simple con código de verificación', radicado, versionAcuerdo: ingresoVersionAcuerdo,
          aceptaTerminos: true, aceptaFirmaElectronica: true,
          verificacion: { canal: codeRow.channel, solicitadoEn: codeRow.created_at, verificadoEn: now },
          hashAcuerdo, hashFirma, hashEvidencia,
        },
        evidencia: evidence,
      };
      const serialized = JSON.stringify(snapshot);
      const snapshotDigest = await ingresoHash(serialized);
      const pdfBuffer = construirPdfIngreso(jsPDF, 'acuerdo', snapshot, firma).output('arraybuffer');
      const pdfBase64 = ingresoBase64(pdfBuffer);
      const pdfDigest = await ingresoHashBytes(pdfBuffer);
      const signatureId = ingresoId();
      const guards = 'id = ? AND revision = ? AND archived_at IS NULL AND agreement_at IS NULL';
      const guardArgs = [id, row.revision];
      const updates = await db.batch([
        [`INSERT INTO life_intake_signatures (id, process_id, radicado, agreement_version, agreement_digest, agreement_snapshot, signature_data, signature_digest, accepted_terms, accepted_electronic, code_channel, code_requested_at, code_verified_at, signed_at, ip, user_agent, device, evidence, snapshot, snapshot_digest, pdf_digest, pdf_base64, status)
          SELECT ?, id, ?, ?, ?, ?, ?, ?, 1, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'firmado' FROM life_intake_processes WHERE ${guards}`,
          signatureId, radicado, ingresoVersionAcuerdo, hashAcuerdo, JSON.stringify(agreement), signatureData, hashFirma,
          codeRow.channel, codeRow.created_at, now, now, ip, userAgent, device, JSON.stringify(evidence), serialized,
          snapshotDigest, pdfDigest, pdfBase64, ...guardArgs],
        [`UPDATE life_intake_verification_codes SET used_at = ?, code = NULL
          WHERE id = ? AND process_id = ? AND used_at IS NULL AND revoked_at IS NULL`, now, codeRow.id, id],
        [`UPDATE life_intake_verification_codes SET revoked_at = ?, code = NULL
          WHERE process_id = ? AND used_at IS NULL AND revoked_at IS NULL AND id <> ?`, now, id, codeRow.id],
        [`INSERT OR REPLACE INTO life_intake_documents (process_id, kind, created_at, snapshot, digest, pdf_base64)
          SELECT id, 'acuerdo', ?, ?, ?, ? FROM life_intake_processes WHERE ${guards}`,
          now, serialized, snapshotDigest, pdfBase64, ...guardArgs],
        [`UPDATE life_intake_processes SET agreement = ?, agreement_step = 4, agreement_at = ?, agreement_updated_at = ?,
          name = ?, revision = revision + 1 WHERE ${guards}`,
          JSON.stringify(agreement), now, now, agreement.nombre || row.name, ...guardArgs],
      ]);
      if (!ingresoCambio(updates.at(-1))) return ingresoConflict();
      committed = true;
    } finally {
      if (!committed) await db.run('DELETE FROM life_intake_radicados WHERE seq = ?', seqRow.seq);
    }
    const saved = await db.first('SELECT * FROM life_intake_processes WHERE id = ?', id);
    return ingresoResponse(await ingresoVista(db, saved, false));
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
    if (agreement) {
      return ingresoError('El acuerdo se formaliza con la firma electrónica: solicita el código de verificación y firma desde tu pantalla.', 409);
    }
    if (!next.respuestas.every(Boolean) || !next.aprendizaje) {
      return ingresoError('Responde las 14 preguntas y elige tu preferencia de aprendizaje antes de finalizar.');
    }
    const snapshot = { acuerdo: view.acuerdo, pre: next, codigo: row.code, fecha: now, aceptacion: null };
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
  if (agreement) {
    statements.push([`UPDATE life_intake_verification_codes SET revoked_at = ?, code = NULL
      WHERE process_id = ? AND used_at IS NULL AND revoked_at IS NULL`, now, id]);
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
  const saved = await db.first('SELECT * FROM life_intake_processes WHERE id = ?', id);
  if (typeof procesosSyncSession === 'function') {
    await procesosSyncSession(db, {
      toolKey: agreement ? 'inscripcion-vida' : 'prediagnostico-vida',
      sessionId: saved.id, modality: 'vida',
      docId: (agreement ? next.documento : prcParseJson(saved.agreement, {}).documento) || '',
      name: saved.name, email: saved.email_key, title: saved.name,
    });
  }
  return ingresoResponse(await ingresoVista(db, saved, coach));
}
