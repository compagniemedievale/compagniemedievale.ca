import type { MetadataRoute } from 'next';
import { siteUrl } from '../lib/site-origin.ts';

// La politique d'exploration : tout le site public est indexable, en français
// (hreflang n'est pas nécessaire : le site est unilingue, l'attribut lang du
// document suffit et une annotation seule ne fait rien — voir
// docs/site-plan.md). Le sitemap du site, servi à la racine de l'export, est
// annoncé aux moteurs qui ne le devineraient pas sous le base path des
// GitHub Pages.

export const dynamic = 'force-static';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/' },
    sitemap: `${siteUrl('')}sitemap.xml`,
  };
}
