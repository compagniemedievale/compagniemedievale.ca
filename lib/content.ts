import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import matter from 'gray-matter';

export function parseHomeContent(source: string) {
  const parsed = matter(source);
  const data: unknown = parsed.data;

  if (
    typeof data !== 'object' ||
    data === null ||
    !('title' in data) ||
    typeof data.title !== 'string' ||
    !data.title.trim()
  ) {
    throw new Error(
      'content/fr/home.md must have a non-empty title in YAML front matter.',
    );
  }

  const body = parsed.content.trim();
  if (!body) {
    throw new Error('content/fr/home.md must have a non-empty Markdown body.');
  }

  return { title: data.title.trim(), body };
}

export async function readHomeContent() {
  const source = await readFile(resolve(process.cwd(), 'content/fr/home.md'), 'utf8');
  return parseHomeContent(source);
}
