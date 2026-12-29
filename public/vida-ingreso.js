import {
  ingresoAcuerdoVacio, ingresoAprendizaje, ingresoClausulas, ingresoCondicionesCampos, ingresoEstados, ingresoExpectativas,
  ingresoFecha, ingresoFirmaMetodo, ingresoInscripcionLista, ingresoLogo, ingresoMarca, ingresoModalidades, ingresoNombrePdf,
  ingresoOpciones, ingresoPdfFilas, ingresoPreVacio, ingresoPreguntaAprendizaje, ingresoPreguntas, ingresoTextoAceptacion,
  ingresoTextoFirmaElectronica, ingresoTipos, ingresoTitulos, ingresoVersionAcuerdo,
} from './vida-ingreso-model.js';
import { construirPdfIngreso } from './vida-ingreso-pdf.js';
import { lifeToolRequest } from './vida-panel.js';
import { coachingShowConfirmToast, coachingShowDeleteModal } from './coaching-ui.js';
import { crearFirmaCanvas } from './firma-pad.js';

const endpoint = '/api/life-intake';
const participantPath = '/ingreso-coaching-vida';
const coachPath = '/coach?herramienta=';
const acercamiento = ['Inscripción inicial', 'Prediagnóstico individual', 'Acuerdo y cierre'];
const pasosSesion = ['inscripcion', 'pre', 'cierre'];
const demoLabel = '<p class="ingreso-demo">Explorador · Datos ficticios</p>';
const kinds = { acuerdo: 'inscripcion-vida', pre: 'prediagnostico-vida' };
const stages = {
  acuerdo: ['Proceso y datos', 'Expectativas', 'Agenda', 'Acuerdo', 'Revisión'],
  pre: ['Situación y expectativas', 'Compromiso y cambio', 'Recursos y futuro', 'Revisión'],
};
const hints = {
  acuerdo: ['Confirma los datos de tu acompañamiento y tus datos de contacto.', 'Describe brevemente qué quieres trabajar.',
    'Registra las fechas acordadas. Puedes dejar la agenda por definir y añadir las citas cuando estén confirmadas.',
    'Lee los compromisos y revisa las condiciones del proceso.',
    'Revisa el documento completo, marca las dos casillas, dibuja tu firma y confirma con el código de verificación.'],
  pre: ['Piensa en tu situación actual y responde según tu experiencia.', 'Revisa tu disposición frente a los compromisos del proceso.',
    'Piensa en el tiempo y los recursos disponibles y en cómo prefieres aprender.', 'Revisa tus respuestas. Puedes retroceder para corregirlas.'],
};
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const firmaMaxIntentos = 3;

const html = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));
const action = (key, label, primary = false, attrs = '') => '<button type="button" class="button' +
  (primary ? ' primary' : '') + '" data-ingreso="' + key + '"' + attrs + '>' + label + '</button>';
const link = (url, label, primary = false) => '<a class="button' + (primary ? ' primary' : '') + '" href="' +
  html(url) + '">' + label + '</a>';
const box = (value, css = '') => '<section class="panel ingreso-box ' + css + '">' + value + '</section>';
const field = (label, control, wide = false) => '<label class="field' + (wide ? ' ingreso-wide' : '') + '">' + label + control + '</label>';
const input = (name, value, limit, type = 'text', extra = '') => '<input name="' + name + '" type="' + type + '" value="' +
  html(value) + '"' + (limit ? ' maxlength="' + limit + '"' : '') + ' ' + extra + '>';
const textarea = (name, value, limit) => '<textarea name="' + name + '" rows="3" maxlength="' + limit + '">' + html(value) + '</textarea>';
const select = (name, value, choices) => '<select name="' + name + '">' +
  (choices.includes(value) ? '' : '<option value="">Selecciona</option>') +
  choices.map(item => '<option' + (item === value ? ' selected' : '') + '>' + html(item) + '</option>').join('') + '</select>';
const fields = content => '<div class="ingreso-fields">' + content.join('') + '</div>';
const date = value => value ? ingresoFecha(value) : '—';
const state = (record, kind) => record[kind + 'Fecha'] ? 'Finalizado' :
  record[kind + 'Avance'] ? 'En curso · ' + stages[kind][record[kind + 'Paso']] : 'Por iniciar';
const formatCode = value => 'VIDA-' + value.slice(4).toUpperCase().match(/.{1,4}/g).join('-');
const estadoRegistro = (item, kind) => kind === 'acuerdo'
  ? (item.radicadoFirma ? 'Firmado' : item.acuerdoFecha ? 'Firma pendiente' : item.acuerdoAvance ? 'En curso · ' + stages.acuerdo[item.acuerdoPaso] : 'Por iniciar')
  : state(item, kind);

function acuerdoCompleto(acuerdo) {
  return ingresoInscripcionLista(acuerdo) && Boolean(acuerdo.numero) && emailPattern.test(acuerdo.correo || '') &&
    acuerdo.agenda.every(session => ['numero', 'fecha', 'inicio', 'fin'].every(key => session[key])) &&
    new Set(acuerdo.agenda.map(session => session.numero)).size === acuerdo.agenda.length;
}

function avanceSesion(record) {
  const listo = record.acuerdoFecha || (record.acuerdoAvance && ingresoInscripcionLista(record.acuerdo));
  const cierre = record.firmaEstado === 'firmado' ? 'Firmado'
    : record.acuerdoFecha ? 'Firma pendiente'
      : record.firmaEstado === 'invalidada' ? 'Firma invalidada'
        : record.acuerdoAvance && record.acuerdoPaso >= 2 ? 'Borrador' : 'Por revisar al cierre';
  return [
    listo ? 'Completa' : record.acuerdoAvance ? 'En curso' : 'Pendiente',
    record.preFecha ? 'Finalizado' : record.preAvance ? 'En curso' : 'Pendiente',
    cierre,
  ];
}
function progresoSesion(record) {
  const avance = avanceSesion(record);
  return '<ol class="ingreso-recorrido" aria-label="Etapas de la sesión">' + acercamiento.map((title, index) =>
    '<li><strong>' + title + '</strong><span>' + avance[index] + '</span></li>').join('') + '</ol>';
}
function formularioCoach(record = null) {
  const example = record ? record.acuerdo : {};
  const submit = record ? 'Crear expediente de ejemplo' : 'Crear expediente y generar acceso';
  return box('<h2 class="ingreso-subtitle">Abrir sesión de acercamiento</h2>' +
    '<p>Crea el expediente al iniciar la conversación. Aquí aparecerán el código y el enlace para compartir con el coachee.</p><form>' + fields([
      field('Nombre del coachee', input('nombre', example.nombre ?? '', 100, 'text', record ? 'readonly' : 'required')),
      field('Correo electrónico del coachee', input('correo', example.correo ?? '', 180, 'email', record ? 'readonly' : 'required')),
      field('Coach responsable', input('coach', example.coach ?? 'Paola Andrea Peña', 100, 'text', record ? 'readonly' : 'required'), true),
    ]) + '<div class="ingreso-actions"><button type="submit" class="button primary">' + submit +
    '</button></div></form><p role="alert" class="inline-error"></p>');
}
function invitacionIngreso(record, practice) {
  const invitation = new URL(participantPath + '#codigo=' + record.codigo, location.origin).href;
  return box('<h2 class="ingreso-subtitle">Acceso del coachee</h2><p>' +
    (practice ? 'Este acceso de ejemplo sirve para explorar el recorrido del coachee.' :
      'Comparte el código o el enlace ahora. El coachee confirmará el correo con el que creaste el expediente.') +
    '</p><div class="ingreso-invites">' +
    field(practice ? 'Código de ejemplo' : 'Código', input('codigo', formatCode(record.codigo), 0, 'text', 'readonly')) +
    field(practice ? 'Enlace de ejemplo' : 'Enlace', input('enlace', invitation, 0, 'text', 'readonly')) +
    '</div><div class="ingreso-actions">' + (practice ? action('simular', 'Simular acceso del coachee', true) :
      action('copiar', 'Copiar enlace', true) + action('copiar-codigo', 'Copiar código') +
      (record.vinculado ? action('renovar', 'Habilitar otro dispositivo') : '')) + '</div>');
}
function formularioAcceso(reference, example = null, message = '') {
  return logo() + '<h1 class="ingreso-title">Entrar a la sesión de acercamiento</h1>' + (example ? demoLabel : '') +
    box('<p>Confirma el correo que registró tu coach y el código de la sesión.</p><form>' + fields([
      field('Código de acceso', input('codigo', reference || '', 50, 'text', example ? 'readonly' : 'required autocomplete="off"')),
      field('Correo electrónico', input('correo', example?.acuerdo.correo || '', 180, 'email', example ? 'readonly' : 'required autocomplete="email"')),
    ]) + '<div class="ingreso-actions"><button type="submit" class="button primary">Entrar a la sesión</button></div></form>' +
    '<p class="inline-error" role="alert">' + html(message) + '</p>');
}

const downloadPath = (id, kind, coach) => endpoint + '/pdf?' + new URLSearchParams({
  id, tipo: kind, ...(coach ? { vista: 'coach' } : {}),
});
const call = (action = '', params = {}, method = 'GET', body) => lifeToolRequest(endpoint,
  action + (Object.keys(params).length ? '?' + new URLSearchParams(params) : ''), method, body);

function logo() {
  const paths = ingresoLogo.map(({ color, line, paths }) => {
    const data = paths.map(([a,b,c,d,e,f,g,h], index) => (line || !index ? 'M ' + a + ' ' + b + ' ' : '') +
      'C ' + [c,d,e,f,g,h].join(' ')).join(' ');
    return '<path d="' + data + '" ' + (line ? 'fill="none" stroke="' + color + '" stroke-width="2.5"' : 'fill="' + color + '"') + '></path>';
  }).join('');
  return '<p class="ingreso-brand"><svg viewBox="0 0 50 54" aria-hidden="true">' + paths + '</svg>' + ingresoMarca + '</p>';
}
function review(kind, acuerdo, pre) {
  return '<div class="ingreso-preview">' + ingresoPdfFilas(kind, acuerdo, pre).map(([title, ...items]) =>
    '<section><h3>' + title + '</h3><dl>' + items.map(([name, value]) =>
      '<dt>' + html(name) + '</dt><dd>' + html(value || '—') + '</dd>').join('') + '</dl></section>').join('') + '</div>';
}
const metadata = (record, kind) => '<p class="muted">Coachee · ' + html(record.acuerdo.nombre) +
  ' &nbsp;|&nbsp; Coach · ' + html(record.acuerdo.coach) + ' &nbsp;|&nbsp; ' + html(formatCode(record.codigo)) +
  (record[kind + 'Fecha'] ? ' &nbsp;|&nbsp; ' + date(record[kind + 'Fecha']) : '') +
  (record.radicadoFirma ? ' &nbsp;|&nbsp; Radicado ' + html(record.radicadoFirma) : '') + '</p>';

function saveFile(url) {
  const a = document.createElement('a');
  a.href = url;
  a.download = '';
  document.body.append(a);
  a.click();
  a.remove();
}

function firmaImagen(firma, alt) {
  if (!firma || typeof firma.imagen !== 'string' || !firma.imagen.startsWith('data:image/png')) return '';
  return '<figure class="ingreso-firma-imagen"><img src="' + html(firma.imagen) + '" alt="' + html(alt) + '"></figure>';
}
function firmaResumen(firma, coach = false) {
  const filas = [
    ['Radicado', firma.radicado],
    ['Fecha y hora de firma', firma.firmadoEn ? ingresoFecha(firma.firmadoEn) + ' (hora de Colombia)' : '—'],
    ['Firmante', firma.nombre || '—'],
    ['Documento de identidad', firma.documento || '—'],
    ['Correo registrado', firma.correo || '—'],
    ['Teléfono registrado', firma.telefono || '—'],
    ['Versión del acuerdo', firma.versionAcuerdo || ingresoVersionAcuerdo],
    ['Método de verificación', firma.metodoVerificacion || ingresoFirmaMetodo(firma.canal)],
    ['Código solicitado', firma.solicitadoEn ? ingresoFecha(firma.solicitadoEn) + ' (hora de Colombia)' : '—'],
    ['Código verificado', firma.verificadoEn ? ingresoFecha(firma.verificadoEn) + ' (hora de Colombia)' : '—'],
    ['Aceptaciones', 'Términos del acuerdo: ' + (firma.aceptaTerminos ? 'Sí' : '—') + ' · Firma electrónica: ' + (firma.aceptaFirmaElectronica ? 'Sí' : '—')],
  ];
  if (firma.ip) filas.push(['Dirección IP', firma.ip]);
  if (firma.dispositivo) filas.push(['Dispositivo', firma.dispositivo]);
  if (firma.userAgent) filas.push(['Navegador', firma.userAgent]);
  filas.push(
    ['Huella del acuerdo (SHA-256)', firma.hashAcuerdo || '—'],
    ['Huella de la firma (SHA-256)', firma.hashFirma || '—'],
    ['Huella de evidencia (SHA-256)', firma.hashEvidencia || '—'],
  );
  if (coach || firma.hashPdf) filas.push(['Huella del PDF (SHA-256)', firma.hashPdf || '—']);
  if (coach || firma.hashDocumento) filas.push(['Huella del expediente (SHA-256)', firma.hashDocumento || '—']);
  return '<dl class="ingreso-evidencia">' + filas.map(([label, value]) =>
    '<dt>' + html(label) + '</dt><dd>' + html(value || '—') + '</dd>').join('') + '</dl>';
}

function fieldAgreement(step, value, editableCoach, practice) {
  if (step === 0) return fields([
    field('Fecha de inscripción', input('fecha', value.fecha, 0, 'date', 'required')),
    field('Tipo de coaching', select('tipo', value.tipo, ingresoTipos)),
    field('Modalidad', select('modalidad', value.modalidad, ingresoModalidades)),
    field('Coach responsable', input('coach', value.coach, 100, 'text', editableCoach || practice ? 'required' : 'readonly')),
    field('Nombre completo', input('nombre', value.nombre, 100, 'text', 'required autocomplete="name"')),
    field('Documento de identidad', input('documento', value.documento, 30, 'text', 'required autocomplete="off"')),
    field('Correo electrónico', input('correo', value.correo, 180, 'email', 'readonly autocomplete="email"')),
    field('Teléfono', input('telefono', value.telefono, 35, 'tel', 'required autocomplete="tel"')),
    field('Ciudad', input('ciudad', value.ciudad, 100, 'text', 'required')),
    field('Organización o empresa (si aplica)', input('organizacion', value.organizacion, 150), true),
  ]);
  if (step === 1) return fields(ingresoExpectativas.map((prompt, index) =>
    field(prompt, textarea('expectativa-' + index, value.expectativas[index], 850), true)));
  if (step === 2) return fields([field('Número de sesiones acordadas', input('numero', value.numero, 3,
    'number', 'min="1" max="100" step="1" required'))]) + '<div class="stacked">' + value.agenda.map((session, index) =>
    '<fieldset class="ingreso-session"><legend>Sesión ' + (session.numero || index + 1) + '</legend>' + fields([
      field('Número', input('sesion-numero-' + index, session.numero, 0, 'number', 'min="1" max="100"')),
      field('Fecha', input('sesion-fecha-' + index, session.fecha, 0, 'date')),
      field('Hora de inicio', input('sesion-inicio-' + index, session.inicio, 0, 'time')),
      field('Hora de finalización', input('sesion-fin-' + index, session.fin, 0, 'time')),
      field('Modalidad', select('sesion-modalidad-' + index, session.modalidad, ingresoModalidades)),
      field('Estado', select('sesion-estado-' + index, session.estado, ingresoEstados)),
    ]) + '<div class="ingreso-actions">' + action('quitar', 'Quitar de la agenda', false, ' data-row="' + index + '"') +
    '</div></fieldset>').join('') + '</div>' + action('sesion', 'Agregar sesión');
  return '<ol class="ingreso-terms">' + ingresoClausulas.map(([label, text]) =>
    '<li><strong>' + label + '</strong><div>' + text + '</div></li>').join('') + '</ol>' +
    fields(ingresoCondicionesCampos.map(([name, label, max]) => field(label,
      name === 'privacidad' ? input(name, value[name], max, 'url') : textarea(name, value[name], max), true)));
}
function answerGroup(prompt, name, choices, value) {
  return '<fieldset class="ingreso-question"><legend>' + prompt + '</legend><div class="ingreso-options">' +
    choices.map(choice => '<label><input type="radio" name="' + name + '" value="' + choice + '"' +
      (value === choice ? ' checked' : '') + '>' + choice + '</label>').join('') + '</div></fieldset>';
}
function fieldPre(step, value) {
  const start = [0, 5, 10][step];
  const end = [5, 10, ingresoPreguntas.length][step];
  return ingresoPreguntas.slice(start, end).map((prompt, index) => answerGroup(prompt, 'respuesta-' + (start + index),
    ingresoOpciones, value.respuestas[start + index])).join('') +
    (step === 2 ? answerGroup(ingresoPreguntaAprendizaje, 'aprendizaje', ingresoAprendizaje, value.aprendizaje) : '');
}

function demoRecord() {
  const acuerdo = { ...ingresoAcuerdoVacio('Ana Ejemplo', 'ana@example.com'),
    documento: 'Documento ficticio', ciudad: 'Bogotá', telefono: '300 000 0000', modalidad: 'Virtual', numero: '4',
    expectativas: ['Quiero organizar mis prioridades.', 'Deseo definir límites entre mi trabajo y mi vida personal.', 'Quiero sostener una rutina semanal.'],
    agenda: [{ numero: '1', fecha: '2026-12-18', inicio: '10:00', fin: '11:00', modalidad: 'Virtual', estado: 'Programada' }],
    objetivo: 'Definir una rutina semanal.', frecuencia: 'Una sesión semanal de 60 minutos.',
    reprogramacion: 'Con 24 horas de anticipación.', honorarios: 'No aplica en la demostración.' };
  return { acuerdo, pre: { respuestas: ingresoPreguntas.map((_, index) => ingresoOpciones[index % 3]), aprendizaje: 'Individual' },
    codigo: 'vida' + '0'.repeat(32), revision: 0, acuerdoPaso: 0, prePaso: 0 };
}

export function abrirFormularioIngreso(root, kind, options = {}) {
  const { practice = false, coach = false, onBack, initialStep } = options;
  let record = options.record || demoRecord();
  let agreement = structuredClone(record.acuerdo);
  let diagnosis = structuredClone(record.pre);
  const last = stages[kind].length - 1;
  let step = Math.min(last, initialStep ?? (record[kind + 'Paso'] || 0));
  let terminos = false;
  let firmaElectronica = false;
  let codigoIngresado = '';
  let codigoDemo = '';
  let signatureData = '';
  let verificacion = record.verificacion ? { ...record.verificacion } : null;
  let pad = null;
  let cuentaTimer = null;
  let working = false;
  let complete = Boolean(record[kind + 'Fecha']);
  const putParams = () => ({ id: record.id, tipo: kind, ...(coach ? { vista: 'coach' } : {}) });
  const alert = () => root.querySelector('[role="status"]');
  function notice(message, error = false) {
    alert().textContent = message;
    alert().classList.toggle('inline-error', error);
    if (error) alert().scrollIntoView?.({ block: 'nearest' });
  }
  function clearCuenta() {
    if (cuentaTimer) clearInterval(cuentaTimer);
    cuentaTimer = null;
  }
  function codeStatusMarkup() {
    if (practice && codigoDemo && verificacion?.activo && !verificacion.bloqueado) {
      return '<p class="ingreso-demo">Demostración · Código ficticio: <strong data-ingreso-codigo-demo>' + html(codigoDemo) + '</strong></p>';
    }
    if (!verificacion) {
      return '<p class="muted">Aún no has solicitado un código. Pulsa «Solicitar código de verificación».</p>';
    }
    if (verificacion.bloqueado) {
      return '<p class="inline-error">El código quedó bloqueado tras 3 intentos fallidos. Solicita uno nuevo.</p>';
    }
    if (!verificacion.activo) {
      return '<p class="inline-error">El código venció o fue reemplazado. Solicita uno nuevo.</p>';
    }
    const canal = verificacion.canal === 'correo'
      ? 'Te enviamos un código de 6 dígitos a tu correo electrónico registrado.'
      : verificacion.canal === 'demo'
        ? 'Código de demostración generado.'
        : 'Solicita a tu coach que te comparta el código de 6 dígitos por WhatsApp o correo a los datos registrados en el acuerdo.';
    const intentos = Number(verificacion.intentosRestantes ?? (firmaMaxIntentos - Number(verificacion.intentos || 0)));
    return '<p>' + canal + ' Vence en <strong data-ingreso-cuenta>10:00</strong>.</p>' +
      '<p class="muted">Intentos disponibles: ' + Math.max(0, intentos) + ' de ' + firmaMaxIntentos +
      '. El código sirve una sola vez.</p>';
  }
  function firmaMarkup() {
    return '<div class="ingreso-firma-card">' +
      '<label class="ingreso-accept"><input type="checkbox" name="aceptaTerminos"' + (terminos ? ' checked' : '') +
      '><span>' + html(ingresoTextoAceptacion) + '</span></label>' +
      '<label class="ingreso-accept"><input type="checkbox" name="aceptaFirmaElectronica"' + (firmaElectronica ? ' checked' : '') +
      '><span>' + html(ingresoTextoFirmaElectronica) + '</span></label>' +
      '<h3>Firma del coachee</h3>' +
      '<p class="muted">Dibuja tu firma con el dedo, el lápiz o el mouse dentro del recuadro. Se guardará como imagen junto con la evidencia de verificación.</p>' +
      '<div class="ingreso-firma-pad-wrap"><canvas class="ingreso-firma-pad" width="640" height="220" aria-label="Recuadro para dibujar tu firma"></canvas></div>' +
      '<div class="ingreso-actions">' + action('limpiar-firma', 'Limpiar firma') + '</div>' +
      '<p class="muted ingreso-firma-ayuda">Tu firma no se envía hasta que pulses «Firmar acuerdo».</p>' +
      '</div>' +
      '<div class="ingreso-codigo-card">' +
      '<h3>Código de verificación</h3>' +
      '<p>Para firmar necesitas un código de 6 dígitos. Se solicita aquí y lo recibes por correo o tu coach te lo comparte por WhatsApp o correo usando los datos registrados en el acuerdo.</p>' +
      codeStatusMarkup() +
      '<div class="ingreso-actions">' + action('solicitar-codigo', verificacion?.activo && !verificacion.bloqueado ? 'Solicitar nuevo código' : 'Solicitar código de verificación', true) + '</div>' +
      '<label class="field">Código de 6 dígitos' +
      '<input class="ingreso-code-input" name="codigo-firma" type="text" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="one-time-code" value="' +
      html(codigoIngresado) + '"></label>' +
      '</div>';
  }
  function formMarkup() {
    const closing = step === last;
    const firmarAcuerdo = closing && kind === 'acuerdo' && !coach;
    const stage = closing ? review(kind, agreement, diagnosis) : kind === 'acuerdo'
      ? fieldAgreement(step, agreement, coach, practice) : fieldPre(step, diagnosis);
    return '<p class="muted">Etapa ' + (step + 1) + ' de ' + (last + 1) + '</p>' +
      '<progress class="ingreso-progress" aria-label="Avance" value="' + (step + 1) + '" max="' + (last + 1) + '"></progress>' +
      '<nav class="ingreso-stages" aria-label="Etapas">' + stages[kind].slice(0, last + 1).map((label, index) =>
        action('etapa', label, false, ' data-step="' + index + '"' + (index === step ? ' aria-current="step"' : ''))).join('') + '</nav>' +
      box('<h2 class="ingreso-subtitle" tabindex="-1">' + stages[kind][step] + '</h2><p>' + hints[kind][step] + '</p>' +
        '<form data-ingreso-form novalidate>' + stage + (firmarAcuerdo ? firmaMarkup() : '') + '</form>') +
      '<div class="ingreso-actions ingreso-primary-actions">' + (step > 0 ? action('anterior', 'Atrás') : '') +
      (!practice && !firmarAcuerdo ? action('guardar', 'Guardar avance') : '') +
      (closing ? (coach ? '' : firmarAcuerdo
        ? action('firmar', 'Firmar acuerdo', true, verificacion?.bloqueado ? ' disabled' : '')
        : action('finalizar', 'Finalizar y descargar PDF', true)) : action('siguiente', 'Continuar', true)) + '</div>';
  }
  function documentoFinal() {
    if (kind !== 'acuerdo') {
      return box('<h2 class="ingreso-subtitle" tabindex="-1">Documento finalizado</h2><p>Revisa estas respuestas con tu coach.</p>' +
        '<div class="ingreso-actions">' + (practice ? action('descargar-ejemplo', 'Descargar PDF de ejemplo', true) :
          link(downloadPath(record.id, kind, coach), 'Descargar PDF', true)) +
        '</div>' + review(kind, agreement, diagnosis));
    }
    const firma = record.firma;
    if (firma) {
      return box('<h2 class="ingreso-subtitle" tabindex="-1">Acuerdo firmado electrónicamente</h2>' +
        (firma.demo ? '<p class="ingreso-demo">Demostración · Datos ficticios. Sin validez.</p>' : '') +
        '<p>Radicado <strong>' + html(firma.radicado) + '</strong> · Firmado el ' + ingresoFecha(firma.firmadoEn) + ' (hora de Colombia).</p>' +
        firmaImagen(firma, 'Firma de ' + (firma.nombre || agreement.nombre)) +
        '<h3 class="ingreso-subtitle">Resumen de evidencia</h3>' + firmaResumen(firma, coach) +
        '<div class="ingreso-actions">' + (practice ? action('descargar-ejemplo', 'Descargar PDF de ejemplo', true) :
          link(downloadPath(record.id, 'acuerdo', coach), 'Descargar PDF firmado', true)) +
        '</div><details><summary>Consultar acuerdo completo</summary>' + review(kind, agreement, diagnosis) + '</details>');
    }
    if (record.acuerdoFecha) {
      return box('<h2 class="ingreso-subtitle" tabindex="-1">Acuerdo registrado · firma pendiente</h2>' +
        '<p>La aceptación quedó registrada el ' + ingresoFecha(record.acuerdoFecha) + ', pero falta la firma electrónica.</p>' +
        (coach ? '<p class="muted">Puedes habilitar la firma desde las acciones del expediente para que el coachee firme desde su pantalla.</p>'
          : '<p class="muted">Para firmar, tu coach debe habilitar de nuevo la firma electrónica en tu expediente. Después podrás solicitar tu código y firmar desde esta pantalla.</p>') +
        '<div class="ingreso-actions">' + (practice ? action('descargar-ejemplo', 'Descargar PDF de ejemplo', true) :
          link(downloadPath(record.id, 'acuerdo', coach), 'Descargar PDF', true)) +
        '</div><details><summary>Consultar acuerdo completo</summary>' + review(kind, agreement, diagnosis) + '</details>');
    }
    return box(review(kind, agreement, diagnosis));
  }
  function render(focus = false) {
    clearCuenta();
    root.classList.add('ingreso-shell');
    root.innerHTML = logo() + '<h1 class="ingreso-title" tabindex="-1">' + ingresoTitulos[kind] + '</h1>' +
      (practice ? demoLabel : '') + metadata(record, kind) +
      (complete ? documentoFinal() : formMarkup()) +
      '<p class="ingreso-status" role="status"></p>' + (onBack ? '<div class="ingreso-actions">' +
        action('regresar', complete ? 'Volver a la sesión de acercamiento' : 'Guardar y volver a la sesión de acercamiento') + '</div>' : '');
    montarFirma();
    if (focus) root.querySelector('.ingreso-subtitle')?.focus();
  }
  function montarFirma() {
    pad = null;
    const canvas = root.querySelector('.ingreso-firma-pad');
    if (canvas) {
      pad = crearFirmaCanvas(canvas, {
        onChange: () => { if (pad) signatureData = pad.hasStroke() ? pad.toDataURL() : ''; },
      });
      if (signatureData) pad.restore(signatureData);
    }
    const cuenta = root.querySelector('[data-ingreso-cuenta]');
    if (cuenta && verificacion?.activo && !verificacion.bloqueado) {
      const expira = verificacion.expiraEn;
      const firmarBtn = root.querySelector('[data-ingreso="firmar"]');
      const actualizar = () => {
        if (!root.contains(cuenta)) { clearCuenta(); return; }
        const ms = expira - Date.now();
        if (ms <= 0) {
          cuenta.textContent = 'código vencido. Solicita uno nuevo';
          if (firmarBtn) firmarBtn.disabled = true;
          return;
        }
        const total = Math.ceil(ms / 1000);
        cuenta.textContent = Math.floor(total / 60) + ':' + String(total % 60).padStart(2, '0');
      };
      actualizar();
      cuentaTimer = setInterval(actualizar, 1000);
    }
  }
  function syncVerificacion(source = record) {
    verificacion = source.verificacion ? { ...source.verificacion } : null;
  }
  function collect() {
    const form = root.querySelector('[data-ingreso-form]');
    if (!form) return;
    const data = new FormData(form);
    for (const [key, value] of data) {
      if (key in agreement && kind === 'acuerdo') agreement[key] = value;
      else if (key.startsWith('expectativa-')) agreement.expectativas[Number(key.split('-')[1])] = value;
      else if (key.startsWith('respuesta-')) diagnosis.respuestas[Number(key.split('-')[1])] = value;
      else if (key.startsWith('sesion-')) {
        const [, fieldName, index] = key.split('-');
        agreement.agenda[Number(index)][fieldName] = value;
      } else if (key === 'aprendizaje') diagnosis.aprendizaje = value;
    }
    if (step === last && kind === 'acuerdo' && !coach) {
      terminos = data.has('aceptaTerminos');
      firmaElectronica = data.has('aceptaFirmaElectronica');
      codigoIngresado = String(data.get('codigo-firma') ?? '');
    }
  }
  async function save(nextStep, finish = false) {
    if (practice) {
      const now = Date.now();
      record = { ...record, acuerdo: structuredClone(agreement), pre: structuredClone(diagnosis),
        [kind + 'Paso']: nextStep, [kind + 'Avance']: now,
        [kind + 'Fecha']: finish ? now : record[kind + 'Fecha'] };
      return;
    }
    record = await call(finish ? '/finalizar' : '/guardar', putParams(), 'POST', {
      revision: record.revision, paso: nextStep, payload: kind === 'acuerdo' ? agreement : diagnosis, acepta: terminos && firmaElectronica,
    });
  }
  async function samplePdf() {
    await import('/jspdf.js');
    construirPdfIngreso(globalThis.jspdf.jsPDF, kind, {
      acuerdo, pre: diagnosis, codigo: record.codigo, fecha: record[kind + 'Fecha'] || Date.now(), muestra: true,
    }, kind === 'acuerdo' ? (record.firma || null) : null).save(ingresoNombrePdf(kind));
  }
  function validarFirma() {
    if (!terminos || !firmaElectronica) return 'Marca las dos casillas de aceptación antes de continuar.';
    if (!acuerdoCompleto(agreement)) {
      return 'Completa los datos del proceso, las expectativas, el número de sesiones y la agenda (fechas y horas) en los pasos anteriores antes de firmar.';
    }
    return '';
  }
  async function solicitarCodigo() {
    const invalido = validarFirma();
    if (invalido) { notice(invalido, true); return; }
    if (practice) {
      codigoDemo = String(Math.floor(Math.random() * 1000000)).padStart(6, '0');
      const now = Date.now();
      verificacion = {
        activo: true, canal: 'demo', solicitadoEn: now, expiraEn: now + 10 * 60000,
        intentos: 0, intentosRestantes: firmaMaxIntentos, bloqueado: false, revision: record.revision,
      };
      codigoIngresado = '';
      render();
      root.querySelector('[name="codigo-firma"]')?.focus();
      notice('Código de demostración generado: ' + codigoDemo + '. Escríbelo abajo para simular la firma.');
      return;
    }
    const result = await call('/codigo', putParams(), 'POST', {
      revision: record.revision, aceptaTerminos: true, aceptaFirmaElectronica: true,
    });
    const now = Date.now();
    verificacion = {
      activo: true,
      canal: result.canal,
      solicitadoEn: result.solicitadoEn ?? now,
      expiraEn: result.expiraEn ?? now + 10 * 60000,
      intentos: 0, intentosRestantes: firmaMaxIntentos, bloqueado: false, revision: record.revision,
    };
    codigoIngresado = '';
    render();
    root.querySelector('[name="codigo-firma"]')?.focus();
    notice(result.canal === 'correo'
      ? 'Te enviamos el código de verificación a tu correo electrónico registrado. Vence en 10 minutos.'
      : 'Solicitud registrada. Tu coach ya puede ver el código en su panel para compartírtelo por WhatsApp o correo. Vence en 10 minutos.');
  }
  async function firmarAcuerdo() {
    const invalido = validarFirma();
    if (invalido) { notice(invalido, true); return; }
    if (!/^\d{6}$/.test(codigoIngresado.replace(/[-\s]/g, ''))) {
      notice('Escribe el código de verificación de 6 dígitos.', true);
      return;
    }
    if (!signatureData) {
      notice('Dibuja tu firma en el recuadro antes de firmar.', true);
      return;
    }
    if (verificacion?.bloqueado) {
      notice('El código quedó bloqueado tras 3 intentos. Solicita uno nuevo.', true);
      return;
    }
    if (!verificacion?.activo || verificacion.expiraEn <= Date.now()) {
      notice('El código venció o no está activo. Solicita uno nuevo.', true);
      return;
    }
    if (practice) {
      if (codigoIngresado.replace(/[-\s]/g, '') !== codigoDemo) {
        const attempts = Number(verificacion.intentos || 0) + 1;
        verificacion.intentos = attempts;
        verificacion.intentosRestantes = Math.max(0, firmaMaxIntentos - attempts);
        verificacion.bloqueado = attempts >= firmaMaxIntentos;
        render();
        notice(verificacion.bloqueado
          ? 'Código incorrecto. Quedó bloqueado tras 3 intentos; solicita uno nuevo.'
          : 'Código incorrecto. ' + (verificacion.intentosRestantes === 1 ? 'Te queda 1 intento.' : 'Te quedan ' + verificacion.intentosRestantes + ' intentos.'), true);
        return;
      }
      const now = Date.now();
      const firmaDemo = {
        demo: true, imagen: signatureData, radicado: 'INS-DEMO-000001', firmadoEn: now,
        nombre: agreement.nombre, documento: agreement.documento, correo: agreement.correo, telefono: agreement.telefono,
        versionAcuerdo: ingresoVersionAcuerdo, canal: 'demo',
        solicitadoEn: verificacion.solicitadoEn, verificadoEn: now,
        hashAcuerdo: 'No aplica en demostración', hashFirma: 'No aplica en demostración', hashEvidencia: 'No aplica en demostración',
        ip: 'No aplica en demostración', dispositivo: 'Explorador · Datos ficticios', userAgent: 'Explorador',
        aceptaTerminos: true, aceptaFirmaElectronica: true,
      };
      record = {
        ...record, acuerdo: structuredClone(agreement), pre: structuredClone(diagnosis),
        acuerdoPaso: last, acuerdoFecha: now, acuerdoAvance: now, firma: firmaDemo,
        firmaEstado: 'firmado', radicadoFirma: firmaDemo.radicado,
      };
      complete = true;
      signatureData = ''; terminos = false; firmaElectronica = false; codigoIngresado = ''; codigoDemo = ''; verificacion = null;
      render(true);
      await samplePdf();
      notice('Acuerdo de demostración firmado. El PDF de ejemplo se descargó con la leyenda de datos ficticios.');
      return;
    }
    try {
      const result = await call('/firmar', putParams(), 'POST', {
        revision: record.revision, aceptaTerminos: true, aceptaFirmaElectronica: true,
        codigo: codigoIngresado.replace(/[-\s]/g, ''), firma: signatureData,
      });
      record = result;
      agreement = structuredClone(result.acuerdo);
      complete = true;
      signatureData = ''; terminos = false; firmaElectronica = false; codigoIngresado = ''; verificacion = null;
      render(true);
      saveFile(downloadPath(record.id, 'acuerdo', coach));
      notice('Acuerdo firmado electrónicamente. Radicado ' + (result.firma?.radicado || '') + '. El PDF firmado se descargó.');
      coachingShowConfirmToast({ title: 'Se envió con éxito', message: 'Tu acuerdo quedó firmado electrónicamente. Radicado ' + (result.firma?.radicado || '') + '.', variant: 'sent' });
    } catch (error) {
      try {
        const latest = await call('', { id: record.id });
        record = latest;
        agreement = structuredClone(latest.acuerdo);
        syncVerificacion(latest);
        if (latest.firmaEstado === 'firmado') {
          complete = true;
          signatureData = ''; terminos = false; firmaElectronica = false; codigoIngresado = ''; verificacion = null;
          render(true);
          saveFile(downloadPath(record.id, 'acuerdo', coach));
          notice('Acuerdo firmado electrónicamente. Radicado ' + (latest.firma?.radicado || '') + '.');
          coachingShowConfirmToast({ title: 'Se envió con éxito', message: 'Tu acuerdo quedó firmado electrónicamente. Radicado ' + (latest.firma?.radicado || '') + '.', variant: 'sent' });
          return;
        }
        render();
      } catch { /* conserva el estado local para reintentar */ }
      throw error;
    }
  }
  root.onclick = async event => {
    const control = event.target.closest('[data-ingreso]');
    if (!control || working || !root.contains(control)) return;
    if (control.tagName === 'A') return;
    collect();
    const key = control.dataset.ingreso;
    if (key === 'limpiar-firma') {
      pad?.clear();
      signatureData = '';
      notice('Firma borrada. Puedes dibujarla de nuevo.');
      return;
    }
    if (key === 'sesion') {
      if (agreement.agenda.length >= 50) return notice('La agenda admite hasta 50 sesiones.', true);
      const used = new Set(agreement.agenda.map(session => Number(session.numero)));
      let number = 1;
      while (used.has(number)) number++;
      agreement.agenda.push({ numero: String(number), fecha: '', inicio: '', fin: '', modalidad: agreement.modalidad || ingresoModalidades[0], estado: ingresoEstados[0] });
      render();
      root.querySelector('[name="sesion-fecha-' + (agreement.agenda.length - 1) + '"]').focus();
      return;
    }
    if (key === 'quitar') { agreement.agenda.splice(Number(control.dataset.row), 1); render(); return; }
    working = true;
    control.disabled = true;
    try {
      let next = step;
      if (key === 'etapa') next = Number(control.dataset.step);
      if (key === 'siguiente') next = Math.min(last, step + 1);
      if (key === 'anterior') next = Math.max(0, step - 1);
      if (key === 'etapa' && next === step) return;
      if (key === 'descargar-ejemplo') { await samplePdf(); return; }
      if (key === 'solicitar-codigo') { await solicitarCodigo(); return; }
      if (key === 'firmar') { await firmarAcuerdo(); return; }
      if (key === 'finalizar') {
        if (!practice && kind === 'acuerdo') { notice('El acuerdo se firma con el código de verificación y tu firma dibujada.', true); return; }
        if (kind === 'acuerdo' && !terminos) { notice('Confirma la aceptación para finalizar.', true); return; }
        await save(step, true);
        complete = true;
        render(true);
        if (practice) await samplePdf();
        else saveFile(downloadPath(record.id, kind, coach));
        notice('Documento finalizado. La descarga está disponible.');
        coachingShowConfirmToast({ title: 'Se envió con éxito', message: 'Tu documento fue finalizado y ya está disponible.', variant: 'sent' });
        return;
      }
      if (key === 'regresar' && complete) { onBack(record); return; }
      await save(next);
      if (key === 'regresar') { onBack(record); return; }
      if (next !== step) {
        terminos = false; firmaElectronica = false; codigoIngresado = ''; codigoDemo = '';
        syncVerificacion(record);
      }
      step = next;
      render(key !== 'guardar');
      if (key === 'guardar') {
        notice('Avance guardado.');
        coachingShowConfirmToast({ title: 'Guardado con éxito', message: 'Tu avance quedó guardado correctamente.' });
      }
    } catch (error) { notice(error.message || 'No pudimos guardar los cambios.', true); }
    finally { working = false; control.disabled = false; }
  };
  root.onsubmit = event => event.preventDefault();
  root.onchange = event => {
    const target = event.target;
    if (target?.name === 'aceptaTerminos') terminos = target.checked;
    else if (target?.name === 'aceptaFirmaElectronica') firmaElectronica = target.checked;
  };
  root.oninput = event => {
    const target = event.target;
    if (target?.name === 'codigo-firma') codigoIngresado = target.value;
  };
  render();
}

function mostrarSesionIngreso(root, record, { practice = false, onRestart } = {}) {
  const [inscripcion, pre, cierre] = avanceSesion(record);
  const onBack = next => mostrarSesionIngreso(root, next, { practice, onRestart });
  const firmado = record.firmaEstado === 'firmado' && record.firma;
  const firmaLinea = firmado
    ? '<p class="ingreso-firma-estado"><strong>Firmado electrónicamente</strong> · Radicado ' + html(record.firma.radicado) +
      ' · ' + date(record.firma.firmadoEn) + '</p>'
    : record.firmaEstado === 'invalidada'
      ? '<p class="ingreso-firma-estado"><strong>Firma invalidada.</strong> Revisa el acuerdo y firma de nuevo.</p>'
      : record.acuerdoFecha
        ? '<p class="ingreso-firma-estado"><strong>Firma pendiente.</strong> Tu coach debe habilitar de nuevo la firma electrónica.</p>'
        : '';
  const etiquetaAcuerdo = firmado ? 'Ver acuerdo firmado' : record.acuerdoFecha ? 'Ver inscripción y acuerdo' : 'Abrir inscripción y acuerdo';

  root.classList.add('ingreso-shell');
  root.onsubmit = null;
  root.onchange = null;
  root.oninput = null;
  root.innerHTML = logo() + '<h1 class="ingreso-title" tabindex="-1">Sesión de acercamiento</h1>' +
    (practice ? demoLabel : '') + '<p>' + html(record.acuerdo.nombre) + ' · Coach responsable: ' +
    html(record.acuerdo.coach) + '</p>' +
    '<p>Empieza por los datos y las expectativas. Después, abre el prediagnóstico para conversar con tu coach. ' +
    'Si deciden continuar, regresen al acuerdo para revisar la agenda, firmar y cerrar la sesión.</p>' +
    box('<h2 class="ingreso-subtitle">' + ingresoTitulos.acuerdo + '</h2><p>Inscripción inicial · ' +
      inscripcion + '<br>Acuerdo y cierre · ' + cierre + '</p>' + firmaLinea + '<div class="ingreso-actions">' +
      action('inscripcion', etiquetaAcuerdo, true) +
      (record.acuerdoFecha || firmado ? '' : action('cierre', 'Ir a agenda y acuerdo')) + '</div>') +
    box('<h2 class="ingreso-subtitle">' + ingresoTitulos.pre + '</h2><p>' + pre +
      ' · Tus respuestas y el PDF se guardan en el mismo expediente.</p><div class="ingreso-actions">' +
      action('pre', record.preFecha ? 'Ver prediagnóstico y PDF' : 'Abrir prediagnóstico', true) + '</div>') +
    (onRestart ? '<div class="ingreso-actions">' + action('reiniciar', 'Volver a la vista del coach') + '</div>' : '');
  root.onclick = event => {
    const key = event.target.closest('[data-ingreso]')?.dataset.ingreso;
    if (key === 'reiniciar') onRestart();
    if (!pasosSesion.includes(key)) return;
    const kind = key === 'pre' ? 'pre' : 'acuerdo';
    const initialStep = key === 'cierre' ? 2 : undefined;
    abrirFormularioIngreso(root, kind, { record, practice, onBack, initialStep });
  };
  root.querySelector('h1').focus();
}

export function abrirExploradorIngreso(root) {
  root.classList.add('ingreso-shell');
  const record = demoRecord();
  function inicioCoach() {
    root.onclick = null;
    root.onchange = null;
    root.oninput = null;
    root.innerHTML = logo() + '<h1 class="ingreso-title" tabindex="-1">Sesión de acercamiento</h1>' +
      demoLabel + formularioCoach(record);
    root.querySelector('h1').focus();
    root.onsubmit = event => {
      event.preventDefault();
      root.onsubmit = null;
      root.innerHTML = logo() + '<h1 class="ingreso-title" tabindex="-1">Expediente de ejemplo creado</h1>' +
        demoLabel + invitacionIngreso(record, true);
      root.querySelector('h1').focus();
      root.onclick = click => {
        if (click.target.closest('[data-ingreso]')?.dataset.ingreso !== 'simular') return;
        root.onclick = null;
        root.innerHTML = formularioAcceso(formatCode(record.codigo), record);
        root.onsubmit = submit => {
          submit.preventDefault();
          root.onsubmit = null;
          mostrarSesionIngreso(root, record, { practice: true, onRestart: inicioCoach });
        };
      };
    };
  }
  inicioCoach();
}

export async function abrirIngresoParticipante(root) {
  const reference = new URLSearchParams(location.hash.slice(1));
  const processId = reference.get('proceso');
  function access(message = '') {
    root.innerHTML = formularioAcceso(reference.get('codigo'), null, message);
    root.onsubmit = async event => {
      event.preventDefault();
      const button = event.submitter;
      button.disabled = true;
      try {
        const { id } = await call('/acceso', {}, 'POST', Object.fromEntries(new FormData(event.target)));
        history.replaceState(null, '', participantPath + '#proceso=' + id);
        mostrarSesionIngreso(root, await call('', { id }));
      } catch (error) { root.querySelector('[role="alert"]').textContent = error.message; }
      finally { button.disabled = false; }
    };
  }
  if (processId) {
    try { mostrarSesionIngreso(root, await call('', { id: processId })); }
    catch (error) { access(error.message); }
  } else {
    access();
  }
}

function telefonoWhatsApp(telefono) {
  let digits = String(telefono || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10 && digits.startsWith('3')) digits = '57' + digits;
  return digits;
}
function whatsappLink(record, code) {
  const phone = telefonoWhatsApp(record.acuerdo.telefono);
  if (!phone) return '';
  const text = 'Hola ' + (record.acuerdo.nombre || '') + ', tu código de verificación para firmar la Inscripción y acuerdo de Coaching de Vida es ' +
    code + '. Vence en 10 minutos y sirve una sola vez. — Paola Andrea Peña';
  return 'https://wa.me/' + phone + '?text=' + encodeURIComponent(text);
}
function mailtoLink(record, code) {
  const email = record.acuerdo.correo;
  if (!email) return '';
  const subject = 'Código de verificación para firmar tu Inscripción y acuerdo de Coaching de Vida';
  const body = 'Hola ' + (record.acuerdo.nombre || '') + ',\n\nTu código de verificación para firmar la Inscripción y acuerdo de Coaching de Vida es ' +
    code + '.\nVence en 10 minutos y sirve una sola vez.\n\nPaola Andrea Peña — Coaching';
  return 'mailto:' + email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
}

function firmaCoachMarkup(record) {
  const firma = record.firma;
  let contenido;
  if (firma) {
    contenido = '<p><strong>Estado:</strong> Firmado electrónicamente</p>' +
      firmaImagen(firma, 'Firma de ' + (firma.nombre || record.acuerdo.nombre)) +
      firmaResumen(firma, true) +
      '<div class="ingreso-actions">' + link(downloadPath(record.id, 'acuerdo', true), 'Descargar PDF firmado', true) +
      (!record.archivado ? action('invalidar', 'Invalidar firma y permitir nueva firma') : '') + '</div>' +
      '<p class="muted">Al invalidar, la firma actual quedará registrada como invalidada, se eliminará el PDF firmado y el coachee deberá firmar de nuevo desde su pantalla.</p>';
  } else if (record.firmaEstado === 'pendiente') {
    contenido = '<p><strong>Estado:</strong> Acuerdo registrado sin firma electrónica.</p>' +
      '<p>Este expediente quedó pendiente de firma (proceso anterior a la firma electrónica o firma no realizada). Puedes habilitar la firma para que el coachee firme desde su pantalla.</p>' +
      '<div class="ingreso-actions">' + link(downloadPath(record.id, 'acuerdo', true), 'Descargar PDF sin firma') +
      (!record.archivado ? action('invalidar', 'Habilitar firma electrónica', true) : '') + '</div>';
  } else if (record.firmaEstado === 'invalidada') {
    const inv = record.ultimaInvalidacion;
    contenido = '<p><strong>Estado:</strong> Firma invalidada.</p>' +
      (inv ? '<p>Radicado anterior: ' + html(inv.radicado) + ' · Firmado el ' + date(inv.firmadoEn) +
        ' · Invalidado el ' + date(inv.invalidadaEn) + '. Motivo: ' + html(inv.motivo || '—') + '.</p>' : '') +
      '<p class="muted">' + (record.archivado ? 'El expediente está archivado.' :
        'El coachee debe firmar de nuevo. Cuando llegue al paso de firma y solicite su código, aparecerá en esta pantalla.') + '</p>';
  } else {
    contenido = '<p><strong>Estado:</strong> Sin firmar.</p>' +
      '<p class="muted">El acuerdo aún no está firmado. Cuando el coachee llegue al paso de firma y solicite su código, aparecerá aquí para que puedas compartirlo por WhatsApp o correo.</p>';
  }
  const historial = record.firmaHistorial || [];
  if (historial.length > 1 || historial.some(item => item.estado === 'invalidado')) {
    contenido += '<details><summary>Historial de firmas (' + historial.length + ')</summary><ul>' +
      historial.map(item => '<li><strong>' + html(item.radicado) + '</strong> · ' +
        (item.estado === 'firmado' ? 'Vigente' : 'Invalidada') + ' · Firmada el ' + date(item.firmadoEn) +
        (item.invalidadaEn ? ' · Invalidada el ' + date(item.invalidadaEn) + (item.motivo ? ' · Motivo: ' + html(item.motivo) : '') : '') +
        '</li>').join('') + '</ul></details>';
  }
  return contenido;
}

function codigoCoachMarkup(record) {
  const pendiente = record.codigoPendiente;
  if (pendiente) {
    const code = pendiente.codigo;
    const codeFmt = String(code).replace(/(\d{3})(\d{3})/, '$1 $2');
    const wa = whatsappLink(record, code);
    const mail = mailtoLink(record, code);
    return '<p>El coachee solicitó un código de verificación. Compártelo por WhatsApp o correo usando el teléfono o el correo registrados en el acuerdo.</p>' +
      '<p class="ingreso-codigo" data-ingreso-codigo="' + html(code) + '"><strong>' + html(codeFmt) + '</strong></p>' +
      '<p class="muted">Vence en <span data-ingreso-cuenta-codigo>10:00</span> · Intentos fallidos: ' +
      Number(pendiente.intentos || 0) + ' de ' + firmaMaxIntentos + '.</p>' +
      '<p class="muted">Teléfono registrado: ' + html(record.acuerdo.telefono || '—') +
      ' · Correo registrado: ' + html(record.acuerdo.correo || '—') + '</p>' +
      '<div class="ingreso-actions">' + action('copiar-codigo-firma', 'Copiar código', true) +
      (wa ? '<a class="button" href="' + html(wa) + '" target="_blank" rel="noopener">Enviar por WhatsApp</a>' : '') +
      (mail ? '<a class="button" href="' + html(mail) + '">Enviar por correo</a>' : '') + '</div>';
  }
  if (record.codigoEstado === 'bloqueado') {
    return '<p>El último código quedó bloqueado tras 3 intentos fallidos.</p>' +
      '<p class="muted">Pídele al coachee que solicite uno nuevo desde su pantalla.</p>';
  }
  if (record.codigoEstado === 'vencido') {
    return '<p>El último código venció sin usarse.</p>' +
      '<p class="muted">Pídele al coachee que solicite uno nuevo desde su pantalla.</p>';
  }
  return '<p class="muted">Sin código activo. Cuando el coachee pulse «Solicitar código de verificación» en su pantalla, el código aparecerá aquí para que lo compartas por WhatsApp o correo.</p>';
}

export async function abrirCoachIngreso(root, kind, processId) {
  const params = { vista: 'coach' };
  const currentPath = coachPath + kinds[kind];
  root.classList.add('ingreso-shell');
  if (!processId) {
    const { procesos } = await call('', params);
    root.innerHTML = logo() + '<h1 class="ingreso-title">' + ingresoTitulos[kind] + '</h1>' +
      (kind === 'acuerdo' ? formularioCoach() :
        box('<p>El prediagnóstico se vincula al expediente que creaste en Inscripción y acuerdo.</p>' + link(coachPath + kinds.acuerdo, 'Ir a Inscripción y acuerdo'))) +
      box('<h2 class="ingreso-subtitle">Expedientes</h2>' + (procesos.length ? '<ul class="session-list">' + procesos.map(item =>
        '<li style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:.75rem;"><div><a href="' + currentPath + '&proceso=' + item.id + '"><strong>' + html(item.nombre) + '</strong></a><p class="muted">' +
        html(formatCode(item.codigo)) + ' · ' + date(item.creado) + ' · ' + (item.archivado ? 'Archivado' : estadoRegistro(item, kind)) +
        (item.radicadoFirma ? ' · ' + html(item.radicadoFirma) : '') +
        '</p></div><button type="button" class="button danger" data-ingreso-delete="' + html(item.id) + '" data-ingreso-delete-name="' + html(item.nombre) + '">Eliminar</button></li>').join('') + '</ul>' : '<p>Todavía no hay expedientes.</p>'));
    root.onclick = async event => {
      const del = event.target.closest('[data-ingreso-delete]');
      if (!del) return;
      const id = del.dataset.ingresoDelete;
      const name = del.dataset.ingresoDeleteName || 'Expediente';
      await coachingShowDeleteModal({
        title: 'Eliminar expediente definitivamente',
        entityLabel: name,
        warning: 'Se eliminarán el expediente, el prediagnóstico, el historial de agenda, la firma electrónica y sus documentos PDF de forma permanente.',
        hint: 'Si prefieres conservar el historial sin borrarlo, abre el expediente y usa «Archivar expediente».',
        expectedText: 'ELIMINAR',
        confirmLabel: 'Eliminar expediente',
        onConfirm: async confirm => {
          await call('/coach', { vista: 'coach', id }, 'POST', { id, accion: 'eliminar', confirm });
          coachingShowConfirmToast({ title: 'Sesión eliminada con éxito', message: 'Se eliminó el expediente de «' + name + '».' });
          await abrirCoachIngreso(root, kind, null);
        },
      });
    };
    root.onsubmit = async event => {
      event.preventDefault();
      const button = event.submitter;
      button.disabled = true;
      try {
        const result = await call('', params, 'POST', Object.fromEntries(new FormData(event.target)));
        location.assign(currentPath + '&proceso=' + result.id + (result.existente ? '&existente=1' : ''));
      } catch (error) { root.querySelector('[role="alert"]').textContent = error.message; button.disabled = false; }
    };
    return;
  }
  params.id = processId;
  let coachCuenta = null;

  function agendaHistorial(record) {
    if (!record.agendaHistorial.length) return '';
    return '<details><summary>Historial de la agenda</summary><ul>' + record.agendaHistorial.map(change =>
      '<li><strong>' + date(change.fecha) + '</strong><ul>' +
      (change.agenda.length ? change.agenda.map(s => '<li>' + html('Sesión ' + s.numero + ' · ' + s.fecha + ' · ' +
        s.inicio + ' a ' + s.fin + ' · ' + s.modalidad + ' · ' + s.estado) + '</li>').join('') : '<li>Agenda vacía</li>') +
      '</ul></li>').join('') + '</ul></details>';
  }
  const open = async () => show(await call('', params));
  function show(record) {
    if (coachCuenta) { clearInterval(coachCuenta); coachCuenta = null; }
    root.onsubmit = null;
    root.onchange = null;
    root.oninput = null;
    const expanded = [...root.querySelectorAll('details[open]')].map(details => details.querySelector('summary')?.textContent);
    const switchKind = kind === 'acuerdo' ? 'pre' : 'acuerdo';
    const household = metadata(record, kind) + '<p>Creado el ' + date(record.creado) + ' · Estado: ' +
      (record.archivado ? 'Archivado' : estadoRegistro(record, kind)) + '</p>';
    const accepted = new URLSearchParams(location.search).has('existente') ?
      '<p role="status">Ya existía un expediente con ese correo. Se abrió el mismo registro.</p>' : '';
    const tools = '<div class="ingreso-actions">' + link(currentPath, 'Volver a expedientes') +
      link(coachPath + kinds[switchKind] + '&proceso=' + processId, 'Abrir ' + ingresoTitulos[switchKind]) + '</div>';
    const history = kind === 'acuerdo' ? agendaHistorial(record) : '';
    const update = kind === 'acuerdo' && !record.acuerdoFecha && !record.archivado ? action('editar', 'Editar inscripción y acuerdo', true) : '';
    let approval = '';
    if (kind === 'acuerdo') {
      if (record.firmaEstado === 'firmado' && record.firma) {
        approval = '<p>Acuerdo firmado electrónicamente el ' + date(record.firma.firmadoEn) + ' · Radicado ' +
          html(record.firma.radicado) + '.</p>' +
          (record.aprobacion ? '<p>Aprobación del coach registrada el ' + date(record.aprobacion) + '.</p>' :
            record.archivado ? '' : action('aprobar', 'Registrar aprobación del coach'));
      } else if (record.acuerdoFecha) {
        approval = '<p>Acuerdo registrado el ' + date(record.acuerdoFecha) + ' sin firma electrónica.</p>' +
          (record.aprobacion ? '<p>Aprobación del coach registrada el ' + date(record.aprobacion) + '.</p>' :
            record.archivado ? '' : action('aprobar', 'Registrar aprobación del coach'));
      }
    }
    const descargaAvance = kind === 'pre' && record[kind + 'Fecha']
      ? link(downloadPath(record.id, kind, true), 'Descargar PDF', true) : '';
    const firmaBox = kind === 'acuerdo' ? box('<h2 class="ingreso-subtitle">Firma electrónica</h2>' + firmaCoachMarkup(record)) : '';
    const codigoBox = kind === 'acuerdo' && record.firmaEstado !== 'firmado' && !record.acuerdoFecha
      ? box('<h2 class="ingreso-subtitle">Código de verificación</h2>' + codigoCoachMarkup(record)) : '';
    root.innerHTML = logo() + '<h1 class="ingreso-title">' + ingresoTitulos[kind] + '</h1>' + household + accepted + tools +
      (!record.archivado ? invitacionIngreso(record, false) : '') +
      box('<h2 class="ingreso-subtitle">Avance de la sesión de acercamiento</h2>' + progresoSesion(record) +
        '<p>Inscripción y acuerdo · ' + estadoRegistro(record, 'acuerdo') +
        '<br>Prediagnóstico individual · ' + state(record, 'pre') + '</p>' +
        '<div class="ingreso-actions">' + update + descargaAvance + '</div>' +
        approval + history + '<details><summary>Consultar ' + (record[kind + 'Fecha'] ? 'documento' : 'respuestas en curso') +
        '</summary>' + review(kind, record.acuerdo, record.pre) + '</details>') +
      firmaBox + codigoBox +
      '<div class="ingreso-actions">' + (!record.archivado ? action('actualizar', 'Actualizar el avance') +
        action('archivar', 'Archivar expediente') : '') +
        '<button type="button" class="button danger" data-ingreso="eliminar">Eliminar expediente</button></div><p class="ingreso-status" role="status"></p>';
    for (const details of root.querySelectorAll('details')) {
      details.open = expanded.includes(details.querySelector('summary')?.textContent);
    }
    if (record.codigoPendiente) {
      const cuenta = root.querySelector('[data-ingreso-cuenta-codigo]');
      const expira = record.codigoPendiente.expiraEn;
      const actualizarCuenta = () => {
        if (!cuenta || !root.contains(cuenta)) { clearInterval(coachCuenta); coachCuenta = null; return; }
        const ms = expira - Date.now();
        if (ms <= 0) { cuenta.textContent = 'código vencido'; return; }
        const total = Math.ceil(ms / 1000);
        cuenta.textContent = Math.floor(total / 60) + ':' + String(total % 60).padStart(2, '0');
      };
      actualizarCuenta();
      coachCuenta = setInterval(actualizarCuenta, 1000);
    }
    const snapshot = value => JSON.stringify([
      value.revision, value.aprobacion, value.firmaEstado, value.radicadoFirma, value.codigoPendiente || null,
      value.codigoEstado || '', value.ultimaInvalidacion || null, value.firma?.radicado || ''
    ]);
    const revision = snapshot(record);
    const pausado = () => document.hidden || root.querySelector('.ingreso-invites')?.contains(document.activeElement);
    const sync = async () => {
      try {
        const latest = await call('', params);
        if (root.dataset.ingresoPolling === timer && snapshot(latest) !== revision) {
          clearTimeout(Number(timer));
          show(latest);
        } else if (root.dataset.ingresoPolling === timer) {
          clearTimeout(Number(timer));
          root.dataset.ingresoPolling = '';
          startPoll();
        }
      } catch { if (root.dataset.ingresoPolling === timer) startPoll(); }
    };
    function startPoll() { root.dataset.ingresoPolling = timer = String(setTimeout(async () => {
      if (root.dataset.ingresoPolling !== timer) return;
      if (pausado()) { startPoll(); return; }
      await sync();
    }, 6000)); }
    let timer = '';
    if (!record.archivado) startPoll();
    root.onclick = async event => {
      const control = event.target.closest('[data-ingreso]');
      if (!control) return;
      if (control.tagName === 'A') return;
      const key = control.dataset.ingreso;
      if (key === 'editar') {
        root.dataset.ingresoPolling = '';
        abrirFormularioIngreso(root, kind, { record, coach: true, onBack: () => open().catch(() => location.reload()) });
        return;
      }
      if (key === 'eliminar') {
        await coachingShowDeleteModal({
          title: 'Eliminar expediente definitivamente',
          entityLabel: record.acuerdo?.nombre || 'Expediente',
          warning: 'Se eliminarán el expediente, el prediagnóstico, el historial de agenda, la firma electrónica y sus documentos PDF de forma permanente.',
          hint: 'Si prefieres conservarlo sin borrarlo, usa «Archivar expediente».',
          expectedText: 'ELIMINAR',
          confirmLabel: 'Eliminar expediente',
          onConfirm: async confirm => {
            root.dataset.ingresoPolling = '';
            await call('/coach', params, 'POST', { id: processId, accion: 'eliminar', confirm });
            coachingShowConfirmToast({ title: 'Sesión eliminada con éxito', message: 'Expediente eliminado.' });
            location.assign(currentPath);
          },
        });
        return;
      }
      if (key === 'copiar-codigo-firma') {
        const value = record.codigoPendiente?.codigo || root.querySelector('[data-ingreso-codigo]')?.dataset.ingresoCodigo || '';
        const status = root.querySelector('.ingreso-status');
        if (!value) return;
        try { await navigator.clipboard.writeText(value); status.textContent = 'Código copiado.'; }
        catch { status.textContent = 'Código: ' + value; }
        return;
      }
      control.disabled = true;
      const status = root.querySelector('.ingreso-status');
      try {
        if (key === 'copiar' || key === 'copiar-codigo') {
          const label = key === 'copiar' ? 'Enlace' : 'Código';
          const input = root.querySelector('[name="' + (key === 'copiar' ? 'enlace' : 'codigo') + '"]');
          try { await navigator.clipboard.writeText(input.value); status.textContent = label + ' copiado.'; }
          catch { input.select(); status.textContent = label + ' seleccionado. Puedes copiarlo.'; }
          return;
        }
        if (key === 'archivar' && !confirm('¿Archivar este expediente? Se cerrará el acceso del coachee y podrás consultar sus documentos desde el panel.')) return;
        if (key === 'renovar' && !confirm('¿Habilitar el ingreso desde otro dispositivo? El acceso anterior se cerrará y el código podrá usarse de nuevo.')) return;
        let body = { accion: key };
        if (key === 'invalidar') {
          const firmado = Boolean(record.firma);
          const mensaje = firmado
            ? '¿Invalidar la firma ' + record.firma.radicado + '? La firma quedará registrada como invalidada, se eliminará el PDF firmado y el coachee deberá firmar de nuevo desde su pantalla.'
            : '¿Habilitar la firma electrónica? El acuerdo se reabrirá en el paso de firma y el coachee deberá firmar desde su pantalla.';
          if (!confirm(mensaje)) return;
          let motivo = '';
          if (firmado) {
            motivo = prompt('Motivo de la invalidación (opcional):', 'Corrección solicitada por el coach');
            if (motivo === null) return;
          }
          body = { accion: 'invalidar', motivo };
        }
        root.dataset.ingresoPolling = '';
        if (key !== 'actualizar') await call('/coach', params, 'POST', body);
        await open();
      } catch (error) { status.textContent = error.message; status.classList.add('inline-error'); }
      finally { control.disabled = false; }
    };
  }
  await open();
}
