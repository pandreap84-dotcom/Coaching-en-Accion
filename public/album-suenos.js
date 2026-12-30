import { downloadAlbumSuenosPdf, albumCodeFormat } from './album-suenos-pdf.js';

const params = new URLSearchParams(location.search);
const code = params.get('codigo') || '';
const root = document.querySelector('#album-app');
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));
let participantKey = '';

async function requestAccess() {
  if (!code) throw new Error('Abre el enlace que te compartió tu coach o escribe un código.');
  const response = await fetch('/api/album-suenos-access', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'No pudimos abrir el álbum.');
  participantKey = data.participantKey;
  return data;
}

async function loadAlbum(year) {
  const response = await fetch('/api/album-suenos?codigo=' + encodeURIComponent(code) + '&year=' + encodeURIComponent(year), {
    headers: { 'X-Participant-Key': participantKey },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'No pudimos cargar el álbum.');
  return data;
}

function setSaveStatus(text, isError = false) {
  const status = document.querySelector('#album-api-status');
  if (!status) return;
  status.textContent = text;
  status.classList.toggle('is-error', Boolean(isError));
}

function renderAnnualBanner(state, annualCodeAccess) {
  const existing = document.querySelector('#album-annual-banner');
  if (existing) existing.remove();
  if (!state.finalizedAt && !annualCodeAccess) return;
  const header = document.querySelector('.topbar');
  if (!header) return;
  const formatted = state.yearCode ? albumCodeFormat(state.yearCode) : '';
  const directLink = state.yearCode ? new URL('/album-de-los-suenos?codigo=' + encodeURIComponent(state.yearCode), location.origin).href : '';
  const banner = document.createElement('div');
  banner.id = 'album-annual-banner';
  banner.className = 'album-annual-banner';
  banner.innerHTML =
    '<span><strong>🔒 Año ' + esc(state.year) + ' finalizado (solo lectura).</strong>' +
    (formatted ? ' Guarda tu código anual para consultarlo cuando quieras: <code class="album-annual-code">' + esc(formatted) + '</code>' : '') +
    '</span>' +
    (formatted
      ? '<span class="album-annual-actions"><button type="button" class="icon-btn" data-copy-annual-code>Copiar código</button>' +
        '<button type="button" class="icon-btn" data-copy-annual-link>Copiar enlace</button><span class="album-copy-feedback" role="status"></span></span>'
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

function addAlbumControls(access, state) {
  const controls = document.querySelector('.topbar-controls');
  if (!controls) return;
  const annualCode = Boolean(access.annualOnly) || String(code).replace(/[-\s]/g, '').toLowerCase().startsWith('ano');
  const readOnly = Boolean(state.finalizedAt) || annualCode;

  const wrapper = document.createElement('label');
  wrapper.className = 'album-year-control';
  wrapper.innerHTML = '<span>Año</span><input id="album-year-select" type="number" min="2020" max="2100" step="1" inputmode="numeric" aria-label="Año del álbum" value="' + esc(state.year) + '">';
  controls.prepend(wrapper);
  const yearInput = wrapper.querySelector('#album-year-select');
  if (annualCode) yearInput.disabled = true;

  const changeYear = targetYear => {
    const year = Number(targetYear ?? yearInput.value);
    if (!Number.isInteger(year) || year < 2020 || year > 2100 || year === state.year) return;
    const url = new URL(location.href);
    url.searchParams.set('year', String(year));
    location.assign(url.href);
  };
  yearInput.addEventListener('change', () => changeYear());
  yearInput.addEventListener('keydown', event => {
    if (event.key === 'Enter') { event.preventDefault(); changeYear(); }
  });

  if (!annualCode && Array.isArray(state.availableYears) && state.availableYears.length > 1) {
    const savedSelect = document.createElement('select');
    savedSelect.className = 'album-saved-years';
    savedSelect.setAttribute('aria-label', 'Años guardados en este álbum');
    savedSelect.innerHTML = '<option value="">Años guardados…</option>' + state.availableYears.map(item =>
      '<option value="' + esc(item.year) + '"' + (item.year === state.year ? ' selected' : '') + '>' +
      esc(item.year) + (item.finalizedAt ? ' (finalizado)' : '') + '</option>'
    ).join('');
    savedSelect.addEventListener('change', () => {
      if (savedSelect.value) changeYear(Number(savedSelect.value));
    });
    wrapper.append(savedSelect);
  }

  const status = document.createElement('span');
  status.id = 'album-api-status';
  status.className = 'album-api-status';
  status.textContent = readOnly
    ? 'Solo lectura'
    : (state.exists ? 'Guardado automático activo' : 'Año nuevo (se guarda al editar)');
  controls.prepend(status);

  if (!readOnly) {
    const finalize = document.createElement('button');
    finalize.className = 'icon-btn';
    finalize.id = 'album-finalize-button';
    finalize.type = 'button';
    finalize.textContent = '🔒 Finalizar año';
    finalize.addEventListener('click', async () => {
      if (!confirm('Al finalizar el año ' + state.year + ', el álbum quedará en modo solo lectura y recibirás tu código anual para consultarlo después. ¿Deseas finalizarlo?')) return;
      finalize.disabled = true;
      setSaveStatus('Finalizando año…');
      try {
        const finalized = await window.__ALBUM_SUENOS_FINALIZE?.();
        if (finalized?.album) {
          state.finalizedAt = finalized.album.finalizedAt;
          state.yearCode = finalized.album.yearCode;
          state.content = finalized.album.content;
        }
        finalize.remove();
        setSaveStatus('Solo lectura');
        renderAnnualBanner(state, annualCode);
        window.__ALBUM_SUENOS_SET_READONLY?.(true);
        const formatted = state.yearCode ? albumCodeFormat(state.yearCode) : '';
        window.showToast?.(formatted ? 'Año finalizado · Código anual: ' + formatted : 'Año finalizado en modo solo lectura');
      } catch (error) {
        finalize.disabled = false;
        setSaveStatus('Error al finalizar', true);
        window.showToast?.(error.message || 'No pudimos finalizar el álbum.', true);
      }
    });
    controls.prepend(finalize);
  }

  renderAnnualBanner(state, annualCode);
}

function installEditor(access, state) {
  const annualCode = Boolean(access.annualOnly) || String(code).replace(/[-\s]/g, '').toLowerCase().startsWith('ano');
  const readOnly = Boolean(state.finalizedAt) || annualCode;
  window.__ALBUM_SUENOS__ = {
    content: state.content || {},
    year: state.year,
    readOnly,
    participantName: state.participantName || '',
  };
  let latestContent = state.content || {};
  let saveQueue = Promise.resolve();

  window.__ALBUM_SUENOS_SAVE = async content => {
    latestContent = content;
    setSaveStatus('Guardando…');
    const task = saveQueue.catch(() => {}).then(async () => {
      const response = await fetch('/api/album-suenos?codigo=' + encodeURIComponent(code) + '&year=' + state.year, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'X-Participant-Key': participantKey },
        body: JSON.stringify({ content: latestContent }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'No pudimos guardar el álbum.');
      state.content = data.album.content;
      state.yearCode = data.album.yearCode || state.yearCode;
      state.updatedAt = data.album.updatedAt;
      state.exists = true;
      setSaveStatus('Guardado');
      return data;
    });
    saveQueue = task;
    try {
      return await task;
    } catch (error) {
      setSaveStatus('Error al guardar', true);
      throw error;
    }
  };

  window.__ALBUM_SUENOS_FINALIZE = async () => {
    clearTimeout(window._albumSaveTimer);
    latestContent = window.__ALBUM_SUENOS__?.content || latestContent;
    await saveQueue.catch(() => {});
    const response = await fetch('/api/album-suenos?codigo=' + encodeURIComponent(code) + '&year=' + state.year, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'X-Participant-Key': participantKey },
      body: JSON.stringify({ content: latestContent, finalize: true }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || 'No pudimos finalizar el álbum.');
    return data;
  };

  window.downloadAlbumPdf = async () => {
    try {
      const current = window.__ALBUM_SUENOS__?.content || state.content || {};
      await downloadAlbumSuenosPdf({
        participantName: state.participantName,
        year: state.year,
        yearCode: state.yearCode,
        finalizedAt: state.finalizedAt,
        updatedAt: state.updatedAt,
        content: current,
        modeKey: current.selectedMode || 'familiar',
      });
      window.showToast?.('PDF descargado con éxito');
    } catch (error) {
      window.showToast?.(error?.message || 'No pudimos generar el PDF.', true);
    }
  };

  const version = document.querySelector('link[href*="album-suenos.css"]')?.href.split('v=')[1] || '133';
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
    const targetYear = Number(params.get('year') || access.year || 2027);
    const state = await loadAlbum(Number.isInteger(targetYear) && targetYear >= 2020 && targetYear <= 2100 ? targetYear : (access.year || 2027));
    addAlbumControls(access, state);
    installEditor(access, state);
  } catch (error) {
    root.innerHTML = '<section class="panel album-error"><h1>Álbum de los Sueños</h1><p class="inline-error">' + esc(error.message) + '</p><a class="btn-forest" style="display:inline-block;margin-top:12px;text-decoration:none;" href="/acceso-a-sesiones">Ir a Acceso a sesiones</a></section>';
  }
}
init();
