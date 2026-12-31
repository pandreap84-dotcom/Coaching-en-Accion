const TOTAL_PAGES = 16;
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

const MAX_PHOTOS = 10;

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
    destinations: [],
  };
}

function compressImageFile(file, maxDimension = 720, maxChars = 68000) {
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
let bankTarget = null; // { kind: 'cover' | 'area' | 'travel', areaIdx?, photoIdx?, append? }
let bankFilter = 'all';
let editingMonthIdx = null;
let audioCtx = null;
let participantName = '';
let isDemoMode = false;
let mapDraftPin = { country: 'Colombia', place: '', region: 'América del Sur', x: 29.4, y: 47.4 };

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
    wheelReflection: '',
    colorCurrent: '#17493B',
    colorExpected: '#C9963B',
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
    closing: { word: '', prayer: '', gratitude: '', candleLitAt: null },
  };
}

function ensureClosing(data){
  if(!data || typeof data !== 'object') return data;
  if(!data.closing || typeof data.closing !== 'object') data.closing = { word:'', prayer:'', gratitude:'', candleLitAt:null };
  const c0 = data.closing;
  c0.word = typeof c0.word === 'string' ? c0.word : '';
  c0.prayer = typeof c0.prayer === 'string' ? c0.prayer : '';
  c0.gratitude = typeof c0.gratitude === 'string' ? c0.gratitude : '';
  const t = Number(c0.candleLitAt);
  c0.candleLitAt = Number.isFinite(t) && t > 0 ? Math.floor(t) : null;
  return data;
}
let appData = ensureClosing(defaultData(currentMode));
let albumSuenosContent = null;
let albumSuenosReadOnly = false;

function normalizeDestinations(rawList) {
  const list = Array.isArray(rawList) ? rawList.slice(0, 20) : [];
  return list.map(item => {
    if (!item || typeof item !== 'object') return null;
    const country = String(item.country || '').trim().slice(0, 80);
    const place = String(item.place || '').trim().slice(0, 120);
    if (!country && !place) return null;
    const x = Number(item.x);
    const y = Number(item.y);
    return {
      id: String(item.id || Math.random().toString(36).slice(2, 10)),
      country: country || 'Destino',
      place,
      region: String(item.region || '').trim().slice(0, 60),
      note: String(item.note || '').trim().slice(0, 200),
      x: Number.isFinite(x) ? Math.max(2, Math.min(98, Math.round(x * 10) / 10)) : 50,
      y: Number.isFinite(y) ? Math.max(4, Math.min(96, Math.round(y * 10) / 10)) : 50,
    };
  }).filter(Boolean);
}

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
    const photosSrc = Array.isArray(item.photos) ? item.photos.slice(0, MAX_PHOTOS) : [];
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
  const travelPhotos = travelPhotosSource.slice(0, MAX_PHOTOS).map(photo => ({
    src: safeImageUrl(photo?.src) || '',
    caption: typeof photo?.caption === 'string' ? photo.caption : '',
  })).filter(photo => photo.src);
  const travelPage = {
    title: typeof travelRaw.title === 'string' && travelRaw.title.trim() ? travelRaw.title : travelDefaults.title,
    reflection: typeof travelRaw.reflection === 'string' ? travelRaw.reflection : (typeof legacyTravel.notes === 'string' ? legacyTravel.notes : ''),
    step: typeof travelRaw.step === 'string' ? travelRaw.step : '',
    owner: typeof travelRaw.owner === 'string' ? travelRaw.owner : travelDefaults.owner,
    photos: travelPhotos.length ? travelPhotos : travelDefaults.photos,
    destinations: normalizeDestinations(travelRaw.destinations),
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
    wheelReflection: typeof src.wheelReflection === 'string' ? src.wheelReflection.slice(0, 4000) : '',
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
    closing: (() => {
      const cs = src.closing && typeof src.closing === 'object' ? src.closing : {};
      const t = Number(cs.candleLitAt);
      return {
        word: typeof cs.word === 'string' ? cs.word.slice(0,200) : '',
        prayer: typeof cs.prayer === 'string' ? cs.prayer.slice(0,4000) : '',
        gratitude: typeof cs.gratitude === 'string' ? cs.gratitude.slice(0,2000) : '',
        candleLitAt: Number.isFinite(t) && t > 0 ? Math.floor(t) : null,
      };
    })(),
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

// ========== SONIDOS Y MÚSICA (Web Audio API 100% offline) ==========
function getAudioContext() {
  if (!soundEnabled) return null;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  } catch {
    return null;
  }
}

function playPaperSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const duration = 0.28;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.sin((i / bufferSize) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env * 0.14;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1050, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(1950, ctx.currentTime + duration);
    filter.Q.value = 0.85;
    src.connect(filter);
    filter.connect(ctx.destination);
    src.start();
  } catch {}
}

function playToneSequence(notes, { type = 'triangle', gainPeak = 0.14 } = {}) {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const start = ctx.currentTime + 0.01;
    notes.forEach(({ freq, at, dur, vol }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start + at);
      const peak = (vol ?? 1) * gainPeak;
      gain.gain.setValueAtTime(0.0001, start + at);
      gain.gain.exponentialRampToValueAtTime(peak, start + at + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + at + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start + at);
      osc.stop(start + at + dur + 0.03);
    });
  } catch {}
}

function playSaveMusic() {
  // Melodía cálida arpegiada de guardado (Do - Mi - Sol - Si - Do alto)
  playToneSequence([
    { freq: 523.25, at: 0.00, dur: 0.34, vol: 0.9 },
    { freq: 659.25, at: 0.09, dur: 0.36, vol: 0.95 },
    { freq: 783.99, at: 0.18, dur: 0.42, vol: 1.0 },
    { freq: 1046.50, at: 0.28, dur: 0.62, vol: 1.05 },
  ], { type: 'triangle', gainPeak: 0.13 });
}

function playLetterSealMusic() {
  // Acorde solemne y luminoso al sellar la Carta al Futuro
  playToneSequence([
    { freq: 349.23, at: 0.00, dur: 0.55, vol: 0.85 },
    { freq: 440.00, at: 0.10, dur: 0.55, vol: 0.90 },
    { freq: 523.25, at: 0.20, dur: 0.60, vol: 0.95 },
    { freq: 659.25, at: 0.30, dur: 0.65, vol: 1.00 },
    { freq: 783.99, at: 0.42, dur: 0.72, vol: 1.00 },
    { freq: 1046.50, at: 0.54, dur: 0.95, vol: 1.10 },
  ], { type: 'sine', gainPeak: 0.15 });
}

function playPinSound() {
  playToneSequence([
    { freq: 783.99, at: 0.00, dur: 0.22, vol: 0.8 },
    { freq: 1174.66, at: 0.07, dur: 0.32, vol: 0.9 },
  ], { type: 'sine', gainPeak: 0.11 });
}

function showToast(msg, options = false) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  const opts = typeof options === 'boolean'
    ? { isError: options }
    : (options && typeof options === 'object' ? options : {});
  const isError = Boolean(opts.isError);
  const variant = opts.variant || (isError ? 'error' : 'default');
  const iconEl = document.getElementById('toast-icon');
  const msgEl = document.getElementById('toast-msg');
  const subEl = document.getElementById('toast-sub');

  if (msgEl) msgEl.textContent = msg || '¡Guardado con éxito!';
  if (subEl) subEl.textContent = opts.sub || '';
  if (iconEl) {
    iconEl.textContent = isError ? '!' : (variant === 'letter' ? '🔒' : (variant === 'pin' ? '📍' : '✦'));
  }

  toast.classList.remove('is-error', 'is-letter');
  if (isError) toast.classList.add('is-error');
  else if (variant === 'letter') toast.classList.add('is-letter');
  toast.classList.add('show');

  if (!isError) {
    if (opts.sound === 'letter' || variant === 'letter') playLetterSealMusic();
    else if (opts.sound === 'save' || variant === 'save') playSaveMusic();
    else if (opts.sound === 'pin' || variant === 'pin') playPinSound();
  }

  clearTimeout(window._tTimer);
  const duration = isError ? 4200 : (variant === 'letter' ? 3800 : 2700);
  window._tTimer = setTimeout(() => toast.classList.remove('show'), duration);
}
window.showToast = showToast;

function persist({ immediate = false, successMsg = '', toastOptions = null, allowWhenFinalized = false } = {}) {
  if ((albumSuenosReadOnly && !allowWhenFinalized) || !albumSuenosContent) return Promise.resolve(false);
  const progressOnly = Boolean(albumSuenosReadOnly && allowWhenFinalized);
  albumSuenosContent.modes[currentMode] = appData;
  albumSuenosContent.selectedMode = currentMode;
  if (window.__ALBUM_SUENOS__) window.__ALBUM_SUENOS__.content = albumSuenosContent;
  clearTimeout(window._albumSaveTimer);

  const opts = toastOptions || {
    variant: 'save',
    sound: 'save',
    sub: isDemoMode
      ? 'Vista de prueba en memoria'
      : (progressOnly ? 'Tu avance mensual quedó guardado en tu Álbum' : 'Tus cambios están seguros en tu Álbum'),
  };

  if (isDemoMode) {
    if (immediate && successMsg) showToast(successMsg, opts);
    return Promise.resolve(true);
  }

  const runSave = async explicit => {
    if (typeof window.__ALBUM_SUENOS_SAVE !== 'function') return true;
    try {
      const res = await window.__ALBUM_SUENOS_SAVE(albumSuenosContent, { explicit, progressOnly });
      if (res?.skipped) return false;
      if (successMsg) showToast(successMsg, opts);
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

function toggleSound() {
  soundEnabled = !soundEnabled;
  document.getElementById('sound-icon').textContent = soundEnabled ? '🔊' : '🔇';
  document.getElementById('sound-label').textContent = soundEnabled ? 'Sonido: ON' : 'Sonido: OFF';
  if (soundEnabled) playSaveMusic();
  if (!soundEnabled && typeof stopReflectionMusic === 'function') stopReflectionMusic();
}

function switchMode(mode) {
  if (albumSuenosContent) albumSuenosContent.modes[currentMode] = appData;
  currentMode = mode === 'personal' ? 'personal' : 'familiar';
  if (albumSuenosContent) albumSuenosContent.selectedMode = currentMode;
  appData = albumSuenosContent?.modes[currentMode] || defaultData(currentMode);
  envelopeOpen = false;
  if (!albumSuenosReadOnly) persist();
    appData = ensureClosing(appData);
  renderAll();
  showToast(currentMode === 'personal' ? 'Modo Personal activo' : 'Modo Familiar activo', { sub: 'Explora y personaliza tus sueños' });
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

function triggerPageTurnAnimation(direction) {
  const sheet = document.getElementById('page-turn-sheet');
  if (!sheet) return;
  sheet.classList.remove('anim-next', 'anim-prev');
  void sheet.offsetWidth;
  sheet.classList.add(direction === 'prev' ? 'anim-prev' : 'anim-next');
  clearTimeout(window._sheetTimer);
  window._sheetTimer = setTimeout(() => {
    sheet.classList.remove('anim-next', 'anim-prev');
  }, 750);
}

// Navegación con hoja física 3D que se levanta al pasar página
function goToPage(n, dir) {
  const target = Math.max(1, Math.min(TOTAL_PAGES, Number(n) || 1));
  const changed = target !== currentPage;
  const direction = dir || (target >= currentPage ? 'next' : 'prev');
  if (changed) {
    playPaperSound();
    triggerPageTurnAnimation(direction);
  }
  currentPage = target;

  for (let i = 1; i <= TOTAL_PAGES; i++) {
    const el = document.getElementById('page-' + i);
    if (!el) continue;
    el.classList.remove('active', 'turn-next', 'turn-prev');
    if (i === target) {
      el.classList.add('active', direction === 'next' ? 'turn-next' : 'turn-prev');
    }
  }

  document.getElementById('top-page-indicator').textContent = `Hoja ${target} / ${TOTAL_PAGES}`;
  document.getElementById('footer-indicator').textContent = `Hoja ${target} de ${TOTAL_PAGES}`;
  const isFirst = target === 1;
  const isLast = target === TOTAL_PAGES;
  document.getElementById('btn-prev').disabled = isFirst;
  document.getElementById('btn-next').disabled = isLast;
  const cornerPrev = document.getElementById('corner-prev');
  const cornerNext = document.getElementById('corner-next');
  if (cornerPrev) cornerPrev.disabled = isFirst;
  if (cornerNext) cornerNext.disabled = isLast;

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

  const reflectionEl = document.getElementById('wheel-reflection-text');
  if (reflectionEl) reflectionEl.value = appData.wheelReflection || '';
  updateWheelSwatchesUI();
  updateOpportunity();
  drawWheel();
}

function updateWheelReflection(value) {
  if (albumSuenosReadOnly) return;
  appData.wheelReflection = String(value || '').slice(0, 4000);
  persist();
}
window.updateWheelReflection = updateWheelReflection;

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
  document.getElementById('envelope-status').textContent = albumSuenosReadOnly
    ? (envelopeOpen ? '🔒 Carta protegida (solo lectura · no editable)' : `🔒 Carta protegida · Álbum finalizado (no editable)`)
    : (envelopeOpen
      ? 'Carta abierta (toca para cerrar)'
      : (appData.letter.sealed ? `Carta sellada · Abrir el 31 dic ${albumYear}` : 'Toca el sello dorado para abrir la carta'));
  const toggleBtn = document.getElementById('btn-toggle-letter');
  if (toggleBtn) {
    toggleBtn.textContent = envelopeOpen
      ? '✉️ Cerrar sobre'
      : (albumSuenosReadOnly ? '✉️ Ver carta (solo lectura)' : '✉️ Abrir carta para escribir');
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
  persist({
    immediate: true,
    successMsg: '¡Carta guardada y sellada!',
    toastOptions: {
      variant: 'letter',
      sound: 'letter',
      sub: `Tu cápsula del tiempo quedó lacrada para abrir el 31 de diciembre de ${albumYear}`,
    },
  });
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
    const photos = (Array.isArray(pageData.photos) && pageData.photos.length
      ? pageData.photos
      : [{ src: defaultAreaPhoto(areaIdx), caption: areaName }]).slice(0, MAX_PHOTOS);
    const canAddPhoto = !albumSuenosReadOnly && photos.length < MAX_PHOTOS;

    const photoCards = photos.map((photo, photoIdx) => {
      const imgSrc = safeImageUrl(photo.src) || defaultAreaPhoto(areaIdx);
      const editBar = albumSuenosReadOnly ? '' : `
        <div class="area-photo-actions">
          <button type="button" class="mini-chip" onclick="triggerAreaPhotoUpload(${areaIdx},${photoIdx})">📷 Subir</button>
          <input id="area-file-${areaIdx}-${photoIdx}" type="file" accept="image/*" style="display:none;" onchange="handleAreaPhotoFile(${areaIdx},${photoIdx},event)" />
          <button type="button" class="mini-chip" onclick="openPhotoBank({kind:'area',areaIdx:${areaIdx},photoIdx:${photoIdx}})">🖼️ Banco</button>
          ${photos.length > 1 ? `<button type="button" class="mini-chip danger-chip" onclick="removeAreaPhoto(${areaIdx},${photoIdx})">✕</button>` : ''}
        </div>`;
      return `
        <div class="area-photo-slot">
          <div class="washi ${WASHI_CLS[(areaIdx + photoIdx) % 4]}"></div>
          <div class="area-polaroid">
            <div class="area-polaroid-img">
              <img src="${htmlEsc(imgSrc)}" alt="${htmlEsc(photo.caption || areaName)}" loading="lazy" />
            </div>
            <input spellcheck="true" lang="es" type="text" class="area-photo-caption" maxlength="120" value="${htmlEsc(photo.caption || '')}" placeholder="Pie de foto o recuerdo..." oninput="updateAreaPhotoCaption(${areaIdx},${photoIdx},this.value)"${roAttr} />
            ${editBar}
          </div>
        </div>`;
    }).join('');

    return `
      <section id="page-${pageNum}" class="book-page${currentPage === pageNum ? ' active' : ''}" data-theme="area-${areaIdx}">
        <div class="area-page-head">
          <div>
            <p class="eyebrow">Área ${areaIdx + 1} de 9</p>
            <h2 class="page-title" style="margin-bottom:4px;">${meta.icon} ${htmlEsc(areaName)}</h2>
            <p class="muted" style="margin:0;">${htmlEsc(meta.tag)}</p>
          </div>
          <span id="area-score-badge-${areaIdx}" class="area-score-pill">Rueda: ${appData.wheelCurrent[areaIdx]} → ${appData.wheelExpected[areaIdx]}</span>
        </div>

        <div class="area-spread">
          <div class="area-gallery-col">
            <div class="area-gallery-head">
              <span class="field-label" style="margin:0;">Fotos e inspiración visual (${photos.length}/${MAX_PHOTOS})</span>
              ${canAddPhoto ? `
                <div class="area-gallery-actions">
                  <button type="button" class="btn-light" style="padding:6px 11px; font-size:11px;" onclick="openPhotoBank({kind:'area',areaIdx:${areaIdx},append:true})">🖼️ + Del banco</button>
                  <button type="button" class="btn-light" style="padding:6px 11px; font-size:11px;" onclick="triggerAreaAppendUpload(${areaIdx})">📷 + Subir</button>
                  <input id="area-append-file-${areaIdx}" type="file" accept="image/*" style="display:none;" onchange="handleAreaAppendFile(${areaIdx},event)" />
                </div>` : ''}
            </div>
            <div class="area-photos-grid count-${photos.length}">
              ${photoCards}
            </div>
          </div>

          <div class="area-writing-col">
            <div class="field-card sage" style="margin-top:0;">
              <label class="field-label" for="area-title-${areaIdx}">${fam ? 'Nuestro sueño o meta en ' + htmlEsc(areaName) : 'Mi sueño o meta en ' + htmlEsc(areaName)}</label>
              <input spellcheck="true" lang="es" id="area-title-${areaIdx}" type="text" maxlength="140" value="${htmlEsc(pageData.title || '')}" placeholder="Escribe un título inspirador para esta área..." oninput="updateAreaField(${areaIdx},'title',this.value)"${roAttr} />
            </div>

            <div class="field-card card-white">
              <label class="field-label" for="area-reflection-${areaIdx}">Espacio de escritura y reflexión</label>
              <p class="area-prompt">${htmlEsc(fam ? meta.promptFam : meta.promptPer)}</p>
              <textarea spellcheck="true" lang="es" id="area-reflection-${areaIdx}" rows="6" maxlength="3000" placeholder="Escribe tus reflexiones, emociones, aprendizajes y cómo se verá este sueño hecho realidad..." oninput="updateAreaField(${areaIdx},'reflection',this.value)"${roAttr}>${htmlEsc(pageData.reflection || '')}</textarea>
            </div>

            <div class="area-plan-grid">
              <div class="field-card sky" style="margin-top:0;">
                <label class="field-label" for="area-step-${areaIdx}">Primer paso concreto</label>
                <input spellcheck="true" lang="es" id="area-step-${areaIdx}" type="text" maxlength="500" value="${htmlEsc(pageData.step || '')}" placeholder="¿Cuál será la primera acción?" oninput="updateAreaField(${areaIdx},'step',this.value)"${roAttr} />
              </div>
              <div class="field-card terracotta" style="margin-top:0;">
                <label class="field-label" for="area-owner-${areaIdx}">Responsable / Fecha</label>
                <input spellcheck="true" lang="es" id="area-owner-${areaIdx}" type="text" maxlength="160" value="${htmlEsc(pageData.owner || '')}" placeholder="Ej. Todos · Marzo ${albumYear}" oninput="updateAreaField(${areaIdx},'owner',this.value)"${roAttr} />
              </div>
            </div>
          </div>
        </div>

        <div class="save-cta-bar" data-album-edit-only="1">
          <button type="button" class="btn-save-hero" onclick="saveWithToast('¡Área ${htmlEsc(areaName)} guardada con éxito!')">
            <span>✦</span> Guardar ${htmlEsc(areaName)} <span>✦</span>
          </button>
        </div>
      </section>`;
  }).join('');
}

// ========== MAPAMUNDI INTERACTIVO (HOJA DE VIAJES · PÁGINA 13) ==========
// Coordenadas equirectangulares reales (x = (lon + 180) / 360 * 100, y = (90 - lat) / 180 * 100)
const WORLD_COUNTRIES = [
  { country: 'Colombia', region: 'América del Sur', x: 29.4, y: 47.4, hint: 'Cartagena, San Andrés, Eje Cafetero, Villa de Leyva' },
  { country: 'México', region: 'América del Norte', x: 21.5, y: 36.9, hint: 'Cancún, Ciudad de México, Oaxaca' },
  { country: 'Estados Unidos', region: 'América del Norte', x: 22.6, y: 27.9, hint: 'Nueva York, Orlando, California' },
  { country: 'Canadá', region: 'América del Norte', x: 20.5, y: 18.8, hint: 'Banff, Vancouver, Toronto' },
  { country: 'Costa Rica', region: 'Centroamérica', x: 26.6, y: 44.6, hint: 'Arenal, Manuel Antonio' },
  { country: 'Panamá', region: 'Centroamérica', x: 27.8, y: 45.2, hint: 'Ciudad de Panamá, San Blas' },
  { country: 'República Dominicana', region: 'Caribe', x: 30.5, y: 39.6, hint: 'Punta Cana, Samaná' },
  { country: 'Cuba', region: 'Caribe', x: 28.4, y: 37.9, hint: 'La Habana, Varadero' },
  { country: 'Ecuador', region: 'América del Sur', x: 28.2, y: 50.8, hint: 'Galápagos, Quito' },
  { country: 'Perú', region: 'América del Sur', x: 29.2, y: 55.1, hint: 'Machu Picchu, Cusco, Lima' },
  { country: 'Brasil', region: 'América del Sur', x: 35.6, y: 57.9, hint: 'Río de Janeiro, Iguazú' },
  { country: 'Chile', region: 'América del Sur', x: 30.2, y: 69.5, hint: 'Patagonia, Atacama, Santiago' },
  { country: 'Argentina', region: 'América del Sur', x: 32.3, y: 71.3, hint: 'Buenos Aires, Bariloche, Mendoza' },
  { country: 'Uruguay', region: 'América del Sur', x: 34.4, y: 68.4, hint: 'Punta del Este, Colonia' },
  { country: 'España', region: 'Europa', x: 49.0, y: 27.5, hint: 'Madrid, Barcelona, Sevilla' },
  { country: 'Portugal', region: 'Europa', x: 47.7, y: 28.0, hint: 'Lisboa, Oporto, Algarve' },
  { country: 'Francia', region: 'Europa', x: 50.6, y: 24.3, hint: 'París, Provenza, Costa Azul' },
  { country: 'Reino Unido', region: 'Europa', x: 49.3, y: 20.6, hint: 'Londres, Edimburgo' },
  { country: 'Italia', region: 'Europa', x: 53.5, y: 26.7, hint: 'Roma, Venecia, Toscana, Amalfi' },
  { country: 'Suiza', region: 'Europa', x: 52.3, y: 23.9, hint: 'Alpes Suizos, Zúrich, Interlaken' },
  { country: 'Alemania', region: 'Europa', x: 52.9, y: 21.5, hint: 'Berlín, Múnich, Selva Negra' },
  { country: 'Países Bajos', region: 'Europa', x: 51.5, y: 20.9, hint: 'Ámsterdam, Rotterdam' },
  { country: 'Grecia', region: 'Europa', x: 56.1, y: 28.3, hint: 'Santorini, Atenas, Mykonos' },
  { country: 'Noruega', region: 'Europa', x: 52.4, y: 15.6, hint: 'Fiordos, Auroras Boreales' },
  { country: 'Islandia', region: 'Europa', x: 44.7, y: 13.9, hint: 'Reikiavik, Auroras Boreales' },
  { country: 'Turquía', region: 'Europa / Asia', x: 59.8, y: 28.4, hint: 'Estambul, Capadocia' },
  { country: 'Marruecos', region: 'África', x: 48.0, y: 32.3, hint: 'Marrakech, Desierto del Sahara' },
  { country: 'Egipto', region: 'África', x: 58.6, y: 35.1, hint: 'El Cairo, Pirámides, Río Nilo' },
  { country: 'Kenia', region: 'África', x: 60.5, y: 50.2, hint: 'Safari Masái Mara' },
  { country: 'Sudáfrica', region: 'África', x: 56.4, y: 66.8, hint: 'Ciudad del Cabo, Kruger' },
  { country: 'Israel', region: 'Medio Oriente', x: 59.7, y: 32.5, hint: 'Jerusalén, Tel Aviv' },
  { country: 'Jordania', region: 'Medio Oriente', x: 60.1, y: 32.9, hint: 'Petra, Wadi Rum' },
  { country: 'Emiratos Árabes', region: 'Medio Oriente', x: 65.4, y: 36.0, hint: 'Dubái, Abu Dabi' },
  { country: 'India', region: 'Asia', x: 71.9, y: 38.5, hint: 'Taj Mahal, Jaipur, Kerala' },
  { country: 'Tailandia', region: 'Asia', x: 78.0, y: 41.2, hint: 'Bangkok, Phuket, Chiang Mai' },
  { country: 'Vietnam', region: 'Asia', x: 79.9, y: 41.0, hint: 'Bahía de Ha Long, Hanói' },
  { country: 'Indonesia', region: 'Asia', x: 81.9, y: 54.6, hint: 'Bali, Ubud' },
  { country: 'China', region: 'Asia', x: 79.0, y: 30.2, hint: 'Pekín, Muralla China, Shanghái' },
  { country: 'Corea del Sur', region: 'Asia', x: 85.5, y: 30.1, hint: 'Seúl, Busán, Jeju' },
  { country: 'Japón', region: 'Asia', x: 88.4, y: 29.9, hint: 'Tokio, Kioto, Monte Fuji' },
  { country: 'Australia', region: 'Oceanía', x: 87.2, y: 64.1, hint: 'Sídney, Gran Barrera de Coral' },
  { country: 'Nueva Zelanda', region: 'Oceanía', x: 98.0, y: 72.8, hint: 'Queenstown, Auckland' },
];

const QUICK_WORLD_DESTINATIONS = [
  { country: 'Colombia', place: 'Cartagena', x: 29.0, y: 44.2, region: 'América del Sur' },
  { country: 'Colombia', place: 'San Andrés Islas', x: 27.3, y: 43.0, region: 'Caribe' },
  { country: 'Colombia', place: 'Eje Cafetero', x: 29.0, y: 47.4, region: 'América del Sur' },
  { country: 'Francia', place: 'París', x: 50.6, y: 24.3, region: 'Europa' },
  { country: 'Italia', place: 'Roma y Toscana', x: 53.5, y: 26.7, region: 'Europa' },
  { country: 'España', place: 'Madrid y Barcelona', x: 49.0, y: 27.5, region: 'Europa' },
  { country: 'México', place: 'Riviera Maya', x: 25.8, y: 38.6, region: 'América del Norte' },
  { country: 'Perú', place: 'Machu Picchu', x: 29.2, y: 55.1, region: 'América del Sur' },
  { country: 'Japón', place: 'Tokio y Kioto', x: 88.4, y: 29.9, region: 'Asia' },
];

function worldMapSvgMarkup() {
  return `
    <svg class="world-map-svg" viewBox="0 0 1000 500" preserveAspectRatio="none" aria-hidden="true">
      <!-- Cuadrícula meridiano / paralelos -->
      <line class="world-map-grid" x1="0" y1="125" x2="1000" y2="125" />
      <line class="world-map-grid" x1="0" y1="250" x2="1000" y2="250" />
      <line class="world-map-grid" x1="0" y1="375" x2="1000" y2="375" />
      <line class="world-map-grid" x1="250" y1="0" x2="250" y2="500" />
      <line class="world-map-grid" x1="500" y1="0" x2="500" y2="500" />
      <line class="world-map-grid" x1="750" y1="0" x2="750" y2="500" />

      <!-- América del Norte -->
      <path class="world-map-land" d="M 65 72 L 130 52 L 210 58 L 285 68 L 325 102 L 298 142 L 265 162 L 245 186 L 222 198 L 242 214 L 268 228 L 286 232 L 274 242 L 242 230 L 204 205 L 178 176 L 154 148 L 118 118 L 76 98 Z" />
      <!-- Groenlandia -->
      <path class="world-map-land" d="M 335 30 L 405 24 L 432 58 L 392 94 L 352 84 Z" />
      <!-- Caribe -->
      <path class="world-map-land" d="M 272 186 L 298 188 L 315 198 L 292 200 Z" />
      <!-- América del Sur -->
      <path class="world-map-land" d="M 284 228 L 320 226 L 362 246 L 404 276 L 402 316 L 372 356 L 344 398 L 322 444 L 304 446 L 296 392 L 282 332 L 272 280 L 276 248 Z" />
      <!-- Colombia destacada en dorado -->
      <path class="world-map-land is-colombia" d="M 282 225 L 304 225 L 312 242 L 304 256 L 286 254 L 278 242 Z" />

      <!-- Europa -->
      <path class="world-map-land" d="M 468 122 L 496 100 L 520 72 L 552 68 L 578 96 L 600 116 L 594 146 L 566 154 L 542 146 L 522 146 L 502 152 L 472 150 L 464 136 Z" />
      <!-- Reino Unido e Islandia -->
      <path class="world-map-land" d="M 478 94 L 496 92 L 500 114 L 480 114 Z" />
      <path class="world-map-land" d="M 434 64 L 458 64 L 460 76 L 436 78 Z" />

      <!-- África -->
      <path class="world-map-land" d="M 468 164 L 520 158 L 572 164 L 610 186 L 634 226 L 626 276 L 604 330 L 576 376 L 548 378 L 526 332 L 510 278 L 476 246 L 454 206 Z" />
      <!-- Madagascar -->
      <path class="world-map-land" d="M 626 306 L 638 304 L 642 336 L 628 342 Z" />

      <!-- Asia -->
      <path class="world-map-land" d="M 594 92 L 664 62 L 758 58 L 856 68 L 932 88 L 908 134 L 870 156 L 850 186 L 822 216 L 788 228 L 764 208 L 740 228 L 714 218 L 692 184 L 656 196 L 626 184 L 598 156 Z" />
      <!-- Japón -->
      <path class="world-map-land" d="M 874 138 L 892 132 L 896 158 L 880 166 Z" />
      <!-- Sudeste asiático / Indonesia -->
      <path class="world-map-land" d="M 786 254 L 832 260 L 862 272 L 814 274 Z" />

      <!-- Oceanía / Australia y Nueva Zelanda -->
      <path class="world-map-land" d="M 812 304 L 868 294 L 916 318 L 920 364 L 880 384 L 832 372 L 808 342 Z" />
      <path class="world-map-land" d="M 952 364 L 972 354 L 978 386 L 958 394 Z" />

      <!-- Etiquetas sutiles de continentes -->
      <g fill="#5B4B2E" font-size="11" font-family="Georgia, serif" font-style="italic" opacity="0.72" text-anchor="middle">
        <text x="200" y="138">América del Norte</text>
        <text x="342" y="318">América del Sur</text>
        <text x="530" y="122">Europa</text>
        <text x="546" y="256">África</text>
        <text x="748" y="142">Asia</text>
        <text x="868" y="344">Oceanía</text>
      </g>
    </svg>`;
}

function findNearestWorldCountry(xPct, yPct) {
  let best = WORLD_COUNTRIES[0];
  let bestDist = Infinity;
  for (const item of WORLD_COUNTRIES) {
    const dx = item.x - xPct;
    const dy = item.y - yPct;
    const d = dx * dx + dy * dy;
    if (d < bestDist) { bestDist = d; best = item; }
  }
  return best;
}

function renderWorldMapPins() {
  const host = document.getElementById('world-map-pins');
  if (!host) return;
  const destinations = Array.isArray(appData.travelPage?.destinations) ? appData.travelPage.destinations : [];
  const savedPins = destinations.map((dest, idx) => `
    <div class="map-pin" style="left:${dest.x}%; top:${dest.y}%;" title="${htmlEsc(dest.country + (dest.place ? ' · ' + dest.place : ''))}" onclick="event.stopPropagation(); focusMapDestination(${idx})">
      <div class="map-pin-dot"></div>
      <span class="map-pin-label">${htmlEsc(dest.place || dest.country)}</span>
    </div>`).join('');
  const previewPin = !albumSuenosReadOnly && mapDraftPin
    ? `<div class="map-pin is-preview" style="left:${mapDraftPin.x}%; top:${mapDraftPin.y}%;" title="Selección actual en el mapa">
         <div class="map-pin-dot"></div>
         <span class="map-pin-label">${htmlEsc(mapDraftPin.place || mapDraftPin.country || 'Nuevo destino')}</span>
       </div>`
    : '';
  host.innerHTML = savedPins + previewPin;
}

function handleWorldMapClick(event) {
  if (albumSuenosReadOnly) return;
  const stage = event.currentTarget;
  const rect = stage.getBoundingClientRect();
  const x = Math.max(2, Math.min(98, Math.round(((event.clientX - rect.left) / rect.width) * 1000) / 10));
  const y = Math.max(4, Math.min(96, Math.round(((event.clientY - rect.top) / rect.height) * 1000) / 10));
  const nearest = findNearestWorldCountry(x, y);
  mapDraftPin = {
    country: nearest.country,
    region: nearest.region,
    place: '',
    x,
    y,
  };
  const countrySelect = document.getElementById('world-country-select');
  const countryInput = document.getElementById('world-country-input');
  const placeInput = document.getElementById('world-place-input');
  if (countrySelect) countrySelect.value = nearest.country;
  if (countryInput) countryInput.value = nearest.country;
  if (placeInput) {
    placeInput.placeholder = nearest.hint ? `Ej. ${nearest.hint}` : 'Ciudad o lugar soñado...';
    placeInput.focus();
  }
  playPinSound();
  renderWorldMapPins();
}

function selectWorldCountry(countryName) {
  if (albumSuenosReadOnly) return;
  const found = WORLD_COUNTRIES.find(item => item.country === countryName);
  if (!found) return;
  mapDraftPin = {
    country: found.country,
    region: found.region,
    place: document.getElementById('world-place-input')?.value?.trim() || '',
    x: found.x,
    y: found.y,
  };
  const countryInput = document.getElementById('world-country-input');
  const placeInput = document.getElementById('world-place-input');
  if (countryInput) countryInput.value = found.country;
  if (placeInput) placeInput.placeholder = found.hint ? `Ej. ${found.hint}` : 'Ciudad o lugar soñado...';
  playPinSound();
  renderWorldMapPins();
}

function updateDraftCountryText(val) {
  mapDraftPin.country = val;
  renderWorldMapPins();
}

function updateDraftPlaceText(val) {
  mapDraftPin.place = val;
  renderWorldMapPins();
}

function addMapDestination() {
  if (albumSuenosReadOnly) return;
  appData.travelPage ||= defaultTravelPage(currentMode);
  appData.travelPage.destinations ||= [];
  if (appData.travelPage.destinations.length >= 20) {
    showToast('Has alcanzado el máximo de 20 destinos en el mapa.', true);
    return;
  }
  const country = (document.getElementById('world-country-input')?.value || mapDraftPin.country || '').trim();
  const place = (document.getElementById('world-place-input')?.value || '').trim();
  const note = (document.getElementById('world-note-input')?.value || '').trim();
  if (!country && !place) {
    showToast('Elige un país en el mapa o escribe el lugar que sueñas visitar.', true);
    return;
  }
  const known = WORLD_COUNTRIES.find(c => c.country.toLowerCase() === country.toLowerCase());
  const x = Number.isFinite(mapDraftPin.x) ? mapDraftPin.x : (known?.x ?? 50);
  const y = Number.isFinite(mapDraftPin.y) ? mapDraftPin.y : (known?.y ?? 50);
  appData.travelPage.destinations.push({
    id: Math.random().toString(36).slice(2, 10),
    country: country || 'Destino',
    place,
    region: known?.region || mapDraftPin.region || '',
    note,
    x,
    y,
  });
  mapDraftPin.place = '';
  renderTravelPage();
  applyAlbumReadOnly();
  persist({
    immediate: true,
    successMsg: `¡Destino agregado: ${place ? place + ', ' + country : country}!`,
    toastOptions: { variant: 'pin', sound: 'pin', sub: 'Marcado en tu Mapamundi de los Sueños' },
  });
}

function quickAddWorldDestination(idx) {
  if (albumSuenosReadOnly) return;
  const preset = QUICK_WORLD_DESTINATIONS[idx];
  if (!preset) return;
  appData.travelPage ||= defaultTravelPage(currentMode);
  appData.travelPage.destinations ||= [];
  if (appData.travelPage.destinations.length >= 20) {
    showToast('Has alcanzado el máximo de 20 destinos en el mapa.', true);
    return;
  }
  const duplicate = appData.travelPage.destinations.some(
    d => d.country.toLowerCase() === preset.country.toLowerCase() && d.place.toLowerCase() === preset.place.toLowerCase()
  );
  if (duplicate) {
    showToast(`${preset.place} ya está en tu mapamundi.`, { variant: 'pin', sound: 'pin' });
    return;
  }
  appData.travelPage.destinations.push({
    id: Math.random().toString(36).slice(2, 10),
    country: preset.country,
    place: preset.place,
    region: preset.region,
    note: '',
    x: preset.x,
    y: preset.y,
  });
  renderTravelPage();
  applyAlbumReadOnly();
  persist({
    immediate: true,
    successMsg: `¡${preset.place} (${preset.country}) marcado en el mapa!`,
    toastOptions: { variant: 'pin', sound: 'pin', sub: 'Guardado en tu Hoja de Viajes' },
  });
}

function removeMapDestination(idx) {
  if (albumSuenosReadOnly || !appData.travelPage?.destinations) return;
  appData.travelPage.destinations.splice(idx, 1);
  renderTravelPage();
  applyAlbumReadOnly();
  persist();
}

function focusMapDestination(idx) {
  const dest = appData.travelPage?.destinations?.[idx];
  if (!dest) return;
  showToast(`${dest.country}${dest.place ? ' · ' + dest.place : ''}`, {
    variant: 'pin',
    sound: 'pin',
    sub: dest.note || 'Destino soñado en tu mapamundi',
  });
}

function renderTravelPage() {
  const host = document.getElementById('travel-page-host');
  if (!host) return;
  const fam = currentMode === 'familiar';
  const pageData = appData.travelPage || defaultTravelPage(currentMode);
  const photos = (Array.isArray(pageData.photos) && pageData.photos.length
    ? pageData.photos
    : defaultTravelPage(currentMode).photos).slice(0, MAX_PHOTOS);
  const destinations = Array.isArray(pageData.destinations) ? pageData.destinations : [];
  const roAttr = albumSuenosReadOnly ? ' readonly' : '';

  const editBar = photoIdx => albumSuenosReadOnly ? '' : `
    <div class="area-photo-actions">
      <button type="button" class="mini-chip" onclick="triggerTravelPhotoUpload(${photoIdx})">📷 Subir</button>
      <input id="travel-file-${photoIdx}" type="file" accept="image/*" style="display:none;" onchange="handleTravelPhotoFile(${photoIdx},event)" />
      <button type="button" class="mini-chip" onclick="openPhotoBank({kind:'travel',photoIdx:${photoIdx}})">🖼️ Banco</button>
      ${photos.length > 1 ? `<button type="button" class="mini-chip danger-chip" onclick="removeTravelPhoto(${photoIdx})">✕</button>` : ''}
    </div>`;

  const photoCards = photos.map((photo, photoIdx) => {
    const imgSrc = safeImageUrl(photo.src) || defaultTravelPage(currentMode).photos[0].src;
    return `
      <div class="area-photo-slot">
        <div class="washi ${WASHI_CLS[photoIdx % 4]}"></div>
        <div class="area-polaroid">
          <div class="area-polaroid-img">
            <img src="${htmlEsc(imgSrc)}" alt="${htmlEsc(photo.caption || 'Viaje')}" loading="lazy" />
          </div>
          <input spellcheck="true" lang="es" type="text" class="area-photo-caption" maxlength="120" value="${htmlEsc(photo.caption || '')}" placeholder="Pie de foto o destino..." oninput="updateTravelPhotoCaption(${photoIdx},this.value)"${roAttr} />
          ${editBar(photoIdx)}
        </div>
      </div>`;
  }).join('');

  const canAddPhoto = !albumSuenosReadOnly && photos.length < MAX_PHOTOS;
  const countryOptions = WORLD_COUNTRIES.map(c =>
    `<option value="${htmlEsc(c.country)}"${c.country === mapDraftPin.country ? ' selected' : ''}>${htmlEsc(c.country)} (${htmlEsc(c.region)})</option>`
  ).join('');

  const destPills = destinations.length
    ? destinations.map((d, idx) => `
      <span class="world-dest-pill">
        <span>📍 <strong>${htmlEsc(d.country)}</strong>${d.place ? ' · ' + htmlEsc(d.place) : ''}${d.note ? ' <em>(' + htmlEsc(d.note) + ')</em>' : ''}</span>
        ${albumSuenosReadOnly ? '' : `<button type="button" class="world-dest-remove" onclick="removeMapDestination(${idx})" title="Quitar destino">✕</button>`}
      </span>`).join('')
    : '<p class="muted" style="margin:6px 0 0;">Haz clic en cualquier punto del mapamundi o elige un país abajo para marcar tus destinos soñados.</p>';

  host.innerHTML = `
    <section id="page-13" class="book-page${currentPage === 13 ? ' active' : ''}" data-theme="viajes">
      <div class="area-page-head">
        <div>
          <p class="eyebrow">Hoja de Viajes · Destinos Soñados</p>
          <h2 class="page-title" style="margin-bottom:4px;">✈ Hoja de Viajes y Mapamundi</h2>
          <p class="muted" style="margin:0;">Marca en el mapa los países y lugares que sueñas conocer, y arma tu galería con hasta ${MAX_PHOTOS} fotos.</p>
        </div>
        <span class="area-score-pill">📍 ${destinations.length} destino(s) · ${photos.length}/${MAX_PHOTOS} fotos</span>
      </div>

      <!-- MAPAMUNDI INTERACTIVO -->
      <div class="world-map-card">
        <div class="world-map-head">
          <div>
            <p class="eyebrow" style="margin:0;">Mapamundi Interactivo</p>
            <h3 class="sub-title" style="margin:2px 0 0; font-size:22px;">¿A qué país y lugar quieres viajar en ${albumYear}?</h3>
          </div>
          <span class="muted" style="font-size:12px;">Haz clic en el mapa o elige un país para poner tu pin 📍</span>
        </div>

        <div id="world-map-stage" class="world-map-stage" onclick="handleWorldMapClick(event)" role="region" aria-label="Mapamundi interactivo para elegir destinos">
          ${worldMapSvgMarkup()}
          <div id="world-map-pins" class="world-map-pins"></div>
        </div>

        <div class="world-map-controls" data-album-edit-only="1">
          <label class="field-label" style="margin:0;">Elegir país
            <select id="world-country-select" onchange="selectWorldCountry(this.value)">
              ${countryOptions}
            </select>
          </label>
          <label class="field-label" style="margin:0;">País (o escribe otro)
            <input spellcheck="true" lang="es" id="world-country-input" type="text" maxlength="80" value="${htmlEsc(mapDraftPin.country || 'Colombia')}" placeholder="Ej. Colombia, Italia, Japón..." oninput="updateDraftCountryText(this.value)" />
          </label>
          <label class="field-label" style="margin:0;">Ciudad o lugar
            <input spellcheck="true" lang="es" id="world-place-input" type="text" maxlength="120" value="${htmlEsc(mapDraftPin.place || '')}" placeholder="Ej. Cartagena, París, Kioto..." oninput="updateDraftPlaceText(this.value)" />
          </label>
          <label class="field-label" style="margin:0;">¿Cuándo o con quién?
            <input spellcheck="true" lang="es" id="world-note-input" type="text" maxlength="200" placeholder="Ej. Vacaciones de julio" />
          </label>
          <button type="button" class="btn-gold" style="height:40px; justify-content:center;" onclick="addMapDestination()">📍 Agregar al mapa</button>
        </div>

        <div class="world-map-quick" data-album-edit-only="1">
          <span class="muted" style="font-size:11px; font-weight:700; align-self:center;">Destinos rápidos:</span>
          ${QUICK_WORLD_DESTINATIONS.map((item, idx) =>
            `<button type="button" class="world-quick-chip" onclick="quickAddWorldDestination(${idx})">+ ${htmlEsc(item.place)}</button>`
          ).join('')}
        </div>

        <div class="world-dest-list">${destPills}</div>
      </div>

      <!-- GALERÍA (HASTA 10 FOTOS) + REFLEXIÓN -->
      <div class="area-spread">
        <div class="area-gallery-col">
          <div class="area-gallery-head">
            <span class="field-label" style="margin:0;">Fotos e inspiración de viajes (${photos.length}/${MAX_PHOTOS})</span>
            ${canAddPhoto ? `
              <div class="area-gallery-actions">
                <button type="button" class="btn-light" style="padding:6px 11px; font-size:11px;" onclick="openPhotoBank({kind:'travel',append:true})">🖼️ + Del banco</button>
                <button type="button" class="btn-light" style="padding:6px 11px; font-size:11px;" onclick="triggerTravelAppendUpload()">📷 + Subir</button>
                <input id="travel-append-file" type="file" accept="image/*" style="display:none;" onchange="handleTravelAppendFile(event)" />
              </div>` : ''}
          </div>
          <div class="area-photos-grid count-${photos.length}">${photoCards}</div>
        </div>

        <div class="area-writing-col">
          <div class="field-card sage" style="margin-top:0;">
            <label class="field-label" for="travel-page-title">${fam ? 'Nuestro sueño de viajes' : 'Mi sueño de viajes'}</label>
            <input spellcheck="true" lang="es" id="travel-page-title" type="text" maxlength="140" value="${htmlEsc(pageData.title || '')}" oninput="updateTravelField('title',this.value)"${roAttr} />
          </div>
          <div class="field-card card-white">
            <label class="field-label" for="travel-page-reflection">Espacio de escritura y reflexión</label>
            <p class="area-prompt">${fam ? '¿Qué lugar de Colombia o del mundo sueñan con conocer y qué experiencias quieren vivir juntos allí?' : '¿Qué lugar de Colombia o del mundo sueñas conocer y cómo te imaginas ese viaje?'}</p>
            <textarea spellcheck="true" lang="es" id="travel-page-reflection" rows="6" maxlength="3000" placeholder="Escribe tus reflexiones, emociones y cómo se verá ese viaje..." oninput="updateTravelField('reflection',this.value)"${roAttr}>${htmlEsc(pageData.reflection || '')}</textarea>
          </div>
          <div class="area-plan-grid">
            <div class="field-card sky" style="margin-top:0;">
              <label class="field-label" for="travel-page-step">Primer paso concreto</label>
              <input spellcheck="true" lang="es" id="travel-page-step" type="text" maxlength="500" value="${htmlEsc(pageData.step || '')}" placeholder="¿Cuál será la primera acción?" oninput="updateTravelField('step',this.value)"${roAttr} />
            </div>
            <div class="field-card terracotta" style="margin-top:0;">
              <label class="field-label" for="travel-page-owner">Responsable / Fecha</label>
              <input spellcheck="true" lang="es" id="travel-page-owner" type="text" maxlength="160" value="${htmlEsc(pageData.owner || '')}" placeholder="Ej. Todos · Julio ${albumYear}" oninput="updateTravelField('owner',this.value)"${roAttr} />
            </div>
          </div>
        </div>
      </div>

      <div class="save-cta-bar" data-album-edit-only="1">
        <button type="button" class="btn-save-hero" onclick="saveWithToast('¡Hoja de Viajes guardada con éxito!')">
          <span>✦</span> Guardar Hoja de Viajes <span>✦</span>
        </button>
      </div>
    </section>`;

  renderWorldMapPins();
}

function updateTravelField(field, value) { if (albumSuenosReadOnly) return; appData.travelPage ||= defaultTravelPage(currentMode); appData.travelPage[field] = value; persist(); }
function updateTravelPhotoCaption(index, value) { if (albumSuenosReadOnly || !appData.travelPage?.photos?.[index]) return; appData.travelPage.photos[index].caption = value; persist(); }
function triggerTravelPhotoUpload(index) { if (!albumSuenosReadOnly) document.getElementById('travel-file-' + index)?.click(); }
function triggerTravelAppendUpload() { if (!albumSuenosReadOnly) document.getElementById('travel-append-file')?.click(); }
async function handleTravelPhotoFile(index, event) {
  if (albumSuenosReadOnly) return;
  const file = event.target.files?.[0]; event.target.value = ''; if (!file) return;
  try {
    showToast('Optimizando foto…');
    const compressed = await compressImageFile(file, 680, 62000);
    appData.travelPage.photos[index].src = compressed;
    renderTravelPage(); applyAlbumReadOnly();
    await persist({ immediate: true, successMsg: 'Foto guardada en Hoja de Viajes' });
  } catch (error) { showToast(error?.message || 'No pudimos cargar la foto.', true); }
}
async function handleTravelAppendFile(event) {
  if (albumSuenosReadOnly) return;
  const file = event.target.files?.[0]; event.target.value = ''; if (!file) return;
  appData.travelPage ||= defaultTravelPage(currentMode); appData.travelPage.photos ||= [];
  if (appData.travelPage.photos.length >= MAX_PHOTOS) { showToast(`Puedes agregar hasta ${MAX_PHOTOS} fotos en esta hoja.`, true); return; }
  try {
    showToast('Optimizando foto…');
    const compressed = await compressImageFile(file, 680, 62000);
    appData.travelPage.photos.push({ src: compressed, caption: '' });
    renderTravelPage(); applyAlbumReadOnly();
    await persist({ immediate: true, successMsg: 'Nueva foto agregada en Hoja de Viajes' });
  } catch (error) { showToast(error?.message || 'No pudimos cargar la foto.', true); }
}
function addTravelPhoto() {
  if (albumSuenosReadOnly) return;
  appData.travelPage ||= defaultTravelPage(currentMode); appData.travelPage.photos ||= [];
  if (appData.travelPage.photos.length >= MAX_PHOTOS) return;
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

function triggerAreaAppendUpload(areaIdx) {
  if (albumSuenosReadOnly) return;
  document.getElementById(`area-append-file-${areaIdx}`)?.click();
}

async function handleAreaPhotoFile(areaIdx, photoIdx, e) {
  if (albumSuenosReadOnly) return;
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;
  try {
    showToast('Optimizando foto…');
    const compressed = await compressImageFile(file, 680, 62000);
    appData.areaPages[areaIdx].photos[photoIdx].src = compressed;
    renderAreaPages();
    applyAlbumReadOnly();
    await persist({ immediate: true, successMsg: 'Foto guardada en ' + AREAS[areaIdx] });
  } catch (error) {
    showToast(error?.message || 'No pudimos cargar la foto.', true);
  }
}

async function handleAreaAppendFile(areaIdx, e) {
  if (albumSuenosReadOnly) return;
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;
  const list = appData.areaPages[areaIdx].photos;
  if (list.length >= MAX_PHOTOS) {
    showToast(`Puedes agregar hasta ${MAX_PHOTOS} fotos por área.`, true);
    return;
  }
  try {
    showToast('Optimizando foto…');
    const compressed = await compressImageFile(file, 680, 62000);
    list.push({ src: compressed, caption: '' });
    renderAreaPages();
    applyAlbumReadOnly();
    await persist({ immediate: true, successMsg: 'Nueva foto agregada en ' + AREAS[areaIdx] });
  } catch (error) {
    showToast(error?.message || 'No pudimos cargar la foto.', true);
  }
}

function addAreaPhoto(areaIdx) {
  if (albumSuenosReadOnly) return;
  const list = appData.areaPages[areaIdx].photos;
  if (list.length >= MAX_PHOTOS) return;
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

// ========== BANCO DE FOTOS MODAL (255 FOTOS REALES + 18 FALLBACK) ==========
function openPhotoBank(target) {
  if (albumSuenosReadOnly) return;
  bankTarget = target === 'cover' ? { kind: 'cover' } : target;
  const categoryKey = bankTarget?.kind === 'area'
    ? ['espiritual', 'personal', 'disfrute', 'social-familiar', 'finanzas', 'trabajo', 'pareja', 'salud', 'proposito'][bankTarget.areaIdx]
    : bankTarget?.kind === 'travel' ? 'viajes' : 'all';
  bankFilter = bankTarget?.kind === 'area' && !window.ALBUM_SUENOS_PHOTOS?.categories?.some(category => category.key === categoryKey)
    ? String(bankTarget.areaIdx) : categoryKey;
  const titleEl = document.getElementById('photo-bank-title');
  if (titleEl) {
    titleEl.textContent = bankTarget?.append
      ? 'Agregar una foto del banco (hasta 10 por hoja)'
      : 'Elige una foto para tu Álbum';
  }
  renderPhotoBankModal();
  document.getElementById('photo-bank-modal').classList.add('open');
}

function setPhotoBankFilter(filterVal) {
  bankFilter = String(filterVal);
  renderPhotoBankModal();
}

function renderPhotoBankModal() {
  const filtersEl = document.getElementById('photo-bank-filters');
  const remoteCategories = window.ALBUM_SUENOS_PHOTOS?.categories || [];
  if (filtersEl) {
    const travelCount = remoteCategories.filter(category => category.key === 'viajes-nacionales' || category.key === 'viajes-internacionales').reduce((sum, item) => sum + item.items.length, 0);
    filtersEl.innerHTML = remoteCategories.length
      ? `<button type="button" class="bank-filter-pill ${bankFilter === 'all' ? 'active' : ''}" onclick="setPhotoBankFilter('all')">Todas (${remoteCategories.reduce((sum, item) => sum + item.items.length, 0)})</button><button type="button" class="bank-filter-pill ${bankFilter === 'viajes' ? 'active' : ''}" onclick="setPhotoBankFilter('viajes')">Viajes (${travelCount})</button>` + remoteCategories.map(category =>
        `<button type="button" class="bank-filter-pill ${bankFilter === category.key ? 'active' : ''}" onclick="setPhotoBankFilter('${htmlEsc(category.key)}')">${htmlEsc(category.label)} (${category.count})</button>`).join('')
      : `<button type="button" class="bank-filter-pill ${bankFilter === 'all' ? 'active' : ''}" onclick="setPhotoBankFilter('all')">Todas (18)</button>` + AREAS.map((area, idx) =>
        `<button type="button" class="bank-filter-pill ${bankFilter === String(idx) ? 'active' : ''}" onclick="setPhotoBankFilter('${idx}')">${htmlEsc(area)}</button>`).join('');
  }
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

function applySelectedPhoto(url, title) {
  if (bankTarget?.kind === 'cover') {
    appData.coverPhoto = url;
    renderPage1();
    return true;
  }
  if (bankTarget?.kind === 'area') {
    const list = appData.areaPages[bankTarget.areaIdx]?.photos;
    if (!list) return false;
    if (bankTarget.append) {
      if (list.length >= MAX_PHOTOS) {
        showToast(`Ya tienes ${MAX_PHOTOS} fotos en esta área.`, true);
        return false;
      }
      list.push({ src: url, caption: title });
    } else {
      const slot = list[bankTarget.photoIdx];
      if (slot) {
        slot.src = url;
        if (!slot.caption || AREAS.includes(slot.caption)) slot.caption = title;
      }
    }
    renderAreaPages();
    applyAlbumReadOnly();
    return true;
  }
  if (bankTarget?.kind === 'travel') {
    appData.travelPage ||= defaultTravelPage(currentMode);
    appData.travelPage.photos ||= [];
    const list = appData.travelPage.photos;
    if (bankTarget.append) {
      if (list.length >= MAX_PHOTOS) {
        showToast(`Ya tienes ${MAX_PHOTOS} fotos en la Hoja de Viajes.`, true);
        return false;
      }
      list.push({ src: url, caption: title });
    } else {
      const slot = list[bankTarget.photoIdx];
      if (slot) {
        slot.src = url;
        if (!slot.caption) slot.caption = title;
      }
    }
    renderTravelPage();
    applyAlbumReadOnly();
    return true;
  }
  return false;
}

function selectBankPhoto(id) {
  if (albumSuenosReadOnly) return;
  const item = PHOTO_BANK.find(x => x.id === id);
  if (!item) return;
  const ok = applySelectedPhoto(svgToDataUrl(item.svg), item.name);
  closePhotoBank();
  if (ok) persist({ immediate: true, successMsg: 'Foto agregada del banco' });
}

function selectRemoteBankPhoto(category, file, title) {
  if (albumSuenosReadOnly) return;
  const url = window.ALBUM_SUENOS_PHOTOS.baseUrl.replace(/\/$/, '') + '/' + file;
  const ok = applySelectedPhoto(url, title);
  closePhotoBank();
  if (ok) persist({ immediate: true, successMsg: 'Foto agregada del banco' });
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
        persist({ immediate: true, successMsg: `¡Descubriste el reto de ${MONTHS[monthIdx]}!`, allowWhenFinalized: true });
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
  persist({ allowWhenFinalized: true });
}

function shuffleScratchDeck() {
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
  persist({ allowWhenFinalized: true });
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
  persist({ allowWhenFinalized: true });
  showToast(`🎲 Salió al azar: ${MONTHS[picked]}. ¡Raspa o revela tu reto!`);
}

function revealActiveScratch() {
  const idx = appData.scratch.activeMonth || 0;
  appData.scratch.revealed[idx] = true;
  playPaperSound();
  renderScratchPage();
  persist({ immediate: true, successMsg: `✦ Reto de ${MONTHS[idx]} descubierto`, allowWhenFinalized: true });
}

function coverActiveScratch() {
  const idx = appData.scratch.activeMonth || 0;
  appData.scratch.revealed[idx] = false;
  renderScratchPage();
  persist({ allowWhenFinalized: true });
}

// ========== PÁGINA 15: AGRADECIMIENTOS (EDITABLE Y GUARDABLE TODO EL AÑO) ==========
function renderMonths() {
  document.getElementById('months-grid').innerHTML = MONTHS.map((m, i) => {
    const item = appData.months[i] || { text: '', done: false };
    const preview = item.text
      ? htmlEsc(item.text)
      : 'Toca para escribir...';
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
  textarea.readOnly = false;
  textarea.placeholder = 'Escribe lo que agradeces en este mes...';
  const saveBtn = document.getElementById('month-modal-save');
  const cancelBtn = document.getElementById('month-modal-cancel');
  if (saveBtn) saveBtn.hidden = false;
  if (cancelBtn) cancelBtn.textContent = 'Cancelar';
  document.getElementById('month-modal').classList.add('open');
  setTimeout(() => textarea.focus(), 40);
}
function closeMonthModal() { document.getElementById('month-modal').classList.remove('open'); }
function saveMonthEntry() {
  if (editingMonthIdx === null) return;
  const txt = document.getElementById('month-modal-text').value.trim();
  appData.months[editingMonthIdx] = { text: txt, done: Boolean(txt) };
  renderMonths();
  closeMonthModal();
  persist({ immediate: true, successMsg: '¡Agradecimiento guardado!', allowWhenFinalized: true });
}

function applyAlbumReadOnly() {
  const isRo = Boolean(albumSuenosReadOnly);
  document.getElementById('album-app')?.classList.toggle('album-is-readonly', isRo);

  document.querySelectorAll('.book-page input[type="text"], .book-page textarea').forEach(el => {
    el.readOnly = isRo;
  });
  document.querySelectorAll('.book-page input[type="range"], .book-page input[type="color"], .book-page input[type="file"], .book-page select').forEach(el => {
    el.disabled = isRo;
  });
  document.querySelectorAll('.book-page button').forEach(button => {
    const action = button.getAttribute('onclick') || '';
    const keep = button.dataset.albumKeepEnabled === '1' || /downloadWheelPNG|window\.print|downloadAlbumPdf|toggleReflectionMusic/.test(action);
    button.disabled = isRo && !keep;
  });
  const fin16 = document.getElementById('btn-finalize-page16');
  if (fin16) { fin16.style.display = isRo ? 'none' : ''; }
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
  renderPage16();
  applyAlbumReadOnly();
  goToPage(currentPage, 'next');
}

window.__ALBUM_SUENOS_SET_READONLY = function (value) {
  albumSuenosReadOnly = Boolean(value);
  if (albumSuenosReadOnly) envelopeOpen = false;
  renderAll();
};

window.__ALBUM_SUENOS_RESET_DEMO = function (seedContent) {
  albumSuenosReadOnly = false;
  albumSuenosContent = normalizeAlbumContent(seedContent);
  if (window.__ALBUM_SUENOS__) {
    window.__ALBUM_SUENOS__.content = albumSuenosContent;
    window.__ALBUM_SUENOS__.readOnly = false;
  }
  currentMode = albumSuenosContent.selectedMode;
  appData = ensureClosing(albumSuenosContent.modes[currentMode]);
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


// ========== PÁGINA 16: CIERRE, ORACIÓN Y VELA ==========
function renderPage16() {
  ensureClosing(appData);
  const c = appData.closing;
  const word = document.getElementById('closing-word');
  const prayer = document.getElementById('closing-prayer');
  const gratitude = document.getElementById('closing-gratitude');
  if (word) word.value = c.word || '';
  if (prayer) prayer.value = c.prayer || '';
  if (gratitude) gratitude.value = c.gratitude || '';
  syncCandleUI();
}

function updateClosing(field, value) {
  if (albumSuenosReadOnly) return;
  ensureClosing(appData);
  if (['word','prayer','gratitude'].includes(field)) {
    appData.closing[field] = String(value || '').slice(0, field === 'word' ? 200 : field === 'prayer' ? 4000 : 2000);
    persist();
  }
}

function syncCandleUI() {
  ensureClosing(appData);
  const lit = Boolean(appData.closing.candleLitAt);
  const flame = document.getElementById('candle-flame');
  const glow = document.getElementById('candle-glow');
  const status = document.getElementById('candle-status');
  const dateEl = document.getElementById('candle-date');
  const btn = document.getElementById('btn-light-candle');
  if (flame) flame.classList.toggle('off', !lit);
  if (glow) glow.classList.toggle('on', lit);
  if (status) status.textContent = lit ? 'Vela encendida — entrega hecha' : 'Vela apagada';
  if (dateEl) {
    if (lit) {
      const d = new Date(appData.closing.candleLitAt);
      const fmt = d.toLocaleString('es-CO', { dateStyle: 'long', timeStyle: 'short' });
      dateEl.textContent = 'Momento de entrega: ' + fmt;
    } else {
      dateEl.textContent = 'Cuando la enciendas, quedará guardada la fecha de este momento de entrega.';
    }
  }
  if (btn) btn.textContent = lit ? '🕯️ Vela encendida' : '🕯️ Encender mi vela';
}

function toggleCandle() {
  ensureClosing(appData);
  if (appData.closing.candleLitAt) {
    showToast('Tu vela ya está encendida. La fecha de entrega se conserva.');
    return;
  }
  if (albumSuenosReadOnly) {
    showToast('El álbum ya está finalizado. Puedes continuar con Raspa y Gana y Agradecimientos.', true);
    return;
  }
  appData.closing.candleLitAt = Date.now();
  syncCandleUI();
  persist({ immediate: true, successMsg: '🕯️ Vela encendida. Tu momento de entrega quedó guardado.' });
}

function openAlbumGuide() {
  const m = document.getElementById('guide-modal');
  if (m) m.classList.add('open');
}
function closeAlbumGuide() {
  const m = document.getElementById('guide-modal');
  if (m) m.classList.remove('open');
}

window.updateClosing = updateClosing;
window.toggleCandle = toggleCandle;


// ========== MELODÍA DE REFLEXIÓN (vela / cierre) ==========
let reflectionMusic = { playing:false, timers:[], nodes:[] };

function stopReflectionMusic() {
  reflectionMusic.playing = false;
  reflectionMusic.timers.forEach(t => clearTimeout(t));
  reflectionMusic.timers = [];
  reflectionMusic.nodes.forEach(n => { try { n.stop?.(); } catch {} try { n.disconnect?.(); } catch {} });
  reflectionMusic.nodes = [];
  const btn = document.getElementById('btn-reflection-music');
  if (btn) btn.textContent = '🎵 Melodía de reflexión';
}

function startReflectionMusic() {
  const ctx = getAudioContext();
  if (!ctx) {
    showToast('Activa el sonido (🔊) para escuchar la melodía.', true);
    return;
  }
  stopReflectionMusic();
  reflectionMusic.playing = true;
  const btn = document.getElementById('btn-reflection-music');
  if (btn) btn.textContent = '⏸️ Pausar melodía';

  const master = ctx.createGain();
  master.gain.value = 0.0001;
  master.connect(ctx.destination);
  master.gain.linearRampToValueAtTime(0.12, ctx.currentTime + 1.2);
  reflectionMusic.nodes.push(master);

  // secuencia suave tipo reflexión (pentatónica mayor)
  const notes = [392.00, 440.00, 523.25, 587.33, 523.25, 440.00, 392.00, 329.63, 392.00, 523.25, 659.25, 587.33, 523.25, 440.00, 392.00, 523.25];
  const noteDur = 1.15;
  const loopLen = notes.length * noteDur;

  function scheduleLoop(startAt) {
    if (!reflectionMusic.playing) return;
    notes.forEach((freq, i) => {
      const t = startAt + i * noteDur;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      osc.type = 'sine';
      osc.frequency.value = freq;
      filter.type = 'lowpass';
      filter.frequency.value = 1800;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.18, t + 0.18);
      gain.gain.setValueAtTime(0.16, t + noteDur * 0.72);
      gain.gain.linearRampToValueAtTime(0.0001, t + noteDur - 0.05);
      osc.connect(filter); filter.connect(gain); gain.connect(master);
      osc.start(t);
      osc.stop(t + noteDur);
      reflectionMusic.nodes.push(osc, gain, filter);

      // armónico suave
      const osc2 = ctx.createOscillator();
      const g2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.value = freq * 2;
      g2.gain.setValueAtTime(0.0001, t);
      g2.gain.linearRampToValueAtTime(0.03, t + 0.2);
      g2.gain.linearRampToValueAtTime(0.0001, t + noteDur - 0.05);
      osc2.connect(g2); g2.connect(master);
      osc2.start(t); osc2.stop(t + noteDur);
      reflectionMusic.nodes.push(osc2, g2);
    });
    const timer = setTimeout(() => scheduleLoop(ctx.currentTime + 0.05), Math.max(200, (startAt - ctx.currentTime + loopLen - 0.2) * 1000));
    reflectionMusic.timers.push(timer);
  }

  scheduleLoop(ctx.currentTime + 0.1);
}

function toggleReflectionMusic() {
  if (reflectionMusic.playing) { stopReflectionMusic(); return; }
  // si el sonido está apagado, avisa
  if (!soundEnabled) {
    showToast('Activa el sonido (🔊) para escuchar la melodía de reflexión.', true);
    return;
  }
  startReflectionMusic();
}
window.toggleReflectionMusic = toggleReflectionMusic;

window.openAlbumGuide = openAlbumGuide;
window.closeAlbumGuide = closeAlbumGuide;

// Fix impresión: asegurar que imágenes carguen antes de imprimir
window.addEventListener('beforeprint', () => {
  document.querySelectorAll('img[loading="lazy"]').forEach(img => { img.loading = 'eager'; });
  document.querySelectorAll('img').forEach(img => {
    try { if (img.decode) img.decode().catch(() => {}); } catch {}
  });
});
