import { describe, expect, it } from 'vitest';
import { clubVenues, venue } from './venues.ts';

describe('clubVenues', () => {
  it('gives every club venue a valid Google Maps search URL', () => {
    expect(clubVenues.length).toBeGreaterThanOrEqual(6);

    for (const v of clubVenues) {
      const url = new URL(v.mapsUrl);
      expect(url.origin).toBe('https://www.google.com');
      expect(url.pathname).toBe('/maps/search/');
      expect(url.searchParams.get('api')).toBe('1');
      expect(url.searchParams.get('query')?.trim().length).toBeGreaterThan(5);
    }
  });

  it('uses exact coordinates for Parc du Père Marquette and exact street addresses for gyms', () => {
    expect(new URL(venue('parc-pere-marquette').mapsUrl).searchParams.get('query')).toBe(
      '45.539681, -73.590598',
    );
    expect(
      new URL(venue('centre-du-plateau').mapsUrl).searchParams.get('query'),
    ).toContain('2275 Bd Saint-Joseph E');
    expect(
      new URL(venue('college-rosemont').mapsUrl).searchParams.get('query'),
    ).toContain('6400 16e Avenue');
    expect(new URL(venue('st-brendan').mapsUrl).searchParams.get('query')).toContain(
      '5740 15e Avenue',
    );
  });

  it('knows how to get to the venues that carry directions', () => {
    expect(venue('parc-pere-marquette').gettingThere).toContain('Marquette/Rosemont');
    expect(venue('centre-st-lambert').gettingThere).toBeUndefined();
  });

  it('carries the season of each venue', () => {
    expect(venue('st-brendan').when).toBe("toute l'année");
    expect(venue('centre-du-plateau').when).toBe("de l'automne au printemps");
    expect(venue('parc-pere-marquette').when).toBe("l'été, en plein air");
  });
});
