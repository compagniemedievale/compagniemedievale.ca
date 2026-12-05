import type { PageContent } from '../../../lib/content.ts';
import { socialChannels } from '../../../lib/socials.ts';
import { uiStrings } from '../../../lib/ui-strings.ts';
import { PageIntro, SectionCard } from '../markdown-body.tsx';
import { SocialLinks } from '../social-links.tsx';

type ContactPageProps = {
  content: PageContent;
};

/**
 * Page Contact : introduction suivie d'une grille à deux colonnes où chaque
 * carte est rendue selon son rôle — lieux tirés de content/club.yml, texte
 * libre ou réseaux sociaux du club en pleine largeur.
 */
export function ContactPage({ content }: ContactPageProps) {
  return (
    <>
      <PageIntro title={content.title} body={content.body} />
      {content.sections.length > 0 && (
        <div className="sections-grid">
          {content.sections.map((card) =>
            card.socials === true ? (
              <article key={card.heading} className="section-card section-card-wide">
                <h2>{card.heading}</h2>
                <SocialLinks
                  links={socialChannels}
                  variant="list"
                  label={uiStrings.contactSocials}
                />
              </article>
            ) : (
              <SectionCard key={card.heading} card={card} />
            ),
          )}
        </div>
      )}
    </>
  );
}
