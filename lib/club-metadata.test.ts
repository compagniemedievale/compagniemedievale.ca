import { dump } from 'js-yaml';
import { describe, expect, it } from 'vitest';
import {
  currentSession,
  dayShort,
  heroFee,
  parseClubMetadata,
  priceLine,
  readClubMetadata,
  timeShort,
  todayIso,
  venueByKey,
  weekDayIndex,
} from './club-metadata.ts';

// Les gabarits sont construits comme des objets puis sérialisés en YAML :
// chaque cas invalide change un champ, sans réécrire l'indentation à la main.

function aVenue(key: string): Record<string, string> {
  return {
    key,
    name: `Nom de ${key}`,
    short: key,
    address: `Adresse de ${key}`,
  };
}

const sixVenues = [
  'st-brendan',
  'centre-du-plateau',
  'college-rosemont',
  'centre-cartier',
  'centre-st-lambert',
  'parc-pere-marquette',
].map((key) =>
  key === 'st-brendan'
    ? { ...aVenue(key), gettingThere: 'Porte latérale.' }
    : aVenue(key),
);

const aPrice = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
  label: 'Session complète de 12 semaines',
  amount: 150,
  short: '12 sem.',
  ...overrides,
});

function aSession(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    key: 'standard',
    startsOn: '2026-09-08',
    endsOn: '2027-06-19',
    slots: [{ day: 'Jeudi', startTime: '20:00', endTime: '22:00', venue: 'st-brendan' }],
    prices: [
      aPrice(),
      aPrice({ label: 'Cours à l’unité', amount: 20, short: undefined }),
    ],
    ...overrides,
  };
}

const standard = aSession();
const ete = aSession({
  key: 'ete',
  label: "Horaire d'été",
  startsOn: '2027-06-22',
  endsOn: '2027-08-28',
  note: 'Cours au parc.',
  slots: [
    { day: 'Samedi', startTime: '10:00', endTime: '12:00', venue: 'parc-pere-marquette' },
  ],
  prices: [aPrice({ label: 'Session complète (3 mois)', short: '3 mois' })],
});

function sourceOf(sessions: unknown[], venues: unknown[] = sixVenues): string {
  return dump({ sessions, venues });
}

const validSource = () => sourceOf([standard, ete]);

describe('parseClubMetadata', () => {
  it('reads the sessions and venues of a well-formed file', () => {
    const club = parseClubMetadata(validSource());

    expect(club.sessions).toHaveLength(2);
    expect(club.sessions[1]?.note).toBe('Cours au parc.');
    expect(club.venues).toHaveLength(6);
    expect(club.venues[0]?.gettingThere).toBe('Porte latérale.');
  });

  it('rejects a source that is not a mapping of named fields', () => {
    expect(() => parseClubMetadata('- juste\n- une liste\n')).toThrow(
      'must be a mapping of named fields.',
    );
  });

  it('rejects venues and sessions that are not lists', () => {
    const venuesNotAList = dump({
      sessions: [standard, ete],
      venues: { stBrendan: aVenue('st-brendan') },
    });
    expect(() => parseClubMetadata(venuesNotAList)).toThrow(
      'must describe venues as a list of entries.',
    );

    expect(() => parseClubMetadata(dump({ sessions: {}, venues: sixVenues }))).toThrow(
      'must describe sessions as a list of entries.',
    );
  });

  it('rejects an empty venues list or an empty sessions list', () => {
    expect(() => parseClubMetadata('sessions: []\nvenues: []\n')).toThrow(
      'needs at least one venue.',
    );

    expect(() => parseClubMetadata(sourceOf([], sixVenues))).toThrow(
      'needs at least one session.',
    );
  });

  it('rejects a venue list that misses one of the six club keys', () => {
    const missingOne = sixVenues.filter((venue) => venue.key !== 'college-rosemont');

    expect(() => parseClubMetadata(sourceOf([standard, ete], missingOne))).toThrow(
      'is missing the venue « college-rosemont ».',
    );
  });

  it('rejects a venue entry that is not a mapping', () => {
    expect(() => parseClubMetadata(sourceOf([standard, ete], ['just a string']))).toThrow(
      'must describe a venue as named fields (a mapping).',
    );
  });

  it('rejects a venue with a missing field or an unknown key', () => {
    const noName = sourceOf(
      [standard, ete],
      [
        ...sixVenues.slice(0, 3),
        { ...aVenue('centre-cartier'), name: '' },
        ...sixVenues.slice(4),
      ],
    );

    expect(() => parseClubMetadata(noName)).toThrow(
      'needs a non-empty venue centre-cartier.name.',
    );

    const unknownKey = sourceOf(
      [standard, ete],
      [...sixVenues.slice(0, 3), aVenue('un-nouveau-gymnase'), ...sixVenues.slice(4)],
    );

    expect(() => parseClubMetadata(unknownKey)).toThrow('venue.key to be one of:');
  });

  it('derives the Maps link from the address, without the local number', () => {
    const withLocal = sixVenues.map((venue) =>
      venue.key === 'centre-du-plateau'
        ? {
            ...venue,
            address: '2275 Bd Saint-Joseph E local #1.120, Montréal, QC H2H 1G4',
          }
        : venue,
    );
    const club = parseClubMetadata(sourceOf([standard, ete], withLocal));
    const plateau = club.venues.find((venue) => venue.key === 'centre-du-plateau');

    expect(plateau?.mapsUrl).toBe(
      'https://www.google.com/maps/search/?api=1&query=2275+Bd+Saint-Joseph+E%2C+Montr%C3%A9al%2C+QC+H2H+1G4',
    );

    // Le parc se repère par ses coordonnées, pas par son adresse descriptive.
    const parc = parseClubMetadata(validSource()).venues.find(
      (venue) => venue.key === 'parc-pere-marquette',
    );

    expect(parc?.mapsUrl).toBe(
      'https://www.google.com/maps/search/?api=1&query=45.539681%2C+-73.590598',
    );
  });

  it('rejects a session with an unknown key or a duplicate key', () => {
    expect(() => parseClubMetadata(sourceOf([aSession({ key: 'hiver' }), ete]))).toThrow(
      'session.key to be one of:',
    );

    expect(() =>
      parseClubMetadata(
        sourceOf([
          standard,
          { ...standard, startsOn: '2025-09-08', endsOn: '2026-06-19' },
        ]),
      ),
    ).toThrow('must not declare the session « standard » twice.');
  });

  it('rejects inverted, malformed, impossible or overlapping session dates', () => {
    expect(() =>
      parseClubMetadata(sourceOf([aSession({ endsOn: '2026-09-01' }), ete])),
    ).toThrow('needs session standard.endsOn to come after startsOn.');

    expect(() =>
      parseClubMetadata(sourceOf([aSession({ startsOn: 'septembre' }), ete])),
    ).toThrow('session standard.startsOn to be an ISO date (YYYY-MM-DD).');

    expect(() =>
      parseClubMetadata(sourceOf([aSession({ startsOn: '2026-02-31' }), ete])),
    ).toThrow('needs session standard.startsOn to be a real calendar date');

    expect(() =>
      parseClubMetadata(
        sourceOf([standard, { ...ete, startsOn: '2027-06-01', endsOn: '2027-06-30' }]),
      ),
    ).toThrow('must not overlap sessions standard and ete.');
  });

  it('keeps only the date part when a picker wrote a full timestamp', () => {
    const timed = parseClubMetadata(
      sourceOf([aSession({ startsOn: '2026-09-08T14:30' }), ete]),
    );

    expect(timed.sessions[0]?.startsOn).toBe('2026-09-08');
  });

  it('rejects a session without slots and a slot with an unknown day or venue', () => {
    expect(() => parseClubMetadata(sourceOf([aSession({ slots: [] }), ete]))).toThrow(
      'needs at least one practice slot in session standard.',
    );

    expect(() =>
      parseClubMetadata(
        sourceOf([
          aSession({
            slots: [
              { day: 'jeudi', startTime: '20:00', endTime: '22:00', venue: 'st-brendan' },
            ],
          }),
          ete,
        ]),
      ),
    ).toThrow('slot.day to be one of:');

    expect(() =>
      parseClubMetadata(
        sourceOf([
          aSession({
            slots: [
              { day: 'Jeudi', startTime: '20:00', endTime: '22:00', venue: 'un-gymnase' },
            ],
          }),
          ete,
        ]),
      ),
    ).toThrow('slot on Jeudi.venue to be one of:');

    expect(() =>
      parseClubMetadata(
        sourceOf([
          aSession({
            slots: [
              { day: 'Jeudi', startTime: '', endTime: '22:00', venue: 'st-brendan' },
            ],
          }),
          ete,
        ]),
      ),
    ).toThrow('needs a non-empty slot on Jeudi.startTime.');
  });

  it('rejects a session without prices, a bad amount or a missing short label', () => {
    expect(() => parseClubMetadata(sourceOf([aSession({ prices: [] }), ete]))).toThrow(
      'needs at least one price in session standard.',
    );

    expect(() =>
      parseClubMetadata(
        sourceOf([
          aSession({
            prices: [
              aPrice({ amount: '150 $' }),
              aPrice({ label: 'Cours à l’unité', amount: 20, short: undefined }),
            ],
          }),
          ete,
        ]),
      ),
    ).toThrow(
      'needs session standard.prices[0].amount to be an amount in dollars, a positive number.',
    );

    expect(() =>
      parseClubMetadata(sourceOf([aSession({ prices: [aPrice({ amount: 0 })] }), ete])),
    ).toThrow(
      'needs session standard.prices[0].amount to be an amount in dollars, a positive number.',
    );

    expect(() =>
      parseClubMetadata(
        sourceOf([
          aSession({
            prices: [
              aPrice({ short: undefined }),
              aPrice({ amount: 20, label: 'Cours à l’unité', short: undefined }),
            ],
          }),
          ete,
        ]),
      ),
    ).toThrow(
      'needs exactly one price with a short label in session standard (the home hero shows it).',
    );

    expect(() =>
      parseClubMetadata(
        sourceOf([
          aSession({
            prices: [
              aPrice(),
              aPrice({ label: 'Cours à l’unité', amount: 20, short: '20 $' }),
            ],
          }),
          ete,
        ]),
      ),
    ).toThrow(
      'needs exactly one price with a short label in session standard (the home hero shows it).',
    );

    expect(() =>
      parseClubMetadata(sourceOf([aSession({ prices: [aPrice({ label: '' })] }), ete])),
    ).toThrow('needs a non-empty session standard.prices[0].label.');
  });

  it('reads the committed club.yml and validates it', () => {
    expect(readClubMetadata().sessions.map((session) => session.key)).toEqual([
      'standard',
      'ete',
    ]);
    expect(readClubMetadata().venues).toHaveLength(6);
  });

  it('reads the committed file once: a second call returns the same object', () => {
    expect(readClubMetadata()).toBe(readClubMetadata());
  });
});

describe('currentSession', () => {
  const { sessions } = parseClubMetadata(validSource());

  it('picks the session that covers the date', () => {
    expect(currentSession(sessions, '2026-12-04').key).toBe('standard');
  });

  it('picks the next session during a gap, and the last one once they all passed', () => {
    expect(currentSession(sessions, '2027-06-20').key).toBe('ete');
    expect(currentSession(sessions, '2028-01-01').key).toBe('ete');
  });

  it('picks the next session before any session started', () => {
    expect(currentSession(sessions, '2025-01-01').key).toBe('standard');
  });
});

describe('labels and helpers', () => {
  it('abbreviates the days of the week and keeps unknown days as written', () => {
    expect(dayShort('Jeudi')).toBe('Jeu');
    expect(dayShort('Samedi')).toBe('Sam');
    expect(dayShort('Veille du solstice')).toBe('Veille du solstice');
  });

  it('compacts practice times', () => {
    expect(timeShort('20:00')).toBe('20h00');
    expect(timeShort('16:15')).toBe('16h15');
    expect(timeShort('minuit')).toBe('minuit');
  });

  it('ranks the days in week order', () => {
    expect(weekDayIndex('Lundi')).toBe(0);
    expect(weekDayIndex('Dimanche')).toBe(6);
    expect(weekDayIndex('Mardi') - weekDayIndex('Lundi')).toBe(1);
  });

  it('turns an instant into the ISO date of the day', () => {
    expect(todayIso(Date.parse('2026-12-04T23:30:00Z'))).toBe('2026-12-04');
  });

  it('writes a price line and the hero fee from the session data', () => {
    const { sessions } = parseClubMetadata(validSource());
    const standardSession = sessions[0];

    expect(standardSession).toBeDefined();
    expect(priceLine(standardSession.prices[0])).toBe(
      'Session complète de 12 semaines : 150 $',
    );
    expect(heroFee(standardSession)).toEqual({ amount: '150 $', short: '12 sem.' });
    expect(heroFee(sessions[1])).toEqual({ amount: '150 $', short: '3 mois' });
  });

  it('refuses a hero fee on a session whose prices carry no short label', () => {
    const { sessions } = parseClubMetadata(validSource());

    expect(() =>
      heroFee({ ...sessions[0], prices: [{ label: 'Session complète', amount: 150 }] }),
    ).toThrow('needs session standard to give one price a short label.');
  });

  it('finds a venue by key and fails loudly on an unknown one', () => {
    const { venues } = parseClubMetadata(validSource());

    expect(venueByKey(venues, 'centre-cartier').name).toBe('Nom de centre-cartier');
    expect(() => venueByKey(venues, 'un-gymnase')).toThrow(
      'is missing the venue « un-gymnase » used by a practice slot.',
    );
  });
});
