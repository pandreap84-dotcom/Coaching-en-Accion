import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { api } from './api.js';
import { catalogPaths, readSiteHtml, searchFiles } from './site-html.js';

const dataDir = new URL('./data/', import.meta.url);
await mkdir(dataDir, { recursive: true });
// node:sqlite espera una ruta de archivo (cadena), no un objeto URL.
const storage = new DatabaseSync(fileURLToPath(new URL('sesiones.sqlite', dataDir)));
storage.exec(await readFile(new URL('./drizzle/0000_initial.sql', import.meta.url), 'utf8'));
if (!storage.prepare('PRAGMA table_info(sessions)').all().some(column => column.name === 'coach_owned')) {
  storage.exec(await readFile(new URL('./drizzle/0001_coach_owner.sql', import.meta.url), 'utf8'));
}
storage.exec(await readFile(new URL('./drizzle/0002_team_room.sql', import.meta.url), 'utf8'));
if (!storage.prepare('PRAGMA table_info(sessions)').all().some(column => column.name === 'archived_at')) {
  storage.exec(await readFile(new URL('./drizzle/0003_coach_login.sql', import.meta.url), 'utf8'));
}
storage.exec(await readFile(new URL('./drizzle/0004_response_inbox.sql', import.meta.url), 'utf8'));
storage.exec(await readFile(new URL('./drizzle/0005_sequential_workflow.sql', import.meta.url), 'utf8'));
if (!storage.prepare('PRAGMA table_info(sessions)').all().some(column => column.name === 'expected_count')) {
  storage.exec(await readFile(new URL('./drizzle/0006_shared_wheel.sql', import.meta.url), 'utf8'));
}
if (!storage.prepare('PRAGMA table_info(sessions)').all().some(column => column.name === 'group_deleted_at')) {
  storage.exec(await readFile(new URL('./drizzle/0007_group_result_deletion.sql', import.meta.url), 'utf8'));
}
storage.exec(await readFile(new URL('./drizzle/0008_disc_submissions.sql', import.meta.url), 'utf8'));
storage.exec(await readFile(new URL('./drizzle/0009_disc_invitations.sql', import.meta.url), 'utf8'));
if (!storage.prepare('PRAGMA table_info(disc_invitations)').all().some(column => column.name === 'result_deleted_at')) {
  storage.exec(await readFile(new URL('./drizzle/0010_disc_result_deletion.sql', import.meta.url), 'utf8'));
}
storage.exec(await readFile(new URL('./drizzle/0011_team_dna.sql', import.meta.url), 'utf8'));
if (!storage.prepare('PRAGMA table_info(adn_games)').all().some(column => column.name === 'team_size')) {
  storage.exec(await readFile(new URL('./drizzle/0012_shared_team_dna.sql', import.meta.url), 'utf8'));
}
storage.exec(await readFile(new URL('./drizzle/0013_tool_sessions.sql', import.meta.url), 'utf8'));
storage.exec(await readFile(new URL('./drizzle/0014_team_challenges.sql', import.meta.url), 'utf8'));
if (!storage.prepare('PRAGMA table_info(team_challenges)').all().some(column => column.name === 'round')) {
  storage.exec(await readFile(new URL('./drizzle/0015_team_challenge_rounds.sql', import.meta.url), 'utf8'));
}
if (!storage.prepare('PRAGMA table_info(team_challenges)').all().some(column => column.name === 'access_code')) {
  storage.exec('BEGIN');
  try {
    storage.exec(await readFile(new URL('./drizzle/0016_retos_invitations.sql', import.meta.url), 'utf8'));
    storage.exec('COMMIT');
  } catch (error) {
    storage.exec('ROLLBACK');
    throw error;
  }
}
if (!storage.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'retos_roster'").get()) {
  storage.exec('BEGIN');
  try {
    storage.exec(await readFile(new URL('./drizzle/0017_retos_access_and_audio.sql', import.meta.url), 'utf8'));
    storage.exec('COMMIT');
  } catch (error) {
    storage.exec('ROLLBACK');
    throw error;
  }
}
if (!storage.prepare('PRAGMA table_info(team_challenges)').all().some(column => column.name === 'matrix')) {
  storage.exec('BEGIN');
  try {
    storage.exec(await readFile(new URL('./drizzle/0018_diagnosis_strengths_and_retos_matrix.sql', import.meta.url), 'utf8'));
    storage.exec('COMMIT');
  } catch (error) {
    storage.exec('ROLLBACK');
    throw error;
  }
}
if (!storage.prepare('PRAGMA table_info(team_challenges)').all().some(column => column.name === 'focus_member_key')) {
  storage.exec(await readFile(new URL('./drizzle/0019_retos_focus_member.sql', import.meta.url), 'utf8'));
}
if (!storage.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'room_strength_profiles'").get()) {
  storage.exec('BEGIN');
  try {
    storage.exec(await readFile(new URL('./drizzle/0020_room_strength_profiles.sql', import.meta.url), 'utf8'));
    storage.exec('COMMIT');
  } catch (error) {
    storage.exec('ROLLBACK');
    throw error;
  }
}
if (!storage.prepare('PRAGMA table_info(team_challenges)').all().some(column => column.name === 'work_member_key')) {
  storage.exec('BEGIN');
  try {
    storage.exec(await readFile(new URL('./drizzle/0021_retos_work_recorder.sql', import.meta.url), 'utf8'));
    storage.exec('COMMIT');
  } catch (error) {
    storage.exec('ROLLBACK');
    throw error;
  }
}
storage.exec(await readFile(new URL('./drizzle/0022_life_tree.sql', import.meta.url), 'utf8'));
if (!storage.prepare('PRAGMA table_info(life_tree_sessions)').all().some(column => column.name === 'participant_key')) {
  storage.exec('BEGIN');
  try {
    storage.exec(await readFile(new URL('./drizzle/0023_life_tree_progress.sql', import.meta.url), 'utf8'));
    storage.exec('COMMIT');
  } catch (error) {
    storage.exec('ROLLBACK');
    throw error;
  }
}
storage.exec(await readFile(new URL('./drizzle/0024_life_wheel.sql', import.meta.url), 'utf8'));
storage.exec(await readFile(new URL('./drizzle/0025_life_dafo.sql', import.meta.url), 'utf8'));
storage.exec(await readFile(new URL('./drizzle/0026_executive_sessions.sql', import.meta.url), 'utf8'));
storage.exec(await readFile(new URL('./drizzle/0027_life_intake.sql', import.meta.url), 'utf8'));
const migrationTable = name => storage.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(name);
const runMigration = async file => {
  storage.exec('BEGIN');
  try {
    storage.exec(await readFile(new URL('./drizzle/' + file, import.meta.url), 'utf8'));
    storage.exec('COMMIT');
  } catch (error) {
    storage.exec('ROLLBACK');
    throw error;
  }
};
if (!migrationTable('reinvencion_rounds')) await runMigration('0028_reinvencion.sql');
if (!migrationTable('selection_processes')) await runMigration('0029_selection.sql');
if (!migrationTable('life_goal_processes')) await runMigration('0030_life_goals.sql');
if (!migrationTable('coach_archive_documents')) await runMigration('0031_coach_archive.sql');
if (!migrationTable('logros_sessions')) await runMigration('0032_logros.sql');
if (!migrationTable('coaching_teams')) await runMigration('0033_teams_and_logros_v120.sql');
if (!migrationTable('coaching_processes')) await runMigration('0034_procesos_folios.sql');
if (!migrationTable('life_intake_signatures')) await runMigration('0035_life_intake_signature.sql');
if (!migrationTable('album_suenos_albums')) await runMigration('0036_album_suenos.sql');
if (!migrationTable('album_suenos_sessions')) await runMigration('0037_album_suenos_sessions.sql');
if (!storage.prepare('PRAGMA table_info(coaching_teams)').all().some(column => column.name === 'nit')) {
  await runMigration('0038_coaching_teams_nit.sql');
}
storage.exec('PRAGMA foreign_keys = ON;');
const db = {
  run: (sql, ...args) => storage.prepare(sql).run(...args),
  first: (sql, ...args) => storage.prepare(sql).get(...args),
  all: (sql, ...args) => storage.prepare(sql).all(...args),
  batch(statements) {
    storage.exec('BEGIN');
    try {
      const results = statements.map(([sql, ...args]) => storage.prepare(sql).run(...args));
      storage.exec('COMMIT');
      return results;
    } catch (error) {
      storage.exec('ROLLBACK');
      throw error;
    }
  },
};

const types = { '/': ['portada.html', 'text/html; charset=utf-8'],
  '/herramientas': ['index.html', 'text/html; charset=utf-8'], '/style.css': ['style.css', 'text/css; charset=utf-8'],
  '/coach-tabs.js': ['coach-tabs.js', 'text/javascript; charset=utf-8'],
  '/coach-archive.js': ['coach-archive.js', 'text/javascript; charset=utf-8'],
  '/app.js': ['app.js', 'text/javascript; charset=utf-8'], '/consejo.webp': ['consejo.webp', 'image/webp'],
  '/coach': ['index.html', 'text/html; charset=utf-8'], '/coach/': ['index.html', 'text/html; charset=utf-8'] };
types['/herramientas/'] = types['/herramientas'];
types['/acceso-a-sesiones'] = ['acceso-a-sesiones.html', 'text/html; charset=utf-8'];
types['/acceso-a-sesiones/'] = types['/acceso-a-sesiones'];
types['/acceso-a-sesiones.js'] = ['acceso-a-sesiones.js', 'text/javascript; charset=utf-8'];
types['/coaching-theme.css'] = ['coaching-theme.css', 'text/css; charset=utf-8'];
types['/portada-floral.webp'] = ['portada-floral.webp', 'image/webp'];
types['/disc-model.js'] = ['disc-model.js', 'text/javascript; charset=utf-8'];
types['/strengths.js'] = ['strengths.js', 'text/javascript; charset=utf-8'];
types['/adn.js'] = ['adn.js', 'text/javascript; charset=utf-8'];
types['/disc.js'] = ['disc.js', 'text/javascript; charset=utf-8'];
types['/diagnostico-individual.js'] = ['diagnostico-individual.js', 'text/javascript; charset=utf-8'];
types['/retos.js'] = ['retos.js', 'text/javascript; charset=utf-8'];
types['/informe.js'] = ['informe.js', 'text/javascript; charset=utf-8'];
types['/jspdf.js'] = ['../node_modules/jspdf/dist/jspdf.umd.min.js', 'text/javascript; charset=utf-8'];
types['/arbol-de-la-vida'] = ['arbol.html', 'text/html; charset=utf-8'];
types['/arbol-de-la-vida/'] = types['/arbol-de-la-vida'];
types['/comunicacion-ejecutiva'] = ['comunicacion-ejecutiva.html', 'text/html; charset=utf-8'];
types['/comunicacion-ejecutiva/'] = types['/comunicacion-ejecutiva'];
types['/comunicacion-ejecutiva.css'] = ['comunicacion-ejecutiva.css', 'text/css; charset=utf-8'];
types['/sesion-ejecutiva'] = ['sesion-ejecutiva.html', 'text/html; charset=utf-8'];
types['/sesion-ejecutiva/'] = types['/sesion-ejecutiva'];
types['/sesion-ejecutiva.css'] = ['sesion-ejecutiva.css', 'text/css; charset=utf-8'];
types['/dafo-vida.css'] = ['dafo-vida.css', 'text/css; charset=utf-8'];
types['/ingreso-coaching-vida'] = ['vida-ingreso.html', 'text/html; charset=utf-8'];
types['/ingreso-coaching-vida/'] = types['/ingreso-coaching-vida'];
types['/vida-ingreso.css'] = ['vida-ingreso.css', 'text/css; charset=utf-8'];
types['/reinvencion.css'] = ['reinvencion.css', 'text/css; charset=utf-8'];
types['/logros.css'] = ['logros.css', 'text/css; charset=utf-8'];
types['/procesos.css'] = ['procesos.css', 'text/css; charset=utf-8'];
types['/seleccion.css'] = ['seleccion.css', 'text/css; charset=utf-8'];
types['/vida-metas.css'] = ['vida-metas.css', 'text/css; charset=utf-8'];
types['/seleccion-disc'] = ['seleccion-disc.html', 'text/html; charset=utf-8'];
types['/seleccion-disc/'] = types['/seleccion-disc'];
types['/arbol.css'] = ['arbol.css', 'text/css; charset=utf-8'];
types['/album-de-los-suenos'] = ['album-suenos.html', 'text/html; charset=utf-8'];
types['/album-de-los-suenos/'] = types['/album-de-los-suenos'];
types['/album-suenos.js'] = ['album-suenos.js', 'text/javascript; charset=utf-8'];
types['/album-suenos-photos.js'] = ['album-suenos-photos.js', 'text/javascript; charset=utf-8'];
types['/album-suenos-editor.js'] = ['album-suenos-editor.js', 'text/javascript; charset=utf-8'];
types['/album-suenos-coach.js'] = ['album-suenos-coach.js', 'text/javascript; charset=utf-8'];
types['/album-suenos-pdf.js'] = ['album-suenos-pdf.js', 'text/javascript; charset=utf-8'];
types['/album-suenos.css'] = ['album-suenos.css', 'text/css; charset=utf-8'];
types['/album-suenos-coach.css'] = ['album-suenos-coach.css', 'text/css; charset=utf-8'];
for (const file of ['coaching-ui', 'procesos-coach', 'vida-ingreso', 'vida-ingreso-entry', 'vida-ingreso-model', 'vida-ingreso-pdf', 'firma-pad', 'explorador', 'rueda-vida', 'vida-panel', 'dafo-vida', 'arbol', 'arbol-model', 'arbol-ilustracion', 'arbol-pdf', 'arbol-coach', 'sesion-ejecutiva', 'comunicacion-ejecutiva', 'sesion-individual', 'reinvencion', 'reinvencion-contenido', 'logros', 'logros-model', 'equipos-coach', 'seleccion', 'vida-metas', 'seleccion-candidato']) {
  types['/' + file + '.js'] = [file + '.js', 'text/javascript; charset=utf-8'];
}
const toolRoutes = ['/rueda-de-la-vida', '/rueda-de-la-vida/', '/dafo-de-la-vida', '/dafo-de-la-vida/', '/test-disc', '/test-disc/', '/rueda-de-equipos', '/rueda-de-equipos/', '/retos-del-equipo', '/retos-del-equipo/', '/reinvencion-del-equipo', '/reinvencion-del-equipo/', '/logros-del-equipo', '/logros-del-equipo/', '/diagnostico-individual', '/diagnostico-individual/'];
const { values: flags } = parseArgs({ options: { host: { type: 'string' }, port: { type: 'string' }, strictPort: { type: 'boolean' } } });
const port = Number(flags.port || process.env.PORT || 3000);
createServer(async (incoming, outgoing) => {
  try {
    const proto = String(incoming.headers['x-forwarded-proto'] || 'http').split(',')[0].trim();
    const host = incoming.headers.host || 'localhost:' + port;
    const request = new Request(new URL(incoming.url, proto + '://' + host), {
      method: incoming.method, headers: incoming.headers,
      ...(incoming.method !== 'GET' && incoming.method !== 'HEAD' ? { body: incoming, duplex: 'half' } : {}),
    });
    const url = new URL(request.url);
    const path = url.pathname;
    const legacyHome = path === '/' && (url.searchParams.get('sesion') || url.searchParams.has('adn'));
    const catalogPath = path.endsWith('/') ? path.slice(0, -1) : path;
    const teamsActivity = catalogPath === '/coaching-de-equipos' && url.searchParams.has('adn') && !url.searchParams.get('sesion');
    const albumAppRoute = catalogPath === '/album-de-los-suenos' && url.searchParams.has('codigo');
    let response;
    if (path.startsWith('/api/')) {
      response = await api(request, db, {
        setupCode: process.env.COACH_SETUP_CODE,
        pepper: process.env.COACH_PASSWORD_PEPPER,
        secureCookies: proto === 'https',
        brevoKey: process.env.BREVO_API_KEY,
        mailFrom: process.env.MAIL_FROM,
        mailFromName: process.env.MAIL_FROM_NAME,
      });
    } else if (/^\/perfil-ejecutivo\/?$/.test(path)) {
      const destination = new URL('/comunicacion-ejecutiva', url);
      if (url.searchParams.has('codigo')) destination.searchParams.set('codigo', url.searchParams.get('codigo'));
      response = new Response(null, { status: 302, headers: { Location: destination.pathname + destination.search } });
    } else if (searchFiles[path]) {
      const { body, type } = searchFiles[path];
      response = new Response(body, { headers: { 'Content-Type': type } });
    } else if (catalogPaths.includes(catalogPath) && !teamsActivity && !albumAppRoute) {
      const body = await readSiteHtml('catalogo-modalidad.html', catalogPath);
      response = new Response(body, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    } else if (types[path] || teamsActivity || toolRoutes.includes(path)) {
      const [file, type] = legacyHome || teamsActivity || toolRoutes.includes(path) ? types['/herramientas'] : types[path];
      const body = file.endsWith('.html') ? await readSiteHtml(file) : await readFile(new URL('./public/' + file, import.meta.url));
      response = new Response(body, { headers: { 'Content-Type': type } });
    } else {
      response = new Response('Página no encontrada.', { status: 404 });
    }
    const headers = { ...Object.fromEntries(response.headers), 'Referrer-Policy': 'no-referrer' };
    if (!headers['x-content-type-options']) headers['x-content-type-options'] = 'nosniff';
    outgoing.writeHead(response.status, headers);
    outgoing.end(Buffer.from(await response.arrayBuffer()));
  } catch (error) {
    console.error(error);
    outgoing.writeHead(500, { 'Content-Type': 'application/json' }).end(JSON.stringify({ error: 'No se pudo completar la solicitud.' }));
  }
}).listen(port, flags.host || '0.0.0.0', () => console.log('Herramientas de Coaching en http://localhost:' + port));
