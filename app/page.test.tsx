import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type * as CalendarModule from '../lib/calendar.ts';
import { isCalendarConfigured } from '../lib/calendar.ts';
import { readHomeContent, readPageSlugs } from '../lib/content.ts';
import { navSlugs } from '../lib/navigation.ts';
import { homeGallery } from '../lib/photos.ts';
import HomePage, { generateMetadata } from './page.tsx';

vi.mock('../lib/content.ts', () => ({
  readHomeContent: vi.fn(),
  readPageSlugs: vi.fn(),
}));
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
    sections: [],
    instructors: [],
    title: 'Compagnie médiévale',
    body: 'Bienvenue au club.',
  });
  // La garde de navigation de l'accueil compare le menu aux pages servies :
  // par défaut, tout concorde.
  vi.mocked(readPageSlugs).mockResolvedValue(navSlugs());
  mockedIsCalendarConfigured.mockReturnValue(false);
});

describe('home page', () => {
  it('renders the CMS title and Markdown without exposing raw HTML', async () => {
    vi.mocked(readHomeContent).mockResolvedValue({
      sections: [],
      instructors: [],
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
      sections: [],
      instructors: [],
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

    // Photos are served from the build base path, never hotlinked. The intro
    // links the club's own Instagram profile, while the gallery grid itself
    // never pulls images from Instagram's CDN.
    const galleryIntro = html.slice(
      html.indexOf('<p class="gallery-intro">'),
      html.indexOf('<ul class="gallery-grid">'),
    );
    expect(galleryIntro).toContain(
      'href="https://www.instagram.com/lacompagniemedievale/"',
    );
    expect(galleryIntro).toContain('rel="noreferrer noopener"');

    const galleryGrid = html.slice(
      html.indexOf('<ul class="gallery-grid">'),
      html.indexOf('<footer class="site-footer"'),
    );
    // The manifest decides which photos the gallery shows, so the expected
    // file comes from it rather than from a name baked into this test: the
    // refresh may legitimately drop any given photo on the next run.
    expect(galleryGrid).toContain(
      `src="/compagniemedievale.ca/photos/${homeGallery[0].file}"`,
    );
    expect(galleryGrid).not.toContain('instagram.com');
    expect(galleryGrid).not.toContain('cdninstagram');
    expect(galleryGrid).not.toContain('scontent');

    // Home discipline cards carry an explicit arrow affordance and Google Maps venue links.
    expect(html).toContain('class="home-discipline-arrow"');
    expect(html).toContain('https://www.google.com/maps/search/?api=1&amp;query=');

    // Option D: intrinsic sizes + lazy loading, caption inside the card.
    expect(html).toContain('loading="lazy"');
    expect(html).toContain(`width="${homeGallery[0].width}"`);
    expect(html).toMatch(/<p class="gallery-caption">/);

    // Accessibility: every gallery image carries a French alt text.
    const gallery = html.slice(html.indexOf('<section class="gallery"'));
    const images = gallery.match(/<img[^>]+>/g) ?? [];
    expect(images.length).toBeGreaterThanOrEqual(10);
    for (const img of images) {
      expect(img).toMatch(/alt="[^"]{10,}"/);
    }
  });

  it('renders the month embed and the open/subscribe link near the top when a calendar id is configured', async () => {
    mockedIsCalendarConfigured.mockReturnValue(true);

    const html = renderToStaticMarkup(await HomePage());
    expect(html.indexOf('class="calendar"')).toBeLessThan(html.indexOf('<h1>'));
    expect(html).toContain('Calendrier des activités');
    expect(html).toContain('src="https://calendar.google.com/calendar/embed?');
    expect(html).toContain('src=club%40group.calendar.google.com');
    expect(html).toContain('ctz=America%2FMontreal');
    expect(html).toContain('mode=MONTH');
    expect(html).toContain('hl=fr');
    expect(html).toContain('loading="lazy"');
    expect(html).toContain(
      'title="Calendrier public des activités de la Compagnie médiévale"',
    );
    expect(html).toMatch(
      /<a href="https:\/\/calendar\.google\.com\/calendar\/render\?cid=[^"]+"/,
    );
  });

  it('fails the build when a served page is missing from the navigation menu', async () => {
    vi.mocked(readPageSlugs).mockResolvedValue([...navSlugs(), 'page-orpheline']);

    await expect(HomePage()).rejects.toThrow('page-orpheline');
  });

  it('fails the build when the menu lists an unknown page', async () => {
    vi.mocked(readPageSlugs).mockResolvedValue(navSlugs().slice(1));

    await expect(HomePage()).rejects.toThrow('activites-proposees');
  });

  it('renders the dark header and footer with the club seal, without client JavaScript', async () => {
    const html = renderToStaticMarkup(await HomePage());

    expect(html).toContain('<header class="site-header"');
    expect(html).toContain('<footer class="site-footer"');
    expect(html).toContain('use href="#club-seal"');
    // Le menu mobile natif et la barre étendue, la page courante marquée.
    expect(html).toContain('<details class="nav-menu">');
    expect(html).toContain('aria-current="page"');
    // Les liens du menu portent le base path du build.
    expect(html).toContain('href="/compagniemedievale.ca/epee-longue/"');
  });

  it('carries the home canonical, the club description and the shared social image', async () => {
    vi.mocked(readHomeContent).mockResolvedValue({
      sections: [],
      instructors: [],
      title: 'La Compagnie Médiévale',
      body: 'Bienvenue au club.',
      description: "Académie d'escrime ancienne à Montréal depuis 1995.",
    });

    await expect(generateMetadata()).resolves.toEqual({
      title: {
        absolute:
          'La Compagnie Médiévale — arts martiaux historiques européens à Montréal',
      },
      description: "Académie d'escrime ancienne à Montréal depuis 1995.",
      alternates: {
        canonical: 'https://compagniemedievale.github.io/compagniemedievale.ca/',
      },
      openGraph: {
        type: 'website',
        siteName: 'La Compagnie Médiévale',
        locale: 'fr_CA',
        images: [
          {
            url: 'https://compagniemedievale.github.io/compagniemedievale.ca/og-image.jpg',
            width: 1200,
            height: 630,
            alt: "Deux escrimeurs masqués en échange d'épée longue à l'entraînement du club",
          },
        ],
        url: 'https://compagniemedievale.github.io/compagniemedievale.ca/',
        title: 'La Compagnie Médiévale — arts martiaux historiques européens à Montréal',
        description: "Académie d'escrime ancienne à Montréal depuis 1995.",
      },
      twitter: {
        card: 'summary_large_image',
        images: [
          'https://compagniemedievale.github.io/compagniemedievale.ca/og-image.jpg',
        ],
        title: 'La Compagnie Médiévale — arts martiaux historiques européens à Montréal',
        description: "Académie d'escrime ancienne à Montréal depuis 1995.",
      },
    });
  });
});
