import { describe, expect, it } from 'vitest';
import { buildManifest, isEventsManifest } from './events-sync.ts';
import type { Occurrence } from './ics.ts';

/** Des occurrences telles que la lecture du calendrier en rend. */
function occurrenceOf(start: number, title: string): Occurrence {
  return {
    start,
    dateOnly: false,
    title,
    location: 'Collège Rosemont',
    description: 'Groupe 7',
  };
}

describe('buildManifest', () => {
  it('keeps the soonest events, up to the cap, with its generation date', () => {
    const manifest = buildManifest(
      [
        occurrenceOf(Date.UTC(2026, 11, 18, 0, 30), 'Pratique du 17'),
        occurrenceOf(Date.UTC(2026, 11, 11, 0, 30), 'Pratique du 10'),
        occurrenceOf(Date.UTC(2026, 11, 25, 0, 30), 'Pratique du 24'),
      ],
      'https://calendar.google.com/calendar/ical/x/public/basic.ics',
      '2026-12-16T12:00:00.000Z',
      2,
    );

    expect(manifest).toEqual({
      syncedAt: '2026-12-16T12:00:00.000Z',
      source: 'https://calendar.google.com/calendar/ical/x/public/basic.ics',
      events: [
        expect.objectContaining({ title: 'Pratique du 10' }),
        expect.objectContaining({ title: 'Pratique du 17' }),
      ],
    });
  });

  it('carries only the fields the home page shows', () => {
    const manifest = buildManifest(
      [occurrenceOf(Date.UTC(2026, 11, 18, 0, 30), 'Pratique')],
      'source',
      '2026-12-16T12:00:00.000Z',
      8,
    );

    expect(Object.keys(manifest.events[0] ?? {}).sort()).toEqual([
      'dateOnly',
      'description',
      'location',
      'start',
      'title',
    ]);
  });

  it('builds an empty manifest when the calendar has nothing upcoming', () => {
    const manifest = buildManifest([], 'source', '2026-12-16T12:00:00.000Z', 8);

    expect(manifest.events).toEqual([]);
    expect(manifest.syncedAt).toBe('2026-12-16T12:00:00.000Z');
  });
});

describe('isEventsManifest', () => {
  it('accepts a well-formed manifest', () => {
    expect(
      isEventsManifest({
        syncedAt: '2026-12-16T12:00:00.000Z',
        source: 'https://calendar.google.com/calendar/ical/x/public/basic.ics',
        events: [
          {
            start: Date.UTC(2026, 11, 18, 0, 30),
            dateOnly: false,
            title: 'Pratique',
            location: '',
            description: '',
          },
        ],
      }),
    ).toBe(true);
  });

  it('accepts a manifest whose events are an empty list', () => {
    expect(
      isEventsManifest({ syncedAt: '2026-12-16T12:00:00.000Z', source: '', events: [] }),
    ).toBe(true);
  });

  it('rejects values that are not a manifest', () => {
    expect(isEventsManifest(null)).toBe(false);
    expect(isEventsManifest('events')).toBe(false);
    expect(isEventsManifest({ syncedAt: '', source: '', events: [] })).toBe(false);
    expect(isEventsManifest({ syncedAt: 'x', source: '', events: null })).toBe(false);
    expect(
      isEventsManifest({
        syncedAt: 'x',
        source: '',
        events: [
          {
            start: 'not a number',
            dateOnly: false,
            title: '',
            location: '',
            description: '',
          },
        ],
      }),
    ).toBe(false);
    expect(
      isEventsManifest({
        syncedAt: 'x',
        source: '',
        events: [
          {
            start: Number.NaN,
            dateOnly: false,
            title: '',
            location: '',
            description: '',
          },
        ],
      }),
    ).toBe(false);
  });
});
