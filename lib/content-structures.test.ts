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

  it('reads Contact block cards discriminated by kind', () => {
    const page = parse(`title: Contact
sections:
  - kind: venues
    heading: Venez nous voir
    intro: Les cours ont lieu à plusieurs endroits.
    outro: Les heures sont ailleurs.
  - kind: text
    heading: Courriel
    text: '- [courriel](mailto:a@example.com)'
  - kind: socials
    heading: Nous suivre`);

    expect(page.sections).toEqual([
      {
        heading: 'Venez nous voir',
        venues: true,
        intro: 'Les cours ont lieu à plusieurs endroits.',
        outro: 'Les heures sont ailleurs.',
      },
      { heading: 'Courriel', text: '- [courriel](mailto:a@example.com)' },
      { heading: 'Nous suivre', socials: true },
    ]);
  });

  it('accepts explicit socials and venues flags as well as a bare venues card', () => {
    const page = parse(`title: Contact
sections:
  - heading: Lieu
    socials: false
    venues: false
    text: Montréal.
  - heading: Lieux
    venues: true
  - heading: Nous suivre
    socials: true`);

    expect(page.sections).toEqual([
      { heading: 'Lieu', text: 'Montréal.' },
      { heading: 'Lieux', venues: true },
      { heading: 'Nous suivre', socials: true },
    ]);
  });

  it('reads a session card, with its tariffs text, with an href, or bare', () => {
    const page = parse(`title: Horaires
sections:
  - heading: Horaire régulier
    session: standard
    href: ../calendrier/
    text: |-
      ### Tarifs

      - Session : 150$
  - heading: Horaire d'été
    session: ete`);

    expect(page.sections).toEqual([
      {
        heading: 'Horaire régulier',
        session: 'standard',
        href: '../calendrier/',
        text: '### Tarifs\n\n- Session : 150$',
      },
      {
        heading: "Horaire d'été",
        session: 'ete',
      },
    ]);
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

  it('rejects an unknown card kind or kind combined with legacy flags', () => {
    expect(
      bad(`title: T
sections:
  - kind: galerie
    heading: H
    text: A.`),
    ).toThrow(/needs sections\[0\]\.kind to be text, venues or socials/);

    expect(
      bad(`title: T
sections:
  - kind: text
    heading: H
    socials: true`),
    ).toThrow(
      /must not combine sections\[0\]\.kind with socials, venues or session flags/,
    );
  });

  it('rejects a session card with an unknown session or combined with venues or socials', () => {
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
    venues: true`),
    ).toThrow(/must not give sections\[0\] both a session and a venues flag/);

    expect(
      bad(`title: T
sections:
  - heading: H
    socials: true
    session: standard`),
    ).toThrow(
      /must not combine sections\[0\] as a socials card with a session or venues flag/,
    );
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

  it('rejects a socials card that also carries content', () => {
    expect(
      bad(
        'title: T\nsections:\n  - heading: Nous suivre\n    socials: true\n    text: A.',
      ),
    ).toThrow(/must not give sections\[0\] content when it is a socials card/);
  });

  it('rejects a socials or venues flag that is not a boolean', () => {
    expect(
      bad('title: T\nsections:\n  - heading: H\n    socials: peut-être\n    text: A.'),
    ).toThrow(/needs sections\[0\]\.socials to be true or false/);
    expect(
      bad('title: T\nsections:\n  - heading: H\n    venues: oui\n    text: A.'),
    ).toThrow(/needs sections\[0\]\.venues to be true or false/);
  });

  it('rejects an unsafe href or an unsafe Markdown link protocol inside a card', () => {
    expect(
      bad(`title: T
sections:
  - heading: H
    href: 'javascript:alert(1)'
    text: A.`),
    ).toThrow(/needs sections\[0\]\.href to be a safe link/);

    expect(
      bad(`title: T
sections:
  - heading: H
    text: '[Piège](javascript:alert(1))'`),
    ).toThrow(/must not put an unsafe link protocol inside sections\[0\]\.text/);
  });

  it('rejects brackets in an instructor name, which would break portrait Markdown', () => {
    expect(
      bad(`title: T
instructors:
  - name: 'Meyer [1570]'
    portrait: /photos/a.jpg
    bio: Bio.`),
    ).toThrow(/must not put brackets inside instructors\[0\]\.name/);
  });

  it('rejects a level-2 heading or raw HTML inside a card text', () => {
    expect(
      bad('title: T\nsections:\n  - heading: H\n    text: "## Titre caché"'),
    ).toThrow(/must not put a level-1 or level-2 heading inside sections\[0\]\.text/);
    expect(
      bad("title: T\nsections:\n  - heading: H\n    text: '<span>x</span>'"),
    ).toThrow(/must not put raw HTML inside sections\[0\]\.text/);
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
