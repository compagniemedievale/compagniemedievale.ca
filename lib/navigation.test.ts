import { describe, expect, it } from 'vitest';
import {
  coverageProblems,
  headerPages,
  homePage,
  navGroups,
  navPages,
  navSlugs,
  pageHref,
} from './navigation.ts';

describe('navigation menu', () => {
  it('gives every group non-empty pages and unique labels', () => {
    const labels = navGroups.map((group) => group.label);

    expect(new Set(labels).size).toBe(labels.length);
    for (const group of navGroups) {
      expect(group.pages.length).toBeGreaterThan(0);
    }
  });

  it('lists every page exactly once across the groups', () => {
    const slugs = navSlugs();
    const unique = new Set(slugs);

    expect(unique.size).toBe(slugs.length);
    // Le menu du club couvre les 16 pages migrées, plus l'accueil servi
    // par app/page.tsx.
    expect(slugs.length).toBe(16);
    expect(homePage.slug).toBe('');
  });

  it('exposes the same pages flat and grouped', () => {
    expect(navPages().map((page) => page.slug)).toEqual(navSlugs());
  });

  it('keeps individual course discipline pages out of the top header bar', () => {
    const slugs = headerPages.map((page) => page.slug);
    expect(slugs).toEqual([
      'activites-proposees',
      'equipe-dinstructeurs',
      'calendrier',
      'politiques',
      'contact',
    ]);
  });

  it('prefixes every menu link with the build base path', () => {
    expect(pageHref('')).toBe('/compagniemedievale.ca/');
    expect(pageHref('epee-longue')).toBe('/compagniemedievale.ca/epee-longue/');
  });

  it('honours the PR-preview base path override', () => {
    const previous = process.env.NEXT_PUBLIC_BASE_PATH;

    process.env.NEXT_PUBLIC_BASE_PATH = '/compagniemedievale.ca/pr-preview/pr-7';
    try {
      expect(pageHref('contact')).toBe('/compagniemedievale.ca/pr-preview/pr-7/contact/');
    } finally {
      if (previous === undefined) {
        delete process.env.NEXT_PUBLIC_BASE_PATH;
      } else {
        process.env.NEXT_PUBLIC_BASE_PATH = previous;
      }
    }
  });

  it('reports no problem when the menu covers the served pages exactly', () => {
    expect(coverageProblems(navSlugs(), navSlugs())).toEqual([]);
  });

  it('reports a served page missing from the menu', () => {
    const problems = coverageProblems([...navSlugs(), 'page-orpheline'], navSlugs());

    expect(problems).toEqual([
      'content/fr/page-orpheline.md is served but missing from the navigation menu.',
    ]);
  });

  it('reports a menu page that no content file backs', () => {
    const problems = coverageProblems(navSlugs().slice(1), navSlugs());

    expect(problems).toEqual([
      'The navigation menu lists activites-proposees, but content/fr/activites-proposees.md does not exist.',
    ]);
  });

  it('reports a page listed twice in the menu', () => {
    const menu = [...navSlugs(), navSlugs()[0]];
    const problems = coverageProblems(navSlugs(), menu);

    expect(problems).toEqual(['The navigation menu lists activites-proposees 2 times.']);
  });
});
