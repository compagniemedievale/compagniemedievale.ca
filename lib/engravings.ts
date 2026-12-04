// Les planches de traités (Meyer 1570, Thibault 1628) traitées en gravures
// blanches sur encre — voir public/engravings/ et la direction artistique
// Option D. Elles servent les ouvertures des pages d'armes et les frises de
// séparation ; le texte ne s'y pose jamais directement, seulement dans des
// cartons opaques.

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
  'epee-longue': 'meyer-155.webp',
  rapiere: 'thibault-bolswert.webp',
  'epee-bocle': 'thibault-circle.webp',
};

/** La planche du traité qui ouvre la page, s'il y en a une. */
export function plateForSlug(slug: string): string | undefined {
  return weaponPlates[slug];
}

/**
 * Alt des planches décoratives : elles portent le nom du traité d'origine,
 * source du langage visuel — jamais une légende de photo du club.
 */
export function plateAlt(file: string): string {
  if (file.includes('meyer')) {
    return 'Gravure du traité d\u2019escrime de Joachim Meyer, 1570';
  }

  return 'Gravure du cercle de Gérard Thibault, Académie de l\u2019épée, 1628';
}
