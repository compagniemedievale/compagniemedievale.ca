import { describe, expect, it } from 'vitest';
import type { EventsManifest } from './events-sync.ts';
import { upcomingFromManifest } from './events.ts';

// « Maintenant » : le mardi 16 décembre 2026, 12 h UTC (7 h à Toronto).
// Les manifestes des tests sont rafraîchis le jour même, donc frais.
const now = Date.UTC(2026, 11, 16, 12);

/** Un manifeste frais, avec les activités données. */
function manifestOf(events: EventsManifest['events']): EventsManifest {
  return {
    syncedAt: new Date(now).toISOString(),
    source: 'https://calendar.google.com/calendar/ical/x/public/basic.ics',
    events,
  };
}

// La pratique du jeudi 17, 19 h 30 à Toronto (UTC−5 en décembre : 0 h 30
// du 18 en UTC) ; une pratique du 17 à 19 h écrit « 19 h 30 », un atelier
// du 20 février à 10 h 15 écrit « 10 h 15 ».
const thursday = {
  start: Date.UTC(2026, 11, 18, 0, 30),
  dateOnly: false,
  title: 'TOUS NIVEAUX ST-LAMBERT',
  location: '600 Av. Oak, Saint-Lambert, QC J4P 2R6, Canada',
  description: 'St-Lambert',
};

describe('upcomingFromManifest', () => {
  it('labels the day and hour in French, in the club timezone', () => {
    const upcoming = upcomingFromManifest(manifestOf([thursday]), now);

    expect(upcoming).toEqual({
      events: [
        {
          day: 'jeu. 17 décembre',
          time: '19 h 30',
          title: 'TOUS NIVEAUX ST-LAMBERT',
          location: 'Centre de loisirs de St-Lambert',
          mapsUrl:
            'https://www.google.com/maps/search/?api=1&query=600+avenue+Oak%2C+Saint-Lambert%2C+QC+J4P+2R6',
          description: '',
        },
      ],
    });
  });

  it('drops the minutes when the hour is round', () => {
    const round = manifestOf([{ ...thursday, start: Date.UTC(2026, 11, 18, 1) }]);
    const upcoming = upcomingFromManifest(round, now);

    expect('events' in upcoming && upcoming.events[0]?.time).toBe('20 h');
  });

  it('keeps whole-day events without an hour', () => {
    const stage = manifestOf([
      {
        start: Date.UTC(2027, 1, 20, 5),
        dateOnly: true,
        title: 'Stage de sabre',
        location: 'Centre du Plateau',
        description: 'Apportez votre propre sabre.',
      },
    ]);

    const upcoming = upcomingFromManifest(stage, now);

    expect('events' in upcoming && upcoming.events[0]?.time).toBeNull();
    expect('events' in upcoming && upcoming.events[0]?.day).toBe('sam. 20 février');
  });

  it('drops the events already under way and keeps the coming ones', () => {
    const past = manifestOf([
      { ...thursday, title: 'Cours déjà commencé', start: now - 60_000 },
      thursday,
    ]);

    const upcoming = upcomingFromManifest(past, now);

    expect('events' in upcoming && upcoming.events).toHaveLength(1);
    expect('events' in upcoming && upcoming.events[0]?.title).toBe(
      'TOUS NIVEAUX ST-LAMBERT',
    );
  });

  it('sorts the list from the soonest, whatever the manifest order', () => {
    const reversed = manifestOf([
      { ...thursday, start: Date.UTC(2026, 11, 25, 0, 30) },
      thursday,
    ]);

    const upcoming = upcomingFromManifest(reversed, now);

    expect('events' in upcoming && upcoming.events.map((event) => event.day)).toEqual([
      'jeu. 17 décembre',
      'jeu. 24 décembre',
    ]);
  });

  it('hides a description that only repeats the title or the place', () => {
    const noisy = manifestOf([
      { ...thursday, description: 'ST-LAMBERT' },
      {
        ...thursday,
        start: Date.UTC(2026, 11, 18, 1),
        title: 'DÉBUTANTS MONTRÉAL',
        description: 'Groupe 7',
      },
    ]);

    const upcoming = upcomingFromManifest(noisy, now);

    expect('events' in upcoming && upcoming.events[0]?.description).toBe('');
    expect('events' in upcoming && upcoming.events[1]?.description).toBe('Groupe 7');
  });

  it('cuts a long description on a word, without its web addresses', () => {
    const long = manifestOf([
      {
        ...thursday,
        description:
          'Pratique ouverte à toutes et à tous, plus de détails sur https://compagniemedievale.ca/inscription et sur le forum du club, arrivez 15 minutes en avance pour changer vos chaussures et préparer votre matériel.',
      },
    ]);

    const upcoming = upcomingFromManifest(long, now);

    expect('events' in upcoming && upcoming.events[0]?.description).toBe(
      'Pratique ouverte à toutes et à tous, plus de détails sur et sur le forum du club, arrivez 15 minutes en avance pour…',
    );
  });

  it('hard-cuts a description with no space to cut on', () => {
    // Une suite de caractères sans aucune espace (un identifiant collé)
    // se coupe au caractère près plutôt que de déborder de la carte.
    const unbroken = manifestOf([{ ...thursday, description: 'a'.repeat(130) }]);

    const upcoming = upcomingFromManifest(unbroken, now);

    expect('events' in upcoming && upcoming.events[0]?.description).toBe(
      `${'a'.repeat(120)}…`,
    );
  });

  it('hard-cuts a place with no space to cut on', () => {
    const unbroken = manifestOf([{ ...thursday, location: 'b'.repeat(90) }]);

    const upcoming = upcomingFromManifest(unbroken, now);

    expect('events' in upcoming && upcoming.events[0]?.location).toBe(
      `${'b'.repeat(80)}…`,
    );
  });

  it('keeps the first line only of a multi-line description', () => {
    const multi = manifestOf([
      {
        ...thursday,
        description: 'Groupe 7\n\nApporter une gourde.\nAbsolument.',
      },
    ]);

    const upcoming = upcomingFromManifest(multi, now);

    expect('events' in upcoming && upcoming.events[0]?.description).toBe('Groupe 7');
  });

  it('hides a place that is a web address, and cuts a long unknown one', () => {
    const places = manifestOf([
      {
        ...thursday,
        location: 'https://www.google.com/maps/search/45.53,-73.59',
      },
      {
        ...thursday,
        start: Date.UTC(2026, 11, 18, 1),
        location:
          'Salle communautaire du presbytère, 1234 rue Sainte-Catherine Est, Montréal, QC H2L 1S8, rez-de-chaussée, entrée par la cour latérale',
      },
    ]);

    const upcoming = upcomingFromManifest(places, now);

    expect('events' in upcoming && upcoming.events[0]?.location).toBe('');
    expect('events' in upcoming && upcoming.events[0]?.mapsUrl).toBeNull();
    expect('events' in upcoming && upcoming.events[1]?.location).toBe(
      'Salle communautaire du presbytère, 1234 rue Sainte-Catherine Est, Montréal, QC…',
    );
  });

  it('renders an event without any place at all', () => {
    const bare = manifestOf([{ ...thursday, location: '' }]);

    const upcoming = upcomingFromManifest(bare, now);

    expect('events' in upcoming && upcoming.events[0]?.location).toBe('');
    expect('events' in upcoming && upcoming.events[0]?.mapsUrl).toBeNull();
  });

  it('keeps a short unknown place as written', () => {
    // Un lieu que le club ne tient pas (une salle invitée) reste ce que
    // le calendrier en dit — court, tel quel, sans lien inventé.
    const elsewhere = manifestOf([
      { ...thursday, location: 'Presbytère Saint-Édouard, Montréal' },
    ]);

    const upcoming = upcomingFromManifest(elsewhere, now);

    expect('events' in upcoming && upcoming.events[0]?.location).toBe(
      'Presbytère Saint-Édouard, Montréal',
    );
    expect('events' in upcoming && upcoming.events[0]?.mapsUrl).toBeNull();
  });

  it('recognizes the official club venues with their exact Maps link', () => {
    const venues = manifestOf([
      {
        ...thursday,
        location: 'Collège Rosemont, 6400 16e Avenue, Montréal, QC H1X 2S9',
      },
      {
        ...thursday,
        start: Date.UTC(2026, 11, 18, 1),
        location: '600 Av. Oak, Saint-Lambert, QC J4P 2R6, Canada',
      },
    ]);

    const upcoming = upcomingFromManifest(venues, now);

    expect('events' in upcoming && upcoming.events[0]?.location).toBe('Collège Rosemont');
    expect('events' in upcoming && upcoming.events[0]?.mapsUrl).toBe(
      'https://www.google.com/maps/search/?api=1&query=6400+16e+Avenue%2C+Montr%C3%A9al%2C+QC+H1X+2S9',
    );
    expect('events' in upcoming && upcoming.events[1]?.location).toBe(
      'Centre de loisirs de St-Lambert',
    );
  });

  it('returns the empty fallback for a fresh manifest without events', () => {
    const upcoming = upcomingFromManifest(manifestOf([]), now);

    expect(upcoming).toEqual({ fallback: { reason: 'empty' } });
  });

  it('returns the empty fallback when every event has already begun', () => {
    const past = manifestOf([{ ...thursday, start: now - 3_600_000 }]);

    expect(upcomingFromManifest(past, now)).toEqual({ fallback: { reason: 'empty' } });
  });

  it('returns the stale fallback for a manifest older than 7 days', () => {
    const stale: EventsManifest = {
      ...manifestOf([thursday]),
      syncedAt: new Date(now - 7 * 86_400_000 - 60_000).toISOString(),
    };

    expect(upcomingFromManifest(stale, now)).toEqual({ fallback: { reason: 'stale' } });
  });

  it('serves a manifest refreshed exactly 7 days ago', () => {
    const edge: EventsManifest = {
      ...manifestOf([thursday]),
      syncedAt: new Date(now - 7 * 86_400_000).toISOString(),
    };

    expect('events' in upcomingFromManifest(edge, now) ? 'liste' : 'repli').toBe('liste');
  });
});
