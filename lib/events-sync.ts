// Règles du rafraîchissement des prochaines activités : le flux ICS public
// du calendrier du club devient le manifeste que lit l'accueil
// (public/events.json). Comme lib/photo-sync.ts pour la galerie, les
// décisions vivent ici — pures et testées —, tools/events-sync.ts ne fait
// que les entrées-sorties.
//
// Un calendrier vide n'est pas une panne : entre deux sessions, le club ne
// programme rien, et la liste des prochaines activités l'affiche —
// c'est lib/events.ts qui porte ce repli.

import type { Occurrence } from './ics.ts';

/** Une activité telle que le manifeste la porte. */
type ManifestEvent = {
  /** Epoch UTC du début, en millisecondes. */
  start: number;
  /** Jour entier : l'activité passe sans heure. */
  dateOnly: boolean;
  /** Titre de l'activité. */
  title: string;
  /** Lieu, ou chaîne vide. */
  location: string;
  /** Précisions en texte plein, ou chaîne vide. */
  description: string;
};

/** Le manifeste publié, lu par l'accueil. */
export type EventsManifest = {
  /** Date du dernier rafraîchissement réussi, en UTC. */
  syncedAt: string;
  /** Source, pour la traçabilité. */
  source: string;
  /** Les prochaines activités, de la plus tôt à la plus tard. */
  events: ManifestEvent[];
};

/** Le manifeste d'un dépôt jamais rafraîchi. */
export const emptyManifest: EventsManifest = {
  syncedAt: '1970-01-01T00:00:00.000Z',
  source: '',
  events: [],
};

/**
 * Le manifeste entier d'un ICS lu : le flux devient ses prochaines
 * occurrences, plafonnées au nombre demandé, avec sa date de génération.
 * Les champs portés par le manifeste sont exactement ceux que l'accueil
 * affiche — rien de plus ne fuite du calendrier vers le site.
 */
export function buildManifest(
  occurrences: Occurrence[],
  source: string,
  syncedAt: string,
  maxEvents: number,
): EventsManifest {
  return {
    syncedAt,
    source,
    events: occurrences
      .toSorted((first, second) => first.start - second.start)
      .slice(0, maxEvents)
      .map((occurrence) => ({
        start: occurrence.start,
        dateOnly: occurrence.dateOnly,
        title: occurrence.title,
        location: occurrence.location,
        description: occurrence.description,
      })),
  };
}

/** Un JSON lu du dépôt est-il un manifeste bien formé ? Le strict minimum :
 * les champs que l'accueil affiche, aux bons types. */
export function isEventsManifest(value: unknown): value is EventsManifest {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const candidate = value as Partial<EventsManifest>;

  return (
    typeof candidate.syncedAt === 'string' &&
    candidate.syncedAt.length > 0 &&
    typeof candidate.source === 'string' &&
    Array.isArray(candidate.events) &&
    candidate.events.every(
      (event) =>
        event !== null &&
        typeof event === 'object' &&
        typeof event.start === 'number' &&
        Number.isFinite(event.start) &&
        typeof event.dateOnly === 'boolean' &&
        typeof event.title === 'string' &&
        typeof event.location === 'string' &&
        typeof event.description === 'string',
    )
  );
}
