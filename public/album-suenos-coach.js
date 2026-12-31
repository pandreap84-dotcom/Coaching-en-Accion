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
  const areaPages = Array.isArray(mode.areaPages) ? mode.areaPages : [];
  const months = Array.isArray(mode.months) ? mode.months : [];
  const scratch = mode.scratch || {};
  const scratchOrder = Array.isArray(scratch.order) && scratch.order.length === 12
    ? scratch.order : Array.from({ length: 12 }, (_, i) => i);
  const scratchRevealed = Array.isArray(scratch.revealed) ? scratch.revealed : [];
  const coverPhoto = albumSafeImageUrl(mode.coverPhoto);
  const prevYear = (Number(year) || 2027) - 1;

  return '<section class="album-mode-section">' +
    '<h4>' + esc(label) + '</h4>' +
    '<h5>1. Portada y propósito</h5>' +
    '<div class="album-cover-preview">' +
      (coverPhoto ? '<img class="album-cover-thumb" src="' + esc(coverPhoto) + '" alt="Portada del álbum">' : '') +
      '<dl class="album-detail-grid">' +
        '<dt>Familia / Persona</dt><dd>' + text(mode.ownerName) + '</dd>' +
        '<dt>Título</dt><dd>' + text(mode.title) + '</dd>' +
        '<dt>Gratitud por ' + esc(prevYear) + '</dt><dd>' + text(mode.gratitude2026) + '</dd>' +
        '<dt>Respuesta ' + esc(year) + '</dt><dd>' + text(mode.yearAnswer) + '</dd>' +
      '</dl>' +
    '</div>' +
    '<h5>2. Rueda de la Vida (' + esc(year) + ')</h5>' +
    '<div class="album-wheel-summary">' +
      (wheel.length
        ? wheel.map((value, index) =>
          '<span><strong>' + esc(ALBUM_AREAS[index] || ('Área ' + (index + 1))) + '</strong><em>' + esc(value) + ' → ' + esc(expected[index] ?? '—') + '</em></span>'
        ).join('')
        : '<span>Sin calificaciones.</span>') +
    '</div>' +
    '<h5>3. Carta al futuro</h5>' +
    '<dl class="album-detail-grid">' +
      '<dt>Estado</dt><dd>' + (mode.letter?.sealed ? 'Sellada' : 'Abierta / en borrador') + '</dd>' +
      '<dt>Carta</dt><dd>' + text(mode.letter?.body) + '</dd>' +
      '<dt>Firma</dt><dd>' + text(mode.letter?.signature) + '</dd>' +
    '</dl>' +
    '<h5>4 a 12. Las 9 páginas de sueños por área</h5>' +
    '<div class="album-polaroid-summary">' +
      ALBUM_AREAS.map((areaName, idx) => {
        const page = areaPages[idx] || {};
        const photos = Array.isArray(page.photos) ? page.photos : [];
        const firstPhoto = photos.map(p => albumSafeImageUrl(p?.src)).find(Boolean) || '';
        return '<article>' +
          (firstPhoto ? '<img class="album-polaroid-thumb" src="' + esc(firstPhoto) + '" alt="' + esc(areaName) + '">' : '') +
          '<strong>' + esc((idx + 1) + '. ' + areaName) + '</strong>' +
          '<p><b>Sueño:</b> ' + text(page.title) + '</p>' +
          '<p><b>Reflexión:</b> ' + text(page.reflection) + '</p>' +
          '<p><b>Primer paso:</b> ' + text(page.step) + '</p>' +
          '<p><b>Responsable / fecha:</b> ' + text(page.owner) + '</p>' +
          (photos.length > 1 ? '<p class="muted">' + photos.length + ' fotos adjuntas en esta área</p>' : '') +
        '</article>';
      }).join('') +
    '</div>' +
    (() => {
      const tp = mode.travelPage || {};
      const tPhotos = Array.isArray(tp.photos) ? tp.photos : [];
      const firstTravelPhoto = tPhotos.map(p => albumSafeImageUrl(p?.src)).find(Boolean) || '';
      const tDests = Array.isArray(tp.destinations) ? tp.destinations : [];
      const destText = tDests.length
        ? tDests.map(d => (d.place ? d.place + ' (' + d.country + ')' : d.country) + (d.note ? ' — ' + d.note : '')).join('\n')
        : '';
      const captionsText = tPhotos.map(p => p?.caption).filter(Boolean).join(', ');
      return '<h5>13. Hoja de Viajes y Mapamundi</h5>' +
        '<div class="album-cover-preview">' +
          (firstTravelPhoto ? '<img class="album-cover-thumb" src="' + esc(firstTravelPhoto) + '" alt="Hoja de Viajes">' : '') +
          '<dl class="album-detail-grid">' +
            '<dt>Título</dt><dd>' + text(tp.title) + '</dd>' +
            '<dt>Destinos en el mapamundi (' + tDests.length + ')</dt><dd>' + text(destText || (mode.travel?.picks || []).join(', ')) + '</dd>' +
            '<dt>Fotos (' + tPhotos.length + ')</dt><dd>' + text(captionsText || (tPhotos.length ? tPhotos.length + ' foto(s) adjunta(s)' : '')) + '</dd>' +
            '<dt>Reflexión</dt><dd>' + text(tp.reflection || mode.travel?.notes) + '</dd>' +
            '<dt>Primer paso</dt><dd>' + text(tp.step) + '</dd>' +
            '<dt>Responsable / fecha</dt><dd>' + text(tp.owner) + '</dd>' +
          '</dl>' +
        '</div>';
    })() +
    '<h5>14. Raspa y Gana Mensual (12 retos)</h5>' +
    '<div class="album-month-summary">' +
      ALBUM_MONTHS.map((monthName, idx) => {
        const done = Boolean(scratchRevealed[idx]);
        const challenge = albumChallengeText(modeKey, scratchOrder[idx] ?? idx, year);
        return '<span class="' + (done ? 'is-done' : '') + '"><strong>' + esc(monthName) + ':</strong> ' +
          (done ? esc(challenge) + ' · ✦' : '<em class="muted">Sin raspar</em>') + '</span>';
      }).join('') +
    '</div>' +
    '<h5>15. Agradecimientos ' + esc(year) + '</h5>' +
    '<div class="album-month-summary">' +
      ALBUM_MONTHS.map((monthName, index) => {
        const item = months[index] || { text: '', done: false };
        return '<span class="' + (item.done ? 'is-done' : '') + '"><strong>' + esc(monthName) + ':</strong> ' +
          (item.text ? text(item.text) : '<em class="muted">Pendiente</em>') +
          (item.done ? ' · ✦' : '') + '</span>';
      }).join('') +
    '</div>' +
    (() => {
      const closing = mode.closing && typeof mode.closing === 'object' ? mode.closing : {};
      const lit = Number(closing.candleLitAt);
      const litLabel = Number.isFinite(lit) && lit > 0 ? 'Encendida (' + formatDate(lit) + ')' : 'Sin encender';
      return '<h5>16. Cierre: palabra, oración y vela</h5>' +
        '<dl class="album-detail-grid">' +
          '<dt>Palabra del año</dt><dd>' + text(closing.word) + '</dd>' +
          '<dt>Oración</dt><dd>' + text(closing.prayer) + '</dd>' +
          '<dt>Agradecimiento final</dt><dd>' + text(closing.gratitude) + '</dd>' +
          '<dt>Vela simbólica</dt><dd>' + esc(litLabel) + '</dd>' +
        '</dl>';
    })() +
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

function renderSessionsList(root, data, { message = '', createdId = '' } = {}) {
  const sessions = Array.isArray(data.sessions) ? data.sessions : [];
  root.innerHTML =
    '<section class="panel">' +
      '<h2>Álbum de los Sueños · Sesiones anuales</h2>' +
      '<p>Crea una sesión para el año de la actividad (por ejemplo, 2027) y comparte el enlace o código. Cada persona o familia que guarde su álbum quedará registrada con su propio álbum privado de ese año.</p>' +
      '<form id="album-session-create">' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:0.85rem;">' +
          '<label class="field">Nombre de la sesión<input name="title" maxlength="120" value="Álbum de los Sueños 2027" required></label>' +
          '<label class="field">Año de la actividad<input name="year" type="number" min="2020" max="2100" value="2027" required></label>' +
        '</div>' +
        '<div class="actions"><button class="button primary" type="submit">Crear sesión del año y generar enlace</button></div>' +
        '<p class="album-status" role="status">' + esc(message) + '</p>' +
      '</form>' +
    '</section>' +
    '<section class="panel stacked">' +
      '<h3>Sesiones creadas</h3>' +
      (sessions.length
        ? '<ul class="album-list">' + sessions.map(item =>
          '<li>' +
            '<div class="album-list-main">' +
              '<strong>' + esc(item.title) + ' · Año ' + esc(item.year) + '</strong>' +
              '<p class="muted">Código de sesión: <span class="album-code">' + esc(albumCodeFormat(item.accessCode)) + '</span> · ' +
                esc(item.entriesCount || 0) + ' álbum(es) registrado(s) · ' + esc(item.finalizedCount || 0) + ' finalizado(s)</p>' +
              shareDetails(item.accessCode, item.id === createdId, 'Compartir enlace y código de la sesión ' + item.year) +
            '</div>' +
            '<div class="album-coach-actions">' +
              '<button type="button" class="button primary" data-album-open-session="' + esc(item.id) + '">Ver participantes (' + esc(item.entriesCount || 0) + ')</button>' +
              '<button type="button" class="button danger" data-album-delete-session="' + esc(item.id) + '" data-album-name="' + esc(item.title) + '">Eliminar</button>' +
            '</div>' +
          '</li>'
        ).join('') + '</ul>'
        : '<p class="muted">Todavía no hay sesiones anuales creadas. Crea la sesión 2027 arriba para compartirla.</p>') +
    '</section>';

  const form = root.querySelector('#album-session-create');
  const yearField = form.elements.year;
  const titleField = form.elements.title;
  yearField.addEventListener('input', () => {
    if (/^Álbum de los Sueños \d{4}$/.test(titleField.value.trim()) && /^\d{4}$/.test(yearField.value)) {
      titleField.value = 'Álbum de los Sueños ' + yearField.value;
    }
  });

  const statusEl = root.querySelector('.album-status');
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const button = event.submitter;
    button.disabled = true;
    statusEl.classList.remove('is-error');
    try {
      const payload = {
        title: titleField.value.trim(),
        year: Number(yearField.value),
      };
      const result = await albumCoachRequest('', 'POST', payload);
      await loadCoach(root, {
        message: 'Sesión ' + result.session.year + ' creada · Código: ' + albumCodeFormat(result.session.accessCode),
        createdId: result.session.id,
      });
      coachingShowConfirmToast({
        title: 'Sesión creada con éxito',
        message: 'Comparte el enlace o código ' + albumCodeFormat(result.session.accessCode) + ' con quienes participarán en ' + result.session.year + '.',
      });
    } catch (error) {
      if (error.status === 401) { location.reload(); return; }
      statusEl.textContent = error.message;
      statusEl.classList.add('is-error');
      button.disabled = false;
    }
  });

  root.onclick = async event => {
    const openBtn = event.target.closest('[data-album-open-session]');
    if (openBtn) {
      try {
        const detail = await albumCoachRequest('?session=' + encodeURIComponent(openBtn.dataset.albumOpenSession));
        renderSessionDetail(root, detail);
      } catch (error) {
        if (error.status === 401) { location.reload(); return; }
        statusEl.textContent = error.message;
        statusEl.classList.add('is-error');
      }
      return;
    }
    const delBtn = event.target.closest('[data-album-delete-session]');
    if (!delBtn) return;
    await coachingShowDeleteModal({
      title: 'Eliminar sesión anual',
      entityLabel: delBtn.dataset.albumName,
      warning: 'Se eliminará esta sesión anual y todos los álbumes registrados en ella. Esta acción no se puede deshacer.',
      expectedText: 'ELIMINAR',
      confirmLabel: 'Eliminar sesión',
      onConfirm: async () => {
        await albumCoachRequest('?session=' + encodeURIComponent(delBtn.dataset.albumDeleteSession), 'DELETE');
        await loadCoach(root, { message: 'Sesión eliminada.' });
        coachingShowConfirmToast({ title: 'Sesión eliminada con éxito', message: 'Se eliminó «' + delBtn.dataset.albumName + '».' });
      },
    });
  };
}

function renderSessionDetail(root, data) {
  const { session, entries } = data;
  root.innerHTML =
    '<section class="panel">' +
      '<div class="album-detail-header">' +
        '<div class="album-coach-actions">' +
          '<button type="button" class="button" data-album-back-list>← Volver a sesiones</button>' +
          '<strong>' + esc(session.title) + ' · Año ' + esc(session.year) + '</strong>' +
        '</div>' +
        '<span class="muted">Código de sesión: <span class="album-code">' + esc(albumCodeFormat(session.accessCode)) + '</span></span>' +
      '</div>' +
      shareDetails(session.accessCode, false, 'Compartir enlace de la actividad ' + session.year) +
      '<h3 style="margin-top:1.2rem;">Personas y familias registradas (' + entries.length + ')</h3>' +
      (entries.length
        ? '<ul class="album-list">' + entries.map((entry, idx) =>
          '<li>' +
            '<div class="album-list-main">' +
              '<strong>' + esc(entry.participantName) + '</strong>' +
              '<p class="muted">Código personal: <span class="album-code">' + esc(albumCodeFormat(entry.entryCode)) + '</span> · ' +
                (entry.finalizedAt ? 'Finalizado (solo lectura)' : 'En curso') +
                ' · Actualizado: ' + esc(formatDate(entry.updatedAt)) + '</p>' +
              shareDetails(entry.entryCode, false, 'Enlace personal de ' + entry.participantName) +
            '</div>' +
            '<div class="album-coach-actions">' +
              '<button type="button" class="button primary" data-album-view-entry="' + idx + '">Consultar álbum</button>' +
              '<button type="button" class="button" data-album-pdf-entry="' + idx + '">PDF</button>' +
              (entry.finalizedAt ? '<button type="button" class="button" data-album-reopen-entry="' + esc(entry.id) + '">Reabrir</button>' : '') +
              '<button type="button" class="button danger" data-album-delete-entry="' + esc(entry.id) + '" data-album-name="' + esc(entry.participantName) + '">Eliminar</button>' +
            '</div>' +
          '</li>'
        ).join('') + '</ul>'
        : '<p class="muted">Aún no hay personas registradas en esta sesión. Comparte el enlace de arriba y cada persona quedará registrada en cuanto guarde su álbum.</p>') +
    '</section>';

  root.onclick = async event => {
    if (event.target.closest('[data-album-back-list]')) {
      await loadCoach(root);
      return;
    }
    const viewBtn = event.target.closest('[data-album-view-entry]');
    if (viewBtn) {
      const entry = entries[Number(viewBtn.dataset.albumViewEntry)];
      if (entry) renderEntryDetail(root, session, entry);
      return;
    }
    const pdfBtn = event.target.closest('[data-album-pdf-entry]');
    if (pdfBtn) {
      const entry = entries[Number(pdfBtn.dataset.albumPdfEntry)];
      if (!entry) return;
      pdfBtn.disabled = true;
      try {
        await downloadAlbumSuenosPdf({
          participantName: entry.participantName,
          year: session.year,
          yearCode: entry.entryCode,
          finalizedAt: entry.finalizedAt,
          updatedAt: entry.updatedAt,
          content: entry.content,
          includeBothModes: Boolean(entry.content?.modes),
        });
        coachingShowConfirmToast({ title: 'PDF descargado con éxito', message: 'Álbum de ' + entry.participantName + ' (' + session.year + ').' });
      } catch (error) {
        coachingShowConfirmToast({ title: 'Error al generar PDF', message: error?.message || 'Intenta de nuevo.' });
      } finally {
        pdfBtn.disabled = false;
      }
      return;
    }
    const reopenBtn = event.target.closest('[data-album-reopen-entry]');
    if (reopenBtn) {
      if (!confirm('¿Deseas reabrir este álbum para que la persona pueda volver a editarlo?')) return;
      reopenBtn.disabled = true;
      try {
        await albumCoachRequest('?entry=' + encodeURIComponent(reopenBtn.dataset.albumReopenEntry), 'PATCH', { action: 'reopen' });
        const refreshed = await albumCoachRequest('?session=' + encodeURIComponent(session.id));
        renderSessionDetail(root, refreshed);
        coachingShowConfirmToast({ title: 'Álbum reabierto', message: 'La persona ya puede editar nuevamente su álbum.' });
      } catch (error) {
        if (error.status === 401) { location.reload(); return; }
        reopenBtn.disabled = false;
        alert(error.message || 'No pudimos reabrir el álbum.');
      }
      return;
    }
    const delBtn = event.target.closest('[data-album-delete-entry]');
    if (!delBtn) return;
    await coachingShowDeleteModal({
      title: 'Eliminar álbum registrado',
      entityLabel: delBtn.dataset.albumName,
      warning: 'Se eliminará el álbum de esta persona/familia en la sesión ' + session.year + '. Esta acción no se puede deshacer.',
      expectedText: 'ELIMINAR',
      confirmLabel: 'Eliminar álbum',
      onConfirm: async () => {
        await albumCoachRequest('?entry=' + encodeURIComponent(delBtn.dataset.albumDeleteEntry), 'DELETE');
        const refreshed = await albumCoachRequest('?session=' + encodeURIComponent(session.id));
        renderSessionDetail(root, refreshed);
        coachingShowConfirmToast({ title: 'Álbum eliminado con éxito', message: 'Se eliminó el álbum de ' + delBtn.dataset.albumName + '.' });
      },
    });
  };
}

function renderEntryDetail(root, session, entry) {
  root.innerHTML =
    '<section class="panel">' +
      '<div class="album-detail-header">' +
        '<div class="album-coach-actions">' +
          '<button type="button" class="button" data-album-back-session>← Volver a ' + esc(session.title) + '</button>' +
          '<strong>' + esc(entry.participantName) + ' · Año ' + esc(session.year) + '</strong>' +
        '</div>' +
        '<div class="album-coach-actions">' +
          '<button type="button" class="button primary" data-album-detail-pdf>Descargar PDF completo</button>' +
          (entry.finalizedAt ? '<button type="button" class="button" data-album-detail-reopen>Reabrir álbum</button>' : '') +
        '</div>' +
      '</div>' +
      '<p class="muted">Código personal: <span class="album-code">' + esc(albumCodeFormat(entry.entryCode)) + '</span> · ' +
        (entry.finalizedAt ? 'Finalizado (solo lectura)' : 'En curso') +
        ' · Actualizado: ' + esc(formatDate(entry.updatedAt)) + '</p>' +
      shareDetails(entry.entryCode, false, 'Compartir enlace personal de ' + entry.participantName) +
      modeSection(entry.content?.modes?.familiar || entry.content || {}, 'Modo Familiar', 'familiar', session.year) +
      (entry.content?.modes ? modeSection(entry.content.modes.personal || {}, 'Modo Personal', 'personal', session.year) : '') +
    '</section>';

  root.onclick = async event => {
    if (event.target.closest('[data-album-back-session]')) {
      const refreshed = await albumCoachRequest('?session=' + encodeURIComponent(session.id));
      renderSessionDetail(root, refreshed);
      return;
    }
    if (event.target.closest('[data-album-detail-pdf]')) {
      const btn = event.target.closest('[data-album-detail-pdf]');
      btn.disabled = true;
      try {
        await downloadAlbumSuenosPdf({
          participantName: entry.participantName,
          year: session.year,
          yearCode: entry.entryCode,
          finalizedAt: entry.finalizedAt,
          updatedAt: entry.updatedAt,
          content: entry.content,
          includeBothModes: Boolean(entry.content?.modes),
        });
        coachingShowConfirmToast({ title: 'PDF descargado con éxito', message: 'Álbum de ' + entry.participantName + '.' });
      } catch (error) {
        coachingShowConfirmToast({ title: 'Error al generar PDF', message: error?.message || 'Intenta de nuevo.' });
      } finally {
        btn.disabled = false;
      }
      return;
    }
    if (event.target.closest('[data-album-detail-reopen]')) {
      if (!confirm('¿Deseas reabrir este álbum para edición?')) return;
      await albumCoachRequest('?entry=' + encodeURIComponent(entry.id), 'PATCH', { action: 'reopen' });
      const refreshed = await albumCoachRequest('?session=' + encodeURIComponent(session.id));
      const updated = refreshed.entries.find(item => item.id === entry.id);
      if (updated) renderEntryDetail(root, refreshed.session, updated);
      else renderSessionDetail(root, refreshed);
    }
  };
}

async function loadCoach(root, options = {}) {
  const data = await albumCoachRequest();
  renderSessionsList(root, data, options);
}

export async function setupCoachAlbum(root) {
  root.innerHTML = '<p class="muted">Cargando sesiones…</p>';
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
  const padMonths = entries => Array.from({ length: 12 }, (_, idx) => entries[idx] || { text: '', done: false });
  const exampleContent = {
    selectedMode: 'familiar',
    modes: {
      familiar: {
        ownerName: 'Familia de ejemplo',
        title: '2027: Nuestro álbum de encuentros y sueños',
        gratitude2026: 'Agradecemos las conversaciones en familia, los abrazos y la valentía de iniciar nuevos proyectos juntos.',
        yearAnswer: 'Nos haría sentir más unidos celebrar una reunión mensual sin pantallas y acompañarnos en cada pequeño avance.',
        letter: {
          body: 'Querida familia: al cerrar este año esperamos mirar atrás con paz, reconocer lo aprendido y celebrar que seguimos caminando juntos.',
          signature: 'Familia de ejemplo',
          sealed: false,
        },
        months: padMonths([
          { text: 'Una cena sin pantallas y una conversación honesta sobre nuestros sueños.', done: true },
          { text: 'Caminata de fin de semana para celebrar un logro compartido.', done: true },
        ]),
      },
      personal: {
        ownerName: 'Participante de ejemplo',
        title: '2027: Mi álbum de propósito y bienestar',
        gratitude2026: 'Agradezco haber escuchado mis necesidades y haber dado espacio a proyectos con sentido.',
        yearAnswer: 'Un hábito pequeño y constante me acercará a una vida más serena y coherente con mi propósito.',
        letter: {
          body: 'Querida yo del futuro: espero que recuerdes que avanzar también puede ser lento, amable y significativo.',
          signature: 'Participante de ejemplo',
          sealed: false,
        },
        months: padMonths([
          { text: 'Reservé una mañana para descansar, caminar y escribir.', done: true },
          { text: 'Reconocí un avance personal que antes pasaba por alto.', done: true },
        ]),
      },
    },
  };

  root.innerHTML =
    '<section class="album-explorer-shell">' +
      '<div class="album-explorer-heading">' +
        '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;">' +
          '<div>' +
            '<p class="mini">Explorador interactivo · Pruebas libres en memoria</p>' +
            '<h2>Álbum de los Sueños</h2>' +
            '<p>Puedes probar todo libremente: escribir nombre, subir fotos o elegir hasta 10 por hoja del banco de 255 imágenes, cambiar colores y puntajes 1–10, redactar y sellar la carta al futuro, llenar las 9 áreas, marcar países y lugares en el mapamundi interactivo, barajar y raspar los 12 retos y editar agradecimientos. No crea sesiones ni guarda datos en la base de datos.</p>' +
          '</div>' +
          '<button type="button" class="button" data-album-reset-demo>↺ Reiniciar ejemplo</button>' +
        '</div>' +
      '</div>' +
      '<div class="album-explorer-loading" role="status">Cargando el álbum interactivo…</div>' +
    '</section>';

  const frame = document.createElement('iframe');
  frame.className = 'album-explorer-frame';
  frame.title = 'Explorador interactivo del Álbum de los Sueños';
  frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-modals allow-downloads');

  window.__ALBUM_EXPLORER_PDF__ = async payload => {
    await downloadAlbumSuenosPdf({
      participantName: payload?.content?.modes?.[payload?.content?.selectedMode || 'familiar']?.ownerName || 'Muestra de exploración',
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

    const json = JSON.stringify(exampleContent).replace(/</g, '\\u003c');
    const editorSrc = '/album-suenos-editor.js' + assetSearch;
    const bootstrap =
      '<script>' +
        'window.__ALBUM_SUENOS__={content:' + json + ',year:2027,readOnly:false,isDemo:true,participantName:"Familia de ejemplo"};' +
        'window.__ALBUM_SUENOS_SAVE=()=>Promise.resolve({saved:true});' +
        'window.__ALBUM_SUENOS_FINALIZE=()=>Promise.resolve({saved:true});' +
        'window.requestAlbumFinalize=()=>{' +
          'if(window.__ALBUM_SUENOS__?.readOnly){window.showToast?.("El álbum de prueba ya está finalizado. Puedes probar Raspa y Gana y Agradecimientos.");return;}' +
          'if(!confirm("Vista de prueba: al finalizar el álbum, la Carta y las páginas de sueños quedan protegidas, mientras Raspa y Gana y Agradecimientos mes a mes siguen activos. ¿Deseas probarlo ahora?"))return;' +
          'window.__ALBUM_SUENOS__.readOnly=true;' +
          'window.__ALBUM_SUENOS_SET_READONLY?.(true);' +
          'window.showToast?.("¡Álbum de prueba finalizado!",{variant:"letter",sound:"letter",sub:"Carta bloqueada · Raspa y Gana y Agradecimientos siguen activos. Usa Reiniciar ejemplo para volver a editar todo."});' +
        '};' +
        'window.downloadAlbumPdf=async()=>{' +
          'try{await window.parent.__ALBUM_EXPLORER_PDF__?.({year:2027,content:window.__ALBUM_SUENOS__?.content});window.showToast?.("PDF de demostración descargado",{variant:"save",sound:"save"});}' +
          'catch(err){window.showToast?.(err?.message||"No pudimos generar el PDF.",true);}' +
        '};' +
      '<\/script>' +
      '<script src="' + esc(editorSrc) + '"><\/script>' +
      '<script>' +
        'const controls=document.querySelector(".topbar-controls");' +
        'if(controls){' +
          'const badge=document.createElement("span");badge.className="album-year-badge";badge.textContent="📅 Año 2027 · Explorador";controls.prepend(badge);' +
        '}' +
        'window.albumSuenosEditorReady();' +
      '<\/script>';
    html = html.replace('</body>', bootstrap + '</body>');
    const base = '<base href="' + esc(location.origin) + '/">';
    html = html.replace('</head>', base + '</head>');
    frame.srcdoc = html;
    const shell = root.querySelector('.album-explorer-shell');
    shell.querySelector('.album-explorer-loading').replaceWith(frame);

    root.querySelector('[data-album-reset-demo]')?.addEventListener('click', () => {
      try {
        frame.contentWindow?.__ALBUM_SUENOS_RESET_DEMO?.(JSON.parse(JSON.stringify(exampleContent)));
      } catch {}
    });
  } catch (error) {
    root.querySelector('.album-explorer-loading').innerHTML = '<p class="inline-error">' + esc(error.message) + '</p>';
  }
}
