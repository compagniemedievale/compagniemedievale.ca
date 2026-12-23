// Les données du club qui reviennent d'une page à l'autre — sessions et
// horaires, lieux de pratique — lues d'un seul fichier éditable dans Pages
// CMS, content/club.yml. Une seule source remplace le texte libre recopié
// de la page Contact, de la page Horaires & tarifs, du pied de page et du
// hero de l'accueil ; l'éditeur change une heure une fois au lieu de quatre.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { load as loadYaml } from 'js-yaml';

/** Les clés des sessions : une liste fermée, proposée en choix dans le CMS. */
const SESSION_KEYS = ['standard', 'ete'] as const;

/** Les clés des lieux : une liste fermée, proposée en choix dans le CMS. */
const VENUE_KEYS = [
  'st-brendan',
  'centre-du-plateau',
  'college-rosemont',
  'centre-cartier',
  'centre-st-lambert',
  'parc-pere-marquette',
] as const;

/** Les jours d'une semaine de pratique, en français, en toutes lettres. */
const WEEK_DAYS = [
  'Lundi',
  'Mardi',
  'Mercredi',
  'Jeudi',
  'Vendredi',
  'Samedi',
  'Dimanche',
] as const;

/** Le jour abrégé des barres compactes : « Jeudi » y devient « Jeu ». */
const WEEK_DAY_SHORTS: Record<string, string> = {
  Lundi: 'Lun',
  Mardi: 'Mar',
  Mercredi: 'Mer',
  Jeudi: 'Jeu',
  Vendredi: 'Ven',
  Samedi: 'Sam',
  Dimanche: 'Dim',
};

/** Un lieu de pratique : nom, adresse, lien Google Maps et repères d'accès. */
export type ClubVenueData = {
  /** Clé stable, référencée par les horaires des sessions. */
  key: string;
  /** Nom complet affiché dans les pages et les cartes d'activités. */
  name: string;
  /** Nom court pour les barres compactes (hero, pied de page). */
  short: string;
  /** Adresse complète, affichée sous le nom du lieu. */
  address: string;
  /** Lien Google Maps dérivé de l'adresse (ou des coordonnées du parc). */
  mapsUrl: string;
  /** Quand ce lieu accueille le club : « toute l'année », « l'été »… */
  when?: string;
  /** Comment s'y rendre : transport, stationnement, entrée à prendre. */
  gettingThere?: string;
};

/** Un créneau de pratique : un jour, une heure, dans un lieu déclaré. */
type PracticeSlot = {
  /** Jour de la semaine, en toutes lettres, ex. « Jeudi ». */
  day: string;
  /** Heure de début, ex. « 20:00 ». */
  startTime: string;
  /** Heure de fin, ex. « 22:00 ». */
  endTime: string;
  /** Clé du lieu, telle que déclarée dans la liste des lieux. */
  venue: string;
};

/** Un tarif d'une session : sa ligne (« Session complète de 12 semaines »),
 * son montant, et pour celui que reprend le hero de l'accueil, la durée
 * abrégée qui suit le montant (« 12 sem. »). */
export type SessionPrice = {
  /** Le libellé de la ligne, sans le montant. */
  label: string;
  /** Le montant en dollars, un nombre. */
  amount: number;
  /** La durée abrégée du tarif de la session complète, pour le hero. */
  short?: string;
};

/** Une session du club : sa plage de dates, ses créneaux, ses tarifs. */
export type ClubSession = {
  /** Clé stable, ex. « standard » ou « ete ». */
  key: string;
  /** Premier jour de la session, ISO « 2026-09-08 ». */
  startsOn: string;
  /** Dernier jour de la session, ISO « 2027-06-19 ». */
  endsOn: string;
  /** Note affichée sous la session, ex. le déplacement en cas de pluie. */
  note?: string;
  /** Les créneaux de pratique, dans l'ordre d'affichage. */
  slots: PracticeSlot[];
  /** Les tarifs de la session, dans l'ordre d'affichage. */
  prices: SessionPrice[];
};

/** Le fichier de données du club, lu et validé une fois au build. */
export type ClubMetadata = {
  sessions: ClubSession[];
  venues: ClubVenueData[];
};

// Le fichier vit dans content/, lu au build comme les pages Markdown ; il
// n'est pas un .md, donc le routeur des pages l'ignore et le CMS propose bien
// un fichier de données, pas une page de plus.
const metadataPath = 'content/club.yml';

// Les dates d'une session, ISO, pour que le choix de la session courante se
// fasse sur des valeurs comparables et non sur des textes libres.
const isoDatePattern = /^\d{4}-\d{2}-\d{2}$/;

// Un sélecteur de date du CMS peut écrire l'horodatage complet ; seule la
// partie date compte pour une plage de session.
const isoDateTimePattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;

function invalid(message: string): never {
  throw new Error(`${metadataPath} ${message}`);
}

/** Un objet décrit en YAML : une suite de champs nommés. */
function asRecord(value: unknown, where: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    invalid(`must describe ${where} as named fields (a mapping).`);
  }

  return value as Record<string, unknown>;
}

/** Une liste décrite en YAML (un tableau). */
function asList(value: unknown, where: string): unknown[] {
  if (!Array.isArray(value)) {
    invalid(`must describe ${where} as a list of entries.`);
  }

  return value;
}

/** Un texte obligatoire, non vide après rognage. */
function asText(value: unknown, where: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    invalid(`needs a non-empty ${where}.`);
  }

  return value.trim();
}

/** Un champ à valeur unique parmi les options acceptées. */
function asEnum<T extends string>(
  value: unknown,
  options: readonly T[],
  where: string,
): T {
  const text = asText(value, where);

  if (!options.includes(text as T)) {
    invalid(`needs ${where} to be one of: ${options.join(', ')}.`);
  }

  return text as T;
}

/** Une date ISO « 2026-09-08 », telle quelle et validée.
 *
 * Un sélecteur de date peut écrire l'horodatage complet ; seule la partie
 * date compte, et elle est retenue. Le va-et-vient par Date attrape les
 * dates impossibles : « 2026-02-31 » passe l'expression régulière, mais
 * JavaScript la replie sur le 3 mars — la lecture, là, n'est plus celle qui
 * a été écrite.
 */
function asIsoDate(value: unknown, where: string): string {
  const written = asText(value, where);
  const date = isoDateTimePattern.test(written) ? written.slice(0, 10) : written;

  if (!isoDatePattern.test(date) || Number.isNaN(Date.parse(date))) {
    invalid(`needs ${where} to be an ISO date (YYYY-MM-DD).`);
  }

  if (new Date(date).toISOString().slice(0, 10) !== date) {
    invalid(`needs ${where} to be a real calendar date, not ${date}.`);
  }

  return date;
}

/** Construit un lien de recherche Google Maps pour une adresse ou des
 * coordonnées — une seule dérivation pour le modèle du club et la
 * reconnaissance des lieux du calendrier. */
function mapsSearchUrl(query: string): string {
  const params = new URLSearchParams({ api: '1', query });

  return `https://www.google.com/maps/search/?${params}`;
}

// Le parc du Père Marquette se repère par ses coordonnées : son adresse est
// descriptive (« coin Marquette/Rosemont ») et Google Maps la chercherait
// moins bien que le point exact. Les autres lieux se dérivent de leur
// adresse, sans le numéro de local : « local #1.120 » désigne une salle à
// l'intérieur du bâtiment, pas un point que la carte cherche mieux.
const parkCoordinates = '45.539681, -73.590598';
const localPattern = /\s*local\s*#?[\w.]+/u;

/** Ce que Google Maps cherche pour ce lieu : ses coordonnées pour le parc,
 * son adresse sans le numéro de local pour les gymnases. */
function mapsQueryFor(key: string, address: string): string {
  if (key === 'parc-pere-marquette') {
    return parkCoordinates;
  }

  return address.replace(localPattern, '');
}

function parseVenue(value: unknown): ClubVenueData {
  const venue = asRecord(value, 'a venue');
  const key = asEnum(venue.key, VENUE_KEYS, 'venue.key');

  const address = asText(venue.address, `venue ${key}.address`);

  return {
    key,
    name: asText(venue.name, `venue ${key}.name`),
    short: asText(venue.short, `venue ${key}.short`),
    address,
    mapsUrl: mapsSearchUrl(mapsQueryFor(key, address)),
    ...('when' in venue ? { when: asText(venue.when, `venue ${key}.when`) } : {}),
    ...('gettingThere' in venue
      ? { gettingThere: asText(venue.gettingThere, `venue ${key}.gettingThere`) }
      : {}),
  };
}

function parseSlot(value: unknown, venueKeys: readonly string[]): PracticeSlot {
  const slot = asRecord(value, 'a practice slot');
  const day = asEnum(slot.day, WEEK_DAYS, 'slot.day');

  return {
    day,
    startTime: asText(slot.startTime, `slot on ${day}.startTime`),
    endTime: asText(slot.endTime, `slot on ${day}.endTime`),
    venue: asEnum(slot.venue, venueKeys, `slot on ${day}.venue`),
  };
}

/** Un montant de dollars : un nombre positif, jamais un texte libre. */
function asAmount(value: unknown, where: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    invalid(`needs ${where} to be an amount in dollars, a positive number.`);
  }

  return value;
}

function parsePrice(value: unknown, sessionKey: string, index: number): SessionPrice {
  const where = `session ${sessionKey}.prices[${index}]`;
  const price = asRecord(value, where);

  return {
    label: asText(price.label, `${where}.label`),
    amount: asAmount(price.amount, `${where}.amount`),
    ...('short' in price ? { short: asText(price.short, `${where}.short`) } : {}),
  };
}

/** Les tarifs d'une session : au moins un, et un seul porte la durée abrégée
 * que le hero de l'accueil affiche à côté du montant. */
function parsePrices(value: unknown, sessionKey: string): SessionPrice[] {
  const prices = asList(value, `session ${sessionKey}.prices`);

  if (prices.length === 0) {
    invalid(`needs at least one price in session ${sessionKey}.`);
  }

  const parsed = prices.map((price, index) => parsePrice(price, sessionKey, index));
  const shortCount = parsed.filter((price) => price.short !== undefined).length;

  if (shortCount !== 1) {
    invalid(
      `needs exactly one price with a short label in session ${sessionKey} (the home hero shows it).`,
    );
  }

  return parsed;
}

function parseSession(
  value: unknown,
  venueKeys: readonly string[],
  sessionKeys: Set<string>,
): ClubSession {
  const session = asRecord(value, 'a session');
  const key = asEnum(session.key, SESSION_KEYS, 'session.key');

  // Une session déclarée deux fois rendrait le choix de la session courante
  // ambigu : la clé identifie la session, elle ne se partage pas.
  if (sessionKeys.has(key)) {
    invalid(`must not declare the session « ${key} » twice.`);
  }

  sessionKeys.add(key);
  const startsOn = asIsoDate(session.startsOn, `session ${key}.startsOn`);
  const endsOn = asIsoDate(session.endsOn, `session ${key}.endsOn`);

  if (endsOn <= startsOn) {
    invalid(`needs session ${key}.endsOn to come after startsOn.`);
  }

  const slots = asList(session.slots, `session ${key}.slots`);

  if (slots.length === 0) {
    invalid(`needs at least one practice slot in session ${key}.`);
  }

  return {
    key,
    startsOn,
    endsOn,
    ...('note' in session ? { note: asText(session.note, `session ${key}.note`) } : {}),
    slots: slots.map((slot) => parseSlot(slot, venueKeys)),
    prices: parsePrices(session.prices, key),
  };
}

/**
 * Valide le fichier de données avant publication : un lieu inconnu dans un
 * horaire, une session sans créneau, des dates inversées — le build échoue
 * au lieu de publier une page déformée, comme le contenu des pages.
 */
export function parseClubMetadata(source: string): ClubMetadata {
  const data: unknown = loadYaml(source);

  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    invalid('must be a mapping of named fields.');
  }

  const record = data as Record<string, unknown>;
  const venues = asList(record.venues, 'venues').map(parseVenue);

  if (venues.length === 0) {
    invalid('needs at least one venue.');
  }

  const declared = new Set(venues.map((venue) => venue.key));

  for (const key of VENUE_KEYS) {
    if (!declared.has(key)) {
      invalid(`is missing the venue « ${key} ».`);
    }
  }

  const sessionKeys = new Set<string>();
  const sessions = asList(record.sessions, 'sessions').map((session) =>
    parseSession(session, [...declared], sessionKeys),
  );

  if (sessions.length === 0) {
    invalid('needs at least one session.');
  }

  // Deux sessions qui se chevauchent rendraient le choix de la session
  // courante ambigu : c'est une erreur de saisie, pas un état du club.
  for (const session of sessions) {
    for (const other of sessions) {
      if (other.key !== session.key && other.startsOn < session.endsOn) {
        if (session.startsOn < other.endsOn) {
          invalid(`must not overlap sessions ${session.key} and ${other.key}.`);
        }
      }
    }
  }

  return { sessions, venues };
}

/** Le montant en dollars, écrit comme le site l'affiche : « 150 $ ». */
function amountLabel(amount: number): string {
  return `${amount} $`;
}

/** La ligne d'un tarif, telle qu'elle s'affiche sur la page Horaires :
 * « Session complète de 12 semaines : 150 $ ». */
export function priceLine(price: SessionPrice): string {
  return `${price.label} : ${amountLabel(price.amount)}`;
}

/** Le tarif en bref de la session pour le hero de l'accueil : le montant de
 * la session complète et sa durée abrégée — « 150 $ » et « 12 sem. ». Un
 * seul tarif porte le `short` (la validation du fichier l'exige). */
export function heroFee(session: ClubSession): { amount: string; short: string } {
  const price = session.prices.find((candidate) => candidate.short !== undefined);

  if (price?.short === undefined) {
    invalid(`needs session ${session.key} to give one price a short label.`);
  }

  return { amount: amountLabel(price.amount), short: price.short };
}

const fileCache: { source?: string; value?: ClubMetadata } = {};

/** Le fichier de données du club, lu au build et validé une fois. */
export function readClubMetadata(): ClubMetadata {
  const source = readFileSync(resolve(process.cwd(), metadataPath), 'utf8');

  if (fileCache.source !== source) {
    fileCache.source = source;
    fileCache.value = parseClubMetadata(source);
  }

  return fileCache.value as ClubMetadata;
}

/**
 * La session du jour : celle qui couvre la date, sinon la prochaine à venir
 * (l'entre-sessions montre déjà la rentrée), sinon la dernière passée. Les
 * dates sont ISO, donc l'ordre alphabétique est l'ordre chronologique —
 * c'est ce qui garde la comparaison simple et prévisible.
 */
export function currentSession(sessions: ClubSession[], isoDate: string): ClubSession {
  const containing = sessions.find(
    (session) => session.startsOn <= isoDate && isoDate <= session.endsOn,
  );

  if (containing !== undefined) {
    return containing;
  }

  const upcoming = sessions
    .filter((session) => session.startsOn > isoDate)
    .toSorted((first, second) => first.startsOn.localeCompare(second.startsOn));

  if (upcoming[0] !== undefined) {
    return upcoming[0];
  }

  const past = sessions.toSorted((first, second) =>
    second.startsOn.localeCompare(first.startsOn),
  );

  const last = past[0];

  if (last === undefined) {
    invalid('needs at least one session to pick the current one.');
  }

  return last;
}

/** Le jour abrégé d'un créneau : « Jeudi » → « Jeu ». */
export function dayShort(day: string): string {
  return WEEK_DAY_SHORTS[day] ?? day;
}

/**
 * La place d'un jour dans la semaine (Lundi = 0), pour ranger les créneaux
 * dans l'ordre où on les vit, pas dans l'ordre alphabétique.
 */
export function weekDayIndex(day: string): number {
  return WEEK_DAYS.indexOf(day as (typeof WEEK_DAYS)[number]);
}

/**
 * La date du jour en ISO « 2026-12-04 », pour choisir la session courante.
 * C'est le jour UTC : un build autour de minuit Montréal choisit la session
 * voisine quelques heures plus tôt que le site ne changerait d'horaire —
 * l'entre-sessions ne commence jamais pile à cette heure-là.
 */
export function todayIso(now: number = Date.now()): string {
  return new Date(now).toISOString().slice(0, 10);
}

/** L'heure compacte d'un créneau : « 20:00 » → « 20h00 », « 16:15 » → « 16h15 ». */
export function timeShort(time: string): string {
  return time.replace(':', 'h');
}

/** Le lieu de pratique portant cette clé, ou une erreur de build. */
export function venueByKey(venues: readonly ClubVenueData[], key: string): ClubVenueData {
  const venue = venues.find((candidate) => candidate.key === key);

  if (venue === undefined) {
    invalid(`is missing the venue « ${key} » used by a practice slot.`);
  }

  return venue;
}
