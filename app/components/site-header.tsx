import {
  headerPages,
  homePage,
  navPages,
  pageHref,
  type NavPage,
} from '../../lib/navigation.ts';
import { ClubSeal } from './club-seal.tsx';
import { NavMenu } from './nav-menu.tsx';

// L'en-tête sombre du site, bandeau structurel de la direction Option D :
// encre #141413, sceau blanc, filet terracotta. Le menu mobile est un
// <details> natif — aucun JavaScript côté client. Sur écran large, la
// barre montre les pages clés du club (et la page courante quand elle
// n'en fait pas partie), le plan complet restant au menu et au pied de
// page. La page courante est marquée par aria-current="page" (CSS :
// .site-nav [aria-current="page"]) : chaque page passe son propre
// segment au rendu, sans JavaScript.

/** Le bandeau du site : sceau, nom du club, lien vers l'accueil. */
function Brand() {
  return (
    <a className="site-brand" href={pageHref('')}>
      <ClubSeal className="site-brand-seal" />
      <span className="site-brand-name">
        La Compagnie Médiévale
        <small>Académie d&apos;escrime ancienne · Montréal</small>
      </span>
    </a>
  );
}

/**
 * L'en-tête du site. `current` est le segment de la page affichée ('' pour
 * l'accueil), utilisé pour marquer la page courante dans les deux menus.
 */
export function SiteHeader({ current }: { current: string }) {
  // La barre étendue porte les pages clés ; la page courante s'y glisse
  // quand elle n'y est pas (au détriment du lien Contact, le dernier), pour
  // que le repère de lecture existe sur toutes les pages.
  const currentPage =
    current === '' ? homePage : navPages().find((page) => page.slug === current);
  const inBar = headerPages.some((page) => page.slug === current);
  const bar: NavPage[] =
    !currentPage || inBar
      ? headerPages
      : [...headerPages.filter((page) => page.slug !== 'contact'), currentPage];

  return (
    <header className="site-header">
      <nav className="site-nav" aria-label="Navigation principale">
        <Brand />
        <ul className="nav-links" aria-label="Pages du club">
          {bar.map((page) => (
            <li key={page.slug}>
              <a
                href={pageHref(page.slug)}
                aria-current={current === page.slug ? 'page' : undefined}
              >
                {page.short}
              </a>
            </li>
          ))}
        </ul>
        <details className="nav-menu">
          <summary>Menu</summary>
          <ul className="nav-groups" aria-label="Pages du club">
            <NavMenu current={current} />
          </ul>
        </details>
      </nav>
    </header>
  );
}
