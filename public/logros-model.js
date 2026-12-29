// Modelo compartido de Logros v124 (marca, Saboteadores, 5 Poderes del Sabio,
// Juego de los Cinco Superpoderes, sincronización y cálculo de Rueda Comparativa Antes vs. Después).

export const logrosBrandTitle = 'Paola Andrea Peña';
export const logrosBrandSubtitle = 'COACHING & DESARROLLO HUMANO';
export const logrosBrandLogo = [
  { color: '#b39154', line: true, paths: [[26, 50, 23, 31, 18, 23, 11, 13], [26, 50, 29, 31, 35, 20, 44, 10]] },
  { color: '#155244', paths: [[24, 31, 8, 29, 4, 17, 5, 5], [5, 5, 18, 8, 24, 16, 24, 31]] },
  { color: '#b38a47', paths: [[29, 27, 29, 12, 37, 4, 48, 2], [48, 2, 47, 16, 41, 24, 29, 27]] },
];

export const logrosDefaultWheelFactors = [
  'Comunicación y resolución de conflictos',
  'Trabajo en equipo',
  'Liderazgo',
  'Organización y proyección',
  'Manejo del tiempo',
  'Confianza',
  'Propósito',
  'Positividad',
];

export const logrosCriticAreas = [
  ['self', 'Hacia mí mismo (autocrítica, duda o culpa)'],
  ['others', 'Hacia otros (juicios sobre el equipo o sus formas)'],
  ['circumstances', 'Hacia las circunstancias (queja, bloqueo o pesimismo)'],
];

export const logrosSaboteurs = [
  { id: 'insistente', name: 'El Insistente', tagline: 'Perfeccionismo y necesidad de orden extremo', teamSign: 'Postergar entregas o reportes por sentir que todavía no están perfectos.' },
  { id: 'complaciente', name: 'El Complaciente', tagline: 'Buscar aprobación diciendo sí a todo', teamSign: 'Aceptar compromisos sin capacidad real o callar desacuerdos para evitar incomodar.' },
  { id: 'hiperrealizador', name: 'El Hiperrealizador', tagline: 'Medir el valor solo por resultados y productividad', teamSign: 'Trabajar en solitario a toda velocidad desconectándose del equipo y las emociones.' },
  { id: 'victima', name: 'La Víctima', tagline: 'Quedarse en el peso emocional o el desánimo', teamSign: 'Sentirse abrumado por el bloqueo y esperar a que algo externo resuelva la situación.' },
  { id: 'hiperracional', name: 'El Hiperracional', tagline: 'Analizar todo desde la mente dejando fuera lo humano', teamSign: 'Debatir en exceso o dar feedback frío sin cuidar la relación ni la escucha.' },
  { id: 'hipervigilante', name: 'El Hipervigilante', tagline: 'Alerta continua ante lo que podría salir mal', teamSign: 'Anticipar fallas todo el tiempo y frenar iniciativas por miedo al error.' },
  { id: 'inquieto', name: 'El Inquieto', tagline: 'Saltar de una actividad a otra evitando el foco actual', teamSign: 'Abrir nuevas ideas o distracciones antes de cerrar las tareas acordadas.' },
  { id: 'controlador', name: 'El Controlador', tagline: 'Necesidad de dirigir todo o asumir lo de otros', teamSign: 'Hacer el trabajo de otros o imponer un único camino cuando sube la presión.' },
  { id: 'evasor', name: 'El Evasor', tagline: 'Evitar conversaciones incómodas, errores o tareas difíciles', teamSign: 'Aislarse, ocultar bloqueos o posponer reportes cuando algo va retrasado.' },
];

export const logrosSagePowers = [
  { id: 'empatizar', name: 'Empatizar', game: 'Visualizar al niño / recargar energía', when: 'Cuando hay tensión, autocrítica fuerte o cansancio emocional.', actionHint: 'Reconocer el esfuerzo, escuchar sin juicio y validar cómo se siente cada persona.' },
  { id: 'explorar', name: 'Explorar', game: 'El antropólogo fascinado', when: 'Cuando hace falta entender qué ocurre realmente antes de concluir o culpar.', actionHint: 'Preguntar con curiosidad genuina qué frena una tarea y qué necesita cada persona.' },
  { id: 'innovar', name: 'Innovar', game: '«Sí… y…»', when: 'Cuando las soluciones habituales ya no alcanzan y el equipo se estanca.', actionHint: 'Construir sobre cada idea diciendo «Sí, lo que valoro de esto es… y…».' },
  { id: 'navegar', name: 'Navegar', game: 'Brújula hacia el futuro', when: 'Cuando se pierde el rumbo o hay que priorizar entre varios caminos.', actionHint: 'Elegir la decisión que mejor honra el propósito y los valores del equipo.' },
  { id: 'activar', name: 'Activar', game: 'Acción enfocada sin ruido mental', when: 'Cuando ya hay claridad y toca ejecutar anticipando la trampa del saboteador.', actionHint: 'Definir un paso concreto, visible y con fecha acordada entre compañeros.' },
];

export const logrosSuperpowers = [
  {
    id: 'intuicion',
    name: 'Intuición',
    accent: '#7a4b7d',
    tint: '#f6eff7',
    summary: 'Escuchar las señales sutiles, el instinto y lo que el equipo ya percibe en el fondo.',
    cards: [
      '¿Qué fingimos no saber como equipo?',
      '¿Qué decisión estamos aplazando?',
      '¿Quiénes somos en realidad como equipo cuando damos lo mejor?',
      '¿Qué haría el cuidado genuino y el aprecio en esta situación?',
      '¿A qué parte de nosotros deberíamos invitar a tomar decisiones ahora?',
    ],
  },
  {
    id: 'emociones',
    name: 'Emociones y estados de ánimo',
    accent: '#b05a3c',
    tint: '#fdf2ed',
    summary: 'Reconocer el clima emocional que habilita o frena las conversaciones del equipo.',
    cards: [
      '¿Qué necesitamos soltar para avanzar más livianos?',
      '¿Qué estamos resistiendo en este tema o etapa?',
      '¿Qué estamos dispuestos a perdonar o dejar atrás sin resentimiento?',
      '¿Cómo nos sentimos actuando como lo hacemos? ¿Nos gustaría actuar de otra manera? ¿Cómo?',
      '¿Qué emociones o estados de ánimo necesitamos invocar para afrontar la siguiente etapa?',
    ],
  },
  {
    id: 'accion',
    name: 'Acción',
    accent: '#155648',
    tint: '#edf5f1',
    summary: 'Transformar acuerdos en hábitos visibles, retroalimentación y pasos concretos.',
    cards: [
      '¿Qué impulsa nuestra acción en esta nueva etapa?',
      'Enumera tres excusas por las que a veces no tomamos las decisiones que necesitamos para actuar.',
      '¿Qué necesitamos hacer de forma constante para sostener el éxito?',
      '¿Qué dejamos de hacer antes que nos puso donde estábamos?',
      '¿Cuál será un resultado visible para nosotros y para otros con las acciones que elegimos?',
    ],
  },
  {
    id: 'pensamientos',
    name: 'Pensamientos',
    accent: '#2c5a7a',
    tint: '#eef4f8',
    summary: 'Revisar creencias, marcos mentales y la historia que nos contamos sobre el futuro.',
    cards: [
      '¿Qué significados o creencias necesitamos cambiar para ver esta etapa con otros ojos?',
      '¿Dónde estamos parados hoy: pasado, presente o futuro? ¿Cuáles son las consecuencias?',
      '¿Qué necesitamos para estar presentes y enfocados en lo importante?',
      '¿Nos sirve lo que estamos haciendo hoy? Si no es así, ¿qué nos serviría?',
      '¿Qué necesitamos pensar sobre nuestro equipo que nos empodere?',
    ],
  },
  {
    id: 'palabras',
    name: 'Palabras',
    accent: '#9a7228',
    tint: '#fbf5e8',
    summary: 'Crear realidad mediante peticiones claras, promesas, ofertas, declaraciones y gratitud.',
    cards: [
      'Definan al equipo en esta nueva etapa con cinco palabras.',
      '¿A quién necesitamos expresarle gratitud? ¿Ya lo hemos hecho?',
      'Si nuestra situación actual pudiera hablar, ¿qué nos diría?',
      'Si nuestro proceso de equipo fuera un juego, ¿cómo se llamaría y por qué?',
      '¿Cómo se relacionan nuestras expectativas con lo que realmente está sucediendo?',
    ],
  },
];

export const logrosTimelineSlots = [
  ['pasado', 'Pasado · Soltar', 'Lo que cerramos con aprendizaje para avanzar completos.'],
  ['presente', 'Presente · Cuidar hoy', 'Lo que requiere atención y práctica consciente en este momento.'],
  ['futuro', 'Futuro · Crear', 'Lo que nos inspira y marca el horizonte del equipo.'],
];

export function logrosEmptyBoard() {
  const cards = {};
  logrosSuperpowers.forEach((power, idx) => {
    cards[power.id] = { cardIndex: 0, drawn: false, answer: '', slot: '', customQuestion: '', order: idx };
  });
  return {
    strengthsGroupNote: '',
    saboteurSignal: '',
    saboteurGroupNote: '',
    sageAntidotes: [],
    sageGroupNote: '',
    superpowers: { theme: '', cards, continuityPlan: '' },
    sync: {
      revision: 0,
      updatedAt: 0,
      actor: '',
      actionLabel: '',
      eventId: '',
      eventKind: '',
      activeDeck: '',
      timer: { seconds: 180, running: false, updatedAt: 0 },
    },
  };
}

export function logrosFormatScore(value) {
  if (typeof value !== 'number' || Number.isNaN(value)) return '—';
  return Number.isInteger(value) ? String(value) : value.toFixed(2).replace('.', ',');
}

export function logrosFormatDelta(value) {
  if (typeof value !== 'number' || Number.isNaN(value)) return '—';
  if (Math.abs(value) < 0.005) return '0,00';
  return (value > 0 ? '+' : '−') + Math.abs(value).toFixed(2).replace('.', ',');
}

export function logrosComputeWheelComparison(baseline = [], contributions = []) {
  const base = Array.isArray(baseline) && baseline.length
    ? baseline
    : logrosDefaultWheelFactors.map(name => ({ name, score: null }));
  const voterEntries = (contributions || []).filter(item => Array.isArray(item.wheelScores) && item.wheelScores.length > 0);
  const voters = voterEntries.map(item => String(item.name || '').trim()).filter(Boolean);
  const rows = base.map((factor, idx) => {
    const initial = typeof factor.score === 'number' && !Number.isNaN(factor.score) ? Number(factor.score) : null;
    const vals = [];
    for (const entry of voterEntries) {
      const found = entry.wheelScores.find(row => row && row.name === factor.name && typeof row.score === 'number')
        || (entry.wheelScores[idx] && typeof entry.wheelScores[idx].score === 'number' ? entry.wheelScores[idx] : null);
      if (found && found.score >= 1 && found.score <= 10) vals.push(Number(found.score));
    }
    const current = vals.length ? Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2)) : null;
    const delta = initial !== null && current !== null ? Number((current - initial).toFixed(2)) : null;
    return { name: factor.name, initial, current, delta, count: vals.length };
  });
  const initRows = rows.filter(r => r.initial !== null);
  const curRows = rows.filter(r => r.current !== null);
  const initialAverage = initRows.length ? Number((initRows.reduce((a, r) => a + r.initial, 0) / initRows.length).toFixed(2)) : null;
  const currentAverage = curRows.length ? Number((curRows.reduce((a, r) => a + r.current, 0) / curRows.length).toFixed(2)) : null;
  const deltaAverage = initialAverage !== null && currentAverage !== null ? Number((currentAverage - initialAverage).toFixed(2)) : null;
  const topGrowth = rows.filter(r => r.delta !== null).sort((a, b) => b.delta - a.delta)[0] || null;
  return { rows, voterCount: voterEntries.length, voters, initialAverage, currentAverage, deltaAverage, topGrowth };
}

export function logrosComputeStrengthsSummary(contributions = []) {
  const counts = new Map();
  for (const item of contributions || []) {
    for (const s of item.strengths?.used || []) {
      counts.set(s, (counts.get(s) || 0) + 1);
    }
  }
  return [...counts.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'es'));
}

export function logrosComputeSaboteurSummary(contributions = []) {
  const rankingMap = new Map(logrosSaboteurs.map(s => [s.id, { ...s, count: 0 }]));
  const criticMap = new Map(logrosCriticAreas.map(([id, label]) => [id, { id, label, count: 0 }]));
  let responded = 0;
  for (const item of contributions || []) {
    const sab = item.saboteurs || {};
    if (sab.criticArea || sab.criticNote || (Array.isArray(sab.accomplices) && sab.accomplices.length)) responded++;
    if (sab.criticArea && criticMap.has(sab.criticArea)) criticMap.get(sab.criticArea).count++;
    for (const id of sab.accomplices || []) {
      if (rankingMap.has(id)) rankingMap.get(id).count++;
    }
  }
  return {
    responded,
    ranking: [...rankingMap.values()].filter(i => i.count > 0).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'es')),
    criticAreas: [...criticMap.values()].sort((a, b) => b.count - a.count),
    criticCounts: {
      self: criticMap.get('self')?.count || 0,
      others: criticMap.get('others')?.count || 0,
      circumstances: criticMap.get('circumstances')?.count || 0,
    },
  };
}

export function logrosComputeSageSummary(contributions = []) {
  const rankingMap = new Map(logrosSagePowers.map(p => [p.id, { ...p, count: 0 }]));
  let responded = 0;
  for (const item of contributions || []) {
    const powers = Array.isArray(item.sage?.powers)
      ? item.sage.powers
      : Array.isArray(item.saboteurs?.sagePowers) ? item.saboteurs.sagePowers : [];
    const note = typeof item.sage?.note === 'string'
      ? item.sage.note
      : typeof item.saboteurs?.sageNote === 'string' ? item.saboteurs.sageNote : '';
    if (powers.length || note.trim()) responded++;
    for (const id of powers) {
      if (rankingMap.has(id)) rankingMap.get(id).count++;
    }
  }
  return {
    responded,
    ranking: [...rankingMap.values()].filter(i => i.count > 0).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'es')),
  };
}
