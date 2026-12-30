const TOTAL_PAGES = 15;
const AREAS = [
  'Espiritualidad',
  'Personal',
  'Disfrute',
  'Social/Familia',
  'Finanzas',
  'Trabajo',
  'Pareja',
  'Salud',
  'Propósito/Sueños',
];
const AREA_META = [
  { icon: '✦', tag: 'Fe, paz interior y sentido', promptFam: '¿Cómo queremos cultivar nuestra fe, gratitud y paz juntos este año?', promptPer: '¿Cómo quiero nutrir mi vida espiritual, mi fe y mi paz interior este año?' },
  { icon: '❋', tag: 'Autoconocimiento, hábitos y crecimiento', promptFam: '¿Qué cualidades y aprendizajes queremos fortalecer como personas dentro de la familia?', promptPer: '¿En qué persona me quiero convertir y qué hábitos me acercan a ello?' },
  { icon: '☀', tag: 'Alegría, descanso y momentos memorables', promptFam: '¿Qué viajes, juegos, celebraciones o momentos de disfrute queremos vivir juntos?', promptPer: '¿Qué actividades me recargan de alegría, descanso y creatividad?' },
  { icon: '♥', tag: 'Vínculos, hogar y comunidad', promptFam: '¿Cómo queremos cuidar el amor, la comunicación y el tiempo de calidad en casa y con quienes amamos?', promptPer: '¿Qué vínculos familiares o de amistad quiero cuidar y fortalecer este año?' },
  { icon: '◈', tag: 'Abundancia, orden y tranquilidad', promptFam: '¿Qué metas de ahorro, inversión, orden o generosidad queremos alcanzar juntos?', promptPer: '¿Qué decisión financiera me dará más orden, tranquilidad y libertad?' },
  { icon: '⚑', tag: 'Vocación, proyectos y contribución', promptFam: '¿Cómo nos apoyaremos mutuamente en nuestros proyectos laborales, estudios o emprendimientos?', promptPer: '¿Qué proyecto, logro profesional o forma de servir quiero hacer realidad?' },
  { icon: '∞', tag: 'Amor, complicidad y cuidado mutuo', promptFam: '¿Qué gestos, citas o acuerdos cuidarán la complicidad y el amor en pareja?', promptPer: '¿Cómo quiero cultivar el amor, el respeto y la plenitud en mi vida afectiva?' },
  { icon: '❀', tag: 'Cuerpo, energía y bienestar integral', promptFam: '¿Qué hábitos de alimentación, movimiento y descanso cuidaremos en familia?', promptPer: '¿Cómo voy a cuidar mi cuerpo, mi energía física y mi salud emocional?' },
  { icon: '★', tag: 'Legado, sueños grandes y visión', promptFam: '¿Cuál es ese gran sueño compartido que le da norte e ilusión a nuestro año?', promptPer: '¿Cuál es ese gran sueño con propósito que hace vibrar mi corazón este año?' },
];
const MONTHS = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];
const PALETTE_CUR = ['#263F34', '#3E6B58', '#4A6FA5', '#7B5E57', '#354F52'];
const PALETTE_EXP = ['#B3904F', '#D97757', '#4EA8DE', '#679436', '#C8553D'];
const WASHI_CLS = ['washi-sand', 'washi-sage', 'washi-sky', 'washi-terra'];
const HEX_COLOR_RE = /^#[0-9a-f]{3}([0-9a-f]{3})?$/i;
const IMAGE_DATA_RE = /^data:image\/(jpeg|jpg|png|webp|svg\+xml);(base64|charset=utf-8),/i;
const REMOTE_IMAGE_RE = /^https:\/\/album-suenos-fotos\.pages\.dev\/[A-Za-z0-9._/-]+\.webp$/i;

function getMonthlyChallenges(mode) {
  const prev = albumYear - 1;
  if (mode === 'personal') {
    return [
      `Dedica 15 minutos sin pantallas esta semana para agradecer 3 aprendizajes de ${prev}.`,
      'Escribe una afirmación inspirada en Jeremías 29:11 y déjala en un lugar visible.',
      `Regálate una caminata en silencio para conectar con tu propósito ${albumYear}.`,
      'Limpia y ordena un espacio de tu casa que represente un nuevo comienzo.',
      'Llama o escribe a alguien especial solo para darle las gracias por su presencia.',
      'Elige un hábito pequeño de bienestar (agua, sueño o respiración) y cúmplelo 7 días seguidos.',
      'Haz una pausa de mitad de año: celebra 3 avances que antes no estabas reconociendo.',
      'Aprende algo nuevo que te ilusione: un capítulo, una clase o una receta distinta.',
      'Suelta una carga o pendiente que ya cumplió su ciclo y escribe qué aprendiste.',
      'Invierte una tarde entera en algo que disfrutes solo por placer, sin culpa.',
      'Haz un gesto concreto de generosidad con alguien que no lo espere.',
      `Lee tu álbum de ${albumYear} con calma y celebra cada paso que diste este año.`,
    ];
  }
  return [
    'Organicen una cena sin pantallas donde cada uno comparta un sueño y un motivo de gratitud.',
    'Creen un frasco de bendiciones familiar: cada domingo escriban algo bueno de la semana.',
    'Dediquen una tarde libre para jugar, reír y recordar anécdotas favoritas juntos.',
    'Salgan a caminar o hacer un picnic en la naturaleza tomando una foto del momento.',
    'Hagan una ronda de reconocimiento: cada integrante dice algo que admira de los demás.',
    'Cocinen juntos una receta especial y conviértanla en una pequeña celebración.',
    'Revisen juntos su Rueda de la Vida y celebren el área que más ha crecido.',
    'Organicen una noche de cine en casa con palomitas y charla al final.',
    'Planeen una escapada, paseo o visita que todos hayan querido hacer.',
    'Realicen juntos una acción solidaria o de servicio para bendecir a otra familia.',
    'Escriban notas cortas de gratitud y déjenlas escondidas para sorprenderse en casa.',
    `Reúnanse al cierre de ${albumYear} para abrir su carta, brindar y agradecer lo vivido.`,
  ];
}

// Banco de fotos curado: 18 escenas SVG organizadas por las 9 áreas (2 por área, 100% offline)
const PHOTO_BANK = [
  // 0: Espiritualidad
  {
    id: 'esp-amanecer', areaIdx: 0, name: 'Amanecer de paz',
    svg: `<svg viewBox="0 0 320 220" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="gSun1" cx="50%" cy="45%" r="55%"><stop offset="0" stop-color="#FFF7E2"/><stop offset="1" stop-color="#F2DDD4"/></radialGradient></defs><rect width="320" height="220" fill="url(#gSun1)"/><circle cx="160" cy="96" r="36" fill="#D8BF89"/><g stroke="#B3904F" stroke-width="2.2" opacity="0.65"><line x1="160" y1="32" x2="160" y2="50"/><line x1="106" y1="54" x2="120" y2="66"/><line x1="214" y1="54" x2="200" y2="66"/><line x1="88" y1="96" x2="108" y2="96"/><line x1="212" y1="96" x2="232" y2="96"/></g><path d="M0 158 Q160 120 320 158 L320 220 L0 220 Z" fill="#263F34"/><path d="M110 152 Q160 138 210 152" stroke="#D8BF89" stroke-width="2" fill="none"/></svg>`,
  },
  {
    id: 'esp-luz', areaIdx: 0, name: 'Luz y gratitud',
    svg: `<svg viewBox="0 0 320 220" xmlns="http://www.w3.org/2000/svg"><rect width="320" height="220" fill="#263F34"/><circle cx="160" cy="108" r="62" fill="#B3904F" opacity="0.18"/><circle cx="160" cy="108" r="38" fill="#D8BF89" opacity="0.3"/><path d="M160 56 C174 84 174 102 160 116 C146 102 146 84 160 56 Z" fill="#FFF7E2"/><rect x="148" y="118" width="24" height="58" rx="6" fill="#FAF7F2"/><rect x="106" y="176" width="108" height="10" rx="5" fill="#B3904F"/></svg>`,
  },
  // 1: Personal
  {
    id: 'per-diario', areaIdx: 1, name: 'Diario y crecimiento',
    svg: `<svg viewBox="0 0 320 220" xmlns="http://www.w3.org/2000/svg"><rect width="320" height="220" fill="#F3E8D8"/><rect x="78" y="42" width="164" height="136" rx="10" fill="#FAF7F2" stroke="#263F34" stroke-width="2.5"/><line x1="160" y1="42" x2="160" y2="178" stroke="#B3904F" stroke-width="2"/><path d="M98 76 H144 M98 96 H144 M98 116 H136 M176 76 H222 M176 96 H222 M176 116 H212" stroke="#263F34" stroke-width="2" opacity="0.5" stroke-linecap="round"/><circle cx="204" cy="146" r="14" fill="#DDE6DF"/><path d="M198 146 L203 151 L212 140" stroke="#263F34" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>`,
  },
  {
    id: 'per-camino', areaIdx: 1, name: 'Camino interior',
    svg: `<svg viewBox="0 0 320 220" xmlns="http://www.w3.org/2000/svg"><rect width="320" height="220" fill="#DDE6DF"/><circle cx="236" cy="54" r="24" fill="#FAF7F2"/><path d="M0 150 Q160 118 320 150 L320 220 L0 220 Z" fill="#5D8170"/><path d="M148 220 Q158 170 166 132 Q168 122 174 118" stroke="#F3E8D8" stroke-width="18" fill="none" stroke-linecap="round"/><circle cx="174" cy="108" r="7" fill="#B3904F"/></svg>`,
  },
  // 2: Disfrute
  {
    id: 'dis-viajes', areaIdx: 2, name: 'Viajes y aventura',
    svg: `<svg viewBox="0 0 320 220" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="gSky2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DFECF2"/><stop offset="1" stop-color="#F3E8D8"/></linearGradient></defs><rect width="320" height="220" fill="url(#gSky2)"/><circle cx="240" cy="62" r="28" fill="#D8BF89" opacity="0.85"/><path d="M0 185 L95 128 L175 178 L255 125 L320 182 L320 220 L0 220 Z" fill="#263F34"/><path d="M60 66 Q90 48 122 66" stroke="#263F34" stroke-width="2" fill="none" stroke-dasharray="4 4"/><polygon points="126,64 114,61 117,71" fill="#B3904F"/></svg>`,
  },
  {
    id: 'dis-playa', areaIdx: 2, name: 'Descanso y mar',
    svg: `<svg viewBox="0 0 320 220" xmlns="http://www.w3.org/2000/svg"><rect width="320" height="220" fill="#DFECF2"/><circle cx="96" cy="68" r="26" fill="#D8BF89"/><rect y="128" width="320" height="46" fill="#4A6FA5" opacity="0.55"/><path d="M0 164 Q160 144 320 166 L320 220 L0 220 Z" fill="#F3E8D8"/><path d="M210 174 L224 104" stroke="#7B5E57" stroke-width="4"/><path d="M182 110 Q224 80 264 110 Z" fill="#D97757"/></svg>`,
  },
  // 3: Social/Familia
  {
    id: 'soc-hogar', areaIdx: 3, name: 'Hogar y familia',
    svg: `<svg viewBox="0 0 320 220" xmlns="http://www.w3.org/2000/svg"><rect width="320" height="220" fill="#F3E8D8"/><rect y="160" width="320" height="60" fill="#DDE6DF"/><polygon points="160,55 82,118 238,118" fill="#B3904F"/><rect x="102" y="118" width="116" height="64" rx="4" fill="#FAF7F2" stroke="#263F34" stroke-width="2"/><rect x="148" y="142" width="24" height="40" rx="3" fill="#263F34"/><rect x="115" y="132" width="22" height="20" rx="2" fill="#DFECF2" stroke="#B3904F"/><rect x="183" y="132" width="22" height="20" rx="2" fill="#DFECF2" stroke="#B3904F"/><path d="M160 40 C150 28 140 42 160 52 C180 42 170 28 160 40Z" fill="#D97757"/></svg>`,
  },
  {
    id: 'soc-mesa', areaIdx: 3, name: 'Encuentro en mesa',
    svg: `<svg viewBox="0 0 320 220" xmlns="http://www.w3.org/2000/svg"><rect width="320" height="220" fill="#F2DDD4"/><circle cx="110" cy="84" r="18" fill="#263F34"/><circle cx="160" cy="74" r="20" fill="#B3904F"/><circle cx="210" cy="84" r="18" fill="#5D8170"/><rect x="74" y="122" width="172" height="16" rx="8" fill="#7B5E57"/><rect x="96" y="138" width="10" height="44" fill="#7B5E57"/><rect x="214" y="138" width="10" height="44" fill="#7B5E57"/><circle cx="160" cy="112" r="10" fill="#FAF7F2"/></svg>`,
  },
  // 4: Finanzas
  {
    id: 'fin-crecimiento', areaIdx: 4, name: 'Semilla financiera',
    svg: `<svg viewBox="0 0 320 220" xmlns="http://www.w3.org/2000/svg"><rect width="320" height="220" fill="#FAF7F2"/><circle cx="160" cy="144" r="46" fill="#F3E8D8" stroke="#B3904F" stroke-width="2.5"/><text x="160" y="156" text-anchor="middle" font-size="34" font-family="Georgia,serif" font-weight="bold" fill="#B3904F">$</text><path d="M160 98 V56" stroke="#263F34" stroke-width="3"/><path d="M160 76 C136 62 128 76 144 86 C152 90 160 84 160 76 Z" fill="#5D8170"/><path d="M160 68 C184 54 192 68 176 78 C168 82 160 76 160 68 Z" fill="#263F34"/></svg>`,
  },
  {
    id: 'fin-metas', areaIdx: 4, name: 'Orden y abundancia',
    svg: `<svg viewBox="0 0 320 220" xmlns="http://www.w3.org/2000/svg"><rect width="320" height="220" fill="#DDE6DF"/><rect x="74" y="138" width="36" height="46" rx="6" fill="#D8BF89"/><rect x="122" y="114" width="36" height="70" rx="6" fill="#B3904F"/><rect x="170" y="88" width="36" height="96" rx="6" fill="#5D8170"/><rect x="218" y="58" width="36" height="126" rx="6" fill="#263F34"/><path d="M84 120 L138 96 L186 72 L234 44" stroke="#B3904F" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`,
  },
  // 5: Trabajo
  {
    id: 'tra-proyectos', areaIdx: 5, name: 'Proyectos con propósito',
    svg: `<svg viewBox="0 0 320 220" xmlns="http://www.w3.org/2000/svg"><rect width="320" height="220" fill="#DFECF2"/><rect x="65" y="140" width="38" height="50" rx="6" fill="#B3904F"/><rect x="118" y="110" width="38" height="80" rx="6" fill="#5D8170"/><rect x="171" y="78" width="38" height="112" rx="6" fill="#263F34"/><circle cx="242" cy="66" r="18" fill="#D8BF89"/><path d="M68 128 L135 90 L190 58 L240 64" stroke="#B3904F" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`,
  },
  {
    id: 'tra-escritorio', areaIdx: 5, name: 'Vocación y foco',
    svg: `<svg viewBox="0 0 320 220" xmlns="http://www.w3.org/2000/svg"><rect width="320" height="220" fill="#F3E8D8"/><rect x="82" y="56" width="156" height="94" rx="10" fill="#263F34"/><rect x="92" y="66" width="136" height="74" rx="4" fill="#FAF7F2"/><rect x="62" y="150" width="196" height="12" rx="6" fill="#B3904F"/><path d="M114 96 H206 M114 114 H178" stroke="#5D8170" stroke-width="4" stroke-linecap="round"/></svg>`,
  },
  // 6: Pareja
  {
    id: 'par-amor', areaIdx: 6, name: 'Amor y complicidad',
    svg: `<svg viewBox="0 0 320 220" xmlns="http://www.w3.org/2000/svg"><rect width="320" height="220" fill="#F2DDD4"/><circle cx="132" cy="112" r="46" fill="none" stroke="#263F34" stroke-width="5"/><circle cx="188" cy="112" r="46" fill="none" stroke="#B3904F" stroke-width="5"/><path d="M160 72 C148 54 128 72 160 94 C192 72 172 54 160 72 Z" fill="#D97757"/></svg>`,
  },
  {
    id: 'par-atardecer', areaIdx: 6, name: 'Atardecer juntos',
    svg: `<svg viewBox="0 0 320 220" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="gPar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F2DDD4"/><stop offset="1" stop-color="#D8BF89"/></linearGradient></defs><rect width="320" height="220" fill="url(#gPar)"/><circle cx="160" cy="128" r="36" fill="#FFF7E2"/><rect y="148" width="320" height="72" fill="#263F34"/><circle cx="142" cy="122" r="10" fill="#263F34"/><circle cx="176" cy="122" r="10" fill="#263F34"/></svg>`,
  },
  // 7: Salud
  {
    id: 'sal-bienestar', areaIdx: 7, name: 'Bienestar integral',
    svg: `<svg viewBox="0 0 320 220" xmlns="http://www.w3.org/2000/svg"><rect width="320" height="220" fill="#DDE6DF"/><circle cx="160" cy="112" r="68" fill="#FAF7F2"/><path d="M160 165 C160 165 112 136 112 88 C142 88 160 118 160 165Z" fill="#263F34"/><path d="M160 165 C160 165 208 136 208 88 C178 88 160 118 160 165Z" fill="#B3904F"/><circle cx="160" cy="68" r="10" fill="#D8BF89"/><path d="M90 176 Q160 192 230 176" stroke="#263F34" stroke-width="2" fill="none" opacity="0.4"/></svg>`,
  },
  {
    id: 'sal-vitalidad', areaIdx: 7, name: 'Vitalidad y movimiento',
    svg: `<svg viewBox="0 0 320 220" xmlns="http://www.w3.org/2000/svg"><rect width="320" height="220" fill="#FAF7F2"/><circle cx="160" cy="110" r="66" fill="#DDE6DF"/><path d="M84 114 H126 L142 82 L162 142 L180 100 L194 114 H236" stroke="#263F34" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="160" cy="54" r="8" fill="#D97757"/></svg>`,
  },
  // 8: Propósito/Sueños
  {
    id: 'pro-brujula', areaIdx: 8, name: 'Brújula de propósito',
    svg: `<svg viewBox="0 0 320 220" xmlns="http://www.w3.org/2000/svg"><rect width="320" height="220" fill="#263F34"/><circle cx="160" cy="110" r="62" fill="#FAF7F2" stroke="#B3904F" stroke-width="4"/><polygon points="160,60 176,110 160,100 144,110" fill="#B3904F"/><polygon points="160,160 176,110 160,120 144,110" fill="#263F34"/><circle cx="160" cy="110" r="7" fill="#FAF7F2" stroke="#263F34" stroke-width="2"/></svg>`,
  },
  {
    id: 'pro-estrella', areaIdx: 8, name: 'Sueños que inspiran',
    svg: `<svg viewBox="0 0 320 220" xmlns="http://www.w3.org/2000/svg"><rect width="320" height="220" fill="#F3E8D8"/><polygon points="160,42 178,90 230,90 188,120 204,168 160,138 116,168 132,120 90,90 142,90" fill="#B3904F" stroke="#263F34" stroke-width="2.5"/><circle cx="84" cy="56" r="5" fill="#263F34"/><circle cx="242" cy="60" r="6" fill="#5D8170"/><circle cx="250" cy="154" r="4" fill="#D97757"/></svg>`,
  },
];

function svgToDataUrl(svg) {
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
const htmlEsc = value => String(value ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));
const safeHexColor = (value, fallback) =>
  typeof value === 'string' && HEX_COLOR_RE.test(value.trim()) ? value.trim() : fallback;
const safeImageUrl = value => {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  return IMAGE_DATA_RE.test(trimmed) || REMOTE_IMAGE_RE.test(trimmed) ? trimmed : '';
};

function defaultAreaPhoto(areaIdx) {
  const categoryKey = ['espiritual', 'personal', 'disfrute', 'social-familiar', 'finanzas', 'trabajo', 'pareja', 'salud', 'proposito'][areaIdx];
  const remoteCategory = window.ALBUM_SUENOS_PHOTOS?.categories?.find(category => category.key === categoryKey);
  const remoteItem = remoteCategory?.items?.[0];
  if (remoteItem && window.ALBUM_SUENOS_PHOTOS?.baseUrl) {
    return window.ALBUM_SUENOS_PHOTOS.baseUrl.replace(/\/$/, '') + '/' + remoteItem.file;
  }
  const item = PHOTO_BANK.find(entry => entry.areaIdx === areaIdx) || PHOTO_BANK[0];
  return svgToDataUrl(item.svg);
}

function defaultTravelPage(mode) {
  const fam = mode === 'familiar';
  const cats = window.ALBUM_SUENOS_PHOTOS?.categories || [];
  const base = (window.ALBUM_SUENOS_PHOTOS?.baseUrl || '').replace(/\/$/, '');
  const pick = (key) => {
    const item = cats.find(c => c.key === key)?.items?.[0];
    return item ? { src: base + '/' + item.file, caption: item.title } : null;
  };
  const remote = [pick('viajes-nacionales'), pick('viajes-internacionales')].filter(Boolean);
  const fallback = [{ src: defaultAreaPhoto(2), caption: 'Inspiración de viaje' }];
  return {
    title: fam ? 'Nuestro sueño de viajes' : 'Mi sueño de viajes',
    reflection: '',
    step: '',
    owner: fam ? `Familia · ${albumYear}` : `Yo · ${albumYear}`,
    photos: (remote.length ? remote.slice(0, 2) : fallback),
  };
}

function compressImageFile(file, maxDimension = 760, maxChars = 78000) {
  return new Promise((resolve, reject) => {
    if (!file || !String(file.type || '').startsWith('image/')) {
      reject(new Error('Selecciona un archivo de imagen válido (JPG, PNG o WebP).'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No pudimos leer la imagen seleccionada.'));
    reader.onload = ev => {
      const img = new Image();
      img.onerror = () => reject(new Error('No pudimos procesar esa imagen. Prueba con JPG o PNG.'));
      img.onload = () => {
        try {
          let width = img.naturalWidth || img.width || maxDimension;
          let height = img.naturalHeight || img.height || maxDimension;
          const scale = Math.min(1, maxDimension / Math.max(width, height));
          width = Math.max(1, Math.round(width * scale));
          height = Math.max(1, Math.round(height * scale));
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          const attempt = (w, h, quality) => {
            canvas.width = w;
            canvas.height = h;
            ctx.fillStyle = '#FAF7F2';
            ctx.fillRect(0, 0, w, h);
            ctx.drawImage(img, 0, 0, w, h);
            return canvas.toDataURL('image/jpeg', quality);
          };
          let result = attempt(width, height, 0.76);
          if (result.length > maxChars) result = attempt(Math.round(width * 0.78), Math.round(height * 0.78), 0.64);
          if (result.length > maxChars) result = attempt(Math.round(width * 0.58), Math.round(height * 0.58), 0.52);
          if (result.length > maxChars) {
            reject(new Error('La imagen es demasiado pesada. Intenta con una foto más pequeña.'));
            return;
          }
          resolve(result);
        } catch {
          reject(new Error('No pudimos optimizar la imagen.'));
        }
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });
}

// Estado global
let currentMode = 'familiar';
let albumYear = 2027;
let currentPage = 1;
let soundEnabled = true;
let envelopeOpen = false;
let bankTarget = null; // { kind: 'cover' } o { kind: 'area', areaIdx, photoIdx }
let bankFilter = 'all';
let editingMonthIdx = null;
let audioCtx = null;
let participantName = '';
let isDemoMode = false;

function defaultAreaPages(mode) {
  const fam = mode === 'familiar';
  return AREAS.map((area, idx) => ({
    title: fam ? `Nuestro sueño en ${area}` : `Mi sueño en ${area}`,
    reflection: '',
    step: '',
    owner: fam ? `Familia · ${albumYear}` : `Yo · ${albumYear}`,
    photos: [{ src: defaultAreaPhoto(idx), caption: area }],
  }));
}

function defaultScratch() {
  return {
    order: Array.from({ length: 12 }, (_, i) => i),
    revealed: Array.from({ length: 12 }, () => false),
    activeMonth: 0,
  };
}

function defaultData(mode) {
  const fam = mode === 'familiar';
  return {
    ownerName: participantName || '',
    title: fam ? `${albumYear}: Nuestro Álbum de los Sueños` : `${albumYear}: Mi Álbum de los Sueños`,
    gratitude2026: '',
    yearAnswer: '',
    coverPhoto: svgToDataUrl(PHOTO_BANK.find(p => p.id === 'soc-hogar').svg),
    wheelCurrent: [8, 7, 7, 8, 6, 7, 7, 7, 8],
    wheelExpected: [10, 9, 9, 10, 9, 9, 9, 9, 10],
    colorCurrent: '#263F34',
    colorExpected: '#B3904F',
    letter: {
      body: '',
      signature: '',
      sealed: false,
    },
    areaPages: defaultAreaPages(mode),
    travelPage: defaultTravelPage(mode),
    scratch: defaultScratch(),
    travel: { picks: [], notes: '' },
    months: MONTHS.map(() => ({ text: '', done: false })),
  };
}

let appData = defaultData(currentMode);
let albumSuenosContent = null;
let albumSuenosReadOnly = false;

function normalizeModeData(mode, raw) {
  const base = defaultData(mode);
  const src = raw && typeof raw === 'object' ? raw : {};
  const wheelCur = Array.isArray(src.wheelCurrent) && src.wheelCurrent.length === 9
    ? src.wheelCurrent.map((v, i) => {
      const n = Math.round(Number(v));
      return Number.isFinite(n) && n >= 1 && n <= 10 ? n : base.wheelCurrent[i];
    })
    : base.wheelCurrent;
  const wheelExp = Array.isArray(src.wheelExpected) && src.wheelExpected.length === 9
    ? src.wheelExpected.map((v, i) => {
      const n = Math.round(Number(v));
      return Number.isFinite(n) && n >= 1 && n <= 10 ? n : base.wheelExpected[i];
    })
    : base.wheelExpected;

  const areaPages = Array.from({ length: 9 }, (_, i) => {
    const def = base.areaPages[i];
    const item = Array.isArray(src.areaPages) && src.areaPages[i] && typeof src.areaPages[i] === 'object'
      ? src.areaPages[i]
      : null;
    if (!item) return def;
    const photosSrc = Array.isArray(item.photos) ? item.photos.slice(0, 3) : [];
    const photos = photosSrc.map(p => ({
      src: safeImageUrl(p?.src) || defaultAreaPhoto(i),
      caption: typeof p?.caption === 'string' ? p.caption : '',
    }));
    if (!photos.length) photos.push({ src: defaultAreaPhoto(i), caption: AREAS[i] });
    return {
      title: typeof item.title === 'string' && item.title.trim() ? item.title : def.title,
      reflection: typeof item.reflection === 'string' ? item.reflection : '',
      step: typeof item.step === 'string' ? item.step : '',
      owner: typeof item.owner === 'string' ? item.owner : def.owner,
      photos,
    };
  });

  const legacyTravel = src.travel && typeof src.travel === 'object' ? src.travel : {};
  const travelRaw = src.travelPage && typeof src.travelPage === 'object' ? src.travelPage : {};
  const travelDefaults = base.travelPage;
  const legacyTravelPhotos = Array.isArray(legacyTravel.picks) ? legacyTravel.picks.map(file => {
    const item = (window.ALBUM_SUENOS_PHOTOS?.categories || []).flatMap(category => category.items).find(photo => photo.file === file);
    return item && window.ALBUM_SUENOS_PHOTOS?.baseUrl ? { src: window.ALBUM_SUENOS_PHOTOS.baseUrl.replace(/\/$/, '') + '/' + item.file, caption: item.title } : null;
  }).filter(Boolean) : [];
  const travelPhotosSource = Array.isArray(travelRaw.photos) ? travelRaw.photos : legacyTravelPhotos;
  const travelPhotos = travelPhotosSource.slice(0, 3).map(photo => ({
    src: safeImageUrl(photo?.src) || '',
    caption: typeof photo?.caption === 'string' ? photo.caption : '',
  })).filter(photo => photo.src);
  const travelPage = {
    title: typeof travelRaw.title === 'string' && travelRaw.title.trim() ? travelRaw.title : travelDefaults.title,
    reflection: typeof travelRaw.reflection === 'string' ? travelRaw.reflection : (typeof legacyTravel.notes === 'string' ? legacyTravel.notes : ''),
    step: typeof travelRaw.step === 'string' ? travelRaw.step : '',
    owner: typeof travelRaw.owner === 'string' ? travelRaw.owner : travelDefaults.owner,
    photos: travelPhotos.length ? travelPhotos : travelDefaults.photos,
  };

  const rawScratch = src.scratch && typeof src.scratch === 'object' ? src.scratch : {};
  const rawOrder = Array.isArray(rawScratch.order) ? rawScratch.order.map(n => Math.trunc(Number(n))) : [];
  const validOrder = rawOrder.length === 12 &&
    rawOrder.every(n => Number.isInteger(n) && n >= 0 && n < 12) &&
    new Set(rawOrder).size === 12;
  const scratch = {
    order: validOrder ? rawOrder : Array.from({ length: 12 }, (_, i) => i),
    revealed: Array.from({ length: 12 }, (_, i) => Boolean(Array.isArray(rawScratch.revealed) && rawScratch.revealed[i])),
    activeMonth: Number.isInteger(Number(rawScratch.activeMonth)) && Number(rawScratch.activeMonth) >= 0 && Number(rawScratch.activeMonth) < 12
      ? Number(rawScratch.activeMonth)
      : 0,
  };

  const months = Array.from({ length: 12 }, (_, i) => {
    const item = Array.isArray(src.months) && src.months[i] && typeof src.months[i] === 'object'
      ? src.months[i] : {};
    const txt = typeof item.text === 'string' ? item.text : '';
    return { text: txt, done: Boolean(item.done && txt.trim()) };
  });
  const letterSrc = src.letter && typeof src.letter === 'object' ? src.letter : {};
  const travelSrc = src.travel && typeof src.travel === 'object' ? src.travel : {};

  return {
    ownerName: typeof src.ownerName === 'string' && src.ownerName.trim() ? src.ownerName : base.ownerName,
    title: typeof src.title === 'string' && src.title.trim() ? src.title : base.title,
    gratitude2026: typeof src.gratitude2026 === 'string' ? src.gratitude2026 : '',
    yearAnswer: typeof src.yearAnswer === 'string' ? src.yearAnswer : '',
    coverPhoto: safeImageUrl(src.coverPhoto) || base.coverPhoto,
    wheelCurrent: wheelCur,
    wheelExpected: wheelExp,
    colorCurrent: safeHexColor(src.colorCurrent, base.colorCurrent),
    colorExpected: safeHexColor(src.colorExpected, base.colorExpected),
    letter: {
      body: typeof letterSrc.body === 'string' ? letterSrc.body : '',
      signature: typeof letterSrc.signature === 'string' ? letterSrc.signature : base.letter.signature,
      sealed: Boolean(letterSrc.sealed),
    },
    areaPages,
    travelPage,
    scratch,
    travel: {
      picks: Array.isArray(travelSrc.picks) ? travelSrc.picks.filter(item => typeof item === 'string').slice(0, 100) : [],
      notes: typeof travelSrc.notes === 'string' ? travelSrc.notes : '',
    },
    months,
  };
}

function normalizeAlbumContent(content) {
  const source = content && typeof content === 'object' ? content : {};
  const familiar = normalizeModeData('familiar', source.modes?.familiar || (source.modes ? {} : source));
  const personal = normalizeModeData('personal', source.modes?.personal || {});
  return {
    modes: { familiar, personal },
    selectedMode: source.selectedMode === 'personal' ? 'personal' : 'familiar',
  };
}

function showToast(msg, isError = false) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  document.getElementById('toast-msg').textContent = msg || '¡Guardado con éxito!';
  toast.classList.toggle('is-error', Boolean(isError));
  toast.classList.add('show');
  clearTimeout(window._tTimer);
  window._tTimer = setTimeout(() => toast.classList.remove('show'), isError ? 4200 : 2600);
}
window.showToast = showToast;

function persist({ immediate = false, successMsg = '' } = {}) {
  if (albumSuenosReadOnly || !albumSuenosContent) return Promise.resolve(false);
  albumSuenosContent.modes[currentMode] = appData;
  albumSuenosContent.selectedMode = currentMode;
  if (window.__ALBUM_SUENOS__) window.__ALBUM_SUENOS__.content = albumSuenosContent;
  clearTimeout(window._albumSaveTimer);

  if (isDemoMode) {
    if (immediate && successMsg) showToast(successMsg + ' (en memoria)');
    return Promise.resolve(true);
  }

  const runSave = async explicit => {
    if (typeof window.__ALBUM_SUENOS_SAVE !== 'function') return true;
    try {
      const res = await window.__ALBUM_SUENOS_SAVE(albumSuenosContent, { explicit });
      if (res?.skipped) return false;
      if (successMsg) showToast(successMsg);
      return true;
    } catch (error) {
      showToast(error?.message || 'No pudimos guardar los cambios. Intenta de nuevo.', true);
      return false;
    }
  };

  if (immediate) return runSave(true);
  window._albumSaveTimer = setTimeout(() => { runSave(false); }, 700);
  return Promise.resolve(true);
}

function saveWithToast(msg) {
  if (albumSuenosReadOnly) return;
  persist({ immediate: true, successMsg: msg || '¡Guardado con éxito!' });
}

// Sonido realista de cambio de página con Web Audio API
function playPaperSound() {
  if (!soundEnabled) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const duration = 0.22;
    const bufferSize = Math.floor(audioCtx.sampleRate * duration);
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.sin((i / bufferSize) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env * 0.12;
    }
    const src = audioCtx.createBufferSource();
    src.buffer = buffer;
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1400;
    filter.Q.value = 0.9;
    src.connect(filter);
    filter.connect(audioCtx.destination);
    src.start();
  } catch {}
}

function toggleSound() {
  soundEnabled = !soundEnabled;
  document.getElementById('sound-icon').textContent = soundEnabled ? '🔊' : '🔇';
  document.getElementById('sound-label').textContent = soundEnabled ? 'Sonido: ON' : 'Sonido: OFF';
  if (soundEnabled) playPaperSound();
}

function switchMode(mode) {
  if (albumSuenosContent) albumSuenosContent.modes[currentMode] = appData;
  currentMode = mode === 'personal' ? 'personal' : 'familiar';
  if (albumSuenosContent) albumSuenosContent.selectedMode = currentMode;
  appData = albumSuenosContent?.modes[currentMode] || defaultData(currentMode);
  envelopeOpen = false;
  if (!albumSuenosReadOnly) persist();
  renderAll();
  showToast(currentMode === 'personal' ? 'Modo Personal activo' : 'Modo Familiar activo');
}

function updateCoverCaption() {
  const fam = currentMode === 'familiar';
  const prevYear = albumYear - 1;
  const label = (appData.ownerName || participantName || '').trim() || (fam ? 'Nuestro propósito' : 'Mi propósito');
  const caption = document.getElementById('cover-caption');
  if (caption) caption.textContent = `${label} · 31 dic ${prevYear}`;
}

function updateField(key, val) {
  if (albumSuenosReadOnly) return;
  appData[key] = val;
  if (key === 'ownerName') {
    if (albumSuenosContent) {
      const other = currentMode === 'familiar' ? 'personal' : 'familiar';
      if (albumSuenosContent.modes[other] && !albumSuenosContent.modes[other].ownerName) {
        albumSuenosContent.modes[other].ownerName = val;
      }
    }
    updateCoverCaption();
  }
  if (key === 'title') {
    document.getElementById('cover-title').textContent = val || (currentMode === 'familiar'
      ? `${albumYear}: Nuestro Álbum de los Sueños`
      : `${albumYear}: Mi Álbum de los Sueños`);
  }
  persist();
}

// Navegación con volteo 3D entre las 15 páginas
function goToPage(n, dir) {
  const target = Math.max(1, Math.min(TOTAL_PAGES, Number(n) || 1));
  const direction = dir || (target >= currentPage ? 'next' : 'prev');
  if (target !== currentPage) playPaperSound();
  currentPage = target;

  for (let i = 1; i <= TOTAL_PAGES; i++) {
    const el = document.getElementById('page-' + i);
    if (!el) continue;
    el.classList.remove('active', 'turn-next', 'turn-prev');
    if (i === target) {
      el.classList.add('active', direction === 'next' ? 'turn-next' : 'turn-prev');
    }
  }

  document.getElementById('top-page-indicator').textContent = `Página ${target} / ${TOTAL_PAGES}`;
  document.getElementById('footer-indicator').textContent = `Página ${target} de ${TOTAL_PAGES}`;
  document.getElementById('btn-prev').disabled = target === 1;
  document.getElementById('btn-next').disabled = target === TOTAL_PAGES;

  document.querySelectorAll('.nav-pill').forEach(p => {
    p.classList.toggle('active', Number(p.dataset.page) === target);
  });

  if (target === 2) requestAnimationFrame(drawWheel);
  if (target >= 4 && target <= 12) updateAreaWheelBadges();
  if (target === 14) requestAnimationFrame(() => renderScratchPage());
}
window.goToPage = goToPage;
function prevPage() { goToPage(currentPage - 1, 'prev'); }
function nextPage() { goToPage(currentPage + 1, 'next'); }

// ========== RENDER PÁGINA 1 ==========
function renderPage1() {
  const fam = currentMode === 'familiar';
  const prevYear = albumYear - 1;
  document.getElementById('btn-mode-personal').classList.toggle('active', !fam);
  document.getElementById('btn-mode-familiar').classList.toggle('active', fam);

  document.getElementById('label-owner-name').textContent = fam
    ? 'Nombre de la familia'
    : 'Tu nombre';
  const ownerInput = document.getElementById('owner-name-input');
  ownerInput.value = appData.ownerName || '';
  ownerInput.placeholder = fam ? 'Ej. Familia Gómez Pérez' : 'Ej. Laura Martínez';

  const defTitle = fam ? `${albumYear}: Nuestro Álbum de los Sueños` : `${albumYear}: Mi Álbum de los Sueños`;
  document.getElementById('cover-title').textContent = appData.title || defTitle;
  document.getElementById('cover-title-input').value = appData.title || defTitle;

  document.getElementById('label-gratitude-2026').textContent = fam
    ? `Gratitud familiar por ${prevYear}`
    : `Mi gratitud por ${prevYear}`;
  const gratitudeInput = document.getElementById('input-gratitude-2026');
  gratitudeInput.value = appData.gratitude2026 || '';
  gratitudeInput.placeholder = `Escribe los momentos y aprendizajes que agradeces del ${prevYear}...`;

  document.getElementById('label-year-q').textContent = `Pregunta para el año ${albumYear}`;
  document.getElementById('text-year-q').textContent = fam
    ? `¿Qué experiencia nos haría sentir más unidos y agradecidos al cerrar el ${albumYear}?`
    : `¿Qué decisión valiente o pequeño hábito diario me acercará a mi propósito en ${albumYear}?`;
  const yearQInput = document.getElementById('input-year-q');
  yearQInput.value = appData.yearAnswer || '';
  yearQInput.placeholder = `Escribe tu respuesta para el ${albumYear}...`;

  updateCoverCaption();
  document.getElementById('cover-upload-label').textContent = fam ? '📷 Subir foto familiar' : '📷 Subir foto personal';

  const box = document.getElementById('cover-photo-box');
  const photo = safeImageUrl(appData.coverPhoto);
  box.innerHTML = photo
    ? `<img src="${htmlEsc(photo)}" alt="Foto de portada" />`
    : PHOTO_BANK.find(p => p.id === 'soc-hogar').svg;
}

function triggerCoverUpload() {
  if (albumSuenosReadOnly) return;
  document.getElementById('cover-file-input')?.click();
}

async function handleCoverFile(e) {
  if (albumSuenosReadOnly) return;
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;
  try {
    showToast('Optimizando foto…');
    const compressed = await compressImageFile(file, 820, 100000);
    appData.coverPhoto = compressed;
    renderPage1();
    await persist({ immediate: true, successMsg: 'Foto de portada guardada' });
  } catch (error) {
    showToast(error?.message || 'No pudimos cargar la foto.', true);
  }
}

// ========== RENDER PÁGINA 2 (RUEDA DE LA VIDA) ==========
function hexToRgba(hex, a) {
  const safe = safeHexColor(hex, '#263F34');
  const h = safe.replace('#', '');
  const full = h.length === 3 ? h.split('').map(c => c + c).join('') : h;
  const num = parseInt(full, 16);
  return `rgba(${(num >> 16) & 255},${(num >> 8) & 255},${num & 255},${a})`;
}

function updateWheelSwatchesUI() {
  const curColor = safeHexColor(appData.colorCurrent, '#263F34');
  const expColor = safeHexColor(appData.colorExpected, '#B3904F');
  document.getElementById('picker-current').value = curColor;
  document.getElementById('picker-expected').value = expColor;

  document.getElementById('swatches-current').innerHTML = PALETTE_CUR.map(c =>
    `<button type="button" class="swatch ${curColor.toLowerCase() === c.toLowerCase() ? 'active' : ''}" style="background:${c}" onclick="setWheelColor('current','${c}')" ${albumSuenosReadOnly ? 'disabled' : ''}></button>`
  ).join('');
  document.getElementById('swatches-expected').innerHTML = PALETTE_EXP.map(c =>
    `<button type="button" class="swatch ${expColor.toLowerCase() === c.toLowerCase() ? 'active' : ''}" style="background:${c}" onclick="setWheelColor('expected','${c}')" ${albumSuenosReadOnly ? 'disabled' : ''}></button>`
  ).join('');

  for (let i = 0; i < AREAS.length; i++) {
    const curEl = document.getElementById('wheel-val-cur-' + i);
    const expEl = document.getElementById('wheel-val-exp-' + i);
    if (curEl) curEl.style.color = curColor;
    if (expEl) expEl.style.color = expColor;
  }
}

function renderWheelUI() {
  const fam = currentMode === 'familiar';
  const curColor = safeHexColor(appData.colorCurrent, '#263F34');
  const expColor = safeHexColor(appData.colorExpected, '#B3904F');

  document.getElementById('wheel-title').textContent = fam
    ? `Rueda de la Vida Familiar ${albumYear}`
    : `Mi Rueda de la Vida ${albumYear}`;
  document.getElementById('wheel-desc').textContent = fam
    ? 'Ajusten juntos cada área del 1 al 10: primero su nivel actual y luego el nivel esperado a corto y mediano plazo.'
    : 'Ajusta cada área del 1 al 10: primero tu nivel actual y luego el nivel esperado a corto y mediano plazo.';

  const disabledAttr = albumSuenosReadOnly ? ' disabled' : '';
  document.getElementById('wheel-sliders').innerHTML = AREAS.map((area, i) => `
    <div class="slider-item">
      <div style="display:flex; justify-content:space-between; font-size:12px; font-weight:700;">
        <span style="color:var(--forest);">${htmlEsc(area)}</span>
        <span>
          <span id="wheel-val-cur-${i}" style="color:${curColor};">● ${Number(appData.wheelCurrent[i])}</span>
          <span style="color:var(--muted); margin:0 4px;">→</span>
          <span id="wheel-val-exp-${i}" style="color:${expColor};">● ${Number(appData.wheelExpected[i])}</span>
        </span>
      </div>
      <div class="slider-row">
        <label>Actual <input type="range" min="1" max="10" value="${Number(appData.wheelCurrent[i])}" oninput="setWheelVal('current',${i},this.value)"${disabledAttr} /></label>
        <label>Esperado <input type="range" min="1" max="10" value="${Number(appData.wheelExpected[i])}" oninput="setWheelVal('expected',${i},this.value)"${disabledAttr} /></label>
      </div>
      <button type="button" class="btn-light wheel-photo-bank-button" onclick="openPhotoBank({kind:'area',areaIdx:${i},photoIdx:0})"${disabledAttr}>🖼️ Banco de fotos</button>
    </div>
  `).join('');

  updateWheelSwatchesUI();
  updateOpportunity();
  drawWheel();
}

function setWheelColor(layer, c) {
  if (albumSuenosReadOnly) return;
  const safe = safeHexColor(c, layer === 'current' ? '#263F34' : '#B3904F');
  if (layer === 'current') appData.colorCurrent = safe;
  else appData.colorExpected = safe;
  updateWheelSwatchesUI();
  drawWheel();
  persist();
}

function setWheelVal(layer, i, v) {
  if (albumSuenosReadOnly) return;
  const num = Math.max(1, Math.min(10, Math.round(Number(v) || 1)));
  if (layer === 'current') {
    appData.wheelCurrent[i] = num;
    const el = document.getElementById('wheel-val-cur-' + i);
    if (el) el.textContent = `● ${num}`;
  } else {
    appData.wheelExpected[i] = num;
    const el = document.getElementById('wheel-val-exp-' + i);
    if (el) el.textContent = `● ${num}`;
  }
  updateOpportunity();
  updateAreaWheelBadges();
  drawWheel();
  persist();
}

function updateOpportunity() {
  let maxGap = -99;
  let idx = 0;
  for (let i = 0; i < AREAS.length; i++) {
    const gap = Number(appData.wheelExpected[i]) - Number(appData.wheelCurrent[i]);
    if (gap > maxGap) { maxGap = gap; idx = i; }
  }
  document.getElementById('opportunity-text').textContent = maxGap > 0
    ? `${AREAS[idx]} (${appData.wheelCurrent[idx]} → ${appData.wheelExpected[idx]})`
    : '¡Equilibrio alineado!';
  document.getElementById('opportunity-badge').textContent = maxGap > 0 ? `+${maxGap}` : '✓';
}

function drawWheel() {
  const c = document.getElementById('wheel-canvas');
  if (!c) return;
  const ctx = c.getContext('2d');
  const W = c.width, H = c.height, cx = W / 2, cy = H / 2, R = 156, n = AREAS.length;
  ctx.clearRect(0, 0, W, H);

  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fillStyle = '#FAF7F2';
  ctx.fill();

  for (let lvl = 1; lvl <= 10; lvl++) {
    ctx.beginPath();
    ctx.arc(cx, cy, (R * lvl) / 10, 0, Math.PI * 2);
    ctx.strokeStyle = lvl === 10 ? '#263F34' : 'rgba(179,144,79,0.34)';
    ctx.lineWidth = lvl === 10 ? 1.4 : 1;
    ctx.setLineDash(lvl === 10 ? [] : [3, 4]);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  for (let i = 0; i < n; i++) {
    const ang = (Math.PI * 2 * i) / n - Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + R * Math.cos(ang), cy + R * Math.sin(ang));
    ctx.strokeStyle = 'rgba(38,63,52,0.2)';
    ctx.stroke();

    const lx = cx + (R + 36) * Math.cos(ang);
    const ly = cy + (R + 30) * Math.sin(ang);
    ctx.fillStyle = '#263F34';
    ctx.font = '600 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const parts = AREAS[i].split('/');
    if (parts.length === 2) {
      ctx.fillText(parts[0], lx, ly - 6);
      ctx.fillText(parts[1], lx, ly + 7);
    } else {
      ctx.fillText(AREAS[i], lx, ly);
    }
  }

  ctx.fillStyle = '#665F56';
  ctx.font = '600 9px sans-serif';
  for (let lvl = 1; lvl <= 10; lvl++) {
    ctx.fillText(String(lvl), cx + 9, cy - (R * lvl) / 10 + 3);
  }

  const drawPoly = (vals, col, alpha, dashed) => {
    const safeCol = safeHexColor(col, '#263F34');
    ctx.beginPath();
    vals.forEach((v, i) => {
      const ang = (Math.PI * 2 * i) / n - Math.PI / 2;
      const x = cx + ((R * v) / 10) * Math.cos(ang);
      const y = cy + ((R * v) / 10) * Math.sin(ang);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fillStyle = hexToRgba(safeCol, alpha);
    ctx.fill();
    ctx.strokeStyle = safeCol;
    ctx.lineWidth = 2.5;
    ctx.setLineDash(dashed ? [6, 4] : []);
    ctx.stroke();
    ctx.setLineDash([]);
    vals.forEach((v, i) => {
      const ang = (Math.PI * 2 * i) / n - Math.PI / 2;
      ctx.beginPath();
      ctx.arc(cx + ((R * v) / 10) * Math.cos(ang), cy + ((R * v) / 10) * Math.sin(ang), 4, 0, Math.PI * 2);
      ctx.fillStyle = safeCol;
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    });
  };

  drawPoly(appData.wheelExpected, appData.colorExpected, 0.16, true);
  drawPoly(appData.wheelCurrent, appData.colorCurrent, 0.30, false);
}

function downloadWheelPNG() {
  const c = document.getElementById('wheel-canvas');
  if (!c) return;
  drawWheel();
  const a = document.createElement('a');
  a.download = `Rueda-de-la-Vida-${albumYear}-${currentMode}.png`;
  a.href = c.toDataURL('image/png');
  document.body.append(a);
  a.click();
  a.remove();
  showToast('Rueda descargada en PNG');
}

// ========== RENDER PÁGINA 3 (CARTA AL FUTURO) ==========
function renderPage3() {
  const fam = currentMode === 'familiar';
  document.getElementById('letter-question').textContent = fam
    ? `Si nos reencontramos el 31 de diciembre de ${albumYear} con gratitud, ¿qué nos gustaría celebrar juntos?`
    : `Si me reencuentro el 31 de diciembre de ${albumYear} en paz, ¿qué me gustaría celebrar de mí?`;
  const bodyEl = document.getElementById('letter-body');
  const signEl = document.getElementById('letter-sign');
  bodyEl.value = appData.letter.body || '';
  bodyEl.placeholder = `Escribe tu carta para el 31 de diciembre de ${albumYear}...`;
  bodyEl.readOnly = albumSuenosReadOnly;
  signEl.value = appData.letter.signature || '';
  signEl.placeholder = fam ? 'Firma familiar...' : 'Tu firma...';
  signEl.readOnly = albumSuenosReadOnly;
  document.getElementById('envelope-wrap').classList.toggle('open', envelopeOpen);
  document.getElementById('letter-panel').style.display = envelopeOpen ? 'block' : 'none';
  document.getElementById('envelope-status').textContent = envelopeOpen
    ? 'Carta abierta (toca para cerrar)'
    : (appData.letter.sealed ? `Carta sellada · Abrir el 31 dic ${albumYear}` : 'Toca el sello dorado para abrir la carta');
  const toggleBtn = document.getElementById('btn-toggle-letter');
  if (toggleBtn) {
    toggleBtn.textContent = envelopeOpen
      ? '✉️ Cerrar sobre'
      : (albumSuenosReadOnly ? '✉️ Abrir carta para leer' : '✉️ Abrir carta para escribir');
  }
}
function toggleEnvelope() {
  envelopeOpen = !envelopeOpen;
  renderPage3();
  if (envelopeOpen && !albumSuenosReadOnly) {
    setTimeout(() => document.getElementById('letter-body')?.focus(), 80);
  }
}
function updateLetter(k, v) {
  if (albumSuenosReadOnly) return;
  appData.letter[k] = v;
  persist();
}
function sealLetter() {
  if (albumSuenosReadOnly) return;
  appData.letter.sealed = true;
  envelopeOpen = false;
  renderPage3();
  persist({ immediate: true, successMsg: '¡Carta guardada y sellada!' });
}

// ========== RENDER PÁGINAS 4 A 12 (9 PÁGINAS DE SUEÑOS POR ÁREA) ==========
function updateAreaWheelBadges() {
  for (let i = 0; i < AREAS.length; i++) {
    const badge = document.getElementById('area-score-badge-' + i);
    if (badge) {
      badge.textContent = `Rueda: ${appData.wheelCurrent[i]} → ${appData.wheelExpected[i]}`;
    }
  }
}

function renderAreaPages() {
  const host = document.getElementById('area-pages-host');
  if (!host) return;
  const fam = currentMode === 'familiar';
  const roAttr = albumSuenosReadOnly ? ' readonly' : '';

  host.innerHTML = AREAS.map((areaName, areaIdx) => {
    const pageNum = areaIdx + 4;
    const meta = AREA_META[areaIdx];
    const pageData = appData.areaPages[areaIdx] || defaultAreaPages(currentMode)[areaIdx];
    const photos = Array.isArray(pageData.photos) && pageData.photos.length
      ? pageData.photos
      : [{ src: defaultAreaPhoto(areaIdx), caption: areaName }];
    const canAddPhoto = !albumSuenosReadOnly && photos.length < 3;

    const photoCards = photos.map((photo, photoIdx) => {
      const imgSrc = safeImageUrl(photo.src) || defaultAreaPhoto(areaIdx);
      const editBar = albumSuenosReadOnly ? '' : `
        <div class="area-photo-actions">
          <button type="button" class="mini-chip" onclick="triggerAreaPhotoUpload(${areaIdx},${photoIdx})">📷 Subir foto</button>
          <input id="area-file-${areaIdx}-${photoIdx}" type="file" accept="image/*" style="display:none;" onchange="handleAreaPhotoFile(${areaIdx},${photoIdx},event)" />
          <button type="button" class="mini-chip" onclick="openPhotoBank({kind:'area',areaIdx:${areaIdx},photoIdx:${photoIdx}})">🖼️ Banco</button>
          ${photos.length > 1 ? `<button type="button" class="mini-chip danger-chip" onclick="removeAreaPhoto(${areaIdx},${photoIdx})">✕</button>` : ''}
        </div>`;
      return `
        <div class="area-photo-slot">
          <div class="washi ${WASHI_CLS[(areaIdx + photoIdx) % 4]}"></div>
          <div class="area-polaroid">
            <div class="area-polaroid-img">
              <img src="${htmlEsc(imgSrc)}" alt="${htmlEsc(photo.caption || areaName)}" />
            </div>
            <input type="text" class="area-photo-caption" maxlength="120" value="${htmlEsc(photo.caption || '')}" placeholder="Pie de foto o recuerdo..." oninput="updateAreaPhotoCaption(${areaIdx},${photoIdx},this.value)"${roAttr} />
            ${editBar}
          </div>
        </div>`;
    }).join('');

    return `
      <section id="page-${pageNum}" class="book-page${currentPage === pageNum ? ' active' : ''}">
        <div class="area-page-head">
          <div>
            <p class="eyebrow">Página ${pageNum} de ${TOTAL_PAGES} · Área ${areaIdx + 1} de 9</p>
            <h2 class="page-title" style="margin-bottom:4px;">${meta.icon} ${htmlEsc(areaName)}</h2>
            <p class="muted" style="margin:0;">${htmlEsc(meta.tag)}</p>
          </div>
          <span id="area-score-badge-${areaIdx}" class="area-score-pill">Rueda: ${appData.wheelCurrent[areaIdx]} → ${appData.wheelExpected[areaIdx]}</span>
        </div>

        <div class="area-spread">
          <div class="area-gallery-col">
            <div class="area-gallery-head">
              <span class="field-label" style="margin:0;">Fotos e inspiración visual (${photos.length}/3)</span>
              ${canAddPhoto ? `<button type="button" class="btn-light" style="padding:6px 12px; font-size:12px;" onclick="addAreaPhoto(${areaIdx})">+ Agregar foto</button>` : ''}
            </div>
            <div class="area-photos-grid count-${photos.length}">
              ${photoCards}
            </div>
          </div>

          <div class="area-writing-col">
            <div class="field-card sage" style="margin-top:0;">
              <label class="field-label" for="area-title-${areaIdx}">${fam ? 'Nuestro sueño o meta en ' + htmlEsc(areaName) : 'Mi sueño o meta en ' + htmlEsc(areaName)}</label>
              <input id="area-title-${areaIdx}" type="text" maxlength="140" value="${htmlEsc(pageData.title || '')}" placeholder="Escribe un título inspirador para esta área..." oninput="updateAreaField(${areaIdx},'title',this.value)"${roAttr} />
            </div>

            <div class="field-card" style="background:#FFFFFF;">
              <label class="field-label" for="area-reflection-${areaIdx}">Espacio de escritura y reflexión</label>
              <p class="area-prompt">${htmlEsc(fam ? meta.promptFam : meta.promptPer)}</p>
              <textarea id="area-reflection-${areaIdx}" rows="6" maxlength="3000" placeholder="Escribe tus reflexiones, emociones, aprendizajes y cómo se verá este sueño hecho realidad..." oninput="updateAreaField(${areaIdx},'reflection',this.value)"${roAttr}>${htmlEsc(pageData.reflection || '')}</textarea>
            </div>

            <div class="area-plan-grid">
              <div class="field-card sky" style="margin-top:0;">
                <label class="field-label" for="area-step-${areaIdx}">Primer paso concreto</label>
                <input id="area-step-${areaIdx}" type="text" maxlength="500" value="${htmlEsc(pageData.step || '')}" placeholder="¿Cuál será la primera acción?" oninput="updateAreaField(${areaIdx},'step',this.value)"${roAttr} />
              </div>
              <div class="field-card terracotta" style="margin-top:0;">
                <label class="field-label" for="area-owner-${areaIdx}">Responsable / Fecha</label>
                <input id="area-owner-${areaIdx}" type="text" maxlength="160" value="${htmlEsc(pageData.owner || '')}" placeholder="Ej. Todos · Marzo ${albumYear}" oninput="updateAreaField(${areaIdx},'owner',this.value)"${roAttr} />
              </div>
            </div>

            <div style="margin-top:12px;" data-album-edit-only="1">
              <button type="button" class="btn-forest" onclick="saveWithToast('¡Área ${htmlEsc(areaName)} guardada!')">Guardar ${htmlEsc(areaName)}</button>
            </div>
          </div>
        </div>
      </section>`;
  }).join('');
}

function renderTravelPage() {
  const host = document.getElementById('travel-page-host');
  if (!host) return;
  const fam = currentMode === 'familiar';
  const pageData = appData.travelPage || defaultTravelPage(currentMode);
  const photos = Array.isArray(pageData.photos) && pageData.photos.length ? pageData.photos : defaultTravelPage(currentMode).photos;
  const roAttr = albumSuenosReadOnly ? ' readonly' : '';
  const editBar = (photoIdx) => albumSuenosReadOnly ? '' : `<div class="area-photo-actions"><button type="button" class="mini-chip" onclick="triggerTravelPhotoUpload(${photoIdx})">📷 Subir foto</button><input id="travel-file-${photoIdx}" type="file" accept="image/*" style="display:none;" onchange="handleTravelPhotoFile(${photoIdx},event)" /><button type="button" class="mini-chip" onclick="openPhotoBank({kind:'travel',photoIdx:${photoIdx}})">🖼️ Banco</button>${photos.length > 1 ? `<button type="button" class="mini-chip danger-chip" onclick="removeTravelPhoto(${photoIdx})">✕</button>` : ''}</div>`;
  const photoCards = photos.slice(0, 3).map((photo, photoIdx) => {
    const imgSrc = safeImageUrl(photo.src) || defaultTravelPage(currentMode).photos[0].src;
    return `<div class="area-photo-slot"><div class="washi ${WASHI_CLS[photoIdx % 4]}"></div><div class="area-polaroid"><div class="area-polaroid-img"><img src="${htmlEsc(imgSrc)}" alt="${htmlEsc(photo.caption || 'Viaje')}" loading="lazy" /></div><input type="text" class="area-photo-caption" maxlength="120" value="${htmlEsc(photo.caption || '')}" placeholder="Pie de foto o recuerdo..." oninput="updateTravelPhotoCaption(${photoIdx},this.value)"${roAttr} />${editBar(photoIdx)}</div></div>`;
  }).join('');
  const canAddPhoto = !albumSuenosReadOnly && photos.length < 3;
  host.innerHTML = `<section id="page-13" class="book-page${currentPage === 13 ? ' active' : ''}"><div class="area-page-head"><div><p class="eyebrow">Página 13 de ${TOTAL_PAGES} · Hoja de Viajes</p><h2 class="page-title" style="margin-bottom:4px;">✈ Hoja de Viajes</h2><p class="muted" style="margin:0;">Destinos soñados, aventura y recuerdos</p></div><span class="area-score-pill">${photos.length}/3 fotos</span></div><div class="area-spread"><div class="area-gallery-col"><div class="area-gallery-head"><span class="field-label" style="margin:0;">Fotos e inspiración visual (${photos.length}/3)</span>${canAddPhoto ? '<button type="button" class="btn-light" style="padding:6px 12px;font-size:12px;" onclick="addTravelPhoto()">+ Agregar foto</button>' : ''}</div><div class="area-photos-grid count-${photos.length}">${photoCards}</div></div><div class="area-writing-col"><div class="field-card sage" style="margin-top:0;"><label class="field-label" for="travel-page-title">${fam ? 'Nuestro sueño de viajes' : 'Mi sueño de viajes'}</label><input id="travel-page-title" type="text" maxlength="140" value="${htmlEsc(pageData.title || '')}" oninput="updateTravelField('title',this.value)"${roAttr} /></div><div class="field-card" style="background:#FFFFFF;"><label class="field-label" for="travel-page-reflection">Espacio de escritura y reflexión</label><p class="area-prompt">${fam ? '¿Qué lugar de Colombia o del mundo sueñan con conocer y qué harían juntos allí?' : '¿Qué lugar de Colombia o del mundo sueñas conocer y cómo te imaginas ese viaje?'}</p><textarea id="travel-page-reflection" rows="6" maxlength="3000" placeholder="Escribe tus reflexiones, emociones y cómo se verá ese viaje..." oninput="updateTravelField('reflection',this.value)"${roAttr}>${htmlEsc(pageData.reflection || '')}</textarea></div><div class="area-plan-grid"><div class="field-card sky" style="margin-top:0;"><label class="field-label" for="travel-page-step">Primer paso concreto</label><input id="travel-page-step" type="text" maxlength="500" value="${htmlEsc(pageData.step || '')}" placeholder="¿Cuál será la primera acción?" oninput="updateTravelField('step',this.value)"${roAttr} /></div><div class="field-card terracotta" style="margin-top:0;"><label class="field-label" for="travel-page-owner">Responsable / Fecha</label><input id="travel-page-owner" type="text" maxlength="160" value="${htmlEsc(pageData.owner || '')}" placeholder="Ej. Todos · Marzo ${albumYear}" oninput="updateTravelField('owner',this.value)"${roAttr} /></div></div><div style="margin-top:12px;" data-album-edit-only="1"><button type="button" class="btn-forest" onclick="saveWithToast('¡Hoja de Viajes guardada!')">Guardar Hoja de Viajes</button></div></div></div></section>`;
}

function updateTravelField(field, value) { if (albumSuenosReadOnly) return; appData.travelPage ||= defaultTravelPage(currentMode); appData.travelPage[field] = value; persist(); }
function updateTravelPhotoCaption(index, value) { if (albumSuenosReadOnly || !appData.travelPage?.photos?.[index]) return; appData.travelPage.photos[index].caption = value; persist(); }
function triggerTravelPhotoUpload(index) { if (!albumSuenosReadOnly) document.getElementById('travel-file-' + index)?.click(); }
async function handleTravelPhotoFile(index, event) {
  if (albumSuenosReadOnly) return;
  const file = event.target.files?.[0]; event.target.value = ''; if (!file) return;
  try { const compressed = await compressImageFile(file, 680, 68000); appData.travelPage.photos[index].src = compressed; renderTravelPage(); applyAlbumReadOnly(); await persist({ immediate: true, successMsg: 'Foto guardada en Hoja de Viajes' }); } catch (error) { showToast(error?.message || 'No pudimos cargar la foto.', true); }
}
function addTravelPhoto() {
  if (albumSuenosReadOnly) return;
  appData.travelPage ||= defaultTravelPage(currentMode); appData.travelPage.photos ||= [];
  if (appData.travelPage.photos.length >= 3) return;
  const categories = (window.ALBUM_SUENOS_PHOTOS?.categories || []).filter(category => ['viajes-nacionales', 'viajes-internacionales'].includes(category.key));
  const items = categories.flatMap(category => category.items.map(item => ({ ...item, category: category.key })));
  const remote = items[appData.travelPage.photos.length % Math.max(1, items.length)];
  if (remote && window.ALBUM_SUENOS_PHOTOS?.baseUrl) appData.travelPage.photos.push({ src: window.ALBUM_SUENOS_PHOTOS.baseUrl.replace(/\/$/, '') + '/' + remote.file, caption: remote.title });
  else appData.travelPage.photos.push(defaultTravelPage(currentMode).photos[0]);
  renderTravelPage(); applyAlbumReadOnly(); persist();
}
function removeTravelPhoto(index) { if (albumSuenosReadOnly || appData.travelPage.photos.length <= 1) return; appData.travelPage.photos.splice(index, 1); renderTravelPage(); applyAlbumReadOnly(); persist(); }

function updateAreaField(areaIdx, field, val) {
  if (albumSuenosReadOnly) return;
  appData.areaPages[areaIdx][field] = val;
  persist();
}

function updateAreaPhotoCaption(areaIdx, photoIdx, val) {
  if (albumSuenosReadOnly) return;
  if (!appData.areaPages[areaIdx]?.photos?.[photoIdx]) return;
  appData.areaPages[areaIdx].photos[photoIdx].caption = val;
  persist();
}

function triggerAreaPhotoUpload(areaIdx, photoIdx) {
  if (albumSuenosReadOnly) return;
  document.getElementById(`area-file-${areaIdx}-${photoIdx}`)?.click();
}

async function handleAreaPhotoFile(areaIdx, photoIdx, e) {
  if (albumSuenosReadOnly) return;
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;
  try {
    showToast('Optimizando foto…');
    const compressed = await compressImageFile(file, 680, 68000);
    appData.areaPages[areaIdx].photos[photoIdx].src = compressed;
    renderAreaPages();
    applyAlbumReadOnly();
    await persist({ immediate: true, successMsg: 'Foto guardada en ' + AREAS[areaIdx] });
  } catch (error) {
    showToast(error?.message || 'No pudimos cargar la foto.', true);
  }
}

function addAreaPhoto(areaIdx) {
  if (albumSuenosReadOnly) return;
  const list = appData.areaPages[areaIdx].photos;
  if (list.length >= 3) return;
  const categoryKey = ['espiritual', 'personal', 'disfrute', 'social-familiar', 'finanzas', 'trabajo', 'pareja', 'salud', 'proposito'][areaIdx];
  const remote = window.ALBUM_SUENOS_PHOTOS?.categories?.find(category => category.key === categoryKey);
  const remoteItem = remote?.items?.[list.length % (remote?.items?.length || 1)];
  if (remoteItem && window.ALBUM_SUENOS_PHOTOS?.baseUrl) {
    list.push({ src: window.ALBUM_SUENOS_PHOTOS.baseUrl.replace(/\/$/, '') + '/' + remoteItem.file, caption: remoteItem.title });
  } else {
    const candidates = PHOTO_BANK.filter(p => p.areaIdx === areaIdx);
    const pick = candidates[list.length % candidates.length] || PHOTO_BANK[areaIdx % PHOTO_BANK.length];
    list.push({ src: svgToDataUrl(pick.svg), caption: pick.name });
  }
  renderAreaPages();
  applyAlbumReadOnly();
  persist();
}

function removeAreaPhoto(areaIdx, photoIdx) {
  if (albumSuenosReadOnly) return;
  const list = appData.areaPages[areaIdx].photos;
  if (list.length <= 1) return;
  list.splice(photoIdx, 1);
  renderAreaPages();
  applyAlbumReadOnly();
  persist();
}

// ========== BANCO DE FOTOS MODAL (18 ESCENAS POR ÁREA) ==========
function openPhotoBank(target) {
  if (albumSuenosReadOnly) return;
  bankTarget = target === 'cover' ? { kind: 'cover' } : target;
  const categoryKey = bankTarget?.kind === 'area'
    ? ['espiritual', 'personal', 'disfrute', 'social-familiar', 'finanzas', 'trabajo', 'pareja', 'salud', 'proposito'][bankTarget.areaIdx]
    : bankTarget?.kind === 'travel' ? 'viajes' : 'all';
  bankFilter = bankTarget?.kind === 'area' && !window.ALBUM_SUENOS_PHOTOS?.categories?.some(category => category.key === categoryKey)
    ? String(bankTarget.areaIdx) : categoryKey;
  renderPhotoBankModal();
  document.getElementById('photo-bank-modal').classList.add('open');
}

function setPhotoBankFilter(filterVal) {
  bankFilter = String(filterVal);
  renderPhotoBankModal();
}

function renderPhotoBankModal() {
  const filtersEl = document.getElementById('photo-bank-filters');
  if (filtersEl) {
    const remoteCategories = window.ALBUM_SUENOS_PHOTOS?.categories || [];
    const travelCount = remoteCategories.filter(category => category.key === 'viajes-nacionales' || category.key === 'viajes-internacionales').reduce((sum, item) => sum + item.items.length, 0);
    filtersEl.innerHTML = remoteCategories.length
      ? `<button type="button" class="bank-filter-pill ${bankFilter === 'all' ? 'active' : ''}" onclick="setPhotoBankFilter('all')">Todas (${remoteCategories.reduce((sum, item) => sum + item.items.length, 0)})</button><button type="button" class="bank-filter-pill ${bankFilter === 'viajes' ? 'active' : ''}" onclick="setPhotoBankFilter('viajes')">Viajes (${travelCount})</button>` + remoteCategories.map(category =>
        `<button type="button" class="bank-filter-pill ${bankFilter === category.key ? 'active' : ''}" onclick="setPhotoBankFilter('${htmlEsc(category.key)}')">${htmlEsc(category.label)} (${category.count})</button>`).join('')
      : `<button type="button" class="bank-filter-pill ${bankFilter === 'all' ? 'active' : ''}" onclick="setPhotoBankFilter('all')">Todas (18)</button>` + AREAS.map((area, idx) =>
        `<button type="button" class="bank-filter-pill ${bankFilter === String(idx) ? 'active' : ''}" onclick="setPhotoBankFilter('${idx}')">${htmlEsc(area)}</button>`).join('');
  }
  const remoteCategories = window.ALBUM_SUENOS_PHOTOS?.categories || [];
  if (remoteCategories.length) {
    const categories = bankFilter === 'all' ? remoteCategories : bankFilter === 'viajes'
      ? remoteCategories.filter(category => category.key === 'viajes-nacionales' || category.key === 'viajes-internacionales')
      : remoteCategories.filter(category => category.key === bankFilter);
    document.getElementById('photo-bank-grid').innerHTML = categories.flatMap(category => category.items.map(item => `
      <button type="button" class="bank-item remote-bank-item" onclick="selectRemoteBankPhoto('${htmlEsc(category.key)}','${htmlEsc(item.file)}','${htmlEsc(item.title)}')">
        <img src="${htmlEsc(window.ALBUM_SUENOS_PHOTOS.baseUrl.replace(/\/$/, '') + '/' + item.file)}" alt="${htmlEsc(item.title)}" loading="lazy" />
        <span>${htmlEsc(item.title)}</span><small>${htmlEsc(category.label)}</small>
      </button>`)).join('');
    return;
  }
  const items = bankFilter === 'all' ? PHOTO_BANK : PHOTO_BANK.filter(item => String(item.areaIdx) === bankFilter);
  document.getElementById('photo-bank-grid').innerHTML = items.map(item => `<button type="button" class="bank-item" onclick="selectBankPhoto('${item.id}')">${item.svg}<span>${htmlEsc(item.name)}</span><small>${htmlEsc(AREAS[item.areaIdx])}</small></button>`).join('');
}

function closePhotoBank() {
  document.getElementById('photo-bank-modal').classList.remove('open');
}

function selectBankPhoto(id) {
  if (albumSuenosReadOnly) return;
  const item = PHOTO_BANK.find(x => x.id === id);
  if (!item) return;
  const url = svgToDataUrl(item.svg);
  if (bankTarget?.kind === 'cover') {
    appData.coverPhoto = url;
    renderPage1();
  } else if (bankTarget?.kind === 'area') {
    const slot = appData.areaPages[bankTarget.areaIdx]?.photos?.[bankTarget.photoIdx];
    if (slot) {
      slot.src = url;
      if (!slot.caption || AREAS.includes(slot.caption)) slot.caption = item.name;
    }
    renderAreaPages();
    applyAlbumReadOnly();
  }
  closePhotoBank();
  persist({ immediate: true, successMsg: 'Foto seleccionada del banco' });
}

function selectRemoteBankPhoto(category, file, title) {
  if (albumSuenosReadOnly) return;
  const url = window.ALBUM_SUENOS_PHOTOS.baseUrl.replace(/\/$/, '') + '/' + file;
  if (bankTarget?.kind === 'cover') {
    appData.coverPhoto = url;
    renderPage1();
  } else if (bankTarget?.kind === 'area') {
    const slot = appData.areaPages[bankTarget.areaIdx]?.photos?.[bankTarget.photoIdx];
    if (slot) {
      slot.src = url;
      if (!slot.caption || slot.caption === AREAS[bankTarget.areaIdx]) slot.caption = title;
    }
    renderAreaPages();
    applyAlbumReadOnly();
  } else if (bankTarget?.kind === 'travel') {
    const slot = appData.travelPage?.photos?.[bankTarget.photoIdx];
    if (slot) {
      slot.src = url;
      if (!slot.caption) slot.caption = title;
    }
    renderTravelPage();
    applyAlbumReadOnly();
  }
  closePhotoBank();
  persist({ immediate: true, successMsg: 'Foto seleccionada del banco' });
}

// ========== PÁGINA 14: RASPA Y GANA MENSUAL (12 MESES BARAJABLES Y AL AZAR) ==========
let isScratching = false;

function renderScratchPage(animateShuffle = false) {
  const scratch = appData.scratch || defaultScratch();
  appData.scratch = scratch;
  const activeIdx = scratch.activeMonth || 0;
  const list = getMonthlyChallenges(currentMode);
  const grid = document.getElementById('scratch-months-grid');
  if (grid) {
    grid.classList.toggle('is-shuffling', Boolean(animateShuffle));
    grid.innerHTML = MONTHS.map((monthName, idx) => {
      const done = Boolean(scratch.revealed[idx]);
      const active = idx === activeIdx;
      return `
        <button type="button" class="scratch-month-card ${done ? 'revealed' : ''} ${active ? 'active' : ''}" data-album-keep-enabled="1" onclick="selectScratchMonth(${idx})">
          <span class="scratch-month-name">${monthName}</span>
          <span class="scratch-month-state">${done ? '✦ Descubierto' : '🎟️ Raspar'}</span>
        </button>`;
    }).join('');
    if (animateShuffle) setTimeout(() => grid.classList.remove('is-shuffling'), 450);
  }

  const challengeIndex = scratch.order[activeIdx] ?? activeIdx;
  const revealed = Boolean(scratch.revealed[activeIdx]);
  document.getElementById('scratch-active-badge').textContent = `Mes seleccionado: ${MONTHS[activeIdx]} ${albumYear}`;
  document.getElementById('scratch-secret-label').textContent = `Micro-reto de ${MONTHS[activeIdx]} ${albumYear}`;
  document.getElementById('scratch-text').textContent = list[challengeIndex % list.length];
  document.getElementById('scratch-pct').textContent = revealed ? '¡Reto descubierto! (100%)' : 'Raspado: 0%';

  drawScratchCanvas(activeIdx, revealed);
}

function drawScratchCanvas(monthIdx, alreadyRevealed) {
  const canvas = document.getElementById('scratch-canvas');
  if (!canvas) return;
  const rect = canvas.parentElement.getBoundingClientRect();
  canvas.width = Math.max(280, Math.round(rect.width || 560));
  canvas.height = Math.max(200, Math.round(rect.height || 230));
  const ctx = canvas.getContext('2d');

  if (alreadyRevealed) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    canvas.style.pointerEvents = 'none';
    return;
  }

  canvas.style.pointerEvents = 'auto';
  ctx.globalCompositeOperation = 'source-over';
  const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  grad.addColorStop(0, '#D8BF89');
  grad.addColorStop(0.5, '#C0C5CE');
  grad.addColorStop(1, '#B3904F');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#263F34';
  ctx.font = '700 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Raspa aquí con tu dedo o mouse', canvas.width / 2, canvas.height / 2 - 6);
  ctx.font = '700 12px sans-serif';
  ctx.fillText(`MICRO-RETO DE ${MONTHS[monthIdx].toUpperCase()} ${albumYear}`, canvas.width / 2, canvas.height / 2 + 18);

  const scratchAt = e => {
    if (!isScratching) return;
    e.preventDefault();
    const r = canvas.getBoundingClientRect();
    const pt = e.touches ? e.touches[0] : e;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(pt.clientX - r.left, pt.clientY - r.top, 26, 0, Math.PI * 2);
    ctx.fill();
  };

  const calcPct = () => {
    try {
      const d = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let zero = 0, total = 0;
      for (let i = 3; i < d.length; i += 16) { total++; if (d[i] === 0) zero++; }
      const pct = Math.min(100, Math.round((zero / Math.max(1, total)) * 100));
      document.getElementById('scratch-pct').textContent = `Raspado: ${pct}%`;
      if (pct >= 45 && !appData.scratch.revealed[monthIdx]) {
        appData.scratch.revealed[monthIdx] = true;
        renderScratchPage();
        persist();
        showToast(`¡Descubriste el reto de ${MONTHS[monthIdx]}!`);
      }
    } catch {}
  };

  canvas.onmousedown = e => { isScratching = true; scratchAt(e); };
  canvas.onmousemove = scratchAt;
  canvas.onmouseup = () => { isScratching = false; calcPct(); };
  canvas.onmouseleave = () => { isScratching = false; };
  canvas.ontouchstart = e => { isScratching = true; scratchAt(e); };
  canvas.ontouchmove = scratchAt;
  canvas.ontouchend = () => { isScratching = false; calcPct(); };
}

function selectScratchMonth(idx) {
  appData.scratch.activeMonth = Math.max(0, Math.min(11, Number(idx) || 0));
  playPaperSound();
  renderScratchPage();
  persist();
}

function shuffleScratchDeck() {
  if (albumSuenosReadOnly) return;
  const order = [...appData.scratch.order];
  // Baraja los retos de los meses aún cubiertos (o todos si ya todos fueron descubiertos)
  const unrevealedSlots = [];
  for (let i = 0; i < 12; i++) {
    if (!appData.scratch.revealed[i]) unrevealedSlots.push(i);
  }
  const slots = unrevealedSlots.length >= 2 ? unrevealedSlots : Array.from({ length: 12 }, (_, i) => i);
  if (unrevealedSlots.length < 2) {
    appData.scratch.revealed = Array.from({ length: 12 }, () => false);
  }
  const pool = slots.map(i => order[i]);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  slots.forEach((slotIdx, k) => { order[slotIdx] = pool[k]; });
  appData.scratch.order = order;
  playPaperSound();
  renderScratchPage(true);
  persist();
  showToast('🔀 ¡Tarjetas barajadas al azar!');
}

function openRandomScratchMonth() {
  const unrevealed = [];
  for (let i = 0; i < 12; i++) {
    if (!appData.scratch.revealed[i]) unrevealed.push(i);
  }
  const candidates = unrevealed.length ? unrevealed : Array.from({ length: 12 }, (_, i) => i);
  const picked = candidates[Math.floor(Math.random() * candidates.length)];
  appData.scratch.activeMonth = picked;
  playPaperSound();
  renderScratchPage(true);
  persist();
  showToast(`🎲 Salió al azar: ${MONTHS[picked]}. ¡Raspa o revela tu reto!`);
}

function revealActiveScratch() {
  const idx = appData.scratch.activeMonth || 0;
  appData.scratch.revealed[idx] = true;
  playPaperSound();
  renderScratchPage();
  persist();
  showToast(`✦ Reto de ${MONTHS[idx]} descubierto`);
}

function coverActiveScratch() {
  if (albumSuenosReadOnly) return;
  const idx = appData.scratch.activeMonth || 0;
  appData.scratch.revealed[idx] = false;
  renderScratchPage();
  persist();
}

// ========== PÁGINA 15: AGRADECIMIENTOS ==========
function renderMonths() {
  document.getElementById('months-grid').innerHTML = MONTHS.map((m, i) => {
    const item = appData.months[i] || { text: '', done: false };
    const preview = item.text
      ? htmlEsc(item.text)
      : (albumSuenosReadOnly ? 'Sin registro' : 'Toca para escribir...');
    return `
      <button type="button" class="month-tile ${item.done ? 'completed' : ''}" data-album-keep-enabled="1" onclick="openMonthModal(${i})">
        <div style="font-family:var(--serif); font-size:20px; font-weight:700;">${m}</div>
        <div style="font-size:11px; opacity:0.85; margin-top:4px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
          ${preview}
        </div>
        <span class="seal-badge">${item.done ? '✦ Sello dorado' : 'Pendiente'}</span>
      </button>
    `;
  }).join('');
}

function openMonthModal(idx) {
  editingMonthIdx = idx;
  const item = appData.months[idx] || { text: '', done: false };
  document.getElementById('month-modal-title').textContent = `${MONTHS[idx]} ${albumYear}`;
  const textarea = document.getElementById('month-modal-text');
  textarea.value = item.text || '';
  textarea.readOnly = albumSuenosReadOnly;
  textarea.placeholder = albumSuenosReadOnly ? 'Sin registro en este mes.' : 'Escribe lo que agradeces en este mes...';
  const saveBtn = document.getElementById('month-modal-save');
  const cancelBtn = document.getElementById('month-modal-cancel');
  if (saveBtn) saveBtn.hidden = albumSuenosReadOnly;
  if (cancelBtn) cancelBtn.textContent = albumSuenosReadOnly ? 'Cerrar' : 'Cancelar';
  document.getElementById('month-modal').classList.add('open');
  if (!albumSuenosReadOnly) setTimeout(() => textarea.focus(), 40);
}
function closeMonthModal() { document.getElementById('month-modal').classList.remove('open'); }
function saveMonthEntry() {
  if (albumSuenosReadOnly || editingMonthIdx === null) return;
  const txt = document.getElementById('month-modal-text').value.trim();
  appData.months[editingMonthIdx] = { text: txt, done: Boolean(txt) };
  renderMonths();
  closeMonthModal();
  persist({ immediate: true, successMsg: '¡Agradecimiento guardado!' });
}

function applyAlbumReadOnly() {
  const isRo = Boolean(albumSuenosReadOnly);
  document.getElementById('album-app')?.classList.toggle('album-is-readonly', isRo);

  document.querySelectorAll('.book-page input[type="text"], .book-page textarea').forEach(el => {
    el.readOnly = isRo;
  });
  document.querySelectorAll('.book-page input[type="range"], .book-page input[type="color"], .book-page input[type="file"]').forEach(el => {
    el.disabled = isRo;
  });
  document.querySelectorAll('.book-page button').forEach(button => {
    const action = button.getAttribute('onclick') || '';
    const keep = button.dataset.albumKeepEnabled === '1' || /downloadWheelPNG|window\.print/.test(action);
    button.disabled = isRo && !keep;
  });
  document.querySelectorAll('[data-album-edit-only="1"]').forEach(el => {
    el.hidden = isRo;
  });
}

function applyAlbumYearLabels() {
  const prevYear = albumYear - 1;
  const replaceYears = str => String(str ?? '')
    .replace(/\b2027\b/g, String(albumYear))
    .replace(/\b2026\b/g, String(prevYear));

  for (const selector of ['.topbar', '.pages-viewport', '#month-modal']) {
    const container = document.querySelector(selector);
    if (!container) continue;
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      walker.currentNode.nodeValue = replaceYears(walker.currentNode.nodeValue);
    }
    container.querySelectorAll('[placeholder],[aria-label]').forEach(element => {
      for (const attribute of ['placeholder', 'aria-label']) {
        if (element.hasAttribute(attribute)) {
          element.setAttribute(attribute, replaceYears(element.getAttribute(attribute)));
        }
      }
    });
  }
}

function renderAll() {
  renderPage1();
  renderWheelUI();
  renderPage3();
  renderAreaPages();
  renderTravelPage();
  renderScratchPage();
  renderMonths();
  applyAlbumReadOnly();
  goToPage(currentPage, 'next');
}

window.__ALBUM_SUENOS_SET_READONLY = function (value) {
  albumSuenosReadOnly = Boolean(value);
  renderAll();
};

window.__ALBUM_SUENOS_RESET_DEMO = function (seedContent) {
  albumSuenosContent = normalizeAlbumContent(seedContent);
  if (window.__ALBUM_SUENOS__) window.__ALBUM_SUENOS__.content = albumSuenosContent;
  currentMode = albumSuenosContent.selectedMode;
  appData = albumSuenosContent.modes[currentMode];
  envelopeOpen = false;
  currentPage = 1;
  renderAll();
  showToast('Ejemplo restablecido');
};

window.albumSuenosEditorReady = function () {
  const boot = window.__ALBUM_SUENOS__ || {};
  albumSuenosReadOnly = Boolean(boot.readOnly);
  isDemoMode = Boolean(boot.isDemo);
  albumYear = Number(boot.year) || 2027;
  participantName = typeof boot.participantName === 'string' ? boot.participantName.trim() : '';
  albumSuenosContent = normalizeAlbumContent(boot.content);
  if (window.__ALBUM_SUENOS__) window.__ALBUM_SUENOS__.content = albumSuenosContent;
  currentMode = albumSuenosContent.selectedMode;
  appData = albumSuenosContent.modes[currentMode];
  applyAlbumYearLabels();
  renderAll();
};
