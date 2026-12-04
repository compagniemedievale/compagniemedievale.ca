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

  it('renders the club photo gallery in white cards with off-image captions', async () => {
    const html = renderToStaticMarkup(await HomePage());

    // The gallery sits after the CMS-managed content, as its own section.
    expect(html).toContain('<section class="gallery"');
    expect(html.indexOf('id="gallery-heading"')).toBeGreaterThan(html.indexOf('<h1>'));
    expect(html).toContain('La vie du club');

    // Photos are served from the build base path, never hotlinked.
    expect(html).toContain('src="/compagniemedievale.ca/photos/epee-longue-neige.jpg"');
    expect(html).not.toContain('instagram.com');
    expect(html).not.toContain('cdninstagram');
    expect(html).not.toContain('scontent');

    // Option D: intrinsic sizes + lazy loading, caption inside the card.
    expect(html).toContain('loading="lazy"');
    expect(html).toContain('width="1080"');
    expect(html).toMatch(/<p class="gallery-caption">/);

    // Accessibility: every gallery image carries a French alt text.
    const gallery = html.slice(html.indexOf('<section class="gallery"'));
    const images = gallery.match(/<img[^>]+>/g) ?? [];
    expect(images.length).toBeGreaterThanOrEqual(10);
    for (const img of images) {
      expect(img).toMatch(/alt="[^"]{10,}"/);
    }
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
