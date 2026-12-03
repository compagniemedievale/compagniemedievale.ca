import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type * as CalendarModule from '../lib/calendar.ts';
import { isCalendarConfigured } from '../lib/calendar.ts';
import { readHomeContent } from '../lib/content.ts';
import HomePage from './page.tsx';

vi.mock('../lib/content.ts', () => ({ readHomeContent: vi.fn() }));
vi.mock('../lib/calendar.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof CalendarModule>();

  return {
    calendarConfig: {
      id: 'club@group.calendar.google.com',
      timezone: 'America/Montreal',
    },
    isCalendarConfigured: vi.fn(actual.isCalendarConfigured),
    buildCalendarEmbedUrl: actual.buildCalendarEmbedUrl,
    buildCalendarOpenUrl: actual.buildCalendarOpenUrl,
  };
});

const mockedIsCalendarConfigured = vi.mocked(isCalendarConfigured);

beforeEach(() => {
  vi.mocked(readHomeContent).mockResolvedValue({
    title: 'Compagnie médiévale',
    body: 'Bienvenue au club.',
  });
  mockedIsCalendarConfigured.mockReturnValue(false);
});

describe('home page', () => {
  it('renders the CMS title and Markdown without exposing raw HTML', async () => {
    vi.mocked(readHomeContent).mockResolvedValue({
      title: 'Message du club',
      body: 'Un message **éditable**.\n\n<script>alert("no")</script>',
    });

    const html = renderToStaticMarkup(await HomePage());
    expect(html).toContain('<h1>Message du club</h1>');
    expect(html).toContain('<strong>éditable</strong>');
    expect(html).not.toContain('<script>');
  });

  it('does not turn unsafe Markdown links into JavaScript URLs', async () => {
    vi.mocked(readHomeContent).mockResolvedValue({
      title: 'Liens',
      body: '[Lien](javascript:alert%281%29)',
    });

    const html = renderToStaticMarkup(await HomePage());
    expect(html).not.toContain('javascript:');
  });

  it('omits the calendar widget entirely when no calendar id is configured', async () => {
    const html = renderToStaticMarkup(await HomePage());
    expect(html).not.toContain('calendar');
    expect(html).not.toContain('calendar.google.com');
  });

  it('renders the agenda embed and the open/subscribe link near the top when a calendar id is configured', async () => {
    mockedIsCalendarConfigured.mockReturnValue(true);

    const html = renderToStaticMarkup(await HomePage());
    expect(html.indexOf('class="calendar"')).toBeLessThan(html.indexOf('<h1>'));
    expect(html).toContain('Calendrier des activités');
    expect(html).toContain('src="https://calendar.google.com/calendar/embed?');
    expect(html).toContain('src=club%40group.calendar.google.com');
    expect(html).toContain('ctz=America%2FMontreal');
    expect(html).toContain('mode=AGENDA');
    expect(html).toContain('hl=fr');
    expect(html).toContain('loading="lazy"');
    expect(html).toContain(
      'title="Calendrier public des activités de la Compagnie médiévale"',
    );
    expect(html).toMatch(
      /<a href="https:\/\/calendar\.google\.com\/calendar\/render\?cid=[^"]+"/,
    );
  });
});
