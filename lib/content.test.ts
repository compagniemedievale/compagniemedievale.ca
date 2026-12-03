import { readFile } from 'node:fs/promises';
import { describe, expect, it, vi } from 'vitest';
import { parseHomeContent, readHomeContent } from './content.ts';

vi.mock('node:fs/promises', () => ({ readFile: vi.fn() }));

const validContent = '---\ntitle: Bonjour le club\n---\n\nUn message **éditable**.\n';

describe('home content', () => {
  it('reads the same Markdown file that Pages CMS exposes', async () => {
    vi.mocked(readFile).mockResolvedValue(validContent);
    await expect(readHomeContent()).resolves.toEqual({
      title: 'Bonjour le club',
      body: 'Un message **éditable**.',
    });
    expect(readFile).toHaveBeenLastCalledWith(
      expect.stringContaining('/content/fr/home.md'),
      'utf8',
    );
  });

  it.each([
    ['missing front matter', 'Un message sans titre.'],
    ['missing title', '---\nother: value\n---\nUn message.'],
    ['empty title', '---\ntitle: ""\n---\nUn message.'],
    ['blank title', '---\ntitle: "   "\n---\nUn message.'],
    ['numeric title', '---\ntitle: 42\n---\nUn message.'],
    ['null front matter', '---\nnull\n---\nUn message.'],
    ['scalar front matter', '---\n42\n---\nUn message.'],
  ])('rejects %s before publication', (_name, source) => {
    expect(() => parseHomeContent(source)).toThrow(/non-empty title/);
  });

  it('rejects an empty Markdown body', () => {
    expect(() => parseHomeContent('---\ntitle: Bonjour\n---\n\n')).toThrow(
      /non-empty Markdown body/,
    );
  });

  it('does not hide a missing content file', async () => {
    vi.mocked(readFile).mockRejectedValue(new Error('ENOENT'));
    await expect(readHomeContent()).rejects.toThrow('ENOENT');
  });
});
