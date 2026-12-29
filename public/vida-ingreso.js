import {
  ingresoAcuerdoVacio, ingresoAprendizaje, ingresoClausulas, ingresoCondicionesCampos, ingresoEstados, ingresoExpectativas,
  ingresoFecha, ingresoInscripcionLista, ingresoLogo, ingresoMarca, ingresoModalidades, ingresoNombrePdf, ingresoOpciones, ingresoPdfFilas, ingresoPreVacio,
  ingresoPreguntaAprendizaje, ingresoPreguntas, ingresoTextoAceptacion, ingresoTipos, ingresoTitulos,
} from './vida-ingreso-model.js';
import { construirPdfIngreso } from './vida-ingreso-pdf.js';
import { lifeToolRequest } from './vida-panel.js';
import { coachingShowConfirmToast, coachingShowDeleteModal } from './coaching-ui.js';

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
    'Lee los compromisos y revisa las condiciones del proceso.', 'Revisa el documento completo antes de finalizar.'],
  pre: ['Piensa en tu situación actual y responde según tu experiencia.', 'Revisa tu disposición frente a los compromisos del proceso.',
    'Piensa en el tiempo y los recursos disponibles y en cómo prefieres aprender.', 'Revisa tus respuestas. Puedes retroceder para corregirlas.'],
};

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
function avanceSesion(record) {
  const listo = record.acuerdoFecha || (record.acuerdoAvance && ingresoInscripcionLista(record.acuerdo));
  return [
    listo ? 'Completa' : record.acuerdoAvance ? 'En curso' : 'Pendiente',
    record.preFecha ? 'Finalizado' : record.preAvance ? 'En curso' : 'Pendiente',
    record.acuerdoFecha ? 'Finalizado' : record.acuerdoAvance && record.acuerdoPaso >= 2 ? 'Borrador' : 'Por revisar al cierre',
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
  (record[kind + 'Fecha'] ? ' &nbsp;|&nbsp; ' + date(record[kind + 'Fecha']) : '') + '</p>';

function saveFile(url) {
  const a = document.createElement('a');
  a.href = url;
  a.download = '';
  document.body.append(a);
  a.click();
  a.remove();
}

function fieldAgreement(step, value, editableCoach, practice) {
  if (step === 0) return fields([
    field('Fecha de inscripción', input('fecha', value.fecha, 0, 'date', 'required')),
    field('Tipo de coaching', select('tipo', value.tipo, ingresoTipos)),
    field('Modalidad', select('modalidad', value.modalidad, ingresoModalidades)),
    field('Coach responsable', input('coach', value.coach, 100, 'text', editableCoach || practice ? 'required' : 'readonly')),
    field('Nombre completo', input('nombre', value.nombre, 100, 'text', 'required autocomplete="name"')),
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
    ciudad: 'Bogotá', telefono: '300 000 0000', modalidad: 'Virtual', numero: '4',
    expectativas: ['Quiero organizar mis prioridades.', 'Deseo definir límites entre mi trabajo y mi vida personal.', 'Quiero sostener una rutina semanal.'],
    agenda: [{ numero: '1', fecha: '2026-12-18', inicio: '10:00', fin: '11:00', modalidad: 'Virtual', estado: 'Programada' }],
    objetivo: 'Definir una rutina semanal.', frecuencia: 'Una sesión semanal de 60 minutos.' };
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
  let accepted = false;
  let working = false;
  let complete = Boolean(record[kind + 'Fecha']);
  const putParams = () => ({ id: record.id, tipo: kind, ...(coach ? { vista: 'coach' } : {}) });
  const alert = () => root.querySelector('[role="status"]');
  function notice(message, error = false) {
    alert().textContent = message;
    alert().classList.toggle('inline-error', error);
  }
  function formMarkup() {
    const closing = step === last;
    const stage = closing ? review(kind, agreement, diagnosis) : kind === 'acuerdo'
      ? fieldAgreement(step, agreement, coach, practice) : fieldPre(step, diagnosis);
    return '<p class="muted">Etapa ' + (step + 1) + ' de ' + (last + 1) + '</p>' +
      '<progress class="ingreso-progress" aria-label="Avance" value="' + (step + 1) + '" max="' + (last + 1) + '"></progress>' +
      '<nav class="ingreso-stages" aria-label="Etapas">' + stages[kind].slice(0, last + 1).map((label, index) =>
        action('etapa', label, false, ' data-step="' + index + '"' + (index === step ? ' aria-current="step"' : ''))).join('') + '</nav>' +
      box('<h2 class="ingreso-subtitle" tabindex="-1">' + stages[kind][step] + '</h2><p>' + hints[kind][step] + '</p>' +
        '<form data-ingreso-form>' + stage +
        (closing && kind === 'acuerdo' && !coach ? '<label class="ingreso-accept"><input type="checkbox" name="acepta"' +
          (accepted ? ' checked' : '') + '><span>' + ingresoTextoAceptacion + ' La firma queda pendiente.</span></label>' : '') + '</form>') +
      '<div class="ingreso-actions ingreso-primary-actions">' + (step > 0 ? action('anterior', 'Atrás') : '') +
      (!practice ? action('guardar', 'Guardar avance') : '') +
      (closing ? (coach ? '' : action('finalizar', 'Finalizar y descargar PDF', true)) : action('siguiente', 'Continuar', true)) + '</div>';
  }
  function render(focus = false) {
    root.classList.add('ingreso-shell');
    root.innerHTML = logo() + '<h1 class="ingreso-title" tabindex="-1">' + ingresoTitulos[kind] + '</h1>' +
      (practice ? demoLabel : '') + metadata(record, kind) +
      (complete ? box('<h2 class="ingreso-subtitle" tabindex="-1">Documento finalizado</h2><p>' +
        (kind === 'acuerdo' ? 'Aceptación registrada. La firma queda pendiente.' : 'Revisa estas respuestas con tu coach.') +
        '</p><div class="ingreso-actions">' +
        (practice ? action('descargar-ejemplo', 'Descargar PDF de ejemplo', true) :
          link(downloadPath(record.id, kind, coach), 'Descargar PDF', true)) +
        '</div>' + review(kind, agreement, diagnosis)) : formMarkup()) +
      '<p class="ingreso-status" role="status"></p>' + (onBack ? '<div class="ingreso-actions">' +
        action('regresar', complete ? 'Volver a la sesión de acercamiento' : 'Guardar y volver a la sesión de acercamiento') + '</div>' : '');
    if (focus) root.querySelector('.ingreso-subtitle')?.focus();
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
    if (step === last && kind === 'acuerdo' && !coach) accepted = data.has('acepta');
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
      revision: record.revision, paso: nextStep, payload: kind === 'acuerdo' ? agreement : diagnosis, acepta: accepted,
    });
  }
  async function samplePdf() {
    await import('/jspdf.js');
    construirPdfIngreso(globalThis.jspdf.jsPDF, kind, {
      acuerdo: agreement, pre: diagnosis, codigo: record.codigo, fecha: record[kind + 'Fecha'] || Date.now(), muestra: true,
    }).save(ingresoNombrePdf(kind));
  }
  root.onclick = async event => {
    const control = event.target.closest('[data-ingreso]');
    if (!control || working || !root.contains(control)) return;
    collect();
    const key = control.dataset.ingreso;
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
      if (key === 'descargar-ejemplo') { await samplePdf(); return; }
      if (key === 'finalizar') {
        if (!practice && kind === 'acuerdo' && !accepted) { notice('Confirma la aceptación para finalizar.', true); return; }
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
      if (next !== step) accepted = false;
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
  render();
}

function mostrarSesionIngreso(root, record, { practice = false, onRestart } = {}) {
  const [inscripcion, pre, cierre] = avanceSesion(record);
  const onBack = next => mostrarSesionIngreso(root, next, { practice, onRestart });

  root.classList.add('ingreso-shell');
  root.onsubmit = null;
  root.innerHTML = logo() + '<h1 class="ingreso-title" tabindex="-1">Sesión de acercamiento</h1>' +
    (practice ? demoLabel : '') + '<p>' + html(record.acuerdo.nombre) + ' · Coach responsable: ' +
    html(record.acuerdo.coach) + '</p>' +
    '<p>Empieza por los datos y las expectativas. Después, abre el prediagnóstico para conversar con tu coach. ' +
    'Si deciden continuar, regresen al acuerdo para revisar la agenda y cerrar la sesión.</p>' +
    box('<h2 class="ingreso-subtitle">' + ingresoTitulos.acuerdo + '</h2><p>Inscripción inicial · ' +
      inscripcion + '<br>Acuerdo y cierre · ' + cierre + '</p><div class="ingreso-actions">' +
      action('inscripcion', record.acuerdoFecha ? 'Ver inscripción y acuerdo' : 'Abrir inscripción y acuerdo', true) +
      (record.acuerdoFecha ? '' : action('cierre', 'Ir a agenda y acuerdo')) + '</div>') +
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
        html(formatCode(item.codigo)) + ' · ' + date(item.creado) + ' · ' + (item.archivado ? 'Archivado' : state(item, kind)) +
        '</p></div><button type="button" class="button danger" data-ingreso-delete="' + html(item.id) + '" data-ingreso-delete-name="' + html(item.nombre) + '">Eliminar</button></li>').join('') + '</ul>' : '<p>Todavía no hay expedientes.</p>'));
    root.onclick = async event => {
      const del = event.target.closest('[data-ingreso-delete]');
      if (!del) return;
      const id = del.dataset.ingresoDelete;
      const name = del.dataset.ingresoDeleteName || 'Expediente';
      await coachingShowDeleteModal({
        title: 'Eliminar expediente definitivamente',
        entityLabel: name,
        warning: 'Se eliminarán el expediente, el prediagnóstico, el historial de agenda y sus documentos PDF de forma permanente.',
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
    root.onsubmit = null;
    const expanded = [...root.querySelectorAll('details[open]')].map(details => details.querySelector('summary')?.textContent);
    const switchKind = kind === 'acuerdo' ? 'pre' : 'acuerdo';
    const household = metadata(record, kind) + '<p>Creado el ' + date(record.creado) + ' · Estado: ' +
      (record.archivado ? 'Archivado' : state(record, kind)) + '</p>';
    const accepted = new URLSearchParams(location.search).has('existente') ?
      '<p role="status">Ya existía un expediente con ese correo. Se abrió el mismo registro.</p>' : '';
    const tools = '<div class="ingreso-actions">' + link(currentPath, 'Volver a expedientes') +
      link(coachPath + kinds[switchKind] + '&proceso=' + processId, 'Abrir ' + ingresoTitulos[switchKind]) + '</div>';
    const history = kind === 'acuerdo' ? agendaHistorial(record) : '';
    const update = kind === 'acuerdo' && !record.acuerdoFecha && !record.archivado ? action('editar', 'Editar inscripción y acuerdo', true) : '';
    const approval = kind === 'acuerdo' && record.acuerdoFecha ?
      '<p>Aceptación registrada el ' + date(record.acuerdoFecha) + '. Firma del coachee pendiente.</p>' +
      (record.aprobacion ? '<p>Aprobación del coach registrada el ' + date(record.aprobacion) + '.</p>' :
        record.archivado ? '' : action('aprobar', 'Registrar aprobación del coach')) : '';
    root.innerHTML = logo() + '<h1 class="ingreso-title">' + ingresoTitulos[kind] + '</h1>' + household + accepted + tools +
      (!record.archivado ? invitacionIngreso(record, false) : '') +
      box('<h2 class="ingreso-subtitle">Avance de la sesión de acercamiento</h2>' + progresoSesion(record) +
        '<p>Inscripción y acuerdo · ' + state(record, 'acuerdo') +
        '<br>Prediagnóstico individual · ' + state(record, 'pre') + '</p>' +
        '<div class="ingreso-actions">' + update +
        (record[kind + 'Fecha'] ? link(downloadPath(record.id, kind, true), 'Descargar PDF', true) : '') + '</div>' +
        approval + history + '<details><summary>Consultar ' + (record[kind + 'Fecha'] ? 'documento' : 'respuestas en curso') +
        '</summary>' + review(kind, record.acuerdo, record.pre) + '</details>') +
      '<div class="ingreso-actions">' + (!record.archivado ? action('actualizar', 'Actualizar el avance') +
        action('archivar', 'Archivar expediente') : '') +
        '<button type="button" class="button danger" data-ingreso="eliminar">Eliminar expediente</button></div><p class="ingreso-status" role="status"></p>';
    for (const details of root.querySelectorAll('details')) {
      details.open = expanded.includes(details.querySelector('summary')?.textContent);
    }
    const revision = record.revision;
    const pausado = () => document.hidden || root.querySelector('.ingreso-invites')?.contains(document.activeElement);
    const sync = async () => {
      try {
        const latest = await call('', params);
        if (root.dataset.ingresoPolling === timer && (latest.revision !== revision || latest.aprobacion !== record.aprobacion)) {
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
          warning: 'Se eliminarán el expediente, el prediagnóstico, el historial de agenda y sus documentos PDF de forma permanente.',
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
        root.dataset.ingresoPolling = '';
        if (key !== 'actualizar') await call('/coach', params, 'POST', { accion: key });
        await open();
      } catch (error) { status.textContent = error.message; status.classList.add('inline-error'); }
      finally { control.disabled = false; }
    };
  }
  await open();
}
