import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { readSiteHtml } from '../site-html.js';
const assets = {};
for (const [path, file, type] of [
  ['/', 'index.html', 'text/html; charset=utf-8'],
  ['/style.css', 'style.css', 'text/css; charset=utf-8'],
  ['/disc-model.js', 'disc-model.js', 'text/javascript; charset=utf-8'],
  ['/disc.js', 'disc.js', 'text/javascript; charset=utf-8'],
  ['/adn.js', 'adn.js', 'text/javascript; charset=utf-8'],
  ['/app.js', 'app.js', 'text/javascript; charset=utf-8'],
  ['/diagnostico-individual.js', 'diagnostico-individual.js', 'text/javascript; charset=utf-8'],
  ['/informe.js', 'informe.js', 'text/javascript; charset=utf-8'],
  ['/jspdf.js', '../node_modules/jspdf/dist/jspdf.umd.min.js', 'text/javascript; charset=utf-8'],
  ['/consejo.webp', 'consejo.webp', 'image/webp'],
  ['/portada-floral.webp', 'portada-floral.webp', 'image/webp'],
]) {
  const binary = type.startsWith('image/');
  const body = file === 'index.html' ? await readSiteHtml() : await readFile('public/' + file, binary ? 'base64' : 'utf8');
  assets[path] = { body, type, binary };
}
await mkdir('dist/server', { recursive: true });
await mkdir('dist/.openai', { recursive: true });
try {
  await cp('.openai/hosting.json', 'dist/.openai/hosting.json');
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
const auth = await readFile('coach-auth.js', 'utf8');
const disc = assets['/disc-model.js'].body;
const api = (await readFile('api.js', 'utf8')).replace("import { coachAuth, hasCoachSession } from './coach-auth.js';", '')
  .replace("import { discCounts, discEdition } from './public/disc-model.js';", '');
await writeFile('dist/server/index.js', auth + '\n' + disc + '\n' + api + '\nconst assets = ' + JSON.stringify(assets) + ';\n' + `
export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (path.startsWith('/api/')) {
      try {
        const database = env.DB;
        if (!database) throw new Error('Missing D1 binding');
        return await api(request, {
          run: (sql, ...args) => database.prepare(sql).bind(...args).run(),
          first: (sql, ...args) => database.prepare(sql).bind(...args).first(),
          all: async (sql, ...args) => (await database.prepare(sql).bind(...args).all()).results,
          batch: statements => database.batch(statements.map(([sql, ...args]) => database.prepare(sql).bind(...args))),
        }, {
          setupCode: env.COACH_SETUP_CODE,
          pepper: env.COACH_PASSWORD_PEPPER,
        });
      } catch (error) {
        console.error(error);
        return Response.json({ error: 'No se pudo completar la solicitud.' }, { status: 500 });
      }
    }
    const pageRoutes = ['/coaching-de-vida', '/coaching-de-vida/', '/test-disc', '/test-disc/', '/coach', '/coaching-de-equipos', '/coaching-de-equipos/', '/rueda-de-equipos', '/rueda-de-equipos/', '/diagnostico-individual', '/diagnostico-individual/'];
    const asset = assets[pageRoutes.includes(path) ? '/' : path];
    if (!asset) return new Response('Página no encontrada.', { status: 404 });
    const body = asset.binary ? Uint8Array.from(atob(asset.body), character => character.charCodeAt(0)) : asset.body;
    return new Response(body, {
      headers: { 'Content-Type': asset.type, 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff' },
    });
  },
};
`);
