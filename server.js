import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import { parseArgs } from 'node:util';
import { api } from './api.js';

const dataDir = new URL('./data/', import.meta.url);
await mkdir(dataDir, { recursive: true });
const storage = new DatabaseSync(new URL('sesiones.sqlite', dataDir));
storage.exec(await readFile(new URL('./drizzle/0000_initial.sql', import.meta.url), 'utf8'));
if (!storage.prepare('PRAGMA table_info(sessions)').all().some(column => column.name === 'coach_owned')) {
  storage.exec(await readFile(new URL('./drizzle/0001_coach_owner.sql', import.meta.url), 'utf8'));
}
storage.exec(await readFile(new URL('./drizzle/0002_team_room.sql', import.meta.url), 'utf8'));
const db = {
  run: (sql, ...args) => storage.prepare(sql).run(...args),
  first: (sql, ...args) => storage.prepare(sql).get(...args),
  all: (sql, ...args) => storage.prepare(sql).all(...args),
};

const types = { '/': ['index.html', 'text/html; charset=utf-8'], '/style.css': ['style.css', 'text/css; charset=utf-8'],
  '/app.js': ['app.js', 'text/javascript; charset=utf-8'], '/consejo.webp': ['consejo.webp', 'image/webp'], '/coach': ['index.html', 'text/html; charset=utf-8'] };
const { values: flags } = parseArgs({ options: { host: { type: 'string' }, port: { type: 'string' }, strictPort: { type: 'boolean' } } });
const port = Number(flags.port || process.env.PORT || 3000);
createServer(async (incoming, outgoing) => {
  try {
    const request = new Request(new URL(incoming.url, 'http://localhost'), {
      method: incoming.method, headers: incoming.headers,
      ...(incoming.method !== 'GET' && incoming.method !== 'HEAD' ? { body: incoming, duplex: 'half' } : {}),
    });
    const path = new URL(request.url).pathname;
    let response;
    if (path.startsWith('/api/')) {
      response = await api(request, db);
    } else if (types[path]) {
      const [file, type] = types[path];
      response = new Response(await readFile(new URL('./public/' + file, import.meta.url)), { headers: { 'Content-Type': type } });
    } else {
      response = new Response('Página no encontrada.', { status: 404 });
    }
    outgoing.writeHead(response.status, { ...Object.fromEntries(response.headers), 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff' });
    outgoing.end(Buffer.from(await response.arrayBuffer()));
  } catch (error) {
    console.error(error);
    outgoing.writeHead(500, { 'Content-Type': 'application/json' }).end(JSON.stringify({ error: 'No se pudo completar la solicitud.' }));
  }
}).listen(port, flags.host || '0.0.0.0', () => console.log('Rueda Ejecutiva en http://localhost:' + port));
