import { coachingPdfLibrary, coachingCreatePdfWriter } from './coaching-ui.js';

export const ALBUM_AREAS = [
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

export const ALBUM_MONTHS = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

export function albumChallengesForYear(year = 2027) {
  const yr = Number(year) || 2027;
  const prev = yr - 1;
  return {
    personal: [
      `Dedica 15 minutos sin pantallas esta semana para agradecer 3 aprendizajes de ${prev}.`,
      'Escribe una afirmación inspirada en Jeremías 29:11 y déjala visible en enero.',
      `Regálate una caminata en silencio para conectar con tu propósito ${yr}.`,
    ],
    familiar: [
      'Organicen una cena en enero donde cada uno comparta un sueño y un motivo de gratitud.',
      'Creen un frasco de bendiciones: cada domingo escriban algo bueno de la semana.',
      'Dediquen una tarde sin celulares para jugar, reír y celebrar en familia.',
    ],
  };
}

export function albumChallengeText(modeKey, challengeIdx, year = 2027) {
  const lists = albumChallengesForYear(year);
  const list = lists[modeKey === 'personal' ? 'personal' : 'familiar'];
  const idx = Number.isFinite(Number(challengeIdx)) ? Math.abs(Math.trunc(Number(challengeIdx))) : 0;
  return list[idx % list.length];
}

export function albumCodeFormat(value) {
  const clean = String(value || '').replace(/[-\s]/g, '').toUpperCase();
  const match = clean.match(/^(ALB|ANO)([A-F0-9]{16})$/);
  if (match) return match[1] + '-' + match[2].match(/.{1,4}/g).join('-');
  return clean.match(/.{1,4}/g)?.join('-') || '—';
}

export function albumSafeImageUrl(value) {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  return /^data:image\/(jpeg|jpg|png|webp|svg\+xml);(base64|charset=utf-8),/i.test(trimmed) ? trimmed : '';
}

function formatDateTime(ts) {
  if (!Number.isFinite(Number(ts))) return '';
  try {
    return new Intl.DateTimeFormat('es-CO', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'America/Bogota',
    }).format(Number(ts));
  } catch {
    return new Date(Number(ts)).toLocaleString('es-CO');
  }
}

function renderModeToPdf(writer, mode, modeKey, year, sectionOffset = 0) {
  const prev = year - 1;
  const label = modeKey === 'personal' ? 'Modo Personal' : 'Modo Familiar';
  const cur = Array.isArray(mode.wheelCurrent) && mode.wheelCurrent.length === 9 ? mode.wheelCurrent : [8, 7, 7, 8, 6, 7, 7, 7, 8];
  const exp = Array.isArray(mode.wheelExpected) && mode.wheelExpected.length === 9 ? mode.wheelExpected : [10, 9, 9, 10, 9, 9, 9, 9, 10];
  let maxGap = -99;
  let maxIdx = 0;
  for (let i = 0; i < 9; i++) {
    const gap = Number(exp[i] || 0) - Number(cur[i] || 0);
    if (gap > maxGap) { maxGap = gap; maxIdx = i; }
  }
  const opportunity = maxGap > 0
    ? `${ALBUM_AREAS[maxIdx]} (${cur[maxIdx]} -> ${exp[maxIdx]}, brecha +${maxGap})`
    : 'Equilibrio alineado';

  writer.sectionHeader(String(sectionOffset + 1), `Portada y propósito · ${label}`);
  writer.drawCard({
    title: mode.title || `${year}: Álbum de los Sueños`,
    badge: label,
    lines: [
      { label: `Gratitud por ${prev}`, value: mode.gratitude2026 || 'Sin registro todavía.' },
      { label: `Respuesta para ${year}`, value: mode.yearAnswer || 'Sin registro todavía.' },
    ],
  });

  writer.sectionHeader(String(sectionOffset + 2), `Rueda de la Vida ${year} · ${label}`, `Mayor oportunidad de crecimiento: ${opportunity}`);
  writer.drawRadarWheel(ALBUM_AREAS, cur, {
    baselineScores: exp,
    maxScore: 10,
    caption: 'Línea verde sólida: nivel actual · Línea dorada punteada: nivel esperado',
  });
  const wheelRows = ALBUM_AREAS.map((area, index) => {
    const c = Number(cur[index] || 0);
    const e = Number(exp[index] || 0);
    const diff = e - c;
    return [area, `${c} / 10`, `${e} / 10`, diff > 0 ? `+${diff}` : String(diff)];
  });
  writer.drawTable(
    ['Área de vida', 'Nivel actual', 'Nivel esperado', 'Brecha'],
    wheelRows,
    [76, 34, 38, 32],
    ['left', 'center', 'center', 'center'],
  );

  writer.sectionHeader(String(sectionOffset + 3), `Carta al Futuro · ${label}`, `Candado simbólico: abrir el 31 de diciembre de ${year}`);
  writer.drawCard({
    title: mode.letter?.sealed ? 'Carta sellada' : 'Carta en borrador',
    badge: mode.letter?.sealed ? 'SELLADA' : 'ABIERTA',
    accent: mode.letter?.sealed ? writer.colors.gold : writer.colors.green,
    body: mode.letter?.body || 'Sin carta escrita todavía.',
    lines: mode.letter?.signature ? [{ label: 'Firma', value: mode.letter.signature }] : [],
  });

  writer.sectionHeader(String(sectionOffset + 4), `Sueños en Polaroids · ${label}`);
  const polaroids = Array.isArray(mode.polaroids) ? mode.polaroids : [];
  if (polaroids.length) {
    polaroids.forEach((item, index) => {
      writer.drawCard({
        title: `${index + 1}. ${item.title || 'Sueño'}`,
        badge: item.owner || `Sueño ${index + 1}`,
        lines: [
          { label: modeKey === 'personal' ? 'Por qué me ilusiona' : 'Por qué nos ilusiona', value: item.why || '—' },
          { label: 'Primer paso en enero', value: item.step || '—' },
          { label: 'Responsable / fecha', value: item.owner || '—' },
        ],
      });
    });
  } else {
    writer.paragraph('No hay tarjetas registradas en este modo.', { muted: true });
  }

  writer.sectionHeader(String(sectionOffset + 5), `Raspa y Gana: Micro-reto de Enero ${year} · ${label}`);
  writer.drawCard({
    title: 'Reto elegido',
    accent: writer.colors.gold,
    body: albumChallengeText(modeKey, mode.challengeIdx, year),
  });

  writer.sectionHeader(String(sectionOffset + 6), `Agradecimientos ${year} · ${label}`);
  const months = Array.isArray(mode.months) ? mode.months : [];
  const monthRows = ALBUM_MONTHS.map((name, index) => {
    const entry = months[index] || { text: '', done: false };
    return [name, entry.text ? entry.text : 'Pendiente', entry.done ? 'Sello dorado' : 'Pendiente'];
  });
  writer.drawTable(
    ['Mes', 'Agradecimiento', 'Estado'],
    monthRows,
    [32, 118, 30],
    ['left', 'left', 'center'],
  );
}

export async function downloadAlbumSuenosPdf({
  participantName = 'Participante',
  year = 2027,
  yearCode = '',
  finalizedAt = null,
  updatedAt = null,
  content = {},
  modeKey = null,
  includeBothModes = false,
  isDemo = false,
} = {}) {
  const Pdf = await coachingPdfLibrary();
  const yr = Number(year) || 2027;
  const rightSubtitle = isDemo
    ? `Demostración · Álbum ${yr}`
    : `Álbum de los Sueños · ${yr}`;
  const writer = coachingCreatePdfWriter(Pdf, rightSubtitle);

  const modes = content?.modes || { familiar: content || {}, personal: {} };
  const activeKey = modeKey === 'personal' || modeKey === 'familiar'
    ? modeKey
    : (content?.selectedMode === 'personal' ? 'personal' : 'familiar');

  const metaPairs = [
    ['Participante', participantName || '—'],
    ['Año del álbum', String(yr)],
    ['Estado', isDemo ? 'Demostración · Datos de ejemplo' : (finalizedAt ? 'Finalizado (solo lectura)' : 'En curso')],
    ['Código anual', yearCode ? albumCodeFormat(yearCode) : 'Disponible al guardar'],
  ];
  if (updatedAt) metaPairs.push(['Última actualización', formatDateTime(updatedAt)]);
  if (finalizedAt) metaPairs.push(['Finalizado el', formatDateTime(finalizedAt)]);

  const activeMode = modes[activeKey] || {};
  const completedMonths = (Array.isArray(activeMode.months) ? activeMode.months : []).filter(m => m?.done && m?.text).length;
  const wheelAvg = Array.isArray(activeMode.wheelCurrent) && activeMode.wheelCurrent.length
    ? (activeMode.wheelCurrent.reduce((a, b) => a + Number(b || 0), 0) / activeMode.wheelCurrent.length).toFixed(1)
    : '—';

  writer.coverHeader({
    title: `Álbum de los Sueños ${yr}`,
    subtitle: isDemo
      ? 'Demostración · Datos ficticios de ejemplo. Sin validez ni registro en base de datos.'
      : (includeBothModes
        ? 'Informe completo con versiones Familiar y Personal.'
        : (activeKey === 'personal' ? 'Edición Personal' : 'Edición Familiar')),
    metaPairs,
    kpis: [
      { label: 'Promedio rueda', value: wheelAvg === '—' ? '—' : `${wheelAvg}/10`, note: 'Nivel actual' },
      { label: 'Carta al futuro', value: activeMode.letter?.sealed ? 'Sellada' : 'Abierta', note: `Abrir 31 dic ${yr}`, accent: writer.colors.gold },
      { label: 'Agradecimientos', value: `${completedMonths}/12`, note: 'Meses con sello' },
    ],
  });

  if (includeBothModes) {
    renderModeToPdf(writer, modes.familiar || {}, 'familiar', yr, 0);
    writer.newPage();
    renderModeToPdf(writer, modes.personal || {}, 'personal', yr, 6);
  } else {
    renderModeToPdf(writer, activeMode, activeKey, yr, 0);
  }

  const footerText = isDemo
    ? 'Paola Andrea Peña · Demostración (datos ficticios)'
    : `Paola Andrea Peña · Álbum de los Sueños ${yr}`;
  writer.finish(footerText);
  const slug = String(participantName || 'album')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'album';
  const fileName = isDemo
    ? `album-de-los-suenos-demo-${yr}.pdf`
    : `album-de-los-suenos-${slug}-${yr}.pdf`;
  writer.pdf.save(fileName);
}
