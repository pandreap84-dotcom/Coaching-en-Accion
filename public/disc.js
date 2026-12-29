import { explorerStages } from './explorador.js';
import { coachTabs, setupCoachTabs } from './coach-tabs.js';
import { coachingShowConfirmToast, coachingPdfLibrary, coachingCreatePdfWriter } from './coaching-ui.js';

const modelUrl = new URL('/disc-model.js', location.origin);
modelUrl.search = new URL(import.meta.url).search;
const { discBlocks, discCounts, discDefinitions, discEdition, discInterpretation } = await import(modelUrl);

const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);

const listNames = new Intl.ListFormat('es-CO', { type: 'conjunction' });

function scoreCards(styles, showCounts = true) {
  const cards = styles.map(style => '<li class="disc-bird-card">' +
    '<div aria-hidden="true" class="disc-portrait disc-portrait-' + style.code + '"></div>' +
    '<strong>' + style.bird + '</strong><span>' + style.name + ' (' + style.code + ')</span>' +
    '<span class="disc-count">' + (showCounts ? style.count + ' <small>' + (style.count === 1 ? 'marca' : 'marcas') + '</small>' : '—') + '</span></li>').join('');
  return '<ul class="disc-bird-grid" aria-label="Puntuaciones DISC">' + cards + '</ul>';
}

function showReport(counts, { includePdfButton = true } = {}) {
  const { styles, leaders, runners, patterns } = discInterpretation(counts);
  const birds = group => listNames.format(group.map(style => style.bird));
  const allTied = leaders.length === styles.length;
  const headline = allTied ? 'No hay un estilo predominante en estas respuestas' :
    leaders.length === 1 ? birds(leaders) + ' tiene el mayor puntaje' : birds(leaders) + ' comparten el mayor puntaje';
  const patternCards = patterns.map(pattern => '<article class="disc-pattern"><h4>' +
    pattern.codes.join(' + ') + ' · ' + pattern.name + '</h4><p><strong>Competencias del patrón.</strong> ' +
    pattern.competencies + '.</p><p><strong>En la vida cotidiana.</strong> ' + pattern.example + '</p></article>').join('');
  const interpreted = leaders.length === 1 ? [...leaders, ...runners] : leaders;
  const guidance = interpreted.map(style => '<details class="disclosure"><summary>' + style.bird + ' · ' +
    style.name + '</summary><p>' + style.tendency + '</p><ul class="disc-prompts"><li><strong>Fortaleza posible.</strong> ' +
    style.strength + '</li><li><strong>Cuando se usa en exceso.</strong> ' + style.excess +
    '</li><li><strong>Qué probar.</strong> ' + style.practice + '</li></ul></details>').join('');

  return scoreCards(styles) +
    (includePdfButton ? '<div class="actions spaced"><button type="button" class="button primary" data-disc-pdf>Descargar PDF</button></div>' : '') +
    '<h3 class="spaced">' + headline + '</h3>' +
    (leaders.length === 1 && runners.length ? '<p>Segundo puntaje: ' + birds(runners) +
      (runners.length > 1 ? ' (en empate).' : '.') + '</p>' : '') +
    (patterns.length ? '<h3 class="spaced">' + (patterns.length === 1 ? 'Patrón de referencia' : 'Patrones de referencia') +
      '</h3><p>Esta lectura usa los puntajes relativos de tus respuestas como guía de reflexión.</p><div class="disc-patterns">' +
      patternCards + '</div>' : '<p>Explora los cuatro estilos y piensa cuál reconoces en cada situación.</p>') +
    '<h3 class="spaced">Comunicación y fortalezas con Alza el Vuelo</h3><div class="disc-guidance">' + guidance + '</div>';
}

async function downloadDiscPdf({ name = '', counts }) {
  if (!counts) return;
  const Pdf = await coachingPdfLibrary();
  const { styles, leaders, runners, patterns } = discInterpretation(counts);
  const w = coachingCreatePdfWriter(Pdf, 'Evaluación DISC · Alza el Vuelo');
  const leaderNames = leaders.map(s => s.bird + ' (' + s.code + ')').join(' / ') || '—';
  w.coverHeader({
    title: 'Informe de Perfil DISC',
    subtitle: 'Lectura estructurada de tendencias de comportamiento, patrones y orientaciones de comunicación.',
    metaPairs: [
      ['Participante', name || '—'],
      ['Estilo predominante', leaderNames],
      ['Edición', discEdition],
      ['Fecha de descarga', new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium' }).format(new Date())],
    ],
    kpis: styles.map(st => ({
      label: st.bird + ' (' + st.code + ')',
      value: String(st.count),
      note: st.name,
      accent: leaders.some(l => l.code === st.code) ? w.colors.green : w.colors.goldDark,
    })),
  });
  w.sectionHeader('1', 'Puntuaciones por Estilo DISC', 'Distribución de marcas obtenidas en el cuestionario.');
  w.drawBars(styles.map(st => ({ label: st.bird + ' · ' + st.name + ' (' + st.code + ')', value: st.count, display: st.count + ' marcas' })), w.colors.green);
  if (patterns.length) {
    w.sectionHeader('2', 'Patrones de Referencia', 'Lectura de combinación predominante.');
    for (const p of patterns) {
      w.drawCard({
        title: p.codes.join(' + ') + ' · ' + p.name,
        badge: p.codes.join('+'),
        accent: w.colors.gold,
        fill: w.colors.paper,
        lines: [
          { label: 'Competencias del patrón', value: p.competencies },
          { label: 'En la vida cotidiana', value: p.example },
        ],
      });
    }
  }
  w.sectionHeader(patterns.length ? '3' : '2', 'Comunicación y Fortalezas', 'Orientaciones prácticas según tu perfil.');
  const interpreted = leaders.length === 1 ? [...leaders, ...runners] : leaders;
  for (const st of interpreted) {
    w.drawCard({
      title: st.bird + ' · ' + st.name + ' (' + st.code + ')',
      badge: st.code,
      accent: w.colors.green,
      fill: w.colors.paper,
      lines: [
        { label: 'Tendencia', value: st.tendency },
        { label: 'Fortaleza posible', value: st.strength },
        { label: 'Cuando se usa en exceso', value: st.excess },
        { label: 'Qué probar', value: st.practice },
      ],
    });
  }
  const slug = (name || 'perfil-disc').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  w.finish('Paola Andrea Peña · Informe DISC').save((slug || 'perfil-disc') + '-disc.pdf');
}

function showAnswers(answers) {
  return discBlocks.map(({ title, groups }, index) => '<section class="spaced"><h4>' + title + '</h4>' +
    '<ol class="disc-review-list">' + groups.map((options, groupIndex) =>
      '<li>' + escapeHtml(options[answers[index][groupIndex]]) + '</li>').join('') + '</ol></section>').join('');
}

async function discRequest(path, options) {
  const response = await fetch('/api' + path, options);
  const data = await response.json();
  if (!response.ok) {
    const error = new Error(data.error || 'No se pudo completar la solicitud.');
    error.status = response.status;
    throw error;
  }
  return data;
}

const jsonPost = data => ({
  method: 'POST',
  signal: AbortSignal.timeout(15000),
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(data),
});

export function setupDisc(root, { practice = false } = {}) {
  const access = root.querySelector('#disc-access');
  const accessForm = root.querySelector('#disc-unlock');
  const codeField = accessForm.elements.namedItem('code');
  const accessButton = accessForm.querySelector('button');
  const accessStatus = root.querySelector('#disc-access-status');
  const assessment = root.querySelector('#disc-assessment');
  const questionnaire = root.querySelector('#disc-form');
  const result = root.querySelector('#disc-result');
  const sendForm = root.querySelector('#disc-send');
  const progress = root.querySelector('#disc-progress');
  const questionHeading = assessment.querySelector('h2');
  const previous = root.querySelector('#disc-previous');
  const next = questionnaire.querySelector('[type=submit]');
  const edit = root.querySelector('#disc-edit');
  const sendButton = sendForm.querySelector('[type=submit]');
  const sendStatus = root.querySelector('#disc-status');
  const groupsContainer = root.querySelector('#disc-groups');
  const answers = discBlocks.map(({ groups }) => groups.map(() => null));
  let activeBlock = 0;
  let code;
  let explore;
  const linkCode = new URLSearchParams(location.hash.slice(1)).get('codigo') ||
    new URLSearchParams(location.search).get('codigo');
  codeField.value = (linkCode || '').slice(0, 32);

  accessForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (practice) { explore('more'); return; }
    const proposed = codeField.value;
    codeField.disabled = accessButton.disabled = true;
    accessStatus.textContent = 'Comprobando tu código…';
    try {
      await discRequest('/disc-access', jsonPost({ code: proposed }));
      code = proposed;
      access.hidden = true;
      assessment.hidden = false;
      renderBlock();
    } catch (error) {
      accessStatus.textContent = error.status ? error.message : 'No pudimos comprobar el código. Intenta de nuevo.';
      codeField.disabled = accessButton.disabled = false;
      codeField.focus();
    }
  });

  const updateProgress = () => {
    const answered = answers[activeBlock].filter(value => value !== null).length;
    progress.textContent = answered + ' de ' + discBlocks[activeBlock].groups.length + ' grupos respondidos';
  };

  function renderBlock(moveFocus = true) {
    const { title, groups } = discBlocks[activeBlock];
    questionHeading.textContent = title + ' · ' + (activeBlock + 1) + ' de ' + discBlocks.length;
    root.querySelector('#disc-direction').textContent = activeBlock === 0
      ? 'Elige la palabra que más te describe en cada grupo.'
      : 'Elige la palabra que menos te describe en cada grupo.';
    groupsContainer.innerHTML = groups.map((options, index) =>
      '<fieldset class="virtue"><legend>Grupo ' + (index + 1) + '</legend><div class="disc-options">' +
      options.map((word, option) => {
        const meaningId = 'disc-meaning-' + index + '-' + option;
        return '<div class="disc-option"><div class="choice"><input type="radio" name="disc-' + index +
          '" value="' + option + '" aria-label="' + escapeHtml(word) + '" required' +
          (answers[activeBlock][index] === option ? ' checked' : '') +
          '><button class="disc-word" type="button" aria-expanded="false" aria-controls="' + meaningId + '">' +
          escapeHtml(word) + '</button></div><p id="' + meaningId + '" class="disc-meaning" hidden>' +
          escapeHtml(discDefinitions[word]) + '</p></div>';
      }).join('') + '</div></fieldset>').join('');
    previous.hidden = activeBlock === 0;
    next.textContent = activeBlock === 0 ? 'Continuar' : 'Ver mi resultado';
    updateProgress();
    if (moveFocus) questionHeading.focus();
  }

  function renderResult(counts) {
    const reportBox = root.querySelector('#disc-report');
    reportBox.innerHTML = counts ? showReport(counts) :
      scoreCards(discInterpretation([]).styles, false);
    reportBox.querySelector('[data-disc-pdf]')?.addEventListener('click', async event => {
      const btn = event.currentTarget;
      btn.disabled = true;
      try { await downloadDiscPdf({ name: sendForm.elements.namedItem('name')?.value?.trim() || '', counts }); }
      finally { btn.disabled = false; }
    });
    root.querySelector('#disc-review').innerHTML = practice && !counts ?
      '<p class="muted">Aquí aparecen las respuestas y la lectura del perfil al completar el cuestionario.</p>' : showAnswers(answers);
    assessment.hidden = true;
    result.hidden = false;
    result.querySelector('h2').focus();
  }

  groupsContainer.addEventListener('click', event => {
    const word = event.target.closest('.disc-word');
    if (!word) return;
    const definition = root.querySelector('#' + word.getAttribute('aria-controls'));
    definition.hidden = !definition.hidden;
    word.setAttribute('aria-expanded', String(!definition.hidden));
  });
  questionnaire.addEventListener('change', event => {
    const input = event.target.closest('input[type="radio"]');
    if (!input) return;
    answers[activeBlock][Number(input.name.slice(5))] = Number(input.value);
    updateProgress();
  });
  questionnaire.addEventListener('submit', event => {
    event.preventDefault();
    if (practice) { explore(activeBlock === 0 ? 'less' : 'result'); return; }
    if (activeBlock === 0) {
      activeBlock = 1;
      renderBlock();
      return;
    }
    const counts = discCounts(answers);
    if (counts) renderResult(counts);
  });
  previous.addEventListener('click', () => {
    if (practice) { explore('more'); return; }
    activeBlock = 0;
    renderBlock();
  });
  edit.addEventListener('click', () => {
    if (practice) { explore('less'); return; }
    result.hidden = true;
    assessment.hidden = false;
    renderBlock();
  });

  if (practice) {
    accessForm.noValidate = questionnaire.noValidate = sendForm.noValidate = true;
    sendForm.addEventListener('submit', event => event.preventDefault());
    explore = explorerStages(root, [['access', 'Acceso'], ['more', 'Me considero más'],
      ['less', 'Me considero menos'], ['result', 'Resultado']], stage => {
      access.hidden = stage !== 'access';
      assessment.hidden = stage !== 'more' && stage !== 'less';
      result.hidden = stage !== 'result';
      if (stage === 'result') renderResult(discCounts(answers));
      if (!assessment.hidden) {
        activeBlock = stage === 'more' ? 0 : 1;
        renderBlock(false);
      }
    }, 'more');
    return;
  }

  sendForm.addEventListener('submit', async event => {
    event.preventDefault();
    const name = sendForm.elements.namedItem('name');
    if (!name.value.trim()) {
      sendStatus.textContent = 'Escribe tu nombre antes de enviar.';
      name.focus();
      return;
    }
    name.disabled = sendButton.disabled = edit.disabled = true;
    sendStatus.textContent = 'Enviando tu evaluación…';
    try {
      await discRequest('/disc', jsonPost({ code, name: name.value.trim(), answers, edition: discEdition }));
      sendStatus.textContent = 'Tu evaluación fue enviada al coach.';
      sendStatus.focus();
      sendForm.hidden = true;
      edit.hidden = true;
      coachingShowConfirmToast({ title: 'Se envió con éxito', message: 'Tu evaluación DISC ya está disponible para tu coach.', variant: 'sent' });
    } catch (error) {
      sendStatus.textContent = error.status ? error.message : 'No pudimos confirmar el envío. Intenta de nuevo.';
      name.disabled = sendButton.disabled = edit.disabled = false;
    }
  });
  renderBlock(false);
  if (linkCode) accessForm.requestSubmit();
}

const coachDiscPath = '/coach?herramienta=disc';

export async function coachDisc(id, receiptTime, formatDate) {
  const [{ records }, { invitations }] = await Promise.all([
    discRequest('/disc-inbox'), discRequest('/disc-invitations'),
  ]);
  const recordExists = records.some(record => record.id === id);
  const record = recordExists ? await discRequest('/disc-inbox?respuesta=' + encodeURIComponent(id)).catch(error => {
    if (error.status !== 404) throw error;
    return null;
  }) : null;
  const report = record ? '<div class="room-title"><h2 id="disc-record-name">' + escapeHtml(record.name) +
    '</h2><div class="disc-record-actions"><button class="button primary" type="button" id="disc-coach-pdf" data-disc-counts="' +
    escapeHtml(JSON.stringify(record.counts)) + '">Descargar PDF</button><button class="button disc-delete" id="disc-delete" type="button" data-record-id="' +
    escapeHtml(record.id) + '">Eliminar resultado</button></div></div><p class="muted">' +
    receiptTime(record.submittedAt) + '</p>' + showReport(record.counts, { includePdfButton: false }) :
    '<p>Elige una evaluación en Resultados por equipo para abrir su informe.</p>';
  const answers = record ? '<p>' + escapeHtml(record.name) + '</p>' + showAnswers(record.answers) :
    '<p>Elige una evaluación en Resultados por equipo para ver sus respuestas.</p>';
  return coachTabs('Opciones de DISC',
    [['crear', 'Invitaciones'], ['resultados', 'Resultados por equipo'], ['informe', 'Informe'], ['respuestas', 'Respuestas']]) +
    '<section class="panel" id="crear"><h3>Invitaciones DISC</h3><form id="disc-invite-form">' +
    '<label class="field">Nombre del equipo (opcional)<input name="team" maxlength="100"></label>' +
    '<button class="button primary" id="disc-create-invite" type="submit">Generar código</button></form>' +
    '<p>Comparte un código por persona. La invitación se usa una vez para enviar la evaluación.</p>' +
    '<p id="disc-invite-status" class="score-state" role="status"></p>' +
    '<ul id="disc-invite-list" class="session-list">' + invitations.map(row => inviteRow(row, receiptTime)).join('') + '</ul>' +
    '<p id="disc-no-invites"' + (invitations.length ? ' hidden' : '') + '>Aún no has generado invitaciones.</p></section>' +
    '<section class="panel stacked" id="resultados"><div class="room-title"><h3>Resultados por equipo</h3>' +
    '<button class="button" type="button" id="disc-refresh">Actualizar bandeja</button></div>' +
    '<label class="field disc-record-picker"' + (records.length ? '' : ' hidden') + '>Selecciona a una persona' +
    '<select id="disc-record-picker">' + recordOptions(records, record?.id, formatDate) + '</select></label>' +
    '<p class="callout" id="disc-no-records"' + (records.length ? ' hidden' : '') + '>Todavía no se han enviado evaluaciones del Test DISC.</p>' +
    (id !== null && !record ? '<p class="callout">Esta evaluación ya no está disponible.</p>' : '') + '</section>' +
    '<section class="panel stacked" id="informe">' + (record ? '' : '<h3>Informe</h3>') + report + '</section>' +
    '<section class="panel stacked" id="respuestas"><h3>Respuestas individuales</h3>' + answers + '</section>';
}

function recordOptions(records, selected, formatDate) {
  const ordered = new Map();
  for (const row of [...records].sort((a, b) => (a.team || 'Sin equipo').localeCompare(b.team || 'Sin equipo', 'es') ||
      a.name.localeCompare(b.name, 'es'))) {
    const team = row.team || 'Sin equipo';
    if (!ordered.has(team)) ordered.set(team, []);
    const date = Number.isFinite(row.submittedAt) ? formatDate(row.submittedAt) : 'Sin fecha';
    ordered.get(team).push('<option value="' + escapeHtml(row.id) + '"' + (row.id === selected ? ' selected' : '') + '>' +
      escapeHtml(row.name + ' · ' + date) + '</option>');
  }
  const selections = [...ordered].map(([team, rows]) =>
    '<optgroup label="' + escapeHtml(team) + '">' + rows.join('') + '</optgroup>').join('');
  return '<option value="">Elige una evaluación</option>' + selections;
}

function inviteRow(row, receiptTime) {
  const formatted = row.code.toUpperCase().match(/.{4}/g).join('-');
  const url = location.origin + '/test-disc#codigo=' + encodeURIComponent(formatted);
  const state = row.deletedAt ? 'Resultado eliminado' : row.submittedAt ? 'Evaluación recibida' : 'Pendiente';
  return '<li class="disc-invite-row"><div><strong>' + formatted + '</strong><span>' +
    (row.team ? escapeHtml(row.team) + ' · ' : '') + state + ' · ' + receiptTime(row.createdAt) + '</span></div><div class="disc-record-actions">' +
    (row.submittedAt || row.deletedAt ? '' : '<button class="button" type="button" data-invite-link="' + escapeHtml(url) +
      '">Copiar enlace</button>') + '<button class="button disc-delete" type="button" data-delete-code="' + formatted +
      '" aria-label="Eliminar código ' + formatted + '">Eliminar código</button></div></li>';
}

export function setupCoachDisc(root, receiptTime, formatDate) {
  const picker = root.querySelector('#disc-record-picker');
  picker?.addEventListener('change', () => {
    const destination = picker.value ? coachDiscPath + '&respuesta=' + encodeURIComponent(picker.value) : coachDiscPath;
    location.assign(destination);
  });
  const remove = root.querySelector('#disc-delete');
  const pdfBtn = root.querySelector('#disc-coach-pdf');
  if (pdfBtn) {
    pdfBtn.addEventListener('click', async () => {
      pdfBtn.disabled = true;
      try {
        const name = root.querySelector('#disc-record-name')?.textContent || '';
        const counts = JSON.parse(pdfBtn.dataset.discCounts || 'null');
        await downloadDiscPdf({ name, counts });
      } finally { pdfBtn.disabled = false; }
    });
  }
  const initial = location.hash.slice(1) || (remove ? 'informe' :
    new URLSearchParams(location.search).has('respuesta') ? 'resultados' : 'crear');
  setupCoachTabs(root, initial);
  if (remove) {
    remove.addEventListener('click', async () => {
      const name = root.querySelector('#disc-record-name').textContent;
      if (!window.confirm('¿Eliminar definitivamente el resultado DISC de ' + name + '?')) return;
      remove.disabled = true;
      try {
        await discRequest('/disc-inbox?respuesta=' + encodeURIComponent(remove.dataset.recordId), {
          method: 'DELETE', signal: AbortSignal.timeout(15000),
        });
        location.assign('/coach?herramienta=disc&eliminado=1');
      } catch (error) {
        if (error.status === 404) {
          location.assign('/coach?herramienta=disc&eliminado=1');
          return;
        }
        const status = document.querySelector('#status');
        status.textContent = error.status ? error.message : 'No pudimos confirmar la eliminación. Intenta de nuevo.';
        status.classList.add('error');
        remove.disabled = false;
      }
    });
  }

  const button = root.querySelector('#disc-create-invite');
  if (!button) return;
  const status = root.querySelector('#disc-invite-status');
  const list = root.querySelector('#disc-invite-list');
  const refresh = root.querySelector('#disc-refresh');
  let refreshing = false;
  let changing = 0;
  let revision = 0;
  async function update() {
    if (refreshing || changing) return;
    refreshing = true;
    const current = revision;
    try {
      const [{ records }, { invitations }] = await Promise.all([
        discRequest('/disc-inbox'), discRequest('/disc-invitations'),
      ]);
      if (changing || revision !== current) return;
      const options = recordOptions(records, picker.value, formatDate);
      if (picker.dataset.options !== options) {
        picker.innerHTML = options;
        picker.dataset.options = options;
      }
      picker.closest('label').hidden = !records.length;
      root.querySelector('#disc-no-records').hidden = Boolean(records.length);
      const rows = invitations.map(row => inviteRow(row, receiptTime)).join('');
      if (list.dataset.rows !== rows) {
        list.innerHTML = rows;
        list.dataset.rows = rows;
      }
      root.querySelector('#disc-no-invites').hidden = Boolean(invitations.length);
    } finally {
      refreshing = false;
    }
  }
  refresh.addEventListener('click', () => update().catch(error => { document.querySelector('#status').textContent = error.message; }));
  setInterval(() => {
    if (!document.hidden) update().catch(() => {});
  }, 4000);
  root.querySelector('#disc-invite-form').addEventListener('submit', async event => {
    event.preventDefault();
    button.disabled = true;
    changing++;
    revision++;
    status.textContent = 'Generando código…';
    try {
      const invitation = await discRequest('/disc-invitations', jsonPost({ team: new FormData(event.target).get('team') }));
      list.insertAdjacentHTML('afterbegin', inviteRow(invitation, receiptTime));
      root.querySelector('#disc-no-invites').hidden = true;
      status.textContent = 'Código generado. Copia el enlace o comparte el código.';
    } catch (error) {
      status.textContent = error.status ? error.message : 'No pudimos generar el código. Actualiza la bandeja antes de intentarlo de nuevo.';
    } finally {
      changing--;
      button.disabled = false;
    }
  });
  list.addEventListener('click', async event => {
    const removeCode = event.target.closest('[data-delete-code]');
    if (removeCode) {
      const code = removeCode.dataset.deleteCode;
      if (!window.confirm('¿Eliminar el código ' + code + '? Si hay un resultado asociado, se conservará.')) return;
      removeCode.disabled = true;
      changing++;
      revision++;
      try {
        await discRequest('/disc-invitations?codigo=' + encodeURIComponent(code), {
          method: 'DELETE', signal: AbortSignal.timeout(15000),
        });
        removeCode.closest('li').remove();
        root.querySelector('#disc-no-invites').hidden = list.children.length > 0;
        status.textContent = 'Código eliminado.';
        button.focus();
      } catch (error) {
        status.textContent = error.status ? error.message : 'No pudimos confirmar la eliminación. Intenta de nuevo.';
        removeCode.disabled = false;
      } finally {
        changing--;
      }
      return;
    }
    const copy = event.target.closest('[data-invite-link]');
    if (!copy) return;
    try {
      await navigator.clipboard.writeText(copy.dataset.inviteLink);
      status.textContent = 'Enlace de invitación copiado.';
    } catch {
      status.textContent = 'Puedes copiar y compartir el código que aparece junto al botón.';
    }
  });
}
