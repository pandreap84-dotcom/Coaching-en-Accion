// Módulo reconstruido de procesos de selección (seleccion.js).
// No se recuperó el original; implementa el contrato observado en las descargas y el panel del coach.
import { discBlocks, discInterpretation } from './disc-model.js';

const selRootPath = '/coach?herramienta=disc-seleccion';
const selCandidatePath = '/seleccion-disc';
const selIdPattern = /^[a-f0-9]{32}$/;
const selHtml = value => String(value ?? '').replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[character]));
const selDateTime = new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Bogota' });
const selDay = new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeZone: 'America/Bogota' });
const selFormatDate = value => Number.isFinite(value) ? selDateTime.format(value) : 'Sin fecha';
const selGroupedCode = code => String(code ?? '').toUpperCase().replace(/(.{4})(?=.)/g, '$1-');
const selSlug = name => String(name ?? '').trim().replace(/\s+/g, '-')
  .replace(/[^\p{L}\p{N}._-]+/gu, '').replace(/^-+|-+$/g, '') || 'Candidato';
const selAsciiSlug = name => selSlug(String(name ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, ''));
const selPdfUrl = (processId, candidateId) => '/api/selection/pdf?id=' + encodeURIComponent(processId) +
  (candidateId ? '&tipo=disc&candidato=' + encodeURIComponent(candidateId) : '');

async function selCoachRequest(path, method = 'GET', payload) {
  const response = await fetch(path, {
    method,
    headers: { 'Content-Type': 'application/json', 'X-Coach-Mode': '1' },
    body: payload === undefined ? undefined : JSON.stringify(payload),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'No se pudo completar la solicitud.');
  return data;
}

function selBytesToBase64(bytes) {
  let binary = '';
  const chunk = 0x8000;
  for (let index = 0; index < bytes.length; index += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(index, index + chunk));
  }
  return btoa(binary);
}

function selUtf8Base64(text) {
  return selBytesToBase64(new TextEncoder().encode(text));
}

function selDownloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function selBuildEmail(process, candidate, pdfBase64) {
  const boundary = '----=_Part_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 10);
  const pdfName = 'Informe-DISC-Seleccion-' + selSlug(candidate.name) + '.pdf';
  const asciiPdfName = 'Informe-DISC-Seleccion-' + selAsciiSlug(candidate.name) + '.pdf';
  const subject = 'Informe DISC de selección · ' + candidate.name + ' · ' + process.name;
  const body = [
    'Hola:',
    '',
    'Adjuntamos el informe DISC de selección de ' + candidate.name +
      (candidate.email ? ' (' + candidate.email + ')' : '') + ', elaborado con el modelo DISC de 20 grupos de Herramientas de Coaching.',
    '',
    'Proceso: ' + process.name + (process.role ? ' · Cargo o descripción: ' + process.role : ''),
    'Evaluación recibida: ' + selFormatDate(candidate.submittedAt),
    '',
    'Este correo se generó en el navegador del coach para que puedas revisarlo y enviarlo tú. El informe adjunto es confidencial.',
    '',
    'Herramientas de Coaching',
  ].join('\r\n');
  const wrapped = pdfBase64.replace(/(.{76})/g, '$1\r\n');
  const headers = [
    'From: "Herramientas de Coaching" <no-reply@herramientas-de-coaching.invalid>',
    'To: ' + (candidate.email ? '<' + candidate.email + '>' : 'undisclosed-recipients:;'),
    'Subject: =?UTF-8?B?' + selUtf8Base64(subject) + '?=',
    'Date: ' + new Date().toUTCString(),
    'MIME-Version: 1.0',
    'Content-Type: multipart/mixed; boundary="' + boundary + '"',
    '',
    'This is a multi-part message in MIME format.',
    '--' + boundary,
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    selUtf8Base64(body).replace(/(.{76})/g, '$1\r\n'),
    '--' + boundary,
    'Content-Type: application/pdf; name="' + asciiPdfName + '"',
    'Content-Transfer-Encoding: base64',
    'Content-Disposition: attachment; filename="' + asciiPdfName + '"; filename*=UTF-8\'\'' + encodeURIComponent(pdfName),
    '',
    wrapped,
    '--' + boundary + '--',
    '',
  ];
  return headers.join('\r\n');
}

function selPatternBlock(counts) {
  if (!Array.isArray(counts) || counts.length !== 4) return '<p class="muted">Sin resultados DISC.</p>';
  const info = discInterpretation(counts);
  const allTied = info.leaders.length === info.styles.length;
  const headline = allTied ? 'No hay un estilo predominante en estas respuestas' :
    info.leaders.length === 1 ? info.leaders[0].bird + ' (' + info.leaders[0].code + ') tiene el mayor puntaje' :
      info.leaders.map(style => style.bird).join(' y ') + ' comparten el mayor puntaje';
  return '<div class="sel-disc">' +
    '<p class="sel-disc-headline">' + selHtml(headline) + '</p>' +
    '<ul class="sel-counts">' + info.styles.map(style =>
      '<li><span class="sel-count-code">' + selHtml(style.code) + '</span><strong>' + selHtml(style.bird) +
      '</strong><span>' + selHtml(style.name) + '</span><b>' + style.count + '</b></li>').join('') + '</ul>' +
    (info.patterns.length ? '<p class="small muted">Patrones de referencia: ' + info.patterns.map(pattern =>
      selHtml(pattern.codes.join(' + ') + ' · ' + pattern.name)).join('; ') + '.</p>' : '') + '</div>';
}

function selAnswersBlock(candidate) {
  const answers = candidate.answers;
  if (!Array.isArray(answers) || answers.length !== discBlocks.length) return '';
  const blocks = discBlocks.map((block, blockIndex) => {
    const selected = Array.isArray(answers[blockIndex]) ? answers[blockIndex] : [];
    return '<div class="sel-answers-block"><h4>' + selHtml(block.title) + '</h4><ol>' +
      block.groups.map((options, groupIndex) => {
        const option = selected[groupIndex];
        return '<li>' + selHtml(Number.isInteger(option) ? options[option] ?? 'Sin respuesta' : 'Sin respuesta') + '</li>';
      }).join('') + '</ol></div>';
  }).join('');
  return '<details class="sel-details"><summary>Ver sus 20 respuestas</summary>' + blocks + '</details>';
}

function selResultView(process, { sample = false } = {}) {
  const submitted = process.candidates.filter(candidate => candidate.submittedAt);
  const pending = process.candidates.filter(candidate => !candidate.submittedAt);
  const linkButton = (href, label, primary = false) => sample ?
    '<span class="button' + (primary ? ' primary' : '') + '" aria-disabled="true">' + label + '</span>' :
    '<a class="button' + (primary ? ' primary' : '') + '" href="' + href + '">' + label + '</a>';
  const candidateButton = (attribute, value, label, extra = '') => '<button type="button" class="button" data-sel-' +
    attribute + '="' + selHtml(value) + '"' + extra + (sample ? ' disabled' : '') + '>' + label + '</button>';
  const candidateCard = candidate => {
    const done = Boolean(candidate.submittedAt);
    const title = selHtml(candidate.name) + ' <span class="sel-badge ' + (done ? 'sel-badge-done' : 'sel-badge-pending') + '">' +
      (done ? 'Evaluación recibida' : 'Pendiente') + '</span>';
    if (!done) {
      const link = selCandidatePath + '?codigo=' + encodeURIComponent(candidate.code);
      return '<article class="sel-candidate" data-sel-candidate="' + selHtml(candidate.id) + '">' +
        '<div class="sel-candidate-head"><h3>' + title + '</h3>' +
        (candidate.email ? '<p class="small muted">' + selHtml(candidate.email) + '</p>' : '') + '</div>' +
        '<p class="small muted">Código de acceso individual:</p>' +
        '<p><code class="sel-code">' + selHtml(selGroupedCode(candidate.code)) + '</code></p>' +
        '<p class="small muted">Enlace para la persona:</p>' +
        '<p class="sel-link"><code>' + selHtml(selCandidatePath + '?codigo=' + candidate.code) + '</code></p>' +
        '<div class="actions">' + candidateButton('copy', candidate.id, 'Copiar enlace') +
        (sample ? '<span class="button" aria-disabled="true">Abrir página del candidato</span>' :
          '<a class="button" href="' + selHtml(link) + '" target="_blank" rel="noopener">Abrir página del candidato</a>') +
        candidateButton('delete-candidate', candidate.id, 'Eliminar candidato') + '</div></article>';
    }
    return '<article class="sel-candidate" data-sel-candidate="' + selHtml(candidate.id) + '">' +
      '<div class="sel-candidate-head"><h3>' + title + '</h3>' +
      '<p class="small muted">' + (candidate.email ? selHtml(candidate.email) + ' · ' : '') +
      'Recibida: ' + selHtml(selFormatDate(candidate.submittedAt)) + '</p></div>' +
      selPatternBlock(candidate.counts) + selAnswersBlock(candidate) +
      '<div class="actions">' +
      linkButton(selPdfUrl(process.id, candidate.id), 'Descargar informe DISC (PDF)', true) +
      candidateButton('email', candidate.id, 'Descargar correo (.eml)') +
      candidateButton('delete-candidate', candidate.id, 'Eliminar candidato') +
      '</div></article>';
  };
  const tag = sample ? 'div' : 'form';
  const formAttributes = sample ? ' role="group" aria-label="Agregar candidato (demostración)"' :
    ' id="sel-add-candidate" novalidate';
  return '<section class="panel stacked sel-process-head">' +
    (sample ? '<p class="sel-badge sel-badge-sample">Modo exploración · Muestra ficticia</p>' :
      '<p class="sel-badge sel-badge-rebuilt">Módulo reconstruido · Selección DISC</p>') +
    '<h2>' + selHtml(process.name) + '</h2>' +
    (process.role ? '<p class="sel-role">' + selHtml(process.role) + '</p>' : '') +
    '<p class="small muted">Creado: ' + selHtml(selFormatDate(process.createdAt)) + '</p>' +
    '<ul class="sel-metrics">' +
    '<li><strong>' + process.candidates.length + '</strong><span>' + (process.candidates.length === 1 ? 'candidato' : 'candidatos') + '</span></li>' +
    '<li><strong>' + submitted.length + '</strong><span>' + (submitted.length === 1 ? 'evaluación recibida' : 'evaluaciones recibidas') + '</span></li>' +
    '<li><strong>' + pending.length + '</strong><span>' + (pending.length === 1 ? 'pendiente' : 'pendientes') + '</span></li>' +
    '</ul><div class="actions">' +
    linkButton(selRootPath, 'Volver a procesos') +
    linkButton(selPdfUrl(process.id), 'Descargar informe del proceso (PDF)', true) +
    '</div></section>' +
    '<section class="panel stacked"><h3>Agregar candidato</h3>' +
    '<p>Registra a la persona y comparte su código o enlace individual. Cada candidato tiene un cuestionario DISC de 20 grupos y un informe propio.</p>' +
    '<' + tag + formAttributes + ' class="sel-form-grid">' +
    '<label class="field">Nombre y apellidos<input name="name" required maxlength="100" autocomplete="off"' + (sample ? ' disabled value="Ejemplo ficticio"' : '') + '></label>' +
    '<label class="field">Correo (opcional)<input name="email" type="email" maxlength="120" autocomplete="off"' + (sample ? ' disabled value="ejemplo@dominio.invalid"' : '') + '></label>' +
    '<div class="actions"><button class="button primary" type="' + (sample ? 'button' : 'submit') + '"' + (sample ? ' disabled' : '') + '>Crear código de acceso</button></div>' +
    '</' + tag + '></section>' +
    '<section class="panel stacked"><h3>Candidatos</h3>' +
    (process.candidates.length ? '<div class="sel-candidate-list">' + process.candidates.map(candidateCard).join('') + '</div>' :
      '<p class="muted">Aún no hay candidatos en este proceso. Agrega el primero para generar su código.</p>') +
    '</section>' +
    (sample ? '' : '<section class="panel stacked sel-danger"><details class="session-delete"><summary>Eliminar proceso</summary>' +
      '<p>Se eliminarán el proceso, sus candidatos y las evaluaciones recibidas. Esta acción no se puede deshacer.</p>' +
      '<div class="actions"><button type="button" class="button danger" data-sel-delete-process="' + selHtml(process.id) + '">Eliminar proceso</button></div>' +
      '</details></section>');
}

function selStatus(container, message, error = false) {
  const status = container.querySelector('[data-sel-status]');
  if (!status) return;
  status.textContent = message || '';
  status.classList.toggle('error', Boolean(error));
}

async function gestionarLista(container) {
  container.innerHTML = '<section class="panel stacked"><p class="muted" role="status">Cargando procesos de selección…</p></section>';
  let data;
  try {
    data = await selCoachRequest('/api/selection');
  } catch (error) {
    container.innerHTML = '<section class="panel"><h2>No pudimos cargar los procesos</h2><p>' + selHtml(error.message) +
      '</p><p class="small muted">Inicia sesión de nuevo o recarga la página.</p></section>';
    return;
  }
  const processes = data.processes || [];
  const cards = processes.map(process => {
    const done = process.candidates.filter(candidate => candidate.submittedAt).length;
    return '<article class="sel-process-card">' +
      '<div><h3>' + selHtml(process.name) + '</h3>' +
      (process.role ? '<p class="sel-role">' + selHtml(process.role) + '</p>' : '') +
      '<p class="small muted">' + process.candidates.length + (process.candidates.length === 1 ? ' candidato' : ' candidatos') +
      ' · ' + done + (done === 1 ? ' evaluación recibida' : ' evaluaciones recibidas') +
      ' · Creado ' + selHtml(selFormatDate(process.createdAt)) + '</p></div>' +
      '<div class="actions"><a class="button primary" href="' + selRootPath + '&resultado=' + encodeURIComponent(process.id) +
      '">Abrir proceso</a></div></article>';
  }).join('');
  container.innerHTML = '<section class="panel stacked">' +
    '<p class="sel-badge sel-badge-rebuilt">Módulo reconstruido · Selección DISC</p>' +
    '<h2>Procesos de selección</h2>' +
    '<p>Crea un proceso por búsqueda o cargo, agrega candidatos y comparte su código individual para que respondan el Test DISC de 20 grupos. Aquí descargarás el informe del proceso, el informe DISC de cada candidato y un correo listo para revisar en tu gestor.</p>' +
    '<p class="small muted">Los códigos de acceso no se incluyen en los informes. Las respuestas y los informes son confidenciales.</p>' +
    '<form id="sel-create-process" class="sel-form-grid" novalidate>' +
    '<label class="field">Nombre del proceso<input name="name" required maxlength="100" placeholder="Ej. Consultor comercial · 2026" autocomplete="off"></label>' +
    '<label class="field">Cargo o descripción (opcional)<input name="role" maxlength="100" placeholder="Ej. Equipo de ventas" autocomplete="off"></label>' +
    '<div class="actions"><button class="button primary" type="submit">Crear proceso</button></div>' +
    '<p class="sel-status" data-sel-status role="status"></p></form></section>' +
    '<section class="panel stacked"><h3>Procesos creados</h3>' +
    (cards ? '<div class="sel-process-list">' + cards + '</div>' : '<p class="muted">Aún no hay procesos de selección.</p>') +
    '</section>';

  const form = container.querySelector('#sel-create-process');
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const button = form.querySelector('button[type="submit"]');
    const payload = Object.fromEntries(new FormData(form));
    button.disabled = true;
    selStatus(container, 'Creando proceso…');
    try {
      const created = await selCoachRequest('/api/selection', 'POST', payload);
      location.assign(selRootPath + '&resultado=' + encodeURIComponent(created.process.id));
    } catch (error) {
      button.disabled = false;
      selStatus(container, error.message, true);
    }
  });
}

async function gestionarResultado(container, processId) {
  if (!selIdPattern.test(processId)) {
    container.innerHTML = '<section class="panel"><h2>No encontramos ese proceso</h2><p>Revisa el enlace o vuelve a la lista de procesos.</p>' +
      '<p class="actions"><a class="button" href="' + selRootPath + '">Volver a procesos</a></p></section>';
    return;
  }
  let process;
  let flash = '';
  const load = async () => {
    const data = await selCoachRequest('/api/selection/result?id=' + encodeURIComponent(processId));
    process = data.process;
  };
  try {
    await load();
  } catch (error) {
    container.innerHTML = '<section class="panel"><h2>No pudimos abrir el proceso</h2><p>' + selHtml(error.message) +
      '</p><p class="actions"><a class="button" href="' + selRootPath + '">Volver a procesos</a></p></section>';
    return;
  }
  const render = () => {
    container.innerHTML = selResultView(process) +
      '<p class="sel-status" data-sel-status role="status"></p>';
    if (flash) selStatus(container, flash);
    const form = container.querySelector('#sel-add-candidate');
    if (form) form.addEventListener('submit', addCandidate);
  };
  const refresh = async message => {
    try {
      await load();
      flash = message || '';
      render();
    } catch (error) {
      selStatus(container, error.message, true);
    }
  };
  const addCandidate = async event => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const button = form.querySelector('button[type="submit"]');
    const values = Object.fromEntries(new FormData(form));
    if (!String(values.name || '').trim()) {
      selStatus(container, 'Escribe el nombre del candidato.', true);
      return;
    }
    button.disabled = true;
    selStatus(container, 'Creando candidato…');
    try {
      const created = await selCoachRequest('/api/selection/candidate', 'POST', {
        processId, name: values.name, email: values.email || '',
      });
      await refresh('Candidato creado. Comparte su código o enlace individual: ' + selGroupedCode(created.candidate.code) + '.');
    } catch (error) {
      button.disabled = false;
      selStatus(container, error.message, true);
    }
  };
  const downloadEmail = async (candidate, button) => {
    button.disabled = true;
    selStatus(container, 'Generando correo con el informe DISC adjunto…');
    try {
      const response = await fetch(selPdfUrl(process.id, candidate.id), { headers: { 'X-Coach-Mode': '1' } });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || 'No se pudo generar el informe DISC.');
      }
      const pdfBase64 = selBytesToBase64(new Uint8Array(await response.arrayBuffer()));
      const email = selBuildEmail(process, candidate, pdfBase64);
      selDownloadBlob(new Blob([email], { type: 'message/rfc822' }), 'Correo-informe-seleccion.eml');
      selStatus(container, 'Correo .eml generado con el informe DISC adjunto. Revísalo antes de enviarlo.');
    } catch (error) {
      selStatus(container, error.message, true);
    } finally {
      button.disabled = false;
    }
  };
  container.onclick = async event => {
    const target = event.target.closest('button');
    if (!target || target.disabled) return;
    const copy = target.dataset.selCopy;
    if (copy) {
      const candidate = process.candidates.find(item => item.id === copy);
      if (!candidate) return;
      const link = location.origin + selCandidatePath + '?codigo=' + encodeURIComponent(candidate.code);
      try {
        await navigator.clipboard.writeText(link);
        selStatus(container, 'Enlace copiado: ' + link);
      } catch {
        window.prompt('Copia el enlace del candidato:', link);
      }
      return;
    }
    const email = target.dataset.selEmail;
    if (email) {
      const candidate = process.candidates.find(item => item.id === email);
      if (candidate) await downloadEmail(candidate, target);
      return;
    }
    const removeCandidate = target.dataset.selDeleteCandidate;
    if (removeCandidate) {
      const candidate = process.candidates.find(item => item.id === removeCandidate);
      if (!candidate) return;
      if (!window.confirm('¿Eliminar a ' + candidate.name + ' y su evaluación si existe? Esta acción no se puede deshacer.')) return;
      target.disabled = true;
      selStatus(container, 'Eliminando candidato…');
      try {
        await selCoachRequest('/api/selection/candidate?candidato=' + encodeURIComponent(removeCandidate), 'DELETE');
        await refresh('Candidato eliminado.');
      } catch (error) {
        target.disabled = false;
        selStatus(container, error.message, true);
      }
      return;
    }
    const removeProcess = target.dataset.selDeleteProcess;
    if (removeProcess) {
      if (!window.confirm('¿Eliminar el proceso «' + process.name + '», sus candidatos y sus evaluaciones? Esta acción no se puede deshacer.')) return;
      target.disabled = true;
      selStatus(container, 'Eliminando proceso…');
      try {
        await selCoachRequest('/api/selection?proceso=' + encodeURIComponent(removeProcess), 'DELETE');
        location.assign(selRootPath);
      } catch (error) {
        target.disabled = false;
        selStatus(container, error.message, true);
      }
    }
  };
  render();
}

export async function gestionarSeleccion(container) {
  const resultado = new URLSearchParams(location.search).get('resultado');
  if (resultado) return gestionarResultado(container, resultado);
  return gestionarLista(container);
}

export function explorarSeleccion(target) {
  const sampleAnswers = [Array(10).fill(0), Array(10).fill(2)];
  const process = {
    id: '0'.repeat(32),
    name: 'Proceso de ejemplo (ficticio)',
    role: 'Cargo de ejemplo · Muestra para explorar',
    createdAt: Date.parse('2026-01-15T15:00:00Z'),
    candidates: [
      { id: '1'.repeat(32), name: 'Ana Ejemplo', email: 'ana.ejemplo@dominio.invalid', code: 'a1b2c3d4e5f60718', submittedAt: null },
      { id: '2'.repeat(32), name: 'Carlos Ejemplo', email: 'carlos.ejemplo@dominio.invalid', code: '1122334455667788',
        submittedAt: Date.parse('2026-01-16T15:00:00Z'), counts: [6, 5, 5, 4], answers: sampleAnswers },
    ],
  };
  target.innerHTML = selResultView(process, { sample: true });
}
