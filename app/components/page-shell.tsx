import type { CSSProperties, ReactNode } from 'react';
import { engravingSrc, plateAlt } from '../../lib/engravings.ts';
import { pageHref } from '../../lib/navigation.ts';
import { clubVenues } from '../../lib/venues.ts';
import { SiteFooter } from './site-footer.tsx';
import { SiteHeader } from './site-header.tsx';

// La coquille commune des pages : l'en-tête et le pied de page sombres
// autour d'une surface de lecture claire (#F5F4F0). Chaque page rend son
// propre <main> ; la page courante passe son segment à la coquille pour
// marquer aria-current dans les menus, sans JavaScript.

// Les pilastres de marge : Meyer en miroir dans les gouttières des très
// grands écrans, posés en variables CSS (les URLs portent le base path du
// build, que le CSS statique ne peut pas connaître).
// Les variables CSS custom ne font pas partie du typage standard de
// React : l'objet est affirmé CSSProperties après construction.
function shellStyle(): CSSProperties {
  return {
    '--pilaster-left': `url('${engravingSrc('pilaster-meyer.webp')}')`,
    '--pilaster-right': `url('${engravingSrc('pilaster-meyer-flipped.webp')}')`,
  } as CSSProperties;
}

/**
 * L'enveloppe d'une page. `current` est le segment de la page affichée
 * ('' pour l'accueil) ; `children` est le contenu de la page, dans son
 * <main>.
 */
export function PageShell({
  current,
  children,
}: {
  current: string;
  children: ReactNode;
}) {
  return (
    <div className="page-shell" style={shellStyle()}>
      <SiteHeader current={current} />
      <main className="page-main">{children}</main>
      <SiteFooter current={current} />
    </div>
  );
}

// Le carton opaque du hero : le seul endroit où le texte s'y pose — la
// planche de Meyer reste un fond, jamais une surface de lecture.
/** Le bandeau d'ouverture de l'accueil : planche Meyer, carton opaque, actions. */
function HomeHero() {
  return (
    <section className="home-hero" aria-label="Présentation du club">
      <img
        className="home-hero-plate"
        src={engravingSrc('meyer-155.webp')}
        alt={plateAlt('meyer-155.webp')}
        width={780}
        height={438}
        loading="eager"
      />
      <div className="home-hero-inner">
        <div className="home-hero-card">
          <p className="home-hero-kicker">Académie d&apos;escrime ancienne · Montréal</p>
          <p className="home-hero-lead">
            Arts martiaux historiques européens — épée longue, rapière, épée-bocle —
            enseignés depuis 1995.
          </p>
          <p className="home-hero-actions">
            <a className="cta-primary" href={pageHref('politiques')}>
              Essayer un cours
            </a>
            <a className="cta-ghost" href={pageHref('calendrier')}>
              Horaires &amp; tarifs
            </a>
          </p>
          <ul className="home-hero-meta" aria-label="Horaires et tarifs en bref">
            <li>
              <b>Jeu</b> 20h00 ·{' '}
              <a
                href={clubVenues.stBrendan.mapsUrl}
                target="_blank"
                rel="noreferrer noopener"
                title={`Ouvrir ${clubVenues.stBrendan.address} dans Google Maps`}
              >
                {clubVenues.stBrendan.short}
              </a>
            </li>
            <li>
              <b>Sam</b> 16h15 ·{' '}
              <a
                href={clubVenues.plateau.mapsUrl}
                target="_blank"
                rel="noreferrer noopener"
                title={`Ouvrir ${clubVenues.plateau.address} dans Google Maps`}
              >
                {clubVenues.plateau.short}
              </a>
            </li>
            <li>
              <b>150 $</b> / 12 sem.
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}

/**
 * L'accueil a sa propre coquille : la surface de lecture y laisse place à
 * un bandeau d'ouverture sombre — la planche de Meyer 1570 en gravure
 * blanche, le carton opaque du club, les actions — avant le retour à la
 * lecture.
 */
export function HomeShell({ children }: { children: ReactNode }) {
  return (
    <div className="page-shell" style={shellStyle()}>
      <SiteHeader current="" />
      <main className="page-main home-main">
        <HomeHero />
        {children}
      </main>
      <SiteFooter current="" />
    </div>
  );
}
