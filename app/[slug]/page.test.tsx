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

  it('renders a discipline page with header plate, split Sources aside and frieze', async () => {
    vi.mocked(readPageContent).mockResolvedValue({
      title: 'Épée longue',
      body: 'Présentation de la discipline.',
      sections: [{ heading: 'Sources', text: 'Joachim Meyer.' }],
      instructors: [],
    });

    const html = renderToStaticMarkup(
      await ContentPage({ params: Promise.resolve({ slug: 'epee-longue' }) }),
    );

    expect(html).toContain('class="page-header-plate"');
    expect(html).toContain('class="page-split"');
    expect(html).toContain('class="section-card page-split-aside"');
    expect(html).toContain('<h2>Sources</h2>');
    expect(html).toContain('class="course-frieze"');
    expect(html).toContain('frieze-epee-longue.webp');
  });

  it('renders a discipline page with multiple cards in a grid instead of a split', async () => {
    vi.mocked(readPageContent).mockResolvedValue({
      title: 'Rapière',
      body: 'Verdadera Destreza.',
      sections: [
        { heading: 'Sources', text: 'Ettenhard.' },
        { heading: 'Armes', text: 'Rapière seule.' },
      ],
      instructors: [],
    });

    const html = renderToStaticMarkup(
      await ContentPage({ params: Promise.resolve({ slug: 'rapiere' }) }),
    );

    expect(html).toContain('class="page-intro"');
    expect(html).toContain('class="sections-grid"');
    expect(html).not.toContain('class="page-split"');
  });

  it('renders the team page directly from structured instructors', async () => {
    vi.mocked(readPageContent).mockResolvedValue({
      title: 'Équipe',
      body: 'Nos instructeurs.',
      sections: [],
      instructors: [
        {
          name: 'Philippe',
          portrait: '/photos/portrait-philippe-mandeville-gauthier.jpg',
          alt: 'Philippe',
          bio: 'Épée longue.',
        },
        {
          name: 'Jérôme',
          portrait: '/photos/portrait-jerome-vigeant.jpg',
          alt: 'Jérôme',
          credit: 'Photo : Sophie Baillargeon-Laporte',
          bio: 'Messer.',
        },
      ],
    });

    const html = renderToStaticMarkup(
      await ContentPage({ params: Promise.resolve({ slug: 'equipe-dinstructeurs' }) }),
    );

    expect(html).toContain('<h1>Équipe</h1>');
    expect(html).toContain('class="page-intro"');
    expect(html).toContain('class="gallery-card gallery-portrait"');
    expect(html).toContain('<h2>Philippe</h2>');
    expect(html).toContain('Photo : Sophie Baillargeon-Laporte');
  });

  it('renders the courses overview page with linked discipline cards and CTAs', async () => {
    vi.mocked(readPageContent).mockResolvedValue({
      title: 'Cours & Sources',
      body: 'Deux disciplines.',
      sections: [
        {
          heading: 'Épée longue',
          href: '../epee-longue/',
          text: 'Tradition allemande.',
        },
        { heading: 'Déroulement des cours', text: 'Sessions de trois mois.' },
      ],
      instructors: [],
    });

    const html = renderToStaticMarkup(
      await ContentPage({ params: Promise.resolve({ slug: 'activites-proposees' }) }),
    );

    expect(html).toContain('class="page-intro"');
    expect(html).toContain('class="sections-grid"');
    expect(html).toContain('<h2><a href="../epee-longue/">Épée longue</a></h2>');
    expect(html).toContain('class="section-card-more"');
    expect(html).toContain('aria-label="En apprendre plus sur Épée longue"');
    expect(html).toContain('class="courses-cta"');
    expect(html).toContain('href="/compagniemedievale.ca/politiques/"');
    expect(html).toContain('class="courses-ondemand"');
    expect(html).toContain('href="/compagniemedievale.ca/activites-sur-demande/"');
  });

  it('renders the contact page with venues/text cards and a full-width socials card', async () => {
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

    expect(html).toContain('class="sections-grid"');
    expect(html).not.toContain('sections-grid-3');
    expect(html).toContain('class="section-card section-card-wide"');
    expect(html).toContain('<h2>Nous suivre</h2>');
    expect(html).toContain('class="social-list"');
    expect(html).toContain('Facebook – Page principale');
    expect(html).toContain('Facebook – Groupe de discussion');
    expect(html).toContain('https://discord.com/invite/xwrMmtBe');
  });

  it('renders standard pages with structured cards (split, 2-col and 3-col)', async () => {
    vi.mocked(readPageContent).mockResolvedValue({
      title: 'Équipement',
      body: 'Présentation.',
      sections: [{ heading: 'Catégories', text: '- [Armes](../armes/)' }],
      instructors: [],
    });
    const split = renderToStaticMarkup(
      await ContentPage({ params: Promise.resolve({ slug: 'conseils-dequipement' }) }),
    );
    expect(split).toContain('class="page-split"');
    expect(split).toContain('class="section-card page-split-aside"');

    vi.mocked(readPageContent).mockResolvedValue({
      title: 'Liens',
      body: 'Sélection.',
      sections: [
        { heading: 'Sources', text: 'A.' },
        { heading: 'YouTube', text: 'B.' },
        { heading: 'Blogs', text: 'C.' },
      ],
      instructors: [],
    });
    const threeCol = renderToStaticMarkup(
      await ContentPage({ params: Promise.resolve({ slug: 'liens-utiles' }) }),
    );
    expect(threeCol).toContain('class="sections-grid sections-grid-3"');

    vi.mocked(readPageContent).mockResolvedValue({
      title: 'Accessoires',
      body: '',
      sections: [{ heading: 'RASHGUARDS', text: 'Homme / Femme' }],
      instructors: [],
    });
    const noIntro = renderToStaticMarkup(
      await ContentPage({ params: Promise.resolve({ slug: 'accessoires' }) }),
    );
    expect(noIntro).toContain('class="sections-grid"');
    expect(noIntro).not.toContain('class="page-intro"');
  });

  it('falls back to Markdown section splitting for CMS-created pages without front-matter sections', async () => {
    vi.mocked(readPageContent).mockResolvedValue({
      title: 'Nouvelle page',
      body: 'Intro.\n\n## Détails\n\nContenu libre.',
      sections: [],
      instructors: [],
    });
    const split = renderToStaticMarkup(
      await ContentPage({ params: Promise.resolve({ slug: 'nouvelle-page' }) }),
    );
    expect(split).toContain('class="page-split"');
    expect(split).toContain('<h2>Détails</h2>');

    vi.mocked(readPageContent).mockResolvedValue({
      title: 'Annuaire',
      body: '## Un\n\nA.\n\n## Deux\n\nB.\n\n## Trois\n\nC.',
      sections: [],
      instructors: [],
    });
    const threeCol = renderToStaticMarkup(
      await ContentPage({ params: Promise.resolve({ slug: 'annuaire' }) }),
    );
    expect(threeCol).toContain('class="sections-grid sections-grid-3"');
  });

  it('exports one static route per content file', async () => {
    vi.mocked(readPageSlugs).mockResolvedValue(['contact', 'epee-longue']);

    await expect(generateStaticParams()).resolves.toEqual([
      { slug: 'contact' },
      { slug: 'epee-longue' },
    ]);
  });

  it('uses the page title and description as its metadata, with its canonical address', async () => {
    vi.mocked(readPageContent).mockResolvedValue({
      title: 'Rapière',
      body: 'Verdadera Destreza.',
      description: 'La rapière selon la Verdadera Destreza espagnole.',
      sections: [],
      instructors: [],
    });

    await expect(
      generateMetadata({ params: Promise.resolve({ slug: 'rapiere' }) }),
    ).resolves.toEqual({
      title: { absolute: 'Rapière | La Compagnie Médiévale' },
      description: 'La rapière selon la Verdadera Destreza espagnole.',
      alternates: {
        canonical: 'https://compagniemedievale.github.io/compagniemedievale.ca/rapiere/',
      },
      openGraph: {
        type: 'website',
        siteName: 'La Compagnie Médiévale',
        locale: 'fr_CA',
        images: [
          {
            url: 'https://compagniemedievale.github.io/compagniemedievale.ca/og-image.jpg',
            width: 1200,
            height: 630,
            alt: "Deux escrimeurs masqués en échange d'épée longue à l'entraînement du club",
          },
        ],
        url: 'https://compagniemedievale.github.io/compagniemedievale.ca/rapiere/',
        title: 'Rapière | La Compagnie Médiévale',
        description: 'La rapière selon la Verdadera Destreza espagnole.',
      },
      twitter: {
        card: 'summary_large_image',
        images: [
          'https://compagniemedievale.github.io/compagniemedievale.ca/og-image.jpg',
        ],
        title: 'Rapière | La Compagnie Médiévale',
        description: 'La rapière selon la Verdadera Destreza espagnole.',
      },
    });
    expect(readPageContent).toHaveBeenLastCalledWith('rapiere');
  });
});
