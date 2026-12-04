import { describe, expect, it } from 'vitest';
import { engravingSrc, friezeForSlug, plateAlt, plateForSlug } from './engravings.ts';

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
  it('gives each weapon page a distinct treatise plate and lower frieze', () => {
    expect(plateForSlug('epee-longue')).toBe('talhoffer-025.webp');
    expect(plateForSlug('rapiere')).toBe('ettenhard-destreza.webp');
    expect(plateForSlug('epee-bocle')).toBe('marozzo-bocle.webp');
    expect(plateForSlug('autres-armes-historiques')).toBe('talhoffer-132.webp');

    expect(friezeForSlug('epee-longue')).toBe('frieze-epee-longue.webp');
    expect(friezeForSlug('rapiere')).toBe('frieze-rapiere.webp');
    expect(friezeForSlug('epee-bocle')).toBe('frieze-epee-bocle.webp');
    expect(friezeForSlug('autres-armes-historiques')).toBe('frieze-autres-armes.webp');
  });

  it('gives no plate or frieze to pages that are not weapon pages', () => {
    expect(plateForSlug('contact')).toBeUndefined();
    expect(plateForSlug('equipe-dinstructeurs')).toBeUndefined();
    expect(plateForSlug('')).toBeUndefined();
    expect(friezeForSlug('contact')).toBeUndefined();
    expect(friezeForSlug('')).toBeUndefined();
  });

  it('names the source treatise in every decorative alt', () => {
    expect(plateAlt('meyer-155.webp')).toContain('Meyer');
    expect(plateAlt('frieze-talhoffer.webp')).toContain('Talhoffer');
    expect(plateAlt('talhoffer-025.webp')).toContain('Talhoffer');
    expect(plateAlt('talhoffer-132.webp')).toContain('Talhoffer');
    expect(plateAlt('marozzo-bocle.webp')).toContain('Marozzo');
    expect(plateAlt('frieze-epee-bocle.webp')).toContain('Marozzo');
    expect(plateAlt('ettenhard-destreza.webp')).toContain('Ettenhard');
    expect(plateAlt('frieze-rapiere.webp')).toContain('Thibault');
    expect(plateAlt('frieze-thibault.webp')).toContain('Thibault');
  });
});
