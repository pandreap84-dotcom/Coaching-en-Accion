import { downloadAlbumSuenosPdf, albumCodeFormat } from './album-suenos-pdf.js';

const params = new URLSearchParams(location.search);
const initialCode = (params.get('codigo') || '').trim();
const root = document.querySelector('#album-app');
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));

const storageKeyFor = sessionCode => 'album_suenos_entry_v2_' + String(sessionCode || '').replace(/[-\s]/g, '').toLowerCase();

function loadLocalResume(sessionCode) {
  try {
    const raw = localStorage.getItem(storageKeyFor(sessionCode));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.entryCode && parsed?.participantKey ? parsed : null;
  } catch {
    return null;
  }
}

function saveLocalResume(sessionCode, entryCode, participantKey) {
  try {
    if (!sessionCode || !entryCode || !participantKey) return;
    localStorage.setItem(storageKeyFor(sessionCode), JSON.stringify({ entryCode, participantKey }));
  } catch {}
}

let state = {
  kind: 'session',
  year: 2027,
  sessionTitle: 'Álbum de los Sueños 2027',
  sessionCode: '',
  entryCode: '',
  participantKey: '',
  participantName: '',
  content: {},
  finalizedAt: null,
  updatedAt: null,
};

async function requestAccess() {
  if (!initialCode) throw new Error('Abre el enlace que te compartió tu coach o ingresa con tu código en Acceso a sesiones.');
  const local = loadLocalResume(initialCode);
  const response = await fetch('/api/album-suenos-access', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      code: initialCode,
      ...(local ? { entryCode: local.entryCode, participantKey: local.participantKey } : {}),
    }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'No pudimos abrir el álbum.');
  return data;
}

function setSaveStatus(text, isError = false) {
  const status = document.querySelector('#album-api-status');
  if (!status) return;
  status.textContent = text;
  status.classList.toggle('is-error', Boolean(isError));
}

function renderPersonalCodeBanner() {
  const existing = document.querySelector('#album-annual-banner');
  if (existing) existing.remove();
  const header = document.querySelector('.topbar');
  if (!header) return;

  if (!state.entryCode && !state.finalizedAt) return;
  const formatted = state.entryCode ? albumCodeFormat(state.entryCode) : '';
  const directLink = state.entryCode
    ? new URL('/album-de-los-suenos?codigo=' + encodeURIComponent(state.entryCode), location.origin).href
    : '';
  const isFinal = Boolean(state.finalizedAt);
  const banner = document.createElement('div');
  banner.id = 'album-annual-banner';
  banner.className = 'album-annual-banner' + (isFinal ? ' is-final' : '');
  banner.innerHTML =
    '<span>' +
      (isFinal
        ? '<strong>🔒 Álbum ' + esc(state.year) + ' finalizado.</strong> Tu Carta y tus sueños quedaron protegidos; puedes seguir con tu Raspa y Gana y guardar tus Agradecimientos mes a mes. Código personal: '
        : '<strong>✦ Tu álbum ' + esc(state.year) + ' quedó registrado</strong>' +
          (state.participantName ? ' a nombre de <strong>' + esc(state.participantName) + '</strong>' : '') +
          '. Guarda tu código personal para retomarlo desde cualquier dispositivo: ') +
      (formatted ? '<code class="album-annual-code">' + esc(formatted) + '</code>' : '') +
    '</span>' +
    (formatted
      ? '<span class="album-annual-actions">' +
          '<button type="button" class="icon-btn" data-copy-annual-code>Copiar código</button>' +
          '<button type="button" class="icon-btn" data-copy-annual-link>Copiar enlace</button>' +
          '<span class="album-copy-feedback" role="status"></span>' +
        '</span>'
      : '');
  header.append(banner);
  banner.addEventListener('click', async event => {
    const codeBtn = event.target.closest('[data-copy-annual-code]');
    const linkBtn = event.target.closest('[data-copy-annual-link]');
    const feedback = banner.querySelector('.album-copy-feedback');
    if (!codeBtn && !linkBtn) return;
    const text = codeBtn ? formatted : directLink;
    try {
      await navigator.clipboard.writeText(text);
      if (feedback) feedback.textContent = codeBtn ? 'Código copiado.' : 'Enlace copiado.';
    } catch {
      if (feedback) feedback.textContent = text;
    }
  });
}

let finalizingInFlight = false;

async function handleFinalizeAlbum() {
  if (finalizingInFlight) return;
  if (state.finalizedAt) {
    window.showToast?.('Tu álbum ya está finalizado. Puedes seguir con Raspa y Gana y tus Agradecimientos mes a mes.');
    return;
  }
  const current = window.__ALBUM_SUENOS__?.content || state.content || {};
  const name = resolveOwnerName(current);
  if (!name) {
    window.goToPage?.(1);
    document.getElementById('owner-name-input')?.focus();
    window.showToast?.('Escribe primero el nombre de tu familia o tu nombre en la Portada.', true);
    return;
  }
  const ok = confirm(
    'Al finalizar tu álbum del año ' + state.year +
    ', tu portada, tu Carta al Futuro y tus sueños quedarán protegidos como recuerdo.\n\n' +
    'Podrás seguir abriendo tu Raspa y Gana y escribir y guardar tus Agradecimientos mes a mes durante todo el año.\n\n' +
    '¿Deseas finalizar tu álbum ahora?'
  );
  if (!ok) return;

  finalizingInFlight = true;
  const topBtn = document.getElementById('album-finalize-button');
  const page16Btn = document.getElementById('btn-finalize-page16');
  if (topBtn) topBtn.disabled = true;
  if (page16Btn) page16Btn.disabled = true;
  setSaveStatus('Finalizando álbum…');
  try {
    await window.__ALBUM_SUENOS_FINALIZE?.();
    topBtn?.remove();
    if (page16Btn) page16Btn.style.display = 'none';
    document.getElementById('album-resume-btn')?.remove();
    setSaveStatus('Finalizado · Avance mensual activo');
    renderPersonalCodeBanner();
    window.__ALBUM_SUENOS_SET_READONLY?.(true);
    const formatted = state.entryCode ? albumCodeFormat(state.entryCode) : '';
    window.showToast?.(
      formatted ? '¡Álbum finalizado! Código: ' + formatted : '¡Álbum finalizado con éxito!',
      {
        variant: 'letter',
        sound: 'letter',
        sub: 'Tu Carta y tus sueños quedaron protegidos. Raspa y Gana y Agradecimientos siguen activos todo el año.',
      },
    );
  } catch (error) {
    if (topBtn) topBtn.disabled = false;
    if (page16Btn) page16Btn.disabled = false;
    setSaveStatus('Error al finalizar', true);
    window.showToast?.(error?.message || 'No pudimos finalizar el álbum.', true);
  } finally {
    finalizingInFlight = false;
  }
}
window.requestAlbumFinalize = handleFinalizeAlbum;

function addAlbumControls() {
  const controls = document.querySelector('.topbar-controls');
  if (!controls) return;
  const readOnly = Boolean(state.finalizedAt);

  const yearPill = document.createElement('span');
  yearPill.className = 'album-year-badge';
  yearPill.textContent = '📅 Año ' + state.year;
  controls.prepend(yearPill);

  const status = document.createElement('span');
  status.id = 'album-api-status';
  status.className = 'album-api-status';
  status.textContent = readOnly
    ? 'Finalizado · Avance mensual activo'
    : (state.entryCode ? 'Guardado automático activo' : 'Escribe tu nombre y guarda tu álbum');
  controls.prepend(status);

  if (!state.entryCode && !readOnly) {
    const resumeBtn = document.createElement('button');
    resumeBtn.type = 'button';
    resumeBtn.className = 'icon-btn';
    resumeBtn.id = 'album-resume-btn';
    resumeBtn.textContent = '🔑 Ya tengo mi código';
    resumeBtn.addEventListener('click', () => {
      const typed = prompt('Escribe tu código personal (ANO-...) para retomar tu álbum guardado:');
      if (!typed || !typed.trim()) return;
      const clean = typed.replace(/[-\s]/g, '').toLowerCase();
      location.assign('/album-de-los-suenos?codigo=' + encodeURIComponent(clean));
    });
    controls.prepend(resumeBtn);
  }

  if (!readOnly) {
    const finalize = document.createElement('button');
    finalize.className = 'icon-btn';
    finalize.id = 'album-finalize-button';
    finalize.type = 'button';
    finalize.textContent = '🔒 Finalizar álbum ' + state.year;
    finalize.addEventListener('click', () => { handleFinalizeAlbum(); });
    controls.prepend(finalize);
  }

  renderPersonalCodeBanner();
}

function resolveOwnerName(content) {
  const mode = content?.modes?.[content?.selectedMode || 'familiar'] || {};
  return String(
    mode.ownerName ||
    content?.modes?.familiar?.ownerName ||
    content?.modes?.personal?.ownerName ||
    state.participantName ||
    '',
  ).trim();
}

function installEditor() {
  const readOnly = Boolean(state.finalizedAt);
  window.__ALBUM_SUENOS__ = {
    content: state.content || {},
    year: state.year,
    readOnly,
    isDemo: false,
    participantName: state.participantName || '',
  };

  let latestContent = state.content || {};
  let saveQueue = Promise.resolve();

  async function sendSave(content, { finalize = false, explicit = false, progressOnly = false } = {}) {
    latestContent = content;
    const isFinalProgress = Boolean(state.finalizedAt) || Boolean(progressOnly);
    const ownerName = resolveOwnerName(latestContent);
    if (!state.entryCode && !ownerName) {
      if (explicit) {
        window.goToPage?.(1);
        document.getElementById('owner-name-input')?.focus();
        throw new Error('Escribe primero el nombre de tu familia o tu nombre en la Portada para guardar.');
      }
      setSaveStatus('Escribe tu nombre en Portada para guardar');
      return { skipped: true };
    }

    setSaveStatus(finalize ? 'Finalizando…' : (isFinalProgress ? 'Guardando avance mensual…' : 'Guardando…'));
    const isRegistering = !state.entryCode;
    const url = isRegistering
      ? '/api/album-suenos?codigo=' + encodeURIComponent(state.sessionCode || initialCode)
      : '/api/album-suenos?codigo=' + encodeURIComponent(state.entryCode);
    const method = isRegistering ? 'POST' : 'PUT';
    const headers = {
      'Content-Type': 'application/json',
      ...(state.participantKey ? { 'X-Participant-Key': state.participantKey } : {}),
    };
    const response = await fetch(url, {
      method,
      headers,
      body: JSON.stringify({
        participantName: ownerName,
        content: latestContent,
        ...(isFinalProgress ? { progressOnly: true } : (finalize ? { finalize: true } : {})),
      }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || 'No pudimos guardar el álbum.');

    if (data.registered && data.entryCode && data.participantKey) {
      state.kind = 'entry';
      state.entryCode = data.entryCode;
      state.participantKey = data.participantKey;
      if (state.sessionCode) saveLocalResume(state.sessionCode, state.entryCode, state.participantKey);
      document.getElementById('album-resume-btn')?.remove();
    }
    if (data.album) {
      state.content = data.album.content;
      state.participantName = data.album.participantName || ownerName;
      state.finalizedAt = data.album.finalizedAt || null;
      state.updatedAt = data.album.updatedAt || Date.now();
    }
    setSaveStatus(state.finalizedAt ? 'Finalizado · Avance mensual guardado' : 'Guardado');
    renderPersonalCodeBanner();
    return data;
  }

  window.__ALBUM_SUENOS_SAVE = (content, opts = {}) => {
    const task = saveQueue.catch(() => {}).then(() => sendSave(content, {
      finalize: false,
      explicit: Boolean(opts.explicit),
      progressOnly: Boolean(opts.progressOnly) || Boolean(state.finalizedAt),
    }));
    saveQueue = task;
    return task.catch(error => {
      setSaveStatus('Error al guardar', true);
      throw error;
    });
  };

  window.__ALBUM_SUENOS_FINALIZE = async () => {
    clearTimeout(window._albumSaveTimer);
    latestContent = window.__ALBUM_SUENOS__?.content || latestContent;
    await saveQueue.catch(() => {});
    return await sendSave(latestContent, { finalize: true, explicit: true });
  };

  window.downloadAlbumPdf = async () => {
    try {
      const current = window.__ALBUM_SUENOS__?.content || state.content || {};
      await downloadAlbumSuenosPdf({
        participantName: resolveOwnerName(current) || state.participantName || 'Participante',
        year: state.year,
        yearCode: state.entryCode,
        finalizedAt: state.finalizedAt,
        updatedAt: state.updatedAt,
        content: current,
        modeKey: current.selectedMode || 'familiar',
      });
      window.showToast?.('PDF descargado con éxito', { variant: 'save', sound: 'save', sub: 'Revisa tu carpeta de descargas' });
    } catch (error) {
      window.showToast?.(error?.message || 'No pudimos generar el PDF.', true);
    }
  };

  const version = document.querySelector('link[href*="album-suenos.css"]')?.href.split('v=')[1] || '143';
  const script = document.createElement('script');
  script.src = '/album-suenos-editor.js?v=' + encodeURIComponent(version);
  script.onload = () => window.albumSuenosEditorReady();
  script.onerror = () => {
    root.innerHTML = '<section class="panel album-error"><h1>Álbum de los Sueños</h1><p class="inline-error">No pudimos cargar la interfaz del álbum.</p></section>';
  };
  document.body.append(script);
}

async function init() {
  try {
    const access = await requestAccess();
    state = {
      kind: access.kind || 'session',
      year: Number(access.year) || 2027,
      sessionTitle: access.sessionTitle || ('Álbum de los Sueños ' + (access.year || 2027)),
      sessionCode: access.sessionCode || (access.kind === 'session' ? initialCode : ''),
      entryCode: access.entryCode || '',
      participantKey: access.participantKey || '',
      participantName: access.participantName || '',
      content: access.content || {},
      finalizedAt: access.finalizedAt || null,
      updatedAt: access.updatedAt || null,
    };
    if (state.sessionCode && state.entryCode && state.participantKey) {
      saveLocalResume(state.sessionCode, state.entryCode, state.participantKey);
    }
    addAlbumControls();
    installEditor();
  } catch (error) {
    root.innerHTML =
      '<section class="panel album-error">' +
        '<h1>Álbum de los Sueños</h1>' +
        '<p class="inline-error">' + esc(error.message) + '</p>' +
        '<a class="btn-forest" style="display:inline-block;margin-top:12px;text-decoration:none;" href="/acceso-a-sesiones">Ir a Acceso a sesiones</a>' +
      '</section>';
  }
}
init();
