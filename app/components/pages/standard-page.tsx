import type { PageContent } from '../../../lib/content.ts';
import { splitMarkdownSections } from '../../../lib/markdown-sections.ts';
import { MarkdownBody, PageIntro, SectionCard } from '../markdown-body.tsx';

type StandardPageProps = {
  content: PageContent;
};

/**
 * Mise en page par défaut pour les pages de contenu (horaires, équipement,
 * inscriptions, liens, accessoires, livres) et toute nouvelle page ajoutée dans
 * le CMS sans gabarit dédié. Les pages à cartes structurées rendent leurs
 * `sections` directement ; une page écrite entièrement en Markdown avec des
 * intertitres `## ` reste découpée en cartes automatiquement.
 */
export function StandardPage({ content }: StandardPageProps) {
  if (content.sections.length > 0) {
    const onlyCard =
      content.sections.length === 1 && content.body.length > 0
        ? content.sections[0]
        : undefined;

    if (onlyCard) {
      return (
        <>
          <h1>{content.title}</h1>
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
        </>
      );
    }

    const gridClass =
      content.sections.length === 3 ? 'sections-grid sections-grid-3' : 'sections-grid';

    return (
      <>
        <PageIntro title={content.title} body={content.body} />
        <div className={gridClass}>
          {content.sections.map((card) => (
            <SectionCard key={card.heading} card={card} />
          ))}
        </div>
      </>
    );
  }

  // Repli pour une page sans `sections` en front matter : prose pure (Livres)
  // ou page ajoutée librement avec des intertitres `## ` dans son corps.
  const { intro, sections } = splitMarkdownSections(content.body);
  const isSplit = sections.length === 1 && intro.length > 0;
  const gridClass =
    sections.length === 3 ? 'sections-grid sections-grid-3' : 'sections-grid';

  return (
    <>
      <h1>{content.title}</h1>
      {isSplit ? (
        <div className="page-split">
          <div className="page-split-main">
            <MarkdownBody>{intro}</MarkdownBody>
          </div>
          <aside className="section-card page-split-aside">
            <MarkdownBody>{sections[0]}</MarkdownBody>
          </aside>
        </div>
      ) : (
        <>
          {intro && (
            <div className="page-intro">
              <MarkdownBody>{intro}</MarkdownBody>
            </div>
          )}
          {sections.length > 0 && (
            <div className={gridClass}>
              {sections.map((section) => (
                <article key={section} className="section-card">
                  <MarkdownBody>{section}</MarkdownBody>
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </>
  );
}
