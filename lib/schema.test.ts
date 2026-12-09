import { describe, expect, it } from 'vitest';
import { organizationSchema } from './schema.ts';

const homeUrl = 'https://compagniemedievale.github.io/compagniemedievale.ca/';

describe('organization schema', () => {
  it('describes the club with its public profiles', () => {
    const schema = JSON.parse(organizationSchema()) as Record<string, unknown>;

    expect(schema['@type']).toBe('Organization');
    expect(schema.name).toBe('La Compagnie Médiévale');
    expect(schema.url).toBe(homeUrl);
    expect(schema.logo).toBe(`${homeUrl}icon-512.png`);
    expect(schema.foundingDate).toBe('1995');
    expect(schema.sameAs).toContain('https://www.facebook.com/compagniemedievale.mtl');
    expect(schema.sameAs).toContain('https://www.instagram.com/lacompagniemedievale/');
  });

  it('serializes without breaking its host script tag', () => {
    expect(organizationSchema()).not.toMatch(/<\/script/i);
  });
});
