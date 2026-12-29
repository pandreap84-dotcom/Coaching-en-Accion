// Sesión de logros · Coaching de Equipos (versión 120).
// Panel del coach, experiencia del participante (Fortalezas, Nueva Rueda Antes vs. Después,
// Saboteadores y Poderes del Sabio, Juego interactivo de los 5 Superpoderes, Observador privado),
// Explorador sobrio en memoria y generación de PDFs con marca Paola Andrea Peña.
import { explorerStages } from './explorador.js';
import { strengths as allStrengths } from './strengths.js';
import {
  logrosBrandLogo,
  logrosBrandSubtitle,
  logrosBrandTitle,
  logrosComputeSaboteurSummary,
  logrosComputeStrengthsSummary,
  logrosComputeWheelComparison,
  logrosCriticAreas,
  logrosDefaultWheelFactors,
  logrosEmptyBoard,
  logrosFormatDelta,
  logrosFormatScore,
  logrosSaboteurs,
  logrosSagePowers,
  logrosSuperpowers,
  logrosTimelineSlots,
} from './logros-model.js';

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
  ['rueda', 'Rueda y fortalezas'],
  ['saboteadores', 'Saboteadores y 5 Poderes'],
  ['observador', 'Observador'],
  ['vivo', 'Resultados en vivo'],
  ['cierre', 'Cierre'],
  ['informe', 'Informe'],
];
const logrosParticipantTabs = [
  ['rueda', '1. Fortalezas y Nueva Rueda'],
  ['saboteadores', '2. Saboteadores y Sabio'],
  ['superpoderes', '3. Juego: 5 Superpoderes'],
  ['observador', '4. Rol de Observador'],
];

const logrosEsc = value => String(value ?? '').replace(/[&<>"']/g, character =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
const logrosToken = () => crypto.randomUUID().replaceAll('-', '');
const logrosBlankData = () => ({
  satisfaction: '',
  confianza: '', preguntas: '', respeto: '', escucha: '',
  otrasPreguntas: '', diferente: '', mejor: '', resultados: '', recomendaciones: '',
  declaration: false,
});
const logrosNormalizeData = value => {
  const input = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  const data = logrosBlankData();
  if (logrosSatisfaction.some(([key]) => key === input.satisfaction)) data.satisfaction = input.satisfaction;
  for (const [key] of [...logrosFactors, ...logrosOpen]) {
    if (typeof input[key] === 'string') data[key] = input[key];
  }
  data.declaration = input.declaration === true;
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

// ---------------------------------------------------------------------------
// Canvas interactivo de Rueda Comparativa (Antes vs. Después)
// ---------------------------------------------------------------------------
function logrosDrawComparativeWheel(canvas, comparison) {
  if (!canvas || !comparison?.rows?.length) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  const cx = w / 2;
  const cy = h / 2 + 4;
  const radius = Math.min(w, h) * 0.32;
  const rows = comparison.rows;
  const total = rows.length;
  const pointAt = (idx, val) => {
    const angle = -Math.PI / 2 + (idx * Math.PI * 2) / total;
    const r = (radius * val) / 10;
    return [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r];
  };
  for (let level = 2; level <= 10; level += 2) {
    ctx.beginPath();
    rows.forEach((_, i) => {
      const [px, py] = pointAt(i, level);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.strokeStyle = level === 10 ? '#b7a68d' : '#e5dccd';
    ctx.lineWidth = level === 10 ? 2 : 1.2;
    ctx.stroke();
  }
  ctx.fillStyle = '#19352e';
  ctx.font = '600 17px "Segoe UI", Arial, sans-serif';
  rows.forEach((row, i) => {
    const [ox, oy] = pointAt(i, 10);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(ox, oy);
    ctx.strokeStyle = '#d8ccb9';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    const angle = -Math.PI / 2 + (i * Math.PI * 2) / total;
    const lx = cx + Math.cos(angle) * (radius + 28);
    const ly = cy + Math.sin(angle) * (radius + 24);
    ctx.textAlign = Math.cos(angle) > 0.2 ? 'left' : Math.cos(angle) < -0.2 ? 'right' : 'center';
    const words = row.name.split(/\s+/);
    const lines = [];
    for (const word of words) {
      const last = lines.at(-1);
      if (last && (last + ' ' + word).length <= 18) lines[lines.length - 1] += ' ' + word;
      else lines.push(word);
    }
    lines.slice(0, 2).forEach((line, rowIdx) => ctx.fillText(line, lx, ly + rowIdx * 19));
  });
  const initPts = rows.map((r, i) => (typeof r.initial === 'number' ? pointAt(i, r.initial) : null));
  if (initPts.every(Boolean)) {
    ctx.save();
    ctx.beginPath();
    initPts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.closePath();
    ctx.fillStyle = 'rgba(174, 133, 65, 0.14)';
    ctx.fill();
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = '#ae8541';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#ae8541';
    initPts.forEach(([px, py]) => { ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.fill(); });
  }
  const curPts = rows.map((r, i) => (typeof r.current === 'number' ? pointAt(i, r.current) : null));
  if (curPts.every(Boolean)) {
    ctx.save();
    ctx.beginPath();
    curPts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.closePath();
    ctx.fillStyle = 'rgba(16, 62, 53, 0.22)';
    ctx.fill();
    ctx.strokeStyle = '#103e35';
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#103e35';
    curPts.forEach(([px, py]) => { ctx.beginPath(); ctx.arc(px, py, 5.8, 0, Math.PI * 2); ctx.fill(); });
  }
  ctx.beginPath();
  ctx.arc(cx, cy, 44, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#103e35';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#103e35';
  ctx.font = '700 26px "Segoe UI", Arial, sans-serif';
  const centerNum = comparison.currentAverage !== null ? logrosFormatScore(comparison.currentAverage) : logrosFormatScore(comparison.initialAverage);
  ctx.fillText(centerNum, cx, cy + 4);
  ctx.fillStyle = '#5d6b65';
  ctx.font = '600 12px "Segoe UI", Arial, sans-serif';
  ctx.fillText(comparison.currentAverage !== null ? 'CIERRE' : 'INICIAL', cx, cy + 22);
}

// ---------------------------------------------------------------------------
// Formularios compartidos: Observador, Saboteadores/Sabio y 5 Superpoderes
// ---------------------------------------------------------------------------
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
  return '<div class="logros-observer-fields">' +
    '<fieldset class="logros-fieldset"><legend>Nivel de satisfacción con el proceso de coaching</legend>' +
    '<div class="logros-choice-group" role="radiogroup" aria-label="Nivel de satisfacción">' + satisfaction + '</div></fieldset>' +
    '<fieldset class="logros-fieldset"><legend>Factores de observación</legend><div class="logros-factor-grid">' + factors + '</div></fieldset>' +
    '<fieldset class="logros-fieldset"><legend>Preguntas abiertas</legend>' + open + '</fieldset>' +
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
  data.declaration = Boolean(form.querySelector('[name="' + prefix + '-declaration"]')?.checked);
  return data;
}

function logrosObserverReadHtml(rawData) {
  const data = logrosNormalizeData(rawData);
  const qa = fields => '<dl class="logros-qa">' + fields.map(([key, label]) =>
    '<div><dt>' + logrosEsc(label) + '</dt><dd>' + logrosEsc(data[key] || 'Sin respuesta') + '</dd></div>').join('') + '</dl>';
  return '<div class="logros-read">' +
    '<p><strong>Nivel de satisfacción:</strong> ' + logrosEsc(logrosSatisfactionLabel(data.satisfaction)) + '</p>' +
    '<h4>Factores de observación</h4>' + qa(logrosFactors) +
    '<h4>Preguntas abiertas</h4>' + qa(logrosOpen) +
    '</div>';
}

function logrosWheelSummaryHtml(comparison, wheelNote = '') {
  const rows = comparison?.rows || [];
  const deltaCls = comparison?.deltaAverage > 0 ? 'logros-delta-up' : comparison?.deltaAverage < 0 ? 'logros-delta-down' : '';
  return '<div class="logros-stats">' +
    '<article class="logros-stat"><span class="logros-stat-label">Rueda inicial</span><strong>' + logrosEsc(logrosFormatScore(comparison?.initialAverage)) + ' / 10</strong></article>' +
    '<article class="logros-stat"><span class="logros-stat-label">Nueva Rueda (cierre)</span><strong>' + logrosEsc(logrosFormatScore(comparison?.currentAverage)) + ' / 10</strong><span class="logros-stat-note">' + (comparison?.voterCount || 0) + ' calificaciones</span></article>' +
    '<article class="logros-stat"><span class="logros-stat-label">Variación promedio</span><strong class="' + deltaCls + '">' + logrosEsc(logrosFormatDelta(comparison?.deltaAverage)) + '</strong></article>' +
    '</div>' +
    (wheelNote ? '<p class="small muted">' + logrosEsc(wheelNote) + '</p>' : '') +
    '<canvas class="logros-wheel-canvas" data-logros-wheel-canvas width="880" height="720" role="img" aria-label="Rueda comparativa inicial y de cierre del equipo"></canvas>' +
    '<div class="logros-wheel-legend"><span><i class="logros-dot" style="background:#ae8541"></i>Rueda inicial</span>' +
    '<span><i class="logros-dot" style="background:#103e35"></i>Nueva calificación de cierre</span></div>' +
    '<div class="score-wrap"><table class="rating-table"><thead><tr><th>Factor</th><th>Inicial</th><th>Cierre</th><th>Cambio</th></tr></thead><tbody>' +
    rows.map(r => '<tr><td>' + logrosEsc(r.name) + '</td><td>' + logrosEsc(logrosFormatScore(r.initial)) + '</td><td><strong>' +
      logrosEsc(logrosFormatScore(r.current)) + '</strong></td><td class="' +
      (r.delta > 0 ? 'logros-delta-up' : r.delta < 0 ? 'logros-delta-down' : '') + '">' + logrosEsc(logrosFormatDelta(r.delta)) + '</td></tr>').join('') +
    '</tbody></table></div>';
}

const logrosSpUiState = {
  sound: true,
  expanded: false,
  customOpen: {},
  shuffledDecks: {},
  activeDeck: '',
  justFlipped: '',
  spotlight: '',
  timerSeconds: 180,
  timerRunning: false,
  timerInterval: null,
};

function logrosSpDeckOrder(powerId) {
  if (!Array.isArray(logrosSpUiState.shuffledDecks[powerId])) {
    logrosSpUiState.shuffledDecks[powerId] = [0, 1, 2, 3, 4];
  }
  return logrosSpUiState.shuffledDecks[powerId];
}

function logrosSpShuffleOrder(powerId) {
  const arr = [0, 1, 2, 3, 4];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  logrosSpUiState.shuffledDecks[powerId] = arr;
  return arr;
}

function logrosSpNoiseBuffer(ctx, duration = 0.25) {
  const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

function logrosSpPlayTone(kind) {
  if (!logrosSpUiState.sound) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!logrosSpPlayTone.ctx) logrosSpPlayTone.ctx = new Ctx();
    const ctx = logrosSpPlayTone.ctx;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const now = ctx.currentTime;
    const playNote = (freq, start, dur, vol = 0.045, type = 'sine') => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + start);
      gain.gain.setValueAtTime(0.0001, now + start);
      gain.gain.exponentialRampToValueAtTime(vol, now + start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + dur + 0.02);
    };
    const playNoiseBurst = (start, dur, freq, q, vol) => {
      const src = ctx.createBufferSource();
      src.buffer = logrosSpNoiseBuffer(ctx, Math.max(0.04, dur + 0.02));
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(freq, now + start);
      filter.Q.setValueAtTime(q, now + start);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now + start);
      gain.gain.exponentialRampToValueAtTime(vol, now + start + Math.min(0.006, dur * 0.25));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
      src.connect(filter).connect(gain).connect(ctx.destination);
      src.start(now + start);
      src.stop(now + start + dur + 0.015);
    };
    if (kind === 'shuffle') {
      // Riffle realista de baraja de cartas (cascada rápida + golpe final al cuadrar el mazo)
      let t = 0;
      for (let i = 0; i < 16; i++) {
        const freq = 2200 + (i * 95) + (Math.random() * 450);
        playNoiseBurst(t, 0.018, freq, 2.2, 0.085 + (i > 12 ? 0.02 : 0));
        t += 0.02 + Math.max(0, (16 - i) * 0.0012);
      }
      playNoiseBurst(t + 0.03, 0.055, 420, 1.1, 0.09);
    } else if (kind === 'flip') {
      // Deslizamiento breve de carta + campana suave
      playNoiseBurst(0, 0.055, 2400, 1.5, 0.07);
      playNote(440, 0.03, 0.14, 0.042, 'sine');
      playNote(659.2, 0.09, 0.22, 0.038, 'sine');
    } else if (kind === 'tick') {
      playNoiseBurst(0, 0.016, 2900, 2.5, 0.05);
      playNote(520, 0, 0.045, 0.02, 'triangle');
    } else if (kind === 'drop') {
      playNoiseBurst(0, 0.035, 900, 1.3, 0.06);
      playNote(493.9, 0.02, 0.12, 0.036, 'sine');
      playNote(659.2, 0.08, 0.18, 0.035, 'sine');
    } else if (kind === 'celebrate' || kind === 'complete') {
      // Aplausos cálidos + fanfarria festiva al completar el juego
      for (let i = 0; i < 40; i++) {
        const start = (i * 0.062) + (Math.random() * 0.045);
        const envelope = start < 0.45 ? (start / 0.45) : start > 1.85 ? Math.max(0.15, (2.7 - start) / 0.85) : 1;
        const clapFreq = 1050 + Math.random() * 1250;
        playNoiseBurst(start, 0.032 + Math.random() * 0.022, clapFreq, 1.35, 0.075 * envelope);
      }
      [
        [523.25, 0.05, 0.28], [659.25, 0.16, 0.28], [783.99, 0.27, 0.3],
        [1046.5, 0.4, 0.55], [783.99, 0.58, 0.25], [1046.5, 0.72, 0.75],
        [1318.5, 0.74, 0.72],
      ].forEach(([f, st, dur]) => playNote(f, st, dur, 0.048, 'sine'));
    }
  } catch {}
}

function logrosSpLaunchConfetti() {
  try {
    const layer = document.createElement('div');
    layer.className = 'sp-confetti-layer';
    layer.setAttribute('aria-hidden', 'true');
    const palette = ['#155648', '#c29a53', '#7a4b7d', '#b05a3c', '#2c5a7a', '#f4cf7a'];
    for (let i = 0; i < 44; i++) {
      const piece = document.createElement('span');
      piece.className = 'sp-confetti-piece';
      piece.style.left = (Math.random() * 100).toFixed(2) + '%';
      piece.style.background = palette[i % palette.length];
      piece.style.setProperty('--cf-dur', (1.9 + Math.random() * 1.2).toFixed(2) + 's');
      piece.style.setProperty('--cf-delay', (Math.random() * 0.45).toFixed(2) + 's');
      piece.style.setProperty('--cf-drift', Math.round((Math.random() - 0.5) * 180) + 'px');
      piece.style.setProperty('--cf-spin', Math.round((Math.random() > 0.5 ? 1 : -1) * (360 + Math.random() * 540)) + 'deg');
      layer.append(piece);
    }
    document.body.append(layer);
    setTimeout(() => layer.remove(), 3400);
  } catch {}
}

function logrosSuperpowerSvg(id, size = 22) {
  const paths = {
    intuicion: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z" fill="currentColor" opacity=".2"/><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3zM18.5 16l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" fill="none"/>',
    emociones: '<path d="M12 20s-7-4.4-7-10a4.2 4.2 0 0 1 7-3.1A4.2 4.2 0 0 1 19 10c0 5.6-7 10-7 10z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" fill="currentColor" fill-opacity=".18"/>',
    accion: '<path d="M13 2L4.5 13h6.2L9.5 22 19.5 10.5h-6.2L13 2z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" fill="currentColor" fill-opacity=".18"/>',
    pensamientos: '<circle cx="12" cy="12" r="3" fill="currentColor" fill-opacity=".22" stroke="currentColor" stroke-width="1.6"/><circle cx="5.5" cy="7" r="2" stroke="currentColor" stroke-width="1.5" fill="none"/><circle cx="18.5" cy="7" r="2" stroke="currentColor" stroke-width="1.5" fill="none"/><circle cx="6.5" cy="18" r="2" stroke="currentColor" stroke-width="1.5" fill="none"/><circle cx="18" cy="17.5" r="2" stroke="currentColor" stroke-width="1.5" fill="none"/><path d="M7.2 8.2l2.5 2M16.8 8.2l-2.5 2M8 16.5l2.2-2.2M16.4 16.1l-2.3-2" stroke="currentColor" stroke-width="1.5"/>',
    palabras: '<path d="M4 6.5A3.5 3.5 0 0 1 7.5 3h9A3.5 3.5 0 0 1 20 6.5v6A3.5 3.5 0 0 1 16.5 16H11l-4.5 4v-4H7.5A3.5 3.5 0 0 1 4 12.5v-6z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" fill="currentColor" fill-opacity=".16"/><path d="M8.5 8.5h7M8.5 11.5h4.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  };
  return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" aria-hidden="true">' + (paths[id] || paths.intuicion) + '</svg>';
}

function logrosSpCardQuestion(power, card) {
  const custom = typeof card?.customQuestion === 'string' ? card.customQuestion.trim() : '';
  return custom || power.cards[card?.cardIndex] || power.cards[0];
}

function logrosSpOrderedSlotPowers(sp, slotId) {
  return logrosSuperpowers
    .map((p, idx) => ({ p, order: Number.isInteger(sp.cards?.[p.id]?.order) ? sp.cards[p.id].order : idx }))
    .filter(({ p }) => sp.cards?.[p.id]?.slot === slotId)
    .sort((a, b) => a.order - b.order)
    .map(({ p }) => p);
}

function logrosSpFormatTimer(sec) {
  const m = Math.floor(Math.max(0, sec) / 60);
  const s = Math.max(0, sec) % 60;
  return m + ':' + String(s).padStart(2, '0');
}

function logrosSuperpowersBoardHtml(board, { editable = true } = {}) {
  const sp = board?.superpowers || logrosEmptyBoard().superpowers;
  const placedPowers = logrosTimelineSlots.flatMap(([slotId]) => logrosSpOrderedSlotPowers(sp, slotId));
  const drawnCount = logrosSuperpowers.filter(p => sp.cards?.[p.id]?.drawn).length;
  const placedCount = placedPowers.length;
  const fanAngles = [[-14, 7], [-7, 2], [0, 0], [7, 2], [14, 7]];
  const hasActiveDeck = Boolean(logrosSpUiState.activeDeck);

  const medallions = '<div class="sp-medallions" role="navigation" aria-label="Progreso de los Cinco Superpoderes">' +
    logrosSuperpowers.map(power => {
      const card = sp.cards?.[power.id] || {};
      const slotInfo = logrosTimelineSlots.find(([sid]) => sid === card.slot);
      const cls = card.slot ? ' is-placed' : card.drawn ? ' is-drawn' : '';
      const statusText = slotInfo ? slotInfo[1].split('·')[0].trim() + ' ✓' : card.drawn ? 'Revelada' : 'Boca abajo';
      return '<button type="button" class="sp-medallion' + cls + '" data-sp-jump="' + power.id + '" style="--power-accent:' + power.accent + ';--power-tint:' + power.tint + '">' +
        '<span class="sp-medallion-icon">' + logrosSuperpowerSvg(power.id, 16) + '</span>' +
        '<span class="sp-medallion-text"><strong>' + logrosEsc(power.name) + '</strong><span>' + logrosEsc(statusText) + '</span></span></button>';
    }).join('') + '</div>';

  const toolbar = '<div class="sp-toolbar">' +
    (editable
      ? '<button type="button" class="sp-tool-btn primary" data-sp-shuffle-all>✦ Barajar los 5 mazos</button>' +
        '<button type="button" class="sp-tool-btn gold" data-sp-roulette>◎ Elegir poder al azar</button>' +
        (drawnCount > 0 ? '<button type="button" class="sp-tool-btn" data-sp-reset-all>↺ Poner todos boca abajo</button>' : '')
      : '') +
    '<button type="button" class="sp-tool-btn' + (logrosSpUiState.sound ? ' active' : '') + '" data-sp-sound>' +
    (logrosSpUiState.sound ? '♪ Sonido: Sí' : '♪ Sonido: No') + '</button>' +
    '<span class="sp-timer-group">' +
      '<button type="button" class="sp-tool-btn' + (logrosSpUiState.timerRunning ? ' active' : '') + '" data-sp-timer-toggle>' +
        '⏱ <span class="sp-timer-display" data-sp-timer-val>' + logrosSpFormatTimer(logrosSpUiState.timerSeconds) + '</span>' +
      '</button>' +
      '<button type="button" class="sp-tool-btn" data-sp-timer-reset title="Reiniciar 3:00">↻</button>' +
    '</span>' +
    '<button type="button" class="sp-tool-btn' + (logrosSpUiState.expanded ? ' active' : '') + '" data-sp-expand>' +
    (logrosSpUiState.expanded ? '✕ Salir de mesa en grande' : '⤢ Modo mesa en grande') + '</button>' +
    '</div>';

  const decks = '<div class="sp-deck-grid' + (hasActiveDeck ? ' has-active-deck' : '') + '">' + logrosSuperpowers.map(power => {
    const card = sp.cards?.[power.id] || { cardIndex: 0, drawn: false, answer: '', slot: '', customQuestion: '', order: 0 };
    const question = logrosSpCardQuestion(power, card);
    const isCustom = Boolean(card.customQuestion && card.customQuestion.trim());
    const showCustomInput = Boolean(logrosSpUiState.customOpen[power.id]);
    const isFlipped = Boolean(card.drawn);
    const revealCls = logrosSpUiState.justFlipped === power.id ? ' just-revealed' : '';
    const activeCls = logrosSpUiState.activeDeck === power.id ? ' is-deck-active' : '';
    const spotCls = logrosSpUiState.spotlight === power.id ? ' is-spotlight' : '';

    const fanHtml = '<div class="sp-fan" aria-label="Abanico de 5 cartas boca abajo de ' + logrosEsc(power.name) + '">' +
      fanAngles.map(([rot, ty], pos) =>
        '<button type="button" class="sp-fan-card" data-sp-pick="' + power.id + '" data-sp-pos="' + pos + '"' +
        ' style="--fan-rot:' + rot + 'deg;--fan-y:' + ty + 'px"' + (editable ? '' : ' disabled') +
        ' title="Elegir carta ' + (pos + 1) + ' boca abajo">' + (pos + 1) + '</button>'
      ).join('') + '</div>';

    return '<div class="sp-stage' + (isFlipped ? ' is-flipped' : '') + revealCls + activeCls + spotCls + '" data-sp-stage="' + power.id + '"' +
      ' style="--power-accent:' + power.accent + ';--power-tint:' + power.tint + '">' +
      '<div class="sp-card-3d">' +
        '<div class="sp-face sp-face-back">' +
          '<div class="sp-back-top"><span class="sp-back-badge">Mazo · 5 cartas</span><span class="sp-back-badge">' +
          (logrosSpUiState.activeDeck === power.id ? '✦ Barajado · Elegir' : 'Boca abajo') + '</span></div>' +
          '<div><div class="sp-back-emblem">' + logrosSuperpowerSvg(power.id, 28) + '</div>' +
            '<h4 class="sp-back-title">' + logrosEsc(power.name) + '</h4>' +
            '<p class="sp-back-sub">' + logrosEsc(power.summary) + '</p></div>' +
          '<div>' + fanHtml +
            '<p class="sp-back-sub" style="margin:.35rem 0 .45rem;font-size:.75rem">Elige una carta del abanico para voltearla en 3D</p>' +
            (editable
              ? '<div class="sp-back-actions">' +
                  '<button type="button" class="sp-back-btn" data-sp-shuffle="' + power.id + '">Barajar mazo ↻</button>' +
                  '<button type="button" class="sp-back-btn solid" data-sp-draw="' + power.id + '">Destapar al azar ✦</button>' +
                '</div>'
              : '') +
          '</div>' +
        '</div>' +
        '<article class="sp-face sp-face-front"' + (editable ? ' draggable="true" data-sp-drag="' + power.id + '"' : '') + '>' +
          '<div class="sp-front-head">' +
            '<div class="sp-front-id"><span class="sp-front-icon">' + logrosSuperpowerSvg(power.id, 16) + '</span>' +
              '<h4 class="sp-front-title">' + logrosEsc(power.name) + '</h4></div>' +
            (editable ? '<span class="sp-drag-hint" title="Arrastra esta carta hacia Pasado, Presente o Futuro">⋮⋮ Arrastra</span>' : '') +
          '</div>' +
          '<div class="sp-question-box">' +
            '<div class="sp-question-meta"><span>' + (isCustom ? '★ Carta comodín del equipo' : 'Carta ' + (card.cardIndex + 1) + ' de ' + power.cards.length) + '</span>' +
              (card.slot ? '<span>En ' + logrosEsc(card.slot) + '</span>' : '<span>Sin ubicar</span>') + '</div>' +
            '<p class="sp-question-text">«' + logrosEsc(question) + '»</p>' +
          '</div>' +
          (editable
            ? '<div class="sp-front-tools">' +
                '<button type="button" class="sp-mini-btn" data-sp-draw="' + power.id + '">Otra carta ↻</button>' +
                '<button type="button" class="sp-mini-btn" data-sp-toggle-custom="' + power.id + '">' + (showCustomInput ? 'Cerrar comodín' : 'Carta comodín ✎') + '</button>' +
                '<button type="button" class="sp-mini-btn" data-sp-flip-back="' + power.id + '">Voltear mazo</button>' +
              '</div>'
            : '') +
          (editable && showCustomInput
            ? '<div class="sp-custom-wrap"><label class="small"><strong>Pregunta propia del equipo</strong> (deja vacío para usar la carta del mazo)' +
                '<input type="text" data-sp-custom="' + power.id + '" maxlength="300" value="' + logrosEsc(card.customQuestion || '') + '" placeholder="¿Qué pregunta propia queremos hacernos desde ' + logrosEsc(power.name) + '?"></label></div>'
            : '') +
          '<textarea class="sp-answer-area" data-sp-answer="' + power.id + '" rows="2" maxlength="800"' + (editable ? '' : ' disabled') +
          ' placeholder="Conversen y anoten aquí el hallazgo o acuerdo del equipo…">' + logrosEsc(card.answer || '') + '</textarea>' +
          '<div class="sp-slot-pills" role="group" aria-label="Ubicar ' + logrosEsc(power.name) + ' en la Línea de Tiempo">' +
          logrosTimelineSlots.map(([slotId, slotTitle]) =>
            '<button type="button" class="logros-slot-pill' + (card.slot === slotId ? ' active' : '') + '" data-sp-slot="' + power.id + '" data-sp-val="' + slotId + '"' +
            (editable ? '' : ' disabled') + '>' + logrosEsc(slotTitle.split('·')[0].trim()) + '</button>'
          ).join('') + '</div>' +
        '</article>' +
      '</div></div>';
  }).join('') + '</div>';

  const timelineCols = logrosTimelineSlots.map(([slotId, slotTitle, slotDesc], colIdx) => {
    const items = logrosSpOrderedSlotPowers(sp, slotId);
    const prevSlot = colIdx > 0 ? logrosTimelineSlots[colIdx - 1][0] : '';
    const nextSlot = colIdx < logrosTimelineSlots.length - 1 ? logrosTimelineSlots[colIdx + 1][0] : '';
    return '<div class="logros-timeline-col" data-sp-dropzone="' + slotId + '">' +
      '<h4><span>' + logrosEsc(slotTitle) + '</span><span class="sp-tl-count">' + items.length + '</span></h4>' +
      '<p class="small muted" style="margin:0">' + logrosEsc(slotDesc) + '</p>' +
      (items.length
        ? items.map((p, idx) => {
          const c = sp.cards[p.id];
          const qText = logrosSpCardQuestion(p, c);
          return '<div class="sp-tl-card" style="--power-accent:' + p.accent + ';--power-tint:' + p.tint + '"' +
            (editable ? ' draggable="true" data-sp-drag="' + p.id + '"' : '') + '>' +
            '<div class="sp-tl-card-head"><strong>' + logrosSuperpowerSvg(p.id, 14) + ' ' + logrosEsc(p.name) + '</strong>' +
            (editable
              ? '<span class="sp-tl-controls">' +
                  (prevSlot ? '<button type="button" class="sp-tl-ctrl" data-sp-slot="' + p.id + '" data-sp-val="' + prevSlot + '" title="Mover a ' + prevSlot + '">←</button>' : '') +
                  (idx > 0 ? '<button type="button" class="sp-tl-ctrl" data-sp-move="' + p.id + '" data-sp-dir="-1" title="Subir orden">↑</button>' : '') +
                  (idx < items.length - 1 ? '<button type="button" class="sp-tl-ctrl" data-sp-move="' + p.id + '" data-sp-dir="1" title="Bajar orden">↓</button>' : '') +
                  (nextSlot ? '<button type="button" class="sp-tl-ctrl" data-sp-slot="' + p.id + '" data-sp-val="' + nextSlot + '" title="Mover a ' + nextSlot + '">→</button>' : '') +
                  '<button type="button" class="sp-tl-ctrl" data-sp-slot="' + p.id + '" data-sp-val="' + slotId + '" title="Quitar de la línea">×</button>' +
                '</span>'
              : '') +
            '</div>' +
            '<div>' + logrosEsc(c.answer || qText) + '</div></div>';
        }).join('')
        : '<div class="sp-tl-empty">Arrastra aquí una carta revelada o pulsa «' + logrosEsc(slotTitle.split('·')[0].trim()) + '»</div>') +
      '</div>';
  }).join('');

  const sequencePanel = placedPowers.length >= 2
    ? '<div class="sp-sequence-panel' + (placedPowers.length === 5 ? ' is-complete' : '') + '">' +
        '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:.5rem">' +
          '<strong>' + (placedPowers.length === 5 ? '🎉 ¡Secuencia completa de los 5 Superpoderes del equipo!' : 'Secuencia en construcción (' + placedPowers.length + ' de 5 poderes ubicados)') + '</strong>' +
          (placedPowers.length === 5 ? '<button type="button" class="sp-tool-btn gold" data-sp-celebrate>🎉 Aplaudir y celebrar</button>' : '') +
        '</div>' +
        '<div class="sp-seq-chain">' + placedPowers.map((p, idx) =>
          (idx > 0 ? '<span class="sp-seq-arrow">→</span>' : '') +
          '<span class="sp-seq-chip" style="--power-accent:' + p.accent + '">' + logrosSuperpowerSvg(p.id, 13) + ' ' + logrosEsc(p.name) + '</span>'
        ).join('') + '</div>' +
        '<p class="small muted" style="margin:0">Pueden mover y reordenar las cartas cuantas veces quieran hasta abrazar su secuencia. Miren sus cartas en <em>Futuro</em>: ¿las sienten inspiradoras para dar el siguiente paso?</p>' +
      '</div>'
    : '';

  return '<div class="logros-superpowers sp-tabletop' + (logrosSpUiState.expanded ? ' is-expanded' : '') + '" data-logros-sp-root>' +
    '<div class="sp-head-row"><div>' +
      '<p class="logros-eyebrow" style="margin:0">Mesa de Juego Interactiva · Tus Cinco Poderes</p>' +
      '<h3>Los Cinco Superpoderes y Línea de Tiempo</h3>' +
      '<p class="small muted" style="margin:0">Barajen los mazos, elijan una carta boca abajo del abanico para voltearla en 3D, conversen su pregunta y <strong>arrastren cada carta</strong> hacia Pasado · Presente · Futuro (' + drawnCount + '/5 reveladas · ' + placedCount + '/5 en línea).</p>' +
    '</div></div>' +
    toolbar +
    medallions +
    '<label class="field" style="margin:0">Horizonte del equipo (Nómbralo y aduéñate)<input data-sp-theme maxlength="260" value="' + logrosEsc(sp.theme || '') + '"' +
    (editable ? '' : ' disabled') + ' placeholder="Ej. Cómo sostendremos nuestra comunicación y acuerdos tras el coaching"></label>' +
    decks +
    '<div class="sp-timeline-wrap">' +
      '<h4 style="margin:0;color:var(--coaching-green)">Tablero de Línea de Tiempo · Arrastra y ordena tu secuencia</h4>' +
      '<div class="sp-timeline-rail" aria-hidden="true"></div>' +
      '<div class="logros-timeline">' + timelineCols + '</div>' +
    '</div>' +
    sequencePanel +
    '<label class="field" style="margin:0">Plan de continuidad del equipo<textarea data-sp-plan rows="3" maxlength="1500"' + (editable ? '' : ' disabled') +
    ' placeholder="¿Qué rituales, hábitos y acuerdos sostendremos tras el cierre?">' + logrosEsc(sp.continuityPlan || '') + '</textarea></label>' +
    (editable ? '<div class="actions logros-actions"><button class="button primary" type="button" data-sp-save>Guardar Mesa de los 5 Superpoderes</button></div>' : '') +
    '</div>';
}

function logrosBindSuperpowersGame(container, { getBoard, setBoard, rerender, onSave, editable = true }) {
  const spRoot = container.querySelector('[data-logros-sp-root]');
  if (!spRoot) return;
  if (logrosSpUiState.justFlipped) {
    setTimeout(() => {
      logrosSpUiState.justFlipped = '';
      spRoot.querySelectorAll('.just-revealed').forEach(el => el.classList.remove('just-revealed'));
    }, 800);
  }

  const syncDraft = () => readBoardDraftFromContainer(spRoot, getBoard());
  const celebrate = () => {
    logrosSpPlayTone('celebrate');
    logrosSpLaunchConfetti();
  };
  const placeCard = (powerId, targetSlot) => {
    const next = syncDraft();
    const cur = next.superpowers.cards[powerId];
    if (!cur) return;
    const prevSlot = cur.slot;
    const prevTotalPlaced = logrosSuperpowers.filter(p => next.superpowers.cards[p.id]?.slot).length;
    if (prevSlot === targetSlot) {
      cur.slot = '';
    } else {
      cur.drawn = true;
      cur.slot = targetSlot;
      const inSlot = logrosSuperpowers
        .map(p => next.superpowers.cards[p.id])
        .filter(c => c && c.slot === targetSlot && c !== cur);
      const maxOrder = inSlot.reduce((m, c) => Math.max(m, Number.isInteger(c.order) ? c.order : 0), -1);
      cur.order = maxOrder + 1;
    }
    const totalPlaced = logrosSuperpowers.filter(p => next.superpowers.cards[p.id]?.slot).length;
    if (totalPlaced === 5 && prevTotalPlaced < 5) {
      celebrate();
    } else {
      logrosSpPlayTone('drop');
    }
    setBoard(next);
    rerender();
  };

  const revealCard = (powerId, chosenIdx = null) => {
    const power = logrosSuperpowers.find(p => p.id === powerId);
    if (!power) return;
    const next = syncDraft();
    const cur = next.superpowers.cards[powerId] || { cardIndex: 0, drawn: false, answer: '', slot: '', customQuestion: '', order: 0 };
    let nextIdx = chosenIdx;
    if (!Number.isInteger(nextIdx) || nextIdx < 0 || nextIdx >= power.cards.length) {
      nextIdx = Math.floor(Math.random() * power.cards.length);
      if (cur.drawn && power.cards.length > 1 && nextIdx === cur.cardIndex) nextIdx = (cur.cardIndex + 1) % power.cards.length;
    }
    next.superpowers.cards[powerId] = { ...cur, drawn: true, cardIndex: nextIdx };
    logrosSpUiState.justFlipped = powerId;
    logrosSpUiState.activeDeck = '';
    logrosSpUiState.spotlight = '';
    logrosSpPlayTone('flip');
    setBoard(next);
    rerender();
  };

  spRoot.querySelectorAll('[data-sp-jump]').forEach(btn => {
    btn.addEventListener('click', () => {
      const stage = spRoot.querySelector('[data-sp-stage="' + btn.dataset.spJump + '"]');
      if (!stage) return;
      stage.scrollIntoView({ behavior: 'smooth', block: 'center' });
      stage.classList.add('is-spotlight');
      setTimeout(() => stage.classList.remove('is-spotlight'), 900);
    });
  });

  spRoot.querySelector('[data-sp-celebrate]')?.addEventListener('click', celebrate);

  spRoot.querySelector('[data-sp-sound]')?.addEventListener('click', () => {
    logrosSpUiState.sound = !logrosSpUiState.sound;
    if (logrosSpUiState.sound) logrosSpPlayTone('tick');
    setBoard(syncDraft());
    rerender();
  });

  spRoot.querySelector('[data-sp-expand]')?.addEventListener('click', () => {
    logrosSpUiState.expanded = !logrosSpUiState.expanded;
    setBoard(syncDraft());
    rerender();
  });

  if (logrosSpUiState.expanded) {
    const onEsc = event => {
      if (event.key === 'Escape' && logrosSpUiState.expanded) {
        logrosSpUiState.expanded = false;
        document.removeEventListener('keydown', onEsc);
        if (document.body.contains(spRoot)) {
          setBoard(syncDraft());
          rerender();
        }
      }
    };
    document.addEventListener('keydown', onEsc, { once: true });
  }

  const refreshTimerDisplay = () => {
    const el = spRoot.querySelector('[data-sp-timer-val]');
    if (el) el.textContent = logrosSpFormatTimer(logrosSpUiState.timerSeconds);
  };
  if (logrosSpUiState.timerInterval) {
    clearInterval(logrosSpUiState.timerInterval);
    logrosSpUiState.timerInterval = null;
  }
  if (logrosSpUiState.timerRunning) {
    logrosSpUiState.timerInterval = setInterval(() => {
      if (!document.body.contains(spRoot)) {
        clearInterval(logrosSpUiState.timerInterval);
        logrosSpUiState.timerInterval = null;
        return;
      }
      if (logrosSpUiState.timerSeconds > 0) {
        logrosSpUiState.timerSeconds--;
        refreshTimerDisplay();
        if (logrosSpUiState.timerSeconds === 0) {
          logrosSpUiState.timerRunning = false;
          logrosSpPlayTone('celebrate');
          clearInterval(logrosSpUiState.timerInterval);
          logrosSpUiState.timerInterval = null;
        }
      }
    }, 1000);
  }
  spRoot.querySelector('[data-sp-timer-toggle]')?.addEventListener('click', () => {
    if (logrosSpUiState.timerSeconds <= 0) logrosSpUiState.timerSeconds = 180;
    logrosSpUiState.timerRunning = !logrosSpUiState.timerRunning;
    setBoard(syncDraft());
    rerender();
  });
  spRoot.querySelector('[data-sp-timer-reset]')?.addEventListener('click', () => {
    logrosSpUiState.timerRunning = false;
    logrosSpUiState.timerSeconds = 180;
    setBoard(syncDraft());
    rerender();
  });

  if (!editable) return;

  spRoot.querySelector('[data-sp-reset-all]')?.addEventListener('click', () => {
    const next = syncDraft();
    logrosSuperpowers.forEach(p => {
      if (next.superpowers.cards[p.id]) next.superpowers.cards[p.id].drawn = false;
    });
    logrosSpUiState.activeDeck = '';
    logrosSpPlayTone('shuffle');
    setBoard(next);
    rerender();
  });

  spRoot.querySelector('[data-sp-shuffle-all]')?.addEventListener('click', () => {
    logrosSpUiState.activeDeck = '';
    spRoot.querySelector('.sp-deck-grid')?.classList.remove('has-active-deck');
    spRoot.querySelectorAll('.is-deck-active').forEach(el => el.classList.remove('is-deck-active'));
    logrosSpPlayTone('shuffle');
    const next = syncDraft();
    logrosSuperpowers.forEach((p, idx) => {
      logrosSpShuffleOrder(p.id);
      const stage = spRoot.querySelector('[data-sp-stage="' + p.id + '"]');
      if (stage) {
        setTimeout(() => {
          stage.classList.remove('is-shuffling');
          void stage.offsetWidth;
          stage.classList.add('is-shuffling');
          setTimeout(() => stage.classList.remove('is-shuffling'), 620);
        }, idx * 80);
      }
      if (!next.superpowers.cards[p.id]?.drawn) {
        next.superpowers.cards[p.id].cardIndex = logrosSpDeckOrder(p.id)[0];
      }
    });
    setBoard(next);
  });

  spRoot.querySelectorAll('[data-sp-shuffle]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.spShuffle;
      logrosSpShuffleOrder(id);
      logrosSpUiState.activeDeck = id;
      logrosSpPlayTone('shuffle');
      const grid = spRoot.querySelector('.sp-deck-grid');
      grid?.classList.add('has-active-deck');
      spRoot.querySelectorAll('[data-sp-stage]').forEach(el => {
        const isTarget = el.dataset.spStage === id;
        el.classList.toggle('is-deck-active', isTarget);
        const badge = el.querySelectorAll('.sp-back-badge')[1];
        if (badge) badge.textContent = isTarget ? '✦ Barajado · Elegir' : 'Boca abajo';
      });
      const stage = spRoot.querySelector('[data-sp-stage="' + id + '"]');
      if (stage) {
        stage.classList.remove('is-shuffling');
        void stage.offsetWidth;
        stage.classList.add('is-shuffling');
        stage.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setTimeout(() => stage.classList.remove('is-shuffling'), 620);
      }
    });
  });

  spRoot.querySelector('[data-sp-roulette]')?.addEventListener('click', btnEv => {
    const btn = btnEv.currentTarget;
    btn.disabled = true;
    const currentBoard = syncDraft();
    const undrawn = logrosSuperpowers.filter(p => !currentBoard.superpowers.cards?.[p.id]?.drawn);
    const pool = undrawn.length ? undrawn : logrosSuperpowers;
    const winner = pool[Math.floor(Math.random() * pool.length)];
    const steps = 11 + Math.floor(Math.random() * 5);
    const allStages = logrosSuperpowers.map(p => ({ id: p.id, el: spRoot.querySelector('[data-sp-stage="' + p.id + '"]') }));
    let step = 0;
    const run = () => {
      allStages.forEach(s => s.el?.classList.remove('is-spotlight', 'is-deck-active'));
      const chosen = step === steps ? allStages.find(s => s.id === winner.id) : allStages[step % allStages.length];
      chosen?.el?.classList.add(step === steps ? 'is-deck-active' : 'is-spotlight');
      logrosSpPlayTone(step === steps ? 'shuffle' : 'tick');
      if (step < steps) {
        step++;
        const delay = 70 + Math.round((step / steps) * (step / steps) * 210);
        setTimeout(run, delay);
      } else {
        logrosSpUiState.activeDeck = winner.id;
        spRoot.querySelector('.sp-deck-grid')?.classList.add('has-active-deck');
        chosen?.el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        btn.disabled = false;
      }
    };
    run();
  });

  spRoot.querySelectorAll('[data-sp-pick]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.spPick;
      const pos = Number(btn.dataset.spPos) || 0;
      const order = logrosSpDeckOrder(id);
      revealCard(id, order[pos % order.length]);
    });
  });

  spRoot.querySelectorAll('[data-sp-draw]').forEach(btn => {
    btn.addEventListener('click', () => revealCard(btn.dataset.spDraw));
  });

  spRoot.querySelectorAll('[data-sp-flip-back]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.spFlipBack;
      const next = syncDraft();
      if (next.superpowers.cards[id]) {
        next.superpowers.cards[id].drawn = false;
      }
      logrosSpUiState.activeDeck = id;
      logrosSpPlayTone('shuffle');
      setBoard(next);
      rerender();
    });
  });

  spRoot.querySelectorAll('[data-sp-toggle-custom]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.spToggleCustom;
      const next = syncDraft();
      logrosSpUiState.customOpen[id] = !logrosSpUiState.customOpen[id];
      setBoard(next);
      rerender();
    });
  });

  spRoot.querySelectorAll('[data-sp-slot]').forEach(btn => {
    btn.addEventListener('click', () => placeCard(btn.dataset.spSlot, btn.dataset.spVal));
  });

  spRoot.querySelectorAll('[data-sp-move]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.spMove;
      const dir = Number(btn.dataset.spDir);
      const next = syncDraft();
      const slot = next.superpowers.cards[id]?.slot;
      if (!slot) return;
      const ordered = logrosSpOrderedSlotPowers(next.superpowers, slot);
      const pos = ordered.findIndex(p => p.id === id);
      const targetPos = pos + dir;
      if (pos < 0 || targetPos < 0 || targetPos >= ordered.length) return;
      const swap = ordered[targetPos];
      ordered[targetPos] = ordered[pos];
      ordered[pos] = swap;
      ordered.forEach((p, idx) => { next.superpowers.cards[p.id].order = idx; });
      logrosSpPlayTone('tick');
      setBoard(next);
      rerender();
    });
  });

  let draggedPowerId = '';
  spRoot.querySelectorAll('[data-sp-drag]').forEach(el => {
    el.addEventListener('dragstart', event => {
      if (event.target.closest('textarea, input, button')) {
        event.preventDefault();
        return;
      }
      draggedPowerId = el.dataset.spDrag || '';
      event.dataTransfer?.setData('text/plain', draggedPowerId);
      if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
      el.classList.add('is-dragging');
    });
    el.addEventListener('dragend', () => {
      draggedPowerId = '';
      el.classList.remove('is-dragging');
      spRoot.querySelectorAll('.is-dragover').forEach(z => z.classList.remove('is-dragover'));
    });
  });
  spRoot.querySelectorAll('[data-sp-dropzone]').forEach(zone => {
    zone.addEventListener('dragover', event => {
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
      zone.classList.add('is-dragover');
    });
    zone.addEventListener('dragleave', () => zone.classList.remove('is-dragover'));
    zone.addEventListener('drop', event => {
      event.preventDefault();
      zone.classList.remove('is-dragover');
      const pid = event.dataTransfer?.getData('text/plain') || draggedPowerId;
      const targetSlot = zone.dataset.spDropzone;
      if (pid && targetSlot) {
        const next = syncDraft();
        const cur = next.superpowers.cards[pid];
        if (cur && cur.slot !== targetSlot) placeCard(pid, targetSlot);
      }
    });
  });

  spRoot.querySelector('[data-sp-save]')?.addEventListener('click', async () => {
    const next = syncDraft();
    setBoard(next);
    const totalPlaced = logrosSuperpowers.filter(p => next.superpowers.cards[p.id]?.slot).length;
    if (totalPlaced === 5) celebrate();
    if (onSave) await onSave(next);
  });
}

function logrosSageBoardHtml(board, sabSummary, { editable = true } = {}) {
  const antidotes = Array.isArray(board?.sageAntidotes) && board.sageAntidotes.length
    ? board.sageAntidotes
    : [{ saboteurId: sabSummary?.ranking?.[0]?.id || 'evasor', sagePowerId: 'explorar', teamAction: '' }];
  const maxSab = Math.max(1, ...(sabSummary?.ranking || []).map(r => r.count));
  const bars = (sabSummary?.ranking || []).length
    ? '<div class="logros-bars">' + sabSummary.ranking.map(item => {
      const info = logrosSaboteurs.find(s => s.id === item.id);
      const pct = Math.round((item.count / maxSab) * 100);
      return '<div class="logros-bar-row"><span class="logros-bar-label">' + logrosEsc(info?.name || item.id) + '</span>' +
        '<span class="logros-bar-track"><span class="logros-bar-fill" style="width:' + pct + '%;background:#ae8541"></span></span>' +
        '<span class="logros-bar-value">' + item.count + '</span></div>';
    }).join('') + '</div>'
    : '<p class="small muted">Aún no hay registros en el radar de saboteadores del equipo.</p>';

  return '<div data-logros-sage-root>' +
    '<h3>Radar de Saboteadores y 5 Poderes del Sabio</h3>' +
    bars +
    '<label class="field">Señal amable anti-saboteador del equipo<input data-sage-signal maxlength="260" value="' + logrosEsc(board?.saboteurSignal || '') + '"' +
    (editable ? '' : ' disabled') + ' placeholder="Ej. «Modo Sabio: pausa de 30 segundos»"></label>' +
    '<h4>Matriz Saboteador → Poder del Sabio</h4>' +
    '<p class="small muted">Emparejen los saboteadores dominantes con los 5 Poderes del Sabio (<em>Empatizar, Explorar, Innovar, Navegar, Activar</em>).</p>' +
    antidotes.map((item, idx) => {
      const sage = logrosSagePowers.find(p => p.id === item.sagePowerId) || logrosSagePowers[0];
      return '<div class="logros-antidote-row" data-antidote-idx="' + idx + '"><div class="logros-form-grid">' +
        '<label class="field">Saboteador<select data-ant-sab="' + idx + '"' + (editable ? '' : ' disabled') + '>' +
        logrosSaboteurs.map(s => '<option value="' + s.id + '"' + (s.id === item.saboteurId ? ' selected' : '') + '>' + logrosEsc(s.name) + '</option>').join('') +
        '</select></label>' +
        '<label class="field">Poder del Sabio<select data-ant-sage="' + idx + '"' + (editable ? '' : ' disabled') + '>' +
        logrosSagePowers.map(p => '<option value="' + p.id + '"' + (p.id === item.sagePowerId ? ' selected' : '') + '>' + logrosEsc(p.name + ' · ' + p.game) + '</option>').join('') +
        '</select></label></div>' +
        '<p class="small muted" style="margin:0">' + logrosEsc(sage.when + ' ' + sage.actionHint) + '</p>' +
        '<label class="field">Cómo lo aplicaremos en el equipo<input data-ant-action="' + idx + '" maxlength="450" value="' + logrosEsc(item.teamAction || '') + '"' +
        (editable ? '' : ' disabled') + ' placeholder="Acción concreta para neutralizar este saboteador"></label>' +
        (editable ? '<div><button class="button logros-mini" type="button" data-ant-remove="' + idx + '">Quitar</button></div>' : '') +
        '</div>';
    }).join('') +
    (editable ? '<div class="actions logros-actions"><button class="button" type="button" data-ant-add>+ Agregar antídoto</button>' +
      '<button class="button primary" type="button" data-sage-save>Guardar acuerdos del Sabio</button></div>' : '') +
    '</div>';
}

function readBoardDraftFromContainer(container, currentBoard) {
  const next = structuredClone(currentBoard || logrosEmptyBoard());
  const sig = container.querySelector('[data-sage-signal]');
  if (sig) next.saboteurSignal = sig.value.trim();
  const antRows = [...container.querySelectorAll('[data-antidote-idx]')];
  if (antRows.length) {
    next.sageAntidotes = antRows.map(row => {
      const idx = row.dataset.antidoteIdx;
      return {
        saboteurId: container.querySelector('[data-ant-sab="' + idx + '"]')?.value || 'evasor',
        sagePowerId: container.querySelector('[data-ant-sage="' + idx + '"]')?.value || 'explorar',
        teamAction: (container.querySelector('[data-ant-action="' + idx + '"]')?.value || '').trim(),
      };
    });
  }
  const theme = container.querySelector('[data-sp-theme]');
  if (theme) next.superpowers.theme = theme.value.trim();
  const plan = container.querySelector('[data-sp-plan]');
  if (plan) next.superpowers.continuityPlan = plan.value.trim();
  container.querySelectorAll('[data-sp-answer]').forEach(area => {
    const id = area.dataset.spAnswer;
    if (next.superpowers.cards[id]) next.superpowers.cards[id].answer = area.value.trim();
  });
  container.querySelectorAll('[data-sp-custom]').forEach(inp => {
    const id = inp.dataset.spCustom;
    if (next.superpowers.cards[id]) next.superpowers.cards[id].customQuestion = inp.value.trim();
  });
  return next;
}

// ---------------------------------------------------------------------------
// Generación de PDFs con membrete oficial Paola Andrea Peña + Rueda comparativa
// ---------------------------------------------------------------------------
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

function logrosPdfWriter(pdf, runningSubtitle) {
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 18;
  const width = pageWidth - margin * 2;
  const green = '#103e35';
  const dark = '#19352e';
  const muted = '#455951';
  const gold = '#ae8541';
  let y = 34;

  const mark = () => {
    const xy = (px, py) => [margin + px * 0.23, 8.5 + py * 0.23];
    for (const { color, line, paths } of logrosBrandLogo) {
      const curve = pts => ({ op: 'c', c: [...xy(...pts.slice(2, 4)), ...xy(...pts.slice(4, 6)), ...xy(...pts.slice(6, 8))] });
      const start = pts => ({ op: 'm', c: xy(...pts.slice(0, 2)) });
      pdf.setDrawColor(color).setFillColor(color).setLineWidth(0.55);
      if (line) pdf.path(paths.flatMap(pts => [start(pts), curve(pts)])).stroke();
      else pdf.path([start(paths[0]), ...paths.map(curve), { op: 'h' }]).fill();
    }
    pdf.setFont('helvetica', 'bold').setFontSize(12.5).setTextColor(dark);
    pdf.text(logrosBrandTitle, margin + 14.5, 14.5);
    pdf.setFont('helvetica', 'normal').setFontSize(7.2).setTextColor(muted);
    pdf.text(logrosBrandSubtitle.split('').join(' '), margin + 14.5, 19.3);
    pdf.setFont('helvetica', 'normal').setFontSize(8).setTextColor(gold);
    pdf.text(runningSubtitle, pageWidth - margin, 19.3, { align: 'right' });
    pdf.setDrawColor(gold).setLineWidth(0.3).line(margin, 23.5, pageWidth - margin, 23.5);
    y = 33;
  };
  const ensure = space => {
    if (y + space > pageHeight - 17) {
      pdf.addPage();
      mark();
    }
  };
  const write = (value, { size = 10, bold = false, italic = false, color = dark, indent = 0, gap = 2 } = {}) => {
    const style = bold ? 'bold' : italic ? 'italic' : 'normal';
    const lines = pdf.splitTextToSize(String(value ?? ''), width - indent);
    const height = size * 0.46;
    for (const line of lines) {
      ensure(height + 1);
      pdf.setFont('helvetica', style).setFontSize(size).setTextColor(color);
      pdf.text(line, margin + indent, y);
      y += height;
    }
    y += gap;
  };
  const heading = value => {
    ensure(14);
    y += 2;
    pdf.setFillColor('#f7f4ee').roundedRect(margin, y - 4.4, width, 7.8, 1.4, 1.4, 'F');
    pdf.setFont('helvetica', 'bold').setFontSize(11.5).setTextColor(green);
    pdf.text(value, margin + 3, y + 0.8);
    y += 7.2;
  };
  const labelValue = (label, value) => {
    write(label, { size: 9.4, bold: true, color: green, gap: 0.4 });
    write(value === undefined || value === null || value === '' ? '-' : String(value), { size: 9.8, color: muted, gap: 2.3 });
  };
  const divider = () => {
    ensure(7);
    pdf.setDrawColor('#e7e0d5').setLineWidth(0.25).line(margin, y, margin + width, y);
    y += 4;
  };
  const drawWheel = comparison => {
    const rows = comparison?.rows || [];
    if (!rows.length) return;
    ensure(92);
    const cx = pageWidth / 2;
    const cy = y + 38;
    const radius = 27;
    const total = rows.length;
    const pointAt = (i, v) => {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / total;
      const r = (radius * v) / 10;
      return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    };
    for (const level of [2, 4, 6, 8, 10]) {
      const pts = rows.map((_, i) => pointAt(i, level));
      pdf.setDrawColor(level === 10 ? '#b7a68d' : '#e5dccd').setLineWidth(level === 10 ? 0.35 : 0.2);
      for (let i = 0; i < pts.length; i++) {
        const next = pts[(i + 1) % pts.length];
        pdf.line(pts[i][0], pts[i][1], next[0], next[1]);
      }
    }
    pdf.setFont('helvetica', 'normal').setFontSize(7).setTextColor(dark);
    for (let i = 0; i < total; i++) {
      const outer = pointAt(i, 10);
      pdf.setDrawColor('#d8ccb9').setLineWidth(0.2).line(cx, cy, outer[0], outer[1]);
      const a = -Math.PI / 2 + (i * Math.PI * 2) / total;
      const lx = cx + Math.cos(a) * (radius + 6);
      const ly = cy + Math.sin(a) * (radius + 5);
      const align = Math.cos(a) > 0.2 ? 'left' : Math.cos(a) < -0.2 ? 'right' : 'center';
      const label = rows[i].name.length > 26 ? rows[i].name.slice(0, 25) + '…' : rows[i].name;
      pdf.text(label, lx, ly + 1, { align });
    }
    const initPts = rows.map((r, i) => (typeof r.initial === 'number' ? pointAt(i, r.initial) : null));
    if (initPts.every(Boolean)) {
      pdf.setDrawColor(gold).setLineWidth(0.75);
      if (typeof pdf.setLineDashPattern === 'function') pdf.setLineDashPattern([1.5, 1.2], 0);
      for (let i = 0; i < initPts.length; i++) {
        const next = initPts[(i + 1) % initPts.length];
        pdf.line(initPts[i][0], initPts[i][1], next[0], next[1]);
      }
      if (typeof pdf.setLineDashPattern === 'function') pdf.setLineDashPattern([], 0);
      pdf.setFillColor(gold);
      for (const [px, py] of initPts) pdf.circle(px, py, 0.9, 'F');
    }
    const curPts = rows.map((r, i) => (typeof r.current === 'number' ? pointAt(i, r.current) : null));
    if (curPts.every(Boolean)) {
      pdf.setDrawColor(green).setLineWidth(0.9);
      for (let i = 0; i < curPts.length; i++) {
        const next = curPts[(i + 1) % curPts.length];
        pdf.line(curPts[i][0], curPts[i][1], next[0], next[1]);
      }
      pdf.setFillColor(green);
      for (const [px, py] of curPts) pdf.circle(px, py, 1.05, 'F');
    }
    pdf.setFillColor('#ffffff').setDrawColor(green).setLineWidth(0.3).circle(cx, cy, 7.2, 'FD');
    pdf.setFont('helvetica', 'bold').setFontSize(8.2).setTextColor(green);
    const val = comparison.currentAverage !== null ? logrosFormatScore(comparison.currentAverage) : logrosFormatScore(comparison.initialAverage);
    pdf.text(val, cx, cy + 1, { align: 'center' });
    pdf.setFont('helvetica', 'normal').setFontSize(5.4).setTextColor(muted);
    pdf.text(comparison.currentAverage !== null ? 'CIERRE' : 'INICIAL', cx, cy + 3.8, { align: 'center' });
    y = cy + radius + 13;
    pdf.setFont('helvetica', 'normal').setFontSize(8).setTextColor(muted);
    pdf.setFillColor(gold).rect(margin, y - 2.3, 4, 2, 'F');
    pdf.text('Rueda inicial (' + logrosFormatScore(comparison.initialAverage) + ')', margin + 6, y);
    pdf.setFillColor(green).rect(margin + 58, y - 2.3, 4, 2, 'F');
    pdf.text('Cierre (' + logrosFormatScore(comparison.currentAverage) + ' · ' + (comparison.voterCount || 0) + ' votos)', margin + 64, y);
    if (comparison.deltaAverage !== null) {
      pdf.setFont('helvetica', 'bold').setTextColor(green);
      pdf.text('Variación: ' + logrosFormatDelta(comparison.deltaAverage), pageWidth - margin, y, { align: 'right' });
    }
    y += 6.5;
  };
  const finish = () => {
    const total = pdf.getNumberOfPages();
    for (let page = 1; page <= total; page++) {
      pdf.setPage(page);
      pdf.setFont('helvetica', 'normal').setFontSize(8.4).setTextColor(muted);
      pdf.text(logrosBrandTitle + ' · Sesión de logros · Confidencial', margin, pageHeight - 9);
      pdf.text(page + ' / ' + total, pageWidth - margin, pageHeight - 9, { align: 'right' });
    }
  };
  mark();
  return { write, heading, labelValue, divider, drawWheel, finish, muted, green, gold };
}

function logrosObservadorPdf(Pdf, { session, observation, draftLabel = '' }) {
  const data = logrosNormalizeData(observation.data);
  const pdf = new Pdf({ format: 'a4', unit: 'mm', compress: true });
  const writer = logrosPdfWriter(pdf, 'El Cliente en el rol de Observador');
  const { muted } = writer;
  writer.write('El Cliente en el rol de Observador', { size: 17, bold: true, color: writer.green, gap: 2 });
  if (draftLabel) writer.write(draftLabel, { size: 9.5, bold: true, color: '#855f29', gap: 3 });
  writer.labelValue('Organización', session.organization);
  writer.labelValue('Equipo', session.teamName);
  writer.labelValue('Coach', session.coachName || logrosBrandTitle);
  writer.labelValue('Fecha', logrosFormatDate(session.sessionDate));
  if (session.leaderName) writer.labelValue('Líder de equipo', session.leaderName);
  writer.labelValue('Integrante', observation.name);
  writer.divider();
  writer.write('Estimado cliente: para mí como coach es importante establecer un alto nivel de confiabilidad con usted. ' +
    'Le invito a evaluar de forma constructiva su experiencia de coaching; le agradezco su claridad y honestidad.', { color: muted });
  writer.heading('Nivel de satisfacción con el proceso de coaching');
  writer.write(logrosSatisfactionLabel(data.satisfaction), { gap: 3 });
  writer.heading('Factores de observación');
  for (const [key, label] of logrosFactors) writer.labelValue(label, data[key]);
  writer.heading('Preguntas abiertas');
  for (const [key, label] of logrosOpen) writer.labelValue(label, data[key]);
  writer.divider();
  writer.labelValue('Firma Líder de Equipo', session.leaderName ? session.leaderName + ' (registro del coach)' : '______________________________');
  writer.labelValue('Firma Integrante Equipo', observation.name +
    (observation.submittedAt ? ' - Enviado el ' + logrosFormatDateTime(observation.submittedAt) : ' - Sin enviar'));
  writer.finish();
  return pdf;
}

function logrosInformePdf(Pdf, session, { includeObserver = true } = {}) {
  const pdf = new Pdf({ format: 'a4', unit: 'mm', compress: true });
  const writer = logrosPdfWriter(pdf, includeObserver ? 'Informe consolidado (Coach)' : 'Informe de cierre del equipo');
  const { muted, green } = writer;
  const summary = session.summary;
  const submitted = session.observations.filter(observation => observation.submittedAt);
  const comp = session.wheelComparison || logrosComputeWheelComparison(session.wheelBaseline, []);
  const board = session.board || logrosEmptyBoard();
  const sp = board.superpowers || logrosEmptyBoard().superpowers;

  writer.write('Informe de Cierre · Sesión de Logros', { size: 17.5, bold: true, color: green, gap: 1.5 });
  writer.write('Coaching de Equipos · Verificación de logros, Rueda comparativa y plan de continuidad', { size: 9.8, color: muted, gap: 4 });
  writer.labelValue('Organización', session.organization);
  writer.labelValue('Equipo', session.teamName);
  writer.labelValue('Coach', session.coachName || logrosBrandTitle);
  if (session.leaderName) writer.labelValue('Líder de equipo', session.leaderName);
  writer.labelValue('Fecha de la sesión', logrosFormatDate(session.sessionDate));
  writer.labelValue('Código de la sesión', session.code);
  writer.divider();

  // 1. Evolución Rueda de Equipos
  writer.heading('1. Evolución de la Rueda de Equipos (Antes vs. Después)');
  writer.drawWheel(comp);
  for (const row of comp.rows) {
    writer.write(row.name + ': Inicial ' + logrosFormatScore(row.initial) + ' → Cierre ' + logrosFormatScore(row.current) +
      ' (' + logrosFormatDelta(row.delta) + ')', { size: 9, color: muted, indent: 2, gap: 1.2 });
  }
  if (session.strengthsSummary?.length) {
    writer.write('Fortalezas más activadas por el equipo: ' +
      session.strengthsSummary.slice(0, 8).map(item => item.name + ' (' + item.count + ')').join(' · '),
      { bold: true, color: green, size: 9.4, gap: 2.5 });
  }

  // 2. Saboteadores y Poderes del Sabio
  writer.heading('2. Saboteadores y 5 Poderes del Sabio');
  if (session.saboteurSummary?.ranking?.length) {
    writer.write('Saboteadores más reportados: ' + session.saboteurSummary.ranking.map(item => {
      const info = logrosSaboteurs.find(s => s.id === item.id);
      return (info?.name || item.id) + ' (' + item.count + ')';
    }).join(' · '), { bold: true, size: 9.4, gap: 1.5 });
  } else {
    writer.write('Sin registros de saboteadores aún.', { color: muted, size: 9.2 });
  }
  if (board.saboteurSignal) writer.labelValue('Señal amable anti-saboteador del equipo', board.saboteurSignal);
  for (const item of board.sageAntidotes || []) {
    const sab = logrosSaboteurs.find(s => s.id === item.saboteurId)?.name || item.saboteurId;
    const sage = logrosSagePowers.find(p => p.id === item.sagePowerId);
    writer.write(sab + ' → ' + (sage ? sage.name + ' (' + sage.game + ')' : item.sagePowerId), { bold: true, size: 9.2, indent: 2, gap: 0.5 });
    if (item.teamAction) writer.write(item.teamAction, { size: 9, color: muted, indent: 4, gap: 1.8 });
  }

  // 3. Juego de los 5 Superpoderes
  writer.heading('3. Juego de los Cinco Superpoderes y Plan de Continuidad');
  if (sp.theme) writer.labelValue('Horizonte asumido por el equipo', sp.theme);
  const seqNames = [];
  for (const [slotId, slotTitle] of logrosTimelineSlots) {
    const placed = logrosSpOrderedSlotPowers(sp, slotId);
    if (!placed.length) continue;
    writer.write(slotTitle, { bold: true, color: green, size: 9.8, gap: 1 });
    for (const p of placed) {
      seqNames.push(p.name);
      const c = sp.cards[p.id];
      const qLabel = c.customQuestion ? c.customQuestion + ' (Carta comodín)' : logrosSpCardQuestion(p, c);
      writer.write(p.name + ': ' + qLabel, { bold: true, size: 9, indent: 2, gap: 0.4 });
      writer.write(c.answer || 'Sin respuesta registrada.', { size: 9, color: muted, indent: 4, gap: 1.6 });
    }
  }
  if (seqNames.length >= 2) writer.labelValue('Secuencia elegida por el equipo', seqNames.join(' → '));
  if (sp.continuityPlan) writer.labelValue('Plan de continuidad del equipo', sp.continuityPlan);

  // 4. Repaso, avances y cierre
  writer.heading('4. Repaso, avances y acto de cierre');
  for (const [kind, label] of logrosNoteKinds) {
    const notes = session.notes.filter(note => note.kind === kind);
    if (!notes.length) continue;
    writer.write(label, { bold: true, gap: 1 });
    for (const note of notes) writer.write('- ' + note.note, { color: muted, indent: 2, gap: 1.4 });
  }
  writer.labelValue('Motivación y retroalimentación', session.closing.feedback);
  writer.labelValue('Gratitud', session.closing.gratitude);
  writer.labelValue('Compromiso', session.closing.commitment);

  // 5. Observador (solo en versión completa del coach)
  if (includeObserver) {
    writer.heading('5. Formatos «El Cliente en el rol de Observador» (Privado Coach)');
    writer.labelValue('Formatos enviados', summary.submitted + ' de ' + summary.members);
    for (const [key, label] of logrosSatisfaction) {
      const count = summary.satisfaction[key] || 0;
      const percent = summary.submitted ? Math.round(count * 100 / summary.submitted) : 0;
      writer.write(label + ': ' + count + ' (' + percent + '%)', { size: 9, color: muted, indent: 2, gap: 1 });
    }
    submitted.forEach((observation, index) => {
      const data = logrosNormalizeData(observation.data);
      writer.divider();
      writer.write((index + 1) + '. ' + observation.name + (observation.source === 'paper' ? ' (registrado en papel)' : ''),
        { size: 11, bold: true, color: green, gap: 1.5 });
      writer.labelValue('Nivel de satisfacción', logrosSatisfactionLabel(data.satisfaction));
      for (const [key, label] of logrosFactors) writer.labelValue(label, data[key]);
      for (const [key, label] of logrosOpen) writer.labelValue(label, data[key]);
    });
  }
  writer.finish();
  return pdf;
}

async function logrosDownloadObservador(session, observation, draftLabel = '') {
  const Pdf = await logrosPdfLibrary();
  const pdf = logrosObservadorPdf(Pdf, { session, observation, draftLabel });
  pdf.save(logrosFileName(session.teamName + '-' + observation.name, '-observador.pdf'));
}
async function logrosDownloadInforme(session, { includeObserver = true } = {}) {
  const Pdf = await logrosPdfLibrary();
  const pdf = logrosInformePdf(Pdf, session, { includeObserver });
  pdf.save(logrosFileName(session.teamName, includeObserver ? '-informe-logros-coach.pdf' : '-informe-logros-equipo.pdf'));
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
function logrosParticipantIntroHtml(access, context) {
  return '<section class="panel logros-intro">' +
    '<p class="logros-eyebrow">Sesión de logros · Cierre de Coaching de Equipos</p>' +
    '<h2>' + logrosEsc(access.teamName) + '</h2>' +
    '<dl class="logros-meta">' +
    '<div><dt>Organización</dt><dd>' + logrosEsc(access.organization) + '</dd></div>' +
    '<div><dt>Coach</dt><dd>' + logrosEsc(access.coachName || logrosBrandTitle) + '</dd></div>' +
    '<div><dt>Fecha</dt><dd>' + logrosEsc(logrosFormatDate(access.sessionDate)) + '</dd></div>' +
    (access.leaderName ? '<div><dt>Líder de equipo</dt><dd>' + logrosEsc(access.leaderName) + '</dd></div>' : '') +
    '</dl>' +
    (context?.retos?.focus ? '<p class="small" style="margin:.6rem 0 0"><strong>Foco del proceso:</strong> ' + logrosEsc(context.retos.focus) +
      (context.retos.smartGoal ? ' · <strong>Meta:</strong> ' + logrosEsc(context.retos.smartGoal) : '') + '</p>' : '') +
    (context?.reinvencion?.bridgeToLogros ? '<p class="small muted" style="margin:.25rem 0 0"><strong>Puente desde Reinvención:</strong> ' + logrosEsc(context.reinvencion.bridgeToLogros) + '</p>' : '') +
    '</section>';
}

function logrosParticipantFormHtml(own) {
  return '<section class="panel">' +
    '<h3>Tu formato «El Cliente en el rol de Observador» (Privado)</h3>' +
    '<p>Tu coach te invita a evaluar de forma constructiva tu experiencia de coaching. Responde con tus propias palabras; ' +
    '<strong>este formato es estrictamente confidencial y solo lo consulta tu coach.</strong></p>' +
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
    '</div></form></section>';
}

function logrosParticipantSentHtml(own) {
  return '<section class="panel">' +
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
    '</section>';
}

function mountParticipantWorkspace(root, { access, initialOwn, initialActivity, onSaveObserver, onSaveActivity, onSaveBoard, onRefresh }) {
  const baseline = initialActivity?.wheelBaseline?.length
    ? initialActivity.wheelBaseline
    : logrosDefaultWheelFactors.map(name => ({ name, score: null }));
  const ownContrib = initialActivity?.ownContribution || { strengths: { used: [], note: '' }, wheelScores: [], saboteurs: { criticArea: '', criticNote: '', accomplices: [], triggerNote: '' } };
  const state = {
    tab: 'rueda',
    own: initialOwn || { name: '', data: logrosBlankData(), submittedAt: null },
    editingObserver: !initialOwn?.submittedAt,
    activity: initialActivity || { wheelBaseline: baseline, context: {}, board: logrosEmptyBoard(), wheelComparison: logrosComputeWheelComparison(baseline, []), strengthsSummary: [], saboteurSummary: { responded: 0, ranking: [] } },
    draftName: initialOwn?.name || '',
    draftStrengths: [...(ownContrib.strengths?.used || [])],
    draftStrengthNote: ownContrib.strengths?.note || '',
    draftWheel: baseline.map((f, idx) => {
      const existing = (ownContrib.wheelScores || []).find(item => item.name === f.name) || ownContrib.wheelScores?.[idx];
      return { name: f.name, score: existing?.score ?? Math.round(f.score || 7) };
    }),
    draftCriticArea: ownContrib.saboteurs?.criticArea || '',
    draftCriticNote: ownContrib.saboteurs?.criticNote || '',
    draftAccomplices: [...(ownContrib.saboteurs?.accomplices || [])],
    draftTriggerNote: ownContrib.saboteurs?.triggerNote || '',
    statusMsg: '',
    statusErr: false,
    busy: false,
  };

  function render() {
    const tabsHtml = '<div class="tabs logros-tabs" role="tablist" aria-label="Etapas de la sesión de logros">' +
      logrosParticipantTabs.map(([id, label]) =>
        '<button class="tab' + (state.tab === id ? ' active' : '') + '" type="button" role="tab" aria-selected="' +
        (state.tab === id ? 'true' : 'false') + '" data-p-tab="' + id + '">' + logrosEsc(label) + '</button>').join('') + '</div>';
    const statusHtml = '<p class="logros-status' + (state.statusErr ? ' error' : '') + '" role="status" data-p-status' + (state.statusMsg ? '' : ' hidden') + '>' + logrosEsc(state.statusMsg) + '</p>';
    const roster = state.activity.context?.members || [];
    let body = '';

    if (state.tab === 'rueda') {
      const comp = state.activity.wheelComparison || logrosComputeWheelComparison(baseline, []);
      body = '<div class="logros-wheel-layout">' +
        '<section class="panel"><h3>Fortalezas en acción y nueva calificación de la Rueda</h3>' +
        '<p class="small muted">Revisa qué fortalezas pusiste en acción durante el proceso y califica del 1 al 10 cómo ves hoy al equipo en cada área de la Rueda.</p>' +
        '<form id="logros-activity-wheel-form" novalidate>' +
        '<label class="field">Tu nombre *<input name="name" maxlength="100" required list="logros-roster-dl" value="' + logrosEsc(state.draftName) + '" placeholder="Escribe tu nombre"></label>' +
        '<datalist id="logros-roster-dl">' + roster.map(m => '<option value="' + logrosEsc(m.name) + '"></option>').join('') + '</datalist>' +
        '<label class="field">Fortalezas que activaste en este proceso (hasta 5)</label>' +
        '<div class="logros-chip-grid">' + allStrengths.map(name => {
          const checked = state.draftStrengths.includes(name);
          return '<label class="logros-chip"><input type="checkbox" name="strength" value="' + logrosEsc(name) + '"' + (checked ? ' checked' : '') + '> ' + logrosEsc(name) + '</label>';
        }).join('') + '</div>' +
        '<label class="field">¿Cómo se notaron tus fortalezas en el equipo?<textarea name="strengthNote" rows="2" maxlength="700">' + logrosEsc(state.draftStrengthNote) + '</textarea></label>' +
        '<h4 style="margin:.9rem 0 .4rem">Nueva calificación de la Rueda (1 a 10)</h4>' +
        state.draftWheel.map((item, idx) => {
          const initRow = comp.rows?.[idx];
          return '<div class="logros-slider-row"><label class="logros-slider-label" for="pw-' + idx + '">' + logrosEsc(item.name) +
            '<small>Inicial: ' + logrosEsc(logrosFormatScore(initRow?.initial)) + '</small></label>' +
            '<input id="pw-' + idx + '" type="range" min="1" max="10" step="1" name="wheel_' + idx + '" value="' + item.score + '">' +
            '<span class="logros-slider-val" data-pw-val="' + idx + '">' + item.score + '</span></div>';
        }).join('') +
        '<div class="actions logros-actions"><button class="button primary" type="submit">Guardar fortalezas y nueva Rueda</button></div>' +
        '</form></section>' +
        '<section class="panel"><h3>Evolución de la Rueda del Equipo</h3>' +
        logrosWheelSummaryHtml(comp, state.activity.context?.wheelNote || '') +
        (state.activity.strengthsSummary?.length
          ? '<p class="small" style="margin-top:.8rem"><strong>Fortalezas más activadas:</strong> ' +
            state.activity.strengthsSummary.slice(0, 6).map(s => '<span class="logros-pill ok">' + logrosEsc(s.name) + ' (' + s.count + ')</span>').join(' ') + '</p>'
          : '') +
        '</section></div>';
    } else if (state.tab === 'saboteadores') {
      body = '<div class="logros-wheel-layout">' +
        '<section class="panel"><h3>Tus Saboteadores en este proceso</h3>' +
        '<p class="small muted">Identificar al Crítico y a los saboteadores cómplices en grupo desactiva la culpa y activa la mente sabia del equipo.</p>' +
        '<form id="logros-activity-sab-form" novalidate>' +
        '<label class="field">Tu nombre *<input name="name" maxlength="100" required value="' + logrosEsc(state.draftName) + '"></label>' +
        '<label class="field">¿Dónde apareció más El Crítico?<select name="criticArea"><option value="">Selecciona…</option>' +
        logrosCriticAreas.map(([id, lbl]) => '<option value="' + id + '"' + (state.draftCriticArea === id ? ' selected' : '') + '>' + logrosEsc(lbl) + '</option>').join('') +
        '</select></label>' +
        '<label class="field">¿Qué suele decir El Crítico?<input name="criticNote" maxlength="500" value="' + logrosEsc(state.draftCriticNote) + '" placeholder="Ej. «Si no está perfecto mejor no lo comparto»."></label>' +
        '<label class="field">Elige 1 o 2 saboteadores cómplices principales</label>' +
        '<div class="logros-sab-grid">' + logrosSaboteurs.map(s => {
          const checked = state.draftAccomplices.includes(s.id);
          return '<label class="logros-sab-card"><div><input type="checkbox" name="accomplice" value="' + s.id + '"' + (checked ? ' checked' : '') + '> <strong>' + logrosEsc(s.name) + '</strong></div>' +
            '<span>' + logrosEsc(s.tagline) + '</span><span style="color:#103e35">' + logrosEsc(s.teamSign) + '</span></label>';
        }).join('') + '</div>' +
        '<label class="field">¿En qué momento del equipo suele aparecer?<textarea name="triggerNote" rows="2" maxlength="500">' + logrosEsc(state.draftTriggerNote) + '</textarea></label>' +
        '<div class="actions logros-actions"><button class="button primary" type="submit">Guardar mis saboteadores</button></div>' +
        '</form></section>' +
        '<section class="panel">' + logrosSageBoardHtml(state.activity.board, state.activity.saboteurSummary, { editable: true }) + '</section></div>';
    } else if (state.tab === 'superpoderes') {
      body = '<section class="panel">' + logrosSuperpowersBoardHtml(state.activity.board, { editable: true }) + '</section>';
    } else {
      body = state.editingObserver
        ? logrosParticipantFormHtml({ ...state.own, name: state.own.name || state.draftName })
        : logrosParticipantSentHtml(state.own);
    }

    root.innerHTML = '<section class="logros logros-participant">' +
      logrosParticipantIntroHtml(access, state.activity.context) +
      tabsHtml + statusHtml + body + '</section>';

    bindEvents();
    if (state.tab === 'rueda') {
      const canvas = root.querySelector('[data-logros-wheel-canvas]');
      logrosDrawComparativeWheel(canvas, state.activity.wheelComparison);
    }
  }

  function showToast(msg, err = false) {
    state.statusMsg = msg;
    state.statusErr = err;
    const el = root.querySelector('[data-p-status]');
    if (el) logrosSetStatus(el, msg, err);
  }

  function buildContributionPayload() {
    return {
      strengths: { used: state.draftStrengths, note: state.draftStrengthNote },
      wheelScores: state.draftWheel,
      saboteurs: {
        criticArea: state.draftCriticArea,
        criticNote: state.draftCriticNote,
        accomplices: state.draftAccomplices,
        triggerNote: state.draftTriggerNote,
      },
    };
  }

  function bindEvents() {
    root.querySelectorAll('[data-p-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.tab = btn.dataset.pTab;
        state.statusMsg = '';
        render();
      });
    });

    // Tab 1: Strengths + New Wheel
    const wheelForm = root.querySelector('#logros-activity-wheel-form');
    if (wheelForm) {
      wheelForm.elements.name?.addEventListener('change', () => {
        state.draftName = wheelForm.elements.name.value.trim();
        const match = (state.activity.context?.members || []).find(m => m.name.toLowerCase() === state.draftName.toLowerCase());
        if (match && !state.draftStrengths.length && Array.isArray(match.strengths)) {
          state.draftStrengths = match.strengths.slice(0, 5);
          render();
        }
      });
      wheelForm.querySelectorAll('[name="strength"]').forEach(cb => {
        cb.addEventListener('change', () => {
          const picked = [...wheelForm.querySelectorAll('[name="strength"]:checked')].map(el => el.value);
          if (picked.length > 5) { cb.checked = false; showToast('Puedes marcar hasta 5 fortalezas en acción.', true); return; }
          state.draftStrengths = picked;
        });
      });
      state.draftWheel.forEach((item, idx) => {
        const range = wheelForm.elements['wheel_' + idx];
        const badge = wheelForm.querySelector('[data-pw-val="' + idx + '"]');
        range?.addEventListener('input', () => {
          item.score = Number(range.value);
          if (badge) badge.textContent = String(item.score);
        });
      });
      wheelForm.addEventListener('submit', async event => {
        event.preventDefault();
        state.draftName = wheelForm.elements.name.value.trim();
        state.draftStrengthNote = wheelForm.elements.strengthNote.value.trim();
        if (!state.draftName) { showToast('Escribe tu nombre antes de guardar.', true); return; }
        try {
          const updatedActivity = await onSaveActivity(state.draftName, buildContributionPayload());
          if (updatedActivity) state.activity = updatedActivity;
          state.own.name = state.own.name || state.draftName;
          showToast('Fortalezas y nueva calificación de la Rueda guardadas.');
          render();
        } catch (error) { showToast(error.message, true); }
      });
    }

    // Tab 2: Saboteurs + Sage Board
    const sabForm = root.querySelector('#logros-activity-sab-form');
    if (sabForm) {
      sabForm.querySelectorAll('[name="accomplice"]').forEach(cb => {
        cb.addEventListener('change', () => {
          const picked = [...sabForm.querySelectorAll('[name="accomplice"]:checked')].map(el => el.value);
          if (picked.length > 2) { cb.checked = false; showToast('Elige hasta 2 saboteadores cómplices principales.', true); return; }
          state.draftAccomplices = picked;
        });
      });
      sabForm.addEventListener('submit', async event => {
        event.preventDefault();
        state.draftName = sabForm.elements.name.value.trim();
        state.draftCriticArea = sabForm.elements.criticArea.value;
        state.draftCriticNote = sabForm.elements.criticNote.value.trim();
        state.draftTriggerNote = sabForm.elements.triggerNote.value.trim();
        if (!state.draftName) { showToast('Escribe tu nombre antes de guardar.', true); return; }
        try {
          const updatedActivity = await onSaveActivity(state.draftName, buildContributionPayload());
          if (updatedActivity) state.activity = updatedActivity;
          showToast('Radar de saboteadores actualizado.');
          render();
        } catch (error) { showToast(error.message, true); }
      });
    }

    // Shared Sage board events
    root.querySelector('[data-ant-add]')?.addEventListener('click', () => {
      const next = readBoardDraftFromContainer(root, state.activity.board);
      next.sageAntidotes = [...(next.sageAntidotes || []), { saboteurId: 'evasor', sagePowerId: 'activar', teamAction: '' }];
      state.activity.board = next;
      render();
    });
    root.querySelectorAll('[data-ant-remove]').forEach(btn => {
      btn.addEventListener('click', () => {
        const drop = Number(btn.dataset.antRemove);
        const next = readBoardDraftFromContainer(root, state.activity.board);
        next.sageAntidotes = (next.sageAntidotes || []).filter((_, i) => i !== drop);
        state.activity.board = next;
        render();
      });
    });
    root.querySelector('[data-sage-save]')?.addEventListener('click', async () => {
      const next = readBoardDraftFromContainer(root, state.activity.board);
      try {
        const updated = await onSaveBoard(next);
        if (updated) state.activity = updated;
        showToast('Acuerdos de Poderes del Sabio guardados.');
        render();
      } catch (error) { showToast(error.message, true); }
    });

    // Tab 3: Interactive 5 Superpowers Mesa de Juego
    logrosBindSuperpowersGame(root, {
      getBoard: () => state.activity.board,
      setBoard: next => { state.activity.board = next; },
      rerender: () => render(),
      editable: true,
      onSave: async next => {
        try {
          const updated = await onSaveBoard(next);
          if (updated) state.activity = updated;
          showToast('Mesa de los Cinco Superpoderes guardada.');
          render();
        } catch (error) { showToast(error.message, true); }
      },
    });

    // Tab 4: Private Observer form (v119 exact flow)
    const obsForm = root.querySelector('#logros-participant-form');
    if (obsForm) {
      const statusEl = obsForm.querySelector('[data-logros-participant-status]');
      const errorEl = obsForm.querySelector('[data-logros-participant-error]');
      obsForm.addEventListener('submit', async event => {
        event.preventDefault();
        if (state.busy) return;
        const intent = event.submitter?.dataset.logrosIntent === 'submit' ? 'submit' : 'save';
        const name = obsForm.elements['participant-name'].value.trim();
        errorEl.hidden = true;
        if (!name) { errorEl.textContent = 'Escribe tu nombre antes de guardar.'; errorEl.hidden = false; return; }
        const data = logrosReadObserverForm(obsForm, 'participant');
        state.busy = true;
        obsForm.querySelectorAll('button[type="submit"]').forEach(b => { b.disabled = true; });
        logrosSetStatus(statusEl, intent === 'submit' ? 'Enviando tu formato…' : 'Guardando borrador…');
        try {
          const res = await onSaveObserver({ action: intent, name, data });
          state.draftName = name;
          state.own = { name, data: res.data || data, submittedAt: res.submittedAt, updatedAt: res.updatedAt };
          if (intent === 'submit') { state.editingObserver = false; render(); }
          else logrosSetStatus(statusEl, 'Borrador guardado. Puedes continuar cuando quieras.');
        } catch (error) {
          errorEl.textContent = error.message;
          errorEl.hidden = false;
          logrosSetStatus(statusEl, '');
        } finally {
          state.busy = false;
          if (root.isConnected) obsForm.querySelectorAll('button[type="submit"]').forEach(b => { b.disabled = false; });
        }
      });
    }
    root.querySelector('[data-logros-action="download-own"]')?.addEventListener('click', async () => {
      try { await logrosDownloadObservador(access, state.own); }
      catch (error) { showToast(error.message || 'No se pudo descargar el PDF.', true); }
    });
    root.querySelector('[data-logros-action="edit-own"]')?.addEventListener('click', () => {
      state.editingObserver = true;
      render();
    });
  }

  render();
}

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

  mountParticipantWorkspace(root, {
    access,
    initialOwn: form.own,
    initialActivity: form.activity,
    onSaveObserver: async ({ action, name, data }) => {
      try {
        return await logrosApiFetch('/api/logros-form', {
          method: 'PUT', participantKey: key,
          body: { code: access.code, action, name, data },
        });
      } catch (error) {
        if (error.status === 410) renderClosed();
        throw error;
      }
    },
    onSaveActivity: async (name, contribution) => {
      const res = await logrosApiFetch('/api/logros-form', {
        method: 'PUT', participantKey: key,
        body: { code: access.code, action: 'activity', name, contribution },
      });
      return res.activity;
    },
    onSaveBoard: async board => {
      const res = await logrosApiFetch('/api/logros-form', {
        method: 'PUT', participantKey: key,
        body: { code: access.code, action: 'board', board },
      });
      return res.activity;
    },
  });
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
  let teams = [];
  let loadError = '';
  try {
    const [logrosData, teamsData] = await Promise.all([
      logrosCoachFetch('/api/coach-logros'),
      logrosCoachFetch('/api/coach-teams').catch(() => ({ teams: [] })),
    ]);
    sessions = Array.isArray(logrosData.sessions) ? logrosData.sessions : [];
    teams = Array.isArray(teamsData.teams) ? teamsData.teams : [];
  } catch (error) {
    loadError = error.message;
  }
  const teamSelectHtml = teams.length
    ? '<label class="field">Vincular a un equipo de trabajo (opcional)<select name="teamId"><option value="">Sin vincular (captura manual)</option>' +
      teams.map(t => '<option value="' + logrosEsc(t.id) + '" data-org="' + logrosEsc(t.organization || t.name) +
        '" data-name="' + logrosEsc(t.name) + '" data-leader="' + logrosEsc(t.leaderName || '') + '">' +
        logrosEsc(t.name) + (t.organization ? ' · ' + logrosEsc(t.organization) : '') + '</option>').join('') +
      '</select></label>'
    : '';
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
    '<p>Verifica los logros y cierra el proceso: fortalezas en acción, nueva calificación comparativa de la Rueda, Saboteadores y Poderes del Sabio, ' +
    'juego interactivo de los Cinco Superpoderes, formato privado «El Cliente en el rol de Observador» y acto de cierre.</p>' +
    '<div class="actions logros-actions"><button class="button primary" type="button" data-logros-action="show-create">Crear sesión de logros</button>' +
    '<a class="button" href="/coach?herramienta=equipos">Gestionar equipos de trabajo</a></div>' +
    '<form id="logros-create-form" class="logros-meta-form" hidden novalidate>' +
    '<div class="logros-form-grid">' + teamSelectHtml +
    '<label class="field">Organización *<input name="organization" maxlength="120" required autocomplete="organization" placeholder="Ej. Empresa S.A.S."></label>' +
    '<label class="field">Equipo *<input name="teamName" maxlength="100" required autocomplete="off" placeholder="Ej. Equipo comercial"></label>' +
    '<label class="field">Coach<input name="coachName" maxlength="100" autocomplete="name" value="' + logrosEsc(logrosBrandTitle) + '"></label>' +
    '<label class="field">Líder de equipo<input name="leaderName" maxlength="100" autocomplete="off" placeholder="Opcional"></label>' +
    '<label class="field">Fecha de la sesión *<input name="sessionDate" type="date" required value="' + logrosToday() + '"></label>' +
    '</div>' +
    '<p class="small muted">Al elegir un equipo vinculado, la sesión hereda automáticamente su Rueda inicial, fortalezas y acuerdos previos.</p>' +
    '<p class="inline-error" role="alert" data-logros-create-error hidden></p>' +
    '<div class="actions logros-actions"><button class="button primary" type="submit">Generar código y enlace</button>' +
    '<button class="button" type="button" data-logros-action="hide-create">Cancelar</button></div></form>' +
    '</section>' +
    '<section class="panel"><h3>Sesiones de logros</h3>' +
    (loadError ? '<p class="inline-error" role="alert">' + logrosEsc(loadError) + '</p>' : list) +
    '</section></section>';
  const createForm = root.querySelector('#logros-create-form');
  const createError = root.querySelector('[data-logros-create-error]');
  createForm.elements.teamId?.addEventListener('change', event => {
    const opt = event.target.selectedOptions[0];
    if (opt?.dataset.name) {
      createForm.elements.teamName.value = opt.dataset.name;
      createForm.elements.organization.value = opt.dataset.org || opt.dataset.name;
      if (opt.dataset.leader) createForm.elements.leaderName.value = opt.dataset.leader;
    }
  });
  root.querySelector('[data-logros-action="show-create"]').addEventListener('click', () => {
    createForm.hidden = false;
    (createForm.elements.teamId || createForm.elements.organization).focus();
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
      teamId: String(data.get('teamId') || '').trim(),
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

async function logrosCoachSession(root, id, { sample = false, detail: sampleDetail = null } = {}) {
  const state = {
    detail: null, tab: 'avances', busy: false, liveTimer: null, liveLoading: false,
    sample, sampleSequence: 0,
  };
  const shellHtml = detail => {
    const link = logrosParticipantLink(detail.code);
    const tabs = logrosTabs.map(([key, label]) =>
      '<button class="tab' + (state.tab === key ? ' active' : '') + '" type="button" role="tab" aria-selected="' +
      (state.tab === key ? 'true' : 'false') + '" data-logros-tab="' + key + '">' + logrosEsc(label) + '</button>').join('');
    return '<section class="logros logros-coach" data-logros-coach>' +
      '<section class="panel logros-header">' +
      (sample ? '' : '<p class="logros-back"><a href="' + logrosCoachPath + '">← Volver a Sesión de logros</a></p>') +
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
  if (sample) {
    state.detail = sampleDetail || logrosSampleDetail();
    state.sampleSequence = state.detail.notes.length;
    logrosRefreshSummary(state.detail);
  } else {
    try {
      state.detail = await logrosCoachFetch('/api/coach-logros/' + encodeURIComponent(id));
    } catch (error) {
      root.innerHTML = '<section class="logros logros-coach"><section class="panel"><h2>No se pudo abrir la sesión de logros</h2>' +
        '<p>' + logrosEsc(error.message) + '</p><a class="button" href="' + logrosCoachPath + '">Volver a Sesión de logros</a></section></section>';
      return;
    }
  }
  root.innerHTML = shellHtml(state.detail);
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
      '<p>Registra la dinámica inicial de repaso, los avances individuales y colectivos y la actividad vivencial de la sesión.</p>' +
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

  const renderRuedaFortalezas = () => {
    const current = state.detail;
    const comp = current.wheelComparison || logrosComputeWheelComparison(current.wheelBaseline, []);
    panel.innerHTML = '<section class="panel">' +
      '<h3>Rueda Comparativa (Antes vs. Después) y Fortalezas en acción</h3>' +
      logrosWheelSummaryHtml(comp, current.context?.wheelNote || '') +
      '</section>' +
      '<section class="panel"><h3>Fortalezas activadas por el equipo</h3>' +
      (current.strengthsSummary?.length
        ? '<p>' + current.strengthsSummary.map(s => '<span class="logros-pill ok">' + logrosEsc(s.name) + ' (' + s.count + ')</span>').join(' ') + '</p>'
        : '<p class="muted">Aún no se han registrado fortalezas en acción desde los participantes.</p>') +
      (current.contributions?.length
        ? '<div class="logros-notes">' + current.contributions.map(c =>
          '<article class="logros-note"><strong>' + logrosEsc(c.name) + '</strong>' +
          (c.strengths?.used?.length ? '<p class="small">✦ ' + c.strengths.used.map(logrosEsc).join(' · ') + '</p>' : '') +
          (c.strengths?.note ? '<p class="small muted">' + logrosEsc(c.strengths.note) + '</p>' : '') +
          '</article>').join('') + '</div>'
        : '') +
      '</section>';
    logrosDrawComparativeWheel(panel.querySelector('[data-logros-wheel-canvas]'), comp);
  };

  const renderSaboteadoresPoderes = () => {
    const current = state.detail;
    panel.innerHTML = '<section class="panel">' +
      logrosSageBoardHtml(current.board, current.saboteurSummary, { editable: true }) +
      '</section><section class="panel">' +
      logrosSuperpowersBoardHtml(current.board, { editable: true }) +
      '</section>';
    logrosBindSuperpowersGame(panel, {
      getBoard: () => readBoardDraftFromContainer(panel, state.detail.board),
      setBoard: next => { state.detail.board = next; },
      rerender: () => renderSaboteadoresPoderes(),
      editable: true,
      onSave: async next => {
        const merged = readBoardDraftFromContainer(panel, next);
        await mutate('PUT', { action: 'board', board: merged }, 'Mesa de los Cinco Superpoderes guardada.');
      },
    });
  };

  const renderObservador = () => {
    const current = state.detail;
    const submitted = current.summary.submitted;
    const total = current.observations.length;
    const observations = current.observations.slice().sort((a, b) => (b.submittedAt || 0) - (a.submittedAt || 0) || a.name.localeCompare(b.name, 'es'));
    panel.innerHTML = '<section class="panel">' +
      '<h3>El Cliente en el rol de Observador</h3>' +
      '<p>Cada integrante diligencia su formato de observador de forma privada. Aquí ves quién ya envió su formato y puedes registrar un formato diligenciado en papel.</p>' +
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
    const comp = current.wheelComparison || logrosComputeWheelComparison(current.wheelBaseline, []);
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
      '<p class="small muted">' + (sample ? 'Vista de ejemplo.' : 'Se actualiza automáticamente cada 5 segundos.') + '</p></div>' +
      '<button class="button" type="button" data-logros-action="refresh-live"' + (state.liveLoading ? ' disabled' : '') + '>Actualizar</button></div>' +
      '<div class="logros-stats">' +
      '<article class="logros-stat"><span class="logros-stat-label">Formatos enviados</span><strong>' + summary.submitted + ' / ' + summary.members + '</strong></article>' +
      '<article class="logros-stat"><span class="logros-stat-label">Satisfacción</span><strong>' + (summary.submitted ? Math.round((summary.satisfaction.muy + summary.satisfaction.satisfecho) * 100 / summary.submitted) + '%' : '-') + '</strong><span class="logros-stat-note">Muy satisfecho o satisfecho</span></article>' +
      '<article class="logros-stat"><span class="logros-stat-label">Rueda de cierre</span><strong>' + logrosEsc(logrosFormatScore(comp.currentAverage)) + '</strong><span class="logros-stat-note">Cambio: ' + logrosEsc(logrosFormatDelta(comp.deltaAverage)) + ' (' + (comp.voterCount || 0) + ' votos)</span></article>' +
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
      '<h3>Informe de cierre (con marca Paola Andrea Peña)</h3>' +
      '<p>Descarga el <strong>Informe para el equipo</strong> (con Rueda comparativa Antes vs. Después, fortalezas, Saboteadores/Sabio, 5 Superpoderes y cierre, sin exponer las evaluaciones privadas de Observador) o el <strong>Informe consolidado completo</strong> para la coach.</p>' +
      '<p class="inline-error" role="alert" data-logros-form-error hidden></p>' +
      '<div class="actions logros-actions">' +
      '<button class="button primary" type="button" data-logros-action="download-report">Descargar informe consolidado Coach (PDF)</button>' +
      '<button class="button" type="button" data-logros-action="download-team-report">Descargar informe para el equipo (PDF)</button>' +
      '</div>' +
      '<h4>Formatos individuales «El Cliente en el rol de Observador»</h4>' +
      (submittedObs.length ? '<ul class="logros-pdf-list">' + submittedObs.map(observation =>
        '<li><span><strong>' + logrosEsc(observation.name) + '</strong><span class="logros-session-meta">' +
        logrosEsc(logrosSatisfactionLabel(observation.data.satisfaction)) + (observation.source === 'paper' ? ' · Papel' : '') +
        ' · ' + logrosEsc(logrosFormatDateTime(observation.submittedAt)) + '</span></span>' +
        '<button class="button" type="button" data-logros-action="download-one" data-observation-index="' + current.observations.indexOf(observation) + '">Descargar PDF</button></li>').join('') + '</ul>'
        : '<p class="muted">Aún no hay formatos enviados para descargar.</p>') +
      '</section>' +
      (sample ? ''
        : '<section class="panel logros-danger"><details><summary>Eliminar sesión de logros</summary>' +
          '<p>Esta acción borra la sesión, los formatos de los integrantes y las notas de avance. No se puede deshacer.</p>' +
          '<form data-logros-form="delete" novalidate><label class="field">Escribe ELIMINAR para confirmar<input name="confirm" maxlength="10" autocomplete="off" required></label>' +
          '<p class="inline-error" role="alert" data-logros-form-error hidden></p>' +
          '<div class="actions logros-actions"><button class="button danger" type="submit">Eliminar definitivamente</button></div></form></details></section>');
  };

  const paintTab = () => {
    paintTabs();
    if (state.tab === 'avances') renderAvances();
    else if (state.tab === 'rueda') renderRuedaFortalezas();
    else if (state.tab === 'saboteadores') renderSaboteadoresPoderes();
    else if (state.tab === 'observador') renderObservador();
    else if (state.tab === 'vivo') renderVivo();
    else if (state.tab === 'cierre') renderCierre();
    else renderInforme();
  };

  const paint = () => { paintHeader(); paintTab(); };

  const refreshDetail = async () => {
    if (sample) { logrosRefreshSummary(state.detail); return; }
    state.detail = await logrosCoachFetch('/api/coach-logros/' + encodeURIComponent(id));
  };

  const stopLive = () => { if (state.liveTimer) { clearInterval(state.liveTimer); state.liveTimer = null; } };
  const startLive = () => {
    stopLive();
    state.liveTimer = setInterval(async () => {
      if (document.hidden || state.liveLoading || state.busy || state.tab !== 'vivo') return;
      state.liveLoading = true;
      try { await refreshDetail(); if (state.tab === 'vivo') { paintHeader(); renderVivo(); } }
      catch {} finally { state.liveLoading = false; }
    }, 5000);
  };
  const selectTab = tab => {
    if (!logrosTabs.some(([key]) => key === tab)) return;
    state.tab = tab;
    paintTabs();
    paintTab();
    if (tab === 'vivo' && !sample) startLive();
    else stopLive();
  };

  const mutate = async (method, body, successMessage = '') => {
    if (state.busy) return false;
    state.busy = true;
    paintHeader();
    try {
      if (sample) logrosApplySampleMutation(state, method, body);
      else await logrosCoachFetch('/api/coach-logros/' + encodeURIComponent(id), method, body);
      if (method === 'DELETE') return true;
      await refreshDetail();
      paint();
      if (successMessage) setStatus(successMessage);
      return true;
    } catch (error) {
      if (!sample && error.status === 401) throw error;
      const errorBox = panel.querySelector('[data-logros-form-error]');
      if (errorBox) { errorBox.textContent = error.message; errorBox.hidden = false; }
      else setStatus(error.message, true);
      return false;
    } finally {
      state.busy = false;
      paintHeader();
    }
  };

  const downloadSafely = async task => {
    const errorBox = panel.querySelector('[data-logros-form-error]');
    if (errorBox) errorBox.hidden = true;
    try { await task(); }
    catch (error) {
      if (errorBox) { errorBox.textContent = error.message || 'No se pudo generar el PDF.'; errorBox.hidden = false; }
      else setStatus(error.message || 'No se pudo generar el PDF.', true);
    }
  };

  root.addEventListener('click', async event => {
    const tabButton = event.target.closest('[data-logros-tab]');
    if (tabButton) { selectTab(tabButton.dataset.logrosTab); return; }

    // Interactive board actions inside Coach panel (Sabio antidotes)
    if (event.target.closest('[data-ant-add]')) {
      const next = readBoardDraftFromContainer(panel, state.detail.board);
      next.sageAntidotes = [...(next.sageAntidotes || []), { saboteurId: 'evasor', sagePowerId: 'activar', teamAction: '' }];
      state.detail.board = next;
      paintTab();
      return;
    }
    const remAnt = event.target.closest('[data-ant-remove]');
    if (remAnt) {
      const drop = Number(remAnt.dataset.antRemove);
      const next = readBoardDraftFromContainer(panel, state.detail.board);
      next.sageAntidotes = (next.sageAntidotes || []).filter((_, i) => i !== drop);
      state.detail.board = next;
      paintTab();
      return;
    }
    if (event.target.closest('[data-sage-save]')) {
      const next = readBoardDraftFromContainer(panel, state.detail.board);
      await mutate('PUT', { action: 'board', board: next }, 'Acuerdos del Sabio guardados.');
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
        input.focus(); input.select();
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
      await downloadSafely(() => logrosDownloadInforme(state.detail, { includeObserver: true }));
    } else if (action === 'download-team-report') {
      await downloadSafely(() => logrosDownloadInforme(state.detail, { includeObserver: false }));
    } else if (action === 'download-one') {
      const observation = state.detail.observations[Number(actionButton.dataset.observationIndex)];
      if (observation) await downloadSafely(() => logrosDownloadObservador(state.detail, observation));
    }
  });

  root.addEventListener('submit', async event => {
    const form = event.target.closest('form[data-logros-form]');
    if (!form) return;
    event.preventDefault();
    const kind = form.dataset.logrosForm;
    const errorBox = form.querySelector('[data-logros-form-error]');
    if (errorBox) errorBox.hidden = true;
    const fail = message => {
      if (errorBox) { errorBox.textContent = message; errorBox.hidden = false; }
      else setStatus(message, true);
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
      if (ok) panel.querySelector('form[data-logros-form="note"]')?.elements.note?.focus();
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
  if (state.tab === 'vivo' && !sample) startLive();
  if (!sample) window.addEventListener('pagehide', stopLive, { once: true });
}

// ---------------------------------------------------------------------------
// Explorador: /coach?explorar=logros (100% en memoria, sin API ni localStorage)
// ---------------------------------------------------------------------------
function logrosValidateObserverData(input, strict = false) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return { error: 'Revisa las respuestas del formato.' };
  const data = logrosBlankData();
  const satisfaction = typeof input.satisfaction === 'string' ? input.satisfaction : '';
  if (satisfaction && !logrosSatisfaction.some(([key]) => key === satisfaction)) return { error: 'Selecciona un nivel de satisfacción válido.' };
  data.satisfaction = satisfaction;
  for (const [key, label] of [...logrosFactors, ...logrosOpen]) {
    const value = input[key] ?? '';
    if (typeof value !== 'string') return { error: 'Revisa el campo «' + label + '».' };
    const text = value.replace(/\r\n?/g, '\n').trim();
    if (text.length > logrosTextLimit) return { error: 'El campo «' + label + '» admite hasta ' + logrosTextLimit + ' caracteres.' };
    data[key] = text;
  }
  data.declaration = input.declaration === true;
  if (strict) {
    if (!data.satisfaction) return { error: 'Selecciona tu nivel de satisfacción con el proceso.' };
    for (const [key, label] of [...logrosFactors, ...logrosOpen]) {
      if (!data[key]) return { error: 'Responde: ' + label + '.' };
    }
    if (!data.declaration) return { error: 'Marca la declaración para firmar y enviar tu formato.' };
  }
  return { data };
}

function logrosValidateMeta(input) {
  const organization = typeof input.organization === 'string' ? input.organization.trim() : '';
  const teamName = typeof input.teamName === 'string' ? input.teamName.trim() : '';
  const coachName = typeof input.coachName === 'string' ? input.coachName.trim() : '';
  const leaderName = typeof input.leaderName === 'string' ? input.leaderName.trim() : '';
  const sessionDate = typeof input.sessionDate === 'string' ? input.sessionDate.trim() : '';
  if (!organization || organization.length > 120) return { error: 'Escribe la organización (hasta 120 caracteres).' };
  if (!teamName || teamName.length > 100) return { error: 'Escribe el nombre del equipo (hasta 100 caracteres).' };
  if (coachName.length > 100 || leaderName.length > 100) return { error: 'Nombre demasiado largo.' };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(sessionDate)) return { error: 'Indica una fecha válida.' };
  return { meta: { organization, teamName, coachName, leaderName, sessionDate } };
}

const logrosSampleAccess = () => ({
  code: 'LOG-0000-0000-0000-0001',
  organization: 'Organización de ejemplo S.A.S.',
  teamName: 'Equipo de ejemplo',
  coachName: logrosBrandTitle,
  leaderName: 'Líder de ejemplo',
  sessionDate: '2026-12-10',
  open: true,
  archived: false,
});

function logrosSampleObserverData(overrides = {}) {
  return {
    satisfaction: 'muy',
    confianza: 'Sí. El proceso fue claro y constante; se mantuvo confidencialidad y acompañamiento cercano en cada encuentro.',
    preguntas: 'Sí. Las preguntas nos llevaron a revisar hábitos y acuerdos reales sin sentir juicio.',
    respeto: 'Sí. La perspectiva de cada integrante fue escuchada y valorada.',
    escucha: 'Sí. Las síntesis ayudaron a enfocar las conversaciones importantes del equipo.',
    otrasPreguntas: '¿Qué ritual breve protegeremos cuando vuelva un pico de carga laboral?',
    diferente: 'Empezaríamos antes con reportes breves y visibilidad semanal.',
    mejor: 'La claridad de los acuerdos, la rueda comparativa y el juego de los cinco superpoderes.',
    resultados: 'Mejor coordinación del equipo y compromisos concretos con seguimiento.',
    recomendaciones: 'Realizar una sesión breve de refuerzo a los 60 días.',
    declaration: true,
    ...overrides,
  };
}

function logrosSampleDetail() {
  const base = Date.parse('2026-12-10T13:00:00Z');
  const wheelBaseline = [
    { name: 'Comunicación y resolución de conflictos', score: 6.75 },
    { name: 'Trabajo en equipo', score: 7.75 },
    { name: 'Liderazgo', score: 8.0 },
    { name: 'Organización y proyección', score: 6.5 },
    { name: 'Manejo del tiempo', score: 6.5 },
    { name: 'Confianza', score: 8.25 },
    { name: 'Propósito', score: 8.0 },
    { name: 'Positividad', score: 7.5 },
  ];
  const sampleContribs = [
    {
      name: 'Ana Ejemplo',
      strengths: { used: ['Liderazgo', 'Honestidad', 'Equidad'], note: 'Facilitó acuerdos semanales claros sin asumir tareas de otros.' },
      wheelScores: wheelBaseline.map(f => ({ name: f.name, score: f.score < 7 ? 8 : 9 })),
      saboteurs: { criticArea: 'self', criticNote: 'Exigencia alta', accomplices: ['controlador', 'hiperrealizador'], triggerNote: 'Al acercarse entregas' },
    },
    {
      name: 'Carlos Ejemplo',
      strengths: { used: ['Creatividad', 'Curiosidad', 'Trabajo en equipo'], note: 'Creó un formato sencillo para reportar avances y pedir ayuda a tiempo.' },
      wheelScores: wheelBaseline.map(f => ({ name: f.name, score: f.score < 7 ? 8 : 8 })),
      saboteurs: { criticArea: 'self', criticNote: 'Perfeccionismo', accomplices: ['insistente', 'evasor'], triggerNote: 'Al dudar sobre un borrador' },
    },
  ];
  const board = {
    saboteurSignal: '«Modo Sabio: pausa de 30 segundos» cuando aparezca prisa, perfeccionismo o silencio.',
    sageAntidotes: [
      { saboteurId: 'evasor', sagePowerId: 'explorar', teamAction: 'Preguntar con curiosidad qué frena la tarea antes de juzgar el retraso.' },
      { saboteurId: 'controlador', sagePowerId: 'empatizar', teamAction: 'Validar la carga del equipo y acordar prioridades juntos antes de asumir tareas ajenas.' },
    ],
    superpowers: {
      theme: 'Sostener nuestra comunicación y claridad de equipo después del coaching',
      cards: {
        intuicion: { cardIndex: 0, drawn: false, answer: '', slot: '', customQuestion: '', order: 0 },
        emociones: { cardIndex: 0, drawn: false, answer: '', slot: '', customQuestion: '', order: 1 },
        accion: { cardIndex: 0, drawn: false, answer: '', slot: '', customQuestion: '', order: 2 },
        pensamientos: { cardIndex: 0, drawn: false, answer: '', slot: '', customQuestion: '', order: 3 },
        palabras: { cardIndex: 0, drawn: false, answer: '', slot: '', customQuestion: '', order: 4 },
      },
      continuityPlan: 'Sostener la reunión breve semanal, usar la señal «Modo Sabio» y revisar la Rueda del equipo en 60 días.',
    },
  };
  return {
    id: '0'.repeat(32),
    code: 'LOG-0000-0000-0000-0001',
    organization: 'Organización de ejemplo S.A.S.',
    teamName: 'Equipo de ejemplo',
    coachName: logrosBrandTitle,
    leaderName: 'Líder de ejemplo',
    sessionDate: '2026-12-10',
    enabled: true,
    archived: false,
    createdAt: base - 86400000,
    updatedAt: base + 10800000,
    wheelBaseline,
    context: {
      members: [
        { name: 'Ana Ejemplo', role: 'Líder', strengths: ['Liderazgo', 'Honestidad', 'Equidad'] },
        { name: 'Carlos Ejemplo', role: 'Integrante', strengths: ['Creatividad', 'Curiosidad', 'Trabajo en equipo'] },
      ],
      retos: { focus: 'Organización y proyección', smartGoal: 'Sostener una rutina semanal de seguimiento y visibilidad de bloqueos.' },
      reinvencion: { bridgeToLogros: 'Revisar avances reales, recalificar la Rueda y acordar el plan de continuidad.' },
      wheelNote: 'Datos de ejemplo en memoria para el Explorador.',
    },
    board,
    wheelComparison: logrosComputeWheelComparison(wheelBaseline, sampleContribs),
    strengthsSummary: logrosComputeStrengthsSummary(sampleContribs),
    saboteurSummary: logrosComputeSaboteurSummary(sampleContribs),
    contributions: sampleContribs,
    closing: {
      feedback: 'Reconozco el compromiso del equipo y la constancia para convertir acuerdos en hábitos visibles.',
      gratitude: 'Agradezco la apertura para conversar con honestidad y apoyarse en momentos de alta carga.',
      commitment: 'Sostener la reunión semanal de coordinación y revisar avances en parejas.',
    },
    notes: [
      { id: '1'.repeat(32), kind: 'repaso', authorName: 'Coach', note: 'Repaso del recorrido: Rueda inicial, acuerdos de Retos y ciclo PHVA.', createdAt: base + 600000, updatedAt: base + 600000 },
      { id: '2'.repeat(32), kind: 'colectivo', authorName: 'Coach', note: 'El equipo consolidó su rutina semanal y mostró una mejora clara en Organización y proyección.', createdAt: base + 1200000, updatedAt: base + 1200000 },
    ],
    observations: [
      { id: 'a'.repeat(32), name: 'Ana Ejemplo', source: 'digital', savedAt: base + 5400000, submittedAt: base + 5400000, data: logrosSampleObserverData() },
      { id: 'b'.repeat(32), name: 'Carlos Ejemplo', source: 'paper', savedAt: base + 7200000, submittedAt: base + 7200000, data: logrosSampleObserverData({ satisfaction: 'satisfecho' }) },
    ],
    summary: null,
  };
}

function logrosRefreshSummary(detail) {
  const summary = { members: detail.observations.length, submitted: 0, satisfaction: { muy: 0, satisfecho: 0, poco: 0, nada: 0 } };
  for (const observation of detail.observations) {
    if (!observation.submittedAt) continue;
    summary.submitted++;
    if (logrosSatisfaction.some(([key]) => key === observation.data?.satisfaction)) summary.satisfaction[observation.data.satisfaction]++;
  }
  detail.summary = summary;
  return summary;
}

function logrosApplySampleMutation(state, method, body) {
  const detail = state.detail;
  if (method === 'DELETE') throw new Error('En modo exploración no se elimina la sesión de muestra.');
  const payload = body && typeof body === 'object' ? body : {};
  const action = payload.action;
  const now = Date.now();
  if (action === 'enabled') detail.enabled = Boolean(payload.value);
  else if (action === 'archive') detail.archived = Boolean(payload.value);
  else if (action === 'board' && payload.board) detail.board = structuredClone(payload.board);
  else if (action === 'update') {
    const checked = logrosValidateMeta(payload);
    if (checked.error) throw new Error(checked.error);
    Object.assign(detail, checked.meta);
  } else if (action === 'closing') {
    detail.closing = { feedback: String(payload.feedback || ''), gratitude: String(payload.gratitude || ''), commitment: String(payload.commitment || '') };
  } else if (action === 'note-add') {
    if (!payload.note?.trim()) throw new Error('Escribe la nota.');
    detail.notes.push({ id: String(++state.sampleSequence).padStart(32, '0'), kind: payload.kind, authorName: 'Coach', note: payload.note.trim(), createdAt: now, updatedAt: now });
  } else if (action === 'note-delete') {
    const index = detail.notes.findIndex(note => note.id === payload.noteId);
    if (index >= 0) detail.notes.splice(index, 1);
  } else if (action === 'paper-observation') {
    const checked = logrosValidateObserverData({ ...(payload.data || {}), declaration: true }, true);
    if (checked.error) throw new Error(checked.error);
    detail.observations.push({ id: 'p' + String(++state.sampleSequence).padStart(31, '0'), name: payload.name, source: 'paper', savedAt: now, submittedAt: now, data: checked.data });
  }
  detail.updatedAt = now;
  logrosRefreshSummary(detail);
}

function logrosExplorarParticipante(root, sharedSample) {
  const access = logrosSampleAccess();
  const sampleActivity = {
    wheelBaseline: sharedSample.wheelBaseline,
    context: sharedSample.context,
    board: sharedSample.board,
    wheelComparison: sharedSample.wheelComparison,
    strengthsSummary: sharedSample.strengthsSummary,
    saboteurSummary: sharedSample.saboteurSummary,
    ownContribution: sharedSample.contributions[0],
  };
  mountParticipantWorkspace(root, {
    access,
    initialOwn: { name: 'Ana Ejemplo', data: logrosSampleObserverData(), submittedAt: null },
    initialActivity: sampleActivity,
    onSaveObserver: async ({ action, name, data }) => {
      const checked = logrosValidateObserverData(data, action === 'submit');
      if (checked.error) throw new Error(checked.error);
      return { data: checked.data, submittedAt: action === 'submit' ? Date.now() : null, updatedAt: Date.now() };
    },
    onSaveActivity: async (name, contribution) => {
      sharedSample.contributions[0] = { name, ...contribution };
      sharedSample.wheelComparison = logrosComputeWheelComparison(sharedSample.wheelBaseline, sharedSample.contributions);
      sharedSample.strengthsSummary = logrosComputeStrengthsSummary(sharedSample.contributions);
      sharedSample.saboteurSummary = logrosComputeSaboteurSummary(sharedSample.contributions);
      return {
        ...sampleActivity,
        wheelComparison: sharedSample.wheelComparison,
        strengthsSummary: sharedSample.strengthsSummary,
        saboteurSummary: sharedSample.saboteurSummary,
        ownContribution: contribution,
      };
    },
    onSaveBoard: async board => {
      sharedSample.board = structuredClone(board);
      sampleActivity.board = sharedSample.board;
      return { ...sampleActivity, board: sharedSample.board };
    },
  });
}

export function explorarLogros(root) {
  root.classList.add('logros-explorer');
  const sharedSample = logrosSampleDetail();
  logrosRefreshSummary(sharedSample);
  const content = document.createElement('div');
  root.replaceChildren(content);
  explorerStages(content, [
    ['participante', 'Vista del participante'],
    ['coach', 'Panel del coach'],
  ], stage => {
    const stageRoot = document.createElement('div');
    content.replaceChildren(stageRoot);
    if (stage === 'participante') logrosExplorarParticipante(stageRoot, sharedSample);
    else void logrosCoachSession(stageRoot, '0'.repeat(32), { sample: true, detail: sharedSample });
  });
}
