import { readFile } from 'node:fs/promises';
import { catalogContent } from './catalog-content.js';

const siteOrigin = 'https://rueda-ejecutiva-coaching.rea-de-traba-7672.chatgpt.site';
export const catalogPaths = Object.keys(catalogContent);

const escapeHtml = value => value.replace(/[&<>"']/g, character =>
  ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[character]);

export const searchFiles = {
  '/robots.txt': {
    body: 'User-agent: *\nAllow: /\nSitemap: ' + siteOrigin + '/sitemap.xml\n',
    type: 'text/plain; charset=utf-8',
  },
  '/sitemap.xml': {
    body: '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      ['/', '/herramientas', ...catalogPaths].map(path => '  <url><loc>' + siteOrigin + path + '</loc></url>').join('\n') +
      '\n</urlset>\n',
    type: 'application/xml; charset=utf-8',
  },
};

export async function readSiteHtml(file = 'index.html', catalogPath) {
  const [template, metadata] = await Promise.all([
    readFile(new URL('./public/' + file, import.meta.url), 'utf8'),
    readFile(new URL('./package.json', import.meta.url), 'utf8'),
  ]);
  const { siteVersion } = JSON.parse(metadata);
  const html = template.replaceAll('__ASSET_VERSION__', siteVersion).replaceAll('__SITE_VERSION__', siteVersion);
  if (!catalogPath) return html;

  const { title, description, heading, intro, service, cta, cards } = catalogContent[catalogPath];
  const nav = catalogPaths.map(path => {
    const current = path === catalogPath ? ' aria-current="page"' : '';
    return '<a href="' + path + '"' + current + '>' + escapeHtml(catalogContent[path].heading) + '</a>';
  }).join('\n      ');
  const articles = cards.map(([name, text]) =>
    '<li class="panel tool-catalog-card"><h2>' + escapeHtml(name) + '</h2><p>' + escapeHtml(text) + '</p></li>'
  ).join('\n      ');
  const content = {
    TITLE: escapeHtml(title), DESCRIPTION: escapeHtml(description), HEADING: escapeHtml(heading),
    CANONICAL: siteOrigin + catalogPath, INTRO: escapeHtml(intro), NAV: nav, CARDS: articles,
    SERVICE: service, CTA: escapeHtml(cta),
  };
  return html.replace(/__CATALOG_([A-Z]+)__/g, (_, key) => content[key]);
}
