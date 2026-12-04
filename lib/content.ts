import { readdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import matter from 'gray-matter';

export type PageContent = {
  title: string;
  body: string;
};

// French is the source language; optional translations would live in
// content/en/<slug>.md, paired by the same slug.
const contentDir = 'content/fr';
const extension = '.md';

// The home page is rendered at the site root by app/page.tsx; every other
// Markdown file in content/fr becomes its own route, /<slug>/.
const homeSlug = 'home';

// Route slugs stay URL-safe so a typo in a filename cannot reach the router.
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function contentPath(slug: string): string {
  return `${contentDir}/${slug}${extension}`;
}

/**
 * Validates one Markdown page before publication: a missing or empty title or
 * body fails the build instead of publishing a blank page.
 */
export function parsePageContent(source: string, slug: string): PageContent {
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
      `${contentPath(slug)} must have a non-empty title in YAML front matter.`,
    );
  }

  const body = parsed.content.trim();
  if (!body) {
    throw new Error(`${contentPath(slug)} must have a non-empty Markdown body.`);
  }

  return { title: data.title.trim(), body };
}

export async function readPageContent(slug: string): Promise<PageContent> {
  if (!slugPattern.test(slug)) {
    throw new Error(`Unsupported content slug: ${slug}`);
  }

  const source = await readFile(resolve(process.cwd(), contentPath(slug)), 'utf8');

  return parsePageContent(source, slug);
}

/**
 * Every page served at /<slug>/, in stable order. The home page is excluded
 * because app/page.tsx already renders it at the site root.
 */
export async function readPageSlugs(): Promise<string[]> {
  const entries = await readdir(resolve(process.cwd(), contentDir));

  return entries
    .filter((name) => name.endsWith(extension) && name !== `${homeSlug}${extension}`)
    .map((name) => name.slice(0, -extension.length))
    .sort();
}

export function parseHomeContent(source: string): PageContent {
  return parsePageContent(source, homeSlug);
}

export async function readHomeContent(): Promise<PageContent> {
  return readPageContent(homeSlug);
}
