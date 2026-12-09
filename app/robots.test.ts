import { describe, expect, it } from 'vitest';
import robots from './robots.ts';

const homeUrl = 'https://compagniemedievale.github.io/compagniemedievale.ca/';

describe('robots', () => {
  it('allows the whole public site and announces the sitemap at its absolute address', () => {
    expect(robots()).toEqual({
      rules: { userAgent: '*', allow: '/' },
      sitemap: `${homeUrl}sitemap.xml`,
    });
  });
});
