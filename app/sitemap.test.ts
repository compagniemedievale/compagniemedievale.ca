import { describe, expect, it, vi } from 'vitest';
import { readPageSlugs } from '../lib/content.ts';
import sitemap from './sitemap.ts';

vi.mock('../lib/content.ts', () => ({ readPageSlugs: vi.fn() }));

const origin = 'https://compagniemedievale.github.io';

describe('sitemap', () => {
  it('lists the home page first, then every served page, at absolute addresses', async () => {
    vi.mocked(readPageSlugs).mockResolvedValue(['contact', 'epee-longue']);

    await expect(sitemap()).resolves.toEqual([
      {
        url: `${origin}/compagniemedievale.ca/`,
        changeFrequency: 'daily',
        priority: 1,
      },
      {
        url: `${origin}/compagniemedievale.ca/contact/`,
        changeFrequency: 'monthly',
        priority: 0.5,
      },
      {
        url: `${origin}/compagniemedievale.ca/epee-longue/`,
        changeFrequency: 'monthly',
        priority: 0.5,
      },
    ]);
  });
});
