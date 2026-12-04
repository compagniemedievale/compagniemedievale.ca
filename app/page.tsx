import Markdown from 'react-markdown';
import {
  buildCalendarEmbedUrl,
  buildCalendarOpenUrl,
  calendarConfig,
  isCalendarConfigured,
} from '../lib/calendar.ts';
import { readHomeContent } from '../lib/content.ts';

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
              // oxlint-disable-next-line react/iframe-missing-sandbox -- a
              // sandboxed iframe without allow-same-origin gets an opaque
              // origin, which breaks the Google Calendar embed (storage +
              // postMessage); Google's embed is trusted content.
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
    </main>
  );
}
