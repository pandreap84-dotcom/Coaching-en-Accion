import { explorerStages } from './explorador.js';
import { coachTabs, setupCoachTabs } from './coach-tabs.js';

const coachUrl = '/coach?adn=';
const teamUrl = '/coaching-de-equipos';
const phaseNames = { collect: 'Registro de fortalezas', play: 'Juego', reveal: 'Resultados' };
const returnLink = url => '<p><a href="' + url + '">Volver</a></p>';

export async function setupAdn({ app, coach, id, strengths, html, field, notify, coachGate, request, navigation = '', practice = false }) {
  const invitation = new URLSearchParams(location.hash.slice(1));
  const teamKey = invitation.get('equipo') || '';
  let participantKey = invitation.get('clave') || '';
  if (!coach && id && teamKey) {
    const storageKey = 'adn-participant:' + id;
    participantKey = crypto.randomUUID().replaceAll('-', '');
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored) participantKey = stored;
      else localStorage.setItem(storageKey, participantKey);
    } catch {}
  }
  const endpoint = '/api/adn' + (id ? '/' + encodeURIComponent(id) : '');
  let lastView = '';
  let pending = false;
  let reading = false;
  let coachStage = null;
  let teams = [];
  if (coach && !id) {
    try {
      const res = await fetch('/api/coach-teams', { credentials: 'same-origin', headers: { 'X-Coach-Mode': '1' } });
      if (res.ok) teams = (await res.json()).teams || [];
    } catch {}
  }

  function render(content) {
    app.innerHTML = content;
    app.setAttribute('aria-busy', 'false');
  }

  if (!coach && !id && !practice) {
    render('<section class="panel"><h2>Reconoce las fortalezas del equipo</h2>' +
      '<p>Abre el enlace del equipo o ingresa el código que te compartió tu coach.</p>' +
      '<form><label class="field">Código del equipo<input required name="code" maxlength="40" autocomplete="off"></label>' +
      '<button class="button primary" type="submit">Ingresar con código</button><p role="status"></p></form>' +
      returnLink(teamUrl) + '</section>');
    const form = app.querySelector('form');
    const status = form.querySelector('[role="status"]');
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const code = form.elements.code.value.replace(/[-\s]/g, '').toLowerCase();
      const control = form.querySelector('button');
      control.disabled = true;
      try {
        const response = await fetch('/api/adn-access', { method: 'POST',
          headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }) });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error);
        const link = new URL(teamUrl, location.origin);
        link.searchParams.set('adn', data.id);
        link.hash = new URLSearchParams({ equipo: code }).toString();
        location.assign(link);
      } catch (error) {
        status.textContent = error.message || 'No se pudo abrir la actividad.';
        control.disabled = false;
      }
    });
    return;
  }

  let explore;
  let practiceName = '';
  let practiceStrengths = [];
  async function call(suffix = '', method = 'GET', payload) {
    const headers = coach ? { 'X-Coach-Mode': '1' } : { 'X-Participant-Key': participantKey };
    if (!coach && teamKey) headers['X-Team-Key'] = teamKey;
    if (payload) headers['Content-Type'] = 'application/json';
    const response = await fetch(endpoint + suffix, { method, headers, body: payload ? JSON.stringify(payload) : undefined });
    const data = await response.json();
    if (!response.ok) {
      const error = new Error(data.error || 'No se pudo abrir la actividad.');
      error.status = response.status;
      throw error;
    }
    return data;
  }

  function activities(games) {
    const link = game => '<li><a href="' + coachUrl + html(game.id) + '"><strong>' + html(game.name) +
      '</strong><span>' + html(phaseNames[game.phase]) + '</span></a></li>';
    const active = games.filter(game => game.phase !== 'reveal').map(link).join('');
    const ordered = [...games].filter(game => game.phase === 'reveal').sort((a, b) => a.name.localeCompare(b.name, 'es'));
    const byTeam = new Map();
    for (const game of ordered) {
      if (!byTeam.has(game.name)) byTeam.set(game.name, []);
      byTeam.get(game.name).push('<li><a href="' + coachUrl + html(game.id) + '">Ver resultados · ' + html(game.id.slice(0, 8).toUpperCase()) + '</a></li>');
    }
    const results = [...byTeam].map(([name, games]) => '<details class="team-result"><summary>' + html(name) +
      '</summary><ul class="session-list">' + games.join('') + '</ul></details>').join('');
    return '<h2>ADN del equipo</h2>' + coachTabs('Opciones de ADN del equipo',
      [['crear', 'Crear actividad'], ['en-vivo', 'Sesiones en vivo'], ['resultados', 'Resultados por equipo']]) +
      '<section class="panel" id="crear"><h3>Crear actividad</h3>' +
      '<form id="adn-create">' +
      (teams.length ? '<label class="field">Vincular a un equipo de trabajo (opcional)<select name="teamId"><option value="">Sin vincular por ahora</option>' +
        teams.map(t => '<option value="' + html(t.id) + '" data-name="' + html(t.name) + '" data-size="' + (t.members?.length || '') + '">' + html(t.name) + '</option>').join('') +
        '</select></label>' : '') +
      field('Nombre del equipo', 'name="team" required maxlength="100"') +
      field('Número de personas', 'name="count" type="number" min="2" max="50" step="1" required') +
      '<button class="button primary">Crear actividad</button></form></section><section class="panel stacked" id="en-vivo"><h3>Sesiones en vivo</h3>' +
      (active ? '<ul class="session-list">' + active + '</ul>' : '<p>Aún no hay actividades activas.</p>') +
      '</section><section class="panel stacked" id="resultados"><h3>Resultados por equipo</h3>' +
      (results || '<p>Aún no hay resultados.</p>') + '</section>';
  }

  function copyInvitation(id, key, value, label) {
    const link = new URL(teamUrl, location.origin);
    link.searchParams.set('adn', id);
    link.hash = new URLSearchParams({ [key]: value }).toString();
    return '<div class="actions"><input readonly aria-label="' + html(label) + '" value="' + html(link.href) +
      '"><button type="button" class="button" data-adn-copy>Copiar enlace</button></div>';
  }

  function coachViews({ game, invite, people, submitted, finished, total, results }) {
    const participants = people.map(person => '<li><strong>' + html(person.name) + '</strong> · ' +
      (person.submitted ? 'Fortalezas listas' : 'Pendiente') +
      (invite ? '' : copyInvitation(game.id, 'clave', person.invite, 'Enlace individual de ' + person.name)) + '</li>').join('');
    const invitation = invite ? '<p>Comparte el código o el enlace con todo el equipo.</p>' +
      '<label class="field">Código del equipo<input readonly value="' + html(invite.match(/.{1,4}/g).join('-').toUpperCase()) + '"></label>' +
      copyInvitation(game.id, 'equipo', invite, 'Enlace del equipo') :
      '<p>Comparte cada enlace únicamente con su participante.</p>';
    const advance = (label, ready) => '<div class="actions"><button type="button" class="button primary" id="adn-next"' +
      (ready ? '' : ' disabled') + '>' + label + '</button></div>';
    const gameProgress = people.length ? '<ul>' + people.map(person => '<li>' + html(person.name) + ' · ' +
      (person.finished ? 'Juego terminado' : 'Pendiente') + '</li>').join('') + '</ul>' : '';
    return '<p class="score-state" role="status">Etapa del equipo · ' + phaseNames[game.phase] + '</p>' +
      coachTabs('Etapas de ADN del equipo', Object.entries(phaseNames)) +
      '<section id="collect"><h3>Registro de fortalezas</h3>' + invitation + (participants ? '<ul>' + participants + '</ul>' : '') +
      (game.phase === 'collect' ? advance('Iniciar juego', submitted === total) : '') + '</section>' +
      '<section id="play"><h3>Juego</h3><p>El equipo relaciona cada tarjeta de fortalezas con uno de sus integrantes.</p>' +
      (game.phase === 'collect' ? '<p>El juego se habilita cuando todos registren sus fortalezas y lo inicies.</p>' : gameProgress) +
      (game.phase === 'play' ? advance('Revelar resultados', finished === total) : '') + '</section>' +
      '<section id="reveal"><h3>Resultados del equipo</h3>' +
      (results ? resultsView(results) : '<p>La clasificación y las barras de fortalezas se publican al revelar los resultados.</p>') +
      '</section><div class="actions"><button type="button" class="button" id="adn-delete">Eliminar actividad</button></div>';
  }

  function participantView({ game, me, canJoin, cards, names }) {
    if (!me && !canJoin) return '<p>El registro de esta actividad ya cerró o el equipo está completo.</p>';
    if (game.phase === 'collect' && !me?.submitted) {
      const choices = strengths.map((name, index) => '<label><input type="checkbox" name="strength" value="' +
        index + '"' + (practice && practiceStrengths.includes(index) ? ' checked' : '') + '> ' + html(name) + '</label>').join('');
      const name = me ? '' : field('Tu nombre', 'name="name" autocomplete="name" required maxlength="100"', practiceName);
      return '<form id="adn-strengths">' + name + '<fieldset class="adn-strengths"><legend>Selecciona tus cinco fortalezas</legend>' +
        choices + '</fieldset><button class="button primary">Enviar fortalezas</button></form>';
    }
    if (game.phase === 'play' && !me.finished) {
      const options = names.map(person => '<option value="' + html(person.id) + '">' + html(person.name) + '</option>').join('');
      return '<h3>¿De quién son estas fortalezas?</h3><form id="adn-guess">' + cards.map((card, index) =>
        '<div class="adn-card"><p><strong>Tarjeta ' + (index + 1) + '</strong><br>' +
        card.values.map(value => html(strengths[value])).join(' · ') +
        '</p><label class="field">Participante<select required name="' + html(card.id) +
        '"><option value="">Selecciona un nombre</option>' + options + '</select></label></div>').join('') +
        (practice && !cards.length ? '<p>Las tarjetas se muestran cuando los integrantes registran sus fortalezas.</p>' : '') +
        '<button class="button primary">Enviar respuestas</button></form>';
    }
    return game.phase === 'reveal' ? '' : '<p>¡Listo! Espera a que tu coach habilite la siguiente etapa.</p>';
  }

  function resultsView(results) {
    const counts = new Map();
    for (const person of results) {
      for (const value of person.values) counts.set(value, (counts.get(value) || 0) + 1);
    }
    if (!results.length) return '<h3>Resultados del equipo</h3><h3>ADN colectivo</h3>' +
      '<h3>Fortalezas más frecuentes</h3><p>Los resultados aparecerán al revelar el juego.</p>';
    const winners = results.filter(person => person.points === results[0].points);
    const ranking = results.map(person => '<li>' + html(person.name) + ' · ' + person.points + ' puntos</li>').join('');
    const profiles = results.map(person => '<li><strong>' + html(person.name) + '</strong><br>' +
      person.values.map(value => html(strengths[value])).join(' · ') + '</li>').join('');
    const repeated = [...counts].sort(([a, x], [b, y]) => y - x || strengths[a].localeCompare(strengths[b], 'es'))
      .map(([value, count]) => '<li><div class="frequency-label"><span>' + html(strengths[value]) + '</span><strong>' +
        count + ' de ' + results.length + '</strong></div><meter min="0" max="' + results.length + '" value="' + count +
        '" aria-label="' + html(strengths[value]) + '"></meter></li>').join('');
    return '<h3>' + (winners.length === 1 ? 'Primer lugar' : 'Empate en el primer lugar') + '</h3><p>' +
      winners.map(person => html(person.name)).join(', ') + '</p><ol>' + ranking + '</ol><h3>ADN colectivo</h3><ul>' +
      profiles + '</ul><h3>Fortalezas más frecuentes</h3><ul class="frequency-bars">' + repeated + '</ul>';
  }

  function paint(data) {
    const { game, results, submitted, finished, total } = data;
    let content = navigation + '<section class="panel"><p>Reconoce las fortalezas de tus compañeros y descubre el potencial colectivo.</p>';
    if (game) {
      content += '<h2>' + html(game.name || (practice ? phaseNames[game.phase] : '')) + '</h2><p>Fortalezas registradas: ' + submitted + ' de ' + total +
        ' · Juego finalizado: ' + finished + ' de ' + total + '</p>';
      content += coach ? coachViews(data) : participantView(data);
      if (!coach && results) content += resultsView(results);
    } else {
      if (app.querySelector('[data-coach-tabs]')) {
        const updated = document.createElement('template');
        updated.innerHTML = activities(data.games);
        for (const section of ['en-vivo', 'resultados']) {
          app.querySelector('#' + section).replaceChildren(...updated.content.querySelector('#' + section).childNodes);
        }
      } else {
        render(navigation + activities(data.games));
        setupCoachTabs(app, location.hash.slice(1));
      }
      return;
    }
    const focused = app.contains(document.activeElement) ? document.activeElement.dataset.coachTab : null;
    render(content + (practice ? '' : returnLink(coach ? (id ? coachUrl : '/coach') : teamUrl)) + '</section>');
    if (coach) setupCoachTabs(app, coachStage || game.phase);
    if (focused) app.querySelector('[data-coach-tab="' + focused + '"]')?.focus({ preventScroll: true });
  }

  async function refresh(force = false) {
    if (reading || (pending && !force)) return;
    reading = true;
    try {
      const data = await call();
      const signature = JSON.stringify(coach || data.results ? data : [data.game.phase, data.me, data.canJoin]);
      if (pending && !force) return;
      if (force || signature !== lastView) {
        lastView = signature;
        paint(data);
      }
    } catch (error) {
      if (error.status === 401 && coach) {
        let needsSetup = false;
        try { ({ needsSetup } = await request('/coach-auth')); } catch {}
        if (lastView !== 'login') render(coachGate(error, needsSetup));
        lastView = 'login';
      } else if (!lastView || error.status === 403 || error.status === 404) {
        lastView = '';
        render('<section class="panel"><p>' + html(error.message) + '</p>' + returnLink(coach ? coachUrl : teamUrl) + '</section>');
      } else {
        notify(error.message, true);
      }
    } finally {
      reading = false;
    }
  }

  async function save(operation, button) {
    if (pending || reading) return;
    pending = true;
    if (button) button.disabled = true;
    try {
      await operation();
    } catch (error) {
      if (error.status === 409) await refresh(true);
      notify(error.message, true);
    } finally {
      pending = false;
      if (button) button.disabled = false;
    }
  }

  app.addEventListener('change', event => {
    if (event.target.matches('#adn-create select[name="teamId"]')) {
      const form = event.target.form;
      const opt = event.target.selectedOptions[0];
      if (opt?.dataset.name) form.elements.team.value = opt.dataset.name;
      if (opt?.dataset.size && Number(opt.dataset.size) >= 2) form.elements.count.value = opt.dataset.size;
    }
  });

  app.addEventListener('submit', event => {
    const form = event.target;
    if (!['adn-create', 'adn-strengths', 'adn-guess'].includes(form.id)) return;
    event.preventDefault();
    if (practice) { explore(form.id === 'adn-strengths' ? 'play' : 'reveal'); return; }
    save(async () => {
      const data = new FormData(form);
      if (form.id === 'adn-create') {
        const teamId = data.get('teamId') || '';
        const created = await call('', 'POST', { name: data.get('team'), count: Number(data.get('count')), ...(teamId ? { teamId } : {}) });
        location.assign(coachUrl + created.id);
        return;
      }
      if (form.id === 'adn-strengths') {
        const values = data.getAll('strength').map(Number);
        await call('/strengths', 'POST', { name: data.get('name'), values });
      } else {
        await call('/guess', 'POST', { values: Object.fromEntries(data) });
      }
      notify('Guardado.');
      await refresh(true);
    }, event.submitter);
  });

  app.addEventListener('click', async event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (id && button.matches('[data-coach-tab]')) {
      coachStage = button.dataset.coachTab;
    } else if (button.matches('[data-adn-copy]')) {
      const input = button.previousElementSibling;
      try {
        await navigator.clipboard.writeText(input.value);
        notify('Enlace copiado.');
      } catch {
        input.select();
        notify('Copia el enlace seleccionado.');
      }
    } else if (button.id === 'adn-next') {
      save(async () => {
        await call('/advance', 'POST', {});
        coachStage = null;
        await refresh(true);
      }, button);
    } else if (button.id === 'adn-delete' && confirm('¿Eliminar esta actividad y sus resultados?')) {
      save(async () => {
        await call('', 'DELETE');
        location.assign(coachUrl);
      }, button);
    }
  });

  if (practice) {
    explore = explorerStages(app, Object.entries(phaseNames), phase => {
      const form = app.querySelector('#adn-strengths');
      if (form) {
        const fields = new FormData(form);
        practiceName = fields.get('name');
        practiceStrengths = fields.getAll('strength').map(Number);
      }
      paint({
        game: { name: '', phase }, canJoin: true,
        me: phase === 'play' ? { finished: false } : null, cards: [], names: [],
        submitted: 0, finished: 0, total: 0, results: phase === 'reveal' ? [] : undefined,
      });
      app.querySelectorAll('form').forEach(form => { form.noValidate = true; });
    });
    return;
  }
  await refresh(true);
  if (coach || id) setInterval(() => {
    if (!document.hidden) refresh();
  }, 2500);
}
