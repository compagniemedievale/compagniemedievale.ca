import { readFile, readdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createElement } from 'react';
import type { ComponentType } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import Markdown from 'react-markdown';
import { describe, expect, it } from 'vitest';
import { markdownComponents } from './page-photos.ts';

// The same call the [slug] route makes, so the tests exercise the real
// composition of Markdown and the photo renderers.
function render(body: string): string {
  return renderToStaticMarkup(
    createElement(Markdown, { skipHtml: true, components: markdownComponents }, body),
  );
}

// The photo renderers are reached through the exported component map; these
// aliases let a test call one directly, for the props Markdown never produces.
const Photo = markdownComponents.img as ComponentType<{
  src?: string | Blob;
  alt?: string;
  title?: string;
}>;
const Paragraph = markdownComponents.p as unknown as ComponentType<{
  node?: unknown;
  children?: unknown;
}>;

const basePath = '/compagniemedievale.ca';

describe('photo cards', () => {
  it('turns a Markdown photo into a white card, caption under the image', () => {
    const html = render(
      '![Escrimeurs au gymnase](/photos/entrainement-halle-bois.jpg "Entraînement à l\u2019épée longue, automne 2019.")',
    );

    expect(html).toContain('<figure class="gallery-card">');
    expect(html).toContain(`<img src="${basePath}/photos/entrainement-halle-bois.jpg"`);
    expect(html).toContain('alt="Escrimeurs au gymnase"');
    expect(html).toContain(
      '<figcaption class="gallery-caption">Entraînement à l\u2019épée longue, automne 2019.</figcaption>',
    );
    // The caption is in the card, never an attribute of the image.
    expect(html).not.toContain('title="Entraînement');
  });

  it('reserves the space with the intrinsic dimensions of the file', () => {
    const html = render('![Vue](/photos/entrainement-halle-bois.jpg)');

    expect(html).toContain('width="1080"');
    expect(html).toContain('height="720"');
    expect(html).toContain('loading="lazy"');
  });

  it('leaves a photo without a legend uncaptioned', () => {
    const uncaptioned = render(
      '![Philippe](/photos/portrait-philippe-mandeville-gauthier.jpg)',
    );
    expect(uncaptioned).toContain('<figure class="gallery-card">');
    expect(uncaptioned).not.toContain('figcaption');

    const credited = render(
      '![Jérôme](/photos/portrait-jerome-vigeant.jpg "Photo : Sophie Baillargeon-Laporte")',
    );
    expect(credited).toContain(
      '<figcaption class="gallery-caption">Photo : Sophie Baillargeon-Laporte</figcaption>',
    );
  });

  it('sizes a body photo as a scene whatever its filename', () => {
    // Un portrait de la bibliothèque posé dans le texte d'une page reste une
    // scène : seule la liste structurée des instructeurs produit une carte
    // portrait (app/components/pages/team-page.tsx), jamais le nom du fichier.
    const html = render('![Philippe](/photos/portrait-philippe-mandeville-gauthier.jpg)');

    expect(html).toContain('<figure class="gallery-card">');
    expect(html).not.toContain('gallery-portrait');
  });

  it('keeps a photo out of its wrapping paragraph, which would be invalid HTML', () => {
    const html = render('![Vue](/photos/rapiere-liaison.jpg)');

    expect(html).not.toContain('<p>');
    expect(html.startsWith('<figure')).toBe(true);
  });

  it('keeps an ordinary paragraph a paragraph', () => {
    const html = render('Un texte avec ![Vue](/photos/rapiere-liaison.jpg) dedans.');

    expect(html).toContain('<p>Un texte avec');
    expect(html).toContain('dedans.</p>');
  });

  it('serves a club photo under the build base path, and leaves other URLs alone', () => {
    const external = render('![Ailleurs](https://example.org/picture.jpg)');

    expect(external).toContain('src="https://example.org/picture.jpg"');
    // An unknown file gets no dimensions rather than wrong ones.
    expect(external).not.toContain('width=');
  });

  it('treats a non-URL source, which Markdown never produces, as absent', () => {
    const html = renderToStaticMarkup(createElement(Photo, { src: new Blob(['x']) }));

    // No dimensions looked up for a source that is not a path, and no photo
    // URL invented: the card would be empty rather than pointing anywhere wrong.
    expect(html).not.toContain('width=');
    expect(html).not.toContain('/photos/');
  });

  it('still renders a paragraph when react-markdown passes no node', () => {
    const html = renderToStaticMarkup(createElement(Paragraph, null, 'Texte'));

    expect(html).toBe('<p>Texte</p>');
  });

  it('keeps the paragraph when its single child is not a photo', () => {
    const html = renderToStaticMarkup(
      createElement(
        Paragraph,
        {
          node: {
            type: 'element',
            tagName: 'p',
            properties: {},
            children: [{ type: 'text' }],
          },
        },
        'Texte',
      ),
    );

    expect(html).toBe('<p>Texte</p>');
  });
});

describe('photo placement', () => {
  it('places every photo the pages reference, with its dimensions', async () => {
    const contentDir = resolve(process.cwd(), 'content');
    const files = (await readdir(contentDir)).filter((name) => name.endsWith('.md'));

    let placements = 0;

    for (const file of files) {
      const source = await readFile(resolve(contentDir, file), 'utf8');

      // Les photos vivent dans le corps Markdown, et les portraits en front
      // matter depuis que l'équipe est structurée : les deux formes comptent.
      const references = [
        // Only the destination, not the optional Markdown title that follows it.
        ...[...source.matchAll(/\]\((\/photos\/[^ )]+)/g)].map(([, path]) => path),
        ...[...source.matchAll(/^\s*portrait:\s*(\S+)\s*$/gm)].map(([, path]) =>
          path.replaceAll(/^['"]|['"]$/g, ''),
        ),
      ];

      for (const photoPath of references) {
        const html = render(`![Vue](${photoPath})`);

        // A size missing here means the page would shift while it loads.
        expect(html, `${file} references ${photoPath}`).toContain('width="');
        expect(html).toContain('height="');

        // The file must exist, or the card is broken on the live site.
        const published = await readFile(
          resolve(process.cwd(), 'public', photoPath.replace(/^\//, '')),
        );
        expect(published.length).toBeGreaterThan(0);
        placements += 1;
      }
    }

    expect(placements).toBeGreaterThanOrEqual(12);
  });
});
