export const discEdition = '9ie-disc-conteo-v1';

export const discStyles = [
  {
    code: 'D', name: 'Dominancia', bird: 'Águila',
    tendency: 'Podrías preferir conversaciones directas, decisiones rápidas y acuerdos que permitan avanzar.',
    strength: 'Tomar la iniciativa y aclarar qué resultado se busca.',
    excess: 'Apresurar una decisión o pasar por alto cómo afecta a la otra persona.',
    practice: 'Antes de proponer una solución, pregunta qué necesita la otra persona y escucha su respuesta.',
  },
  {
    code: 'I', name: 'Influencia', bird: 'Loro',
    tendency: 'Podrías conectar mediante el entusiasmo, las historias y el intercambio de ideas.',
    strength: 'Animar una conversación y facilitar que otros participen.',
    excess: 'Hablar más de lo previsto o dejar los acuerdos poco concretos.',
    practice: 'Deja espacio para que la otra persona termine y comprueba qué acordaron.',
  },
  {
    code: 'S', name: 'Solidez', bird: 'Paloma',
    tendency: 'Podrías preferir conversaciones tranquilas y dedicar tiempo a escuchar y cuidar la relación.',
    strength: 'Ofrecer apoyo y dar continuidad a lo acordado.',
    excess: 'Posponer un desacuerdo para conservar la armonía o necesitar más tiempo ante un cambio repentino.',
    practice: 'Expresa con calma lo que necesitas y acuerda un primer paso que les sirva a ambos.',
  },
  {
    code: 'C', name: 'Control', bird: 'Búho',
    tendency: 'Podrías preferir información clara, criterios concretos y tiempo para revisar los detalles.',
    strength: 'Ordenar la información y detectar detalles que pueden cambiar una decisión.',
    excess: 'Aplazar una decisión buscando mayor precisión o dar más detalle del que la otra persona necesita.',
    practice: 'Pregunta qué detalle hace falta para decidir y empieza por lo esencial.',
  },
];

// Names and competencies follow the classic profiles table in the 9IE DISC handout.
// The everyday examples are coaching prompts, not scoring rules.
const classicPatterns = {
  D: ['Emprendedor', 'Eficiencia, independencia y automotivación', 'Si hay un problema por resolver, podrías tomar la iniciativa. Acuerda primero qué resultado busca cada persona.'],
  DI: ['Competidor', 'Automotivación, independencia, entusiasmo y autoconfianza', 'Podrías proponer un rumbo y animar a otros a intentarlo. Pregunta a quién le gustaría participar y qué necesitaría para hacerlo.'],
  DS: ['Perfil poco común', 'Eficiencia, independencia, reflexividad y perseverancia', 'Podrías impulsar una decisión y sostenerla con constancia. Da espacio para que los demás se adapten al cambio.'],
  DC: ['Creativo', 'Eficiencia, automotivación, precisión y sensibilidad', 'Podrías combinar rapidez para avanzar y atención a los detalles. Acuerda qué información hace falta y cuándo tomarán la decisión.'],
  DIS: ['Perfil valioso', 'Independencia, autoconfianza y perseverancia', 'Podrías iniciar un acuerdo, sumar a otras personas y acompañar el proceso. Confirma qué puede asumir cada quien.'],
  DIC: ['Dinámico', 'Automotivación, entusiasmo y sensibilidad', 'Podrías presentar una idea con energía, impulsarla y revisar los detalles. Pide una reacción antes de cerrar el plan.'],
  DSC: ['Analista competitivo', 'Eficiencia, reflexividad y precisión', 'Podrías orientar el diálogo a una solución y revisar con cuidado cómo llevarla a cabo. Distingue los detalles imprescindibles de los que pueden esperar.'],
  I: ['Promotor', 'Trato amigable, entusiasmo y autoconfianza', 'Podrías abrir la conversación con energía y cercanía. Antes de cerrar, resume en una frase lo que acordaron.'],
  IS: ['Consejero', 'Trato amigable, autoconfianza, paciencia y perseverancia', 'Podrías combinar cercanía y escucha para acompañar a alguien. Pregunta si prefiere que lo escuches o que le propongas opciones.'],
  IC: ['Evaluador', 'Trato amigable, entusiasmo, cooperatividad y sensibilidad', 'Podrías explicar una idea con entusiasmo y revisar sus detalles con otros. Pregunta qué dudas quedan y responde primero a la más importante.'],
  ISC: ['Experto, Profesional', 'Trato amigable, paciencia y cooperatividad', 'Podrías explicar algo complejo con cercanía y paciencia. Comprueba qué entendió la otra persona y qué necesita que aclares.'],
  S: ['Planificador, Especialista', 'Paciencia, reflexividad y perseverancia', 'Podrías dar continuidad a un acuerdo con pasos graduales. Asegúrate de expresar también lo que tú necesitas.'],
  SC: ['Perfeccionista, Técnico', 'Paciencia, reflexividad, cooperatividad y precisión', 'Podrías apoyar a otros con paciencia y cuidado por los detalles. Acuerda cuándo la tarea estará suficientemente bien para darla por terminada.'],
  C: ['Pensador, Analista', 'Cooperatividad, precisión y sensibilidad', 'Podrías revisar los criterios antes de decidir. Comparte primero la conclusión y ofrece los detalles que la otra persona solicite.'],
};

export function discInterpretation(counts) {
  const styles = discStyles.map((style, index) => ({ ...style, count: counts[index] }));
  const [highest, next] = [...new Set(counts)].sort((a, b) => b - a);
  const leaders = styles.filter(style => style.count === highest);
  const runners = next > 0 ? styles.filter(style => style.count === next) : [];
  const groups = leaders.length === styles.length ? [] :
    leaders.length > 1 || runners.length === 0 ? [leaders] : runners.map(style => [...leaders, style]);
  const patterns = groups.map(group => {
    const codes = styles.filter(style => group.some(item => item.code === style.code)).map(style => style.code);
    const [name, competencies, example] = classicPatterns[codes.join('')];
    return { codes, name, competencies, example };
  });
  return { styles, leaders, runners, patterns };
}

// Each group's options follow the printed codes 1=D, 2=I, 3=S and 4=C.
export const discBlocks = [
  { title: 'Me considero más', groups: [
    ['Ejecutor', 'Relacionador', 'Servicial', 'Organizador'],
    ['Directo', 'Apasionado', 'Estable', 'Preciso'],
    ['Controlador', 'Popular', 'Aceptado', 'Cumplido'],
    ['Impulsor', 'Magnético', 'Estable', 'Cuidadoso'],
    ['Iniciador', 'Persuasivo', 'Pasivo', 'Analítico'],
    ['Competitivo', 'Sociable', 'Leal', 'Exacto'],
    ['Arriesgado', 'Efusivo', 'Finiquitador', 'Fáctico (Dado a los hechos)'],
    ['Exigente', 'Alegre', 'Tranquilo', 'Responsable'],
    ['Ambicioso', 'Político', 'Autocontrolado', 'Cauteloso'],
    ['Pionero', 'Entusiasta', 'Pausado', 'Conservador'],
  ] },
  { title: 'Me considero menos', groups: [
    ['Conservador', 'Reflexivo', 'Versátil', 'Flexible'],
    ['Indeciso', 'Calculador', 'Alerta', 'Servicial'],
    ['Inseguro', 'Lógico', 'Demostrativo', 'Desinhibido'],
    ['Suave', 'Suspicaz', 'Preciso', 'Creativo'],
    ['Modesto', 'Incisivo', 'Flexible', 'Intenso'],
    ['Calculador', 'Racional', 'Activo', 'Independiente'],
    ['Moderado', 'Escéptico', 'Ignorador', 'Apasionado'],
    ['Complaciente', 'Inexpresivo', 'Impaciente', 'Confiado'],
    ['Pacífico', 'Pesimista', 'Impulsivo', 'Expresivo'],
    ['Agradable', 'Parco', 'Ansioso', 'Poético'],
  ] },
];

export function discCounts(answers) {
  if (!Array.isArray(answers) || answers.length !== discBlocks.length) return null;
  const counts = discStyles.map(() => 0);
  for (const [index, { groups }] of discBlocks.entries()) {
    const selected = answers[index];
    if (!Array.isArray(selected) || selected.length !== groups.length) return null;
    for (const [groupIndex, options] of groups.entries()) {
      const option = selected[groupIndex];
      if (!Number.isInteger(option) || option < 0 || option >= options.length) return null;
      counts[option] += 1;
    }
  }
  return counts;
}

export const discDefinitions = {
  Aceptado: 'Que siente que lo incluyen y reconocen en un grupo.',
  Activo: 'Que actúa y suele mantenerse en movimiento.',
  Agradable: 'Que hace que la convivencia o la conversación sea amena.',
  Alegre: 'Que suele mostrar buen ánimo y alegría.',
  Alerta: 'Que está atento a lo que ocurre a su alrededor.',
  Ambicioso: 'Que se propone metas elevadas y se esfuerza por alcanzarlas.',
  Analítico: 'Que examina las partes y los detalles antes de sacar conclusiones.',
  Ansioso: 'Que experimenta inquietud o preocupación ante lo que puede suceder.',
  Apasionado: 'Que siente o expresa gran interés por lo que le importa.',
  Arriesgado: 'Que acepta actuar aunque el resultado sea incierto.',
  Autocontrolado: 'Que regula sus reacciones y emociones.',
  Calculador: 'Que sopesa las ventajas y las consecuencias antes de actuar.',
  Cauteloso: 'Que toma precauciones para evitar riesgos o errores.',
  Competitivo: 'Que busca superarse o destacar frente a otros.',
  Complaciente: 'Que suele acceder a lo que otros piden para agradarles.',
  Confiado: 'Que actúa con seguridad o deposita confianza en los demás.',
  Conservador: 'Que prefiere mantener las formas conocidas de hacer las cosas.',
  Controlador: 'Que procura supervisar cómo se hacen las cosas.',
  Creativo: 'Que imagina ideas o maneras nuevas de hacer algo.',
  Cuidadoso: 'Que actúa con atención para evitar descuidos.',
  Cumplido: 'Que cumple lo que promete o lo que se le ha encargado.',
  Demostrativo: 'Que muestra abiertamente lo que siente.',
  Desinhibido: 'Que se expresa o actúa con soltura y poca timidez.',
  Directo: 'Que expresa lo que piensa con claridad y sin rodeos.',
  Efusivo: 'Que muestra afecto o entusiasmo de forma intensa y visible.',
  Ejecutor: 'Que convierte las ideas o los planes en acciones.',
  Entusiasta: 'Que muestra energía e interés ante una idea o actividad.',
  Escéptico: 'Que duda de una afirmación hasta encontrar razones o pruebas.',
  Estable: 'Que suele mantener un comportamiento constante.',
  Exacto: 'Que se ajusta fielmente a un dato, medida o instrucción.',
  Exigente: 'Que espera un nivel alto de desempeño de sí mismo o de otros.',
  Expresivo: 'Que comunica lo que siente o piensa con palabras, tono o gestos.',
  'Fáctico (Dado a los hechos)': 'Que se apoya en hechos observables para evaluar una situación.',
  Finiquitador: 'Que se ocupa de terminar las tareas y cerrar lo que queda pendiente.',
  Flexible: 'Que puede ajustar su manera de actuar cuando cambian las circunstancias.',
  Ignorador: 'Que suele dejar algo de lado o no prestarle atención.',
  Impaciente: 'Que se inquieta cuando debe esperar o cuando algo tarda.',
  Impulsivo: 'Que actúa por una reacción inmediata, con poca deliberación.',
  Impulsor: 'Que promueve una idea o da empuje para que algo avance.',
  Incisivo: 'Que va al punto con preguntas u observaciones que indagan a fondo.',
  Indeciso: 'Que tiene dificultad para escoger entre varias opciones.',
  Independiente: 'Que toma decisiones o actúa con autonomía.',
  Inexpresivo: 'Que muestra poco lo que siente con su voz, rostro o gestos.',
  Iniciador: 'Que da el primer paso para poner algo en marcha.',
  Inseguro: 'Que duda de su capacidad o de cómo actuar en una situación.',
  Intenso: 'Que vive o expresa sus emociones e intereses con mucha fuerza.',
  Leal: 'Que mantiene su apoyo o compromiso con una persona o grupo.',
  Lógico: 'Que organiza sus ideas con un razonamiento coherente.',
  Magnético: 'Que atrae con facilidad la atención o el interés de otros.',
  Moderado: 'Que actúa con mesura y evita los extremos.',
  Modesto: 'Que habla de sus capacidades o logros sin presumir.',
  Organizador: 'Que ordena tareas, recursos o tiempos para facilitar el trabajo.',
  Pacífico: 'Que busca resolver desacuerdos de manera tranquila.',
  Parco: 'Que usa pocas palabras al hablar o explicar algo.',
  Pasivo: 'Que tiende a esperar o deja que otros tomen la iniciativa.',
  Pausado: 'Que habla o actúa sin prisa.',
  Persuasivo: 'Que presenta razones o ideas de forma que puede convencer a otros.',
  Pesimista: 'Que tiende a anticipar dificultades o resultados desfavorables.',
  Pionero: 'Que se anima a explorar algo nuevo antes que otros.',
  Poético: 'Que se expresa con imágenes, sensibilidad o un lenguaje evocador.',
  Político: 'Que maneja opiniones distintas con tacto y busca acuerdos.',
  Popular: 'Que es conocido o apreciado por muchas personas de su entorno.',
  Preciso: 'Que comunica o hace algo con claridad y atención al detalle.',
  Racional: 'Que se guía por razones al evaluar opciones o decidir.',
  Reflexivo: 'Que se toma un tiempo para pensar antes de actuar o responder.',
  Relacionador: 'Que facilita el contacto y crea vínculos entre personas.',
  Responsable: 'Que asume sus obligaciones y responde por sus decisiones.',
  Servicial: 'Que suele ofrecer ayuda cuando alguien la necesita.',
  Sociable: 'Que disfruta conversar y relacionarse con otras personas.',
  Suave: 'Que se expresa o actúa con delicadeza y poca brusquedad.',
  Suspicaz: 'Que tiende a desconfiar o a buscar intenciones ocultas.',
  Tranquilo: 'Que suele mantener la calma y actuar sin agitación.',
  Versátil: 'Que puede desenvolverse en tareas o situaciones variadas.',
};
