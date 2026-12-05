// Les textes de l'accueil : le carton d'ouverture (hero) et les intertitres
// et textes d'accompagnement de ses sections. Ils vivent dans le front
// matter de content/home.md, la page d'accueil elle-même — édités dans Pages
// CMS sous l'entrée Accueil, pas dans la Mise en page, qui ne porte que
// l'en-tête et le pied de page du site. Validés au build comme le reste :
// un texte vide, une action inconnue, échouent la publication.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import matter from 'gray-matter';

/** Une action du carton : le libellé du bouton et la page visée. */
type HomeAction = {
  /** Segment d'une page du site (vide pour l'accueil). */
  slug: string;
  /** Libellé du bouton. */
  label: string;
};

/** Le carton d'ouverture de l'accueil, à plat dans le bloc `home` :
 * surtitre, phrase d'accroche, tarif en bref (Markdown — le montant peut y
 * passer en gras) — et ses deux actions, chacune vers une page du site.
 * Les champs se lisent au premier niveau, sans groupe intermédiaire. */
type HomeHero = {
  kicker: string;
  lead: string;
  /** Le tarif en bref, la dernière ligne de la liste : « **150 $** / 12
   * sem. » — le gras fait partie du texte. */
  fee: string;
  primary: HomeAction;
  secondary: HomeAction;
};

/** Les intertitres et textes d'accompagnement des sections de l'accueil :
 * les disciplines enseignées, le calendrier public et la galerie. Les textes
 * des cartes d'activité (jours, heures, titres) viennent, eux, du manifeste
 * public/events.json. */
type HomeSections = {
  /** Titre de la carte des prochaines activités. */
  upcomingTitle: string;
  /** Titre de la carte des disciplines. */
  disciplinesTitle: string;
  /** Phrase au-dessus de la grille du calendrier public. */
  calendarIntro: string;
  /** Titre de la section galerie. */
  galleryTitle: string;
  /** Phrase au-dessus de la grille de photos. */
  galleryIntro: string;
};

/** Les textes de l'accueil, lus et validés une fois au build. */
export type HomeTexts = {
  hero: HomeHero;
  sections: HomeSections;
};

// L'accueil est la page servie à la racine ; ses textes éditoriaux vivent
// dans son propre front matter, à côté de son corps Markdown.
const homePath = 'content/home.md';

function invalid(message: string): never {
  throw new Error(`${homePath} ${message}`);
}

/** Un objet décrit en YAML : une suite de champs nommés. */
function asRecord(value: unknown, where: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    invalid(`must describe ${where} as named fields (a mapping).`);
  }

  return value as Record<string, unknown>;
}

/** Un texte obligatoire, non vide après rognage. */
function asText(value: unknown, where: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    invalid(`needs a non-empty ${where}.`);
  }

  return value.trim();
}

/** Un champ à liste d'options fermée, pour une action du hero. */
const HERO_ACTIONS = ['essai-cours', 'horaires-tarifs'] as const;

/** La page visée par chaque action du hero : un choix fermé, les mêmes pages
 * pour toute édition du club — l'éditeur ne crée pas d'itinéraire ici. */
const actionTargets: Record<(typeof HERO_ACTIONS)[number], string> = {
  'essai-cours': 'politiques',
  'horaires-tarifs': 'calendrier',
};

/** Une action du carton : son libellé et son action fermée, résolue en
 * page au moment de la validation — le choix reste borné dans le CMS. */
function parseHeroAction(
  value: unknown,
  action: (typeof HERO_ACTIONS)[number],
): HomeAction {
  const entry = asRecord(value, `home.${action}`);
  const written = asText(entry.action, `home.${action}.action`);
  const choice = HERO_ACTIONS.find((candidate) => candidate === written);

  if (choice === undefined) {
    invalid(`needs home.${action}.action to be one of: ${HERO_ACTIONS.join(', ')}.`);
  }

  return {
    slug: actionTargets[choice],
    label: asText(entry.label, `home.${action}.label`),
  };
}

/** Valide les textes de l'accueil avant publication, champ par champ. */
export function parseHomeTexts(source: string): HomeTexts {
  const parsed = matter(source);
  const home = asRecord(parsed.data.home, 'home');
  const sections = asRecord(home.sections, 'home.sections');

  return {
    hero: {
      kicker: asText(home.kicker, 'home.kicker'),
      lead: asText(home.lead, 'home.lead'),
      fee: asText(home.fee, 'home.fee'),
      primary: parseHeroAction(home.essai, 'essai-cours'),
      secondary: parseHeroAction(home.tarifs, 'horaires-tarifs'),
    },
    sections: {
      upcomingTitle: asText(sections.upcomingTitle, 'home.sections.upcomingTitle'),
      disciplinesTitle: asText(
        sections.disciplinesTitle,
        'home.sections.disciplinesTitle',
      ),
      calendarIntro: asText(sections.calendarIntro, 'home.sections.calendarIntro'),
      galleryTitle: asText(sections.galleryTitle, 'home.sections.galleryTitle'),
      galleryIntro: asText(sections.galleryIntro, 'home.sections.galleryIntro'),
    },
  };
}

const fileCache: { source?: string; value?: HomeTexts } = {};

/** Un morceau du tarif en bref : en gras (« **150 $** ») ou en texte. */
export type FeeSegment = {
  text: string;
  bold: boolean;
};

/**
 * Le tarif en bref, coupé sur ses gras : « **150 $** / 12 sem. » devient
 * « 150 $ » en gras, puis « / 12 sem. » en texte. Le gras fait partie du
 * texte éditable ; le rendu recompose la même ligne qu'avant la fusion.
 */
export function feeSegments(fee: string): FeeSegment[] {
  return fee
    .split(/\*\*/u)
    .map((text, index) => ({ text, bold: index % 2 === 1 }))
    .filter((segment) => segment.text.length > 0);
}

/** Les textes de l'accueil, lus au build et validés une fois. */
export function readHomeTexts(): HomeTexts {
  const source = readFileSync(resolve(process.cwd(), homePath), 'utf8');

  if (fileCache.source !== source) {
    fileCache.source = source;
    fileCache.value = parseHomeTexts(source);
  }

  return fileCache.value as HomeTexts;
}
