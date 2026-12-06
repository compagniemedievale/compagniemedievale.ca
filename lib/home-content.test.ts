import { describe, expect, it } from 'vitest';
import { feeSegments, parseHomeTexts, readHomeTexts } from './home-content.ts';

// Les gabarits sont construits en front matter : chaque cas invalide change
// un champ, le corps Markdown reste celui de l'accueil.

/** Le front matter de l'accueil, avec ses textes éditoriaux. */
function homeSource(frontMatter: string): string {
  return `---
title: La Compagnie Médiévale
${frontMatter}
---

Le corps de la page d'accueil.
`;
}

/** Le carton d'ouverture, à plat au niveau du bloc `home`. */
function heroBlock(): string {
  return `  kicker: Académie d’escrime ancienne · Montréal
  lead: Arts martiaux historiques européens.
  fee: '**150 $** / 12 sem.'
  essai:
    action: essai-cours
    label: Essayer un cours
  tarifs:
    action: horaires-tarifs
    label: Horaires & tarifs`;
}

function sectionsBlock(): string {
  return `  sections:
    upcomingTitle: Prochaines activités
    disciplinesTitle: Trois disciplines enseignées
    calendarIntro: Les pratiques à venir.
    galleryTitle: La vie du club
    galleryIntro: >-
      Photographies publiées sur
      [son compte Instagram](https://www.instagram.com/lacompagniemedievale/).`;
}

const validFront = () => `home:
${heroBlock()}
${sectionsBlock()}`;

describe('parseHomeTexts', () => {
  it('reads the flat hero and its sections, resolving the closed actions', () => {
    const home = parseHomeTexts(homeSource(validFront()));

    expect(home.hero).toEqual({
      kicker: 'Académie d’escrime ancienne · Montréal',
      lead: 'Arts martiaux historiques européens.',
      fee: '**150 $** / 12 sem.',
      primary: { slug: 'politiques', label: 'Essayer un cours' },
      secondary: { slug: 'calendrier', label: 'Horaires & tarifs' },
    });
    expect(home.sections.disciplinesTitle).toBe('Trois disciplines enseignées');
    expect(home.sections.upcomingTitle).toBe('Prochaines activités');
  });

  it('rejects a hero action outside the closed choices', () => {
    const bad = validFront().replace('action: essai-cours', 'action: visiter');

    expect(() => parseHomeTexts(homeSource(bad))).toThrow(
      'needs home.essai-cours.action to be one of: essai-cours, horaires-tarifs.',
    );
  });

  it('rejects an empty home text', () => {
    const quiet = validFront().replace(
      'galleryTitle: La vie du club',
      'galleryTitle: ""',
    );

    expect(() => parseHomeTexts(homeSource(quiet))).toThrow(
      'needs a non-empty home.sections.galleryTitle.',
    );
  });

  it('rejects a missing home block, naming the field', () => {
    expect(() => parseHomeTexts(homeSource(''))).toThrow(
      'must describe home as named fields (a mapping).',
    );
  });

  it('rejects sections that is not a mapping', () => {
    expect(() =>
      parseHomeTexts(
        homeSource(`home:
${heroBlock()}
  sections: 42`),
      ),
    ).toThrow('must describe home.sections as named fields (a mapping).');
  });

  it('rejects an action entry that is not a mapping', () => {
    const bad = validFront().replace(
      `  essai:
    action: essai-cours
    label: Essayer un cours`,
      '  essai: un texte',
    );

    expect(() => parseHomeTexts(homeSource(bad))).toThrow(
      'must describe home.essai-cours as named fields (a mapping).',
    );
  });

  it('reads the committed home.md and validates it', () => {
    const home = readHomeTexts();

    expect(home.hero.kicker).toBe("Académie d'escrime ancienne · Montréal");
    expect(home.hero.fee).toBe('**150 $** / 12 sem.');
    expect(home.sections.galleryTitle).toBe('La vie du club');
    expect(readHomeTexts()).toBe(home);
  });
});

describe('feeSegments', () => {
  it('cuts the brief fee on its bold spans', () => {
    expect(feeSegments('**150 $** / 12 sem.')).toEqual([
      { text: '150 $', bold: true },
      { text: ' / 12 sem.', bold: false },
    ]);
  });

  it('keeps a plain fee as one unbolded segment', () => {
    expect(feeSegments('Gratuit')).toEqual([{ text: 'Gratuit', bold: false }]);
  });
});
