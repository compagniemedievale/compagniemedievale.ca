import type { Metadata } from 'next';
import Markdown from 'react-markdown';
import {
  buildCalendarEmbedUrl,
  buildCalendarOpenUrl,
  calendarConfig,
  isCalendarConfigured,
} from '../lib/calendar.ts';
import { readHomeContent, readPageSlugs } from '../lib/content.ts';
import { homeDisciplines } from '../lib/disciplines.ts';
import { engravingSrc } from '../lib/engravings.ts';
import { readHomeTexts } from '../lib/home-content.ts';
import { layoutLinkProblems, readLayoutMetadata } from '../lib/layout-metadata.ts';
import { coverageProblems, navSlugs, pageHref } from '../lib/navigation.ts';
import { markdownComponents } from '../lib/page-photos.ts';
import { homeGallery, photoSrc } from '../lib/photos.ts';
import { pageMetadata } from '../lib/seo.ts';
import { uiStrings } from '../lib/ui-strings.ts';
import { EventsSummary } from './components/events-summary.tsx';
import { InlineMarkdown } from './components/markdown-body.tsx';
import { HomeShell } from './components/page-shell.tsx';

export const dynamic = 'force-static';

export async function generateMetadata(): Promise<Metadata> {
  const { title, description } = await readHomeContent();

  return pageMetadata('', title, description);
}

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
  const { sections } = readHomeTexts();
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
              <h2 id="calendar-heading">{uiStrings.calendarTitle}</h2>
              <p className="calendar-intro">
                <InlineMarkdown>{sections.calendarIntro}</InlineMarkdown>
              </p>
              <div className="calendar-frame">
                <iframe
                  src={buildCalendarEmbedUrl(calendarConfig)}
                  title={uiStrings.calendarFrame}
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
                  {uiStrings.calendarOpen}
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
          <nav className="home-disciplines" aria-label={uiStrings.homeDisciplines}>
            <h2 className="home-disciplines-heading">{sections.disciplinesTitle}</h2>
            <ul>
              {homeDisciplines.map((item) => (
                <li key={item.slug}>
                  <a
                    href={pageHref(item.slug)}
                    aria-label={`${item.short} — ${item.source}`}
                  >
                    <span className="home-discipline-copy">
                      <strong>{item.short}</strong>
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
        <h2 id="gallery-heading">{sections.galleryTitle}</h2>
        <p className="gallery-intro">
          <InlineMarkdown>{sections.galleryIntro}</InlineMarkdown>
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
