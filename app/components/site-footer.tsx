import { engravingSrc } from '../../lib/engravings.ts';
import { navGroups, pageHref, type NavGroup } from '../../lib/navigation.ts';
import { clubSocials } from '../../lib/socials.ts';
import { clubVenues } from '../../lib/venues.ts';
import { ClubSeal } from './club-seal.tsx';
import { SocialLinks } from './social-links.tsx';

// Le pied de page sombre de la direction Option D : frise gravée de Thibault
// (1628) en ouverture, bloc identité + 7 icônes sociales SVG inline, puis
// trois colonnes équilibrées (6 · 5 · 5 liens) qui regroupent toutes les
// pages du club sans colonne orpheline.

/**
 * Regroupe les 4 groupes de navigation en 3 colonnes de hauteur équilibrée
 * pour le pied de page (6 · 5 · 5 liens) : les deux petits groupes « Le club »
 * et « Ressources & contact » forment une seule colonne cohérente.
 */
function footerColumns(): NavGroup[] {
  const [courses, club, gear, resources] = navGroups;

  if (!courses || !club || !gear || !resources) {
    return navGroups;
  }

  return [
    courses,
    gear,
    {
      label: 'Le club & contact',
      pages: [...club.pages, ...resources.pages],
    },
  ];
}

/**
 * Le pied de page du site. `current` est le segment de la page affichée
 * ('' pour l'accueil).
 */
export function SiteFooter({ current }: { current: string }) {
  const columns = footerColumns();

  return (
    <footer className="site-footer">
      <div
        className="frieze"
        aria-hidden="true"
        style={{
          backgroundImage: `url('${engravingSrc('frieze-thibault.webp')}')`,
        }}
      />
      <div className="footer-inner">
        <div className="footer-brand">
          <a
            className="footer-brand-link"
            href={pageHref('')}
            aria-current={current === '' ? 'page' : undefined}
          >
            <ClubSeal className="footer-seal" />
            <span className="footer-brand-text">
              <span className="footer-brand-name">La Compagnie Médiévale</span>
              <span className="footer-brand-sub">Montréal · Depuis 1995</span>
            </span>
          </a>
          <p className="footer-tagline">
            Académie d&apos;escrime ancienne : épée longue allemande, rapière espagnole et
            épée-bocle, cours tous niveaux deux fois par semaine.
          </p>
          <p className="footer-hours">
            Jeu 20h00 (
            <a
              href={clubVenues.stBrendan.mapsUrl}
              target="_blank"
              rel="noreferrer noopener"
              title={`Ouvrir ${clubVenues.stBrendan.address} dans Google Maps`}
            >
              {clubVenues.stBrendan.short}
            </a>
            ) · Sam 16h15 (
            <a
              href={clubVenues.plateau.mapsUrl}
              target="_blank"
              rel="noreferrer noopener"
              title={`Ouvrir ${clubVenues.plateau.address} dans Google Maps`}
            >
              {clubVenues.plateau.short}
            </a>
            )
          </p>
          <SocialLinks
            links={clubSocials}
            variant="icons"
            label="Nous joindre et nous suivre"
          />
        </div>
        <nav className="footer-nav" aria-label="Plan du site">
          <ul>
            {columns.map((group) => (
              <li key={group.label} className="footer-col">
                <h3>{group.label}</h3>
                <ul>
                  {group.pages.map((page) => (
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
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="footer-bottom">
        <p className="footer-note">
          © Compagnie Médiévale · Les sources anciennes citées appartiennent à leurs
          auteurs d&apos;origine.
        </p>
        <p className="footer-plate-credit">
          Planches (domaine public) : Hans Talhoffer, <i>Fechtbuch</i> (1467) ; Achille
          Marozzo, <i>Opera Nova</i> (1536 / 1568) ; Joachim Meyer (1570) ; Gérard
          Thibault, <i>Académie de l&apos;épée</i> (1628) ; Francisco Antonio de
          Ettenhard, <i>Compendio de la verdadera destreza</i> (1675).
        </p>
      </div>
    </footer>
  );
}
