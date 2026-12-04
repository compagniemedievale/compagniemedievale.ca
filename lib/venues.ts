// Lieux de pratique officiels du club et leurs liens Google Maps exacts.
// Source unique partagée entre le hero, le pied de page et les composants
// d'événements afin que toute mention d'un lieu ouvre l'adresse exacte.

export type ClubVenue = {
  /** Nom affiché du lieu. */
  name: string;
  /** Nom court pour les barres compactes (hero, pied de page). */
  short: string;
  /** Adresse complète ou repère géolocalisé. */
  address: string;
  /** Lien Google Maps pointant directement sur cette adresse. */
  mapsUrl: string;
};

/** Construit un lien de recherche Google Maps pour une adresse ou des coordonnées. */
function mapsSearchUrl(query: string): string {
  const params = new URLSearchParams({ api: '1', query });

  return `https://www.google.com/maps/search/?${params}`;
}

function defineVenue(
  name: string,
  short: string,
  address: string,
  query: string = address,
): ClubVenue {
  return {
    name,
    short,
    address,
    mapsUrl: mapsSearchUrl(query),
  };
}

/** Les lieux de pratique du club, issus du calendrier public et de la page Contact. */
export const clubVenues = {
  stBrendan: defineVenue(
    'Gymnase de la paroisse St-Brendan',
    'St-Brendan',
    '5740 15e Avenue, Montréal, QC H1X 2V2',
  ),
  plateau: defineVenue(
    'Centre du Plateau',
    'Centre du Plateau',
    '2275 Bd Saint-Joseph E local #1.120, Montréal, QC H2H 1G4',
    '2275 Bd Saint-Joseph E, Montréal, QC H2H 1G4',
  ),
  rosemont: defineVenue(
    'Collège Rosemont',
    'Collège Rosemont',
    '6400 16e Avenue, Montréal, QC H1X 2S9',
  ),
  cartier: defineVenue(
    'Centre Cartier',
    'Centre Cartier',
    '5945 R. Cartier, Montréal, QC H2G 1S7',
  ),
  stLambert: defineVenue(
    'Centre de loisirs de St-Lambert',
    'St-Lambert',
    '600 avenue Oak, Saint-Lambert, QC J4P 2R6',
  ),
  pereMarquette: defineVenue(
    'Parc du Père Marquette',
    'Parc du Père Marquette',
    'Parc du Père Marquette, coin Marquette/Rosemont, Montréal, QC',
    '45.539681, -73.590598',
  ),
} as const satisfies Record<string, ClubVenue>;
