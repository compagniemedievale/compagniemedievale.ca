import { describe, expect, it } from 'vitest';
import { clubVenues } from './venues.ts';

describe('clubVenues', () => {
  it('gives every club venue a valid Google Maps search URL', () => {
    const entries = Object.values(clubVenues);
    expect(entries.length).toBeGreaterThanOrEqual(6);

    for (const venue of entries) {
      const url = new URL(venue.mapsUrl);
      expect(url.origin).toBe('https://www.google.com');
      expect(url.pathname).toBe('/maps/search/');
      expect(url.searchParams.get('api')).toBe('1');
      expect(url.searchParams.get('query')?.trim().length).toBeGreaterThan(5);
    }
  });

  it('uses exact coordinates for Parc du Père Marquette and exact street addresses for gyms', () => {
    expect(new URL(clubVenues.pereMarquette.mapsUrl).searchParams.get('query')).toBe(
      '45.539681, -73.590598',
    );
    expect(new URL(clubVenues.plateau.mapsUrl).searchParams.get('query')).toContain(
      '2275 Bd Saint-Joseph E',
    );
    expect(new URL(clubVenues.rosemont.mapsUrl).searchParams.get('query')).toContain(
      '6400 16e Avenue',
    );
    expect(new URL(clubVenues.stBrendan.mapsUrl).searchParams.get('query')).toContain(
      '5740 15e Avenue',
    );
  });
});
