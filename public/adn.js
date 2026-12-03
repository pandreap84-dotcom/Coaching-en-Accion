const coachUrl = '/coach?adn=';
const teamUrl = '/coaching-de-equipos';
const phaseNames = { collect: 'Registro de fortalezas', play: 'Juego', reveal: 'Resultados' };
const returnLink = url => '<p><a href="' + url + '">Volver</a></p>';

export async function setupAdn({ app, coach, id, strengths, html, field, notify, coachGate, request }) {
  const invite = new URLSearchParams(location.hash.slice(1)).get('clave') || '';
  const endpoint = '/api/adn' + (id ? '/' + encodeURIComponent(id) : '');
  let lastView = '';
  let pending = false;
  let reading = false;

  function render(content) {
    app.innerHTML = content;
    app.setAttribute('aria-busy', 'false');
  }

  if (!coach && !id) {
    render('<section class="panel"><h2>Reconoce las fortalezas del equipo</h2>' +
      '<p>Abre la invitación individual que te comparte tu coach para participar.</p>' +
      '<a class="button primary" href="' + coachUrl + '">Crear actividad en el panel del coach</a>' +
      returnLink(teamUrl) + '</section>');
    return;
  }

  async function call(suffix = '', method = 'GET', payload) {
    const headers = coach ? { 'X-Coach-Mode': '1' } : { 'X-Participant-Key': invite };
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
    const rows = games.map(game => '<li><a href="' + coachUrl + html(game.id) + '">' + html(game.name) +
      '</a> · ' + html(phaseNames[game.phase]) + '</li>').join('');
    return '<form id="adn-create">' + field('Nombre del equipo', 'name="team" required maxlength="100"') +
      '<label class="field">Participantes (uno por línea)<textarea name="names" required rows="6" maxlength="5050"></textarea></label>' +
      '<button class="button primary">Crear actividad</button></form><h3>Actividades</h3>' +
      (rows ? '<ul>' + rows + '</ul>' : '<p>Aún no hay actividades.</p>');
  }

  function controls({ game, people, submitted, finished, total }) {
    const invitations = people.map(person => {
      const link = new URL(teamUrl, location.origin);
      link.searchParams.set('adn', game.id);
      link.hash = new URLSearchParams({ clave: person.invite }).toString();
      const label = 'Enlace individual de ' + html(person.name);
      return '<li><strong>' + html(person.name) + '</strong> · ' +
        (person.finished ? 'Juego terminado' : person.submitted ? 'Fortalezas listas' : 'Pendiente') +
        '<div class="actions"><input readonly aria-label="' + label + '" value="' + html(link.href) +
        '"><button type="button" class="button" data-adn-copy>Copiar enlace</button></div></li>';
    }).join('');
    const ready = (game.phase === 'collect' ? submitted : finished) === total;
    const advance = game.phase === 'reveal' ? '' : '<button type="button" class="button primary" id="adn-next"' +
      (ready ? '' : ' disabled') + '>' + (game.phase === 'collect' ? 'Iniciar juego' : 'Revelar resultados') + '</button>';
    return '<p>Comparte cada enlace únicamente con su participante.</p><ul>' + invitations + '</ul>' +
      '<div class="actions">' + advance + '<button type="button" class="button" id="adn-delete">Eliminar actividad</button></div>';
  }

  function participantView({ game, me, cards, names }) {
    if (game.phase === 'collect' && !me.submitted) {
      const choices = strengths.map((name, index) => '<label><input type="checkbox" name="strength" value="' +
        index + '"> ' + html(name) + '</label>').join('');
      return '<form id="adn-strengths"><fieldset class="adn-strengths"><legend>Selecciona tus cinco fortalezas</legend>' +
        choices + '</fieldset><button class="button primary">Enviar fortalezas</button></form>';
    }
    if (game.phase === 'play' && !me.finished) {
      const options = names.map(person => '<option value="' + html(person.id) + '">' + html(person.name) + '</option>').join('');
      return '<h3>¿De quién son estas fortalezas?</h3><form id="adn-guess">' + cards.map((card, index) =>
        '<div class="adn-card"><p><strong>Tarjeta ' + (index + 1) + '</strong><br>' +
        card.values.map(value => html(strengths[value])).join(' · ') +
        '</p><label class="field">Participante<select required name="' + html(card.id) +
        '"><option value="">Selecciona un nombre</option>' + options + '</select></label></div>').join('') +
        '<button class="button primary">Enviar respuestas</button></form>';
    }
    return game.phase === 'reveal' ? '' : '<p>¡Listo! Espera a que tu coach habilite la siguiente etapa.</p>';
  }

  function resultsView(results) {
    const counts = new Map();
    for (const person of results) {
      for (const value of person.values) counts.set(value, (counts.get(value) || 0) + 1);
    }
    const winners = results.filter(person => person.points === results[0].points);
    const ranking = results.map(person => '<li>' + html(person.name) + ' · ' + person.points + ' puntos</li>').join('');
    const profiles = results.map(person => '<li><strong>' + html(person.name) + '</strong><br>' +
      person.values.map(value => html(strengths[value])).join(' · ') + '</li>').join('');
    const repeated = [...counts].sort(([a, x], [b, y]) => y - x || a - b)
      .map(([value, count]) => '<li>' + html(strengths[value]) + ' · ' + count + '</li>').join('');
    return '<h3>' + (winners.length === 1 ? 'Primer lugar' : 'Empate en el primer lugar') + '</h3><p>' +
      winners.map(person => html(person.name)).join(', ') + '</p><ol>' + ranking + '</ol><h3>ADN colectivo</h3><ul>' +
      profiles + '</ul><h3>Fortalezas más frecuentes</h3><ol>' + repeated + '</ol>';
  }

  function paint(data) {
    const { game, results, submitted, finished, total } = data;
    let content = '<section class="panel"><p>Reconoce las fortalezas de tus compañeros y descubre el potencial colectivo.</p>';
    if (game) {
      content += '<h2>' + html(game.name) + '</h2><p>Fortalezas registradas: ' + submitted + ' de ' + total +
        ' · Juego finalizado: ' + finished + ' de ' + total + '</p>';
      content += coach ? controls(data) : participantView(data);
      if (results) content += resultsView(results);
    } else {
      content += activities(data.games);
    }
    render(content + returnLink(coach ? (id ? coachUrl : '/coach') : teamUrl) + '</section>');
  }

  async function refresh(force = false) {
    if (reading || (pending && !force)) return;
    reading = true;
    try {
      const data = await call();
      const signature = JSON.stringify(coach || data.game.phase === 'reveal' ? data : [data.game.phase, data.me]);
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

  app.addEventListener('submit', event => {
    const form = event.target;
    if (!['adn-create', 'adn-strengths', 'adn-guess'].includes(form.id)) return;
    event.preventDefault();
    save(async () => {
      const data = new FormData(form);
      if (form.id === 'adn-create') {
        const names = data.get('names').split(/\r?\n/).map(name => name.trim()).filter(Boolean);
        const created = await call('', 'POST', { name: data.get('team'), names });
        location.assign(coachUrl + created.id);
        return;
      }
      if (form.id === 'adn-strengths') {
        await call('/strengths', 'POST', { values: data.getAll('strength').map(Number) });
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
    if (button.matches('[data-adn-copy]')) {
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
        await refresh(true);
      }, button);
    } else if (button.id === 'adn-delete' && confirm('¿Eliminar esta actividad y sus resultados?')) {
      save(async () => {
        await call('', 'DELETE');
        location.assign(coachUrl);
      }, button);
    }
  });

  await refresh(true);
  if (id) setInterval(refresh, 2500);
}
