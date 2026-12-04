import { createElement, Fragment } from 'react';
import type { ComponentProps } from 'react';
import type { Components, ExtraProps } from 'react-markdown';
import { MarkdownLink } from './markdown-links.ts';
import { photoSrc } from './photos.ts';

// Photos referenced from the migrated Markdown. Content addresses them as
// /photos/<file>.jpg — the same line works on the production site and on a PR
// preview, because the served URL carries the build base path (photoSrc).
const photosPrefix = '/photos/';

// Intrinsic dimensions of the photos the pages use, keyed by the path written
// in the Markdown. The club's files are at most 1400 px and the CSS scales them
// to the reading column, but the attributes let the browser reserve the space
// before the image loads: the page does not jump as it paints. Placement and
// sizes are kept in step with docs/photo-placement.md by a test that checks
// every image referenced in content/fr.
const photoSizes: Record<string, { width: number; height: number }> = {
  '/photos/entrainement-halle-bois.jpg': { width: 1080, height: 720 },
  '/photos/rapiere-liaison.jpg': { width: 1367, height: 1367 },
  '/photos/epee-bocle-drapeau.jpg': { width: 1093, height: 1367 },
  '/photos/equipement-collectif.jpg': { width: 1318, height: 1400 },
  '/photos/sources-meyer-dussack.jpg': { width: 1297, height: 1400 },
  '/photos/portrait-philippe-mandeville-gauthier.jpg': { width: 1399, height: 1400 },
  '/photos/portrait-jerome-vigeant.jpg': { width: 1400, height: 1400 },
  '/photos/portrait-jordi-creus-arnau.jpg': { width: 1400, height: 1400 },
  '/photos/portrait-jeremi-cyr.jpg': { width: 1400, height: 1400 },
  '/photos/portrait-david-mene.jpg': { width: 512, height: 640 },
  '/photos/portrait-manuel-mineau.jpg': { width: 1400, height: 1400 },
  '/photos/portrait-katelyn-pringarbe.jpg': { width: 1400, height: 1400 },
};

/**
 * Served URL of an image written in a page's Markdown. A club photo gets the
 * build base path; anything else (an external URL, a document) is left as
 * written, so the editor can still link out.
 */
function resolvePhotoSrc(src: string): string {
  if (!src.startsWith(photosPrefix)) {
    return src;
  }

  return photoSrc(src.slice(photosPrefix.length));
}

/**
 * A photo in the body becomes the club's white card: the image in its frame,
 * the caption in the card below it, never text over the photo. The treatment
 * is .gallery-card / .gallery-caption in app/globals.css, shared with the home
 * page gallery. The Markdown title carries the caption; a photo without one
 * (an instructor portrait, named by its own heading) is a .gallery-portrait:
 * the same card, sized for a face rather than a scene.
 */
const portraitPrefix = '/photos/portrait-';

function MarkdownPhoto({ src, alt = '', title }: ComponentProps<'img'> & ExtraProps) {
  // React types an image source as string | Blob; a Markdown image is always a
  // URL, so anything else is treated as absent rather than indexed.
  const source = typeof src === 'string' ? src : '';
  const size = photoSizes[source];
  const isPortrait = source.startsWith(portraitPrefix);

  return createElement(
    'figure',
    { className: isPortrait ? 'gallery-card gallery-portrait' : 'gallery-card' },
    createElement('img', {
      // An absent source omits the attribute rather than emitting src="",
      // which would make the browser re-request the page.
      src: resolvePhotoSrc(source) || undefined,
      alt,
      width: size?.width,
      height: size?.height,
      loading: 'lazy',
    }),
    title ? createElement('figcaption', { className: 'gallery-caption' }, title) : null,
  );
}

/**
 * Markdown wraps a photo standing on its own line in a paragraph, and a
 * <figure> inside a <p> is invalid: the browser would hoist it out and leave an
 * empty paragraph behind. Drop the wrapper when the paragraph holds nothing but
 * the photo, so the card is a direct child of the page.
 */
function MarkdownParagraph({ node, children }: ComponentProps<'p'> & ExtraProps) {
  const only = node?.children.length === 1 ? node.children[0] : undefined;

  if (only?.type === 'element' && only.tagName === 'img') {
    return createElement(Fragment, null, children);
  }

  return createElement('p', null, children);
}

/**
 * Renderers for the migrated pages' Markdown. Raw HTML stays skipped
 * (`skipHtml`); the images here come from Markdown syntax, which is safe.
 * The links keep the club's habit of opening an outside site in a new tab.
 */
export const markdownComponents: Components = {
  img: MarkdownPhoto,
  p: MarkdownParagraph,
  a: MarkdownLink,
};
