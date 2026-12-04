import { engravingSrc } from '../../lib/engravings.ts';
import { navGroups, pageHref, type NavGroup } from '../../lib/navigation.ts';
import { ClubSeal } from './club-seal.tsx';

// Le pied de page sombre de la direction Option D : frise gravée de Thibault
// (1628) en ouverture, bloc identité + réseaux composé sur une rangée, puis
// trois colonnes équilibrées (6 · 5 · 5 liens) qui regroupent toutes les
// pages du club sans colonne orpheline.

/** Les moyens de rejoindre le club, servis par content/fr/contact.md. */
const contactLinks = [
  { label: 'Courriel', href: 'mailto:lacompagniemedievale.mtl@gmail.com' },
  { label: 'Facebook', href: 'https://www.facebook.com/compagniemedievale.mtl' },
  { label: 'Instagram', href: 'https://www.instagram.com/lacompagniemedievale/' },
] as const;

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
          <p className="footer-hours">Jeu 20h00 (St-Brendan) · Sam 16h15 (Plateau)</p>
          <ul className="footer-social" aria-label="Nous suivre">
            {contactLinks.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  rel={link.href.startsWith('http') ? 'noreferrer noopener' : undefined}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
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
          Gravures : Joachim Meyer, <i>Gründtliche Beschreibung der Kunst des Fechtens</i>{' '}
          (1570) ; Gérard Thibault, <i>Académie de l&apos;épée</i> (1628), domaine public.
        </p>
      </div>
    </footer>
  );
}
