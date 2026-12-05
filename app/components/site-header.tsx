import { readLayoutMetadata } from '../../lib/layout-metadata.ts';
import { pageHref } from '../../lib/navigation.ts';
import { uiStrings } from '../../lib/ui-strings.ts';
import { ClubSeal } from './club-seal.tsx';
import { NavMenu } from './nav-menu.tsx';

// L'en-tête sombre du site, bandeau structurel de la direction Option D :
// encre #141413, sceau blanc, filet terracotta. Le menu mobile est un
// <details> natif — aucun JavaScript côté client. Sur écran large, la barre
// montre les pages clés du club, Contact compris sur l'accueil : le sceau y
// marque déjà la page courante par aria-current. Le plan complet vit au menu
// déroulant et au pied de page. Le nom, le sous-titre et les liens du haut
// viennent de content/layout.yml, édité dans Pages CMS ; le build échoue sur
// un lien vers une page inconnue.

/** Le bandeau du site : sceau, nom du club, lien vers l'accueil. */
function Brand({
  current,
  name,
  subtitle,
}: {
  current: string;
  name: string;
  subtitle: string;
}) {
  return (
    <a
      className="site-brand"
      href={pageHref('')}
      aria-current={current === '' ? 'page' : undefined}
    >
      <ClubSeal className="site-brand-seal" />
      <span className="site-brand-name">
        {name}
        <small>{subtitle}</small>
      </span>
    </a>
  );
}

/**
 * L'en-tête du site. `current` est le segment de la page affichée ('' pour
 * l'accueil), utilisé pour marquer la page courante dans les deux menus.
 */
export function SiteHeader({ current }: { current: string }) {
  const { header } = readLayoutMetadata();

  return (
    <header className="site-header">
      <nav className="site-nav" aria-label={uiStrings.mainNav}>
        <Brand current={current} name={header.name} subtitle={header.subtitle} />
        <ul className="nav-links" aria-label={uiStrings.headerPages}>
          {header.links.map((link) => (
            <li key={link.slug}>
              <a
                href={pageHref(link.slug)}
                aria-current={current === link.slug ? 'page' : undefined}
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>
        <details className="nav-menu">
          <summary>{uiStrings.menuToggle}</summary>
          <ul className="nav-groups" aria-label={uiStrings.headerPages}>
            <NavMenu current={current} />
          </ul>
        </details>
      </nav>
    </header>
  );
}
