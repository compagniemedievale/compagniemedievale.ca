import { engravingSrc } from '../../lib/engravings.ts';
import { pageHref } from '../../lib/navigation.ts';
import { ClubSeal } from './club-seal.tsx';
import { NavMenu } from './nav-menu.tsx';

// Le pied de page, même bandeau sombre que l'en-tête : frise du cercle de
// Thibault (1628) en ouverture, sceau du club, plan du site par groupes,
// contact direct. La page courante y est aussi marquée (aria-current),
// comme dans l'en-tête.

/** Les moyens de rejoindre le club, servis par content/fr/contact.md. */
const contactLinks = [
  { label: 'Courriel', href: 'mailto:lacompagniemedievale.mtl@gmail.com' },
  { label: 'Facebook', href: 'https://www.facebook.com/compagniemedievale.mtl' },
  { label: 'Instagram', href: 'https://www.instagram.com/lacompagniemedievale/' },
] as const;

/**
 * Le pied de page du site. `current` est le segment de la page affichée
 * ('' pour l'accueil).
 */
export function SiteFooter({ current }: { current: string }) {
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
            <span className="footer-brand-name">La Compagnie Médiévale</span>
          </a>
          <p className="footer-tagline">
            Académie d&apos;escrime ancienne établie à Montréal depuis 1995.
          </p>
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
            <NavMenu current={current} includeHome={false} />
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
