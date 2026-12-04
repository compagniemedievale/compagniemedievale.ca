import { describe, expect, it } from 'vitest';
import {
  buildCalendarEmbedUrl,
  buildCalendarIcsUrl,
  buildCalendarOpenUrl,
  calendarConfig,
  isCalendarConfigured,
  type CalendarConfig,
} from './calendar.ts';

describe('calendar config', () => {
  it('starts unconfigured so the live site stays unchanged', () => {
    expect(calendarConfig.id).toBe(
      '2kbrtomk8c3kvlde64tt8moj2k@group.calendar.google.com',
    );
    expect(calendarConfig.timezone).toBe('America/Toronto');
    expect(isCalendarConfigured(calendarConfig)).toBe(true);
  });

  it('treats whitespace-only ids as unconfigured', () => {
    const config: CalendarConfig = { id: '   ', timezone: 'Europe/Paris' };
    expect(isCalendarConfigured(config)).toBe(false);
  });

  it('treats a public id as configured', () => {
    const config: CalendarConfig = {
      id: 'club@group.calendar.google.com',
      timezone: 'America/Montreal',
    };
    expect(isCalendarConfigured(config)).toBe(true);
  });

  it('builds a French month-mode embed URL', () => {
    const config: CalendarConfig = {
      id: 'club@group.calendar.google.com',
      timezone: 'America/Montreal',
    };
    const url = new URL(buildCalendarEmbedUrl(config));
    expect(url.origin).toBe('https://calendar.google.com');
    expect(url.pathname).toBe('/calendar/embed');
    expect(url.searchParams.get('src')).toBe('club@group.calendar.google.com');
    expect(url.searchParams.get('ctz')).toBe('America/Montreal');
    expect(url.searchParams.get('mode')).toBe('MONTH');
    expect(url.searchParams.get('hl')).toBe('fr');
  });

  it('builds an open/subscribe URL with the calendar id', () => {
    const config: CalendarConfig = {
      id: 'club@group.calendar.google.com',
      timezone: 'America/Montreal',
    };
    const url = new URL(buildCalendarOpenUrl(config));
    expect(url.origin).toBe('https://calendar.google.com');
    expect(url.pathname).toBe('/calendar/render');
    expect(url.searchParams.get('cid')).toBe('club@group.calendar.google.com');
  });

  it('builds the anonymous ICS feed URL the daily sync reads', () => {
    const config: CalendarConfig = {
      id: 'club@group.calendar.google.com',
      timezone: 'America/Montreal',
    };

    expect(buildCalendarIcsUrl(config)).toBe(
      'https://calendar.google.com/calendar/ical/club%40group.calendar.google.com/public/basic.ics',
    );
  });
});
