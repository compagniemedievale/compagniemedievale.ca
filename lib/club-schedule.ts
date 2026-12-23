// Ce que le pied de page, le hero de l'accueil et les pages tirent des
// données du club : la session courante déjà choisie, ses créneaux en ordre
// de semaine, leurs lieux résolus. Le composant n'a plus qu'à afficher —
// aucune logique de date dans le rendu, toute la validation dans le chargeur.

import {
  currentSession,
  dayShort,
  heroFee,
  readClubMetadata,
  timeShort,
  todayIso,
  venueByKey,
  weekDayIndex,
  type ClubVenueData,
} from './club-metadata.ts';

/** Un créneau prêt à afficher : jour et heure abrégés, lieu résolu. */
export type PracticeSummary = {
  /** « Jeu » ou « Sam », pour les barres compactes. */
  day: string;
  /** « 20h00 » ou « 16h15 ». */
  time: string;
  /** Le lieu de pratique du créneau. */
  venue: ClubVenueData;
};

/**
 * Les créneaux de la session courante — celle qui couvre la date, sinon la
 * prochaine à venir — en ordre de semaine, lieux résolus. C'est la barre
 * « horaires » du pied de page et du hero ; le passage été → session
 * régulière s'y fait au build, la reconstruction quotidienne s'en charge.
 */
export function practiceSummaries(now: number = Date.now()): PracticeSummary[] {
  const club = readClubMetadata();
  const session = currentSession(club.sessions, todayIso(now));

  return session.slots
    .toSorted((first, second) => weekDayIndex(first.day) - weekDayIndex(second.day))
    .map((slot) => ({
      day: dayShort(slot.day),
      time: timeShort(slot.startTime),
      venue: venueByKey(club.venues, slot.venue),
    }));
}

/** Le tarif en bref de la session courante, pour le hero de l'accueil : le
 * montant de la session complète et sa durée abrégée. Il suit la session
 * comme les horaires — l'été, il affiche la durée de l'été. */
export function heroFeeSummary(now: number = Date.now()): {
  amount: string;
  short: string;
} {
  const club = readClubMetadata();
  const session = currentSession(club.sessions, todayIso(now));

  return heroFee(session);
}
