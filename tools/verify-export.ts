import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import Markdown from 'react-markdown';
import { readHomeContent } from '../lib/content.ts';

// Keep in sync with next.config.ts: the PR-preview workflow builds with
// NEXT_PUBLIC_BASE_PATH=/pr-preview/pr-N, and this check must verify the
// export under whichever base path it was built with.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '/compagniemedievale.ca';
const assetPattern = new RegExp(`(?:src|href)="(${basePath}/_next/[^"?#]+)`, 'g');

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

const assets = [...html.matchAll(assetPattern)];
assert.ok(assets.length > 0, 'Next.js assets must use the build base path.');
for (const [, url] of assets) {
  await access(resolve('out', url.replace(`${basePath}/`, '')));
}

process.stdout.write(
  'Static export contains the CMS message and valid project assets.\n',
);
