import type { PageContent } from '../../../lib/content.ts';
import { engravingSrc, plateAlt } from '../../../lib/engravings.ts';
import { MarkdownBody, SectionCard } from '../markdown-body.tsx';

type DisciplinePageProps = {
  content: PageContent;
  plate: string;
  frieze: string;
};

/**
 * Mise en page partagée par les quatre pages de discipline (épée longue,
 * rapière, épée & bocle, autres armes) : planche de traité en ouverture, corps
 * en deux colonnes quand une carte Sources existe (pleine largeur sinon, comme
 * Rapière), et frise basse propre à l'arme.
 */
export function DisciplinePage({ content, plate, frieze }: DisciplinePageProps) {
  const onlyCard =
    content.sections.length === 1 && content.body.length > 0
      ? content.sections[0]
      : undefined;

  return (
    <>
      <header className="page-header-plate">
        <img
          src={engravingSrc(plate)}
          alt={plateAlt(plate)}
          width={780}
          height={438}
          loading="eager"
        />
        <h1>{content.title}</h1>
      </header>
      {onlyCard ? (
        <div className="page-split">
          <div className="page-split-main">
            <MarkdownBody>{content.body}</MarkdownBody>
          </div>
          <SectionCard
            card={onlyCard}
            as="aside"
            className="section-card page-split-aside"
          />
        </div>
      ) : (
        <>
          {content.body && (
            <div className="page-intro">
              <MarkdownBody>{content.body}</MarkdownBody>
            </div>
          )}
          {content.sections.length > 0 && (
            <div className="sections-grid">
              {content.sections.map((card) => (
                <SectionCard key={card.heading} card={card} />
              ))}
            </div>
          )}
        </>
      )}
      <div
        className="course-frieze"
        aria-hidden="true"
        style={{ backgroundImage: `url('${engravingSrc(frieze)}')` }}
      />
    </>
  );
}
