const params = new URLSearchParams(location.search);
const code = params.get('codigo') || '';
const root = document.querySelector('#album-app');
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let participantKey = '';

async function requestAccess() {
  if (!code) throw new Error('Abre el enlace que te compartió tu coach o escribe un código.');
  const response = await fetch('/api/album-suenos-access', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'No pudimos abrir el álbum.');
  participantKey = data.participantKey;
  return data;
}

async function loadAlbum(year) {
  const response = await fetch('/api/album-suenos?codigo=' + encodeURIComponent(code) + '&year=' + encodeURIComponent(year), {
    headers: { 'X-Participant-Key': participantKey },
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'No pudimos cargar el álbum.');
  return data;
}

function addAlbumControls(access, state) {
  const controls = document.querySelector('.topbar-controls');
  if (!controls) return;
  const wrapper = document.createElement('label');
  wrapper.className = 'album-year-control';
  wrapper.innerHTML = '<span>Año</span><input id="album-year-select" type="number" min="2020" max="2100" step="1" inputmode="numeric" aria-label="Año del álbum" value="' +
    (String(code).replace(/[-\s]/g, '').toLowerCase().startsWith('ano')
      ? state.year : state.year) + '">';
  controls.prepend(wrapper);
  const yearInput = wrapper.querySelector('#album-year-select');
  const annualCode = String(code).replace(/[-\s]/g, '').toLowerCase().startsWith('ano');
  if (annualCode) yearInput.disabled = true;
  const changeYear = () => {
    const year = Number(yearInput.value);
    if (!Number.isInteger(year) || year < 2020 || year > 2100) return;
    const url = new URL(location.href);
    url.searchParams.set('year', String(year));
    location.assign(url.href);
  };
  yearInput.addEventListener('change', changeYear);
  yearInput.addEventListener('keydown', event => { if (event.key === 'Enter') { event.preventDefault(); changeYear(); } });
  const status = document.createElement('span');
  status.className = 'album-api-status';
  status.textContent = state.finalizedAt ? 'Solo lectura' : 'Guardado automático activo';
  controls.prepend(status);
  if (!state.finalizedAt && !String(code).replace(/[-\s]/g, '').toLowerCase().startsWith('ano')) {
    const finalize = document.createElement('button');
    finalize.className = 'icon-btn'; finalize.id = 'album-finalize-button'; finalize.type = 'button'; finalize.textContent = '🔒 Finalizar año';
    finalize.addEventListener('click', async () => {
      if (!confirm('Al finalizar este año, el álbum quedará bloqueado para el participante. ¿Continuar?')) return;
      finalize.disabled = true;
      try { await window.__ALBUM_SUENOS_FINALIZE?.(); location.reload(); }
      catch (error) { finalize.disabled = false; alert(error.message); }
    });
    controls.prepend(finalize);
  }
}

function installEditor(state) {
  window.__ALBUM_SUENOS__ = { content: state.content || {}, year: state.year, readOnly: Boolean(state.finalizedAt) };
  let latestContent = state.content || {};
  window.__ALBUM_SUENOS_SAVE = async content => {
    latestContent = content;
    const response = await fetch('/api/album-suenos?codigo=' + encodeURIComponent(code) + '&year=' + state.year, {
      method: 'PUT', headers: { 'Content-Type': 'application/json', 'X-Participant-Key': participantKey },
      body: JSON.stringify({ content }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'No pudimos guardar el álbum.');
    state.content = data.album.content;
    document.querySelector('#toast-msg').textContent = '¡Guardado con éxito!';
  };
  window.__ALBUM_SUENOS_FINALIZE = async () => {
    latestContent = window.__ALBUM_SUENOS__?.content || latestContent;
    const response = await fetch('/api/album-suenos?codigo=' + encodeURIComponent(code) + '&year=' + state.year, {
      method: 'PUT', headers: { 'Content-Type': 'application/json', 'X-Participant-Key': participantKey },
      body: JSON.stringify({ content: latestContent, finalize: true }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'No pudimos finalizar el álbum.');
  };
  window.downloadAlbumPdf = async () => {
    const module = await import('/jspdf.js');
    const Pdf = globalThis.jspdf?.jsPDF || globalThis.jsPDF || module.jsPDF;
    const doc = new Pdf();
    const content = window.__ALBUM_SUENOS__?.content || state.content || {};
    const mode = content.modes?.[content.selectedMode || 'familiar'] || content;
    const lines = [
      'Álbum de los Sueños', 'Año: ' + state.year, 'Participante: ' + state.participantName, '',
      '1. Portada y propósito', mode.title || '—', 'Gratitud: ' + (mode.gratitude2026 || '—'), 'Respuesta del año: ' + (mode.yearAnswer || '—'), '',
      '2. Rueda de la Vida', 'Áreas: ' + (mode.wheelCurrent || []).join(', '), '',
      '3. Carta al Futuro', mode.letter?.body || '—', 'Firma: ' + (mode.letter?.signature || '—'), '',
      '4. Polaroids', ...(mode.polaroids || []).map(item => (item.title || 'Sueño') + ': ' + (item.why || '—') + ' · ' + (item.step || '—')), '',
      '5. Raspa y Gana', 'Reto seleccionado: ' + (mode.challengeIdx ?? 0), '',
      '6. Agradecimientos', ...(mode.months || []).map((item, index) => (index + 1) + '. ' + (item.text || 'Pendiente')),
    ];
    doc.setFontSize(11); doc.text(lines, 16, 20, { maxWidth: 178 });
    doc.save('album-de-los-suenos-' + state.year + '.pdf');
  };
  const script = document.createElement('script');
  script.src = '/album-suenos-editor.js?v=' + encodeURIComponent(document.querySelector('link[href*="album-suenos.css"]')?.href.split('v=')[1] || '133');
  script.onload = () => window.albumSuenosEditorReady();
  script.onerror = () => { root.innerHTML = '<section class="panel"><p class="inline-error">No pudimos cargar la interfaz del álbum.</p></section>'; };
  document.body.append(script);
}

async function init() {
  try {
    const access = await requestAccess();
    const state = await loadAlbum(Number(params.get('year') || access.year || 2027));
    addAlbumControls(access, state);
    installEditor(state);
  } catch (error) {
    root.innerHTML = '<section class="panel album-error"><h1>Álbum de los Sueños</h1><p class="inline-error">' + esc(error.message) + '</p><a class="button" href="/acceso-a-sesiones">Ir a Acceso a sesiones</a></section>';
  }
}
init();
