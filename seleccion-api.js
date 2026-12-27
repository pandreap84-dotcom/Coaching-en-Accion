// Módulo reconstruido: procesos de selección y Test DISC para selección.
// No se recuperó el original (seleccion.*). Este backend implementa el contrato observado en las descargas:
//   GET /api/selection/pdf?id=<32hex>  -> Informe-proceso-de-seleccion.pdf
//   GET /api/selection/pdf?id=<32hex>&tipo=disc[&candidato=<id>] -> Informe-DISC-Seleccion-<Nombre>.pdf
// Las decisiones de diseño no verificables se documentan en el informe de recuperación.
import { jsPDF } from 'jspdf';
import { discBlocks, discCounts, discEdition, discInterpretation, discStyles } from './public/disc-model.js';

const selCodePattern = /^[a-f0-9]{16}$/;
const selIdPattern = /^[a-f0-9]{32}$/;
const selEmailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const selToken = () => crypto.randomUUID().replaceAll('-', '');
const selCleanCode = value => typeof value === 'string' ? value.replace(/[-\s]/g, '').toLowerCase() : '';
const selText = (value, limit, optional = false) => typeof value === 'string' && value.length <= limit &&
  (optional || value.trim().length > 0);
const selAffected = result => Number(result?.meta?.changes ?? result?.changes ?? 0);
const selJson = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
const selFailure = (message, status = 400) => selJson({ error: message }, status);
const selMarca = 'Paola Andrea Peña - Coaching';
const selColors = { green: '#103e35', gold: '#b39154', muted: '#455951', line: '#d8d5cc', paper: '#f7f5ef' };
const selDate = value => value ? new Intl.DateTimeFormat('es-CO', {
  dateStyle: 'long', timeStyle: 'short', timeZone: 'America/Bogota',
}).format(new Date(value)) : '';
const selDay = value => value ? new Intl.DateTimeFormat('es-CO', {
  dateStyle: 'long', timeZone: 'America/Bogota',
}).format(new Date(value)) : '';

async function selBody(request, limit = 60000) {
  const raw = await request.text();
  if (raw.length > limit) throw new RangeError();
  return raw ? JSON.parse(raw) : {};
}

function selFilenameHeader(name, ascii) {
  const encoded = encodeURIComponent(name).replace(/['()*]/g, character =>
    '%' + character.charCodeAt(0).toString(16).toUpperCase());
  return 'attachment; filename="' + ascii.replace(/"/g, '') + '"; filename*=UTF-8\'\'' + encoded;
}

function selCandidateSlug(name) {
  const slug = String(name ?? '').trim().replace(/\s+/g, '-').replace(/[^\p{L}\p{N}._-]+/gu, '').replace(/^-+|-+$/g, '');
  return slug || 'Candidato';
}

function selPdfReply(pdf, displayName, asciiName) {
  const bytes = new Uint8Array(pdf.output('arraybuffer'));
  return new Response(bytes, {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': selFilenameHeader(displayName, asciiName),
      'Content-Length': String(bytes.byteLength),
      'Cache-Control': 'no-store',
    },
  });
}

function selPatternLines(counts, limit = 3) {
  const { styles, leaders, runners, patterns } = discInterpretation(counts);
  const allTied = leaders.length === styles.length;
  const names = list => list.map(style => style.bird).join(' y ');
  const headline = allTied ? 'No hay un estilo predominante en estas respuestas' :
    leaders.length === 1 ? names(leaders) + ' tiene el mayor puntaje' : names(leaders) + ' comparten el mayor puntaje';
  const interpreted = leaders.length === 1 ? [...leaders, ...runners] : leaders;
  return {
    styles, leaders, runners, patterns: patterns.slice(0, limit), headline,
    interpreted: interpreted.slice(0, 2), allTied,
  };
}

function selPdfBase(title, subject) {
  const pdf = new jsPDF({ format: 'a4', unit: 'mm', compress: true, putOnlyUsedFonts: true });
  const margin = 20;
  const width = 170;
  let y = 38;
  function heading() {
    pdf.setFillColor(selColors.green).roundedRect(margin, 10, 8, 8, 1.6, 1.6, 'F');
    pdf.setFont('helvetica', 'bold').setFontSize(11).setTextColor(selColors.green);
    pdf.text('Herramientas de Coaching', margin + 12, 16);
    pdf.setDrawColor(selColors.gold).setLineWidth(.3).line(margin, 25, 190, 25);
    y = 38;
  }
  function remaining(space) {
    if (y + space <= 275) return;
    pdf.addPage();
    heading();
  }
  function write(value, { size = 10, bold = false, color = selColors.green, after = 2, indent = 0,
    style = 'normal', width: lineWidth = width } = {}) {
    pdf.setFont('helvetica', style === 'italic' ? 'italic' : bold ? 'bold' : 'normal').setFontSize(size).setTextColor(color);
    const lines = pdf.splitTextToSize(String(value ?? ''), lineWidth - indent);
    const height = size * .46;
    for (const line of lines) {
      remaining(height);
      pdf.text(line, margin + indent, y);
      y += height;
    }
    y += after;
  }
  function rule(after = 4) {
    remaining(after + 2);
    pdf.setDrawColor(selColors.line).setLineWidth(.25).line(margin, y, 190, y);
    y += after;
  }
  heading();
  pdf.setProperties({ title, subject, creator: 'Herramientas de Coaching' });
  return { pdf, write, rule, get y() { return y; }, set y(value) { y = value; }, remaining, margin, width };
}

function selPdfFinish(pdf, note) {
  const total = pdf.getNumberOfPages();
  for (let page = 1; page <= total; page++) {
    pdf.setPage(page).setFont('helvetica', 'normal').setFontSize(8).setTextColor(selColors.muted);
    pdf.text(note, 20, 287);
    pdf.text(page + ' / ' + total, 190, 287, { align: 'right' });
  }
  return pdf;
}

function selPdfScores(write, counts) {
  const info = selPatternLines(counts);
  write(info.headline, { size: 13, bold: true, after: 3 });
  for (const style of info.styles) {
    write(style.code + ' · ' + style.name + ' (' + style.bird + '): ' + style.count +
      (style.count === 1 ? ' marca' : ' marcas'), { indent: 2, after: 1 });
  }
  if (info.patterns.length) {
    write('Patrones de referencia', { size: 11, bold: true, after: 2 });
    for (const pattern of info.patterns) {
      write(pattern.codes.join(' + ') + ' · ' + pattern.name, { indent: 2, bold: true, after: 1 });
      write('Competencias del patrón: ' + pattern.competencies + '.', { indent: 2, color: selColors.muted, after: 1 });
      write('En la vida cotidiana: ' + pattern.example, { indent: 2, color: selColors.muted, after: 3 });
    }
  } else {
    write('No se identificó un patrón de referencia porque los cuatro estilos obtuvieron el mismo puntaje.', {
      color: selColors.muted, after: 3,
    });
  }
  write('Comunicación y fortalezas con Alza el Vuelo', { size: 11, bold: true, after: 2 });
  for (const style of info.interpreted) {
    write(style.bird + ' · ' + style.name, { indent: 2, bold: true, after: 1 });
    write(style.tendency, { indent: 2, color: selColors.muted, after: 1 });
    write('Fortaleza posible: ' + style.strength, { indent: 2, color: selColors.muted, after: 1 });
    write('Cuando se usa en exceso: ' + style.excess, { indent: 2, color: selColors.muted, after: 1 });
    write('Qué probar: ' + style.practice, { indent: 2, color: selColors.muted, after: 3 });
  }
}

function selPdfAnswers(write, answers) {
  write('Respuestas del cuestionario', { size: 13, bold: true, after: 3 });
  for (const [index, block] of discBlocks.entries()) {
    write(block.title, { size: 11, bold: true, after: 2 });
    for (const [groupIndex, options] of block.groups.entries()) {
      const selected = Array.isArray(answers?.[index]) ? options[answers[index][groupIndex]] : '';
      write((groupIndex + 1) + '. ' + (selected || 'Sin respuesta'), { indent: 3, after: .8, color: selColors.muted });
    }
    write('', { after: 2 });
  }
}

function buildProcessPdf(process, generatedAt) {
  const doc = selPdfBase('Informe del proceso de selección', process.name);
  const { write, rule } = doc;
  write('Informe del proceso de selección', { size: 21, bold: true, after: 3 });
  write('Proceso: ' + process.name, { size: 12, after: 1 });
  if (process.role) write('Cargo o descripción: ' + process.role, { size: 10, color: selColors.muted, after: 1 });
  write('Fecha de generación: ' + selDate(generatedAt), { size: 10, color: selColors.muted, after: 4 });
  const submitted = process.candidates.filter(candidate => candidate.submittedAt);
  const pending = process.candidates.filter(candidate => !candidate.submittedAt);
  write('Candidatos registrados: ' + process.candidates.length + ' · Evaluaciones recibidas: ' + submitted.length, {
    size: 10, bold: true, after: 2,
  });
  write('Este informe reúne las evaluaciones DISC recibidas en el proceso. La lectura de cada perfil se apoya en el modelo DISC de 20 grupos usado por Herramientas de Coaching.', {
    color: selColors.muted, after: 4,
  });
  rule(5);
  if (!submitted.length) {
    write('Aún no se han recibido evaluaciones DISC de este proceso.', { color: selColors.muted, after: 4 });
  }
  for (const candidate of submitted) {
    doc.remaining(30);
    write(candidate.name, { size: 15, bold: true, after: 1 });
    const meta = ['Evaluación recibida: ' + selDate(candidate.submittedAt)];
    if (candidate.email) meta.unshift('Correo: ' + candidate.email);
    write(meta.join(' · '), { size: 9.5, color: selColors.muted, after: 3 });
    selPdfScores(write, candidate.counts);
    rule(5);
  }
  if (pending.length) {
    doc.remaining(24);
    write('Candidatos pendientes de evaluación', { size: 13, bold: true, after: 2 });
    for (const candidate of pending) {
      write('· ' + candidate.name + (candidate.email ? ' · ' + candidate.email : '') + ' · Pendiente', {
        indent: 2, after: 1, color: selColors.muted,
      });
    }
    write('', { after: 3 });
  }
  doc.remaining(14);
  write('Los códigos de acceso no se incluyen en este informe.', { size: 9, color: selColors.muted, after: 1 });
  return selPdfFinish(doc.pdf, 'Herramientas de Coaching · Documento confidencial · Informe reconstruido');
}

function buildDiscPdf(process, candidate) {
  const doc = selPdfBase('Informe DISC de selección', process.name + ' · ' + candidate.name);
  const { write, rule } = doc;
  write('Informe DISC de selección', { size: 21, bold: true, after: 3 });
  write(candidate.name, { size: 16, bold: true, after: 1 });
  const meta = ['Proceso: ' + process.name];
  if (process.role) meta.push('Cargo o descripción: ' + process.role);
  write(meta.join(' · '), { size: 10, color: selColors.muted, after: 1 });
  if (candidate.email) write('Correo: ' + candidate.email, { size: 10, color: selColors.muted, after: 1 });
  write('Evaluación recibida: ' + selDate(candidate.submittedAt), { size: 10, color: selColors.muted, after: 4 });
  write('Este informe usa el modelo DISC de 20 grupos del cuestionario de Herramientas de Coaching. Los puntajes son relativos a las respuestas de la persona evaluada.', {
    color: selColors.muted, after: 4,
  });
  rule(5);
  selPdfScores(write, candidate.counts);
  rule(5);
  selPdfAnswers(write, candidate.answers);
  return selPdfFinish(doc.pdf, 'Herramientas de Coaching · Documento confidencial · Informe reconstruido');
}

function selProcessFromRow(row, candidates) {
  return { id: row.id, name: row.name, role: row.role || '', createdAt: row.created_at, candidates };
}

function selCandidateFromRow(row) {
  const candidate = {
    id: row.id, processId: row.process_id, name: row.name, email: row.email || '', code: row.code,
    createdAt: row.created_at, submittedAt: row.submitted_at ?? null,
  };
  if (row.submitted_at) {
    candidate.edition = row.edition;
    candidate.counts = JSON.parse(row.counts);
    candidate.submissionId = row.submission_id;
  }
  return candidate;
}

async function selListProcesses(db) {
  const [processes, candidates] = await Promise.all([
    db.all('SELECT id, name, role, created_at FROM selection_processes ORDER BY created_at DESC, rowid DESC'),
    db.all(`SELECT c.id, c.process_id, c.name, c.email, c.code, c.created_at, s.id AS submission_id,
        s.submitted_at, s.edition, s.counts
      FROM selection_candidates c LEFT JOIN selection_submissions s ON s.candidate_id = c.id
      ORDER BY c.created_at, c.rowid`),
  ]);
  const byProcess = new Map();
  for (const row of candidates) {
    if (!byProcess.has(row.process_id)) byProcess.set(row.process_id, []);
    byProcess.get(row.process_id).push(selCandidateFromRow(row));
  }
  return processes.map(row => selProcessFromRow(row, byProcess.get(row.id) || []));
}

async function selLoadProcess(db, id, withAnswers = false) {
  const row = await db.first('SELECT id, name, role, created_at FROM selection_processes WHERE id = ?', id);
  if (!row) return null;
  const rows = await db.all(`SELECT c.id, c.process_id, c.name, c.email, c.code, c.created_at, s.id AS submission_id,
      s.submitted_at, s.edition, s.counts, s.answers
    FROM selection_candidates c LEFT JOIN selection_submissions s ON s.candidate_id = c.id
    WHERE c.process_id = ? ORDER BY c.created_at, c.rowid`, id);
  const candidates = rows.map(rowCandidate => {
    const candidate = selCandidateFromRow(rowCandidate);
    if (withAnswers && rowCandidate.answers) candidate.answers = JSON.parse(rowCandidate.answers);
    return candidate;
  });
  return selProcessFromRow(row, candidates);
}

export async function selectionApi(request, db, { coach = false } = {}) {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method;
  const origin = request.headers.get('Origin');
  if (method !== 'GET' && origin && origin !== url.origin) return selFailure('Solicitud no válida.', 403);

  if (path === '/api/selection/access' && method === 'POST') {
    let payload;
    try { payload = await selBody(request, 4000); } catch { return selFailure('Revisa el código enviado.'); }
    const code = selCleanCode(payload?.code);
    if (!selCodePattern.test(code)) return selFailure('Escribe el código de 16 caracteres que te compartió tu coach.');
    const row = await db.first(`SELECT c.id, c.name, s.submitted_at AS submittedAt, p.name AS processName
      FROM selection_candidates c JOIN selection_processes p ON p.id = c.process_id
      LEFT JOIN selection_submissions s ON s.candidate_id = c.id WHERE c.code = ?`, code);
    if (!row) return selFailure('No encontramos ese código. Revisa que esté completo.', 404);
    if (row.submittedAt) return selFailure('Esta evaluación ya fue enviada. Si necesitas corregirla, pide un código nuevo a tu coach.', 409);
    return selJson({ valid: true, name: row.name, process: row.processName });
  }

  if (path === '/api/selection/apply' && method === 'POST') {
    let payload;
    try { payload = await selBody(request, 60000); } catch { return selFailure('Revisa tus respuestas antes de enviar.'); }
    const code = selCleanCode(payload?.code);
    if (!selCodePattern.test(code)) return selFailure('Escribe el código de 16 caracteres que te compartió tu coach.');
    if (payload.edition !== discEdition) return selFailure('Actualiza la página para usar la versión vigente del cuestionario.', 409);
    const counts = discCounts(payload.answers);
    if (!selText(payload.name, 100) || !counts) return selFailure('Responde los 20 grupos antes de enviar tu evaluación.');
    const candidate = await db.first('SELECT c.id FROM selection_candidates c WHERE c.code = ?', code);
    if (!candidate) return selFailure('No encontramos ese código. Revisa que esté completo.', 404);
    const submitted = await db.first('SELECT id FROM selection_submissions WHERE candidate_id = ?', candidate.id);
    if (submitted) return selFailure('Esta evaluación ya fue enviada.', 409);
    if (!candidate) return selFailure('No encontramos ese código. Revisa que esté completo.', 404);
    if (candidate.submissionId || candidate.submittedAt) return selFailure('Esta evaluación ya fue enviada.', 409);
    const cleanName = payload.name.trim().normalize('NFC');
    const answers = JSON.stringify(payload.answers);
    const countsJson = JSON.stringify(counts);
    const timestamp = Date.now();
    try {
      await db.run(`INSERT INTO selection_submissions (id, candidate_id, name, submitted_at, edition, answers, counts)
        SELECT ?, ?, ?, ?, ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM selection_submissions WHERE candidate_id = ?)`,
        selToken(), candidate.id, cleanName, timestamp, discEdition, answers, countsJson, candidate.id);
    } catch {
      return selFailure('No pudimos guardar tu evaluación. Intenta de nuevo.', 409);
    }
    const saved = await db.first(`SELECT name, edition, answers, counts FROM selection_submissions WHERE candidate_id = ?`, candidate.id);
    if (!saved) return selFailure('No pudimos guardar tu evaluación. Intenta de nuevo.', 500);
    if (saved.name !== cleanName || saved.edition !== discEdition || saved.answers !== answers) {
      return selFailure('Esta evaluación ya fue enviada.', 409);
    }
    return selJson({ saved: true });
  }

  if (!coach) return selFailure('Inicia sesión con tu usuario y contraseña.', 401);

  if (path === '/api/selection') {
    if (method === 'GET') return selJson({ processes: await selListProcesses(db) });
    if (method === 'POST') {
      let payload;
      try { payload = await selBody(request, 4000); } catch { return selFailure('Revisa los datos del proceso.'); }
      if (!selText(payload?.name, 100) || !selText(payload?.role ?? '', 100, true)) {
        return selFailure('Escribe el nombre del proceso (hasta 100 caracteres) y, si quieres, el cargo o descripción.');
      }
      const id = selToken();
      const createdAt = Date.now();
      const name = payload.name.trim().normalize('NFC');
      const role = (payload.role || '').trim().normalize('NFC');
      await db.run('INSERT INTO selection_processes (id, name, role, created_at) VALUES (?, ?, ?, ?)', id, name, role, createdAt);
      return selJson({ process: { id, name, role, createdAt, candidates: [] } }, 201);
    }
    if (method === 'DELETE') {
      const id = url.searchParams.get('proceso');
      if (!selIdPattern.test(id || '')) return selFailure('No encontramos ese proceso.', 404);
      const existing = await db.first('SELECT 1 FROM selection_processes WHERE id = ?', id);
      if (!existing) return selFailure('No encontramos ese proceso.', 404);
      await db.batch([
        ['DELETE FROM selection_submissions WHERE candidate_id IN (SELECT id FROM selection_candidates WHERE process_id = ?)', id],
        ['DELETE FROM selection_candidates WHERE process_id = ?', id],
        ['DELETE FROM selection_processes WHERE id = ?', id],
      ]);
      return selJson({ deleted: true });
    }
    return selFailure('Operación no disponible.', 405);
  }

  if (path === '/api/selection/candidate') {
    if (method === 'POST') {
      let payload;
      try { payload = await selBody(request, 4000); } catch { return selFailure('Revisa los datos del candidato.'); }
      const processId = payload?.processId;
      if (!selIdPattern.test(processId || '')) return selFailure('Elige un proceso de selección.', 404);
      const process = await db.first('SELECT id FROM selection_processes WHERE id = ?', processId);
      if (!process) return selFailure('No encontramos ese proceso.', 404);
      const name = payload.name;
      const email = payload.email ?? '';
      if (!selText(name, 100) || !selText(email, 120, true) || (email.trim() && !selEmailPattern.test(email.trim()))) {
        return selFailure('Escribe el nombre del candidato y, si lo tienes, un correo válido.');
      }
      const id = selToken();
      let code = '';
      for (let attempt = 0; attempt < 5; attempt++) {
        const candidateCode = selToken().slice(0, 16);
        if (!await db.first('SELECT 1 FROM selection_candidates WHERE code = ?', candidateCode)) { code = candidateCode; break; }
      }
      if (!code) return selFailure('No pudimos generar el código. Intenta de nuevo.', 500);
      const createdAt = Date.now();
      const cleanName = name.trim().normalize('NFC');
      const cleanEmail = email.trim().toLowerCase();
      await db.run(`INSERT INTO selection_candidates (id, process_id, name, email, code, created_at)
        VALUES (?, ?, ?, ?, ?, ?)`, id, processId, cleanName, cleanEmail, code, createdAt);
      return selJson({ candidate: { id, processId, name: cleanName, email: cleanEmail, code, createdAt, submittedAt: null } }, 201);
    }
    if (method === 'DELETE') {
      const id = url.searchParams.get('candidato');
      if (!selIdPattern.test(id || '')) return selFailure('No encontramos ese candidato.', 404);
      const existing = await db.first('SELECT 1 FROM selection_candidates WHERE id = ?', id);
      if (!existing) return selFailure('No encontramos ese candidato.', 404);
      await db.batch([
        ['DELETE FROM selection_submissions WHERE candidate_id = ?', id],
        ['DELETE FROM selection_candidates WHERE id = ?', id],
      ]);
      return selJson({ deleted: true });
    }
    return selFailure('Operación no disponible.', 405);
  }

  if (path === '/api/selection/result' && method === 'GET') {
    const id = url.searchParams.get('id');
    if (!selIdPattern.test(id || '')) return selFailure('No encontramos ese resultado.', 404);
    const process = await selLoadProcess(db, id, true);
    if (!process) return selFailure('No encontramos ese resultado.', 404);
    return selJson({ process });
  }

  if (path === '/api/selection/pdf' && method === 'GET') {
    const id = url.searchParams.get('id');
    if (!selIdPattern.test(id || '')) return selFailure('No encontramos ese resultado.', 404);
    const process = await selLoadProcess(db, id, true);
    if (!process) return selFailure('No encontramos ese resultado.', 404);
    const tipo = url.searchParams.get('tipo') || 'proceso';
    if (tipo === 'proceso') {
      const pdf = buildProcessPdf(process, Date.now());
      return selPdfReply(pdf, 'Informe-proceso-de-seleccion.pdf', 'Informe-proceso-de-seleccion.pdf');
    }
    if (tipo !== 'disc') return selFailure('El tipo de informe no es válido.');
    const candidateId = url.searchParams.get('candidato');
    const submitted = process.candidates.filter(candidate => candidate.submittedAt);
    let candidate = null;
    if (candidateId) candidate = submitted.find(item => item.id === candidateId) || null;
    else if (submitted.length === 1) candidate = submitted[0];
    if (!candidate) {
      return failurePdfChoice(submitted.length);
    }
    const pdf = buildDiscPdf(process, candidate);
    const displayName = 'Informe-DISC-Seleccion-' + selCandidateSlug(candidate.name) + '.pdf';
    const asciiName = 'Informe-DISC-Seleccion-' + selCandidateSlug(candidate.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '')) + '.pdf';
    return selPdfReply(pdf, displayName, asciiName);
  }

  return selFailure('Operación no disponible.', 405);
}

function failurePdfChoice(submittedCount) {
  if (!submittedCount) return selFailure('Ese candidato todavía no tiene una evaluación DISC recibida.', 409);
  return selFailure('Indica el candidato con «candidato=<id>» para descargar su informe DISC.', 400);
}
