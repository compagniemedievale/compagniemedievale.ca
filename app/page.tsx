import Markdown from 'react-markdown';
import {
  buildCalendarEmbedUrl,
  buildCalendarOpenUrl,
  calendarConfig,
  isCalendarConfigured,
} from '../lib/calendar.ts';
import { readHomeContent } from '../lib/content.ts';
import { homeGallery, photoSrc } from '../lib/photos.ts';

export const dynamic = 'force-static';

export default async function HomePage() {
  const { title, body } = await readHomeContent();
  const calendarEnabled = isCalendarConfigured(calendarConfig);

  return (
    <main>
      {calendarEnabled && (
        <section className="calendar" aria-labelledby="calendar-heading">
          <h2 id="calendar-heading">Calendrier des activités</h2>
          <p className="calendar-intro">
            Les pratiques et événements à venir, servis par le calendrier public du club.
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
      )}
      <h1>{title}</h1>
      <Markdown skipHtml>{body}</Markdown>
      <section className="gallery" aria-labelledby="gallery-heading">
        <h2 id="gallery-heading">La vie du club</h2>
        <p className="gallery-intro">
          Photographies publiées par le club sur son compte Instagram, montrant les
          pratiques et les démonstrations — pas que des planches de traités.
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
    </main>
  );
}
