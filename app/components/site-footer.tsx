import type { ComponentProps } from 'react';
import Markdown from 'react-markdown';
import type { Components, ExtraProps } from 'react-markdown';
import { practiceSummaries } from '../../lib/club-schedule.ts';
import { engravingSrc } from '../../lib/engravings.ts';
import { readLayoutMetadata } from '../../lib/layout-metadata.ts';
import { navGroups, pageHref, type NavGroup } from '../../lib/navigation.ts';
import { markdownComponents } from '../../lib/page-photos.ts';
import { clubSocials } from '../../lib/socials.ts';
import { venueMapsTitle } from '../../lib/ui-links.ts';
import { uiStrings } from '../../lib/ui-strings.ts';
import { ClubSeal } from './club-seal.tsx';
import { SocialLinks } from './social-links.tsx';

// Le pied de page sombre de la direction Option D : frise gravée de Thibault
// (1628) en ouverture, bloc identité + 7 icônes sociales SVG inline, puis
// trois colonnes équilibrées (6 · 5 · 5 liens) qui regroupent toutes les
// pages du club sans colonne orpheline. Les textes viennent de
// content/layout.yml et les horaires de content/club.yml ; les colonnes de
// liens restent du code — le pied de page liste toujours toutes les pages du
// club, ce n'est pas un choix éditorial.

// Le paragraphe du crédit des planches : le texte est du Markdown édité
// dans le CMS (les titres des traités y passent en italique), rendu comme
// les autres Markdown du site mais dans le style propre au bas de page.
function PlateCreditParagraph({ children }: ComponentProps<'p'> & ExtraProps) {
  return <p className="footer-plate-credit">{children}</p>;
}

// Les renderers du crédit : les images et liens suivent les règles du site,
// seul le paragraphe porte la classe du bas de page.
const plateCreditComponents: Components = {
  ...markdownComponents,
  p: PlateCreditParagraph,
};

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
      label: uiStrings.footerClubContact,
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
  const { header, footer } = readLayoutMetadata();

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
              <span className="footer-brand-name">{header.name}</span>
              <span className="footer-brand-sub">{footer.identity}</span>
            </span>
          </a>
          <p className="footer-tagline">{footer.tagline}</p>
          <p className="footer-hours">
            {practiceSummaries().map((slot, index) => (
              <span key={`${slot.day}-${slot.time}`}>
                {index > 0 && ' · '}
                {slot.day} {slot.time} (
                <a
                  href={slot.venue.mapsUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                  title={venueMapsTitle(slot.venue.address)}
                >
                  {slot.venue.short}
                </a>
                )
              </span>
            ))}
          </p>
          <SocialLinks
            links={clubSocials}
            variant="icons"
            label={uiStrings.footerSocials}
          />
        </div>
        <nav className="footer-nav" aria-label={uiStrings.footerSitemap}>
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
        <p className="footer-note">{footer.note}</p>
        <Markdown skipHtml components={plateCreditComponents}>
          {footer.plateCredit}
        </Markdown>
      </div>
    </footer>
  );
}
