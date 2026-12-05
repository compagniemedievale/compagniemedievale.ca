import type { Metadata } from 'next';
import Markdown from 'react-markdown';
import { withClubCards } from '../../lib/club-sections.ts';
import { readPageContent, readPageSlugs } from '../../lib/content.ts';
import {
  engravingSrc,
  friezeForSlug,
  plateAlt,
  plateForSlug,
} from '../../lib/engravings.ts';
import {
  sectionHeadingLink,
  splitMarkdownSections,
} from '../../lib/markdown-sections.ts';
import { pageHref } from '../../lib/navigation.ts';
import { markdownComponents } from '../../lib/page-photos.ts';
import { pageMarkdown, socialsCards } from '../../lib/section-markdown.ts';
import { socialChannels } from '../../lib/socials.ts';
import { PageShell } from '../components/page-shell.tsx';
import { SocialLinks } from '../components/social-links.tsx';

export const dynamic = 'force-static';

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  const slugs = await readPageSlugs();

  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const { title } = await readPageContent(slug);

  return { title };
}

export default async function ContentPage({ params }: PageProps) {
  const { slug } = await params;
  const content = await readPageContent(slug);
  const { title } = content;
  const plate = plateForSlug(slug);
  const frieze = friezeForSlug(slug);

  // Les cartes décrites en front matter sont recomposées en Markdown et
  // rejoignent l'introduction : le rendu garde donc ses mises en page (deux
  // colonnes, grille, appel « En apprendre plus ») sans changement. Les
  // cartes de session et de lieux sont composées ici depuis les données du
  // club (content/fr/club.yml) — horaires, lieux, liens — pour rejoindre le
  // même pipeline que les cartes écrites à la main. La carte des réseaux
  // sociaux est à part — le routeur y dessine le widget du club au lieu de
  // la liste figée dans content/fr.
  const socials = socialsCards(content);
  const { intro, sections } = splitMarkdownSections(pageMarkdown(withClubCards(content)));
  const isSplit = sections.length === 1 && socials.length === 0 && intro.length > 0;
  const gridClass =
    sections.length === 3 && socials.length === 0 && slug !== 'contact'
      ? 'sections-grid sections-grid-3'
      : 'sections-grid';

  return (
    <PageShell current={slug}>
      {plate ? (
        <header className="page-header-plate">
          <img
            src={engravingSrc(plate)}
            alt={plateAlt(plate)}
            width={780}
            height={438}
            loading="eager"
          />
          <h1>{title}</h1>
        </header>
      ) : (
        <h1>{title}</h1>
      )}
      {isSplit ? (
        <div className="page-split">
          <div className="page-split-main">
            <Markdown skipHtml components={markdownComponents}>
              {intro}
            </Markdown>
          </div>
          <aside className="section-card page-split-aside">
            <Markdown skipHtml components={markdownComponents}>
              {sections[0]}
            </Markdown>
          </aside>
        </div>
      ) : (
        <>
          {intro && (
            <div className="page-intro">
              <Markdown skipHtml components={markdownComponents}>
                {intro}
              </Markdown>
            </div>
          )}
          {(sections.length > 0 || socials.length > 0) && (
            <div className={gridClass}>
              {sections.map((section) => {
                // Contact : le corps Markdown d'origine porte encore la liste
                // des réseaux, que le routeur remplace par le widget du club —
                // une seule liste sert alors le pied de page et la page.
                if (slug === 'contact' && section.startsWith('## Nous suivre')) {
                  return (
                    <article key={section} className="section-card section-card-wide">
                      <h2>Nous suivre</h2>
                      <SocialLinks
                        links={socialChannels}
                        variant="list"
                        label="Réseaux sociaux du club"
                      />
                    </article>
                  );
                }

                const headingLink = sectionHeadingLink(section);

                return (
                  <article key={section} className="section-card">
                    <Markdown skipHtml components={markdownComponents}>
                      {section}
                    </Markdown>
                    {headingLink && (
                      <p className="section-card-more">
                        <a
                          href={headingLink.href}
                          aria-label={`En apprendre plus sur ${headingLink.label}`}
                        >
                          En apprendre plus <span aria-hidden="true">→</span>
                        </a>
                      </p>
                    )}
                  </article>
                );
              })}
              {socials.map((card) => (
                <article key={card.heading} className="section-card section-card-wide">
                  <h2>{card.heading}</h2>
                  <SocialLinks
                    links={socialChannels}
                    variant="list"
                    label="Réseaux sociaux du club"
                  />
                </article>
              ))}
            </div>
          )}
          {slug === 'activites-proposees' && (
            <>
              <aside className="courses-cta" aria-label="Inscriptions aux cours">
                <div className="courses-cta-copy">
                  <h2>Prêt à essayer un cours ?</h2>
                  <p>
                    Le premier cours est gratuit et sans engagement. Consultez les
                    modalités et remplissez la fiche d&apos;inscription.
                  </p>
                </div>
                <p className="courses-cta-actions">
                  <a className="cta-primary" href={pageHref('politiques')}>
                    Inscriptions <span aria-hidden="true">→</span>
                  </a>
                  <a className="cta-ghost" href={pageHref('calendrier')}>
                    Horaires &amp; tarifs
                  </a>
                </p>
              </aside>
              <aside className="courses-ondemand" aria-label="Activités sur demande">
                <p>
                  <strong>Activités sur demande :</strong> ateliers privés, initiations de
                  groupe et démonstrations pour événements.
                </p>
                <a href={pageHref('activites-sur-demande')}>
                  Voir les tarifs sur demande <span aria-hidden="true">→</span>
                </a>
              </aside>
            </>
          )}
        </>
      )}
      {frieze && (
        <div
          className="course-frieze"
          aria-hidden="true"
          style={{ backgroundImage: `url('${engravingSrc(frieze)}')` }}
        />
      )}
    </PageShell>
  );
}
