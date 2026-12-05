// Les lieux de pratique officiels du club et leurs liens Google Maps exacts.
// Les données éditoriales — noms, adresses, liens, repères d'accès — vivent
// dans content/fr/club.yml (Pages CMS) ; ce module ne garde que la
// reconnaissance des écritures du calendrier, une affaire de code : comment
// l'agenda écrit « 5740 15e Avenue » de dix façons différentes.

import { readClubMetadata, venueByKey, type ClubVenueData } from './club-metadata.ts';

export type { ClubVenueData, ClubVenueData as ClubVenue } from './club-metadata.ts';

// Lu au build, avec le reste des données du club : le fichier est validé
// avant tout rendu, et la reconnaissance des écritures ci-dessous s'appuie
// sur ces adresses-là, jamais sur une copie.
const venuesByPattern = readClubMetadata().venues.toSorted((first, second) =>
  first.key.localeCompare(second.key),
);

/** Les lieux de pratique du club, en ordre alphabétique de clé. */
export const clubVenues: readonly ClubVenueData[] = venuesByPattern;

/** Le lieu de pratique portant cette clé, ou une erreur de build. */
export const venue = (key: string): ClubVenueData => venueByKey(clubVenues, key);
