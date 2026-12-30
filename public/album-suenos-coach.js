import { coachingShowDeleteModal, coachingShowConfirmToast } from './coaching-ui.js';
import {
  ALBUM_AREAS,
  ALBUM_MONTHS,
  albumChallengeText,
  albumCodeFormat,
  albumSafeImageUrl,
  downloadAlbumSuenosPdf,
} from './album-suenos-pdf.js';

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));
const text = value => esc(value || '—').replace(/\n/g, '<br>');

const assetSearch = (() => {
  try { return new URL(import.meta.url).search || ''; }
  catch { return ''; }
})();

const dateTimeFormat = new Intl.DateTimeFormat('es-CO', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'America/Bogota',
});
const formatDate = value => Number.isFinite(Number(value)) ? dateTimeFormat.format(Number(value)) : 'Sin fecha';

async function albumCoachRequest(path = '', method = 'GET', body) {
  const response = await fetch('/api/album-suenos' + path, {
    method,
    headers: { 'X-Coach-Mode': '1', ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || 'No se pudo completar la operación.');
    error.status = response.status;
    throw error;
  }
  return data;
}

function albumDirectUrl(rawCode) {
  return new URL('/album-de-los-suenos?codigo=' + encodeURIComponent(rawCode), location.origin).href;
}

async function copyTextWithFallback(value, statusEl, inputEl, okLabel) {
  try {
    await navigator.clipboard.writeText(value);
    if (statusEl) statusEl.textContent = okLabel;
  } catch {
    if (inputEl) { inputEl.focus(); inputEl.select(); }
    if (statusEl) statusEl.textContent = 'Texto seleccionado. Cópialo con tu teclado.';
  }
}

function shareDetails(rawCode, open = false, summaryLabel = 'Compartir código y enlace') {
  const formatted = albumCodeFormat(rawCode);
  const url = albumDirectUrl(rawCode);
  return '<details class="album-share"' + (open ? ' open' : '') + '>' +
    '<summary>' + esc(summaryLabel) + '</summary>' +
    '<div class="album-share-fields">' +
      '<label class="field">Código<div class="album-share-row">' +
        '<input readonly data-album-copy-input value="' + esc(formatted) + '">' +
        '<button type="button" class="button" data-album-copy="code">Copiar código</button>' +
      '</div></label>' +
      '<label class="field">Enlace directo<div class="album-share-row">' +
        '<input readonly data-album-copy-input value="' + esc(url) + '">' +
        '<button type="button" class="button" data-album-copy="link">Copiar enlace</button>' +
      '</div></label>' +
      '<span class="muted" data-album-copy-status role="status"></span>' +
    '</div></details>';
}

function modeSection(mode, label, modeKey, year) {
  const wheel = Array.isArray(mode.wheelCurrent) ? mode.wheelCurrent : [];
  const expected = Array.isArray(mode.wheelExpected) ? mode.wheelExpected : [];
  const polaroids = Array.isArray(mode.polaroids) ? mode.polaroids : [];
  const months = Array.isArray(mode.months) ? mode.months : [];
  const coverPhoto = albumSafeImageUrl(mode.coverPhoto);
  const challengeLabel = albumChallengeText(modeKey, mode.challengeIdx, year);
  const prevYear = (Number(year) || 2027) - 1;

  return '<section class="album-mode-section">' +
    '<h4>' + esc(label) + '</h4>' +
    '<h5>Portada y propósito</h5>' +
    '<div class="album-cover-preview">' +
      (coverPhoto ? '<img class="album-cover-thumb" src="' + esc(coverPhoto) + '" alt="Portada del álbum">' : '') +
      '<dl class="album-detail-grid">' +
        '<dt>Título</dt><dd>' + text(mode.title) + '</dd>' +
        '<dt>Gratitud por ' + esc(prevYear) + '</dt><dd>' + text(mode.gratitude2026) + '</dd>' +
        '<dt>Respuesta ' + esc(year) + '</dt><dd>' + text(mode.yearAnswer) + '</dd>' +
      '</dl>' +
    '</div>' +
    '<h5>Rueda de la Vida</h5>' +
    '<div class="album-wheel-summary">' +
      (wheel.length
        ? wheel.map((value, index) =>
          '<span><strong>' + esc(ALBUM_AREAS[index] || ('Área ' + (index + 1))) + '</strong><em>' + esc(value) + ' → ' + esc(expected[index] ?? '—') + '</em></span>'
        ).join('')
        : '<span>Sin calificaciones.</span>') +
    '</div>' +
    '<h5>Carta al futuro</h5>' +
    '<dl class="album-detail-grid">' +
      '<dt>Estado</dt><dd>' + (mode.letter?.sealed ? 'Sellada' : 'Abierta / pendiente') + '</dd>' +
      '<dt>Carta</dt><dd>' + text(mode.letter?.body) + '</dd>' +
      '<dt>Firma</dt><dd>' + text(mode.letter?.signature) + '</dd>' +
    '</dl>' +
    '<h5>Polaroids</h5>' +
    '<div class="album-polaroid-summary">' +
      (polaroids.length
        ? polaroids.map(item => {
          const photo = albumSafeImageUrl(item.photo);
          return '<article>' +
            (photo ? '<img class="album-polaroid-thumb" src="' + esc(photo) + '" alt="' + esc(item.title || 'Sueño') + '">' : '') +
            '<strong>' + text(item.title) + '</strong>' +
            '<p><b>Por qué:</b> ' + text(item.why) + '</p>' +
            '<p><b>Primer paso:</b> ' + text(item.step) + '</p>' +
            '<p><b>Responsable / fecha:</b> ' + text(item.owner) + '</p>' +
          '</article>';
        }).join('')
        : '<p class="muted">Sin polaroids registradas.</p>') +
    '</div>' +
    '<h5>Raspa y gana</h5>' +
    '<p>' + esc(challengeLabel) + '</p>' +
    '<h5>Agradecimientos ' + esc(year) + '</h5>' +
    '<div class="album-month-summary">' +
      ALBUM_MONTHS.map((monthName, index) => {
        const item = months[index] || { text: '', done: false };
        return '<span class="' + (item.done ? 'is-done' : '') + '"><strong>' + esc(monthName) + ':</strong> ' +
          (item.text ? text(item.text) : '<em class="muted">Pendiente</em>') +
          (item.done ? ' · ✦' : '') + '</span>';
      }).join('') +
    '</div>' +
  '</section>';
}

function attachShareHandlers(root) {
  root.addEventListener('click', async event => {
    const copyBtn = event.target.closest('[data-album-copy]');
    if (!copyBtn) return;
    const row = copyBtn.closest('.album-share-row');
    const details = copyBtn.closest('.album-share');
    const input = row?.querySelector('[data-album-copy-input]');
    const status = details?.querySelector('[data-album-copy-status]');
    if (!input) return;
    const label = copyBtn.dataset.albumCopy === 'link' ? 'Enlace copiado.' : 'Código copiado.';
    await copyTextWithFallback(input.value, status, input, label);
  });
}

function renderList(root, data, { message = '', createdId = '' } = {}) {
  root.innerHTML =
    '<section class="panel">' +
      '<h2>Álbum de los Sueños</h2>' +
      '<p>Crea un acceso individual y comparte el código o enlace directo con cada participante.</p>' +
      '<form id="album-create">' +
        '<label class="field">Nombre del participante<input name="participantName" maxlength="120" required></label>' +
        '<div class="actions"><button class="button primary" type="submit">Crear álbum y generar acceso</button></div>' +
        '<p class="album-status" role="status">' + esc(message) + '</p>' +
      '</form>' +
    '</section>' +
    '<section class="panel stacked">' +
      '<h3>Álbumes creados</h3>' +
      (data.albums.length
        ? '<ul class="album-list">' + data.albums.map(item =>
          '<li>' +
            '<div class="album-list-main">' +
              '<strong>' + esc(item.participantName) + '</strong>' +
              '<p class="muted">Código: <span class="album-code">' + esc(albumCodeFormat(item.accessCode)) + '</span> · ' +
                esc(item.years) + ' año(s) · ' + esc(item.finalizedYears || 0) + ' finalizado(s)</p>' +
              shareDetails(item.accessCode, item.id === createdId) +
            '</div>' +
            '<div class="album-coach-actions">' +
              '<button type="button" class="button" data-album-view="' + esc(item.id) + '">Consultar</button>' +
              '<button type="button" class="button danger" data-album-delete="' + esc(item.id) + '" data-album-name="' + esc(item.participantName) + '">Eliminar</button>' +
            '</div>' +
          '</li>'
        ).join('') + '</ul>'
        : '<p class="muted">Todavía no hay álbumes creados.</p>') +
    '</section>';

  const form = root.querySelector('#album-create');
  const statusEl = root.querySelector('.album-status');
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const button = event.submitter;
    button.disabled = true;
    statusEl.classList.remove('is-error');
    try {
      const result = await albumCoachRequest('', 'POST', Object.fromEntries(new FormData(event.target)));
      await loadCoach(root, {
        message: 'Acceso creado: ' + albumCodeFormat(result.album.accessCode),
        createdId: result.album.id,
      });
      coachingShowConfirmToast({
        title: 'Álbum creado con éxito',
        message: 'Código generado: ' + albumCodeFormat(result.album.accessCode),
      });
    } catch (error) {
      if (error.status === 401) { location.reload(); return; }
      statusEl.textContent = error.message;
      statusEl.classList.add('is-error');
      button.disabled = false;
    }
  });

  root.onclick = async event => {
    const view = event.target.closest('[data-album-view]');
    if (view) {
      try {
        const detail = await albumCoachRequest('?id=' + encodeURIComponent(view.dataset.albumView));
        renderDetail(root, detail);
      } catch (error) {
        if (error.status === 401) { location.reload(); return; }
        statusEl.textContent = error.message;
        statusEl.classList.add('is-error');
      }
      return;
    }
    const del = event.target.closest('[data-album-delete]');
    if (!del) return;
    await coachingShowDeleteModal({
      title: 'Eliminar álbum de los Sueños',
      entityLabel: del.dataset.albumName,
      warning: 'Se eliminarán todos los años, contenidos y códigos de este álbum. Esta acción no se puede deshacer.',
      expectedText: 'ELIMINAR',
      confirmLabel: 'Eliminar álbum',
      onConfirm: async () => {
        await albumCoachRequest('?id=' + encodeURIComponent(del.dataset.albumDelete), 'DELETE');
        await loadCoach(root, { message: 'Álbum eliminado.' });
        coachingShowConfirmToast({ title: 'Álbum eliminado con éxito', message: 'Se eliminó «' + del.dataset.albumName + '».' });
      },
    });
  };
}

function renderDetail(root, data) {
  root.innerHTML =
    '<section class="panel">' +
      '<div class="album-detail-header">' +
        '<div class="album-coach-actions">' +
          '<button type="button" class="button" data-album-back>← Volver a álbumes</button>' +
          '<strong>' + esc(data.album.participantName) + '</strong>' +
        '</div>' +
        '<span class="muted">Código maestro: <span class="album-code">' + esc(albumCodeFormat(data.album.accessCode)) + '</span></span>' +
      '</div>' +
      shareDetails(data.album.accessCode, false, 'Compartir acceso maestro del participante') +
      (data.years.length
        ? data.years.map((year, idx) =>
          '<article class="album-year-card">' +
            '<div class="album-year-head">' +
              '<div>' +
                '<h3>Año ' + esc(year.year) + (year.finalizedAt ? ' · Finalizado (solo lectura)' : ' · En curso') + '</h3>' +
                '<p class="muted">Código anual: <span class="album-code">' + esc(albumCodeFormat(year.yearCode)) + '</span> · Actualizado: ' + esc(formatDate(year.updatedAt)) + '</p>' +
              '</div>' +
              '<div class="album-coach-actions">' +
                '<button type="button" class="button primary" data-album-pdf="' + idx + '">Descargar PDF</button>' +
                (year.finalizedAt
                  ? '<button type="button" class="button" data-album-reopen="' + esc(year.year) + '">Reabrir año</button>'
                  : '') +
              '</div>' +
            '</div>' +
            shareDetails(year.yearCode, false, 'Compartir código anual de consulta (' + year.year + ')') +
            modeSection(year.content?.modes?.familiar || year.content || {}, 'Modo Familiar', 'familiar', year.year) +
            (year.content?.modes ? modeSection(year.content.modes.personal || {}, 'Modo Personal', 'personal', year.year) : '') +
          '</article>'
        ).join('')
        : '<p class="muted">Este álbum todavía no tiene años registrados.</p>') +
    '</section>';

  root.onclick = async event => {
    if (event.target.closest('[data-album-back]')) {
      await loadCoach(root);
      return;
    }
    const pdfBtn = event.target.closest('[data-album-pdf]');
    if (pdfBtn) {
      const yearData = data.years[Number(pdfBtn.dataset.albumPdf)];
      if (!yearData) return;
      pdfBtn.disabled = true;
      try {
        await downloadAlbumSuenosPdf({
          participantName: data.album.participantName,
          year: yearData.year,
          yearCode: yearData.yearCode,
          finalizedAt: yearData.finalizedAt,
          updatedAt: yearData.updatedAt,
          content: yearData.content,
          includeBothModes: Boolean(yearData.content?.modes),
        });
        coachingShowConfirmToast({ title: 'PDF generado con éxito', message: 'Álbum ' + yearData.year + ' descargado.' });
      } catch (error) {
        coachingShowConfirmToast({ title: 'Error al generar PDF', message: error?.message || 'Intenta de nuevo.' });
      } finally {
        pdfBtn.disabled = false;
      }
      return;
    }
    const reopenBtn = event.target.closest('[data-album-reopen]');
    if (reopenBtn) {
      const yearNum = Number(reopenBtn.dataset.albumReopen);
      if (!confirm('¿Deseas reabrir el año ' + yearNum + ' para que el participante vuelva a editarlo?')) return;
      reopenBtn.disabled = true;
      try {
        await albumCoachRequest('?id=' + encodeURIComponent(data.album.id), 'PATCH', { action: 'reopen', year: yearNum });
        const refreshed = await albumCoachRequest('?id=' + encodeURIComponent(data.album.id));
        renderDetail(root, refreshed);
        coachingShowConfirmToast({ title: 'Año reabierto', message: 'El participante ya puede editar nuevamente el año ' + yearNum + '.' });
      } catch (error) {
        if (error.status === 401) { location.reload(); return; }
        reopenBtn.disabled = false;
        alert(error.message || 'No pudimos reabrir el año.');
      }
    }
  };
}

async function loadCoach(root, options = {}) {
  const data = await albumCoachRequest();
  renderList(root, data, options);
}

export async function setupCoachAlbum(root) {
  root.innerHTML = '<p class="muted">Cargando álbumes…</p>';
  if (!root.dataset.albumShareBound) {
    attachShareHandlers(root);
    root.dataset.albumShareBound = '1';
  }
  try {
    await loadCoach(root);
  } catch (error) {
    if (error.status === 401) throw error;
    root.innerHTML = '<section class="panel"><p class="inline-error">' + esc(error.message) + '</p></section>';
  }
}

export async function exploreAlbum(root) {
  root.innerHTML =
    '<section class="album-explorer-shell">' +
      '<div class="album-explorer-heading">' +
        '<p class="mini">Explorador · Datos de ejemplo</p>' +
        '<h2>Álbum de los Sueños</h2>' +
        '<p>Recorrido visual completo de las seis páginas del álbum (modos Familiar y Personal). Esta vista no crea accesos, no guarda cambios y no usa datos reales.</p>' +
      '</div>' +
      '<div class="album-explorer-loading" role="status">Cargando el álbum de ejemplo…</div>' +
    '</section>';

  const frame = document.createElement('iframe');
  frame.className = 'album-explorer-frame';
  frame.title = 'Explorador del Álbum de los Sueños';
  frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-modals allow-downloads');

  window.__ALBUM_EXPLORER_PDF__ = async payload => {
    await downloadAlbumSuenosPdf({
      participantName: 'Muestra de exploración',
      year: payload?.year || 2027,
      yearCode: 'ANO-DEMO-0000-0000-0001',
      finalizedAt: null,
      content: payload?.content || {},
      modeKey: payload?.content?.selectedMode || 'familiar',
      isDemo: true,
    });
  };

  try {
    const response = await fetch('/album-de-los-suenos?codigo=__explorador__');
    if (!response.ok) throw new Error('No pudimos cargar el diseño del álbum.');
    let html = await response.text();
    html = html.replace(/<script\s+type=["']module["'][^>]*src=["'][^"']*album-suenos\.js[^"']*["'][^>]*><\/script>/gi, '');

    const padMonths = entries => Array.from({ length: 12 }, (_, idx) => entries[idx] || { text: '', done: false });
    const example = {
      selectedMode: 'familiar',
      modes: {
        familiar: {
          title: '2027: Nuestro álbum de encuentros y sueños',
          gratitude2026: 'Agradecemos las conversaciones en familia, los abrazos y la valentía de iniciar nuevos proyectos juntos.',
          yearAnswer: 'Nos haría sentir más unidos celebrar una reunión mensual sin pantallas y acompañarnos en cada pequeño avance.',
          letter: {
            body: 'Querida familia: al cerrar este año esperamos mirar atrás con paz, reconocer lo aprendido y celebrar que seguimos caminando juntos.',
            signature: 'Familia de ejemplo',
            sealed: true,
          },
          months: padMonths([
            { text: 'Una cena sin pantallas y una conversación honesta sobre nuestros sueños.', done: true },
            { text: 'Caminata de fin de semana para celebrar un logro compartido.', done: true },
          ]),
          challengeIdx: 1,
        },
        personal: {
          title: '2027: Mi álbum de propósito y bienestar',
          gratitude2026: 'Agradezco haber escuchado mis necesidades y haber dado espacio a proyectos con sentido.',
          yearAnswer: 'Un hábito pequeño y constante me acercará a una vida más serena y coherente con mi propósito.',
          letter: {
            body: 'Querida yo del futuro: espero que recuerdes que avanzar también puede ser lento, amable y significativo.',
            signature: 'Participante de ejemplo',
            sealed: true,
          },
          months: padMonths([
            { text: 'Reservé una mañana para descansar, caminar y escribir.', done: true },
            { text: 'Reconocí un avance personal que antes pasaba por alto.', done: true },
          ]),
          challengeIdx: 2,
        },
      },
    };
    const json = JSON.stringify(example).replace(/</g, '\\u003c');
    const editorSrc = '/album-suenos-editor.js' + assetSearch;
    const bootstrap =
      '<script>' +
        'window.__ALBUM_SUENOS__={content:' + json + ',year:2027,readOnly:true,participantName:"Muestra de exploración"};' +
        'window.__ALBUM_SUENOS_SAVE=()=>Promise.resolve();' +
        'window.__ALBUM_SUENOS_FINALIZE=()=>Promise.resolve();' +
        'window.downloadAlbumPdf=async()=>{' +
          'try{await window.parent.__ALBUM_EXPLORER_PDF__?.({year:2027,content:window.__ALBUM_SUENOS__?.content});window.showToast?.("PDF de demostración descargado");}' +
          'catch(err){window.showToast?.(err?.message||"No pudimos generar el PDF.",true);}' +
        '};' +
      '<\/script>' +
      '<script src="' + esc(editorSrc) + '"><\/script>' +
      '<script>window.albumSuenosEditorReady();<\/script>';
    html = html.replace('</body>', bootstrap + '</body>');
    const base = '<base href="' + esc(location.origin) + '/">';
    html = html.replace('</head>', base + '</head>');
    frame.srcdoc = html;
    const shell = root.querySelector('.album-explorer-shell');
    shell.querySelector('.album-explorer-loading').replaceWith(frame);
  } catch (error) {
    root.querySelector('.album-explorer-loading').innerHTML = '<p class="inline-error">' + esc(error.message) + '</p>';
  }
}
