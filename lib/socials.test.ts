import { describe, expect, it } from 'vitest';
import { clubSocials, socialChannels } from './socials.ts';

describe('clubSocials', () => {
  it('lists all 7 official club destinations with unique ids and URLs', () => {
    expect(clubSocials).toHaveLength(7);
    expect(new Set(clubSocials.map((item) => item.id)).size).toBe(7);
    expect(new Set(clubSocials.map((item) => item.href)).size).toBe(7);
  });

  it('distinguishes the Facebook page and discussion group by label and icon', () => {
    const fb = clubSocials.filter((item) => item.href.includes('facebook.com'));
    expect(fb).toHaveLength(2);
    expect(fb[0]?.label).toContain('Page');
    expect(fb[1]?.label).toContain('Groupe');
    expect(fb[0]?.icon).not.toBe(fb[1]?.icon);
  });

  it('exposes the 6 non-email social channels for the Contact section', () => {
    expect(socialChannels).toHaveLength(6);
    expect(socialChannels.every((item) => item.href.startsWith('https://'))).toBe(true);
  });
});
