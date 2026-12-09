import type { Metadata } from 'next';
import { withClubCards } from '../../lib/club-sections.ts';
import { readPageContent, readPageSlugs, type PageContent } from '../../lib/content.ts';
import { friezeForSlug, plateForSlug } from '../../lib/engravings.ts';
import { pageMetadata } from '../../lib/seo.ts';
import { PageShell } from '../components/page-shell.tsx';
import { ContactPage } from '../components/pages/contact-page.tsx';
import { CoursesOverviewPage } from '../components/pages/courses-overview-page.tsx';
import { DisciplinePage } from '../components/pages/discipline-page.tsx';
import { StandardPage } from '../components/pages/standard-page.tsx';
import { TeamPage } from '../components/pages/team-page.tsx';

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
  const { title, description } = await readPageContent(slug);

  return pageMetadata(slug, title, description);
}

/**
 * Choisit le gabarit de la page selon son rôle sur le site : équipe, vue des
 * cours, contact, les quatre pages de discipline (planche + frise), et la mise
 * en page standard pour le reste (y compris toute nouvelle page ajoutée dans
 * le CMS sans intervention développeur).
 */
function renderPage(slug: string, content: PageContent) {
  if (slug === 'equipe-dinstructeurs') {
    return <TeamPage content={content} />;
  }

  if (slug === 'activites-proposees') {
    return <CoursesOverviewPage content={content} />;
  }

  if (slug === 'contact') {
    return <ContactPage content={withClubCards(content)} />;
  }

  const plate = plateForSlug(slug);
  const frieze = friezeForSlug(slug);

  if (plate && frieze) {
    return <DisciplinePage content={content} plate={plate} frieze={frieze} />;
  }

  return <StandardPage content={withClubCards(content)} />;
}

export default async function ContentPage({ params }: PageProps) {
  const { slug } = await params;
  const content = await readPageContent(slug);

  return <PageShell current={slug}>{renderPage(slug, content)}</PageShell>;
}
