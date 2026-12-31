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
      'Escribe una afirmación inspirada en Jeremías 29:11 y déjala en un lugar visible.',
      `Regálate una caminata en silencio para conectar con tu propósito ${yr}.`,
      'Limpia y ordena un espacio de tu casa que represente un nuevo comienzo.',
      'Llama o escribe a alguien especial solo para darle las gracias por su presencia.',
      'Elige un hábito pequeño de bienestar (agua, sueño o respiración) y cúmplelo 7 días seguidos.',
      'Haz una pausa de mitad de año: celebra 3 avances que antes no estabas reconociendo.',
      'Aprende algo nuevo que te ilusione: un capítulo, una clase o una receta distinta.',
      'Suelta una carga o pendiente que ya cumplió su ciclo y escribe qué aprendiste.',
      'Invierte una tarde entera en algo que disfrutes solo por placer, sin culpa.',
      'Haz un gesto concreto de generosidad con alguien que no lo espere.',
      `Lee tu álbum de ${yr} con calma y celebra cada paso que diste este año.`,
    ],
    familiar: [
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
      `Reúnanse al cierre de ${yr} para abrir su carta, brindar y agradecer lo vivido.`,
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
  return /^data:image\/(jpeg|jpg|png|webp|svg\+xml);(base64|charset=utf-8),/i.test(trimmed) || /^https:\/\/album-suenos-fotos\.pages\.dev\/[A-Za-z0-9._/-]+\.webp$/i.test(trimmed) ? trimmed : '';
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

  // Foto de portada (ancho completo)
  const coverSrc = albumSafeImageUrl(mode.coverPhoto);
  if (coverSrc) {
    const coverW = writer.contentWidth;
    const coverH = coverW * 0.62;
    writer.ensure(coverH + 8);
    const cy = writer.getY();
    writer.drawImage(coverSrc, { x: writer.margin, y: cy, w: coverW, h: coverH });
    writer.advanceY(coverH + 7);
  }

  writer.sectionHeader(String(sectionOffset + 1), `Portada y propósito · ${label}`);
  writer.drawCard({
    title: mode.title || `${year}: Álbum de los Sueños`,
    badge: label,
    lines: [
      { label: modeKey === 'personal' ? 'Nombre' : 'Familia', value: mode.ownerName || '—' },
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
  if (mode.wheelReflection) {
    writer.drawCard({
      title: 'Reflexión de la Rueda de la Vida',
      badge: 'COACHING',
      accent: writer.colors.gold,
      body: mode.wheelReflection,
    });
  }

  writer.sectionHeader(String(sectionOffset + 3), `Carta al Futuro · ${label}`, `Candado simbólico: abrir el 31 de diciembre de ${year}`);
  writer.drawCard({
    title: mode.letter?.sealed ? 'Carta sellada' : 'Carta en borrador',
    badge: mode.letter?.sealed ? 'SELLADA' : 'ABIERTA',
    accent: mode.letter?.sealed ? writer.colors.gold : writer.colors.green,
    body: mode.letter?.body || 'Sin carta escrita todavía.',
    lines: mode.letter?.signature ? [{ label: 'Firma', value: mode.letter.signature }] : [],
  });

  writer.sectionHeader(String(sectionOffset + 4), `9 Áreas de Sueños y Reflexión · ${label}`);
  const areaPages = Array.isArray(mode.areaPages) ? mode.areaPages : [];
  ALBUM_AREAS.forEach((areaName, idx) => {
    const page = areaPages[idx] || {};
    const photoCount = Array.isArray(page.photos) ? page.photos.length : 0;
    writer.drawCard({
      title: `${idx + 1}. ${areaName} — ${page.title || 'Sin título'}`,
      badge: `${cur[idx]} -> ${exp[idx]}`,
      meta: photoCount ? `${photoCount} foto(s) en esta página` : '',
      lines: [
        { label: 'Reflexión', value: page.reflection || 'Sin reflexión escrita todavía.' },
        { label: 'Primer paso concreto', value: page.step || '—' },
        { label: 'Responsable / fecha', value: page.owner || '—' },
      ],
      images: Array.isArray(page.photos) ? page.photos : [],
    });
  });

  writer.sectionHeader(String(sectionOffset + 5), `Hoja de Viajes y Mapamundi · ${label}`);
  const travelPage = mode.travelPage && typeof mode.travelPage === 'object' ? mode.travelPage : {};
  const travelPhotos = Array.isArray(travelPage.photos) ? travelPage.photos : [];
  const travelDests = Array.isArray(travelPage.destinations) ? travelPage.destinations : [];
  const destLines = travelDests.map(d => {
    const placeLabel = d.place ? `${d.place} (${d.country})` : d.country;
    return d.note ? `• ${placeLabel} — ${d.note}` : `• ${placeLabel}`;
  });
  const legacyPicks = Array.isArray(mode.travel?.picks) ? mode.travel.picks : [];
  const travelBody = destLines.length
    ? destLines.join('\n')
    : (legacyPicks.length ? legacyPicks.join('\n') : 'Aún no hay destinos marcados en el mapamundi.');
  const photoCaptions = travelPhotos.map(p => p?.caption).filter(Boolean).join(', ');
  writer.drawCard({
    title: travelPage.title || 'Destinos soñados y mapamundi',
    badge: `${travelDests.length} destino(s) · ${travelPhotos.length} foto(s)`,
    meta: photoCaptions ? `Fotos: ${photoCaptions}` : '',
    body: travelBody,
    images: travelPhotos,
    lines: [
      { label: 'Reflexión', value: travelPage.reflection || mode.travel?.notes || 'Sin reflexión todavía.' },
      { label: 'Primer paso', value: travelPage.step || '—' },
      { label: 'Responsable / fecha', value: travelPage.owner || '—' },
    ],
  });

  writer.sectionHeader(String(sectionOffset + 6), `Raspa y Gana Mensual (12 meses) · ${label}`);
  const scratch = mode.scratch || {};
  const order = Array.isArray(scratch.order) && scratch.order.length === 12
    ? scratch.order
    : Array.from({ length: 12 }, (_, i) => i);
  const revealed = Array.isArray(scratch.revealed) ? scratch.revealed : [];
  const scratchRows = ALBUM_MONTHS.map((monthName, idx) => {
    const done = Boolean(revealed[idx]);
    const challenge = albumChallengeText(modeKey, order[idx] ?? idx, year);
    return [monthName, done ? challenge : '(Tarjeta aún sin raspar)', done ? 'Descubierto' : 'Pendiente'];
  });
  writer.drawTable(
    ['Mes', 'Micro-reto', 'Estado'],
    scratchRows,
    [28, 124, 28],
    ['left', 'left', 'center'],
  );

  writer.sectionHeader(String(sectionOffset + 7), `Agradecimientos ${year} · ${label}`);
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

  writer.sectionHeader(String(sectionOffset + 8), `Cierre: palabra, oración y vela · ${label}`);
  const closing = mode.closing && typeof mode.closing === 'object' ? mode.closing : {};
  const lit = Number(closing.candleLitAt);
  const litText = Number.isFinite(lit) && lit > 0
    ? formatDateTime(lit)
    : 'Sin encender';
  writer.drawCard({
    title: closing.word ? `Palabra del año: ${closing.word}` : 'Cierre con fe y gratitud',
    badge: litText !== 'Sin encender' ? 'VELA ENCENDIDA' : 'CIERRE',
    accent: litText !== 'Sin encender' ? writer.colors.gold : writer.colors.green,
    meta: litText !== 'Sin encender' ? `Momento de entrega: ${litText}` : 'Vela simbólica aún sin encender',
    lines: [
      { label: 'Mi palabra para este año', value: closing.word || '—' },
      { label: 'Mi oración', value: closing.prayer || 'Sin oración escrita todavía.' },
      { label: 'Mi agradecimiento final', value: closing.gratitude || '—' },
      { label: 'Vela simbólica', value: litText !== 'Sin encender' ? `Encendida el ${litText}` : 'Pendiente por encender' },
    ],
  });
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
  const activeMode = modes[activeKey] || {};
  const displayOwner = activeMode.ownerName || participantName || '—';

  const metaPairs = [
    ['Familia / Persona', displayOwner],
    ['Año del álbum', String(yr)],
    ['Estado', isDemo ? 'Demostración · Datos de ejemplo' : (finalizedAt ? 'Finalizado (Raspa y Gana y Agradecimientos activos)' : 'En curso')],
    ['Código personal', yearCode ? albumCodeFormat(yearCode) : 'Disponible al guardar'],
  ];
  if (updatedAt) metaPairs.push(['Última actualización', formatDateTime(updatedAt)]);
  if (finalizedAt) metaPairs.push(['Finalizado el', formatDateTime(finalizedAt)]);

  const completedMonths = (Array.isArray(activeMode.months) ? activeMode.months : []).filter(m => m?.done && m?.text).length;
  const revealedScratch = (Array.isArray(activeMode.scratch?.revealed) ? activeMode.scratch.revealed : []).filter(Boolean).length;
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
      { label: 'Promedio rueda', value: wheelAvg === '—' ? '—' : `${wheelAvg}/10`, note: '9 áreas actuales' },
      { label: 'Retos descubiertos', value: `${revealedScratch}/12`, note: 'Raspa y gana', accent: writer.colors.gold },
      { label: 'Agradecimientos', value: `${completedMonths}/12`, note: 'Meses con sello' },
    ],
  });

  if (includeBothModes) {
    renderModeToPdf(writer, modes.familiar || {}, 'familiar', yr, 0);
    writer.newPage();
    renderModeToPdf(writer, modes.personal || {}, 'personal', yr, 8);
  } else {
    renderModeToPdf(writer, activeMode, activeKey, yr, 0);
  }

  const footerText = isDemo
    ? 'Paola Andrea Peña · Demostración (datos ficticios)'
    : `Paola Andrea Peña · Álbum de los Sueños ${yr}`;
  writer.finish(footerText);
  const slug = String(displayOwner || 'album')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'album';
  const fileName = isDemo
    ? `album-de-los-suenos-demo-${yr}.pdf`
    : `album-de-los-suenos-${slug}-${yr}.pdf`;
  try {
    const blob = writer.pdf.output('blob');
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch {
    writer.pdf.save(fileName);
  }
}
