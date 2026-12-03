import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import Markdown from 'react-markdown';
import { readHomeContent } from '../lib/content.ts';

const html = await readFile('out/index.html', 'utf8');
const { title, body } = await readHomeContent();

assert.ok(html.includes('<html lang="fr"'), 'The exported page must declare French.');
assert.ok(
  html.includes(renderToStaticMarkup(createElement('h1', null, title))),
  'The exported title must come from content/fr/home.md.',
);
assert.ok(
  html.includes(renderToStaticMarkup(createElement(Markdown, { skipHtml: true }, body))),
  'The exported body must render the Markdown managed by Pages CMS.',
);

const assets = [
  ...html.matchAll(/(?:src|href)="(\/compagniemedievale\.ca\/_next\/[^"?#]+)/g),
];
assert.ok(assets.length > 0, 'Next.js assets must use the GitHub Pages base path.');
for (const [, url] of assets) {
  await access(resolve('out', url.replace('/compagniemedievale.ca/', '')));
}

process.stdout.write(
  'Static export contains the CMS message and valid project assets.\n',
);
