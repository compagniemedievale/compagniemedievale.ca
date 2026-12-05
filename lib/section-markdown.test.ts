import { describe, expect, it } from 'vitest';
import type { PageContent } from './content.ts';
import {
  cardMarkdown,
  instructorMarkdown,
  pageMarkdown,
  socialsCards,
} from './section-markdown.ts';

/** Une carte minimale dont le contenu est le plus souvent un texte verbatim. */
function page(overrides: Partial<PageContent>): PageContent {
  return {
    title: 'Titre',
    body: '',
    sections: [],
    instructors: [],
    ...overrides,
  };
}

describe('cardMarkdown', () => {
  it('recomposes an intertitle with its verbatim text', () => {
    expect(
      cardMarkdown({ heading: 'Horaire régulier', text: 'Tous niveaux :\n\n- Jeudi' }),
    ).toBe('## Horaire régulier\n\nTous niveaux :\n\n- Jeudi');
  });

  it('turns an intertitle carrying an href into a link', () => {
    expect(
      cardMarkdown({
        heading: 'Épée longue',
        href: '../epee-longue/',
        text: 'Tradition.',
      }),
    ).toBe('## [Épée longue](../epee-longue/)\n\nTradition.');
  });

  it('renders a heading-only card when it has no content', () => {
    expect(cardMarkdown({ heading: 'Nous suivre', socials: true })).toBe(
      '## Nous suivre',
    );
  });
});

describe('instructorMarkdown', () => {
  it('recomposes the name, the portrait and the bio', () => {
    expect(
      instructorMarkdown({
        name: 'Jérôme Vigeant',
        portrait: '/photos/portrait-jerome-vigeant.jpg',
        alt: 'Jérôme Vigeant',
        bio: 'Il enseigne l’épée longue.',
      }),
    ).toBe(
      '## Jérôme Vigeant\n\n![Jérôme Vigeant](/photos/portrait-jerome-vigeant.jpg)\n\nIl enseigne l’épée longue.',
    );
  });

  it('carries the photo credit as the Markdown image title', () => {
    expect(
      instructorMarkdown({
        name: 'Jordi',
        portrait: '/photos/portrait-jordi-creus-arnau.jpg',
        alt: 'Jordi',
        credit: 'Photo : Sophie Baillargeon-Laporte',
        bio: 'Catalàn.',
      }),
    ).toContain(
      '![Jordi](/photos/portrait-jordi-creus-arnau.jpg "Photo : Sophie Baillargeon-Laporte")',
    );
  });
});

describe('pageMarkdown', () => {
  it('puts the intro before the cards, and the portraits last', () => {
    expect(
      pageMarkdown(
        page({
          body: 'Introduction.',
          sections: [{ heading: 'Sources', text: 'Une source.' }],
          instructors: [
            {
              name: 'David',
              portrait: '/photos/portrait-david-mene.jpg',
              alt: 'David',
              bio: 'Il enseigne.',
            },
          ],
        }),
      ),
    ).toBe(
      'Introduction.\n\n## Sources\n\nUne source.\n\n## David\n\n![David](/photos/portrait-david-mene.jpg)\n\nIl enseigne.',
    );
  });

  it('skips a page with nothing to render', () => {
    expect(pageMarkdown(page({}))).toBe('');
  });

  it('leaves the socials card out: the router draws the club widget there', () => {
    const content = page({
      body: 'Intro.',
      sections: [
        { heading: 'Nous suivre', socials: true },
        { heading: 'Lieu', text: 'Montréal.' },
      ],
    });

    expect(pageMarkdown(content)).toBe('Intro.\n\n## Lieu\n\nMontréal.');
    expect(socialsCards(content)).toEqual([{ heading: 'Nous suivre', socials: true }]);
  });
});
