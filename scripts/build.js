import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { catalogPaths, readSiteHtml, searchFiles } from '../site-html.js';
const assets = { ...searchFiles };
for (const [path, file, type] of [
  ['/', 'portada.html', 'text/html; charset=utf-8'],
  ['/herramientas', 'index.html', 'text/html; charset=utf-8'],
  ['/acceso-a-sesiones', 'acceso-a-sesiones.html', 'text/html; charset=utf-8'],
  ['/acceso-a-sesiones.js', 'acceso-a-sesiones.js', 'text/javascript; charset=utf-8'],
  ['/arbol-de-la-vida', 'arbol.html', 'text/html; charset=utf-8'],
  ['/comunicacion-ejecutiva', 'comunicacion-ejecutiva.html', 'text/html; charset=utf-8'],
  ['/comunicacion-ejecutiva.css', 'comunicacion-ejecutiva.css', 'text/css; charset=utf-8'],
  ['/comunicacion-ejecutiva.js', 'comunicacion-ejecutiva.js', 'text/javascript; charset=utf-8'],
  ['/sesion-ejecutiva', 'sesion-ejecutiva.html', 'text/html; charset=utf-8'],
  ['/sesion-ejecutiva.css', 'sesion-ejecutiva.css', 'text/css; charset=utf-8'],
  ['/sesion-ejecutiva.js', 'sesion-ejecutiva.js', 'text/javascript; charset=utf-8'],
  ['/arbol.css', 'arbol.css', 'text/css; charset=utf-8'],
  ['/reinvencion.css', 'reinvencion.css', 'text/css; charset=utf-8'],
  ['/logros.css', 'logros.css', 'text/css; charset=utf-8'],
  ['/procesos.css', 'procesos.css', 'text/css; charset=utf-8'],
  ['/seleccion.css', 'seleccion.css', 'text/css; charset=utf-8'],
  ['/vida-metas.css', 'vida-metas.css', 'text/css; charset=utf-8'],
  ...['coaching-ui', 'procesos-coach', 'reinvencion', 'reinvencion-contenido', 'logros', 'logros-model', 'equipos-coach', 'seleccion', 'vida-metas', 'seleccion-candidato'].map(
    name => ['/' + name + '.js', name + '.js', 'text/javascript; charset=utf-8']),
  ['/seleccion-disc', 'seleccion-disc.html', 'text/html; charset=utf-8'],
  ...['arbol', 'arbol-model', 'arbol-ilustracion', 'arbol-pdf', 'arbol-coach'].map(
    name => ['/' + name + '.js', name + '.js', 'text/javascript; charset=utf-8']),
  ['/explorador.js', 'explorador.js', 'text/javascript; charset=utf-8'],
  ['/sesion-individual.js', 'sesion-individual.js', 'text/javascript; charset=utf-8'],
  ['/vida-panel.js', 'vida-panel.js', 'text/javascript; charset=utf-8'],
  ['/ingreso-coaching-vida', 'vida-ingreso.html', 'text/html; charset=utf-8'],
  ['/vida-ingreso.css', 'vida-ingreso.css', 'text/css; charset=utf-8'],
  ...['vida-ingreso', 'vida-ingreso-entry', 'vida-ingreso-model', 'vida-ingreso-pdf', 'firma-pad'].map(
    name => ['/' + name + '.js', name + '.js', 'text/javascript; charset=utf-8']),
  ['/dafo-vida.js', 'dafo-vida.js', 'text/javascript; charset=utf-8'],
  ['/dafo-vida.css', 'dafo-vida.css', 'text/css; charset=utf-8'],
  ['/rueda-vida.js', 'rueda-vida.js', 'text/javascript; charset=utf-8'],
  ['/style.css', 'style.css', 'text/css; charset=utf-8'],
  ['/coaching-theme.css', 'coaching-theme.css', 'text/css; charset=utf-8'],
  ['/disc-model.js', 'disc-model.js', 'text/javascript; charset=utf-8'],
  ['/disc.js', 'disc.js', 'text/javascript; charset=utf-8'],
  ['/strengths.js', 'strengths.js', 'text/javascript; charset=utf-8'],
  ['/adn.js', 'adn.js', 'text/javascript; charset=utf-8'],
  ['/coach-tabs.js', 'coach-tabs.js', 'text/javascript; charset=utf-8'],
  ['/coach-archive.js', 'coach-archive.js', 'text/javascript; charset=utf-8'],
  ['/app.js', 'app.js', 'text/javascript; charset=utf-8'],
  ['/diagnostico-individual.js', 'diagnostico-individual.js', 'text/javascript; charset=utf-8'],
  ['/retos.js', 'retos.js', 'text/javascript; charset=utf-8'],
  ['/informe.js', 'informe.js', 'text/javascript; charset=utf-8'],
  ['/jspdf.js', '../node_modules/jspdf/dist/jspdf.umd.min.js', 'text/javascript; charset=utf-8'],
  ['/consejo.webp', 'consejo.webp', 'image/webp'],
  ['/portada-floral.webp', 'portada-floral.webp', 'image/webp'],
  ['/album-de-los-suenos', 'album-suenos.html', 'text/html; charset=utf-8'],
  ['/album-suenos.js', 'album-suenos.js', 'text/javascript; charset=utf-8'],
  ['/album-suenos-photos.js', 'album-suenos-photos.js', 'text/javascript; charset=utf-8'],
  ['/album-suenos-editor.js', 'album-suenos-editor.js', 'text/javascript; charset=utf-8'],
  ['/album-suenos-coach.js', 'album-suenos-coach.js', 'text/javascript; charset=utf-8'],
  ['/album-suenos-pdf.js', 'album-suenos-pdf.js', 'text/javascript; charset=utf-8'],
  ['/album-suenos.css', 'album-suenos.css', 'text/css; charset=utf-8'],
  ['/album-suenos-coach.css', 'album-suenos-coach.css', 'text/css; charset=utf-8'],
]) {
  const binary = type.startsWith('image/');
  let body;
  if (file.endsWith('.html')) {
    body = await readSiteHtml(file);
  } else {
    try {
      body = await readFile('public/' + file, binary ? 'base64' : 'utf8');
    } catch (error) {
      if (error.code === 'ENOENT' && file === '../node_modules/jspdf/dist/jspdf.umd.min.js') {
        body = await readFile('public/jspdf.js', 'utf8');
      } else {
        throw error;
      }
    }
  }
  assets[path] = { body, type, binary };
}
for (const path of catalogPaths) {
  assets[path] = { body: await readSiteHtml('catalogo-modalidad.html', path), type: 'text/html; charset=utf-8' };
}
if (catalogPaths.includes('/album-de-los-suenos')) {
  assets['/album-de-los-suenos-catalog'] = assets['/album-de-los-suenos'];
  assets['/album-de-los-suenos'] = { body: await readSiteHtml('album-suenos.html'), type: 'text/html; charset=utf-8' };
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
// The Worker uses the same PDF renderer and jsPDF distribution as the Explorer.
const withoutImports = source => source.replace(/^import[\s\S]*?;\r?\n/gm, '');
const firmaHelpers = withoutImports(await readFile('firma-electronica.js', 'utf8'));
const intakeApi = withoutImports(await readFile('vida-ingreso-api.js', 'utf8'));
const reinvencionApi = withoutImports(await readFile('reinvencion-api.js', 'utf8'));
const teamsApiSrc = withoutImports(await readFile('teams-api.js', 'utf8'));
const logrosApi = withoutImports(await readFile('logros-api.js', 'utf8'));
const procesosApiSrc = withoutImports(await readFile('procesos-api.js', 'utf8'));
const seleccionApi = withoutImports(await readFile('seleccion-api.js', 'utf8'));
const lifeGoalsApi = withoutImports(await readFile('vida-metas-api.js', 'utf8'));
const albumSuenosApi = withoutImports(await readFile('album-suenos-api.js', 'utf8'));
const intakePdf = withoutImports(assets['/vida-ingreso-pdf.js'].body);
const intakeModel = assets['/vida-ingreso-model.js'].body;
const pdfEngine = 'const jsPDF = (() => { const exports = {}; const module = { exports };\n' +
  assets['/jspdf.js'].body + '\nreturn module.exports.jsPDF; })();\n';
const api = (await readFile('api.js', 'utf8'))
  .replace("import { ingresoApi, ingresoDestino } from './vida-ingreso-api.js';", '').replace("import { coachAuth, hasCoachSession } from './coach-auth.js';", '')
  .replace("import { discCounts, discEdition } from './public/disc-model.js';", '')
  .replace("import { strengths } from './public/strengths.js';", '')
  .replace("import { treeOrder, treeLimits } from './public/arbol-model.js';", '')
  .replace("import { selectionApi } from './seleccion-api.js';", '')
  .replace("import { lifeGoalsApi } from './vida-metas-api.js';", '')
  .replace("import { reinvencionHandler } from './reinvencion-api.js';", '')
  .replace("import { teamsApi, teamsLinkSession, teamsLogrosSnapshot } from './teams-api.js';", '')
  .replace("import { logrosApi } from './logros-api.js';", '')
  .replace("import { procesosApi } from './procesos-api.js';", '');
  
const apiWithAlbum = api.replace("import { albumSuenosApi, albumResolveSessionEntry } from './album-suenos-api.js';", '');
await writeFile('dist/server/index.js', auth + '\n' + disc + '\n' + assets['/strengths.js'].body + '\n' + assets['/arbol-model.js'].body + '\n' + pdfEngine + intakeModel + '\n' + intakePdf + '\n' + firmaHelpers + '\n' + intakeApi + '\n' + reinvencionApi + '\n' + teamsApiSrc + '\n' + logrosApi + '\n' + procesosApiSrc + '\n' + seleccionApi + '\n' + lifeGoalsApi + '\n' + albumSuenosApi + '\n' + apiWithAlbum + '\nconst assets = ' + JSON.stringify(assets) + ';\n' + `
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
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
          brevoKey: env.BREVO_API_KEY,
          mailFrom: env.MAIL_FROM,
          mailFromName: env.MAIL_FROM_NAME,
        });
      } catch (error) {
        console.error(error);
        return Response.json({ error: 'No se pudo completar la solicitud.' }, { status: 500 });
      }
    }
    if (path === '/perfil-ejecutivo' || path === '/perfil-ejecutivo/') {
      const destination = new URL('/comunicacion-ejecutiva', url);
      if (url.searchParams.has('codigo')) destination.searchParams.set('codigo', url.searchParams.get('codigo'));
      return new Response(null, { status: 302, headers: { Location: destination.pathname + destination.search, 'Referrer-Policy': 'no-referrer' } });
    }
    const pageRoutes = ['/rueda-de-la-vida', '/rueda-de-la-vida/', '/dafo-de-la-vida', '/dafo-de-la-vida/', '/test-disc', '/test-disc/', '/coach', '/coach/', '/rueda-de-equipos', '/rueda-de-equipos/', '/retos-del-equipo', '/retos-del-equipo/', '/reinvencion-del-equipo', '/reinvencion-del-equipo/', '/logros-del-equipo', '/logros-del-equipo/', '/diagnostico-individual', '/diagnostico-individual/'];
    const slashRoutes = ['/ingreso-coaching-vida/', '/herramientas/', '/acceso-a-sesiones/', '/arbol-de-la-vida/', '/sesion-ejecutiva/', '/comunicacion-ejecutiva/', '/seleccion-disc/', ...${JSON.stringify(catalogPaths.map(path => path + '/'))}];
    const assetPath = slashRoutes.includes(path) ? path.slice(0, -1) : path;
    const teamsActivity = assetPath === '/coaching-de-equipos' && url.searchParams.has('adn') && !url.searchParams.get('sesion');
    const legacyHome = path === '/' && (url.searchParams.get('sesion') || url.searchParams.has('adn'));
    const albumCatalog = assetPath === '/album-de-los-suenos' && !url.searchParams.has('codigo');
    const asset = assets[legacyHome || teamsActivity || pageRoutes.includes(path) ? '/herramientas' : albumCatalog ? '/album-de-los-suenos-catalog' : assetPath];
    if (!asset) return new Response('Página no encontrada.', { status: 404 });
    const body = asset.binary ? Uint8Array.from(atob(asset.body), character => character.charCodeAt(0)) : asset.body;
    return new Response(body, {
      headers: { 'Content-Type': asset.type, 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff' },
    });
  },
};
`);
