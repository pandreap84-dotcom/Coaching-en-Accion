import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import { parseArgs } from 'node:util';
import { api } from './api.js';
import { readSiteHtml } from './site-html.js';

const dataDir = new URL('./data/', import.meta.url);
await mkdir(dataDir, { recursive: true });
const storage = new DatabaseSync(new URL('sesiones.sqlite', dataDir));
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

const types = { '/': ['index.html', 'text/html; charset=utf-8'], '/style.css': ['style.css', 'text/css; charset=utf-8'],
  '/app.js': ['app.js', 'text/javascript; charset=utf-8'], '/consejo.webp': ['consejo.webp', 'image/webp'], '/coach': ['index.html', 'text/html; charset=utf-8'] };
types['/portada-floral.webp'] = ['portada-floral.webp', 'image/webp'];
types['/disc-model.js'] = ['disc-model.js', 'text/javascript; charset=utf-8'];
types['/adn.js'] = ['adn.js', 'text/javascript; charset=utf-8'];
types['/disc.js'] = ['disc.js', 'text/javascript; charset=utf-8'];
types['/diagnostico-individual.js'] = ['diagnostico-individual.js', 'text/javascript; charset=utf-8'];
types['/informe.js'] = ['informe.js', 'text/javascript; charset=utf-8'];
types['/jspdf.js'] = ['../node_modules/jspdf/dist/jspdf.umd.min.js', 'text/javascript; charset=utf-8'];
const toolRoutes = ['/coaching-de-vida', '/coaching-de-vida/', '/test-disc', '/test-disc/', '/coaching-de-equipos', '/coaching-de-equipos/', '/rueda-de-equipos', '/rueda-de-equipos/', '/diagnostico-individual', '/diagnostico-individual/'];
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
    const path = new URL(request.url).pathname;
    let response;
    if (path.startsWith('/api/')) {
      response = await api(request, db, {
        setupCode: process.env.COACH_SETUP_CODE,
        pepper: process.env.COACH_PASSWORD_PEPPER,
        secureCookies: proto === 'https',
      });
    } else if (types[path] || toolRoutes.includes(path)) {
      const [file, type] = types[path] || types['/'];
      const body = file === 'index.html' ? await readSiteHtml() : await readFile(new URL('./public/' + file, import.meta.url));
      response = new Response(body, { headers: { 'Content-Type': type } });
    } else {
      response = new Response('Página no encontrada.', { status: 404 });
    }
    outgoing.writeHead(response.status, { ...Object.fromEntries(response.headers), 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff' });
    outgoing.end(Buffer.from(await response.arrayBuffer()));
  } catch (error) {
    console.error(error);
    outgoing.writeHead(500, { 'Content-Type': 'application/json' }).end(JSON.stringify({ error: 'No se pudo completar la solicitud.' }));
  }
}).listen(port, flags.host || '0.0.0.0', () => console.log('Herramientas de Coaching en http://localhost:' + port));
