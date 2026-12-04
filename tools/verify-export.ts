import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import Markdown from 'react-markdown';
import { readHomeContent, readPageContent, readPageSlugs } from '../lib/content.ts';
import { splitMarkdownSections } from '../lib/markdown-sections.ts';
import { markdownComponents } from '../lib/page-photos.ts';
import { socialChannels } from '../lib/socials.ts';

// Keep in sync with next.config.ts: the PR-preview workflow builds with
// NEXT_PUBLIC_BASE_PATH=/pr-preview/pr-N, and this check must verify the
// export under whichever base path it was built with.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '/compagniemedievale.ca';
const assetPattern = new RegExp(`(?:src|href)="(${basePath}/_next/[^"?#]+)`, 'g');
// A club photo written as /photos/<file>.jpg in the Markdown, served under the
// build base path. The file must exist in public/photos/.
const photoPattern = new RegExp(`src="(${basePath}/photos/([^"?#]+))"`, 'g');

// The renderers the pages actually use, so this compares like with like: the
// photo card treatment turns a Markdown image into a <figure>, not an <img>.
function renderMarkdown(body: string): string {
  return renderToStaticMarkup(
    createElement(Markdown, { skipHtml: true, components: markdownComponents }, body),
  );
}

const html = await readFile('out/index.html', 'utf8');
const { title, body } = await readHomeContent();

assert.ok(html.includes('<html lang="fr"'), 'The exported page must declare French.');

// The upcoming-events card must reach the export in one of its two states:
// the list read from public/events.json, or the between-sessions fallback
// that points to the club channels. An empty section fails the check —
// a broken card would ship otherwise.
assert.ok(
  html.includes('Prochaines activités'),
  'The exported home page must render the upcoming-events card.',
);
assert.ok(
  html.includes('class="upcoming-item"') || html.includes('class="upcoming-quiet"'),
  'The upcoming-events card must carry either the events list or the fallback.',
);
assert.ok(
  html.includes(renderToStaticMarkup(createElement('h1', null, title))),
  'The exported title must come from content/fr/home.md.',
);
assert.ok(
  html.includes(renderMarkdown(body)),
  'The exported body must render the Markdown managed by Pages CMS.',
);

const assets = [...html.matchAll(assetPattern)];
assert.ok(assets.length > 0, 'Next.js assets must use the build base path.');
for (const [, url] of assets) {
  await access(resolve('out', url.replace(`${basePath}/`, '')));
}

// Every migrated page must reach the export with its own title and body, so a
// forgotten route or a broken slug fails the build instead of shipping 404s.
const slugs = await readPageSlugs();
assert.ok(slugs.length > 0, 'The migration must export at least one page.');

let photoCount = 0;

for (const slug of slugs) {
  const page = await readPageContent(slug);
  const pageHtml = await readFile(resolve('out', slug, 'index.html'), 'utf8');

  assert.ok(
    pageHtml.includes(renderToStaticMarkup(createElement('h1', null, page.title))),
    `The exported /${slug}/ page must render its title from content/fr/${slug}.md.`,
  );
  const { intro, sections } = splitMarkdownSections(page.body);
  const blocks = intro ? [intro, ...sections] : sections;

  for (const block of blocks) {
    if (slug === 'contact' && block.startsWith('## Nous suivre')) {
      for (const link of socialChannels) {
        assert.ok(
          pageHtml.includes(link.href),
          `The exported /contact/ page must include social link ${link.href}.`,
        );
      }
    } else {
      assert.ok(
        pageHtml.includes(renderMarkdown(block)),
        `The exported /${slug}/ page must render the Markdown managed by Pages CMS.`,
      );
    }
  }

  // A photo named on a page must be published: a wrong filename renders a
  // broken card on the live site, which no other check would catch.
  for (const [, url] of pageHtml.matchAll(photoPattern)) {
    await access(resolve('out', url.replace(`${basePath}/`, '')));
    photoCount += 1;
  }
}

assert.ok(photoCount > 0, 'The migrated pages must place the club photos.');

process.stdout.write(
  `Static export contains the CMS message, ${slugs.length} migrated pages and valid project assets.\n`,
);
