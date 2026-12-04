import type { Metadata } from 'next';
import Markdown from 'react-markdown';
import { readPageContent, readPageSlugs } from '../../lib/content.ts';
import { markdownComponents } from '../../lib/page-photos.ts';
import { PageShell } from '../components/page-shell.tsx';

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

  return (
    <PageShell current={slug}>
      <h1>{title}</h1>
      <Markdown skipHtml components={markdownComponents}>
        {body}
      </Markdown>
    </PageShell>
  );
}
