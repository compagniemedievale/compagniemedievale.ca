import type { PageContent } from '../../../lib/content.ts';
import { pageHref } from '../../../lib/navigation.ts';
import { PageIntro, SectionCard } from '../markdown-body.tsx';

type CoursesOverviewPageProps = {
  content: PageContent;
};

/**
 * Page Cours & Sources : introduction, cartes des disciplines (chacune liée à
 * sa page par son champ `href`) et bandeaux d'inscription et d'activités sur
 * demande.
 */
export function CoursesOverviewPage({ content }: CoursesOverviewPageProps) {
  return (
    <>
      <PageIntro title={content.title} body={content.body} />
      {content.sections.length > 0 && (
        <div className="sections-grid">
          {content.sections.map((card) => (
            <SectionCard key={card.heading} card={card} />
          ))}
        </div>
      )}
      <aside className="courses-cta" aria-label="Inscriptions aux cours">
        <div className="courses-cta-copy">
          <h2>Prêt à essayer un cours ?</h2>
          <p>
            Le premier cours est gratuit et sans engagement. Consultez les modalités et
            remplissez la fiche d&apos;inscription.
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
          <strong>Activités sur demande :</strong> ateliers privés, initiations de groupe
          et démonstrations pour événements.
        </p>
        <a href={pageHref('activites-sur-demande')}>
          Voir les tarifs sur demande <span aria-hidden="true">→</span>
        </a>
      </aside>
    </>
  );
}
