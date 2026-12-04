// Galerie du club : photos publiques tirées du compte Instagram
// @lacompagniemedievale et téléchargées dans public/photos/ (jamais liées à
// chaud). L'inventaire complet — source, date, publication d'origine — vit
// dans docs/photos.md.

export type Photo = {
  /**
   * Nom du fichier dans public/photos/.
   */
  file: string;
  width: number;
  height: number;
  /**
   * Texte alternatif en français, obligatoire : Instagram ne fournit
   * aucun alt, il est écrit ici.
   */
  alt: string;
  /**
   * Légende affichée sous la photo, dans la carte, jamais sur l'image.
   */
  caption: string;
};

// Base path des GitHub Pages, en phase avec next.config.ts et
// tools/verify-export.ts. Les aperçus de PR la surchargent par variable
// d'environnement ; elle est lue à l'appel, pas à l'import, pour que les
// tests comme les builds voient la valeur du moment.
const defaultBasePath = '/compagniemedievale.ca';

/**
 * URL servie d'une photo du dossier public/, préfixée du base path du build.
 */
export function photoSrc(file: string): string {
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? defaultBasePath;
  return `${basePath}/photos/${file}`;
}

/**
 * Galerie de la page d'accueil : dix photos de la vie du club (pratiques,
 * démonstrations publiques), sans visage nettement identifiable ni mineur
 * identifiable — voir les règles de sélection dans docs/photos.md.
 */
export const homeGallery: Photo[] = [
  {
    file: 'epee-longue-affrontement.jpg',
    width: 1400,
    height: 1120,
    alt: "Deux escrimeurs masqués en pleine liaison d'épée longue, au gymnase",
    caption: "Affrontement à l'épée longue, session d'automne 2024.",
  },
  {
    file: 'epee-longue-echanges.jpg',
    width: 1440,
    height: 810,
    alt: "Deux escrimeurs masqués en échange d'épée longue à l'intérieur",
    caption: 'Échanges contrôlés à l\u2019épée longue, printemps 2023.',
  },
  {
    file: 'gymnase-complete.jpg',
    width: 1080,
    height: 720,
    alt: 'Gymnase rempli de paires pratiquant en parallèle',
    caption: 'Affluence record au gymnase, automne 2022.',
  },
  {
    file: 'pratique-parc.jpg',
    width: 1080,
    height: 810,
    alt: 'Deux escrimeurs masqués pratiquant à l\u2019extérieur dans un parc',
    caption: 'Pratique extérieure libre au parc du Père-Marquette.',
  },
  {
    file: 'demonstration-epee-bocle-ciel.jpg',
    width: 1093,
    height: 1367,
    alt: 'Silhouettes de deux escrimeurs croisant leurs lames contre le ciel',
    caption:
      'Démonstration aux Dimanches de la Pointe, musée Pointe-à-Callière, été 2025.',
  },
  {
    file: 'demonstration-epee-longue-garde.jpg',
    width: 1093,
    height: 1367,
    alt: 'Escrimeur masqué en garde, épée longue levée, devant un mur de pierre',
    caption: 'Garde d\u2019épée longue en démonstration, été 2025.',
  },
  {
    file: 'rapiere-liaison.jpg',
    width: 1367,
    height: 1367,
    alt: 'Deux escrimeurs masqués en liaison de rapières',
    caption: 'Atelier de rapière avec Russ Mitchell, été 2025.',
  },
  {
    file: 'rapiere-gardes.jpg',
    width: 1367,
    height: 1367,
    alt: 'Gros plan de deux escrimeurs masqués en gardes hautes de rapière',
    caption: 'Gardes de rapière, atelier d\u2019été 2025.',
  },
  {
    file: 'epee-longue-neige.jpg',
    width: 1080,
    height: 1080,
    alt: 'Épée longue d\u2019entraînement plantée dans la neige',
    caption: 'Un peu de neige? Pas de problème — hiver montréalais, 2020.',
  },
  {
    file: 'entrainement-halle-bois.jpg',
    width: 1080,
    height: 720,
    alt: "Rangée d'étudiants drillant à l'épée longue dans une salle au plafond de bois",
    caption:
      'Entraînement à l\u2019épée longue avec l\u2019instructeur Philippe, rentrée 2019.',
  },
];
