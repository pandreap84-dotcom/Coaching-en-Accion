// Sesión de logros · Coaching de Equipos (versión 117).
// Módulo de interfaz para el panel del coach y para el formato «El Cliente en el rol de Observador».
const logrosPublicPath = '/logros-del-equipo';
const logrosCoachPath = '/coach?herramienta=logros';
const logrosTextLimit = 1500;
const logrosClosingLimit = 5000;
const logrosNoteLimit = 2000;
const logrosSatisfaction = [
  ['muy', 'Muy satisfecho'],
  ['satisfecho', 'Satisfecho'],
  ['poco', 'Poco satisfecho'],
  ['nada', 'Nada satisfecho'],
];
const logrosFactors = [
  ['confianza', '¿Dentro del proceso se construyó confianza? ¿Por qué?'],
  ['preguntas', '¿Se generaron preguntas asertivas y lo llevaron a la reflexión?'],
  ['respeto', '¿Se sintió respetado? ¿Por qué?'],
  ['escucha', '¿Se sintió escuchado? ¿Por qué?'],
];
const logrosOpen = [
  ['otrasPreguntas', 'Si usted fuera el coach, ¿qué preguntas no establecidas se hubiera realizado?'],
  ['diferente', '¿Qué haría diferente si volviéramos a empezar el proceso?'],
  ['mejor', '¿Qué ha sido lo mejor de este proceso?'],
  ['resultados', 'Mencione uno o dos resultados concretos del proceso de coaching'],
  ['recomendaciones', 'Recomendaciones, sugerencias y requerimientos'],
];
const logrosNoteKinds = [
  ['repaso', 'Repaso del proceso'],
  ['individual', 'Logro individual'],
  ['colectivo', 'Logro colectivo'],
  ['vivencial', 'Actividad vivencial'],
];
const logrosTabs = [
  ['avances', 'Repaso y avances'],
  ['observador', 'Observador'],
  ['vivo', 'Resultados en vivo'],
  ['cierre', 'Cierre'],
  ['informe', 'Informe'],
];
const logrosEsc = value => String(value ?? '').replace(/[&<>"']/g, character =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
const logrosToken = () => crypto.randomUUID().replaceAll('-', '');
const logrosBlankData = () => ({
  satisfaction: '',
  confianza: '', preguntas: '', respeto: '', escucha: '',
  otrasPreguntas: '', diferente: '', mejor: '', resultados: '', recomendaciones: '',
  referrals: [], iclInterest: '', declaration: false,
});
const logrosNormalizeData = value => {
  const input = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  const data = { ...logrosBlankData(), ...input };
  data.referrals = Array.isArray(input.referrals) ? input.referrals.slice(0, 3).map(row => ({
    name: typeof row?.name === 'string' ? row.name : '',
    phone: typeof row?.phone === 'string' ? row.phone : '',
    email: typeof row?.email === 'string' ? row.email : '',
  })) : [];
  while (data.referrals.length < 3) data.referrals.push({ name: '', phone: '', email: '' });
  return data;
};
const logrosSatisfactionLabel = value => logrosSatisfaction.find(([key]) => key === value)?.[1] || 'Sin respuesta';
const logrosNoteKindLabel = value => logrosNoteKinds.find(([key]) => key === value)?.[1] || 'Avance';
const logrosFormatDate = value => {
  if (!value) return '-';
  const parsed = new Date(String(value).length === 10 ? value + 'T12:00:00Z' : value);
  if (!Number.isFinite(parsed.getTime())) return String(value);
  return new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeZone: 'UTC' }).format(parsed);
};
const logrosFormatDateTime = value => {
  if (!value) return '';
  const parsed = new Date(value);
  if (!Number.isFinite(parsed.getTime())) return '';
  return new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Bogota' }).format(parsed);
};
const logrosToday = () => {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota', year: 'numeric', month: '2-digit', day: '2-digit' })
    .formatToParts(new Date());
  const pick = type => parts.find(part => part.type === type)?.value || '';
  return [pick('year'), pick('month'), pick('day')].join('-');
};
const logrosFileName = (base, suffix = '') => {
  const clean = String(base || 'sesion').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'sesion';
  return clean + suffix;
};
const logrosInputId = (prefix, key) => prefix + '-' + key;

async function logrosApiFetch(path, { method = 'GET', body, headers = {}, participantKey = '' } = {}) {
  const finalHeaders = { Accept: 'application/json', ...headers };
  if (body !== undefined) finalHeaders['Content-Type'] = 'application/json';
  if (participantKey) finalHeaders['X-Participant-Key'] = participantKey;
  const response = await fetch(path, {
    method, credentials: 'same-origin', cache: 'no-store', headers: finalHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try { data = await response.json(); } catch { data = null; }
  if (!response.ok) {
    const error = new Error(data?.error || 'No se pudo completar la solicitud.');
    error.status = response.status;
    throw error;
  }
  return data;
}
const logrosCoachFetch = (path, method = 'GET', body) =>
  logrosApiFetch(path, { method, body, headers: { 'X-Coach-Mode': '1' } });

const logrosParticipantLink = code => {
  const url = new URL(logrosPublicPath, location.origin);
  url.searchParams.set('codigo', code);
  return url.href;
};

function logrosChoiceGroup(prefix, name, options, current) {
  return '<div class="logros-choice-group" role="radiogroup" aria-label="' + logrosEsc(name) + '">' +
    options.map(([value, label]) =>
      '<label class="logros-choice"><input type="radio" name="' + logrosEsc(prefix + '-' + name) + '" value="' + logrosEsc(value) + '"' +
      (current === value ? ' checked' : '') + '><span>' + logrosEsc(label) + '</span></label>').join('') + '</div>';
}

function logrosObserverFieldsHtml(rawData, prefix, { includeDeclaration = true } = {}) {
  const data = logrosNormalizeData(rawData);
  const satisfaction = logrosSatisfaction.map(([value, label]) =>
    '<label class="logros-choice"><input type="radio" name="' + logrosEsc(prefix) + '-satisfaction" value="' + value + '"' +
    (data.satisfaction === value ? ' checked' : '') + '><span>' + logrosEsc(label) + '</span></label>').join('');
  const factors = logrosFactors.map(([key, label]) =>
    '<label class="field" for="' + logrosInputId(prefix, key) + '"><span>' + logrosEsc(label) + '</span>' +
    '<textarea id="' + logrosInputId(prefix, key) + '" name="' + logrosEsc(prefix + '-' + key) + '" maxlength="' + logrosTextLimit +
    '" rows="3" placeholder="Escribe tu respuesta y el por qué.">' + logrosEsc(data[key]) + '</textarea></label>').join('');
  const open = logrosOpen.map(([key, label]) =>
    '<label class="field" for="' + logrosInputId(prefix, key) + '"><span>' + logrosEsc(label) + '</span>' +
    '<textarea id="' + logrosInputId(prefix, key) + '" name="' + logrosEsc(prefix + '-' + key) + '" maxlength="' + logrosTextLimit +
    '" rows="3" placeholder="Escribe tu respuesta.">' + logrosEsc(data[key]) + '</textarea></label>').join('');
  const referrals = data.referrals.map((row, index) =>
    '<fieldset class="logros-ref-row"><legend>Empresa referida ' + (index + 1) + '</legend>' +
    '<label class="field">Nombre<input name="' + logrosEsc(prefix) + '-ref-' + index + '-name" maxlength="120" autocomplete="off" value="' + logrosEsc(row.name) + '"></label>' +
    '<label class="field">Celular<input name="' + logrosEsc(prefix) + '-ref-' + index + '-phone" maxlength="30" inputmode="tel" autocomplete="off" value="' + logrosEsc(row.phone) + '"></label>' +
    '<label class="field">Mail<input name="' + logrosEsc(prefix) + '-ref-' + index + '-email" maxlength="120" type="email" autocomplete="off" value="' + logrosEsc(row.email) + '"></label>' +
    '</fieldset>').join('');
  return '<div class="logros-observer-fields">' +
    '<fieldset class="logros-fieldset"><legend>Nivel de satisfacción con el proceso de coaching</legend>' +
    '<div class="logros-choice-group" role="radiogroup" aria-label="Nivel de satisfacción">' + satisfaction + '</div></fieldset>' +
    '<fieldset class="logros-fieldset"><legend>Factores de observación</legend><div class="logros-factor-grid">' + factors + '</div></fieldset>' +
    '<fieldset class="logros-fieldset"><legend>Preguntas abiertas</legend>' + open + '</fieldset>' +
    '<fieldset class="logros-fieldset"><legend>Empresas referidas</legend>' +
    '<p class="small muted">Opcional. Comparte los datos de hasta 3 empresas que consideres se beneficiarían de un proceso de coaching.</p>' +
    '<div class="logros-refs-grid">' + referrals + '</div></fieldset>' +
    '<fieldset class="logros-fieldset"><legend>Red de Liderazgo y Coaching ICL</legend>' +
    '<p>¿Le gustaría formar parte de la Red de Liderazgo y Coaching de la ICL y recibir información virtual permanente?</p>' +
    logrosChoiceGroup(prefix, 'icl', [['si', 'Sí'], ['no', 'No']], data.iclInterest) + '</fieldset>' +
    (includeDeclaration
      ? '<label class="logros-declaration"><input type="checkbox" name="' + logrosEsc(prefix) + '-declaration"' + (data.declaration ? ' checked' : '') + '>' +
        '<span>Declaro que estas respuestas reflejan mi experiencia y autorizo que mi coach las use para el informe final del proceso. Mi nombre registra la firma del formato.</span></label>'
      : '') +
    '</div>';
}

function logrosReadObserverForm(form, prefix) {
  const formData = new FormData(form);
  const value = name => String(formData.get(prefix + '-' + name) ?? '');
  const data = logrosBlankData();
  data.satisfaction = value('satisfaction');
  for (const [key] of [...logrosFactors, ...logrosOpen]) data[key] = value(key);
  data.referrals = [0, 1, 2].map(index => ({
    name: value('ref-' + index + '-name').trim(),
    phone: value('ref-' + index + '-phone').trim(),
    email: value('ref-' + index + '-email').trim(),
  }));
  data.iclInterest = value('icl');
  data.declaration = Boolean(form.querySelector('[name="' + prefix + '-declaration"]')?.checked);
  return data;
}

function logrosObserverReadHtml(rawData) {
  const data = logrosNormalizeData(rawData);
  const qa = fields => '<dl class="logros-qa">' + fields.map(([key, label]) =>
    '<div><dt>' + logrosEsc(label) + '</dt><dd>' + logrosEsc(data[key] || 'Sin respuesta') + '</dd></div>').join('') + '</dl>';
  const referrals = data.referrals.filter(row => row.name || row.phone || row.email);
  return '<div class="logros-read">' +
    '<p><strong>Nivel de satisfacción:</strong> ' + logrosEsc(logrosSatisfactionLabel(data.satisfaction)) + '</p>' +
    '<h4>Factores de observación</h4>' + qa(logrosFactors) +
    '<h4>Preguntas abiertas</h4>' + qa(logrosOpen) +
    '<h4>Empresas referidas</h4>' +
    (referrals.length ? '<ul class="logros-refs">' + referrals.map(row =>
      '<li><strong>' + logrosEsc(row.name) + '</strong><span>' + logrosEsc(row.phone || 'Sin celular') + '</span><span>' + logrosEsc(row.email || 'Sin mail') + '</span></li>').join('') + '</ul>'
      : '<p class="muted">Sin empresas referidas.</p>') +
    '<p><strong>Red de Liderazgo y Coaching ICL:</strong> ' +
    (data.iclInterest === 'si' ? 'Sí' : data.iclInterest === 'no' ? 'No' : 'Sin respuesta') + '</p>' +
    '</div>';
}

async function logrosPdfLibrary() {
  if (window.jspdf?.jsPDF) return window.jspdf.jsPDF;
  await new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = '/jspdf.js';
    script.onload = resolve;
    script.onerror = reject;
    document.head.append(script);
  });
  if (!window.jspdf?.jsPDF) throw new Error('No se pudo cargar el generador de PDF.');
  return window.jspdf.jsPDF;
}

function logrosPdfWriter(pdf, runningTitle) {
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 18;
  const width = pageWidth - margin * 2;
  const green = '#103e35';
  const muted = '#455951';
  const gold = '#855f29';
  let y = margin;
  const mark = () => {
    pdf.setFont('helvetica', 'bold').setFontSize(8).setTextColor('#ae8541');
    pdf.text(runningTitle, margin, 11);
    pdf.setDrawColor('#d9cfbf').setLineWidth(.25).line(margin, 13.5, pageWidth - margin, 13.5);
    y = 24;
  };
  const ensure = space => {
    if (y + space > pageHeight - 17) {
      pdf.addPage();
      mark();
    }
  };
  const write = (value, { size = 10, bold = false, italic = false, color = green, indent = 0, gap = 2 } = {}) => {
    const style = bold ? 'bold' : italic ? 'italic' : 'normal';
    const lines = pdf.splitTextToSize(String(value ?? ''), width - indent);
    const height = size * 0.48;
    for (const line of lines) {
      ensure(height + 1);
      pdf.setFont('helvetica', style).setFontSize(size).setTextColor(color);
      pdf.text(line, margin + indent, y);
      y += height;
    }
    y += gap;
  };
  const heading = value => {
    ensure(13);
    y += 2;
    write(value, { size: 12.5, bold: true, gap: 1.5 });
  };
  const labelValue = (label, value) => {
    write(label, { size: 9.5, bold: true, gap: 0.5 });
    write(value === undefined || value === null || value === '' ? '-' : String(value), { size: 10, color: muted, gap: 2.5 });
  };
  const divider = () => {
    ensure(7);
    pdf.setDrawColor('#e7e0d5').setLineWidth(.25).line(margin, y, margin + width, y);
    y += 4;
  };
  const finish = () => {
    const total = pdf.getNumberOfPages();
    for (let page = 1; page <= total; page++) {
      pdf.setPage(page);
      pdf.setFont('helvetica', 'normal').setFontSize(8.5).setTextColor(muted);
      pdf.text('Coaching · Sesión de logros · Confidencial', margin, pageHeight - 9);
      pdf.text(page + ' / ' + total, pageWidth - margin, pageHeight - 9, { align: 'right' });
    }
  };
  mark();
  return { write, heading, labelValue, divider, finish, muted };
}

function logrosObservadorPdf(Pdf, { session, observation, draftLabel = '' }) {
  const data = logrosNormalizeData(observation.data);
  const pdf = new Pdf({ format: 'a4', unit: 'mm', compress: true });
  const writer = logrosPdfWriter(pdf, 'Coaching · Sesión de logros · El Cliente en el rol de Observador');
  const { muted } = writer;
  writer.write('EL CLIENTE EN EL ROL DE OBSERVADOR', { size: 17, bold: true, gap: 2 });
  if (draftLabel) writer.write(draftLabel, { size: 9.5, bold: true, color: '#855f29', gap: 3 });
  writer.labelValue('Organización', session.organization);
  writer.labelValue('Coach', session.coachName || '-');
  writer.labelValue('Fecha', logrosFormatDate(session.sessionDate));
  if (session.leaderName) writer.labelValue('Líder de equipo', session.leaderName);
  writer.labelValue('Integrante', observation.name);
  writer.divider();
  writer.write('Estimado cliente: para mí como coach es importante establecer un alto nivel de confiabilidad con usted. ' +
    'Le invito a evaluar de forma constructiva su experiencia de coaching; le agradezco su claridad y honestidad.', { color: muted });
  writer.write('Nota metodológica: en sus propias palabras, responda cuál es su percepción de los siguientes enunciados o preguntas.',
    { color: muted, italic: true, size: 9.5, gap: 3 });
  writer.heading('Nivel de satisfacción con el proceso de coaching');
  writer.write(logrosSatisfactionLabel(data.satisfaction), { gap: 3 });
  writer.heading('Factores de observación');
  for (const [key, label] of logrosFactors) writer.labelValue(label, data[key]);
  writer.heading('Preguntas abiertas');
  for (const [key, label] of logrosOpen) writer.labelValue(label, data[key]);
  writer.heading('Empresas referidas');
  const referrals = data.referrals.filter(row => row.name || row.phone || row.email);
  if (!referrals.length) writer.write('Sin empresas referidas.', { color: muted, gap: 3 });
  else referrals.forEach((row, index) => writer.labelValue('Empresa referida ' + (index + 1),
    row.name + ' - Cel.: ' + (row.phone || '-') + ' - Mail: ' + (row.email || '-')));
  writer.heading('Red de Liderazgo y Coaching ICL');
  writer.write(data.iclInterest === 'si'
    ? 'Sí, le gustaría formar parte de la Red de Liderazgo y Coaching de la ICL y recibir información virtual permanente.'
    : data.iclInterest === 'no' ? 'No.' : 'Sin respuesta.', { gap: 4 });
  writer.divider();
  writer.labelValue('Firma Líder de Equipo', session.leaderName ? session.leaderName + ' (registro del coach)' : '______________________________');
  writer.labelValue('Firma Integrante Equipo', observation.name +
    (observation.submittedAt ? ' - Enviado el ' + logrosFormatDateTime(observation.submittedAt) : ' - Sin enviar'));
  writer.finish();
  return pdf;
}

function logrosInformePdf(Pdf, session) {
  const pdf = new Pdf({ format: 'a4', unit: 'mm', compress: true });
  const writer = logrosPdfWriter(pdf, 'Coaching · Sesión de logros · Informe de cierre');
  const { muted } = writer;
  const summary = session.summary;
  const submitted = session.observations.filter(observation => observation.submittedAt);
  const drafts = session.observations.filter(observation => !observation.submittedAt).length;
  writer.write('INFORME DE CIERRE · SESIÓN DE LOGROS', { size: 17, bold: true, gap: 1.5 });
  writer.write('Coaching de Equipos · Verificación de logros y cierre del proceso', { size: 10, color: muted, gap: 4 });
  writer.labelValue('Organización', session.organization);
  writer.labelValue('Equipo', session.teamName);
  writer.labelValue('Coach', session.coachName || '-');
  if (session.leaderName) writer.labelValue('Líder de equipo', session.leaderName);
  writer.labelValue('Fecha de la sesión', logrosFormatDate(session.sessionDate));
  writer.labelValue('Código de la sesión', session.code);
  writer.labelValue('Estado', session.archived ? 'Archivada' : session.enabled ? 'Abierta' : 'Cerrada');
  writer.divider();
  writer.heading('Resumen de resultados');
  writer.labelValue('Formatos enviados', summary.submitted + ' de ' + summary.members);
  for (const [key, label] of logrosSatisfaction) {
    const count = summary.satisfaction[key] || 0;
    const percent = summary.submitted ? Math.round(count * 100 / summary.submitted) : 0;
    writer.labelValue(label, count + ' (' + percent + '%)');
  }
  writer.labelValue('Interés en la Red de Liderazgo y Coaching ICL', 'Sí: ' + (summary.icl.si || 0) + ' - No: ' + (summary.icl.no || 0));
  writer.labelValue('Empresas referidas', String(summary.referrals || 0));
  if (drafts) writer.labelValue('Borradores sin enviar', String(drafts));
  writer.heading('Repaso y avances del proceso');
  if (!session.notes.length) writer.write('Sin notas registradas.', { color: muted });
  for (const [kind, label] of logrosNoteKinds) {
    const notes = session.notes.filter(note => note.kind === kind);
    if (!notes.length) continue;
    writer.write(label, { bold: true, gap: 1 });
    for (const note of notes) writer.write('- ' + note.note, { color: muted, indent: 2, gap: 1.5 });
    writer.write('', { gap: 1 });
  }
  writer.heading('Cierre del proceso');
  writer.labelValue('Motivación y retroalimentación', session.closing.feedback);
  writer.labelValue('Gratitud', session.closing.gratitude);
  writer.labelValue('Compromiso', session.closing.commitment);
  writer.heading('Formatos «El Cliente en el rol de Observador»');
  if (!submitted.length) writer.write('Aún no hay formatos enviados.', { color: muted });
  submitted.forEach((observation, index) => {
    const data = logrosNormalizeData(observation.data);
    writer.write((index + 1) + '. ' + observation.name + (observation.source === 'paper' ? ' (registrado en papel)' : ''),
      { size: 11.5, bold: true, gap: 1.5 });
    writer.labelValue('Nivel de satisfacción', logrosSatisfactionLabel(data.satisfaction));
    for (const [key, label] of logrosFactors) writer.labelValue(label, data[key]);
    for (const [key, label] of logrosOpen) writer.labelValue(label, data[key]);
    const referrals = data.referrals.filter(row => row.name || row.phone || row.email);
    if (referrals.length) {
      writer.labelValue('Empresas referidas', referrals.map(row =>
        row.name + ' (' + [row.phone, row.email].filter(Boolean).join(' / ') + ')').join('; '));
    }
    writer.labelValue('Red de Liderazgo y Coaching ICL', data.iclInterest === 'si' ? 'Sí' : data.iclInterest === 'no' ? 'No' : '-');
    writer.write('Enviado: ' + logrosFormatDateTime(observation.submittedAt), { size: 8.5, color: muted, gap: 3 });
    if (index < submitted.length - 1) writer.divider();
  });
  writer.finish();
  return pdf;
}

async function logrosDownloadObservador(session, observation, draftLabel = '') {
  const Pdf = await logrosPdfLibrary();
  const pdf = logrosObservadorPdf(Pdf, { session, observation, draftLabel });
  pdf.save(logrosFileName(session.teamName + '-' + observation.name, '-observador.pdf'));
}
async function logrosDownloadInforme(session) {
  const Pdf = await logrosPdfLibrary();
  const pdf = logrosInformePdf(Pdf, session);
  pdf.save(logrosFileName(session.teamName, '-informe-logros.pdf'));
}

function logrosSetStatus(element, message = '', error = false) {
  if (!element) return;
  element.textContent = message;
  element.classList.toggle('error', error);
  element.hidden = !message;
}

// ---------------------------------------------------------------------------
// Participante: /logros-del-equipo?codigo=LOG-...
// ---------------------------------------------------------------------------
export async function openLogrosParticipant(root, { code }) {
  const access = await logrosApiFetch('/api/logros-access?codigo=' + encodeURIComponent(code));
  const keyName = 'logros-participante-' + access.code;
  let key = '';
  try {
    key = localStorage.getItem(keyName) || '';
    if (!/^[a-f0-9]{32}$/.test(key)) {
      key = logrosToken();
      localStorage.setItem(keyName, key);
    }
  } catch {
    key = key || logrosToken();
  }
  const renderClosed = () => {
    root.innerHTML = '<section class="logros logros-participant"><section class="panel">' +
      '<h2>Sesión de logros</h2><p class="logros-team">' + logrosEsc(access.teamName) + '</p>' +
      '<div class="callout"><p>' + (access.archived
        ? 'Esta sesión de logros está archivada. Contacta a tu coach si necesitas diligenciar tu formato.'
        : 'Las respuestas de esta sesión de logros están cerradas. Contacta a tu coach si necesitas diligenciar tu formato.') +
      '</p></div><a class="button" href="/">Volver al inicio</a></section></section>';
  };
  if (!access.open) { renderClosed(); return; }
  let form;
  try {
    form = await logrosApiFetch('/api/logros-form?codigo=' + encodeURIComponent(access.code), { participantKey: key });
  } catch (error) {
    if (error.status === 410) { renderClosed(); return; }
    throw error;
  }
  const state = {
    access,
    key,
    own: form.own,
    editing: !form.own?.submittedAt,
    busy: false,
  };
  const headerHtml = () => '<section class="panel logros-intro">' +
    '<p class="logros-eyebrow">Sesión de logros · El Cliente en el rol de Observador</p>' +
    '<h2>' + logrosEsc(access.teamName) + '</h2>' +
    '<dl class="logros-meta">' +
    '<div><dt>Organización</dt><dd>' + logrosEsc(access.organization) + '</dd></div>' +
    '<div><dt>Coach</dt><dd>' + logrosEsc(access.coachName || '-') + '</dd></div>' +
    '<div><dt>Fecha</dt><dd>' + logrosEsc(logrosFormatDate(access.sessionDate)) + '</dd></div>' +
    (access.leaderName ? '<div><dt>Líder de equipo</dt><dd>' + logrosEsc(access.leaderName) + '</dd></div>' : '') +
    '</dl></section>';

  const renderForm = () => {
    const own = state.own || { name: '', data: logrosBlankData() };
    root.innerHTML = '<section class="logros logros-participant">' + headerHtml() +
      '<section class="panel">' +
      '<h3>Tu formato de observador</h3>' +
      '<p>Tu coach te invita a evaluar de forma constructiva tu experiencia de coaching. Responde con tus propias palabras; ' +
      'tu formato se guarda para el informe final del proceso y solo lo consulta tu coach.</p>' +
      '<p class="small muted">Los campos marcados con * son obligatorios para enviar. Puedes guardar un borrador y volver después desde este mismo dispositivo.</p>' +
      '<form id="logros-participant-form" novalidate>' +
      '<label class="field" for="logros-participant-name"><span>Tu nombre completo *</span>' +
      '<input id="logros-participant-name" name="participant-name" maxlength="100" required autocomplete="name" value="' + logrosEsc(own.name) + '"></label>' +
      logrosObserverFieldsHtml(own.data, 'participant') +
      '<p class="logros-status" role="status" data-logros-participant-status hidden></p>' +
      '<p class="inline-error" role="alert" data-logros-participant-error hidden></p>' +
      '<div class="actions logros-actions">' +
      '<button class="button" type="submit" data-logros-intent="save">Guardar borrador</button>' +
      '<button class="button primary" type="submit" data-logros-intent="submit">Enviar formato</button>' +
      '</div></form></section></section>';
    const formElement = root.querySelector('#logros-participant-form');
    const statusElement = formElement.querySelector('[data-logros-participant-status]');
    const errorElement = formElement.querySelector('[data-logros-participant-error]');
    formElement.addEventListener('submit', async event => {
      event.preventDefault();
      if (state.busy) return;
      const intent = event.submitter?.dataset.logrosIntent === 'submit' ? 'submit' : 'save';
      const name = formElement.elements['participant-name'].value.trim();
      const errorBox = errorElement;
      errorBox.hidden = true;
      if (!name) {
        errorBox.textContent = 'Escribe tu nombre antes de guardar.';
        errorBox.hidden = false;
        formElement.elements['participant-name'].focus();
        return;
      }
      const data = logrosReadObserverForm(formElement, 'participant');
      state.busy = true;
      formElement.querySelectorAll('button[type="submit"]').forEach(button => { button.disabled = true; });
      logrosSetStatus(statusElement, intent === 'submit' ? 'Enviando tu formato…' : 'Guardando borrador…');
      try {
        const result = await logrosApiFetch('/api/logros-form', {
          method: 'PUT', participantKey: state.key,
          body: { code: access.code, action: intent, name, data },
        });
        state.own = { name, data, submittedAt: result.submittedAt, updatedAt: result.updatedAt };
        if (intent === 'submit') {
          state.editing = false;
          renderSent();
        } else {
          logrosSetStatus(statusElement, 'Borrador guardado. Puedes continuar cuando quieras.');
        }
      } catch (error) {
        if (error.status === 410) { renderClosed(); return; }
        errorBox.textContent = error.message;
        errorBox.hidden = false;
        logrosSetStatus(statusElement, '');
      } finally {
        state.busy = false;
        if (root.isConnected) formElement.querySelectorAll('button[type="submit"]').forEach(button => { button.disabled = false; });
      }
    });
  };

  const renderSent = () => {
    const own = state.own;
    root.innerHTML = '<section class="logros logros-participant">' + headerHtml() +
      '<section class="panel">' +
      '<p class="logros-pill ok">Formato enviado</p>' +
      '<h3>Gracias, ' + logrosEsc(own.name) + '</h3>' +
      '<p>Tu formato «El Cliente en el rol de Observador» quedó registrado' +
      (own.submittedAt ? ' el ' + logrosEsc(logrosFormatDateTime(own.submittedAt)) : '') + '.</p>' +
      '<p class="inline-error" role="alert" data-logros-participant-error hidden></p>' +
      '<div class="actions logros-actions">' +
      '<button class="button primary" type="button" data-logros-action="download-own">Descargar mi formato en PDF</button>' +
      '<button class="button" type="button" data-logros-action="edit-own">Editar respuestas</button>' +
      '</div>' +
      '<div class="logros-sent-detail">' + logrosObserverReadHtml(own.data) + '</div>' +
      '</section></section>';
    const errorElement = root.querySelector('[data-logros-participant-error]');
    root.querySelector('[data-logros-action="download-own"]').addEventListener('click', async () => {
      errorElement.hidden = true;
      try {
        await logrosDownloadObservador(state.access, { name: own.name, data: own.data, submittedAt: own.submittedAt });
      } catch (error) {
        errorElement.textContent = error.message || 'No se pudo descargar el PDF.';
        errorElement.hidden = false;
      }
    });
    root.querySelector('[data-logros-action="edit-own"]').addEventListener('click', () => {
      state.editing = true;
      renderForm();
    });
  };

  if (state.editing) renderForm();
  else renderSent();
}

// ---------------------------------------------------------------------------
// Coach: /coach?herramienta=logros
// ---------------------------------------------------------------------------
export async function setupCoachLogros(root, { html } = {}) {
  root.innerHTML = '<section class="logros"><p class="muted" role="status">Cargando sesión de logros…</p></section>';
  const id = new URLSearchParams(location.search).get('id');
  if (!id) return await logrosCoachIndex(root);
  return await logrosCoachSession(root, id);
}

async function logrosCoachIndex(root) {
  let sessions = [];
  let loadError = '';
  try {
    const data = await logrosCoachFetch('/api/coach-logros');
    sessions = Array.isArray(data.sessions) ? data.sessions : [];
  } catch (error) {
    loadError = error.message;
  }
  const statusPill = session => session.archived ? '<span class="logros-pill archived">Archivada</span>' :
    session.enabled ? '<span class="logros-pill ok">Abierta</span>' : '<span class="logros-pill">Cerrada</span>';
  const list = sessions.length
    ? '<ul class="session-list logros-session-list">' + sessions.map(session =>
      '<li><a href="' + logrosCoachPath + '&amp;id=' + encodeURIComponent(session.id) + '"><span class="logros-session-main"><strong>' +
      logrosEsc(session.teamName) + '</strong><span class="logros-session-meta">' + logrosEsc(session.organization) + ' · ' +
      logrosEsc(logrosFormatDate(session.sessionDate)) + '</span></span><span class="logros-session-side">' +
      statusPill(session) + '<span class="logros-session-meta">' + session.submitted + ' de ' + session.members + ' formatos enviados</span></span></a></li>').join('') + '</ul>'
    : '<p class="muted">Aún no hay sesiones de logros. Crea la primera para generar su código y enlace.</p>';
  root.innerHTML = '<section class="logros logros-coach">' +
    '<section class="panel">' +
    '<p class="logros-eyebrow">Coaching de Equipos · Sesión de cierre</p>' +
    '<h2>Sesión de logros</h2>' +
    '<p>Verifica los logros y cierra el proceso: repaso de los aspectos relevantes, avances individuales y colectivos, ' +
    'actividad vivencial, formato «El Cliente en el rol de Observador» y acto de cierre con gratitud y compromiso.</p>' +
    '<div class="actions logros-actions"><button class="button primary" type="button" data-logros-action="show-create">Crear sesión de logros</button></div>' +
    '<form id="logros-create-form" class="logros-meta-form" hidden novalidate>' +
    '<div class="logros-form-grid">' +
    '<label class="field">Organización *<input name="organization" maxlength="120" required autocomplete="organization" placeholder="Ej. Empresa S.A.S."></label>' +
    '<label class="field">Equipo *<input name="teamName" maxlength="100" required autocomplete="off" placeholder="Ej. Equipo comercial"></label>' +
    '<label class="field">Coach<input name="coachName" maxlength="100" autocomplete="name" placeholder="Nombre del coach"></label>' +
    '<label class="field">Líder de equipo<input name="leaderName" maxlength="100" autocomplete="off" placeholder="Opcional"></label>' +
    '<label class="field">Fecha de la sesión *<input name="sessionDate" type="date" required value="' + logrosToday() + '"></label>' +
    '</div>' +
    '<p class="inline-error" role="alert" data-logros-create-error hidden></p>' +
    '<div class="actions logros-actions"><button class="button primary" type="submit">Generar código y enlace</button>' +
    '<button class="button" type="button" data-logros-action="hide-create">Cancelar</button></div></form>' +
    '</section>' +
    '<section class="panel"><h3>Sesiones de logros</h3>' +
    (loadError ? '<p class="inline-error" role="alert">' + logrosEsc(loadError) + '</p>' : list) +
    '</section></section>';
  const createForm = root.querySelector('#logros-create-form');
  const createError = root.querySelector('[data-logros-create-error]');
  root.querySelector('[data-logros-action="show-create"]').addEventListener('click', () => {
    createForm.hidden = false;
    createForm.elements.organization.focus();
  });
  root.querySelector('[data-logros-action="hide-create"]').addEventListener('click', () => {
    createForm.hidden = true;
    createError.hidden = true;
  });
  createForm.addEventListener('submit', async event => {
    event.preventDefault();
    createError.hidden = true;
    const data = new FormData(createForm);
    const payload = {
      organization: String(data.get('organization') || '').trim(),
      teamName: String(data.get('teamName') || '').trim(),
      coachName: String(data.get('coachName') || '').trim(),
      leaderName: String(data.get('leaderName') || '').trim(),
      sessionDate: String(data.get('sessionDate') || ''),
    };
    if (!payload.organization || !payload.teamName || !payload.sessionDate) {
      createError.textContent = 'Completa organización, equipo y fecha de la sesión.';
      createError.hidden = false;
      return;
    }
    const button = createForm.querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      const created = await logrosCoachFetch('/api/coach-logros', 'POST', payload);
      location.assign(logrosCoachPath + '&id=' + encodeURIComponent(created.id));
    } catch (error) {
      createError.textContent = error.message;
      createError.hidden = false;
      button.disabled = false;
    }
  });
}

async function logrosCoachSession(root, id) {
  const state = {
    detail: null, tab: 'avances', busy: false, liveTimer: null, liveLoading: false,
    createFormOpen: false,
  };
  const shellHtml = detail => {
    const link = logrosParticipantLink(detail.code);
    const tabs = logrosTabs.map(([key, label]) =>
      '<button class="tab' + (state.tab === key ? ' active' : '') + '" type="button" role="tab" aria-selected="' +
      (state.tab === key ? 'true' : 'false') + '" data-logros-tab="' + key + '">' + logrosEsc(label) + '</button>').join('');
    return '<section class="logros logros-coach" data-logros-coach>' +
      '<section class="panel logros-header">' +
      '<p class="logros-back"><a href="' + logrosCoachPath + '">← Volver a Sesión de logros</a></p>' +
      '<div class="logros-title-row"><div><p class="logros-eyebrow">Sesión de logros</p>' +
      '<h2 data-logros-title>' + logrosEsc(detail.teamName) + '</h2></div>' +
      '<div class="logros-title-actions">' +
      '<button class="button" type="button" data-logros-action="toggle-enabled"></button>' +
      '<button class="button" type="button" data-logros-action="toggle-archive"></button>' +
      '</div></div>' +
      '<dl class="logros-meta" data-logros-meta></dl>' +
      '<p class="logros-status" role="status" data-logros-status hidden></p>' +
      '<details class="logros-share"><summary>Compartir código y enlace</summary>' +
      '<div class="logros-share-grid">' +
      '<label class="field">Código de la sesión<input readonly value="' + logrosEsc(detail.code) + '" data-logros-code></label>' +
      '<button class="button" type="button" data-logros-action="copy-code">Copiar código</button>' +
      '<label class="field">Enlace para participantes<input readonly value="' + logrosEsc(link) + '" data-logros-link></label>' +
      '<button class="button" type="button" data-logros-action="copy-link">Copiar enlace</button>' +
      '</div></details>' +
      '<details class="logros-share"><summary>Editar datos de la sesión</summary>' +
      '<form data-logros-form="meta" class="logros-meta-form" novalidate>' +
      '<div class="logros-form-grid">' +
      '<label class="field">Organización *<input name="organization" maxlength="120" required value="' + logrosEsc(detail.organization) + '"></label>' +
      '<label class="field">Equipo *<input name="teamName" maxlength="100" required value="' + logrosEsc(detail.teamName) + '"></label>' +
      '<label class="field">Coach<input name="coachName" maxlength="100" value="' + logrosEsc(detail.coachName || '') + '"></label>' +
      '<label class="field">Líder de equipo<input name="leaderName" maxlength="100" value="' + logrosEsc(detail.leaderName || '') + '"></label>' +
      '<label class="field">Fecha de la sesión *<input name="sessionDate" type="date" required value="' + logrosEsc(detail.sessionDate) + '"></label>' +
      '</div><p class="inline-error" role="alert" data-logros-form-error hidden></p>' +
      '<div class="actions logros-actions"><button class="button primary" type="submit">Guardar datos</button></div></form></details>' +
      '</section>' +
      '<div class="tabs logros-tabs" role="tablist" aria-label="Secciones de la sesión de logros">' + tabs + '</div>' +
      '<div id="logros-tab-panel" role="tabpanel"></div>' +
      '</section>';
  };
  try {
    state.detail = await logrosCoachFetch('/api/coach-logros/' + encodeURIComponent(id));
  } catch (error) {
    root.innerHTML = '<section class="logros logros-coach"><section class="panel"><h2>No se pudo abrir la sesión de logros</h2>' +
      '<p>' + logrosEsc(error.message) + '</p><a class="button" href="' + logrosCoachPath + '">Volver a Sesión de logros</a></section></section>';
    return;
  }
  const detail = state.detail;
  root.innerHTML = shellHtml(detail);
  const panel = root.querySelector('#logros-tab-panel');
  const statusElement = root.querySelector('[data-logros-status]');
  const setStatus = (message, error = false) => logrosSetStatus(statusElement, message, error);

  const paintHeader = () => {
    const current = state.detail;
    root.querySelector('[data-logros-title]').textContent = current.teamName;
    root.querySelector('[data-logros-meta]').innerHTML =
      '<div><dt>Organización</dt><dd>' + logrosEsc(current.organization) + '</dd></div>' +
      '<div><dt>Coach</dt><dd>' + logrosEsc(current.coachName || '-') + '</dd></div>' +
      '<div><dt>Líder de equipo</dt><dd>' + logrosEsc(current.leaderName || '-') + '</dd></div>' +
      '<div><dt>Fecha</dt><dd>' + logrosEsc(logrosFormatDate(current.sessionDate)) + '</dd></div>' +
      '<div><dt>Estado</dt><dd>' + (current.archived
        ? '<span class="logros-pill archived">Archivada</span>'
        : current.enabled ? '<span class="logros-pill ok">Respuestas abiertas</span>' : '<span class="logros-pill">Respuestas cerradas</span>') + '</dd></div>';
    const enabledButton = root.querySelector('[data-logros-action="toggle-enabled"]');
    enabledButton.textContent = current.enabled ? 'Cerrar respuestas' : 'Abrir respuestas';
    enabledButton.disabled = state.busy;
    const archiveButton = root.querySelector('[data-logros-action="toggle-archive"]');
    archiveButton.textContent = current.archived ? 'Reactivar sesión' : 'Archivar sesión';
    archiveButton.disabled = state.busy;
    root.querySelector('[data-logros-code]').value = current.code;
    root.querySelector('[data-logros-link]').value = logrosParticipantLink(current.code);
  };

  const paintTabs = () => {
    root.querySelectorAll('[data-logros-tab]').forEach(button => {
      const active = button.dataset.logrosTab === state.tab;
      button.classList.toggle('active', active);
      button.setAttribute('aria-selected', active ? 'true' : 'false');
    });
  };

  const renderAvances = () => {
    const current = state.detail;
    const notes = current.notes.slice().sort((a, b) => a.createdAt - b.createdAt);
    panel.innerHTML = '<section class="panel">' +
      '<h3>Repaso y avances del proceso</h3>' +
      '<p>Registra la dinámica inicial de repaso, los avances individuales y colectivos y la actividad vivencial de la sesión. ' +
      'Estas notas alimentan el informe de cierre.</p>' +
      '<form data-logros-form="note" class="logros-note-form" novalidate>' +
      '<div class="logros-form-grid">' +
      '<label class="field">Tipo de avance<select name="kind">' + logrosNoteKinds.map(([key, label]) =>
        '<option value="' + key + '">' + logrosEsc(label) + '</option>').join('') + '</select></label>' +
      '<label class="field logros-note-text">¿Qué avance o actividad quieres registrar?<textarea name="note" rows="2" maxlength="' + logrosNoteLimit +
      '" required placeholder="Escribe el avance o la actividad vivencial."></textarea></label>' +
      '</div><p class="inline-error" role="alert" data-logros-form-error hidden></p>' +
      '<div class="actions logros-actions"><button class="button primary" type="submit">Agregar avance</button></div></form>' +
      '<div class="logros-notes">' +
      (notes.length ? notes.map(note => '<article class="logros-note" data-note-id="' + logrosEsc(note.id) + '">' +
        '<div class="logros-note-head"><span class="logros-pill">' + logrosEsc(logrosNoteKindLabel(note.kind)) + '</span>' +
        '<button class="button logros-mini" type="button" data-logros-action="delete-note" data-note-id="' + logrosEsc(note.id) + '">Eliminar</button></div>' +
        '<p>' + logrosEsc(note.note) + '</p></article>').join('')
        : '<p class="muted">Aún no hay avances registrados. Agrega el primero para preparar el cierre.</p>') +
      '</div></section>';
  };

  const renderObservador = () => {
    const current = state.detail;
    const submitted = current.summary.submitted;
    const total = current.observations.length;
    const observations = current.observations.slice().sort((a, b) => (b.submittedAt || 0) - (a.submittedAt || 0) || a.name.localeCompare(b.name, 'es'));
    panel.innerHTML = '<section class="panel">' +
      '<h3>El Cliente en el rol de Observador</h3>' +
      '<p>Cada integrante diligencia su formato de observador. Aquí ves quién ya envió su formato y puedes registrar un formato diligenciado en papel.</p>' +
      '<p class="logros-count"><strong>' + submitted + '</strong> de <strong>' + total + '</strong> formatos enviados</p>' +
      '<div class="logros-observations">' +
      (observations.length ? observations.map(observation => {
        const stateLabel = observation.submittedAt
          ? '<span class="logros-pill ok">' + (observation.source === 'paper' ? 'Registrado en papel' : 'Enviado') + '</span>'
          : '<span class="logros-pill">Borrador sin enviar</span>';
        const when = observation.submittedAt ? 'Enviado el ' + logrosFormatDateTime(observation.submittedAt)
          : observation.savedAt ? 'Editado el ' + logrosFormatDateTime(observation.savedAt) : 'Sin respuestas guardadas';
        return '<details class="logros-obs"><summary><span><strong>' + logrosEsc(observation.name) + '</strong>' +
          '<span class="logros-session-meta">' + logrosEsc(when) + '</span></span>' + stateLabel + '</summary>' +
          logrosObserverReadHtml(observation.data) + '</details>';
      }).join('') : '<p class="muted">Aún no hay integrantes registrados. Comparte el código y el enlace para que diligencien su formato.</p>') +
      '</div></section>' +
      '<section class="panel"><details class="logros-paper"><summary>Registrar formato diligenciado en papel</summary>' +
      '<p class="small muted">Transcribe aquí las respuestas del formato impreso. Quedará registrado como enviado y contará en los resultados.</p>' +
      '<form data-logros-form="paper" novalidate>' +
      '<label class="field">Nombre del integrante *<input name="paperName" maxlength="100" required autocomplete="off"></label>' +
      logrosObserverFieldsHtml(logrosBlankData(), 'paper', { includeDeclaration: false }) +
      '<p class="inline-error" role="alert" data-logros-form-error hidden></p>' +
      '<div class="actions logros-actions"><button class="button primary" type="submit">Guardar formato en papel</button></div>' +
      '</form></details></section>';
  };

  const renderVivo = () => {
    const current = state.detail;
    const summary = current.summary;
    const submittedObs = current.observations.filter(observation => observation.submittedAt)
      .sort((a, b) => (b.submittedAt || 0) - (a.submittedAt || 0));
    const bars = logrosSatisfaction.map(([key, label]) => {
      const count = summary.satisfaction[key] || 0;
      const percent = summary.submitted ? Math.round(count * 100 / summary.submitted) : 0;
      return '<div class="logros-bar-row"><span class="logros-bar-label">' + logrosEsc(label) + '</span>' +
        '<span class="logros-bar-track"><span class="logros-bar-fill" style="width:' + percent + '%"></span></span>' +
        '<span class="logros-bar-value">' + count + ' · ' + percent + '%</span></div>';
    }).join('');
    panel.innerHTML = '<section class="panel"><div class="logros-live-head"><div><h3>Resultados en vivo</h3>' +
      '<p class="small muted">Se actualiza automáticamente cada 5 segundos.</p></div>' +
      '<button class="button" type="button" data-logros-action="refresh-live"' + (state.liveLoading ? ' disabled' : '') + '>Actualizar</button></div>' +
      '<div class="logros-stats">' +
      '<article class="logros-stat"><span class="logros-stat-label">Formatos enviados</span><strong>' + summary.submitted + ' / ' + summary.members + '</strong></article>' +
      '<article class="logros-stat"><span class="logros-stat-label">Satisfacción</span><strong>' + (summary.submitted ? Math.round((summary.satisfaction.muy + summary.satisfaction.satisfecho) * 100 / summary.submitted) + '%' : '-') + '</strong><span class="logros-stat-note">Muy satisfecho o satisfecho</span></article>' +
      '<article class="logros-stat"><span class="logros-stat-label">Red ICL</span><strong>' + summary.icl.si + ' sí · ' + summary.icl.no + ' no</strong></article>' +
      '<article class="logros-stat"><span class="logros-stat-label">Empresas referidas</span><strong>' + summary.referrals + '</strong></article>' +
      '</div>' +
      '<h4>Nivel de satisfacción</h4><div class="logros-bars">' + bars + '</div>' +
      '<h4>Participantes</h4>' +
      (submittedObs.length ? '<ul class="logros-live-list">' + submittedObs.map(observation =>
        '<li><strong>' + logrosEsc(observation.name) + '</strong><span>' + logrosEsc(logrosSatisfactionLabel(observation.data.satisfaction)) +
        (observation.source === 'paper' ? ' · Papel' : '') + ' · ' + logrosEsc(logrosFormatDateTime(observation.submittedAt)) + '</span></li>').join('') + '</ul>'
        : '<p class="muted">Aún no hay formatos enviados.</p>') +
      '</section>';
  };

  const renderCierre = () => {
    const closing = state.detail.closing || {};
    panel.innerHTML = '<section class="panel">' +
      '<h3>Cierre del proceso</h3>' +
      '<p>Prepara el acto de cierre: motivación y retroalimentación por los avances individuales y colectivos, gratitud y compromiso.</p>' +
      '<form data-logros-form="closing" novalidate>' +
      '<label class="field">Motivación y retroalimentación<textarea name="feedback" rows="4" maxlength="' + logrosClosingLimit +
      '" placeholder="Reconoce los avances individuales y colectivos del equipo.">' + logrosEsc(closing.feedback || '') + '</textarea></label>' +
      '<label class="field">Gratitud<textarea name="gratitude" rows="4" maxlength="' + logrosClosingLimit +
      '" placeholder="Expresa el agradecimiento del equipo y del coach.">' + logrosEsc(closing.gratitude || '') + '</textarea></label>' +
      '<label class="field">Compromiso<textarea name="commitment" rows="4" maxlength="' + logrosClosingLimit +
      '" placeholder="Compromisos conjuntos para sostener los logros.">' + logrosEsc(closing.commitment || '') + '</textarea></label>' +
      '<p class="inline-error" role="alert" data-logros-form-error hidden></p>' +
      '<div class="actions logros-actions"><button class="button primary" type="submit">Guardar cierre</button></div></form></section>';
  };

  const renderInforme = () => {
    const current = state.detail;
    const submittedObs = current.observations.filter(observation => observation.submittedAt);
    panel.innerHTML = '<section class="panel">' +
      '<h3>Informe de cierre</h3>' +
      '<p>El informe consolidado reúne los datos de la sesión, el repaso y los avances, el cierre y los formatos de observador enviados. ' +
      'También puedes descargar cada formato individual.</p>' +
      '<p class="inline-error" role="alert" data-logros-form-error hidden></p>' +
      '<div class="actions logros-actions"><button class="button primary" type="button" data-logros-action="download-report">Descargar informe consolidado (PDF)</button></div>' +
      '<h4>Formatos individuales</h4>' +
      (submittedObs.length ? '<ul class="logros-pdf-list">' + submittedObs.map((observation, index) =>
        '<li><span><strong>' + logrosEsc(observation.name) + '</strong><span class="logros-session-meta">' +
        logrosEsc(logrosSatisfactionLabel(observation.data.satisfaction)) + (observation.source === 'paper' ? ' · Papel' : '') +
        ' · ' + logrosEsc(logrosFormatDateTime(observation.submittedAt)) + '</span></span>' +
        '<button class="button" type="button" data-logros-action="download-one" data-observation-index="' + current.observations.indexOf(observation) + '">Descargar PDF</button></li>').join('') + '</ul>'
        : '<p class="muted">Aún no hay formatos enviados para descargar.</p>') +
      '</section>' +
      '<section class="panel logros-danger"><details><summary>Eliminar sesión de logros</summary>' +
      '<p>Esta acción borra la sesión, los formatos de los integrantes y las notas de avance. No se puede deshacer.</p>' +
      '<form data-logros-form="delete" novalidate><label class="field">Escribe ELIMINAR para confirmar<input name="confirm" maxlength="10" autocomplete="off" required></label>' +
      '<p class="inline-error" role="alert" data-logros-form-error hidden></p>' +
      '<div class="actions logros-actions"><button class="button danger" type="submit">Eliminar definitivamente</button></div></form></details></section>';
  };

  const paintTab = () => {
    paintTabs();
    if (state.tab === 'avances') renderAvances();
    else if (state.tab === 'observador') renderObservador();
    else if (state.tab === 'vivo') renderVivo();
    else if (state.tab === 'cierre') renderCierre();
    else renderInforme();
  };

  const paint = () => {
    paintHeader();
    paintTab();
  };

  const refreshDetail = async () => {
    state.detail = await logrosCoachFetch('/api/coach-logros/' + encodeURIComponent(id));
  };

  const stopLive = () => {
    if (state.liveTimer) {
      clearInterval(state.liveTimer);
      state.liveTimer = null;
    }
  };
  const startLive = () => {
    stopLive();
    state.liveTimer = setInterval(async () => {
      if (document.hidden || state.liveLoading || state.busy || state.tab !== 'vivo') return;
      state.liveLoading = true;
      try {
        await refreshDetail();
        if (state.tab === 'vivo') {
          paintHeader();
          renderVivo();
        }
      } catch {
        // Si la sesión se cierra o falla la red, se conserva el último resultado visible.
      } finally {
        state.liveLoading = false;
      }
    }, 5000);
  };
  const selectTab = tab => {
    if (!logrosTabs.some(([key]) => key === tab)) return;
    state.tab = tab;
    paintTabs();
    paintTab();
    if (tab === 'vivo') startLive();
    else stopLive();
  };

  const mutate = async (method, body, successMessage = '') => {
    if (state.busy) return false;
    state.busy = true;
    paintHeader();
    try {
      await logrosCoachFetch('/api/coach-logros/' + encodeURIComponent(id), method, body);
      if (method === 'DELETE') return true;
      await refreshDetail();
      paint();
      if (successMessage) setStatus(successMessage);
      return true;
    } catch (error) {
      if (error.status === 401) throw error;
      const errorBox = panel.querySelector('[data-logros-form-error]');
      if (errorBox) {
        errorBox.textContent = error.message;
        errorBox.hidden = false;
      } else {
        setStatus(error.message, true);
      }
      return false;
    } finally {
      state.busy = false;
      paintHeader();
    }
  };

  root.addEventListener('click', async event => {
    const tabButton = event.target.closest('[data-logros-tab]');
    if (tabButton) {
      selectTab(tabButton.dataset.logrosTab);
      return;
    }
    const actionButton = event.target.closest('[data-logros-action]');
    if (!actionButton || actionButton.disabled) return;
    const action = actionButton.dataset.logrosAction;
    if (action === 'copy-code' || action === 'copy-link') {
      const value = action === 'copy-code' ? state.detail.code : logrosParticipantLink(state.detail.code);
      try {
        await navigator.clipboard.writeText(value);
        setStatus(action === 'copy-code' ? 'Código copiado.' : 'Enlace copiado.');
      } catch {
        const input = root.querySelector(action === 'copy-code' ? '[data-logros-code]' : '[data-logros-link]');
        input.focus();
        input.select();
        setStatus('Copia manualmente el texto seleccionado.', true);
      }
    } else if (action === 'toggle-enabled') {
      await mutate('PUT', { action: 'enabled', value: !state.detail.enabled },
        state.detail.enabled ? 'Respuestas cerradas para participantes.' : 'Respuestas abiertas para participantes.');
    } else if (action === 'toggle-archive') {
      await mutate('PUT', { action: 'archive', value: !state.detail.archived },
        state.detail.archived ? 'Sesión reactivada.' : 'Sesión archivada.');
    } else if (action === 'delete-note') {
      await mutate('PUT', { action: 'note-delete', noteId: actionButton.dataset.noteId }, 'Nota eliminada.');
    } else if (action === 'refresh-live') {
      if (state.liveLoading) return;
      state.liveLoading = true;
      actionButton.disabled = true;
      try { await refreshDetail(); paintHeader(); renderVivo(); } catch (error) { setStatus(error.message, true); }
      finally { state.liveLoading = false; }
    } else if (action === 'download-report') {
      await downloadSafely(() => logrosDownloadInforme(state.detail));
    } else if (action === 'download-one') {
      const observation = state.detail.observations[Number(actionButton.dataset.observationIndex)];
      if (observation) await downloadSafely(() => logrosDownloadObservador(state.detail, observation));
    }
  });

  const downloadSafely = async task => {
    const errorBox = panel.querySelector('[data-logros-form-error]');
    if (errorBox) errorBox.hidden = true;
    try {
      await task();
    } catch (error) {
      if (errorBox) {
        errorBox.textContent = error.message || 'No se pudo generar el PDF.';
        errorBox.hidden = false;
      } else {
        setStatus(error.message || 'No se pudo generar el PDF.', true);
      }
    }
  };

  root.addEventListener('submit', async event => {
    const form = event.target.closest('form[data-logros-form]');
    if (!form) return;
    event.preventDefault();
    const kind = form.dataset.logrosForm;
    const errorBox = form.querySelector('[data-logros-form-error]');
    if (errorBox) errorBox.hidden = true;
    const fail = message => {
      if (errorBox) {
        errorBox.textContent = message;
        errorBox.hidden = false;
      } else setStatus(message, true);
    };
    if (kind === 'meta') {
      const data = new FormData(form);
      const payload = {
        action: 'update',
        organization: String(data.get('organization') || '').trim(),
        teamName: String(data.get('teamName') || '').trim(),
        coachName: String(data.get('coachName') || '').trim(),
        leaderName: String(data.get('leaderName') || '').trim(),
        sessionDate: String(data.get('sessionDate') || ''),
      };
      if (!payload.organization || !payload.teamName || !payload.sessionDate) {
        fail('Completa organización, equipo y fecha de la sesión.');
        return;
      }
      await mutate('PUT', payload, 'Datos de la sesión actualizados.');
    } else if (kind === 'note') {
      const data = new FormData(form);
      const kindValue = String(data.get('kind') || '');
      const note = String(data.get('note') || '').trim();
      if (!note) { fail('Escribe el avance o la actividad que quieres registrar.'); return; }
      const ok = await mutate('PUT', { action: 'note-add', kind: kindValue, note }, 'Avance agregado.');
      if (ok) {
        const formAgain = panel.querySelector('form[data-logros-form="note"]');
        formAgain?.elements.note?.focus();
      }
    } else if (kind === 'paper') {
      const name = String(form.elements.paperName?.value || '').trim();
      if (!name) { fail('Escribe el nombre del integrante.'); return; }
      const data = logrosReadObserverForm(form, 'paper');
      data.declaration = true;
      const ok = await mutate('PUT', { action: 'paper-observation', name, data }, 'Formato en papel registrado.');
      if (ok) panel.querySelector('.logros-paper')?.setAttribute('open', '');
    } else if (kind === 'closing') {
      const data = new FormData(form);
      const ok = await mutate('PUT', {
        action: 'closing',
        feedback: String(data.get('feedback') || ''),
        gratitude: String(data.get('gratitude') || ''),
        commitment: String(data.get('commitment') || ''),
      }, 'Cierre guardado.');
      if (ok) paintTab();
    } else if (kind === 'delete') {
      const confirm = String(new FormData(form).get('confirm') || '').trim();
      if (confirm !== 'ELIMINAR') { fail('Escribe ELIMINAR para confirmar el borrado.'); return; }
      const ok = await mutate('DELETE', { confirm });
      if (ok) location.assign(logrosCoachPath);
    }
  });

  paint();
  if (state.tab === 'vivo') startLive();
  window.addEventListener('pagehide', stopLive, { once: true });
}
