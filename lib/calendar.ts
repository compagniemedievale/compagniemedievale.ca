export type CalendarConfig = {
  /**
   * Identifiant du calendrier Google PUBLIC du club (ex. « abc123@group.calendar.google.com »).
   * Le club publie déjà ce calendrier sur compagniemedievale.ca. Laisser vide
   * masque le module d'agenda. Ne jamais mettre ici un calendrier privé ou
   * réservé aux membres.
   */
  id: string;
  /**
   * Fuseau horaire affiché par l'embed Google Calendar (IANA).
   */
  timezone: string;
};

export const calendarConfig: CalendarConfig = {
  id: '2kbrtomk8c3kvlde64tt8moj2k@group.calendar.google.com',
  timezone: 'America/Toronto',
};

export function isCalendarConfigured(config: CalendarConfig): boolean {
  return config.id.trim().length > 0;
}

export function buildCalendarEmbedUrl(config: CalendarConfig): string {
  const params = new URLSearchParams({
    src: config.id,
    ctz: config.timezone,
    // Le mois est la vue par défaut : c'est la question que se pose un
    // visiteur (« qu'est-ce qui s'en vient ? »), et la grille montre
    // d'un coup d'œil les jours occupés.
    mode: 'MONTH',
    hl: 'fr',
  });

  return `https://calendar.google.com/calendar/embed?${params}`;
}

export function buildCalendarOpenUrl(config: CalendarConfig): string {
  const params = new URLSearchParams({ cid: config.id });

  return `https://calendar.google.com/calendar/render?${params}`;
}

/**
 * L'adresse du flux ICS public du calendrier : c'est elle que
 * tools/events-sync.ts lit chaque jour pour la liste des prochaines
 * activités. Anonyme comme l'embed — aucune clé.
 */
export function buildCalendarIcsUrl(config: CalendarConfig): string {
  const id = encodeURIComponent(config.id);

  return `https://calendar.google.com/calendar/ical/${id}/public/basic.ics`;
}
