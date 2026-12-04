import { headerPages, pageHref } from '../../lib/navigation.ts';
import { ClubSeal } from './club-seal.tsx';
import { NavMenu } from './nav-menu.tsx';

// L'en-tête sombre du site, bandeau structurel de la direction Option D :
// encre #141413, sceau blanc, filet terracotta. Le menu mobile est un
// <details> natif — aucun JavaScript côté client. Sur écran large, la
// barre montre les pages clés du club, Contact compris sur l'accueil : le
// sceau y marque déjà la page courante par aria-current. Le plan complet
// vit au menu déroulant et au pied de page.

/** Le bandeau du site : sceau, nom du club, lien vers l'accueil. */
function Brand({ current }: { current: string }) {
  return (
    <a
      className="site-brand"
      href={pageHref('')}
      aria-current={current === '' ? 'page' : undefined}
    >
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
  return (
    <header className="site-header">
      <nav className="site-nav" aria-label="Navigation principale">
        <Brand current={current} />
        <ul className="nav-links" aria-label="Pages du club">
          {headerPages.map((page) => (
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
