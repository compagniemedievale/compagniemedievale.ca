// La navigation des pages du club. Les libellés vivent ici, pas dans le
// Markdown : ils sont choisis pour rester courts dans le menu (l'en-tête
// mobile et le pied de page), tandis que les slugs pointent vers les pages
// rédigées dans content/fr/. La couverture exacte entre menu et contenu
// migré est vérifiée au rendu de l'accueil (app/page.tsx), pour qu'une page
// oubliée du menu ou un lien vers une page inconnue échoue le build.

/** Une page du club : son segment d'URL et son libellé de menu. */
export type NavPage = {
  /** Segment d'URL : la page vit à /<slug>/ (vide pour l'accueil). */
  slug: string;
  /** Libellé court, affiché dans le menu et le pied de page. */
  short: string;
};

/** Un groupe de pages : une des sections du club. */
export type NavGroup = {
  /** Nom du groupe, affiché comme intertitre du menu. */
  label: string;
  /** Pages du groupe, dans l'ordre d'affichage. */
  pages: NavPage[];
};

/** L'accueil, servi à la racine du site. */
export const homePage: NavPage = {
  slug: '',
  short: 'Accueil',
};

/** Les groupes de navigation du club, dans l'ordre du menu. */
export const navGroups: NavGroup[] = [
  {
    label: 'Cours & disciplines',
    pages: [
      { slug: 'activites-proposees', short: 'Cours & sources' },
      { slug: 'epee-longue', short: 'Épée longue' },
      { slug: 'rapiere', short: 'Rapière' },
      { slug: 'epee-bocle', short: 'Épée & bocle' },
      { slug: 'autres-armes-historiques', short: 'Autres armes' },
      { slug: 'activites-sur-demande', short: 'Sur demande' },
    ],
  },
  {
    label: 'Le club',
    pages: [
      { slug: 'equipe-dinstructeurs', short: 'Équipe' },
      { slug: 'calendrier', short: 'Horaires & tarifs' },
      { slug: 'politiques', short: 'Inscriptions' },
    ],
  },
  {
    label: "S'équiper & lire",
    pages: [
      { slug: 'conseils-dequipement', short: 'Équipement' },
      { slug: 'protections', short: 'Protections' },
      { slug: 'armes', short: 'Armes' },
      { slug: 'accessoires', short: 'Accessoires' },
      { slug: 'livres', short: 'Livres' },
    ],
  },
  {
    label: 'Ressources & contact',
    pages: [
      { slug: 'liens-utiles', short: 'Liens' },
      { slug: 'contact', short: 'Contact' },
    ],
  },
];

/** Les pages du menu, sans l'accueil, à plat dans l'ordre des groupes. */
export function navPages(): NavPage[] {
  return navGroups.flatMap((group) => group.pages);
}

// La barre étendue de l'en-tête, à l'écran large : quelques pages clés
// plutôt que les 16 — le plan complet vit dans le menu déroulant mobile
// et dans le pied de page. La page courante s'y ajoute au rendu si elle
// n'y figure pas (app/components/site-header.tsx).
export const headerPages: NavPage[] = [
  { slug: 'activites-proposees', short: 'Cours' },
  { slug: 'epee-longue', short: 'Épée longue' },
  { slug: 'rapiere', short: 'Rapière' },
  { slug: 'equipe-dinstructeurs', short: 'Équipe' },
  { slug: 'calendrier', short: 'Horaires' },
  { slug: 'politiques', short: 'Inscriptions' },
  { slug: 'contact', short: 'Contact' },
];

/** Les segments des pages du menu, sans l'accueil, dans l'ordre des groupes. */
export function navSlugs(): string[] {
  return navGroups.flatMap((group) => group.pages.map((page) => page.slug));
}

// Le base path des GitHub Pages, en phase avec next.config.ts,
// lib/photos.ts et tools/verify-export.ts. Les liens du menu sont des
// <a> purs : le site exporté n'embarque aucun client JavaScript, et le
// préfixe doit donc être écrit ici, à l'image de photoSrc().
const defaultBasePath = '/compagniemedievale.ca';

/**
 * URL d'une page du site, préfixée du base path du build : '/' pour
 * l'accueil, '/<slug>/' pour une page migrée.
 */
export function pageHref(slug: string): string {
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? defaultBasePath;

  return slug === '' ? `${basePath}/` : `${basePath}/${slug}/`;
}

/**
 * Vérifie que la navigation couvre exactement les pages servies : chaque
 * Markdown migré de content/fr/ apparaît une seule fois dans le menu, et le
 * menu ne pointe sur aucune page inconnue. Renvoie les problèmes trouvés —
 * une liste vide quand tout concorde. L'accueil n'y paraît pas : il est
 * servi par app/page.tsx, pas par un fichier parmi les autres.
 */
export function coverageProblems(servedSlugs: string[], menuSlugs: string[]): string[] {
  const problems: string[] = [];

  for (const slug of servedSlugs) {
    const count = menuSlugs.filter((menuSlug) => menuSlug === slug).length;

    if (count === 0) {
      problems.push(
        `content/fr/${slug}.md is served but missing from the navigation menu.`,
      );
    } else if (count > 1) {
      problems.push(`The navigation menu lists ${slug} ${count} times.`);
    }
  }

  for (const slug of menuSlugs) {
    if (!servedSlugs.includes(slug)) {
      problems.push(
        `The navigation menu lists ${slug}, but content/fr/${slug}.md does not exist.`,
      );
    }
  }

  return problems;
}
