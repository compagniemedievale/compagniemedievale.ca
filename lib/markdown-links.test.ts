import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import Markdown from 'react-markdown';
import { describe, expect, it } from 'vitest';
import { MarkdownLink, isExternalHref } from './markdown-links.ts';

/** Le lien tel que react-markdown le rend à travers notre composant. */
function render(markdown: string): string {
  return renderToStaticMarkup(
    createElement(
      Markdown,
      { skipHtml: true, components: { a: MarkdownLink } },
      markdown,
    ),
  );
}

describe('markdown links', () => {
  it('opens an outside site in a new tab, cut off from the page it came from', () => {
    expect(isExternalHref('https://wiktenauer.com/')).toBe(true);
    expect(render('[Wiktenauer](https://wiktenauer.com/)')).toBe(
      '<p><a href="https://wiktenauer.com/" target="_blank" rel="noreferrer noopener">Wiktenauer</a></p>',
    );
  });

  it('leaves a link inside the site in the same tab', () => {
    for (const href of [
      '../protections/',
      '/contact/',
      'mailto:a@b.c',
      'tel:5148165862',
    ]) {
      expect(isExternalHref(href)).toBe(false);
    }

    expect(render('[Protections](../protections/)')).toBe(
      '<p><a href="../protections/">Protections</a></p>',
    );
  });

  it('treats a plain http site as external too', () => {
    expect(isExternalHref('http://ageaeditora.com/')).toBe(true);
  });

  it('renders a link without a destination as react-markdown would', () => {
    // react-markdown drops an unsafe protocol, leaving an empty href; the
    // component must not blow up on it or add `target` to a path-less link.
    const html = renderToStaticMarkup(
      createElement(MarkdownLink, { children: 'Nu' } as never),
    );

    expect(html).toBe('<a>Nu</a>');
  });
});
