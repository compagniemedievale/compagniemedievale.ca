// Les cartes des pages Contact et Horaires & tarifs, composées depuis les
// données du club (content/fr/club.yml) au lieu d'être recopiées à la main.
// Elles prennent la forme des PageCard du contenu (un intertitre et son
// Markdown), puis rejoignent le pipeline de rendu existant (section-markdown,
// react-markdown) : la source de vérité change, jamais l'apparence.

import { readClubMetadata, venueByKey, type ClubVenueData } from './club-metadata.ts';
import type { PageCard, PageContent } from './content.ts';

/** Le contenu d'une page, ses cartes de session et de lieux composées en
 * cartes ordinaires : le reste du pipeline (section-markdown, react-markdown)
 * ne connaît que la forme qu'il a toujours connue. */
export function withClubCards(content: PageContent): PageContent {
  return {
    ...content,
    sections: content.sections.map((card) => {
      if (card.session !== undefined) {
        return clubSessionCard(card.session, card.heading, card.text);
      }

      if (card.venues === true) {
        return clubVenueCard({
          heading: card.heading,
          ...(card.intro === undefined ? {} : { intro: card.intro }),
          ...(card.outro === undefined ? {} : { outro: card.outro }),
        });
      }

      return card;
    }),
  };
}

/** La carte des lieux de la page Contact : chaque lieu utilisé par les
 * sessions du club devient une puce — nom, lien Google Maps, saison, adresse
 * et repères d'accès — recomposée dans le même pipeline Markdown. */
function contactVenueCard(
  card: { heading: string; intro?: string; outro?: string },
  venues: readonly ClubVenueData[],
): PageCard {
  const parts: string[] = [];

  if (card.intro !== undefined) {
    parts.push(card.intro);
  }

  parts.push(
    venues
      .map((venue) => {
        const note = venue.when === undefined ? '' : ` (${venue.when})`;
        const details = [venue.address, venue.gettingThere].filter(Boolean).join(' — ');

        return `- [${venue.name}](${venue.mapsUrl})${note} : ${details}`;
      })
      .join('\n'),
  );

  if (card.outro !== undefined) {
    parts.push(card.outro);
  }

  return { heading: card.heading, text: parts.join('\n\n') };
}

/** La carte d'horaire d'une session : ses créneaux viennent du fichier de
 * données, le texte de l'éditeur (les tarifs) passe entre les créneaux et les
 * lieux, et la note de session — le parc et la pluie, l'été — termine la
 * carte. L'intertitre est celui que l'éditeur a écrit. */
function clubSessionCard(
  sessionKey: string,
  heading: string,
  extraText?: string,
): PageCard {
  const club = readClubMetadata();
  const session = club.sessions.find((candidate) => candidate.key === sessionKey);

  if (session === undefined) {
    throw new Error(`content/fr/club.yml is missing the session « ${sessionKey} ».`);
  }

  const parts: string[] = [
    'Tous niveaux :',
    session.slots
      .map((slot) => `- ${slot.day} : ${slot.startTime} – ${slot.endTime}`)
      .join('\n'),
  ];

  if (extraText !== undefined) {
    parts.push(extraText);
  }

  parts.push(
    '### Lieu',
    session.slots
      .map((slot) => {
        const venue = venueByKey(club.venues, slot.venue);

        return `- ${slot.day} : [${venue.name}](${venue.mapsUrl}) – ${venue.address}`;
      })
      .join('\n'),
  );

  if (session.note !== undefined) {
    parts.push(session.note);
  }

  return { heading, text: parts.join('\n\n') };
}

/** La carte des lieux de Contact, du fichier de données du club : les lieux
 * que les sessions utilisent, dans l'ordre de leur première pratique. */
function clubVenueCard(card: {
  heading: string;
  intro?: string;
  outro?: string;
}): PageCard {
  const club = readClubMetadata();
  const used: ClubVenueData[] = [];

  for (const slot of club.sessions.flatMap((session) => session.slots)) {
    if (!used.some((venue) => venue.key === slot.venue)) {
      used.push(venueByKey(club.venues, slot.venue));
    }
  }

  return contactVenueCard(card, used);
}
