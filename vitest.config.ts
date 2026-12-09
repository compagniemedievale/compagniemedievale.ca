import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      include: [
        'lib/content.ts',
        'lib/home-content.ts',
        'lib/layout-metadata.ts',
        'lib/markdown-links.ts',
        'lib/calendar.ts',
        'lib/photos.ts',
        'lib/page-photos.ts',
        'lib/navigation.ts',
        'lib/engravings.ts',
        'lib/ics.ts',
        'lib/events.ts',
        'lib/events-sync.ts',
        'lib/ui-strings.ts',
        'lib/ui-links.ts',
        'lib/disciplines.ts',
        'lib/seo.ts',
        'lib/site-origin.ts',
        'lib/schema.ts',
        'app/page.tsx',
        'app/[slug]/page.tsx',
        'app/sitemap.ts',
        'app/robots.ts',
        'app/components/events-summary.tsx',
        'app/components/markdown-body.tsx',
        'app/components/pages/*.tsx',
      ],
      thresholds: { lines: 100, functions: 100, statements: 100, branches: 100 },
    },
  },
});
