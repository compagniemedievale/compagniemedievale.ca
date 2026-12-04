import { describe, expect, it } from 'vitest';
import { engravingSrc, plateAlt, plateForSlug } from './engravings.ts';

describe('engraving source URLs', () => {
  it('prefixes the production Pages base path', () => {
    expect(engravingSrc('meyer-155.webp')).toBe(
      '/compagniemedievale.ca/engravings/meyer-155.webp',
    );
  });

  it('prefixes the PR-preview base path when the build overrides it', () => {
    process.env.NEXT_PUBLIC_BASE_PATH = '/compagniemedievale.ca/pr-preview/pr-12';
    try {
      expect(engravingSrc('frieze-talhoffer.webp')).toBe(
        '/compagniemedievale.ca/pr-preview/pr-12/engravings/frieze-talhoffer.webp',
      );
    } finally {
      delete process.env.NEXT_PUBLIC_BASE_PATH;
    }
  });
});

describe('weapon page plates', () => {
  it('gives each weapon page a distinct treatise plate', () => {
    expect(plateForSlug('epee-longue')).toBe('talhoffer-025.webp');
    expect(plateForSlug('rapiere')).toBe('thibault-bolswert.webp');
    expect(plateForSlug('epee-bocle')).toBe('i33-28v.webp');
    expect(plateForSlug('autres-armes-historiques')).toBe('talhoffer-132.webp');
  });

  it('gives no plate to pages that are not weapon pages', () => {
    expect(plateForSlug('contact')).toBeUndefined();
    expect(plateForSlug('equipe-dinstructeurs')).toBeUndefined();
    expect(plateForSlug('')).toBeUndefined();
  });

  it('names the source treatise in every decorative alt', () => {
    expect(plateAlt('meyer-155.webp')).toContain('Meyer');
    expect(plateAlt('frieze-talhoffer.webp')).toContain('Talhoffer');
    expect(plateAlt('talhoffer-025.webp')).toContain('Talhoffer');
    expect(plateAlt('talhoffer-132.webp')).toContain('Talhoffer');
    expect(plateAlt('i33-28v.webp')).toContain('I.33');
    expect(plateAlt('thibault-bolswert.webp')).toContain('Thibault');
    expect(plateAlt('frieze-thibault.webp')).toContain('Thibault');
  });
});
