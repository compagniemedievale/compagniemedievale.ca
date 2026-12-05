import { describe, expect, it } from 'vitest';
import { parsePageContent } from './content.ts';

/**
 * Les structures décrites en front matter : une carte, ses listes, ses
 * portraits. Chaque page est validée champ par champ avant publication, donc
 * chaque faute de saisie doit faire échouer le build avec un message qui nomme
 * le fichier et le champ fautif.
 */

/** Une page valide d'un seul tenant, à partir de son front matter. */
function parse(frontMatter: string, body = 'Un texte de présentation.') {
  return parsePageContent(`---\n${frontMatter}\n---\n\n${body}\n`, 'page-test');
}

const bad = (frontMatter: string, body?: string) => () => parse(frontMatter, body);

describe('structured cards', () => {
  it('reads a prose card, keeping its Markdown body verbatim', () => {
    const page = parse(`title: Horaires
sections:
  - heading: Horaire régulier
    text: |-
      Tous niveaux :

      - Jeudi : 20:00 – 22:00`);

    expect(page.sections).toEqual([
      {
        heading: 'Horaire régulier',
        text: 'Tous niveaux :\n\n- Jeudi : 20:00 – 22:00',
      },
    ]);
    expect(page.body).toBe('Un texte de présentation.');
  });

  it('reads a card whose intertitle links to another page', () => {
    const page = parse(`title: Cours
sections:
  - heading: Épée longue
    href: ../epee-longue/
    text: Tradition allemande.`);

    expect(page.sections[0]).toEqual({
      heading: 'Épée longue',
      href: '../epee-longue/',
      text: 'Tradition allemande.',
    });
  });

  it('reads a links card with every field of an entry', () => {
    const page = parse(`title: Armes
sections:
  - heading: Épée courte
    blocks:
      - text: Idéales pour commencer.
      - items:
          - label: Regenyei
            url: https://regenyei.com/
            note: milieu de gamme
            description: 'disponible en Europe'
          - title: Meyer – XVIe siècle
            links:
              - label: Livre papier
                url: https://paper.example/
              - label: Wiktenauer
                url: https://wiki.example/
            separator: ' / '
          - text: 'Cold steel (seulement pour les [dagues](https://cold.example/))'
          - label: etc…`);

    const [card] = page.sections as {
      blocks: { text?: string; items?: Record<string, unknown>[] }[];
    }[];

    expect(card).toEqual({
      heading: 'Épée courte',
      blocks: [
        { text: 'Idéales pour commencer.' },
        {
          items: [
            {
              label: 'Regenyei',
              url: 'https://regenyei.com/',
              note: 'milieu de gamme',
              description: 'disponible en Europe',
            },
            {
              title: 'Meyer – XVIe siècle',
              separator: ' / ',
              links: [
                { label: 'Livre papier', url: 'https://paper.example/' },
                { label: 'Wiktenauer', url: 'https://wiki.example/' },
              ],
            },
            { text: 'Cold steel (seulement pour les [dagues](https://cold.example/))' },
            { label: 'etc…' },
          ],
        },
      ],
    });
  });

  it('reads a grouped entry: a prefix and several links between parentheses', () => {
    const page = parse(`title: Armes
sections:
  - heading: Synthétiques
    blocks:
      - items:
          - prefix: Blackfencer
            separator: ', '
            grouped: true
            links:
              - label: UE
                url: https://ue.example/
              - label: Canada
                url: https://ca.example/`);

    const [card] = page.sections as { blocks: { items: unknown[] }[] }[];
    expect(card.blocks[0].items[0]).toEqual({
      prefix: 'Blackfencer',
      separator: ', ',
      grouped: true,
      links: [
        { label: 'UE', url: 'https://ue.example/' },
        { label: 'Canada', url: 'https://ca.example/' },
      ],
    });
  });

  it('reads a paragraph-layout card and a socials card', () => {
    const page = parse(`title: Sources
sections:
  - heading: Sources
    layout: paragraph
    blocks:
      - items:
          - label: Jude Lew
            url: https://lew.example/
  - heading: Nous suivre
    socials: true`);

    expect(page.sections).toEqual([
      {
        heading: 'Sources',
        layout: 'paragraph',
        blocks: [{ items: [{ label: 'Jude Lew', url: 'https://lew.example/' }] }],
      },
      { heading: 'Nous suivre', socials: true },
    ]);
  });

  it('accepts a card with an explicit socials: false', () => {
    const page = parse(`title: Contact
sections:
  - heading: Lieu
    socials: false
    text: Montréal.`);

    expect(page.sections[0]).toEqual({ heading: 'Lieu', text: 'Montréal.' });
  });

  it('carries a link and a presentation on a links card', () => {
    const page = parse(`title: Armes
sections:
  - heading: Sources
    href: ../epee-longue/
    layout: paragraph
    blocks:
      - items:
          - label: Wiktenauer
            url: https://wiki.example/`);

    expect(page.sections[0]).toEqual({
      heading: 'Sources',
      href: '../epee-longue/',
      layout: 'paragraph',
      blocks: [{ items: [{ label: 'Wiktenauer', url: 'https://wiki.example/' }] }],
    });
  });

  it('reads a venues card with its intro and outro', () => {
    const page = parse(`title: Contact
sections:
  - heading: Venez nous voir
    venues: true
    intro: Les cours ont lieu à plusieurs endroits.
    outro: Les heures sont ailleurs.`);

    expect(page.sections[0]).toEqual({
      heading: 'Venez nous voir',
      venues: true,
      intro: 'Les cours ont lieu à plusieurs endroits.',
      outro: 'Les heures sont ailleurs.',
    });
  });

  it('reads a bare venues card and a session card with a link and a layout', () => {
    const page = parse(`title: Contact
sections:
  - heading: Lieux
    venues: true
  - heading: Horaire régulier
    href: ../calendrier/
    layout: paragraph
    session: standard`);

    expect(page.sections[0]).toEqual({ heading: 'Lieux', venues: true });
    expect(page.sections[1]).toEqual({
      heading: 'Horaire régulier',
      href: '../calendrier/',
      layout: 'paragraph',
      session: 'standard',
      blocks: [],
    });
  });

  it('reads a session card, with its editor blocks or without any', () => {
    const page = parse(`title: Horaires
sections:
  - heading: Horaire régulier
    session: standard
    blocks:
      - text: '### Tarifs'
  - heading: Horaire d'été
    session: ete`);

    expect(page.sections[0]).toEqual({
      heading: 'Horaire régulier',
      session: 'standard',
      blocks: [{ text: '### Tarifs' }],
    });
    expect(page.sections[1]).toEqual({
      heading: "Horaire d'été",
      session: 'ete',
      blocks: [],
    });
  });

  it('rejects a venues card that also carries content', () => {
    expect(
      bad(`title: T
sections:
  - heading: H
    venues: true
    text: Recopié.`),
    ).toThrow(/must not give sections\[0\] content when it is a venues card/);
  });

  it('rejects an intro or outro outside a venues card', () => {
    expect(
      bad(`title: T
sections:
  - heading: H
    intro: Texte d'ouverture.
    text: A.`),
    ).toThrow(/may only give sections\[0\] an intro or an outro on a venues card/);
  });

  it('rejects a session card with an unknown session or a text', () => {
    expect(
      bad(`title: T
sections:
  - heading: H
    session: hiver`),
    ).toThrow(/needs sections\[0\]\.session to be standard or ete/);
    expect(
      bad(`title: T
sections:
  - heading: H
    session: standard
    text: Horaire recopié.`),
    ).toThrow(/must not give sections\[0\] a text when it is a session card/);
  });

  it('rejects a card that is both a session and a venues card', () => {
    expect(
      bad(`title: T
sections:
  - heading: H
    session: standard
    venues: true`),
    ).toThrow(/must not give sections\[0\] both a session and a venues flag/);
  });
});

describe('structured instructors', () => {
  it('reads a member with and without a photo credit', () => {
    const page = parse(
      `title: Équipe
instructors:
  - name: Philippe
    portrait: /photos/portrait-philippe-mandeville-gauthier.jpg
    alt: Philippe, une épée longue sur l'épaule
    bio: Il enseigne l'épée longue.
  - name: Jérôme
    portrait: /photos/portrait-jerome-vigeant.jpg
    alt: Jérôme
    credit: 'Photo : Sophie Baillargeon-Laporte'
    bio: |-
      Il enseigne depuis 1990.

      Un second paragraphe.`,
      '',
    );

    expect(page.instructors).toEqual([
      {
        name: 'Philippe',
        portrait: '/photos/portrait-philippe-mandeville-gauthier.jpg',
        alt: "Philippe, une épée longue sur l'épaule",
        bio: "Il enseigne l'épée longue.",
      },
      {
        name: 'Jérôme',
        portrait: '/photos/portrait-jerome-vigeant.jpg',
        alt: 'Jérôme',
        credit: 'Photo : Sophie Baillargeon-Laporte',
        bio: 'Il enseigne depuis 1990.\n\nUn second paragraphe.',
      },
    ]);
  });
});

describe('a page with no structure', () => {
  it('describes a portrait without an alt by the instructor name', () => {
    const page = parse(`title: Équipe
instructors:
  - name: Philippe
    portrait: /photos/portrait-philippe-mandeville-gauthier.jpg
    bio: Il enseigne l'épée longue.`);

    // Le champ n'est plus demandé à l'éditeur : le nom du membre décrit
    // l'image, plutôt qu'un alt vide que liraient les lecteurs d'écran.
    expect(page.instructors[0]?.alt).toBe('Philippe');
  });

  it('keeps a Markdown body only when it has one', () => {
    expect(parse('title: Accueil', 'Bonjour.').body).toBe('Bonjour.');
    expect(parse('title: Accueil').sections).toEqual([]);
  });

  it('refuses a page that is empty everywhere', () => {
    expect(bad('title: Vide', '')).toThrow(/must have a non-empty Markdown body/);
  });

  it('accepts an empty body when instructors carry the content', () => {
    const page = parse(
      `title: Équipe
instructors:
  - name: Philippe
    portrait: /photos/p.jpg
    alt: Philippe
    bio: Bio.`,
      '',
    );

    expect(page.body).toBe('');
  });

  it('refuses an `## ` left in the body of a page that declares sections', () => {
    expect(
      bad(
        `title: Rapière
sections:
  - heading: Sources
    text: Une source.`,
        'Intro.\n\n## Sources\n\nUne source.',
      ),
    ).toThrow(/must keep the body prose-only when it declares sections/);
  });
});

describe('malformed structure fails the build', () => {
  it('rejects a structured list that is not an array', () => {
    expect(bad('title: T\nsections: pas une liste')).toThrow(
      /must describe sections as a list of entries/,
    );
    expect(bad('title: T\ninstructors: 42')).toThrow(
      /must describe instructors as a list of entries/,
    );
    expect(bad('title: T\nsections:\n  - 42')).toThrow(
      /must describe sections\[0\] as named fields/,
    );
  });

  it('rejects a card without a usable heading', () => {
    expect(bad('title: T\nsections:\n  - text: Sans intertitre.')).toThrow(
      /needs a non-empty sections\[0\]\.heading/,
    );
    expect(bad("title: T\nsections:\n  - heading: ''\n    text: Vide.")).toThrow(
      /needs a non-empty sections\[0\]\.heading/,
    );
    expect(
      bad(`title: T
sections:
  - heading: |-
      Deux
      lignes
    text: A.`),
    ).toThrow(/must keep sections\[0\]\.heading on a single line/);
  });

  it('rejects an unknown layout', () => {
    expect(
      bad('title: T\nsections:\n  - heading: H\n    layout: grille\n    text: A.'),
    ).toThrow(/needs sections\[0\]\.layout to be bullet or paragraph/);
  });

  it('rejects a socials card that also carries content', () => {
    expect(
      bad(
        'title: T\nsections:\n  - heading: Nous suivre\n    socials: true\n    text: A.',
      ),
    ).toThrow(/must not give sections\[0\] content when it is a socials card/);
  });

  it('rejects a socials flag that is not a boolean', () => {
    expect(
      bad('title: T\nsections:\n  - heading: H\n    socials: peut-être\n    text: A.'),
    ).toThrow(/needs sections\[0\]\.socials to be true or false/);
  });

  it('rejects a card that is both prose and a block list', () => {
    expect(
      bad(`title: T
sections:
  - heading: H
    text: A.
    blocks:
      - text: B.`),
    ).toThrow(/must not give sections\[0\] both a text and a blocks list/);
  });

  it('rejects an empty block list', () => {
    expect(bad('title: T\nsections:\n  - heading: H\n    blocks: []')).toThrow(
      /needs at least one block in sections\[0\]\.blocks/,
    );
  });

  it('rejects a block that is both prose and an items list', () => {
    expect(
      bad(`title: T
sections:
  - heading: H
    blocks:
      - text: A.
        items:
          - text: B.`),
    ).toThrow(/must not give sections\[0\]\.blocks\[0\] both a text and an items list/);
  });

  it('rejects a block with neither prose nor items', () => {
    expect(
      bad('title: T\nsections:\n  - heading: H\n    blocks:\n      - vide: oui'),
    ).toThrow(/needs sections\[0\]\.blocks\[0\] to hold either a text or an items list/);
  });

  it('rejects an empty items list', () => {
    expect(
      bad('title: T\nsections:\n  - heading: H\n    blocks:\n      - items: []'),
    ).toThrow(/needs at least one link in sections\[0\]\.blocks\[0\]\.items/);
  });

  it('rejects an unsafe link', () => {
    expect(
      bad(`title: T
sections:
  - heading: H
    blocks:
      - items:
          - label: Piège
            url: 'javascript:alert(1)'`),
    ).toThrow(/needs sections\[0\]\.blocks\[0\]\.items\[0\]\.url to be a safe link/);
  });

  it('rejects an empty link list inside an entry', () => {
    expect(
      bad(`title: T
sections:
  - heading: H
    blocks:
      - items:
          - title: Meyer
            links: []`),
    ).toThrow(/needs at least one link in sections\[0\]\.blocks\[0\]\.items\[0\]\.links/);
  });

  it('rejects an entry that carries both a label and a links list', () => {
    expect(
      bad(`title: T
sections:
  - heading: H
    blocks:
      - items:
          - label: Meyer
            url: https://a.example/
            links:
              - label: B
                url: https://b.example/`),
    ).toThrow(
      /must not give sections\[0\]\.blocks\[0\]\.items\[0\] both a label and a links list/,
    );
  });

  it('rejects an entry that carries both a text and a label', () => {
    expect(
      bad(`title: T
sections:
  - heading: H
    blocks:
      - items:
          - text: Verbatim.
            label: Meyer
            url: https://a.example/`),
    ).toThrow(
      /must not give sections\[0\]\.blocks\[0\]\.items\[0\] both a text and a label or links/,
    );
  });

  it('rejects an entry with nothing renderable', () => {
    expect(
      bad(
        'title: T\nsections:\n  - heading: H\n    blocks:\n      - items:\n          - prefix: Nu',
      ),
    ).toThrow(
      /needs sections\[0\]\.blocks\[0\]\.items\[0\] to carry a label, a links list or a text/,
    );
  });

  it('rejects brackets in a label, which would break the composed link', () => {
    expect(
      bad(`title: T
sections:
  - heading: H
    blocks:
      - items:
          - label: 'Meyer [1570]'
            url: https://a.example/`),
    ).toThrow(
      /must not put brackets inside sections\[0\]\.blocks\[0\]\.items\[0\]\.label/,
    );
  });

  it('rejects an empty separator and a separator that is not a string', () => {
    // Les espaces d'un séparateur comptent, donc la valeur est gardée telle
    // quelle — mais une valeur vide ne sépare rien.
    expect(
      bad(`title: T
sections:
  - heading: H
    blocks:
      - items:
          - label: A
            url: https://a.example/
            separator: '   '`),
    ).toThrow(/needs a non-empty sections\[0\]\.blocks\[0\]\.items\[0\]\.separator/);
    expect(
      bad(`title: T
sections:
  - heading: H
    blocks:
      - items:
          - label: A
            url: https://a.example/
            separator: 42`),
    ).toThrow(/needs a non-empty sections\[0\]\.blocks\[0\]\.items\[0\]\.separator/);
  });

  it('rejects a grouped flag that is not a boolean', () => {
    expect(
      bad(`title: T
sections:
  - heading: H
    blocks:
      - items:
          - label: A
            url: https://a.example/
            grouped: oui`),
    ).toThrow(
      /needs sections\[0\]\.blocks\[0\]\.items\[0\]\.grouped to be true or false/,
    );
  });

  it('rejects a level-2 heading or raw HTML inside a card text', () => {
    expect(
      bad('title: T\nsections:\n  - heading: H\n    text: "## Titre caché"'),
    ).toThrow(/must not put a level-1 or level-2 heading inside sections\[0\]\.text/);
    expect(
      bad("title: T\nsections:\n  - heading: H\n    text: '<span>x</span>'"),
    ).toThrow(/must not put raw HTML inside sections\[0\]\.text/);
  });

  it('rejects a multi-line note or description on an entry', () => {
    expect(
      bad(`title: T
sections:
  - heading: H
    blocks:
      - items:
          - label: A
            url: https://a.example/
            note: "deux\\nlignes"`),
    ).toThrow(/must keep sections\[0\]\.blocks\[0\]\.items\[0\]\.note on a single line/);
  });

  it('rejects a portrait that is not a club photo', () => {
    expect(
      bad(`title: T
instructors:
  - name: A
    portrait: https://example.com/a.jpg
    alt: A
    bio: Bio.`),
    ).toThrow(/must point instructors\[0\]\.portrait at a club photo under \/photos\//);
  });

  it('rejects a page that declares both cards and instructors', () => {
    expect(
      bad(`title: T
sections:
  - heading: H
    text: A.
instructors:
  - name: A
    portrait: /photos/a.jpg
    alt: A
    bio: Bio.`),
    ).toThrow(/must not declare both sections and instructors/);
  });

  it('rejects a structured field that is an array where a mapping is expected', () => {
    expect(bad('title: T\nsections:\n  - - imbriqué')).toThrow(
      /must describe sections\[0\] as named fields/,
    );
  });
});
