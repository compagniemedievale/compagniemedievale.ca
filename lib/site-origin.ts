// L'origine publique du site, pour les balises qui exigent une adresse
// absolue : canonical, Open Graph, Twitter et le JSON-LD. Les robots et les
// messageries ne relaient pas les adresses relatives — la preview Slack d'un
// /photos/... sans domaine est une image cassée.
//
// Jusqu'à la bascule du domaine réel, le site vit sur les GitHub Pages du
// club : l'origine est l'URL Pages, et la bascule vers compagniemedievale.ca
// se fait ici, en une ligne, le jour choisi.
// NEXT_PUBLIC_SITE_ORIGIN force une autre origine (aperçus de PR inclus).

// L'hôte des GitHub Pages du club, sans slash final : le chemin du dépôt
// (compagniemedievale.ca) est le base path du build, ajouté par siteUrl.
const pagesOrigin = 'https://compagniemedievale.github.io';

/** L'origine absolue du site, sans slash final. */
export function siteOrigin(): string {
  const override = process.env.NEXT_PUBLIC_SITE_ORIGIN?.trim();

  if (override) {
    return override.replace(/\/+$/, '');
  }

  return pagesOrigin;
}

/**
 * Une adresse absolue du site : l'origine, puis le chemin du build (base path
 * des GitHub Pages ou des aperçus de PR), puis le segment de la page. Une
 * page vit à /<slug>/ ; l'accueil vit à /.
 */
export function siteUrl(slug: string): string {
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '/compagniemedievale.ca';
  const page = slug ? `${slug}/` : '';

  return `${siteOrigin()}${basePath}/${page}`;
}
