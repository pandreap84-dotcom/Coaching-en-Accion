import { readFile } from 'node:fs/promises';

export async function readSiteHtml() {
  const [template, metadata] = await Promise.all([
    readFile(new URL('./public/index.html', import.meta.url), 'utf8'),
    readFile(new URL('./package.json', import.meta.url), 'utf8'),
  ]);
  const { siteVersion } = JSON.parse(metadata);
  return template.replaceAll('__ASSET_VERSION__', siteVersion).replace('__SITE_VERSION__', siteVersion);
}
