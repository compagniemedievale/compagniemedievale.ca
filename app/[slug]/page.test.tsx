import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readPageContent, readPageSlugs } from '../../lib/content.ts';
import ContentPage, { generateMetadata, generateStaticParams } from './page.tsx';

vi.mock('../../lib/content.ts', () => ({
  readPageContent: vi.fn(),
  readPageSlugs: vi.fn(),
}));

beforeEach(() => {
  vi.mocked(readPageContent).mockResolvedValue({
    sections: [],
    instructors: [],
    title: 'Épée longue',
    body: 'La tradition allemande.',
  });
  vi.mocked(readPageSlugs).mockResolvedValue(['epee-longue']);
});

describe('content page', () => {
  it('renders the migrated title and Markdown without exposing raw HTML', async () => {
    vi.mocked(readPageContent).mockResolvedValue({
      sections: [],
      instructors: [],
      title: 'Épée longue',
      body: `La tradition **allemande**.

<script>alert("no")</script>`,
    });

    const html = renderToStaticMarkup(
      await ContentPage({ params: Promise.resolve({ slug: 'epee-longue' }) }),
    );

    expect(html).toContain('<h1>Épée longue</h1>');
    expect(html).toContain('<strong>allemande</strong>');
    expect(html).not.toContain('<script>');
    expect(readPageContent).toHaveBeenLastCalledWith('epee-longue');
  });

  it('does not turn unsafe Markdown links into JavaScript URLs', async () => {
    vi.mocked(readPageContent).mockResolvedValue({
      sections: [],
      instructors: [],
      title: 'Liens',
      body: '[Lien](javascript:alert%281%29)',
    });

    const html = renderToStaticMarkup(
      await ContentPage({ params: Promise.resolve({ slug: 'liens' }) }),
    );

    expect(html).not.toContain('javascript:');
  });

  it('renders a two-column split layout when a page has intro plus one section', async () => {
    vi.mocked(readPageContent).mockResolvedValue({
      sections: [],
      instructors: [],
      title: 'Épée longue',
      body: 'Présentation de la discipline.\n\n## Sources\n\nJoachim Meyer.',
    });

    const html = renderToStaticMarkup(
      await ContentPage({ params: Promise.resolve({ slug: 'epee-longue' }) }),
    );

    expect(html).toContain('class="page-split"');
    expect(html).toContain('class="section-card page-split-aside"');
    expect(html).toContain('<h2>Sources</h2>');
    expect(html).toContain('class="course-frieze"');
    expect(html).toContain('frieze-epee-longue.webp');
  });

  it('renders multi-section pages as a responsive card grid (contact 2+1 and 3-col)', async () => {
    vi.mocked(readPageContent).mockResolvedValue({
      sections: [],
      instructors: [],
      title: 'Contact',
      body: '## Lieu\n\nMontréal.\n\n## Courriel\n\ninfo@example.org\n\n## Nous suivre\n\nInstagram.',
    });

    const contact = renderToStaticMarkup(
      await ContentPage({ params: Promise.resolve({ slug: 'contact' }) }),
    );
    expect(contact).toContain('class="sections-grid"');
    expect(contact).toContain('class="section-card section-card-wide"');
    expect(contact).toContain('class="social-list"');
    expect(contact).toContain('Facebook – Page principale');
    expect(contact).toContain('Facebook – Groupe de discussion');
    expect(contact).toContain('https://discord.com/invite/xwrMmtBe');

    vi.mocked(readPageContent).mockResolvedValue({
      sections: [],
      instructors: [],
      title: 'Liens',
      body: '## Sources\n\nA.\n\n## YouTube\n\nB.\n\n## Blogs\n\nC.',
    });
    const threeCol = renderToStaticMarkup(
      await ContentPage({ params: Promise.resolve({ slug: 'liens-utiles' }) }),
    );
    expect(threeCol).toContain('class="sections-grid sections-grid-3"');

    vi.mocked(readPageContent).mockResolvedValue({
      sections: [],
      instructors: [],
      title: 'Cours & Sources',
      body: 'Intro.\n\n## [Épée longue](../epee-longue/)\n\nTradition allemande.\n\n## Déroulement des cours\n\nSessions de trois mois.',
    });
    const twoCol = renderToStaticMarkup(
      await ContentPage({ params: Promise.resolve({ slug: 'activites-proposees' }) }),
    );
    expect(twoCol).toContain('class="page-intro"');
    expect(twoCol).toContain('class="sections-grid"');
    expect(twoCol).toContain('class="section-card-more"');
    expect(twoCol).toContain('En apprendre plus');
    expect(twoCol).toContain('aria-label="En apprendre plus sur Épée longue"');
    expect(twoCol).toContain('class="courses-cta"');
    expect(twoCol).toContain('href="/compagniemedievale.ca/politiques/"');
    expect(twoCol).toContain('class="courses-ondemand"');
    expect(twoCol).toContain('href="/compagniemedievale.ca/activites-sur-demande/"');
  });

  it('renders the club socials from a structured card, not the stored Markdown', async () => {
    vi.mocked(readPageContent).mockResolvedValue({
      title: 'Contact',
      body: 'Une question ?',
      sections: [
        { heading: 'Lieu', text: 'Montréal.' },
        { heading: 'Nous suivre', socials: true },
      ],
      instructors: [],
    });

    const html = renderToStaticMarkup(
      await ContentPage({ params: Promise.resolve({ slug: 'contact' }) }),
    );

    // Grille à deux colonnes, le widget social en pleine largeur.
    expect(html).toContain('class="sections-grid"');
    expect(html).not.toContain('sections-grid-3');
    expect(html).toContain('class="section-card section-card-wide"');
    expect(html).toContain('<h2>Nous suivre</h2>');
    expect(html).toContain('class="social-list"');
    expect(html).toContain('https://discord.com/invite/xwrMmtBe');
  });

  it('renders structured cards through the same card markup as the Markdown', async () => {
    vi.mocked(readPageContent).mockResolvedValue({
      title: 'Cours & Sources',
      body: 'Deux disciplines.',
      sections: [
        {
          heading: 'Épée longue',
          href: '../epee-longue/',
          blocks: [{ text: 'Tradition allemande.' }],
        },
        { heading: 'Rapière', blocks: [{ text: 'Verdadera Destreza.' }] },
      ],
      instructors: [],
    });

    const html = renderToStaticMarkup(
      await ContentPage({ params: Promise.resolve({ slug: 'activites-proposees' }) }),
    );

    expect(html).toContain('class="page-intro"');
    expect(html).toContain('class="sections-grid"');
    expect(html).toContain('<h2><a href="../epee-longue/">Épée longue</a></h2>');
    expect(html).toContain('aria-label="En apprendre plus sur Épée longue"');
  });

  it('renders a structured page as a split when it has one card and an intro', async () => {
    vi.mocked(readPageContent).mockResolvedValue({
      title: 'Épée bocle',
      body: 'Présentation.',
      sections: [{ heading: 'Sources', blocks: [{ text: 'MS i.33.' }] }],
      instructors: [],
    });

    const html = renderToStaticMarkup(
      await ContentPage({ params: Promise.resolve({ slug: 'epee-bocle' }) }),
    );

    expect(html).toContain('class="page-split"');
    expect(html).toContain('class="section-card page-split-aside"');
    expect(html).toContain('<h2>Sources</h2>');
  });

  it('exports one static route per content file', async () => {
    vi.mocked(readPageSlugs).mockResolvedValue(['contact', 'epee-longue']);

    await expect(generateStaticParams()).resolves.toEqual([
      { slug: 'contact' },
      { slug: 'epee-longue' },
    ]);
  });

  it('uses the page title as its metadata', async () => {
    await expect(
      generateMetadata({ params: Promise.resolve({ slug: 'rapiere' }) }),
    ).resolves.toEqual({ title: 'Épée longue' });
    expect(readPageContent).toHaveBeenLastCalledWith('rapiere');
  });
});
