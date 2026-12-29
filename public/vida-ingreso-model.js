export const ingresoTitulos = {
  acuerdo: 'Inscripción y acuerdo de Coaching de Vida',
  pre: 'Prediagnóstico individual — Coaching de Vida',
};
export const ingresoMarca = 'Paola Andrea Peña — Coaching';
export const ingresoVersionAcuerdo = '2026.12';
export const ingresoTextoFirmaElectronica = 'Acepto firmar electrónicamente este documento y que mi firma dibujada, junto con la evidencia de verificación, conste como mi firma en este acuerdo.';
export const ingresoLogo = [
  { color: '#b39154', line: true, paths: [[26, 50, 23, 31, 18, 23, 11, 13], [26, 50, 29, 31, 35, 20, 44, 10]] },
  { color: '#155244', paths: [[24, 31, 8, 29, 4, 17, 5, 5], [5, 5, 18, 8, 24, 16, 24, 31]] },
  { color: '#b38a47', paths: [[29, 27, 29, 12, 37, 4, 48, 2], [48, 2, 47, 16, 41, 24, 29, 27]] },
];
export const ingresoModalidades = ['Virtual', 'Presencial', 'Híbrida'];
export const ingresoTipos = ['Coaching de Vida', 'Coaching Ejecutivo', 'Coaching de Vida y Ejecutivo'];
export const ingresoEstados = ['Programada', 'Realizada', 'Reprogramada', 'Cancelada'];
export const ingresoAprendizaje = ['Individual', 'Grupal', 'Indiferente'];
export const ingresoOpciones = ['Sí', 'No', 'No sé'];
export const ingresoExpectativas = [
  '¿Qué te motivó a iniciar un proceso de coaching?',
  '¿Qué te gustaría trabajar o transformar?',
  '¿Qué esperas lograr con este acompañamiento?',
];
export const ingresoPreguntas = [
  '¿Notas una diferencia entre tu situación actual y la que deseas?',
  '¿Crees que el acompañamiento de otra persona podría ayudarte a hacer cambios en tu vida?',
  '¿Tienes claro qué podrías trabajar o lograr en un proceso de coaching?',
  '¿Estás en disposición de asumir y sostener compromisos contigo?',
  '¿Estás en disposición de usar tecnología si el proceso lo requiere?',
  '¿Tienes paciencia para avanzar aunque los resultados tarden en aparecer?',
  '¿Estás en disposición de dedicar el esfuerzo que requiere tu objetivo?',
  '¿Te sientes en disposición de hablar con honestidad sobre lo que piensas, sientes y haces?',
  '¿Sueles compartir con otras personas lo que aprendes?',
  '¿Estás en disposición de revisar tus hábitos y cambiar los que ya no te ayudan?',
  '¿Consideras que dedicar tiempo y recursos al coaching puede aportarte valor?',
  '¿Estás en disposición de invertir recursos en tu desarrollo personal o profesional, si corresponde?',
  '¿Tienes una idea clara de cómo te gustaría estar en cinco años?',
  '¿Cuentas con tiempo para participar en las sesiones y practicar entre ellas?',
];
export const ingresoPreguntaAprendizaje = '¿En qué formato te resulta más fácil aprender?';
export const ingresoTextoAceptacion = 'Leí la inscripción y el acuerdo, comprendí su alcance y registro mi aceptación.';
export const ingresoClausulas = [
  ['Objetivo y alcance', 'El acompañamiento se orienta al objetivo que la persona acuerde con su coach y se revisa de manera conjunta durante las sesiones.'],
  ['Naturaleza del coaching', 'El coaching facilita la reflexión y la toma de decisiones. No reemplaza la atención psicológica, médica ni terapéutica.'],
  ['Compromisos', 'El coach acompaña con preparación, respeto y confidencialidad. El coachee participa voluntariamente, comunica sus necesidades y revisa los compromisos que decida asumir.'],
  ['Confidencialidad', 'El contenido de las conversaciones se maneja de forma privada, dentro de los límites informados y aplicables. Cualquier comunicación a terceros se acuerda con el coachee, salvo deber legal de informar.'],
  ['Decisiones personales', 'El coachee decide qué acciones tomar y asume la responsabilidad de sus decisiones.'],
  ['Sesiones', 'Las partes acuerdan el número de sesiones, su frecuencia, duración y modalidad, según la agenda y las condiciones de este documento.'],
  ['Cambios y cierre', 'Si una parte necesita reprogramar, cancelar o finalizar el acompañamiento, informa a la otra y aplica las condiciones pactadas abajo.'],
  ['Honorarios', 'Cuando corresponda un cobro, su valor y las condiciones de pago quedan en las condiciones del proceso.'],
  ['Datos personales', 'Los datos se utilizan para gestionar el proceso, coordinar las sesiones y guardar los documentos. Consulta la política de privacidad indicada en las condiciones del proceso y contacta al coach para consultar cómo ejercer tus derechos sobre los datos.'],
  ['Conflictos de intereses', 'El coach comunica los conflictos que puedan afectar el acompañamiento. Ambas partes acuerdan cómo proceder o cerrar el proceso.'],
  ['Consentimiento informado', 'La participación es voluntaria. El coachee puede aclarar dudas antes de dejar constancia de que revisó y aceptó el acuerdo.'],
  ['Firma electrónica', 'Las partes aceptan suscribir este acuerdo mediante firma electrónica simple. La firma se registra con la aceptación expresa de estos términos, un código de verificación de un solo uso y la evidencia técnica de fecha, hora, dispositivo y huella del documento.'],
];
export const ingresoCondicionesCampos = [
  ['objetivo', 'Objetivo específico del proceso', 900],
  ['frecuencia', 'Frecuencia y duración de las sesiones', 240],
  ['reprogramacion', 'Condiciones de reprogramación, cancelación y cierre', 800],
  ['honorarios', 'Honorarios y condiciones de pago (si aplica)', 500],
  ['privacidad', 'Enlace a la política de privacidad (si está disponible)', 350],
];
export const ingresoFecha = date => new Intl.DateTimeFormat('es-CO', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Bogota',
}).format(date);
export const ingresoHoy = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Bogota' }).format(new Date());
export const ingresoAcuerdoVacio = (name = '', email = '') => ({
  fecha: ingresoHoy(), tipo: ingresoTipos[0], modalidad: '', coach: 'Paola Andrea Peña',
  nombre: name, documento: '', correo: email, telefono: '', ciudad: '', organizacion: '',
  expectativas: ['', '', ''], agenda: [], numero: '',
  objetivo: '', frecuencia: '', reprogramacion: '', honorarios: '', privacidad: '',
});
export const ingresoInscripcionLista = acuerdo =>
  ['fecha', 'tipo', 'modalidad', 'coach', 'nombre', 'documento', 'correo', 'telefono', 'ciudad']
    .every(key => Boolean(acuerdo[key]?.trim())) && acuerdo.expectativas.every(value => Boolean(value.trim()));
export const ingresoFirmaMetodo = canal => canal === 'correo'
  ? 'Código de verificación de 6 dígitos enviado por correo electrónico'
  : canal === 'demo'
    ? 'Demostración (datos ficticios)'
    : 'Código de verificación de 6 dígitos entregado por el coach';

export const ingresoPreVacio = () => ({ respuestas: Array(ingresoPreguntas.length).fill(''), aprendizaje: '' });
export const ingresoNombrePdf = tipo => tipo === 'acuerdo' ? 'Inscripcion-y-acuerdo.pdf' : 'Prediagnostico-individual.pdf';

export function ingresoPdfFilas(tipo, acuerdo, pre) {
  if (tipo === 'pre') return [
    ['Respuestas', ...ingresoPreguntas.map((pregunta, index) => [pregunta, pre.respuestas[index]]),
      [ingresoPreguntaAprendizaje, pre.aprendizaje]],
  ];
  return [
    ['Proceso y datos del coachee', ['Fecha de inscripción', acuerdo.fecha], ['Tipo de coaching', acuerdo.tipo],
      ['Modalidad', acuerdo.modalidad], ['Documento de identidad', acuerdo.documento], ['Correo', acuerdo.correo],
      ['Teléfono', acuerdo.telefono], ['Ciudad', acuerdo.ciudad], ['Organización (si aplica)', acuerdo.organizacion]],
    ['Expectativas iniciales', ...ingresoExpectativas.map((pregunta, index) => [pregunta, acuerdo.expectativas[index]])],
    ['Agenda', ['Número de sesiones acordadas', acuerdo.numero], ...acuerdo.agenda.map(s => [
      'Sesión ' + s.numero, [s.fecha, s.inicio && s.fin ? s.inicio + ' a ' + s.fin : '', s.modalidad, s.estado].filter(Boolean).join(' · '),
    ])],
    ['Acuerdo de coaching', ...ingresoClausulas, ...ingresoCondicionesCampos.map(([key, label]) => [label, acuerdo[key]])],
  ];
}
