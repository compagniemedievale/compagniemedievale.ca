import type { Metadata } from 'next';
import Markdown from 'react-markdown';
import { readPageContent, readPageSlugs } from '../../lib/content.ts';
import { engravingSrc, plateAlt, plateForSlug } from '../../lib/engravings.ts';
import { splitMarkdownSections } from '../../lib/markdown-sections.ts';
import { markdownComponents } from '../../lib/page-photos.ts';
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
  const { title, body } = await readPageContent(slug);
  const plate = plateForSlug(slug);
  const { intro, sections } = splitMarkdownSections(body);
  const isSplit = sections.length === 1 && intro.length > 0;
  const gridClass =
    sections.length === 3 && slug !== 'contact'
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
          {sections.length > 0 && (
            <div className={gridClass}>
              {sections.map((section) =>
                slug === 'contact' && section.startsWith('## Nous suivre') ? (
                  <article key={section} className="section-card section-card-wide">
                    <h2>Nous suivre</h2>
                    <SocialLinks
                      links={socialChannels}
                      variant="list"
                      label="Réseaux sociaux du club"
                    />
                  </article>
                ) : (
                  <article key={section} className="section-card">
                    <Markdown skipHtml components={markdownComponents}>
                      {section}
                    </Markdown>
                  </article>
                ),
              )}
            </div>
          )}
        </>
      )}
    </PageShell>
  );
}
