import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { readHomeContent } from '../lib/content.ts';
import HomePage from './page.tsx';

vi.mock('../lib/content.ts', () => ({ readHomeContent: vi.fn() }));

describe('home page', () => {
  it('renders the CMS title and Markdown without exposing raw HTML', async () => {
    vi.mocked(readHomeContent).mockResolvedValue({
      title: 'Message du club',
      body: 'Un message **éditable**.\n\n<script>alert("no")</script>',
    });

    const html = renderToStaticMarkup(await HomePage());
    expect(html).toContain('<h1>Message du club</h1>');
    expect(html).toContain('<strong>éditable</strong>');
    expect(html).not.toContain('<script>');
  });

  it('does not turn unsafe Markdown links into JavaScript URLs', async () => {
    vi.mocked(readHomeContent).mockResolvedValue({
      title: 'Liens',
      body: '[Lien](javascript:alert%281%29)',
    });

    const html = renderToStaticMarkup(await HomePage());
    expect(html).not.toContain('javascript:');
  });
});
