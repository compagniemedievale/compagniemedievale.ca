import { readFile, readdir } from 'node:fs/promises';
import { describe, expect, it, vi } from 'vitest';
import {
  parseHomeContent,
  parsePageContent,
  readHomeContent,
  readPageContent,
  readPageSlugs,
} from './content.ts';

vi.mock('node:fs/promises', () => ({ readFile: vi.fn(), readdir: vi.fn() }));

const validContent = `---
title: Bonjour le club
---

Un message **éditable**.
`;

describe('home content', () => {
  it('reads the same Markdown file that Pages CMS exposes', async () => {
    vi.mocked(readFile).mockResolvedValue(validContent);
    await expect(readHomeContent()).resolves.toEqual({
      title: 'Bonjour le club',
      body: 'Un message **éditable**.',
      sections: [],
      instructors: [],
    });
    expect(readFile).toHaveBeenLastCalledWith(
      expect.stringContaining('/content/home.md'),
      'utf8',
    );
  });

  it.each([
    ['missing front matter', 'Un message sans titre.'],
    [
      'missing title',
      `---
other: value
---
Un message.`,
    ],
    [
      'empty title',
      `---
title: ""
---
Un message.`,
    ],
    [
      'blank title',
      `---
title: "   "
---
Un message.`,
    ],
    [
      'numeric title',
      `---
title: 42
---
Un message.`,
    ],
    [
      'null front matter',
      `---
null
---
Un message.`,
    ],
    [
      'scalar front matter',
      `---
42
---
Un message.`,
    ],
  ])('rejects %s before publication', (_name, source) => {
    expect(() => parseHomeContent(source)).toThrow(/non-empty title/);
  });

  it('rejects an empty Markdown body', () => {
    expect(() =>
      parseHomeContent(`---
title: Bonjour
---

`),
    ).toThrow(/non-empty Markdown body/);
  });

  it('does not hide a missing content file', async () => {
    vi.mocked(readFile).mockRejectedValue(new Error('ENOENT'));
    await expect(readHomeContent()).rejects.toThrow('ENOENT');
  });
});

describe('migrated pages', () => {
  it('reads one page by its slug, from the content folder', async () => {
    vi.mocked(readFile).mockResolvedValue(validContent);

    await expect(readPageContent('epee-longue')).resolves.toEqual({
      title: 'Bonjour le club',
      body: 'Un message **éditable**.',
      sections: [],
      instructors: [],
    });
    expect(readFile).toHaveBeenLastCalledWith(
      expect.stringContaining('/content/epee-longue.md'),
      'utf8',
    );
  });

  it.each(['epee longue', '../home', '', 'Épée-longue', 'Home'])(
    'refuses the unsupported slug %j',
    async (slug) => {
      await expect(readPageContent(slug)).rejects.toThrow(/Unsupported content slug/);
      expect(readFile).not.toHaveBeenCalled();
    },
  );

  it('reads the SEO description written in the front matter, trimmed', async () => {
    vi.mocked(readFile).mockResolvedValue(`---
title: Épée longue
description: L'épée longue selon la tradition allemande.
---

La tradition **allemande**.
`);

    await expect(readPageContent('epee-longue')).resolves.toMatchObject({
      title: 'Épée longue',
      description: "L'épée longue selon la tradition allemande.",
    });
  });

  it('keeps the SEO description on a single line, like a META tag', () => {
    expect(() =>
      parsePageContent(
        `---
title: Épée longue
description: |-
  Une description
  sur deux lignes.
---

La tradition allemande.
`,
        'epee-longue',
      ),
    ).toThrow(/single line/);
  });

  it('keeps the description optional, for a page created in the CMS without one', () => {
    expect(parseHomeContent(validContent)).not.toHaveProperty('description');
  });

  it('names the offending file when a migrated page is invalid', () => {
    expect(() => parsePageContent('Pas de titre.', 'calendrier')).toThrow(
      /content\/calendrier.md must have a non-empty title/,
    );
    expect(() =>
      parsePageContent(
        `---
title: Calendrier
---
`,
        'calendrier',
      ),
    ).toThrow(/content\/calendrier.md must have a non-empty Markdown body/);
  });

  it('lists every routed page, sorted, without the home entry', async () => {
    vi.mocked(readdir).mockResolvedValue([
      'rapiere.md',
      'home.md',
      'epee-longue.md',
      'notes.txt',
    ] as unknown as Awaited<ReturnType<typeof readdir>>);

    await expect(readPageSlugs()).resolves.toEqual(['epee-longue', 'rapiere']);
    expect(readdir).toHaveBeenLastCalledWith(expect.stringContaining('/content'));
  });
});
