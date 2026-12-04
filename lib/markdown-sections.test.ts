import { describe, expect, it } from 'vitest';
import { sectionHeadingLink, splitMarkdownSections } from './markdown-sections.ts';

describe('splitMarkdownSections', () => {
  it('returns the full body as intro when there are no level-2 headings', () => {
    const result = splitMarkdownSections('Un simple paragraphe.\n\nUn second.');
    expect(result).toEqual({
      intro: 'Un simple paragraphe.\n\nUn second.',
      sections: [],
    });
  });

  it('splits intro and level-2 sections while keeping level-3 subheadings inside', () => {
    const body = [
      'Introduction courte.',
      '',
      '## Section un',
      'Texte un.',
      '### Sous-section',
      'Détail.',
      '',
      '## Section deux',
      'Texte deux.',
    ].join('\n');

    const result = splitMarkdownSections(body);
    expect(result.intro).toBe('Introduction courte.');
    expect(result.sections).toEqual([
      '## Section un\nTexte un.\n### Sous-section\nDétail.',
      '## Section deux\nTexte deux.',
    ]);
  });

  it('handles pages starting directly with a level-2 heading', () => {
    const result = splitMarkdownSections('## Premier\nContenu.');
    expect(result.intro).toBe('');
    expect(result.sections).toEqual(['## Premier\nContenu.']);
  });

  it('drops empty level-2 sections that have only a heading and no body', () => {
    const body = 'Texte sur la rapière.\n\n## Sources\n\n   ';
    const result = splitMarkdownSections(body);
    expect(result).toEqual({
      intro: 'Texte sur la rapière.',
      sections: [],
    });
  });

  it('ignores level-2 headings inside fenced code blocks', () => {
    const body = [
      'Avant.',
      '```md',
      '## Pas une section',
      '```',
      '## Vraie section',
      'Suite.',
    ].join('\n');

    const result = splitMarkdownSections(body);
    expect(result.intro).toBe('Avant.\n```md\n## Pas une section\n```');
    expect(result.sections).toEqual(['## Vraie section\nSuite.']);
  });
});

describe('sectionHeadingLink', () => {
  it('extracts relative or https links from level-2 heading links', () => {
    expect(sectionHeadingLink('## [Épée longue](../epee-longue/)\n\nTexte.')).toEqual({
      label: 'Épée longue',
      href: '../epee-longue/',
    });
    expect(sectionHeadingLink('## [Source](https://example.org)\n\nTexte.')).toEqual({
      label: 'Source',
      href: 'https://example.org',
    });
  });

  it('ignores plain headings and unsafe protocols', () => {
    expect(sectionHeadingLink('## Déroulement des cours\n\nTexte.')).toBeUndefined();
    expect(
      sectionHeadingLink('## [Piège](javascript:alert(1))\n\nTexte.'),
    ).toBeUndefined();
  });
});
