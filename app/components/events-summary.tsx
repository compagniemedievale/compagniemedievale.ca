import { upcomingEvents } from '../../lib/events.ts';

// La carte « Prochaines activités » de l'accueil, au-dessus de la grille du
// mois : elle résume le calendrier public du club — lu du manifeste
// public/events.json, rafraîchi chaque jour par tools/events-sync.ts —
// pour qui ne le parcourt pas. Vide ou périmé, le manifeste rend le repli
// du club : suivre la page Facebook ou écrire au club, jamais une carte
// blanche — l'entre-sessions est un état prévu, pas une panne.

/** Une activité de la liste : le jour en pastille, le reste en texte. */
function EventRow({
  day,
  time,
  title,
  location,
  mapsUrl,
  description,
}: {
  day: string;
  time: string | null;
  title: string;
  location: string;
  mapsUrl: string | null;
  description: string;
}) {
  // « mer. 12 août » : le jour de semaine seul en pastille, le chiffre et
  // le mois au-dessous — une pastille de date tient sur une ligne à 320 px.
  const weekday = day.split(' ')[0];
  const date = day.split(' ').slice(1).join(' ');

  return (
    <li className="upcoming-item">
      <span className="upcoming-day" aria-hidden="true">
        {weekday}
        <span className="upcoming-day-date">{date}</span>
      </span>
      <div className="upcoming-detail">
        <p className="upcoming-title">
          {title}
          {time !== null && <span className="upcoming-time"> · {time}</span>}
        </p>
        {location.length > 0 && (
          <p className="upcoming-place">
            {mapsUrl === null ? (
              location
            ) : (
              <a href={mapsUrl} target="_blank" rel="noreferrer noopener">
                {location}
              </a>
            )}
          </p>
        )}
        {description.length > 0 && <p className="upcoming-note">{description}</p>}
      </div>
    </li>
  );
}

/** Le repli : rien de programmé pour l'instant, voici où suivre le club. */
function FallbackRow() {
  return (
    <li className="upcoming-quiet">
      <p>
        Rien n&apos;est au calendrier pour les prochains jours — entre deux sessions, le
        club programme ses prochaines activités un peu plus tard.
      </p>
      <p className="upcoming-quiet-hint">
        Les dernières nouvelles passent d&apos;abord par la{' '}
        <a
          href="https://www.facebook.com/compagniemedievale.mtl"
          target="_blank"
          rel="noreferrer noopener"
        >
          page Facebook du club
        </a>
        ; pour une question, écrivez-nous à{' '}
        <a href="mailto:lacompagniemedievale.mtl@gmail.com">
          lacompagniemedievale.mtl@gmail.com
        </a>
        .
      </p>
    </li>
  );
}

/** La carte « Prochaines activités », rendue au moment du build : la
 * liste des prochaines occurrences du manifeste rafraîchi chaque jour,
 * ou le repli du club quand il n'y a rien à montrer. */
export function EventsSummary() {
  const upcoming = upcomingEvents();

  return (
    <section className="upcoming" aria-labelledby="upcoming-heading">
      <h2 id="upcoming-heading">Prochaines activités</h2>
      <ul className="upcoming-list">
        {'fallback' in upcoming ? (
          <FallbackRow />
        ) : (
          upcoming.events.map((event) => (
            <EventRow
              key={`${event.day}-${event.time ?? 'jour'}-${event.title}`}
              day={event.day}
              time={event.time}
              title={event.title}
              location={event.location}
              mapsUrl={event.mapsUrl}
              description={event.description}
            />
          ))
        )}
      </ul>
    </section>
  );
}
