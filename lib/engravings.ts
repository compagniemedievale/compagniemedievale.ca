// Les planches de traités historiques (Talhoffer 1467, Marozzo 1536/1568,
// Meyer 1570, Thibault 1628, Ettenhard 1675) en couleurs d'origine, recadrées
// sur les escrimeurs — voir public/engravings/ et la direction Option D. Chaque
// emplacement du site porte une planche distincte ; le texte ne se pose
// jamais directement sur une gravure, seulement dans un carton opaque.

// Base path des GitHub Pages, en phase avec next.config.ts, lib/photos.ts et
// lib/navigation.ts. Lue à l'appel pour que les builds d'aperçu de PR voient
// la valeur du moment.
const defaultBasePath = '/compagniemedievale.ca';

/**
 * URL servie d'une gravure du dossier public/engravings/, préfixée du base
 * path du build.
 */
export function engravingSrc(file: string): string {
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? defaultBasePath;

  return `${basePath}/engravings/${file}`;
}

/** La planche d'ouverture d'une page d'arme, keyed par slug. */
const weaponPlates: Record<string, string> = {
  'epee-longue': 'talhoffer-025.webp',
  rapiere: 'thibault-bolswert.webp',
  'epee-bocle': 'marozzo-bocle.webp',
  'autres-armes-historiques': 'talhoffer-132.webp',
};

/**
 * La frise basse d'une page d'arme, distincte de la planche d'ouverture
 * (autre feuillet ou autre planche du traité correspondant à la discipline).
 */
const weaponFriezes: Record<string, string> = {
  'epee-longue': 'frieze-epee-longue.webp',
  rapiere: 'frieze-rapiere.webp',
  'epee-bocle': 'frieze-epee-bocle.webp',
  'autres-armes-historiques': 'frieze-autres-armes.webp',
};

/** La planche du traité qui ouvre la page, s'il y en a une. */
export function plateForSlug(slug: string): string | undefined {
  return weaponPlates[slug];
}

/** La frise basse propre à la discipline, s'il y en a une. */
export function friezeForSlug(slug: string): string | undefined {
  return weaponFriezes[slug];
}

/**
 * Alt des planches décoratives : elles portent le nom du traité d'origine,
 * source du langage visuel — jamais une légende de photo du club.
 */
export function plateAlt(file: string): string {
  if (file.includes('meyer')) {
    return 'Gravure du traité d\u2019escrime de Joachim Meyer, 1570';
  }
  if (file.includes('talhoffer')) {
    return 'Planche du Fechtbuch de Hans Talhoffer, 1467';
  }
  if (file.includes('marozzo') || file.includes('bocle')) {
    return 'Gravure d\u2019Opera Nova d\u2019Achille Marozzo, édition de 1568';
  }
  if (file.includes('ettenhard') || file.includes('frieze-rapiere')) {
    return 'Gravure du Compendio de la verdadera destreza de Francisco Antonio de Ettenhard, 1675';
  }

  return 'Gravure de l\u2019Académie de l\u2019épée de Gérard Thibault, 1628';
}
