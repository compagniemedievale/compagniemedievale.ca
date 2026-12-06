import { dump } from 'js-yaml';
import { describe, expect, it } from 'vitest';
import {
  layoutLinkProblems,
  parseLayoutMetadata,
  readLayoutMetadata,
  type LayoutLink,
} from './layout-metadata.ts';

// Les gabarits sont construits comme des objets puis sérialisés en YAML :
// chaque cas invalide change un champ, sans réécrire l'indentation à la main.

function aLink(slug = './contact', label = 'Contact'): LayoutLink {
  return { slug, label };
}

function aLayout(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    header: {
      name: 'La Compagnie Médiévale',
      subtitle: 'Académie d’escrime ancienne · Montréal',
      links: [aLink(), { label: 'Horaires', slug: './calendrier' }],
    },
    footer: {
      identity: 'Montréal · Depuis 1995',
      tagline: 'Une phrase de présentation.',
      note: '© Compagnie Médiévale.',
      plateCredit: 'Planches (domaine public) : Hans Talhoffer, *Fechtbuch* (1467).',
    },
    ...overrides,
  };
}

const sourceOf = (layout: Record<string, unknown>) => dump(layout);
const validSource = () => sourceOf(aLayout());

describe('parseLayoutMetadata', () => {
  it('reads the header and footer of a well-formed file', () => {
    const layout = parseLayoutMetadata(validSource());

    expect(layout.header.name).toBe('La Compagnie Médiévale');
    expect(layout.header.links).toEqual([
      { slug: 'contact', label: 'Contact' },
      { slug: 'calendrier', label: 'Horaires' },
    ]);
    expect(layout.footer.identity).toBe('Montréal · Depuis 1995');
    expect(layout.footer.plateCredit).toBe(
      'Planches (domaine public) : Hans Talhoffer, *Fechtbuch* (1467).',
    );
  });

  it('rejects a source that is not a mapping', () => {
    expect(() => parseLayoutMetadata('- une\n- liste\n')).toThrow(
      'must be a mapping of named fields.',
    );
  });

  it('rejects a header or footer that is not a mapping', () => {
    expect(() =>
      parseLayoutMetadata(sourceOf({ header: 'un texte', footer: aLayout().footer })),
    ).toThrow('must describe header as named fields (a mapping).');

    expect(() =>
      parseLayoutMetadata(sourceOf({ header: aLayout().header, footer: 42 })),
    ).toThrow('must describe footer as named fields (a mapping).');
  });

  it('rejects empty texts, links and the plate credit', () => {
    const noName = aLayout();
    (noName.header as Record<string, unknown>).name = '';
    expect(() => parseLayoutMetadata(sourceOf(noName))).toThrow(
      'needs a non-empty header.name.',
    );

    const noLinks = aLayout();
    (noLinks.header as Record<string, unknown>).links = [];
    expect(() => parseLayoutMetadata(sourceOf(noLinks))).toThrow(
      'needs at least one link in header.links.',
    );

    const noCredit = aLayout();
    (noCredit.footer as Record<string, unknown>).plateCredit = '  ';
    expect(() => parseLayoutMetadata(sourceOf(noCredit))).toThrow(
      'needs a non-empty footer.plateCredit.',
    );

    const emptyTagline = aLayout();
    (emptyTagline.footer as Record<string, unknown>).tagline = '  ';
    expect(() => parseLayoutMetadata(sourceOf(emptyTagline))).toThrow(
      'needs a non-empty footer.tagline.',
    );
  });

  it('rejects a link whose slug is not a page segment', () => {
    const layout = aLayout();
    (layout.header as { links: unknown[] }).links = [
      aLink('Contact', 'Mauvais'),
      aLink('calendrier', 'Horaires'),
    ];

    expect(() => parseLayoutMetadata(sourceOf(layout))).toThrow(
      'header.links[0].slug to be a page address, not "Contact".',
    );
  });

  it('accepts a bare slug as well as the ./ address form', () => {
    const layout = aLayout();
    (layout.header as { links: unknown[] }).links = [
      aLink('contact', 'Contact'),
      aLink('./calendrier', 'Horaires'),
    ];

    const parsed = parseLayoutMetadata(sourceOf(layout));

    expect(parsed.header.links.map((link) => link.slug)).toEqual([
      'contact',
      'calendrier',
    ]);
  });

  it('accepts the empty slug, which is the home page', () => {
    const layout = aLayout();
    (layout.header as { links: unknown[] }).links = [
      aLink('', 'Accueil'),
      aLink('calendrier', 'Horaires'),
    ];

    expect(parseLayoutMetadata(sourceOf(layout)).header.links[0]?.slug).toBe('');
  });

  it('rejects a link or a footer entry that is not a mapping', () => {
    const layout = aLayout();
    (layout.header as { links: unknown[] }).links = ['un texte'];
    expect(() => parseLayoutMetadata(sourceOf(layout))).toThrow(
      'must describe header.links[0] as named fields (a mapping).',
    );
  });

  it('rejects links that are not a list', () => {
    const links = aLayout();
    (links.header as Record<string, unknown>).links = 'un texte';
    expect(() => parseLayoutMetadata(sourceOf(links))).toThrow(
      'must describe header.links as a list of entries.',
    );
  });

  it('reads the committed layout.yml and validates it', () => {
    const layout = readLayoutMetadata();

    expect(layout.header.name).toBe('La Compagnie Médiévale');
    expect(layout.footer.plateCredit).toContain('Fechtbuch');
    expect(layout.footer.plateCredit).toContain('domaine public');
    expect(readLayoutMetadata()).toBe(layout);
  });
});

describe('layoutLinkProblems', () => {
  const served = ['contact', 'calendrier', 'politiques'];

  it('reports a link to a page the site does not serve', () => {
    expect(layoutLinkProblems(served, [aLink('page-inconnue')])).toEqual([
      'the header links to « page-inconnue », which is not a page of the site.',
    ]);
  });

  it('reports a link repeated, and names the home page in words', () => {
    expect(layoutLinkProblems(served, [aLink('contact'), aLink('contact')])).toEqual([
      'the header links to « contact » twice.',
    ]);

    expect(layoutLinkProblems(served, [aLink(''), aLink('')])).toEqual([
      'the header links to « the home page » twice.',
    ]);
  });

  it('accepts every served page, and the home page, once each', () => {
    expect(
      layoutLinkProblems(served, [aLink(''), aLink('contact'), aLink('calendrier')]),
    ).toEqual([]);
  });
});
