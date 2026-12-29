import { explorerStages } from './explorador.js';
import { strengthChoices, strengthCount, strengths, updateStrengthChoices } from './strengths.js';
import { coachTabs, setupCoachTabs } from './coach-tabs.js';

const questions = [
  '¿Soy un apoyo para mis compañeros?',
  '¿Coopero con mis compañeros?',
  '¿Tengo confianza en mi equipo de trabajo?',
  '¿Me adapto con facilidad?',
  '¿Soy paciente con mis compañeros?',
  '¿Cultivo la amistad con mis compañeros?',
  '¿Estoy comprometido con mi trabajo y con mis compañeros?',
  '¿Actúo con coraje?',
  '¿Mantengo un humor sano en mi trabajo?',
  '¿Me entusiasma lo que hago?',
  '¿Me llevo bien con mis compañeros y manejo las diferencias cuando surgen?',
  '¿Actúo con generosidad?',
  '¿Soy tolerante frente a las situaciones que surgen?',
  '¿Siento felicidad y satisfacción en lo que hago?',
];

const frequencies = ['Siempre', 'En ocasiones', 'Rara vez', 'Nunca'];

const reflections = [
  '¿Qué descubrí sobre mí?',
  '¿Qué cambio haría la diferencia?',
  '¿Qué oportunidad de mejora veo?',
  '¿Qué acción concreta quiero tomar?',
];

const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const formatCode = code => code.toUpperCase().match(/.{1,4}/g).join('-');
const answerRows = answers => questions.map((question, index) => '<tr><th scope="row">' + question +
  '</th><td>' + (frequencies[answers[index]] ?? '—') + '</td></tr>').join('');
const diagnosisEndpoint = '/api/diagnosis';
const accessEndpoint = code => '/api/diagnosis-access?codigo=' + encodeURIComponent(code);
const diagnosisLink = code => '/diagnostico-individual?codigo=' + encodeURIComponent(code);

async function diagnosisRequest(path, payload, method = payload ? 'POST' : 'GET') {
  const options = payload ? { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) } : { method };
  const response = await fetch(path, options);
  const data = await response.json();
  if (!response.ok) {
    const error = new Error(data.error);
    error.status = response.status;
    throw error;
  }
  return data;
}

export function setupDiagnosis(root, { practice = false } = {}) {
  const questionnaire = root.querySelector('#diagnosis-questionnaire');
  const result = root.querySelector('#diagnosis-result');
  const form = root.querySelector('#diagnosis-form');
  const answers = root.querySelector('#diagnosis-answers');
  const invitation = document.createElement('section');
  invitation.className = 'panel team-tool';
  invitation.innerHTML = '<h2>Sesión con código</h2><form><label class="field">Código del equipo' +
    '<input name="code" required maxlength="24" autocomplete="off"></label>' +
    '<button class="button" type="submit">Entrar a la sesión</button></form><p role="status"></p>';
  questionnaire.before(invitation);
  let explore;
  const joinStatus = invitation.querySelector('[role="status"]');
  let sessionCode = '';
  let participantKey = '';
  let chosenAnswers;
  let chosenStrengths;
  const selectionStatus = document.createElement('p');
  selectionStatus.setAttribute('role', 'alert');
  form.querySelector('.actions').before(selectionStatus);
  const share = document.createElement('form');
  share.hidden = true;
  share.className = 'spaced';
  share.innerHTML = '<h3>Compartir con tu coach</h3><p>Comparte tu nombre, tus cinco fortalezas y tus respuestas de frecuencia. Tus reflexiones siguen siendo privadas.</p>' +
    '<label class="field">Tu nombre<input name="name" maxlength="100" required autocomplete="name"></label>' +
    '<button type="submit" class="button primary">Enviar diagnóstico</button><p role="status"></p>';
  result.append(share);

  async function enter(raw) {
    const code = raw.replace(/[-\s]/g, '').toLowerCase();
    try {
      const session = await diagnosisRequest(accessEndpoint(code));
      sessionCode = code;
      const storageKey = 'diagnosis-participant:' + code;
      participantKey = crypto.randomUUID().replaceAll('-', '');
      try {
        participantKey = localStorage.getItem(storageKey) || participantKey;
        localStorage.setItem(storageKey, participantKey);
      } catch {}
      invitation.querySelector('form').hidden = true;
      joinStatus.textContent = 'Sesión del equipo ' + session.name;
      root.querySelector('#diagnosis-privacy').textContent = 'Tú decides si compartes tus respuestas con el coach. Tus reflexiones se quedan en esta página.';
      share.hidden = false;
    } catch (error) {
      joinStatus.textContent = error.message;
    }
  }
  invitation.querySelector('form').addEventListener('submit', event => {
    event.preventDefault();
    if (practice) { explore('questions'); return; }
    enter(new FormData(event.target).get('code'));
  });
  const invitedCode = new URLSearchParams(location.search).get('codigo');
  if (!practice && invitedCode) enter(invitedCode);

  share.addEventListener('submit', async event => {
    event.preventDefault();
    if (practice) return;
    const submit = event.submitter;
    const status = share.querySelector('[role="status"]');
    submit.disabled = true;
    try {
      await diagnosisRequest(accessEndpoint(sessionCode), { participantKey, name: new FormData(share).get('name'), answers: chosenAnswers, strengths: chosenStrengths });
      status.textContent = 'Diagnóstico compartido con tu coach.';
    } catch (error) {
      status.textContent = error.message;
      submit.disabled = false;
    }
  });

  root.querySelector('#diagnosis-questions').innerHTML = questions.map((question, index) =>
    '<fieldset class="virtue diagnosis-question"><legend>' + question + '</legend>' +
    '<div class="diagnosis-frequencies">' + frequencies.map((frequency, choice) =>
      '<label class="choice"><input type="radio" name="question-' + index + '" value="' + choice +
      '" required> ' + frequency + '</label>').join('') + '</div></fieldset>').join('');

  form.querySelector('#diagnosis-questions').insertAdjacentHTML('beforebegin', strengthChoices());
  updateStrengthChoices(form);
  form.addEventListener('change', event => {
    if (!event.target.matches('[name="strength"]')) return;
    selectionStatus.textContent = '';
    updateStrengthChoices(form);
  });

  root.querySelector('#diagnosis-reflection').innerHTML = reflections.map(question =>
    '<label class="field">' + question + '<textarea rows="2" maxlength="2000" autocomplete="off"></textarea></label>').join('');

  form.addEventListener('submit', event => {
    event.preventDefault();
    if (practice) { explore('result'); return; }
    if (!form.reportValidity()) return;
    const responses = new FormData(form);
    const selected = responses.getAll('strength').map(Number);
    if (selected.length !== strengthCount) {
      selectionStatus.textContent = 'Selecciona tus cinco fortalezas antes de continuar.';
      form.querySelector('[name="strength"]:not(:checked)').focus();
      return;
    }
    chosenStrengths = selected;
    root.querySelector('#diagnosis-chosen-strengths').innerHTML = selected.map(index => '<li>' + strengths[index] + '</li>').join('');
    chosenAnswers = questions.map((_, index) => Number(responses.get('question-' + index)));
    answers.innerHTML = answerRows(chosenAnswers);
    questionnaire.hidden = true;
    result.hidden = false;
    result.querySelector('h2').focus();
  });

  root.querySelector('#diagnosis-edit').addEventListener('click', () => {
    if (practice) { explore('questions'); return; }
    result.hidden = true;
    questionnaire.hidden = false;
    questionnaire.querySelector('h2').focus();
  });

  form.querySelector('button[type="submit"]').disabled = false;
  if (practice) {
    form.noValidate = share.noValidate = invitation.querySelector('form').noValidate = true;
    share.hidden = false;
    explore = explorerStages(root, [['access', 'Acceso'], ['questions', 'Cuestionario'], ['result', 'Resultado']], stage => {
      invitation.hidden = stage !== 'access';
      questionnaire.hidden = stage !== 'questions';
      result.hidden = stage !== 'result';
      if (stage !== 'result') return;
      const values = new FormData(form);
      root.querySelector('#diagnosis-chosen-strengths').innerHTML =
        values.getAll('strength').map(index => '<li>' + strengths[index] + '</li>').join('');
      answers.innerHTML = answerRows(questions.map((_, index) => values.get('question-' + index)));
    }, 'questions');
  }
}

export async function setupCoachDiagnosis(root) {
  let coachTeams = [];
  try {
    const res = await fetch('/api/coach-teams', { credentials: 'same-origin', headers: { 'X-Coach-Mode': '1' } });
    if (res.ok) coachTeams = (await res.json()).teams || [];
  } catch {}
  const teamSelect = coachTeams.length
    ? '<label class="field">Vincular a un equipo de trabajo (opcional)<select name="teamId"><option value="">Sin vincular por ahora</option>' +
      coachTeams.map(t => '<option value="' + escapeHtml(t.id) + '" data-name="' + escapeHtml(t.name) + '">' + escapeHtml(t.name) + '</option>').join('') +
      '</select></label>'
    : '';
  root.innerHTML = '<h2>Diagnóstico individual</h2>' + coachTabs('Opciones de Diagnóstico individual',
    [['crear', 'Crear sesión'], ['en-vivo', 'Sesiones en vivo'], ['resultados', 'Resultados por equipo']]) +
    '<section class="panel" id="crear"><h3>Crear sesión</h3><form>' + teamSelect + '<label class="field">Nombre del equipo' +
    '<input name="team" required maxlength="100"></label><button class="button primary" type="submit">Generar código y enlace</button></form>' +
    '<p role="status"></p><section class="spaced" id="diagnosis-created" aria-labelledby="diagnosis-invite-title" hidden>' +
    '<h4 id="diagnosis-invite-title">Acceso para participantes</h4><div class="invite-code-block"><strong>Código del equipo</strong>' +
    '<output id="diagnosis-code"></output></div><label class="field">Enlace directo<input id="diagnosis-link" readonly></label>' +
    '<button class="button" type="button" data-copy-code>Copiar enlace</button><p role="status"></p></section>' +
    '</section><section class="panel stacked" id="en-vivo"><h3>Sesiones en vivo</h3>' +
    '<p class="score-state" id="diagnosis-live-status" role="status"></p><div></div></section>' +
    '<section class="panel stacked" id="resultados"><h3>Resultados por equipo</h3><div></div></section>';
  setupCoachTabs(root, location.hash.slice(1));
  const live = root.querySelector('#en-vivo > div');
  const results = root.querySelector('#resultados > div');
  const status = root.querySelector('#crear [role="status"]');
  const liveStatus = root.querySelector('#diagnosis-live-status');
  const invitation = root.querySelector('#diagnosis-created');
  const inviteLink = invitation.querySelector('#diagnosis-link');
  const copyStatus = invitation.querySelector('[role="status"]');
  let createdSessionId = '';
  let lastData = '';
  let refreshSequence = 0;
  let deleting = false;
  async function refresh() {
    const sequence = ++refreshSequence;
    const data = await diagnosisRequest(diagnosisEndpoint);
    if (sequence !== refreshSequence) return;
    const signature = JSON.stringify(data);
    if (lastData === signature) return;
    lastData = signature;
    if (createdSessionId && !data.sessions.some(session => session.id === createdSessionId)) {
      createdSessionId = '';
      invitation.hidden = true;
      status.textContent = '';
    }
    const bySession = new Map();
    for (const row of data.responses) {
      if (!bySession.has(row.sessionId)) bySession.set(row.sessionId, []);
      bySession.get(row.sessionId).push(row);
    }
    const expanded = new Set([...results.querySelectorAll('details[open]')].map(el => el.dataset.result));
    live.innerHTML = data.sessions.length ? '<ul class="session-list">' + data.sessions.map(session =>
      '<li><a href="' + diagnosisLink(session.code) + '"><strong>' +
      escapeHtml(session.name) + '</strong><span>' + formatCode(session.code) + ' · ' +
      (bySession.get(session.id)?.length || 0) + ' recibidos</span></a>' +
      '<div class="actions"><button type="button" class="button" data-copy-code="' + session.code + '">Copiar enlace</button>' +
      '<button type="button" class="button diagnosis-delete" data-delete-diagnosis="' + session.id + '" data-team="' +
      escapeHtml(session.name) + '" aria-label="Eliminar sesión de ' + escapeHtml(session.name) + '">Eliminar sesión</button></div></li>').join('') +
      '</ul>' : '<p>Aún no hay sesiones.</p>';
    const teams = new Map();
    for (const session of data.sessions.filter(item => bySession.has(item.id)).sort((a, b) => a.name.localeCompare(b.name, 'es'))) {
      if (!teams.has(session.name)) teams.set(session.name, []);
      teams.get(session.name).push(session);
    }
    results.innerHTML = [...teams].map(([name, sessions]) => '<details class="team-result" data-result="' + escapeHtml(name) + '"' +
      (expanded.has(name) ? ' open' : '') + '><summary>' + escapeHtml(name) + '</summary>' +
      sessions.map(session => '<div class="team-round"><h4>Sesión ' + formatCode(session.code) + '</h4>' +
        bySession.get(session.id).map((row, index) => {
          const rowId = session.id + '-' + row.submittedAt + '-' + index;
          return '<details data-result="' + rowId + '"' + (expanded.has(rowId) ? ' open' : '') + '><summary>' + escapeHtml(row.name) +
            '</summary><h5>Fortalezas de carácter</h5>' +
            (row.strengths?.length ? '<ul>' + row.strengths.map(index => '<li>' + escapeHtml(strengths[index]) + '</li>').join('') + '</ul>' :
              '<p>Sin fortalezas registradas.</p>') +
            '<table class="rating-table"><tbody>' + answerRows(row.answers) + '</tbody></table></details>';
        }).join('') + '</div>').join('') + '</details>').join('') || '<p>Aún no hay resultados por equipo.</p>';
  }

  const formEl = root.querySelector('form');
  formEl.elements.teamId?.addEventListener('change', event => {
    const opt = event.target.selectedOptions[0];
    if (opt?.dataset.name) formEl.elements.team.value = opt.dataset.name;
  });
  formEl.addEventListener('submit', async event => {
    event.preventDefault();
    const submit = event.submitter;
    submit.disabled = true;
    const formData = new FormData(event.target);
    const name = formData.get('team').trim();
    const teamId = formData.get('teamId') || '';
    try {
      const session = await diagnosisRequest(diagnosisEndpoint, { name, ...(teamId ? { teamId } : {}) });
      createdSessionId = session.id;
      invitation.querySelector('#diagnosis-code').textContent = formatCode(session.code);
      inviteLink.value = new URL(diagnosisLink(session.code), location.origin).href;
      invitation.querySelector('[data-copy-code]').dataset.copyCode = session.code;
      copyStatus.textContent = '';
      invitation.hidden = false;
      status.textContent = 'Sesión de «' + name + '» creada.';
      event.target.reset();
      await refresh().catch(() => {});
    } catch (error) {
      status.textContent = error.message;
    } finally {
      submit.disabled = false;
    }
  });

  root.addEventListener('click', async event => {
    const remove = event.target.closest('[data-delete-diagnosis]');
    if (remove) {
      if (deleting) return;
      const { team, deleteDiagnosis } = remove.dataset;
      if (!window.confirm('¿Eliminar definitivamente la sesión de «' + team +
        '»? Se borrarán las respuestas recibidas y el código dejará de funcionar.')) return;
      deleting = true;
      remove.disabled = true;
      ++refreshSequence;
      liveStatus.textContent = 'Eliminando la sesión…';
      try {
        await diagnosisRequest(diagnosisEndpoint + '?sesion=' + encodeURIComponent(deleteDiagnosis), null, 'DELETE');
        liveStatus.textContent = 'Sesión de «' + team + '» eliminada.';
        root.querySelector('[data-coach-tab="en-vivo"][aria-current]')?.focus();
        await refresh().catch(() => {
          liveStatus.textContent = 'La sesión se eliminó. La lista se actualizará al volver a conectarse.';
        });
      } catch (error) {
        liveStatus.textContent = error.status ? error.message : 'No pudimos confirmar el borrado. Revisa la lista antes de volver a intentarlo.';
      } finally {
        deleting = false;
        remove.disabled = false;
      }
      return;
    }
    const button = event.target.closest('[data-copy-code]');
    if (!button) return;
    const code = button.dataset.copyCode;
    const fromInvitation = invitation.contains(button);
    try {
      await navigator.clipboard.writeText(new URL(diagnosisLink(code), location.origin).href);
      if (fromInvitation) copyStatus.textContent = 'Enlace copiado.';
      else button.textContent = 'Enlace copiado';
    } catch {
      if (fromInvitation) {
        inviteLink.focus();
        inviteLink.select();
        copyStatus.textContent = 'Copia el enlace seleccionado.';
      } else button.textContent = 'Código ' + formatCode(code);
    }
  });

  await refresh();
  setInterval(() => {
    if (!document.hidden && !deleting) refresh().catch(error => { status.textContent = error.message; });
  }, 5000);
}
