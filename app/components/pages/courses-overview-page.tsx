import type { PageContent } from '../../../lib/content.ts';
import { pageHref } from '../../../lib/navigation.ts';
import { uiStrings } from '../../../lib/ui-strings.ts';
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
      <aside className="courses-cta" aria-label={uiStrings.coursesCta}>
        <div className="courses-cta-copy">
          <h2>{uiStrings.coursesCtaTitle}</h2>
          <p>{uiStrings.coursesCtaText}</p>
        </div>
        <p className="courses-cta-actions">
          <a className="cta-primary" href={pageHref('politiques')}>
            {uiStrings.signup} <span aria-hidden="true">→</span>
          </a>
          <a className="cta-ghost" href={pageHref('calendrier')}>
            {uiStrings.schedule}
          </a>
        </p>
      </aside>
      <aside className="courses-ondemand" aria-label={uiStrings.coursesOndemand}>
        <p>
          <strong>{uiStrings.ondemandLead}</strong> {uiStrings.ondemandText}
        </p>
        <a href={pageHref('activites-sur-demande')}>
          {uiStrings.ondemandLink} <span aria-hidden="true">→</span>
        </a>
      </aside>
    </>
  );
}
