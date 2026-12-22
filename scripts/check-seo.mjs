import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const origin = 'https://sanbal.me';
const read = path => readFileSync(join('dist', path), 'utf8');
const pages = readdirSync('dist', { recursive: true }).filter(path => path.endsWith('index.html'));
const urls = pages.map(file => origin + '/' + file.slice(0, -'index.html'.length));
const sitemap = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
assert.deepEqual(sitemap.sort(), urls.sort(), 'Include every page once, without API or query URLs');
assert.ok(read('robots.txt').includes('Sitemap: ' + origin + '/sitemap.xml'));
const titles = new Set(), descriptions = new Set();
for (const file of pages) {
  const html = read(file);
  const canonical = origin + '/' + file.slice(0, -'index.html'.length);
  assert.ok(html.includes(`rel="canonical" href="${canonical}"`), file);
  assert.doesNotMatch(html, /<meta\b[^>]*"(?:og|twitter):[^>]*Sanbal Studio/i, file);
  assert.equal((html.match(/<h1\b/g) ?? []).length, 1, file);
  for (const [set, value] of [[titles, html.match(/<title>([^<]+)<\/title>/)?.[1]],
    [descriptions, html.match(/name="description" content="([^"]+)"/)?.[1]]]) {
    assert.ok(value && !set.has(value), 'Empty or duplicate metadata in ' + file);
    set.add(value);
  }
  const image = html.match(/property="og:image" content="([^"]+)"/)?.[1];
  assert.ok(image && existsSync(join('dist', new URL(image).pathname)), file);
  const path = new URL(canonical).pathname.replace(/^\/en\//, '/');
  for (const lang of ['ko', 'en']) {
    const href = origin + (lang === 'ko' ? '' : '/en') + path;
    assert.ok(html.includes(`hreflang="${lang}" href="${href}"`), file);
  }
  for (const [, href] of html.matchAll(/<a\b[^>]*?\bhref="([^"]+)"/g)) {
    const target = new URL(href, canonical);
    if (target.origin === origin && !target.pathname.startsWith('/api/')) {
      assert.ok(urls.includes(origin + target.pathname), file + ' → ' + href);
    }
  }
  if (path === '/' || /^\/apps\/[^/]+\/$/.test(path)) {
    const schema = JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)?.[1]);
    assert.equal(schema['@type'], path === '/' ? 'Organization' : 'SoftwareApplication');
    if (path !== '/') {
      assert.equal(schema.url, canonical);
      assert.equal(schema.publisher['@id'], origin + '/#studio');
      assert.ok(schema.operatingSystem.length && schema.downloadUrl.length);
    }
  }
}
console.log(`Verified ${pages.length} pages, metadata, links, schema, robots and sitemap.`);
