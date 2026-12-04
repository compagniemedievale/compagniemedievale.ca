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

  it('recomposes a bullet list from structured entries', () => {
    expect(
      cardMarkdown({
        heading: 'Sources',
        blocks: [
          {
            items: [
              { label: 'MS i.33', url: 'https://a.example/i33' },
              { label: 'Opera Nova', url: 'https://a.example/on', note: 'italien' },
              { label: 'Paulus', url: 'https://a.example/pa', description: 'dussack' },
            ],
          },
        ],
      }),
    ).toBe(
      '## Sources\n\n- [MS i.33](https://a.example/i33)\n- [Opera Nova](https://a.example/on) (italien)\n- [Paulus](https://a.example/pa) : dussack',
    );
  });

  it('joins grouped links with their separator, inside parentheses', () => {
    expect(
      cardMarkdown({
        heading: 'Armes',
        blocks: [
          {
            items: [
              {
                prefix: 'Blackfencer',
                separator: ', ',
                grouped: true,
                links: [
                  { label: 'UE', url: 'https://ue.example/' },
                  { label: 'Canada', url: 'https://ca.example/' },
                ],
              },
            ],
          },
        ],
      }),
    ).toBe(
      '## Armes\n\n- Blackfencer ([UE](https://ue.example/), [Canada](https://ca.example/))',
    );
  });

  it('keeps a plain label and a caller-provided separator', () => {
    expect(
      cardMarkdown({
        heading: 'Livres',
        blocks: [
          {
            items: [
              { label: 'Lulu', description: 'auto-édition' },
              { label: 'Fallen Rook', url: 'https://fr.example/', prefix: 'Éditeur :' },
            ],
          },
        ],
      }),
    ).toBe(
      '## Livres\n\n- Lulu : auto-édition\n- Éditeur : [Fallen Rook](https://fr.example/)',
    );
  });

  it('defaults the separator of grouped links to « / »', () => {
    expect(
      cardMarkdown({
        heading: 'Armes',
        blocks: [
          {
            items: [
              {
                prefix: 'Albion',
                grouped: true,
                links: [
                  { label: 'deux mains', url: 'https://a.example/' },
                  { label: 'une main', url: 'https://b.example/' },
                ],
              },
            ],
          },
        ],
      }),
    ).toBe(
      '## Armes\n\n- Albion ([deux mains](https://a.example/) / [une main](https://b.example/))',
    );
  });

  it('splits paragraph-style sources into a bold title then its links', () => {
    expect(
      cardMarkdown({
        heading: 'Sources',
        layout: 'paragraph',
        blocks: [
          {
            items: [
              {
                title: 'Jude Lew – XVe siècle',
                links: [{ label: 'Livre papier', url: 'https://lw.example/' }],
              },
              {
                text: 'Livre papier ([ici](https://a.example/) ou [là](https://b.example/))',
              },
            ],
          },
        ],
      }),
    ).toBe(
      '## Sources\n\n**Jude Lew – XVe siècle**\n\n[Livre papier](https://lw.example/)\n\nLivre papier ([ici](https://a.example/) ou [là](https://b.example/))',
    );
  });

  it('separates a prose block from the list under it', () => {
    expect(
      cardMarkdown({
        heading: 'Masques',
        blocks: [
          { text: 'Nous conseillons la norme CEN2.' },
          { items: [{ label: 'Imex', url: 'https://imex.example/' }] },
        ],
      }),
    ).toBe(
      '## Masques\n\nNous conseillons la norme CEN2.\n\n- [Imex](https://imex.example/)',
    );
  });

  it('renders a link-only entry without any link text', () => {
    expect(
      cardMarkdown({
        heading: 'Sources',
        blocks: [{ items: [{ text: 'etc…' }] }],
      }),
    ).toBe('## Sources\n\n- etc…');
  });

  it('renders a title-only entry in a paragraph list, its heading carrying it', () => {
    // Une entrée dont le titre tient lieu de tout : le validateur l'accepte
    // (titre non vide), et elle ne doit pas composer une puce vide.
    expect(
      cardMarkdown({
        heading: 'Sources',
        layout: 'paragraph',
        blocks: [{ items: [{ title: 'Codex Wallerstein – XVe siècle' }] }],
      }),
    ).toBe('## Sources\n\n**Codex Wallerstein – XVe siècle**\n\n');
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
