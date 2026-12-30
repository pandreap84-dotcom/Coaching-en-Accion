import { coachingShowDeleteModal, coachingShowConfirmToast } from './coaching-ui.js';

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const codeFormat = value => String(value || '').match(/.{1,4}/g)?.join('-').toUpperCase() || '—';
const text = value => esc(value || '—').replace(/\n/g, '<br>');
const areas = ['Espiritualidad', 'Personal', 'Disfrute', 'Social/Familia', 'Finanzas', 'Trabajo', 'Pareja', 'Salud', 'Propósito/Sueños'];

async function albumCoachRequest(path = '', method = 'GET', body) {
  const response = await fetch('/api/album-suenos' + path, {
    method,
    headers: { 'X-Coach-Mode': '1', ...(body ? {'Content-Type':'application/json'} : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'No se pudo completar la operación.');
  return data;
}

function modeSection(mode, label) {
  const wheel = Array.isArray(mode.wheelCurrent) ? mode.wheelCurrent : [];
  const expected = Array.isArray(mode.wheelExpected) ? mode.wheelExpected : [];
  const polaroids = Array.isArray(mode.polaroids) ? mode.polaroids : [];
  const months = Array.isArray(mode.months) ? mode.months : [];
  return '<section class="panel stacked album-mode-section"><h4>' + esc(label) + '</h4>' +
    '<h5>Portada y propósito</h5><dl class="album-detail-grid"><dt>Título</dt><dd>' + text(mode.title) + '</dd><dt>Gratitud</dt><dd>' + text(mode.gratitude2026) + '</dd><dt>Respuesta del año</dt><dd>' + text(mode.yearAnswer) + '</dd></dl>' +
    '<h5>Rueda</h5><div class="album-wheel-summary">' + (wheel.length ? wheel.map((value, index) => '<span><strong>' + esc(areas[index] || ('Área ' + (index + 1))) + '</strong> ' + esc(value) + ' → ' + esc(expected[index] ?? '—') + '</span>').join('') : '<span>Sin calificaciones.</span>') + '</div>' +
    '<h5>Carta al futuro</h5><dl class="album-detail-grid"><dt>Estado</dt><dd>' + (mode.letter?.sealed ? 'Sellada' : 'Abierta / pendiente') + '</dd><dt>Carta</dt><dd>' + text(mode.letter?.body) + '</dd><dt>Firma</dt><dd>' + text(mode.letter?.signature) + '</dd></dl>' +
    '<h5>Polaroids</h5><div class="album-polaroid-summary">' + (polaroids.length ? polaroids.map(item => '<article><strong>' + text(item.title) + '</strong><p><b>Por qué:</b> ' + text(item.why) + '</p><p><b>Primer paso:</b> ' + text(item.step) + '</p><p><b>Responsable / fecha:</b> ' + text(item.owner) + '</p></article>').join('') : '<p>Sin polaroids.</p>') + '</div>' +
    '<h5>Raspa y gana</h5><p>Reto seleccionado: ' + esc(mode.challengeIdx ?? '—') + '</p>' +
    '<h5>Agradecimientos</h5><div class="album-month-summary">' + (months.length ? months.map((item, index) => '<span><strong>' + (index + 1) + '.</strong> ' + text(item.text) + (item.done ? ' · ✦' : '') + '</span>').join('') : '<span>Sin registros mensuales.</span>') + '</div></section>';
}

function renderList(root, data, message = '') {
  root.innerHTML = '<section class="panel"><h2>Álbum de los Sueños</h2><p>Crea un acceso individual y comparte el código o enlace con cada participante.</p><form id="album-create"><label class="field">Nombre del participante<input name="participantName" maxlength="120" required></label><div class="actions"><button class="button primary">Crear álbum y generar acceso</button></div><p class="album-status" role="status">' + esc(message) + '</p></form></section><section class="panel stacked"><h3>Álbumes creados</h3>' + (data.albums.length ? '<ul class="album-list">' + data.albums.map(item => '<li><div><strong>' + esc(item.participantName) + '</strong><p class="muted">Código: <span class="album-code">' + codeFormat(item.accessCode) + '</span> · ' + item.years + ' año(s) · ' + item.finalizedYears + ' finalizado(s)</p></div><div class="album-coach-actions"><button class="button" data-album-view="' + esc(item.id) + '">Consultar</button><button class="button danger" data-album-delete="' + esc(item.id) + '" data-album-name="' + esc(item.participantName) + '">Eliminar</button></div></li>').join('') + '</ul>' : '<p class="muted">Todavía no hay álbumes.</p>') + '</section>';
  root.querySelector('#album-create').addEventListener('submit', async event => {
    event.preventDefault(); const button = event.submitter; button.disabled = true;
    try { const result = await albumCoachRequest('', 'POST', Object.fromEntries(new FormData(event.target))); await loadCoach(root, 'Acceso creado: ' + codeFormat(result.album.accessCode)); }
    catch (error) { root.querySelector('.album-status').textContent = error.message; button.disabled = false; }
  });
  root.onclick = async event => {
    const view = event.target.closest('[data-album-view]');
    if (view) { try { renderDetail(root, await albumCoachRequest('?id=' + encodeURIComponent(view.dataset.albumView))); } catch (error) { root.querySelector('.album-status').textContent = error.message; } return; }
    const del = event.target.closest('[data-album-delete]');
    if (!del) return;
    await coachingShowDeleteModal({
      title: 'Eliminar álbum de los Sueños', entityLabel: del.dataset.albumName,
      warning: 'Se eliminarán todos los años, contenidos y códigos de este álbum. Esta acción no se puede deshacer.',
      expectedText: 'ELIMINAR', confirmLabel: 'Eliminar álbum',
      onConfirm: async () => { await albumCoachRequest('?id=' + encodeURIComponent(del.dataset.albumDelete), 'DELETE'); await loadCoach(root, 'Álbum eliminado.'); coachingShowConfirmToast({ title: 'Sesión eliminada con éxito', message: 'El álbum fue eliminado.' }); },
    });
  };
}

function renderDetail(root, data) {
  root.innerHTML = '<section class="panel"><div class="coach-back"><button class="button" data-album-back>Volver a álbumes</button><strong>' + esc(data.album.participantName) + '</strong></div>' + data.years.map(year => '<article class="panel stacked"><h3>Año ' + year.year + (year.finalizedAt ? ' · Finalizado' : ' · En curso') + '</h3><p class="muted">Código anual: <span class="album-code">' + codeFormat(year.yearCode) + '</span> · Actualizado: ' + new Date(year.updatedAt).toLocaleString('es-CO') + '</p>' + modeSection(year.content?.modes?.familiar || year.content || {}, 'Modo Familiar') + (year.content?.modes ? modeSection(year.content.modes.personal || {}, 'Modo Personal') : '') + '</article>').join('') + '</section>';
  root.querySelector('[data-album-back]').onclick = () => loadCoach(root);
}

async function loadCoach(root, message = '') { const data = await albumCoachRequest(); renderList(root, data, message); }
export async function setupCoachAlbum(root) { root.innerHTML = '<p class="muted">Cargando álbumes…</p>'; try { await loadCoach(root); } catch (error) { root.innerHTML = '<section class="panel"><p class="inline-error">' + esc(error.message) + '</p></section>'; } }
export async function exploreAlbum(root) {
  root.innerHTML = '<section class="album-explorer-shell"><div class="album-explorer-heading"><p class="mini">Explorador · Datos de ejemplo</p><h2>Álbum de los Sueños</h2><p>Recorrido visual de las seis páginas del álbum. Esta vista no crea accesos, no guarda cambios y no usa datos reales.</p></div><div class="album-explorer-loading" role="status">Cargando el álbum de ejemplo…</div></section>';
  const frame = document.createElement('iframe');
  frame.className = 'album-explorer-frame';
  frame.title = 'Explorador del Álbum de los Sueños';
  frame.setAttribute('sandbox', 'allow-scripts allow-same-origin');
  try {
    const response = await fetch('/album-de-los-suenos?codigo=__explorador__');
    if (!response.ok) throw new Error('No pudimos cargar el diseño del álbum.');
    let html = await response.text();
    html = html.replace(/<script\s+type=["']module["'][^>]*src=["'][^"']*album-suenos\.js[^"']*["'][^>]*><\/script>/gi, '');
    const example = {
      selectedMode: 'familiar',
      modes: {
        familiar: {
          title: '2027: Nuestro álbum de encuentros y sueños',
          gratitude2026: 'Agradecemos las conversaciones, los abrazos y la valentía de empezar nuevos proyectos juntos.',
          yearAnswer: 'Nos haría sentir más unidos celebrar una reunión mensual y acompañarnos en cada pequeño avance.',
          letter: { body: 'Querida familia: al cerrar este año esperamos mirar atrás con paz, reconocer lo aprendido y celebrar que seguimos caminando juntos.', signature: 'Familia Silva Peña', sealed: true },
          months: [{ text: 'Una cena sin pantallas y una conversación honesta.', done: true }, { text: 'Pendiente', done: false }],
          challengeIdx: 1,
        },
        personal: {
          title: '2027: Mi álbum de propósito y bienestar',
          gratitude2026: 'Agradezco haber escuchado mis necesidades y haber dado espacio a proyectos con sentido.',
          yearAnswer: 'Un hábito pequeño y constante me acercará a una vida más serena y coherente con mi propósito.',
          letter: { body: 'Querida yo del futuro: espero que recuerdes que avanzar también puede ser lento, amable y significativo.', signature: 'Paola Andrea Peña', sealed: true },
          months: [{ text: 'Reservé una mañana para descansar y escribir.', done: true }, { text: 'Reconocí un avance que antes no veía.', done: true }],
          challengeIdx: 2,
        },
      },
    };
    const json = JSON.stringify(example).replace(/</g, '\\u003c');
    const bootstrap = '<script>window.__ALBUM_SUENOS__={content:' + json + ',year:2027,readOnly:true};window.__ALBUM_SUENOS_SAVE=()=>Promise.resolve();window.__ALBUM_SUENOS_FINALIZE=()=>Promise.resolve();<\/script>' +
      '<script src="/album-suenos-editor.js?v=133"><\/script><script>window.albumSuenosEditorReady();<\/script>';
    html = html.replace('</body>', bootstrap + '</body>');
    const base = '<base href="' + location.origin + '/">';
    html = html.replace('</head>', base + '</head>');
    frame.srcdoc = html;
    const shell = root.querySelector('.album-explorer-shell');
    shell.querySelector('.album-explorer-loading').replaceWith(frame);
  } catch (error) {
    root.querySelector('.album-explorer-loading').innerHTML = '<p class="inline-error">' + esc(error.message) + '</p>';
  }
}
