// Les prochaines activités de l'accueil, et le repli qui va avec. Le
// manifeste public/events.json — rafraîchi chaque jour par
// tools/events-sync.ts depuis le calendrier public du club — devient ici
// soit la liste affichée, soit le repli du club : un calendrier vide ou
// périmé n'est jamais une carte blanche, c'est une invitation à suivre
// les canaux du club.

import manifest from '../public/events.json' with { type: 'json' };
import type { EventsManifest } from './events-sync.ts';
import { venue, type ClubVenue } from './venues.ts';

/** Le fuseau du club : celui de l'agenda, celui des heures affichées. */
const clubTimezone = 'America/Toronto';

/** Combien de jours un manifeste reste frais ; au-delà, le repli s'affiche. */
const maxAgeDays = 7;

/** Les millisecondes d'un jour. */
const DAY = 86_400_000;

/** Une activité telle que l'accueil l'affiche : tout est déjà en français. */
type UpcomingEvent = {
  /** « mer. 12 août » — le jour, déjà libellé. */
  day: string;
  /** « 19 h » ou « 19 h 30 », ou null pour une activité sans heure. */
  time: string | null;
  /** Titre de l'activité. */
  title: string;
  /** Lieu, ou chaîne vide. */
  location: string;
  /** Lien Google Maps du lieu officiel reconnu, ou null. */
  mapsUrl: string | null;
  /** Précisions en texte plein, ou chaîne vide. */
  description: string;
};

/** Le repli : rien n'est programmé pour l'instant, voici les canaux du club. */
type UpcomingFallback = {
  reason: 'empty' | 'stale';
};

/** Ce que l'accueil rend : des activités, ou le repli du club. */
export type Upcoming = { events: UpcomingEvent[] } | { fallback: UpcomingFallback };

/** « mer. 12 août » : le jour, en français, au fuseau du club. */
function dayLabel(start: number): string {
  return new Intl.DateTimeFormat('fr-CA', {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    timeZone: clubTimezone,
  }).format(start);
}

/** « 19 h » ou « 19 h 30 » : l'heure, en français, au fuseau du club. */
function timeLabel(start: number): string {
  return new Intl.DateTimeFormat('fr-CA', {
    hour: 'numeric',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: clubTimezone,
  }).format(start);
}

/** « 5 h » (fr-CA écrit « 5 h 00 ») : les minutes tombent quand elles sont
 * rondes — la réunion est à 19 h, pas à 19 h 00. */
function hourLabel(time: string): string {
  return time.replaceAll(' h 00', ' h');
}

const urlPattern = /https?:\/\/\S+/gu;
const spacesPattern = /\s+/gu;

/** La précision d'une activité, pour la carte : sa première ligne, sans
 * adresse web, coupée proprement si elle est longue. Les descriptions du
 * calendrier peuvent être des murs de texte ; la carte n'en montre que
 * l'essentiel. */
function shortDescription(description: string): string {
  const firstLine =
    description
      .split('\n')
      .map((line) => line.trim())
      .find((line) => line.length > 0) ?? '';
  const cleaned = firstLine
    .replaceAll(urlPattern, '')
    .replaceAll('*', '')
    .replaceAll(spacesPattern, ' ')
    .trim();

  if (cleaned.length <= 120) {
    return cleaned;
  }

  const cut = cleaned.slice(0, 120);
  const lastSpace = cut.lastIndexOf(' ');

  return `${cut.slice(0, lastSpace > 0 ? lastSpace : 120).trimEnd()}…`;
}

/** La précision ne se répète pas : une description qui ne dit que le lieu
 * ou le titre (« St-Lambert » sous « TOUS NIVEAUX ST-LAMBERT ») reste
 * invisible, une qui ajoute (« Groupe 7 ») passe. */
function usefulDescription(description: string, title: string, location: string): string {
  const haystack = `${title} ${location}`.toLowerCase();

  return description.length === 0 || haystack.includes(description.toLowerCase())
    ? ''
    : description;
}

/** Le lieu d'une activité, pour la carte : une adresse Google Maps collée
 * dans le champ LOCATION n'est pas un nom de lieu, elle ne passe pas ;
 * une vraie adresse passe, coupée si elle déborde de la carte. */
function shortPlace(location: string): string {
  if (location.length === 0 || /^https?:\/\//u.test(location)) {
    return '';
  }

  if (location.length <= 80) {
    return location;
  }

  const cut = location.slice(0, 80);
  const lastSpace = cut.lastIndexOf(' ');

  return `${cut.slice(0, lastSpace > 0 ? lastSpace : 80).trimEnd()}…`;
}

/** Un texte ramené à ses lettres et chiffres : accents pliés, ponctuation
 * en espaces, tout en minuscules — « Collège Rosemont » et « college
 * rosemont » s'y rencontrent. */
function normalized(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replaceAll(/\p{Diacritic}/gu, '')
    .replaceAll(/[^a-z0-9]+/gu, ' ')
    .replaceAll(spacesPattern, ' ')
    .trim();
}

// Les lieux officiels du club (content/fr/club.yml), reconnus par les
// écritures du calendrier : un numéro de rue distinctif d'abord — un même
// gymnase s'y écrit de dix façons —, puis le nom du lieu pour ceux que le
// calendrier nomme sans adresse. Les clés de reconnaissance sont en écriture
// pliée, prêtes pour la comparaison.
const venueMatchers: { venue: ClubVenue; keys: string[] }[] = [
  { venue: venue('st-brendan'), keys: ['5740 15e avenue', 'st brendan'] },
  {
    venue: venue('college-rosemont'),
    keys: ['6400 16e avenue', 'college rosemont', 'rosemont college'],
  },
  { venue: venue('centre-du-plateau'), keys: ['2275', 'centre du plateau'] },
  { venue: venue('centre-cartier'), keys: ['5945', 'centre cartier'] },
  { venue: venue('centre-st-lambert'), keys: ['oak', 'saint lambert', 'st lambert'] },
  { venue: venue('parc-pere-marquette'), keys: ['marquette'] },
];

/**
 * Le lieu officiel que l'écriture du calendrier désigne, ou null. Un lieu
 * reconnu porte le nom du club et son adresse exacte ; un autre écrit
 * reste ce que le calendrier en dit.
 */
function venueOf(location: string): ClubVenue | null {
  const haystack = normalized(location);

  if (haystack.length === 0) {
    return null;
  }

  return (
    venueMatchers.find(({ keys }) => keys.some((key) => haystack.includes(key)))?.venue ??
    null
  );
}

/** Le manifeste devient ce que l'accueil affiche.
 *
 * - un manifeste frais portant des activités à venir : la liste, les
 *   heures déjà libellées en français, de la plus tôt à la plus tard ;
 * - un manifeste frais mais vide, ou dont tout est passé : le repli
 *   « empty » — entre deux sessions, le club ne programme rien, et la
 *   carte le dit au lieu de paraître cassée ;
 * - un manifeste de plus de 7 jours : le repli « stale » — on ne peut
 *   pas présumer que le calendrier est à jour (la synchronisation
 *   quotidienne a pu échouer), on ne sert pas des activités périmées.
 */
export function upcomingFromManifest(manifest: EventsManifest, now: number): Upcoming {
  if (now - Date.parse(manifest.syncedAt) > maxAgeDays * DAY) {
    return { fallback: { reason: 'stale' } };
  }

  const events = manifest.events
    .filter((event) => event.start > now)
    // La liste se lit de la plus tôt à la plus tard, même si le manifeste
    // arrive dans un autre ordre.
    .toSorted((first, second) => first.start - second.start)
    .map((event) => {
      const venue = venueOf(event.location);

      return {
        day: dayLabel(event.start),
        time: event.dateOnly ? null : hourLabel(timeLabel(event.start)),
        title: event.title,
        location: venue === null ? shortPlace(event.location) : venue.name,
        mapsUrl: venue === null ? null : venue.mapsUrl,
        description: shortDescription(
          usefulDescription(event.description, event.title, event.location),
        ),
      };
    });

  return events.length === 0 ? { fallback: { reason: 'empty' } } : { events };
}

// Le manifeste lu sur le disque, rafraîchi chaque jour par
// tools/events-sync.ts. Le typage vient du type partagé : un manifeste
// abîmé à la main ne compile pas (resolveJsonModule), au lieu de rendre
// une carte vide sans rien dire.
const committed: EventsManifest = manifest;

/** Les prochaines activités telles que l'accueil les affiche, du manifeste
 * publié, à « maintenant ». La carte appelle sans argument : c'est ici que
 * l'instant se lit, pas dans le rendu. */
export function upcomingEvents(now: number = Date.now()): Upcoming {
  return upcomingFromManifest(committed, now);
}
