const TOTAL_PAGES = 6;
const AREAS = [
  'Espiritualidad', 'Personal', 'Disfrute', 'Social/Familia',
  'Finanzas', 'Trabajo', 'Pareja', 'Salud', 'Propósito/Sueños',
];
const MONTHS = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];
const PALETTE_CUR = ['#263F34', '#3E6B58', '#4A6FA5', '#7B5E57', '#354F52'];
const PALETTE_EXP = ['#B3904F', '#D97757', '#4EA8DE', '#679436', '#C8553D'];
const HEX_COLOR_RE = /^#[0-9a-f]{3}([0-9a-f]{3})?$/i;
const IMAGE_DATA_RE = /^data:image\/(jpeg|jpg|png|webp|svg\+xml);(base64|charset=utf-8),/i;

function getChallenges(mode) {
  const prev = albumYear - 1;
  if (mode === 'personal') {
    return [
      `Dedica 15 minutos sin pantallas esta semana para agradecer 3 aprendizajes de ${prev}.`,
      'Escribe una afirmación inspirada en Jeremías 29:11 y déjala visible en enero.',
      `Regálate una caminata en silencio para conectar con tu propósito ${albumYear}.`,
    ];
  }
  return [
    'Organicen una cena en enero donde cada uno comparta un sueño y un motivo de gratitud.',
    'Creen un frasco de bendiciones: cada domingo escriban algo bueno de la semana.',
    'Dediquen una tarde sin celulares para jugar, reír y celebrar en familia.',
  ];
}

// 5 Ilustraciones SVG curadas para el banco de fotos (100% offline)
const PHOTO_BANK = [
  {
    id: 'viajes',
    name: 'Viajes',
    svg: `<svg viewBox="0 0 320 220" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="gSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DFECF2"/><stop offset="1" stop-color="#F3E8D8"/></linearGradient></defs>
      <rect width="320" height="220" fill="url(#gSky)"/>
      <circle cx="240" cy="62" r="28" fill="#D8BF89" opacity="0.85"/>
      <path d="M0 185 L95 128 L175 178 L255 125 L320 182 L320 220 L0 220 Z" fill="#263F34"/>
      <path d="M60 66 Q90 48 122 66" stroke="#263F34" stroke-width="2" fill="none" stroke-dasharray="4 4"/>
      <polygon points="126,64 114,61 117,71" fill="#B3904F"/>
    </svg>`,
  },
  {
    id: 'hogar',
    name: 'Hogar / Familia',
    svg: `<svg viewBox="0 0 320 220" xmlns="http://www.w3.org/2000/svg">
      <rect width="320" height="220" fill="#F3E8D8"/>
      <rect y="160" width="320" height="60" fill="#DDE6DF"/>
      <polygon points="160,55 82,118 238,118" fill="#B3904F"/>
      <rect x="102" y="118" width="116" height="64" rx="4" fill="#FAF7F2" stroke="#263F34" stroke-width="2"/>
      <rect x="148" y="142" width="24" height="40" rx="3" fill="#263F34"/>
      <rect x="115" y="132" width="22" height="20" rx="2" fill="#DFECF2" stroke="#B3904F"/>
      <rect x="183" y="132" width="22" height="20" rx="2" fill="#DFECF2" stroke="#B3904F"/>
      <path d="M160 40 C150 28 140 42 160 52 C180 42 170 28 160 40Z" fill="#D97757"/>
    </svg>`,
  },
  {
    id: 'bienestar',
    name: 'Bienestar',
    svg: `<svg viewBox="0 0 320 220" xmlns="http://www.w3.org/2000/svg">
      <rect width="320" height="220" fill="#DDE6DF"/>
      <circle cx="160" cy="112" r="68" fill="#FAF7F2"/>
      <path d="M160 165 C160 165 112 136 112 88 C142 88 160 118 160 165Z" fill="#263F34"/>
      <path d="M160 165 C160 165 208 136 208 88 C178 88 160 118 160 165Z" fill="#B3904F"/>
      <circle cx="160" cy="68" r="10" fill="#D8BF89"/>
      <path d="M90 176 Q160 192 230 176" stroke="#263F34" stroke-width="2" fill="none" opacity="0.4"/>
    </svg>`,
  },
  {
    id: 'proyectos',
    name: 'Proyectos',
    svg: `<svg viewBox="0 0 320 220" xmlns="http://www.w3.org/2000/svg">
      <rect width="320" height="220" fill="#DFECF2"/>
      <rect x="65" y="140" width="38" height="50" rx="6" fill="#B3904F"/>
      <rect x="118" y="110" width="38" height="80" rx="6" fill="#5D8170"/>
      <rect x="171" y="78" width="38" height="112" rx="6" fill="#263F34"/>
      <circle cx="242" cy="66" r="18" fill="#D8BF89"/>
      <path d="M68 128 L135 90 L190 58 L240 64" stroke="#B3904F" stroke-width="3" fill="none" stroke-linecap="round"/>
    </svg>`,
  },
  {
    id: 'espiritualidad',
    name: 'Espiritualidad',
    svg: `<svg viewBox="0 0 320 220" xmlns="http://www.w3.org/2000/svg">
      <defs><radialGradient id="gSun" cx="50%" cy="45%" r="55%"><stop offset="0" stop-color="#FFF7E2"/><stop offset="1" stop-color="#F2DDD4"/></radialGradient></defs>
      <rect width="320" height="220" fill="url(#gSun)"/>
      <circle cx="160" cy="96" r="36" fill="#D8BF89"/>
      <g stroke="#B3904F" stroke-width="2.2" opacity="0.65">
        <line x1="160" y1="32" x2="160" y2="50"/><line x1="106" y1="54" x2="120" y2="66"/>
        <line x1="214" y1="54" x2="200" y2="66"/><line x1="88" y1="96" x2="108" y2="96"/>
        <line x1="212" y1="96" x2="232" y2="96"/>
      </g>
      <path d="M0 158 Q160 120 320 158 L320 220 L0 220 Z" fill="#263F34"/>
      <path d="M110 152 Q160 138 210 152" stroke="#D8BF89" stroke-width="2" fill="none"/>
    </svg>`,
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
  return IMAGE_DATA_RE.test(trimmed) ? trimmed : '';
};

function compressImageFile(file, maxDimension = 820, maxChars = 110000) {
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
          let result = attempt(width, height, 0.8);
          if (result.length > maxChars) result = attempt(Math.round(width * 0.8), Math.round(height * 0.8), 0.68);
          if (result.length > maxChars) result = attempt(Math.round(width * 0.6), Math.round(height * 0.6), 0.56);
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
let bankTarget = null; // 'cover' o índice de polaroid
let editingMonthIdx = null;
let audioCtx = null;
let participantName = '';

function defaultData(mode) {
  const fam = mode === 'familiar';
  return {
    title: fam ? `${albumYear}: Nuestro Álbum de los Sueños` : `${albumYear}: Mi Álbum de los Sueños`,
    gratitude2026: '',
    yearAnswer: '',
    coverPhoto: svgToDataUrl(PHOTO_BANK[1].svg),
    wheelCurrent: [8, 7, 7, 8, 6, 7, 7, 7, 8],
    wheelExpected: [10, 9, 9, 10, 9, 9, 9, 9, 10],
    colorCurrent: '#263F34',
    colorExpected: '#B3904F',
    letter: {
      body: '',
      signature: '',
      sealed: false,
    },
    polaroids: [
      { title: fam ? 'Viaje en familia' : 'Viaje para el alma', why: fam ? 'Crear memorias inolvidables juntos.' : 'Renovar mi energía y gratitud.', step: 'Elegir destino en enero.', owner: fam ? 'Todos · Q2' : 'Yo · Q2', photo: svgToDataUrl(PHOTO_BANK[0].svg) },
      { title: fam ? 'Hogar en armonía' : 'Bienestar integral', why: fam ? 'Disfrutar tiempo de calidad en casa.' : 'Cuidar mente, cuerpo y espíritu.', step: 'Crear una rutina semanal.', owner: fam ? 'Familia · Enero' : 'Yo · Enero', photo: svgToDataUrl(PHOTO_BANK[2].svg) },
      { title: fam ? 'Proyectos con propósito' : 'Crecimiento profesional', why: fam ? 'Apoyarnos en cada meta.' : 'Crecer con propósito y enfoque.', step: 'Definir prioridad del Q1.', owner: fam ? 'En equipo · Q1' : 'Yo · Q1', photo: svgToDataUrl(PHOTO_BANK[3].svg) },
      { title: fam ? 'Fe y esperanza' : 'Propósito y fe', why: fam ? 'Confiar en Jeremías 29:11.' : 'Caminar en paz y certeza.', step: 'Momento semanal de gratitud.', owner: fam ? `Todos · ${albumYear}` : `Yo · ${albumYear}`, photo: svgToDataUrl(PHOTO_BANK[4].svg) },
    ],
    challengeIdx: 0,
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
  const polaroids = Array.from({ length: 4 }, (_, i) => {
    const item = Array.isArray(src.polaroids) && src.polaroids[i] && typeof src.polaroids[i] === 'object'
      ? src.polaroids[i] : {};
    const def = base.polaroids[i];
    return {
      title: typeof item.title === 'string' && item.title ? item.title : def.title,
      why: typeof item.why === 'string' ? item.why : def.why,
      step: typeof item.step === 'string' ? item.step : def.step,
      owner: typeof item.owner === 'string' ? item.owner : def.owner,
      photo: safeImageUrl(item.photo) || def.photo,
    };
  });
  const months = Array.from({ length: 12 }, (_, i) => {
    const item = Array.isArray(src.months) && src.months[i] && typeof src.months[i] === 'object'
      ? src.months[i] : {};
    const txt = typeof item.text === 'string' ? item.text : '';
    return { text: txt, done: Boolean(item.done && txt.trim()) };
  });
  const letterSrc = src.letter && typeof src.letter === 'object' ? src.letter : {};
  return {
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
    polaroids,
    challengeIdx: Number.isFinite(Number(src.challengeIdx)) ? Math.max(0, Math.trunc(Number(src.challengeIdx))) : 0,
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

  const runSave = async () => {
    if (typeof window.__ALBUM_SUENOS_SAVE !== 'function') return true;
    try {
      await window.__ALBUM_SUENOS_SAVE(albumSuenosContent);
      if (successMsg) showToast(successMsg);
      return true;
    } catch (error) {
      showToast(error?.message || 'No pudimos guardar los cambios. Intenta de nuevo.', true);
      return false;
    }
  };

  if (immediate) return runSave();
  window._albumSaveTimer = setTimeout(() => { runSave(); }, 700);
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

// Cambio de modo Personal / Familiar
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

function updateField(key, val) {
  if (albumSuenosReadOnly) return;
  appData[key] = val;
  if (key === 'title') {
    document.getElementById('cover-title').textContent = val || (currentMode === 'familiar'
      ? `${albumYear}: Nuestro Álbum de los Sueños`
      : `${albumYear}: Mi Álbum de los Sueños`);
  }
  persist();
}

// Navegación con volteo 3D
function goToPage(n, dir) {
  const target = Math.max(1, Math.min(TOTAL_PAGES, n));
  const direction = dir || (target >= currentPage ? 'next' : 'prev');
  if (target !== currentPage) playPaperSound();
  currentPage = target;

  for (let i = 1; i <= TOTAL_PAGES; i++) {
    const el = document.getElementById('page-' + i);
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
  if (target === 5) requestAnimationFrame(() => initScratch(false));
}
function prevPage() { goToPage(currentPage - 1, 'prev'); }
function nextPage() { goToPage(currentPage + 1, 'next'); }

// ========== RENDER PÁGINA 1 ==========
function renderPage1() {
  const fam = currentMode === 'familiar';
  const prevYear = albumYear - 1;
  document.getElementById('btn-mode-personal').classList.toggle('active', !fam);
  document.getElementById('btn-mode-familiar').classList.toggle('active', fam);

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

  const captionOwner = participantName ? participantName : (fam ? 'Nuestro propósito' : 'Mi propósito');
  document.getElementById('cover-caption').textContent = `${captionOwner} · 31 dic ${prevYear}`;
  document.getElementById('cover-upload-label').textContent = fam ? 'Subir foto familiar' : 'Subir foto personal';

  const box = document.getElementById('cover-photo-box');
  const photo = safeImageUrl(appData.coverPhoto);
  box.innerHTML = photo
    ? `<img src="${htmlEsc(photo)}" alt="Foto de portada" />`
    : PHOTO_BANK[1].svg;
}

async function handleCoverFile(e) {
  if (albumSuenosReadOnly) return;
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;
  try {
    showToast('Optimizando foto…');
    const compressed = await compressImageFile(file, 840, 130000);
    appData.coverPhoto = compressed;
    renderPage1();
    await persist({ immediate: true, successMsg: 'Foto guardada con éxito' });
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

// ========== RENDER PÁGINA 3 (CARTA) ==========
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
}
function toggleEnvelope() { envelopeOpen = !envelopeOpen; renderPage3(); }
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

// ========== RENDER PÁGINA 4 (POLAROIDS) ==========
const WASHI_CLS = ['washi-sand', 'washi-sage', 'washi-sky', 'washi-terra'];
function renderPage4() {
  const fam = currentMode === 'familiar';
  const roAttr = albumSuenosReadOnly ? ' readonly' : '';
  document.getElementById('polaroids-title').textContent = fam
    ? `Nuestros Sueños ${albumYear}`
    : `Mis Sueños ${albumYear}`;
  document.getElementById('polaroids-grid').innerHTML = appData.polaroids.map((p, idx) => {
    const imgSrc = safeImageUrl(p.photo) || svgToDataUrl(PHOTO_BANK[idx % PHOTO_BANK.length].svg);
    const photoButtons = albumSuenosReadOnly ? '' : `
      <div class="polaroid-actions" onclick="event.stopPropagation()">
        <label class="mini-chip">Subir foto<input type="file" accept="image/*" style="display:none" onchange="uploadPolaroidFile(${idx},event)" /></label>
        <button type="button" class="mini-chip" onclick="openPhotoBank(${idx})">Banco</button>
      </div>`;
    return `
      <div>
        <div class="washi ${WASHI_CLS[idx % 4]}"></div>
        <div class="flip-scene">
          <div class="flip-card" onclick="this.classList.toggle('is-flipped')">
            <div class="flip-face flip-front">
              <div class="polaroid-img">
                <img src="${htmlEsc(imgSrc)}" alt="${htmlEsc(p.title)}" />
                ${photoButtons}
              </div>
              <div style="display:flex; justify-content:space-between; align-items:center; padding-top:8px;">
                <strong id="polaroid-front-title-${idx}" style="font-family:var(--serif); color:var(--forest); font-size:17px;">${htmlEsc(p.title)}</strong>
                <span style="font-size:11px; color:var(--gold); font-weight:700;">Girar ↻</span>
              </div>
            </div>
            <div class="flip-face flip-back" onclick="event.stopPropagation()">
              <div style="display:flex; flex-direction:column; gap:7px;">
                <input type="text" value="${htmlEsc(p.title)}" oninput="updatePolaroid(${idx},'title',this.value)" style="font-family:var(--serif); font-weight:700;"${roAttr} />
                <div>
                  <label class="field-label" style="font-size:9px; margin-bottom:3px;">${fam ? 'Por qué nos ilusiona' : 'Por qué me ilusiona'}</label>
                  <textarea rows="2" oninput="updatePolaroid(${idx},'why',this.value)" style="font-size:12px; padding:6px;"${roAttr}>${htmlEsc(p.why)}</textarea>
                </div>
                <div>
                  <label class="field-label" style="font-size:9px; margin-bottom:3px;">Primer paso en enero</label>
                  <input type="text" value="${htmlEsc(p.step)}" oninput="updatePolaroid(${idx},'step',this.value)" style="font-size:12px; padding:6px;"${roAttr} />
                </div>
                <div>
                  <label class="field-label" style="font-size:9px; margin-bottom:3px;">Responsable / Fecha</label>
                  <input type="text" value="${htmlEsc(p.owner)}" oninput="updatePolaroid(${idx},'owner',this.value)" style="font-size:12px; padding:6px;"${roAttr} />
                </div>
              </div>
              <button type="button" class="btn-light" data-album-keep-enabled="1" style="align-self:flex-end; padding:5px 12px;" onclick="this.closest('.flip-card').classList.remove('is-flipped')">Volver ↺</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function updatePolaroid(idx, field, val) {
  if (albumSuenosReadOnly) return;
  appData.polaroids[idx][field] = val;
  if (field === 'title') {
    const frontTitle = document.getElementById('polaroid-front-title-' + idx);
    if (frontTitle) frontTitle.textContent = val;
  }
  persist();
}

async function uploadPolaroidFile(idx, e) {
  if (albumSuenosReadOnly) return;
  const f = e.target.files?.[0];
  e.target.value = '';
  if (!f) return;
  try {
    showToast('Optimizando foto…');
    const compressed = await compressImageFile(f, 720, 95000);
    appData.polaroids[idx].photo = compressed;
    renderPage4();
    await persist({ immediate: true, successMsg: 'Foto guardada con éxito' });
  } catch (error) {
    showToast(error?.message || 'No pudimos cargar la foto.', true);
  }
}

// ========== BANCO DE FOTOS MODAL ==========
function openPhotoBank(target) {
  if (albumSuenosReadOnly) return;
  bankTarget = target;
  document.getElementById('photo-bank-grid').innerHTML = PHOTO_BANK.map(item => `
    <button type="button" class="bank-item" onclick="selectBankPhoto('${item.id}')">
      ${item.svg}
      <span>${item.name}</span>
    </button>
  `).join('');
  document.getElementById('photo-bank-modal').classList.add('open');
}
function closePhotoBank() { document.getElementById('photo-bank-modal').classList.remove('open'); }
function selectBankPhoto(id) {
  if (albumSuenosReadOnly) return;
  const item = PHOTO_BANK.find(x => x.id === id);
  if (!item) return;
  const url = svgToDataUrl(item.svg);
  if (bankTarget === 'cover') {
    appData.coverPhoto = url;
    renderPage1();
  } else {
    appData.polaroids[bankTarget].photo = url;
    renderPage4();
  }
  closePhotoBank();
  persist({ immediate: true, successMsg: 'Foto seleccionada del banco' });
}

// ========== PÁGINA 5: RASPA Y GANA ==========
let isScratching = false;
function initScratch(next) {
  const list = getChallenges(currentMode);
  if (next && !albumSuenosReadOnly) {
    appData.challengeIdx = (appData.challengeIdx + 1) % list.length;
    persist();
  }
  document.getElementById('scratch-text').textContent = list[appData.challengeIdx % list.length];
  document.getElementById('scratch-pct').textContent = 'Raspado: 0%';

  const canvas = document.getElementById('scratch-canvas');
  if (!canvas) return;
  const rect = canvas.parentElement.getBoundingClientRect();
  canvas.width = rect.width || 520;
  canvas.height = rect.height || 226;
  const ctx = canvas.getContext('2d');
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
  ctx.fillText('Raspa aquí con tu dedo o mouse', canvas.width / 2, canvas.height / 2 - 4);
  ctx.font = '700 11px sans-serif';
  ctx.fillText(`MICRO-RETO DE ENERO ${albumYear}`, canvas.width / 2, canvas.height / 2 + 18);

  const scratchAt = e => {
    if (!isScratching) return;
    e.preventDefault();
    const r = canvas.getBoundingClientRect();
    const pt = e.touches ? e.touches[0] : e;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(pt.clientX - r.left, pt.clientY - r.top, 24, 0, Math.PI * 2);
    ctx.fill();
  };
  const calcPct = () => {
    try {
      const d = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let zero = 0, total = 0;
      for (let i = 3; i < d.length; i += 16) { total++; if (d[i] === 0) zero++; }
      document.getElementById('scratch-pct').textContent = `Raspado: ${Math.min(100, Math.round((zero / total) * 100))}%`;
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
function resetScratch(next) {
  if (next && albumSuenosReadOnly) return;
  initScratch(next);
}

// ========== PÁGINA 6: AGRADECIMIENTOS ==========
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
  renderPage4();
  renderMonths();
  applyAlbumReadOnly();
  goToPage(currentPage, 'next');
}

window.__ALBUM_SUENOS_SET_READONLY = function (value) {
  albumSuenosReadOnly = Boolean(value);
  renderAll();
};

window.albumSuenosEditorReady = function () {
  const boot = window.__ALBUM_SUENOS__ || {};
  albumSuenosReadOnly = Boolean(boot.readOnly);
  albumYear = Number(boot.year) || 2027;
  participantName = typeof boot.participantName === 'string' ? boot.participantName.trim() : '';
  albumSuenosContent = normalizeAlbumContent(boot.content);
  if (window.__ALBUM_SUENOS__) window.__ALBUM_SUENOS__.content = albumSuenosContent;
  currentMode = albumSuenosContent.selectedMode;
  appData = albumSuenosContent.modes[currentMode];
  applyAlbumYearLabels();
  renderAll();
};
