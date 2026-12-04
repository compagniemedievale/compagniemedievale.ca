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
    title: 'Épée longue',
    body: 'La tradition allemande.',
  });
  vi.mocked(readPageSlugs).mockResolvedValue(['epee-longue']);
});

describe('content page', () => {
  it('renders the migrated title and Markdown without exposing raw HTML', async () => {
    vi.mocked(readPageContent).mockResolvedValue({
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
      title: 'Liens',
      body: '[Lien](javascript:alert%281%29)',
    });

    const html = renderToStaticMarkup(
      await ContentPage({ params: Promise.resolve({ slug: 'liens' }) }),
    );

    expect(html).not.toContain('javascript:');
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
