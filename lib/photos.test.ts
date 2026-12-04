import { describe, expect, it } from 'vitest';
import { homeGallery, photoSrc } from './photos.ts';

describe('photo source URLs', () => {
  it('prefixes the production Pages base path', () => {
    expect(photoSrc('epee-longue-neige.jpg')).toBe(
      '/compagniemedievale.ca/photos/epee-longue-neige.jpg',
    );
  });

  it('prefixes the PR-preview base path when the build overrides it', () => {
    process.env.NEXT_PUBLIC_BASE_PATH = '/compagniemedievale.ca/pr-preview/pr-12';
    try {
      expect(photoSrc('epee-longue-neige.jpg')).toBe(
        '/compagniemedievale.ca/pr-preview/pr-12/photos/epee-longue-neige.jpg',
      );
    } finally {
      delete process.env.NEXT_PUBLIC_BASE_PATH;
    }
  });
});

describe('home gallery', () => {
  it('shows the club real life, not only treatise imagery', () => {
    expect(homeGallery.length).toBeGreaterThanOrEqual(10);
  });

  it('never references a photo outside public/photos/', () => {
    for (const photo of homeGallery) {
      expect(photo.file).toMatch(/^[a-z0-9-]+\.jpg$/);
    }
  });

  it('gives every photo a French alt text and an off-image caption', () => {
    for (const photo of homeGallery) {
      expect(photo.alt.trim().length).toBeGreaterThan(10);
      expect(photo.caption.trim().length).toBeGreaterThan(5);
    }
  });

  it('declares intrinsic dimensions so the cards do not shift on load', () => {
    for (const photo of homeGallery) {
      expect(photo.width).toBeGreaterThan(0);
      expect(photo.height).toBeGreaterThan(0);
    }
  });
});
