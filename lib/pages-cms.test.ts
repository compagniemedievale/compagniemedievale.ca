import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { load } from 'js-yaml';
import { describe, expect, it } from 'vitest';

type CmsField = {
  name?: string;
  component?: string;
  fields?: CmsField[];
  blocks?: { name: string; component?: string; fields?: CmsField[] }[];
};

type CmsEntry = {
  name: string;
  type: 'group' | 'file' | 'collection';
  path?: string;
  items?: CmsEntry[];
  fields?: CmsField[];
};

type CmsConfig = {
  content: CmsEntry[];
  components?: Record<string, { fields?: CmsField[] }>;
};

function flattenEntries(entries: CmsEntry[]): CmsEntry[] {
  return entries.flatMap((entry) =>
    entry.type === 'group' ? flattenEntries(entry.items ?? []) : [entry],
  );
}

function collectComponentRefs(fields: CmsField[] = []): string[] {
  const refs: string[] = [];

  for (const field of fields) {
    if (field.component) {
      refs.push(field.component);
    }
    if (field.fields) {
      refs.push(...collectComponentRefs(field.fields));
    }
    for (const block of field.blocks ?? []) {
      if (block.component) {
        refs.push(block.component);
      }
      if (block.fields) {
        refs.push(...collectComponentRefs(block.fields));
      }
    }
  }

  return refs;
}

describe('.pages.yml configuration', () => {
  const raw = readFileSync(resolve(process.cwd(), '.pages.yml'), 'utf8');
  const config = load(raw) as CmsConfig;
  const entries = flattenEntries(config.content);
  const componentNames = new Set(Object.keys(config.components ?? {}));

  it('organizes the sidebar into the site information-architecture groups', () => {
    expect(config.content.map((group) => group.name)).toEqual([
      'site-donnees',
      'cours-disciplines',
      'le-club',
      'equipement-lecture',
    ]);
  });

  it('gives every entry a unique name and resolves every component reference', () => {
    const names = entries.map((entry) => entry.name);
    expect(new Set(names).size).toBe(names.length);

    for (const entry of entries) {
      for (const ref of collectComponentRefs(entry.fields)) {
        expect(componentNames.has(ref), `Missing component ${ref} in ${entry.name}`).toBe(
          true,
        );
      }
    }

    for (const [name, component] of Object.entries(config.components ?? {})) {
      for (const ref of collectComponentRefs(component.fields)) {
        expect(
          componentNames.has(ref),
          `Missing component ${ref} in components.${name}`,
        ).toBe(true);
      }
    }
  });

  it('maps every content/ file 1-to-1 with no missing or duplicated files', () => {
    const diskFiles = readdirSync(resolve(process.cwd(), 'content'))
      .filter((name) => name.endsWith('.md') || name.endsWith('.yml'))
      .map((name) => `content/${name}`)
      .sort();

    const cmsPaths = entries
      .flatMap((entry) =>
        entry.type === 'file' && entry.path !== undefined ? [entry.path] : [],
      )
      .sort();

    expect(cmsPaths).toEqual(diskFiles);
  });
});
