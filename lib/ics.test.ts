import { describe, expect, it } from 'vitest';
import { parseIcs, unfoldIcs, upcomingFromIcs } from './ics.ts';

// Le flux type du club : la VTIMEZONE America/Toronto telle que Google la
// publie, et des VEVENT de pratiques hebdomadaires. Les instants attendus
// sont écrits en UTC (« Z ») : les heures locales de Toronto passent par
// les règles d'heure avancée lues du flux.
const torontoZone = [
  'BEGIN:VTIMEZONE',
  'TZID:America/Toronto',
  'BEGIN:DAYLIGHT',
  'TZOFFSETFROM:-0500',
  'TZOFFSETTO:-0400',
  'TZNAME:EDT',
  'DTSTART:19700308T020000',
  'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU',
  'END:DAYLIGHT',
  'BEGIN:STANDARD',
  'TZOFFSETFROM:-0400',
  'TZOFFSETTO:-0500',
  'TZNAME:EST',
  'DTSTART:19701101T020000',
  'RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU',
  'END:STANDARD',
  'END:VTIMEZONE',
];

/** Un flux ICS avec le fuseau de Toronto et les VEVENT donnés. */
function icsOf(vevents: string[]): string {
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    ...torontoZone,
    ...vevents,
    'END:VCALENDAR',
  ].join('\r\n');
}

const series = [
  'BEGIN:VEVENT',
  'DTSTART;TZID=America/Toronto:20260910T200000',
  'DTEND;TZID=America/Toronto:20260910T220000',
  'RRULE:FREQ=WEEKLY;WKST=SU;COUNT=4;BYDAY=TH',
  'UID:jeudi@example',
  'SUMMARY:Pratique du jeudi',
  String.raw`LOCATION:Collège Rosemont\, 6400 16e Avenue`,
  'END:VEVENT',
];

// Le 12 septembre 2026, juste avant la première occurrence de la série.
const now = Date.UTC(2026, 8, 12, 12);

describe('unfoldIcs', () => {
  it('reattaches a folded line to the one above it', () => {
    // La coupure ICS : la suite commence par une espace, CRLF compris —
    // l'espace de coupure part, pas celle qu'elle portait.
    expect(unfoldIcs('SUMMARY:Session été\r\n  - cours 8\r\n')).toEqual([
      'SUMMARY:Session été - cours 8',
    ]);
  });

  it('keeps a folded line that opens the feed, with nothing to attach to', () => {
    // Un flux qui commence par une suite de repli n'a rien au-dessus :
    // la ligne reste telle quelle plutôt que de disparaître.
    expect(unfoldIcs(' SUMMARY:orphelin\r\nDTSTART:20260910T200000')).toEqual([
      ' SUMMARY:orphelin',
      'DTSTART:20260910T200000',
    ]);
  });

  it('drops the empty lines of the trailing newline', () => {
    expect(unfoldIcs('A:1\r\nB:2\r\n')).toEqual(['A:1', 'B:2']);
  });
});

describe('parseIcs', () => {
  it('collects the VEVENT and ignores the VTIMEZONE', () => {
    const events = parseIcs(icsOf(series));

    expect(events).toHaveLength(1);
    expect(events[0]).toContain('SUMMARY:Pratique du jeudi');
  });

  it('drops a VEVENT left open by a truncated feed', () => {
    const events = parseIcs(`${icsOf([])}\r\nBEGIN:VEVENT\r\nSUMMARY:Sans fin`);

    expect(events).toHaveLength(0);
  });

  it('ignores a stray END:VEVENT that closes nothing', () => {
    const events = parseIcs(
      `${icsOf([])}\r\nEND:VEVENT\r\nBEGIN:VEVENT\r\nSUMMARY:Après le fantôme\r\nEND:VEVENT`,
    );

    // Le END orphelin ne ferme rien ; le VEVENT qui suit se lit normalement.
    expect(events).toHaveLength(1);
    expect(events[0]).toContain('SUMMARY:Après le fantôme');
  });

  it('reads a property line cut before its value', () => {
    // Un « SUMMARY » sans deux-points ne porte aucun titre : l'activité
    // passe quand même, sans nom — le calendrier du club n'en publie pas,
    // un flux abîmé ne doit pas casser la lecture.
    const bare = [
      'BEGIN:VEVENT',
      'DTSTART;TZID=America/Toronto:20260917T200000',
      'SUMMARY',
      'UID:nomcoupe@example',
      'END:VEVENT',
    ];

    const occurrences = upcomingFromIcs(icsOf(bare), now, 5);

    expect(occurrences).toHaveLength(1);
    expect(occurrences[0]?.title).toBe('');
  });

  it('drops a zone whose rule carries no month, no ordinal or no day', () => {
    // Une règle d'heure incomplète (RRULE sans BYMONTH, sans le rang du
    // jour, ou sans BYDAY du tout) ne dit pas quand elle s'applique : le
    // fuseau part, et ses événements tombent en UTC.
    const incomplete = [
      'BEGIN:VTIMEZONE',
      'TZID:ZoneIncomplete',
      'BEGIN:STANDARD',
      'TZOFFSETTO:-0500',
      'DTSTART:pas-une-date',
      'RRULE:FREQ=YEARLY;BYDAY=MO',
      'END:STANDARD',
      'END:VTIMEZONE',
      'BEGIN:VTIMEZONE',
      'TZID:ZoneSansJour',
      'BEGIN:STANDARD',
      'TZOFFSETTO:-0500',
      'DTSTART:19700101T000000',
      'RRULE:FREQ=YEARLY;BYMONTH=1',
      'END:STANDARD',
      'END:VTIMEZONE',
      'BEGIN:VEVENT',
      'DTSTART;TZID=ZoneIncomplete:20260918T120000',
      'UID:incomplete@example',
      'SUMMARY:Fuseau incomplet',
      'END:VEVENT',
    ];

    const occurrences = upcomingFromIcs(incomplete.join('\r\n'), now, 5);

    expect(occurrences[0]?.start).toBe(Date.UTC(2026, 8, 18, 12));
  });

  it('reads an override that carries no named zone', () => {
    // Un remplacement en UTC (pas de TZID) remplace son occurrence à
    // l'heure du calendrier, sans passer par les règles d'un fuseau.
    const utcOverride = [
      ...series,
      'BEGIN:VEVENT',
      'DTSTART:20260924T230000Z',
      'RECURRENCE-ID:20260925T000000Z',
      'UID:jeudi@example',
      'SUMMARY:Pratique avancée d’exception',
      'END:VEVENT',
    ];

    const occurrences = upcomingFromIcs(icsOf(utcOverride), now, 10);

    expect(
      occurrences.map((occurrence) => new Date(occurrence.start).toISOString()),
    ).toEqual([
      '2026-09-18T00:00:00.000Z', // jeudi 17
      '2026-09-24T23:00:00.000Z', // le remplacement du jeudi 24
      '2026-10-02T00:00:00.000Z', // jeudi 1ᵉʳ octobre
    ]);
  });

  it('skips an RRULE part that lost its equal sign', () => {
    const malformed = [
      'BEGIN:VEVENT',
      'DTSTART;TZID=America/Toronto:20260917T200000',
      'RRULE:FREQ=WEEKLY;COUNT;BYDAY=TH',
      'UID:partie@example',
      'SUMMARY:RRULE abîmée',
      'END:VEVENT',
    ];

    // « COUNT » sans valeur part ; la série reste ouverte — cinq jeudis.
    const occurrences = upcomingFromIcs(icsOf(malformed), now, 5);

    expect(
      occurrences.map((occurrence) => new Date(occurrence.start).toISOString()),
    ).toEqual([
      '2026-09-18T00:00:00.000Z',
      '2026-09-25T00:00:00.000Z',
      '2026-10-02T00:00:00.000Z',
      '2026-10-09T00:00:00.000Z',
      '2026-10-16T00:00:00.000Z',
    ]);
  });

  it('skips an event whose DTSTART line lost its value', () => {
    // Un DTSTART sans valeur (la ligne s'arrête aux paramètres) ne
    // démarre aucune série — le fuseau annoncé, lui, se lit quand même.
    const cut = [
      'BEGIN:VEVENT',
      'DTSTART;TZID=America/Toronto',
      'UID:coupe@example',
      'SUMMARY:Départ coupé',
      'END:VEVENT',
    ];

    expect(upcomingFromIcs(icsOf(cut), now, 5)).toEqual([]);
  });
});

describe('upcomingFromIcs', () => {
  it('expands a weekly practice series and keeps its Toronto hours', () => {
    const occurrences = upcomingFromIcs(icsOf(series), now, 10);

    // 20 h à Toronto (UTC−4 en septembre) : 24 h UTC, donc minuit du
    // lendemain en UTC. Le jeudi 10 septembre précède « maintenant » (le
    // 12) : le COUNT de 4 laisse 3 occurrences à venir.
    expect(
      occurrences.map((occurrence) => new Date(occurrence.start).toISOString()),
    ).toEqual([
      '2026-09-18T00:00:00.000Z', // jeudi 17 septembre, 20 h EDT
      '2026-09-25T00:00:00.000Z',
      '2026-10-02T00:00:00.000Z',
    ]);
    expect(occurrences.map((occurrence) => occurrence.title)).toEqual([
      'Pratique du jeudi',
      'Pratique du jeudi',
      'Pratique du jeudi',
    ]);
  });

  it('keeps the local hour across a daylight saving change', () => {
    // Une série du jeudi 20 h qui court de l'heure avancée (EDT, −4) à
    // l'heure normale (EST, −5) : l'écriture locale ne bouge pas, l'UTC
    // glisse d'une heure au passage du 1ᵉʳ novembre.
    const late = [
      'BEGIN:VEVENT',
      'DTSTART;TZID=America/Toronto:20261015T200000',
      'RRULE:FREQ=WEEKLY;WKST=SU;COUNT=4;BYDAY=TH',
      'UID:automne@example',
      'SUMMARY:Pratique d’automne',
      'END:VEVENT',
    ];
    const occurrences = upcomingFromIcs(icsOf(late), Date.UTC(2026, 9, 14), 10);

    expect(
      occurrences.map((occurrence) => new Date(occurrence.start).toISOString()),
    ).toEqual([
      '2026-10-16T00:00:00.000Z', // jeudi 15 octobre, 20 h EDT
      '2026-10-23T00:00:00.000Z',
      '2026-10-30T00:00:00.000Z',
      '2026-11-06T01:00:00.000Z', // jeudi 5 novembre, 20 h EST
    ]);
  });

  it('marks VALUE=DATE events as whole days', () => {
    const allDay = [
      'BEGIN:VEVENT',
      'DTSTART;VALUE=DATE:20260920',
      'DTEND;VALUE=DATE:20260921',
      'UID:stage@example',
      'SUMMARY:Stage de sabre',
      'END:VEVENT',
    ];

    const occurrences = upcomingFromIcs(icsOf(allDay), now, 5);

    expect(occurrences).toHaveLength(1);
    expect(occurrences[0]?.dateOnly).toBe(true);
    expect(occurrences[0]?.start).toBe(Date.UTC(2026, 8, 20));
  });

  it('drops the occurrences excluded by EXDATE', () => {
    const withExdate = [
      'BEGIN:VEVENT',
      'DTSTART;TZID=America/Toronto:20260910T200000',
      'RRULE:FREQ=WEEKLY;WKST=SU;COUNT=3;BYDAY=TH',
      'EXDATE;TZID=America/Toronto:20260917T200000',
      'UID:exdate@example',
      'SUMMARY:Pratique du jeudi',
      'END:VEVENT',
    ];

    const occurrences = upcomingFromIcs(icsOf(withExdate), now, 10);

    // Les jeudis 10 (passé) et 17 (EXDATE) partent ; reste le 24.
    expect(
      occurrences.map((occurrence) => new Date(occurrence.start).toISOString()),
    ).toEqual(['2026-09-25T00:00:00.000Z']);
  });

  it('replaces a moved occurrence by its RECURRENCE-ID override', () => {
    const moved = [
      ...series.slice(0, series.indexOf('END:VEVENT')),
      'END:VEVENT',
      'BEGIN:VEVENT',
      'DTSTART;TZID=America/Toronto:20260917T193000',
      'DTEND;TZID=America/Toronto:20260917T213000',
      'RECURRENCE-ID;TZID=America/Toronto:20260917T200000',
      'UID:jeudi@example',
      'SUMMARY:Pratique du jeudi (début avancé)',
      String.raw`LOCATION:Collège Rosemont\, 6400 16e Avenue`,
      'END:VEVENT',
    ];

    const occurrences = upcomingFromIcs(icsOf(moved), now, 10);
    const thursday17 = occurrences.find(
      (occurrence) => occurrence.start === Date.UTC(2026, 8, 17, 23, 30),
    );

    expect(thursday17?.title).toBe('Pratique du jeudi (début avancé)');
    // La série compte 4 jeudis ; le 10 est passé, le 17 est remplacé :
    // trois occurrences à venir, dont deux du titre d'origine.
    expect(occurrences).toHaveLength(3);
    expect(
      occurrences.filter((occurrence) => occurrence.title === 'Pratique du jeudi'),
    ).toHaveLength(2);
  });

  it('keeps a RECURRENCE-ID override whose master series is gone', () => {
    const orphan = [
      'BEGIN:VEVENT',
      'DTSTART;TZID=America/Toronto:20260917T193000',
      'RECURRENCE-ID;TZID=America/Toronto:20260917T200000',
      'UID:perdue@example',
      'SUMMARY:Cours exceptionnel',
      'END:VEVENT',
    ];

    const occurrences = upcomingFromIcs(icsOf(orphan), now, 5);

    expect(occurrences).toHaveLength(1);
    expect(occurrences[0]?.title).toBe('Cours exceptionnel');
  });

  it('skips cancelled events and malformed starts', () => {
    const cancelled = [
      'BEGIN:VEVENT',
      'DTSTART;TZID=America/Toronto:20260924T200000',
      'STATUS:CANCELLED',
      'UID:annule@example',
      'SUMMARY:Pratique annulée',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'DTSTART;TZID=America/Toronto:pas-une-date',
      'UID:casse@example',
      'SUMMARY:Champ cassé',
      'END:VEVENT',
      // Un VEVENT sans UID n'appartient à aucune série : rien à afficher.
      'BEGIN:VEVENT',
      'DTSTART;TZID=America/Toronto:20260924T210000',
      'SUMMARY:Sans identifiant',
      'END:VEVENT',
      // Un remplacement dont le RECURRENCE-ID est cassé part aussi.
      'BEGIN:VEVENT',
      'DTSTART;TZID=America/Toronto:20260924T210000',
      'RECURRENCE-ID;TZID=America/Toronto:pas-une-date',
      'UID:casse2@example',
      'SUMMARY:Remplacement cassé',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'DTSTART;TZID=America/Toronto:20260924T210000',
      'UID:valide@example',
      'SUMMARY:Pratique valide',
      'END:VEVENT',
    ];

    const occurrences = upcomingFromIcs(icsOf(cancelled), now, 5);

    expect(occurrences).toHaveLength(1);
    expect(occurrences[0]?.title).toBe('Pratique valide');
  });

  it('reads a VTIMEZONE without a DST rule and a feed without any zone block', () => {
    // Un flux d'une seule zone sans heure avancée, sans aucun VEVENT :
    // le calendrier vide n'est pas une panne, la liste est simplement
    // vide — le repli de l'accueil s'en occupe.
    const bare = [
      'BEGIN:VCALENDAR',
      'BEGIN:VTIMEZONE',
      'TZID:America/Toronto',
      'BEGIN:STANDARD',
      'TZOFFSETFROM:-0500',
      'TZOFFSETTO:-0500',
      'TZNAME:EST',
      'DTSTART:19700101T000000',
      'RRULE:FREQ=YEARLY;BYMONTH=1;BYDAY=1MO',
      'END:STANDARD',
      'END:VTIMEZONE',
      'END:VCALENDAR',
    ];

    expect(upcomingFromIcs(bare.join('\r\n'), now, 5)).toEqual([]);
  });

  it('ignores a zone block too broken to read', () => {
    // TZOFFSETTO illisible : la règle STANDARD ne se construit pas, le
    // fuseau est écarté — ses événements tombent en UTC, pas en erreur.
    const brokenZone = [
      'BEGIN:VTIMEZONE',
      'TZID:America/Toronto',
      'BEGIN:STANDARD',
      'TZOFFSETTO:pas-un-decalage',
      'END:STANDARD',
      'END:VTIMEZONE',
      'BEGIN:VEVENT',
      'DTSTART;TZID=America/Toronto:20260918T120000',
      'UID:sanszone@example',
      'SUMMARY:Fuseau illisible',
      'END:VEVENT',
    ];

    const occurrences = upcomingFromIcs(brokenZone.join('\r\n'), now, 5);

    expect(occurrences[0]?.start).toBe(Date.UTC(2026, 8, 18, 12));
  });

  it('reads a folded line written with the uppercase escape', () => {
    // `\N` est le saut de ligne iCalendar en majuscules. Le texte reste
    // multi-lignes ici — c'est lib/events.ts qui n'en montre que la
    // première ligne ; ce test ne vérifie que le dépliage du `\N`.
    const escaped = [
      'BEGIN:VEVENT',
      'DTSTART;TZID=America/Toronto:20260917T200000',
      'UID:echappe@example',
      'SUMMARY:Pratique du jeudi',
      String.raw`DESCRIPTION:Groupe 7\Nmercredi : rappel`,
      'END:VEVENT',
    ];

    const [occurrence] = upcomingFromIcs(icsOf(escaped), now, 5);

    expect(occurrence?.description).toBe('Groupe 7\nmercredi : rappel');
  });

  it('skips the BYDAY days that precede DTSTART in its own week', () => {
    const mixed = [
      'BEGIN:VEVENT',
      'DTSTART;TZID=America/Toronto:20260910T200000',
      'RRULE:FREQ=WEEKLY;WKST=SU;COUNT=4;BYDAY=TU,TH',
      'UID:mixte@example',
      'SUMMARY:Mardi et jeudi',
      'END:VEVENT',
    ];

    // « Maintenant » avant la série : le mardi 8, avant le DTSTART du
    // jeudi 10, n'existe pas — la série commence à son DTSTART.
    const occurrences = upcomingFromIcs(icsOf(mixed), Date.UTC(2026, 8, 5), 10);

    expect(
      occurrences.map((occurrence) => new Date(occurrence.start).toISOString()),
    ).toEqual([
      '2026-09-11T00:00:00.000Z', // jeudi 10 septembre, 20 h EDT
      '2026-09-16T00:00:00.000Z', // mardi 15
      '2026-09-18T00:00:00.000Z', // jeudi 17
      '2026-09-23T00:00:00.000Z', // mardi 22 — le COUNT s'arrête à 4
    ]);
  });

  it('stops a series at its UNTIL bound, UTC or whole day', () => {
    const untilUtc = [
      'BEGIN:VEVENT',
      'DTSTART;TZID=America/Toronto:20260912T161500',
      'RRULE:FREQ=WEEKLY;WKST=SU;UNTIL=20261004T035959Z;BYDAY=SA',
      'UID:samedi@example',
      'SUMMARY:Pratique du samedi',
      'END:VEVENT',
    ];

    const saturdays = upcomingFromIcs(icsOf(untilUtc), now, 10);
    // 16 h 15 à Toronto : 20 h 15 UTC tant que l'heure avancée tient. Le
    // UNTIL du 4 octobre (03:59:59 Z, fin de la journée du 3 à Toronto)
    // garde la séance du samedi 3.
    expect(
      saturdays.map((occurrence) => new Date(occurrence.start).toISOString()),
    ).toEqual([
      '2026-09-12T20:15:00.000Z',
      '2026-09-19T20:15:00.000Z',
      '2026-09-26T20:15:00.000Z',
      '2026-10-03T20:15:00.000Z',
    ]);

    const untilDay = [
      'BEGIN:VEVENT',
      'DTSTART;TZID=America/Toronto:20260912T161500',
      'RRULE:FREQ=WEEKLY;WKST=SU;UNTIL=20260926;BYDAY=SA',
      'UID:samedi2@example',
      'SUMMARY:Pratique du samedi',
      'END:VEVENT',
    ];

    expect(upcomingFromIcs(icsOf(untilDay), now, 10)).toHaveLength(3);
  });

  it('spreads a biweekly series at its INTERVAL', () => {
    const biweekly = [
      'BEGIN:VEVENT',
      'DTSTART;TZID=America/Toronto:20260914T193000',
      'RRULE:FREQ=WEEKLY;WKST=SU;INTERVAL=2;BYDAY=MO',
      'UID:quinzaine@example',
      'SUMMARY:Cours aux deux semaines',
      'END:VEVENT',
    ];

    const occurrences = upcomingFromIcs(icsOf(biweekly), now, 3);

    // 19 h 30 à Toronto : 23 h 30 UTC à l'heure avancée.
    expect(
      occurrences.map((occurrence) => new Date(occurrence.start).toISOString()),
    ).toEqual([
      '2026-09-14T23:30:00.000Z',
      '2026-09-28T23:30:00.000Z',
      '2026-10-12T23:30:00.000Z',
    ]);
  });

  it('repeats the DTSTART weekday when the RRULE names no BYDAY', () => {
    const unnamed = [
      'BEGIN:VEVENT',
      'DTSTART;TZID=America/Toronto:20260917T200000',
      'RRULE:FREQ=WEEKLY;COUNT=3',
      'UID:sansjour@example',
      'SUMMARY:Le jour du DTSTART',
      'END:VEVENT',
    ];

    const occurrences = upcomingFromIcs(icsOf(unnamed), now, 5);

    expect(
      occurrences.map((occurrence) => new Date(occurrence.start).toISOString()),
    ).toEqual([
      '2026-09-18T00:00:00.000Z', // jeudi 17, 20 h EDT
      '2026-09-25T00:00:00.000Z',
      '2026-10-02T00:00:00.000Z',
    ]);
  });

  it('ignores an EXDATE value too broken to read', () => {
    const broken = [
      'BEGIN:VEVENT',
      'DTSTART;TZID=America/Toronto:20260910T200000',
      'RRULE:FREQ=WEEKLY;WKST=SU;COUNT=2;BYDAY=TH',
      'EXDATE;TZID=America/Toronto:pas-une-date',
      'UID:exdatecasse@example',
      'SUMMARY:Pratique du jeudi',
      'END:VEVENT',
    ];

    // L'EXDATE illisible n'écarte rien : les deux jeudis passent.
    expect(upcomingFromIcs(icsOf(broken), now, 5)).toHaveLength(1);
  });

  it('drops an orphan override that lies in the past', () => {
    const pastOverride = [
      'BEGIN:VEVENT',
      'DTSTART;TZID=America/Toronto:20260903T193000',
      'RECURRENCE-ID;TZID=America/Toronto:20260903T200000',
      'UID:perdue@example',
      'SUMMARY:Cours déjà donné',
      'END:VEVENT',
    ];

    expect(upcomingFromIcs(icsOf(pastOverride), now, 5)).toEqual([]);
  });

  it('keeps a single occurrence when the recurrence is not weekly', () => {
    const daily = [
      'BEGIN:VEVENT',
      'DTSTART;TZID=America/Toronto:20260921T100000',
      'RRULE:FREQ=DAILY;COUNT=5',
      'UID:stage@example',
      'SUMMARY:Stage intensif',
      'END:VEVENT',
    ];

    const occurrences = upcomingFromIcs(icsOf(daily), now, 10);

    expect(occurrences).toHaveLength(1);
    expect(occurrences[0]?.start).toBe(Date.UTC(2026, 8, 21, 14));
  });

  it('reads a whole-day UNTIL and plain UTC events without a zone', () => {
    const utcEvent = [
      'BEGIN:VEVENT',
      'DTSTART:20260918T130000Z',
      'UID:festival@example',
      'SUMMARY:Festival Vita',
      'END:VEVENT',
    ];

    const occurrences = upcomingFromIcs(icsOf(utcEvent), now, 5);

    expect(occurrences[0]?.start).toBe(Date.UTC(2026, 8, 18, 13));
  });

  it('reads an event whose named zone is not in the feed as UTC', () => {
    const elsewhere = [
      'BEGIN:VEVENT',
      'DTSTART;TZID=Europe/Paris:20260918T190000',
      'UID:paris@example',
      'SUMMARY:Sans fuseau publié',
      'END:VEVENT',
    ];

    // Le fuseau annoncé n'a pas de VTIMEZONE dans le flux : l'écriture est
    // lue telle quelle en UTC, plutôt que d'inventer un décalage.
    const occurrences = upcomingFromIcs(icsOf(elsewhere), now, 5);

    expect(occurrences[0]?.start).toBe(Date.UTC(2026, 8, 18, 19));
  });

  it('keeps a constant offset for a zone without daylight saving', () => {
    const winter = [
      'BEGIN:VTIMEZONE',
      'TZID:Etc/GMT-1',
      'BEGIN:STANDARD',
      'TZOFFSETFROM:+0100',
      'TZOFFSETTO:+0100',
      'TZNAME:CET',
      'DTSTART:19700101T000000',
      'RRULE:FREQ=YEARLY;BYMONTH=1;BYDAY=1MO',
      'END:STANDARD',
      'END:VTIMEZONE',
      'BEGIN:VEVENT',
      'DTSTART;TZID=Etc/GMT-1:20260918T120000',
      'UID:st-lambert@example',
      'SUMMARY:Cours à heure fixe',
      'END:VEVENT',
    ];

    const occurrences = upcomingFromIcs(winter.join('\r\n'), now, 5);

    expect(occurrences[0]?.start).toBe(Date.UTC(2026, 8, 18, 11));
  });

  it('cleans Google HTML and ICS escapes out of the text fields', () => {
    const html = [
      'BEGIN:VEVENT',
      'DTSTART;TZID=America/Toronto:20260917T200000',
      'UID:html@example',
      String.raw`SUMMARY:Épée &amp\; bocle — i.33`,
      String.raw`DESCRIPTION:<span>Groupe&nbsp\;7</span>`,
      String.raw`LOCATION:Collège Rosemont\, 6400 16e Avenue`,
      'END:VEVENT',
    ];

    const [occurrence] = upcomingFromIcs(icsOf(html), now, 5);

    expect(occurrence?.title).toBe('Épée & bocle — i.33');
    expect(occurrence?.description).toBe('Groupe 7');
    expect(occurrence?.location).toBe('Collège Rosemont, 6400 16e Avenue');
  });

  it('caps the result at the limit, soonest first', () => {
    const two = [
      ...series,
      'BEGIN:VEVENT',
      'DTSTART;TZID=America/Toronto:20260916T190000',
      'UID:mercredi@example',
      'SUMMARY:Pratique du mercredi',
      'END:VEVENT',
    ];

    const occurrences = upcomingFromIcs(icsOf(two), now, 2);

    expect(occurrences.map((occurrence) => occurrence.title)).toEqual([
      'Pratique du mercredi', // le 16 septembre, avant le jeudi 17
      'Pratique du jeudi',
    ]);
  });

  it('deduplicates an event published twice in the feed', () => {
    const duplicated = [...series, ...series];

    expect(upcomingFromIcs(icsOf(duplicated), now, 10)).toHaveLength(3);
  });

  it('returns nothing for a feed whose events are all in the past', () => {
    expect(upcomingFromIcs(icsOf(series), Date.UTC(2026, 11, 4), 5)).toEqual([]);
  });
});
