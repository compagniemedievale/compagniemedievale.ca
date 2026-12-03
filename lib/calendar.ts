export type CalendarConfig = {
  /**
   * Identifiant du calendrier Google PUBLIC du club (ex. « abc123@group.calendar.google.com »).
   * Laisser vide tant que le club n'a pas fourni le calendrier : le module
   * d'agenda est alors absent de la page. Ne jamais mettre ici un calendrier
   * privé ou réservé aux membres.
   */
  id: string;
  /**
   * Fuseau horaire affiché par l'embed Google Calendar (IANA).
   */
  timezone: string;
};

export const calendarConfig: CalendarConfig = {
  id: '',
  timezone: 'America/Montreal',
};

export function isCalendarConfigured(config: CalendarConfig): boolean {
  return config.id.trim().length > 0;
}

export function buildCalendarEmbedUrl(config: CalendarConfig): string {
  const params = new URLSearchParams({
    src: config.id,
    ctz: config.timezone,
    mode: 'AGENDA',
    hl: 'fr',
  });

  return `https://calendar.google.com/calendar/embed?${params}`;
}

export function buildCalendarOpenUrl(config: CalendarConfig): string {
  const params = new URLSearchParams({ cid: config.id });

  return `https://calendar.google.com/calendar/render?${params}`;
}
