import { describe, expect, it } from 'vitest';
import { uiStrings } from './ui-strings.ts';

// Ces textes sont le contrat du site : le rendu les lit par clé, et les
// assertions des autres tests (page, repli des activités, export) en
// reconnaissent la valeur. Une clé ajoutée sans test, c'est un texte que
// plus personne ne surveille.

describe('uiStrings', () => {
  it('keys every chrome string uniquely', () => {
    const keys = Object.keys(uiStrings);

    expect(new Set(keys).size).toBe(keys.length);
  });

  it('carries no empty value', () => {
    for (const [key, value] of Object.entries(uiStrings)) {
      expect(value.trim().length > 0, `uiStrings.${key} must not be empty`).toBe(true);
    }
  });

  it('weaves the fallback links through their placeholders', () => {
    // Les marqueurs entre crochets sont remplacés par lib/ui-links.ts : ils
    // doivent y être écrits pareils, au mot près. La page Facebook ouvre
    // le repli, le courriel le ferme — les deux paragraphes portent un
    // lien chacun.
    expect(uiStrings.upcomingQuiet).toContain('[page Facebook du club]');
    expect(uiStrings.upcomingQuietHint).toBe(
      "N'hésitez pas non plus à nous écrire à [courriel].",
    );
  });
});
