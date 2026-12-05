import { describe, expect, it } from 'vitest';
import { clubSocials } from './socials.ts';
import {
  fallbackLinks,
  inlineSegments,
  instagramLink,
  socialChannel,
  venueMapsTitle,
} from './ui-links.ts';

// Les marqueurs — [son compte Instagram], [page Facebook du club],
// [courriel] — tissent les adresses officielles du club, jamais une adresse
// recopiée : les tests le vérifient contre lib/socials.ts, la source.

describe('socialChannel', () => {
  it('resolves an official channel by its stable id', () => {
    expect(socialChannel('mail').href).toBe('mailto:lacompagniemedievale.mtl@gmail.com');
  });

  it('fails the build when the channel list has lost a cited channel', () => {
    expect(() => socialChannel('morse')).toThrow(
      'lib/socials.ts is missing the social channel « morse ».',
    );
  });
});

describe('instagramLink', () => {
  const instagram = clubSocials.find((link) => link.id === 'instagram')?.href;

  it('weaves the club profile link over the marker', () => {
    expect(instagramLink('publiées par le club sur [son compte Instagram].')).toBe(
      `publiées par le club sur [son compte Instagram](${instagram}).`,
    );
  });

  it('leaves the word alone without its brackets', () => {
    expect(instagramLink('Sur son compte Instagram du club.')).toBe(
      'Sur son compte Instagram du club.',
    );
  });
});

describe('venueMapsTitle', () => {
  it('fills the venue address into the interface label', () => {
    expect(venueMapsTitle('5740, 15e avenue, Montréal')).toBe(
      'Ouvrir 5740, 15e avenue, Montréal dans Google Maps',
    );
  });
});

describe('fallbackLinks', () => {
  const facebook = clubSocials.find((link) => link.id === 'facebook-page')?.href;
  const mailto = 'mailto:lacompagniemedievale.mtl@gmail.com';

  it('weaves the Facebook page and the club mail address over their markers', () => {
    const woven = fallbackLinks(
      'la [page Facebook du club] ; écrivez-nous à [courriel].',
    );

    expect(woven).toBe(
      `la [page Facebook du club](${facebook}) ; écrivez-nous à [lacompagniemedievale.mtl@gmail.com](${mailto}).`,
    );
  });

  it('leaves text without markers untouched', () => {
    expect(fallbackLinks('Aucun marqueur ici.')).toBe('Aucun marqueur ici.');
  });
});

describe('inlineSegments', () => {
  it('splits a phrase into plain text and woven links, in order', () => {
    expect(inlineSegments('Avant [Lien](https://un.test) après')).toEqual([
      { text: 'Avant ' },
      { link: { label: 'Lien', href: 'https://un.test' } },
      { text: ' après' },
    ]);
  });

  it('returns a single text segment for a phrase without links', () => {
    expect(inlineSegments('Que du texte.')).toEqual([{ text: 'Que du texte.' }]);
  });

  it('returns no segment for an empty phrase', () => {
    expect(inlineSegments('')).toEqual([]);
  });

  it('carries two woven links in a row', () => {
    expect(inlineSegments('[A](https://a.test) et [B](https://b.test)')).toEqual([
      { link: { label: 'A', href: 'https://a.test' } },
      { text: ' et ' },
      { link: { label: 'B', href: 'https://b.test' } },
    ]);
  });
});
