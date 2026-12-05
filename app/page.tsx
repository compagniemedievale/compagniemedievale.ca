import Markdown from 'react-markdown';
import {
  buildCalendarEmbedUrl,
  buildCalendarOpenUrl,
  calendarConfig,
  isCalendarConfigured,
} from '../lib/calendar.ts';
import { readHomeContent, readPageSlugs } from '../lib/content.ts';
import { engravingSrc } from '../lib/engravings.ts';
import { layoutLinkProblems, readLayoutMetadata } from '../lib/layout-metadata.ts';
import { coverageProblems, navSlugs, pageHref } from '../lib/navigation.ts';
import { markdownComponents } from '../lib/page-photos.ts';
import { homeGallery, photoSrc } from '../lib/photos.ts';
import { EventsSummary } from './components/events-summary.tsx';
import { HomeShell } from './components/page-shell.tsx';

export const dynamic = 'force-static';

const instagramUrl = 'https://www.instagram.com/lacompagniemedievale/';

const homeDisciplines = [
  {
    slug: 'epee-longue',
    title: 'Épée longue',
    source: 'Tradition allemande · Liechtenauer & Meyer (1570)',
  },
  {
    slug: 'rapiere',
    title: 'Rapière',
    source: 'Verdadera Destreza · Ettenhard (1675) & Thibault',
  },
  {
    slug: 'epee-bocle',
    title: 'Épée & bocle',
    source: 'Manuscrit I.33 & tradition italienne (Marozzo)',
  },
] as const;

export default async function HomePage() {
  // Le menu doit couvrir exactement les pages servies : une page migrée
  // oubliée du menu, ou un lien vers une page inconnue, échoue le build.
  // Les liens du haut de l'en-tête (content/layout.yml) se valident avec le
  // reste : chacun doit pointer vers une page servie, sans doublon.
  const servedSlugs = await readPageSlugs();
  const problems = [
    ...coverageProblems(servedSlugs, navSlugs()),
    ...layoutLinkProblems(servedSlugs, readLayoutMetadata().header.links),
  ];
  if (problems.length > 0) {
    throw new Error(`Navigation is out of sync with content:\n${problems.join('\n')}`);
  }

  const { title, body } = await readHomeContent();
  const calendarEnabled = isCalendarConfigured(calendarConfig);

  return (
    <HomeShell>
      <div
        className={
          calendarEnabled ? 'home-overview' : 'home-overview home-overview-single'
        }
      >
        {calendarEnabled && (
          <div className="home-calendar-column">
            <EventsSummary />
            <section className="calendar" aria-labelledby="calendar-heading">
              <h2 id="calendar-heading">Calendrier des activités</h2>
              <p className="calendar-intro">
                Les pratiques et événements à venir, servis par le calendrier public du
                club.
              </p>
              <div className="calendar-frame">
                <iframe
                  src={buildCalendarEmbedUrl(calendarConfig)}
                  title="Calendrier public des activités de la Compagnie médiévale"
                  loading="lazy"
                  sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
                />
              </div>
              <p className="calendar-link">
                <a
                  href={buildCalendarOpenUrl(calendarConfig)}
                  target="_blank"
                  rel="noreferrer noopener"
                >
                  Ouvrir ou s&apos;abonner dans Google&nbsp;Calendar
                </a>
              </p>
            </section>
          </div>
        )}
        <div className="home-overview-aside">
          <section className="home-about surface-card">
            <h1>{title}</h1>
            <Markdown skipHtml components={markdownComponents}>
              {body}
            </Markdown>
          </section>
          <nav className="home-disciplines" aria-label="Disciplines principales">
            <h2 className="home-disciplines-heading">Trois disciplines enseignées</h2>
            <ul>
              {homeDisciplines.map((item) => (
                <li key={item.slug}>
                  <a
                    href={pageHref(item.slug)}
                    aria-label={`${item.title} — ${item.source}`}
                  >
                    <span className="home-discipline-copy">
                      <strong>{item.title}</strong>
                      <span>{item.source}</span>
                    </span>
                    <svg
                      className="home-discipline-arrow"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                      focusable="false"
                    >
                      <path
                        d="M9 6l6 6-6 6"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
      <div
        className="home-frieze"
        aria-hidden="true"
        style={{ backgroundImage: `url('${engravingSrc('frieze-talhoffer.webp')}')` }}
      />
      <section className="gallery" aria-labelledby="gallery-heading">
        <h2 id="gallery-heading">La vie du club</h2>
        <p className="gallery-intro">
          Photographies publiées par le club sur{' '}
          <a href={instagramUrl} target="_blank" rel="noreferrer noopener">
            son compte Instagram
          </a>
          , montrant les pratiques et les démonstrations — pas que des planches de
          traités.
        </p>
        <ul className="gallery-grid">
          {homeGallery.map((photo) => (
            <li key={photo.file} className="gallery-card">
              <img
                src={photoSrc(photo.file)}
                alt={photo.alt}
                width={photo.width}
                height={photo.height}
                loading="lazy"
              />
              <p className="gallery-caption">{photo.caption}</p>
            </li>
          ))}
        </ul>
      </section>
    </HomeShell>
  );
}
