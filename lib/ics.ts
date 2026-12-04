// Lecture du flux ICS public du calendrier Google du club : les VEVENT y
// deviennent des occurrences à venir, récurrences hebdomadaires dépliées
// (les pratiques du club sont des sessions WEEKLY, avec parfois des EXDATE
// et des occurrences remplacées par RECURRENCE-ID), déjà converties en UTC
// par les règles d'heure avancée de la VTIMEZONE.
//
// Le module est pur — aucune entrée-sortie, aucune dépendance — et sert
// aussi bien la synchronisation quotidienne (tools/events-sync.ts) que les
// tests (lib/ics.test.ts). Ce qui n'est pas dans le flux réel du club
// n'est pas couvert : les récurrences complexes du standard (mensuelles,
// BYSETPOS…), c'est du contenu d'un autre calendrier.

/** Une ligne de propriété ICS dépliée (« SUMMARY:… », « RRULE:… »). */
type IcsProperties = string[];

/** Les composants VEVENT d'un flux, dans l'ordre. */
export type IcsEvents = IcsProperties[];

/** Les composants VTIMEZONE d'un flux (un par fuseau nommé). */
type IcsTimezoneBlocks = IcsProperties[];

/** Millisecondes : un jour, une heure, une semaine — le pas des récurrences. */
const DAY = 86_400_000;
const HOUR = 3_600_000;
const WEEK = 7 * DAY;

/** Jours de RFC 5545, dans l'ordre dimanche → samedi. */
const dayNames: readonly string[] = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

/**
 * Le flux déplié : chaque propriété ICS est raccrochée à sa première ligne
 * (la suite d'une ligne pliée commence par une espace ou une tabulation).
 * Les lignes vides sont écartées.
 */
export function unfoldIcs(ics: string): string[] {
  const lines = ics.split(/\r\n|\n|\r/u);
  const unfolded: string[] = [];

  for (const line of lines) {
    if ((line.startsWith(' ') || line.startsWith('\t')) && unfolded.length > 0) {
      unfolded[unfolded.length - 1] += line.slice(1);
    } else if (line !== '') {
      unfolded.push(line);
    }
  }

  return unfolded;
}

/** Les composants `BEGIN:name`…`END:name` d'un flux déplié. */
function collectBlocks(lines: string[], name: string): IcsProperties[] {
  const blocks: IcsProperties[] = [];
  let current: IcsProperties | null = null;

  for (const line of lines) {
    if (line === `BEGIN:${name}`) {
      current = [];
    } else if (line === `END:${name}`) {
      if (current !== null) {
        blocks.push(current);
        current = null;
      }
    } else if (current !== null) {
      current.push(line);
    }
  }

  return blocks;
}

/** Les VEVENT du flux. */
export function parseIcs(ics: string): IcsEvents {
  return collectBlocks(unfoldIcs(ics), 'VEVENT');
}

/** Les VTIMEZONE du flux, une par fuseau nommé. */
function parseTimezoneBlocks(ics: string): IcsTimezoneBlocks {
  return collectBlocks(unfoldIcs(ics), 'VTIMEZONE');
}

/** Nom d'une propriété : `RRULE` dans `RRULE:FREQ=…` comme dans
 * `DTSTART;TZID=…:…` — les paramètres ne font pas partie du nom. */
function propertyName(property: string): string {
  const cut = property.search(/[;:]/u);

  return cut === -1 ? property : property.slice(0, cut);
}

/** Valeur d'une propriété : `FREQ=…` dans `RRULE:FREQ=…`. */
function propertyValue(property: string): string {
  const colon = property.indexOf(':');

  return colon === -1 ? '' : property.slice(colon + 1);
}

/** Un paramètre nommé (`TZID`, `VALUE`) d'une propriété, ou null. */
function propertyParam(property: string, name: string): string | null {
  const colon = property.indexOf(':');
  const head = colon === -1 ? property : property.slice(0, colon);
  const match = new RegExp(`${name}=([^;]+)`, 'u').exec(head);

  return match === null ? null : match[1];
}

/** Les propriétés `NAME` d'un VEVENT : EXDATE peut être multiple. */
function allProperties(event: IcsProperties, name: string): string[] {
  return event.filter((property) => propertyName(property) === name);
}

/** La première propriété `NAME` d'un VEVENT, ou undefined. */
function firstProperty(event: IcsProperties, name: string): string | undefined {
  return allProperties(event, name).at(0);
}

/** Valeur texte d'une propriété, ou undefined. */
function valueOf(event: IcsProperties, name: string): string | undefined {
  const property = firstProperty(event, name);

  return property === undefined ? undefined : propertyValue(property);
}

/** Coupures d'un texte ICS : `\,` rend `,`, `\n` saute une ligne, `\\` rend `\`. */
function unescapeText(value: string): string {
  const pieces: string[] = [];
  let piece = '';

  for (let index = 0; index < value.length; index += 1) {
    const char = value[index];

    if (char === '\\' && index + 1 < value.length) {
      const next = value[index + 1];

      if (next === 'n' || next === 'N') {
        pieces.push(piece);
        piece = '';
      } else {
        piece += next;
      }
      index += 1;
    } else {
      piece += char;
    }
  }

  pieces.push(piece);

  return pieces.join('\n').trim();
}

/** L'HTML léger de Google dans DESCRIPTION (`&nbsp\;`, `<span>`) devient du texte. */
function plainText(value: string | undefined): string {
  if (value === undefined) {
    return '';
  }

  return unescapeText(value)
    .replaceAll(/<[^>]*>/gu, '')
    .replaceAll('&nbsp;', ' ')
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>');
}

/** Le corps d'une date ICS : `YYYYMMDD` et les heures de `THHMMSS`. */
type IcsParts = { ymd: string; hm: number };

/** `20260206`, `2026-02-06`, `20260206T0100`… ou null si mal formée. */
function parseParts(value: string): IcsParts | null {
  const compact = value.replaceAll('-', '');
  const match = /^(\d{8})(?:T(\d{6}))?$/u.exec(compact);

  if (match === null) {
    return null;
  }

  const time = match[2] ?? '000000';

  return {
    ymd: match[1],
    hm: Number(time.slice(0, 2)) * HOUR + Number(time.slice(2, 4)) * 60_000,
  };
}

/**
 * Une date ICS sans fuseau, comme epoch « local » : minuit UTC du jour porté
 * plus les heures écrites. Ce n'est pas un instant UTC — la valeur locale
 * reste telle quelle, et c'est elle que l'éclatement des récurrences fait
 * bouger de semaines entières ; offsetAt la convertit.
 */
function epochLocalOf(value: string): number | null {
  const parts = parseParts(value);

  if (parts === null) {
    return null;
  }

  const midnight = Date.UTC(
    Number(parts.ymd.slice(0, 4)),
    Number(parts.ymd.slice(4, 6)) - 1,
    Number(parts.ymd.slice(6, 8)),
  );

  return midnight + parts.hm;
}

/** Le jour de la semaine (0 = dimanche) d'un epoch local aligné sur minuit. */
function dayOf(local: number): number {
  return new Date(local).getUTCDay();
}

/** Le minuit local du dimanche de la semaine d'un epoch local. */
function weekFloor(local: number): number {
  return local - dayOf(local) * DAY - (local % DAY);
}

/** L'année locale d'un epoch local. */
function yearOf(local: number): number {
  return new Date(local).getUTCFullYear();
}

/**
 * Une règle d'heure d'un fuseau : son décalage et son passage annuel —
 * le n-ième jour de la semaine d'un mois, à une heure locale. DAYLIGHT et
 * STANDARD sont deux règles ainsi ; pour l'Amérique du Nord, l'heure
 * avancée court du passage de printemps à celui d'automne.
 */
type ZoneRule = {
  offset: number;
  month: number;
  /** Le n-ième jour de la semaine du mois (2SU de mars : ordinal 2). */
  ordinal: number;
  day: number;
  hour: number;
};

/** Un fuseau lu d'une VTIMEZONE. */
type IcsTimezone = {
  standard: ZoneRule;
  /** Null quand le fuseau n'a pas d'heure avancée. */
  daylight: ZoneRule | null;
};

/**
 * La VTIMEZONE en fuseau utilisable. Le passage de chaque règle vient de sa
 * RRULE YEARLY (`BYMONTH=3;BYDAY=2SU`) et de son DTSTART (l'heure du
 * passage, « à 2 h » le plus souvent).
 */
function parseZone(block: IcsProperties): IcsTimezone | null {
  const rule = (kind: string): ZoneRule | null => {
    let offset: number | undefined;
    let month = 0;
    let ordinal = 1;
    let day = -1;
    let hour = 2;
    let inside = false;

    for (const property of block) {
      if (property === `BEGIN:${kind}`) {
        inside = true;
        continue;
      }
      if (property === `END:${kind}`) {
        inside = false;
        continue;
      }
      if (!inside) {
        continue;
      }

      const name = propertyName(property);

      if (name === 'TZOFFSETTO') {
        const match = /^([+-])(\d{2})(\d{2})$/u.exec(propertyValue(property));

        if (match !== null) {
          const sign = match[1] === '-' ? -1 : 1;
          offset = sign * (Number(match[2]) * HOUR + Number(match[3]) * 60_000);
        }
      } else if (name === 'DTSTART') {
        const local = epochLocalOf(propertyValue(property));

        if (local !== null) {
          hour = Math.floor((local % DAY) / HOUR);
        }
      } else if (name === 'RRULE') {
        const monthMatch = /BYMONTH=(\d{1,2})/u.exec(propertyValue(property));

        if (monthMatch !== null) {
          month = Number(monthMatch[1]);
        }

        const dayMatch = /BYDAY=(-?\d+)?([A-Z]{2})/u.exec(propertyValue(property));

        if (dayMatch !== null) {
          ordinal = dayMatch[1] === undefined ? 1 : Number(dayMatch[1]);
          day = dayNames.indexOf(dayMatch[2]);
        }
      }
    }

    return offset === undefined || month === 0 || day === -1
      ? null
      : { offset, month, ordinal, day, hour };
  };

  const standard = rule('STANDARD');

  if (standard === null) {
    return null;
  }

  return { standard, daylight: rule('DAYLIGHT') };
}

/** L'epoch local du passage d'une règle pour une année donnée. */
function transitionOf(rule: ZoneRule, year: number): number {
  const firstOfMonth = Date.UTC(year, rule.month - 1, 1);
  const firstDay = dayOf(firstOfMonth);
  const firstTarget = 1 + ((rule.day - firstDay + 7) % 7);

  return (
    Date.UTC(year, rule.month - 1, firstTarget + (rule.ordinal - 1) * 7) +
    rule.hour * HOUR
  );
}

/**
 * Le décalage horaire (en millisecondes) d'un fuseau à un instant local.
 * Sans heure avancée, il est constant ; sinon, l'heure avancée court du
 * passage de printemps à celui d'automne de la même année locale.
 */
function offsetAt(zone: IcsTimezone, local: number): number {
  const { daylight } = zone;

  if (daylight === null) {
    return zone.standard.offset;
  }

  const year = yearOf(local);
  const spring = transitionOf(daylight, year);
  const fall = transitionOf(zone.standard, year);

  return spring <= local && local < fall ? daylight.offset : zone.standard.offset;
}

/**
 * Une occurrence d'activité : un instant (ou un jour entier) et les champs
 * utiles du VEVENT qui la porte. L'affichage — jour et heure en français,
 * au fuseau du site — est le travail de lib/events.ts, pas d'ici.
 */
export type Occurrence = {
  /** Epoch UTC du début. */
  start: number;
  /** Jour entier : un événement sans heure passe. */
  dateOnly: boolean;
  /** Titre de l'activité (SUMMARY, sans HTML). */
  title: string;
  /** Lieu (LOCATION), ou chaîne vide. */
  location: string;
  /** Description en texte plein (DESCRIPTION, sans HTML). */
  description: string;
};

/** Une récurrence hebdomadaire dépliée, au pas de ses paramètres. */
type WeeklyRule = {
  interval: number;
  byDays: number[];
  /** Epoch local de la fin de série (UNTIL), ou null (série ouverte). */
  until: number | null;
  /** Nombre d'occurrences de la série (COUNT), ou null (série ouverte). */
  count: number | null;
};

/** `FREQ=WEEKLY;BYDAY=TH` devient une règle, ou null (récurrence non hebdomadaire). */
function parseWeeklyRule(rrule: string, startDay: number): WeeklyRule | null {
  const parts = new Map<string, string>();

  for (const part of rrule.split(';')) {
    const [key, value] = part.split('=');
    if (key !== undefined && value !== undefined) {
      parts.set(key, value);
    }
  }

  if (parts.get('FREQ') !== 'WEEKLY') {
    return null;
  }

  const interval = Math.max(1, Number(parts.get('INTERVAL') ?? '1'));
  const byDayParam = parts.get('BYDAY');
  const byDays =
    byDayParam === undefined
      ? [startDay]
      : byDayParam
          .split(',')
          .map((token) => dayNames.indexOf(token))
          .filter((day) => day !== -1);
  const untilParam = parts.get('UNTIL');
  // UNTIL en UTC (« …Z ») ou en jour entier : les deux bornent la série au
  // jour près — l'heure exacte de fin n'écarte jamais une pratique du club,
  // qui commence bien avant minuit.
  const untilLocal =
    untilParam === undefined
      ? null
      : epochLocalOf(untilParam.endsWith('Z') ? untilParam.slice(0, -1) : untilParam);
  const countParam = parts.get('COUNT');
  const count = countParam === undefined ? null : Number(countParam);

  return { interval, byDays, until: untilLocal, count };
}

/** La valeur d'une date ICS, sans son fuseau : l'epoch local de son écriture. */
function wallEpochOf(value: string): number | null {
  return epochLocalOf(value.endsWith('Z') ? value.slice(0, -1) : value);
}

/** Les champs d'une occurrence, portés par le VEVENT qui la définit. */
function occurrenceOf(
  event: IcsProperties,
  start: number,
  dateOnly: boolean,
): Occurrence {
  return {
    start,
    dateOnly,
    title: plainText(valueOf(event, 'SUMMARY')),
    location: plainText(valueOf(event, 'LOCATION')),
    description: plainText(valueOf(event, 'DESCRIPTION')),
  };
}

/**
 * Les prochaines occurrences des VEVENT d'un flux.
 *
 * - chaque VEVENT sans RECURRENCE-ID est une série : sa RRULE WEEKLY
 *   (si présente) est dépliée jusqu'à `limit`, sinon son DTSTART seul ;
 * - les EXDATE écartent des occurrences précises, les VEVENT portant un
 *   RECURRENCE-ID de la même série (même UID) les remplacent — titre, lieu
 *   et heures de l'occurrence remplacée deviennent les leurs ;
 * - une récurrence qui n'est pas WEEKLY garde son DTSTART seul : le flux du
 *   club n'en porte pas d'autre, hors celles de ses fuseaux ;
 * - les occurrences déjà commencées (`now`) sont écartées, et le résultat
 *   va du plus tôt au plus tard, plafonné à `limit` occurrences.
 *
 * Les heures d'une occurrence restent celles du fuseau de sa série : une
 * pratique de 20 h à Toronto reste « 20 h », même présentée ailleurs.
 */
/** Une série d'occurrences, validée en première passe. */
type Master = {
  event: IcsProperties;
  uid: string;
  startProperty: string;
  /** L'écriture locale du DTSTART, lisible dès la première passe. */
  startWall: number;
};

function expandOccurrences(
  events: IcsEvents,
  zones: Map<string, IcsTimezone>,
  now: number,
  limit: number,
): Occurrence[] {
  const masters: Master[] = [];
  const overrides = new Map<string, Occurrence>();
  const upcoming: Occurrence[] = [];
  const seen = new Set<string>();

  for (const event of events) {
    const uid = valueOf(event, 'UID');
    const startProperty = firstProperty(event, 'DTSTART');

    if (uid === undefined || startProperty === undefined) {
      continue;
    }
    if (valueOf(event, 'STATUS') === 'CANCELLED') {
      continue;
    }

    const tzid = propertyParam(startProperty, 'TZID');
    const zone = tzid === null ? null : (zones.get(tzid) ?? null);
    const recurrenceProperty = firstProperty(event, 'RECURRENCE-ID');

    if (recurrenceProperty === undefined) {
      const startWall = wallEpochOf(propertyValue(startProperty));

      if (startWall === null) {
        continue;
      }

      masters.push({ event, uid, startProperty, startWall });
      continue;
    }

    // Le remplacement d'une occurrence (RECURRENCE-ID) : son DTSTART réel,
    // au fuseau de la série qu'il remplace.
    const wall = wallEpochOf(propertyValue(startProperty));
    const recurrenceWall = wallEpochOf(propertyValue(recurrenceProperty));

    if (wall === null || recurrenceWall === null) {
      continue;
    }

    const toUtc = (local: number): number =>
      local - (zone === null ? 0 : offsetAt(zone, local));

    overrides.set(
      `${uid}|${toUtc(recurrenceWall)}`,
      occurrenceOf(event, toUtc(wall), propertyParam(startProperty, 'VALUE') === 'DATE'),
    );
  }

  for (const { event, uid, startProperty, startWall } of masters) {
    // La première passe a validé chaque maître : UID, DTSTART et son
    // écriture locale y sont déjà lisibles.
    const tzid = propertyParam(startProperty, 'TZID');
    const zone = tzid === null ? null : (zones.get(tzid) ?? null);
    const dateOnly = propertyParam(startProperty, 'VALUE') === 'DATE';

    const toUtc = (local: number): number =>
      local - (zone === null ? 0 : offsetAt(zone, local));

    const rrule = valueOf(event, 'RRULE');
    const weekly = rrule === undefined ? null : parseWeeklyRule(rrule, dayOf(startWall));

    // Les occurrences écartées (EXDATE) : comparées à l'écriture locale,
    // au fuseau de la série.
    const exdates = new Set<number>();

    for (const property of allProperties(event, 'EXDATE')) {
      for (const value of propertyValue(property).split(',')) {
        const exdate = wallEpochOf(value);

        if (exdate !== null) {
          exdates.add(exdate);
        }
      }
    }

    // Les créneaux de la série, en écriture locale : la RRULE dépliée, ou
    // le seul DTSTART. La fenêtre part du début de la série — un COUNT se
    // compte depuis là — et l'horizon s'étend bien après `now`, pour
    // couvrir `limit` occurrences même sur une série ouverte.
    const slots: number[] = [];

    if (weekly === null) {
      slots.push(startWall);
    } else {
      const firstWeek = weekFloor(startWall);
      // L'heure de la série : celle du DTSTART, reportée sur chaque créneau.
      const timeOfDay = startWall % DAY;
      const horizon = now + (limit + 2) * weekly.interval * WEEK;
      let generated = 0;
      let week = 0;

      outer: while (week < 1000) {
        for (const day of weekly.byDays) {
          const local = firstWeek + week * weekly.interval * WEEK + day * DAY + timeOfDay;

          if (local < startWall) {
            continue;
          }

          const utc = toUtc(local);

          if (utc > horizon) {
            break outer;
          }
          if (weekly.until !== null && utc > weekly.until + DAY) {
            break outer;
          }
          if (weekly.count !== null && generated >= weekly.count) {
            break outer;
          }
          generated += 1;

          if (exdates.has(local)) {
            continue;
          }

          slots.push(local);
        }

        week += 1;
      }
    }

    for (const slot of slots) {
      const utc = toUtc(slot);

      if (utc <= now) {
        continue;
      }

      // Une occurrence remplacée (RECURRENCE-ID) cède la place à la sienne.
      const override = overrides.get(`${uid}|${utc}`);

      if (override !== undefined) {
        overrides.delete(`${uid}|${utc}`);
        upcoming.push(override);
        continue;
      }

      const key = `${utc}|${valueOf(event, 'SUMMARY')}`;

      if (seen.has(key)) {
        continue;
      }
      seen.add(key);

      upcoming.push(occurrenceOf(event, utc, dateOnly));
    }
  }

  // Les remplacements qui n'ont pas rencontré leur occurrence d'origine
  // restent des activités à part entière : Google peut publier un
  // RECURRENCE-ID en dehors de toute série encore lisible.
  for (const override of overrides.values()) {
    if (override.start > now) {
      upcoming.push(override);
    }
  }

  return upcoming.toSorted((first, second) => first.start - second.start).slice(0, limit);
}

/**
 * Le flux ICS entier devient ses prochaines occurrences : fuseaux lus des
 * VTIMEZONE, VEVENT dépliés par expandOccurrences.
 */
export function upcomingFromIcs(ics: string, now: number, limit: number): Occurrence[] {
  const zones = new Map<string, IcsTimezone>();

  for (const block of parseTimezoneBlocks(ics)) {
    const zone = parseZone(block);
    const tzid = valueOf(block, 'TZID');

    if (zone !== null && tzid !== undefined) {
      zones.set(tzid, zone);
    }
  }

  return expandOccurrences(parseIcs(ics), zones, now, limit);
}
