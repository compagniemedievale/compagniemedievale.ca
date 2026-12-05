import type { CSSProperties, ReactNode } from 'react';
import { practiceSummaries } from '../../lib/club-schedule.ts';
import { engravingSrc, plateAlt } from '../../lib/engravings.ts';
import { feeSegments, readHomeTexts } from '../../lib/home-content.ts';
import { pageHref } from '../../lib/navigation.ts';
import { venueMapsTitle } from '../../lib/ui-links.ts';
import { uiStrings } from '../../lib/ui-strings.ts';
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
// planche de Meyer reste un fond, jamais une surface de lecture. Ses textes
// viennent de content/layout.yml (home.hero), les horaires de club.yml.
/** Le bandeau d'ouverture de l'accueil : planche Meyer, carton opaque, actions. */
function HomeHero() {
  const { hero } = readHomeTexts();

  return (
    <section className="home-hero" aria-label={uiStrings.homeHero}>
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
          <p className="home-hero-kicker">{hero.kicker}</p>
          <p className="home-hero-lead">{hero.lead}</p>
          <p className="home-hero-actions">
            <a className="cta-primary" href={pageHref(hero.primary.slug)}>
              {hero.primary.label}
            </a>
            <a className="cta-ghost" href={pageHref(hero.secondary.slug)}>
              {hero.secondary.label}
            </a>
          </p>
          <ul className="home-hero-meta" aria-label={uiStrings.homeHeroHours}>
            {practiceSummaries().map((slot) => (
              <li key={`${slot.day}-${slot.time}`}>
                <b>{slot.day}</b> {slot.time} ·{' '}
                <a
                  href={slot.venue.mapsUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                  title={venueMapsTitle(slot.venue.address)}
                >
                  {slot.venue.short}
                </a>
              </li>
            ))}
            <li>
              {feeSegments(hero.fee).map((segment) =>
                segment.bold ? (
                  <b key={segment.text}>{segment.text}</b>
                ) : (
                  <span key={segment.text}>{segment.text}</span>
                ),
              )}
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
