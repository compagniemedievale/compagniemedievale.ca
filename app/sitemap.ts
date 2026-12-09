import type { MetadataRoute } from 'next';
import { readPageSlugs } from '../lib/content.ts';
import { siteUrl } from '../lib/site-origin.ts';

// Le plan du site pour les moteurs de recherche, émis à la racine de
// l'export. Les adresses y sont absolues : un sitemap en chemins relatifs
// n'est pas lu — le protocole exige des URL complètes, résolues par rapport
// au fichier lui-même.

export const dynamic = 'force-static';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const slugs = await readPageSlugs();
  const pages = ['', ...slugs];

  return pages.map((slug) => ({
    url: siteUrl(slug),
    // Toutes les pages du club sont stables ; la page d'accueil porte le
    // calendrier, reconstruit chaque jour par la synchronisation.
    changeFrequency: slug === '' ? 'daily' : 'monthly',
    priority: slug === '' ? 1 : 0.5,
  }));
}
