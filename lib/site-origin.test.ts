import { describe, expect, it } from 'vitest';
import { siteOrigin, siteUrl } from './site-origin.ts';

const pagesHost = 'https://compagniemedievale.github.io';

describe('site origin', () => {
  it('serves on the club GitHub Pages origin until the domain cutover', () => {
    expect(siteOrigin()).toBe(pagesHost);
    expect(siteUrl('')).toBe(`${pagesHost}/compagniemedievale.ca/`);
    expect(siteUrl('epee-longue')).toBe(
      `${pagesHost}/compagniemedievale.ca/epee-longue/`,
    );
  });

  it('follows the build base path, like the PR previews', () => {
    process.env.NEXT_PUBLIC_BASE_PATH = '/compagniemedievale.ca/pr-preview/pr-12';
    try {
      expect(siteUrl('contact')).toBe(
        `${pagesHost}/compagniemedievale.ca/pr-preview/pr-12/contact/`,
      );
    } finally {
      delete process.env.NEXT_PUBLIC_BASE_PATH;
    }
  });

  it('describes the domain cutover: one origin, one empty base path', () => {
    process.env.NEXT_PUBLIC_SITE_ORIGIN = 'https://compagniemedievale.ca//';
    process.env.NEXT_PUBLIC_BASE_PATH = '';
    try {
      expect(siteOrigin()).toBe('https://compagniemedievale.ca');
      expect(siteUrl('')).toBe('https://compagniemedievale.ca/');
      expect(siteUrl('epee-longue')).toBe('https://compagniemedievale.ca/epee-longue/');
    } finally {
      delete process.env.NEXT_PUBLIC_SITE_ORIGIN;
      delete process.env.NEXT_PUBLIC_BASE_PATH;
    }
  });
});
