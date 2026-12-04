import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      include: [
        'lib/content.ts',
        'lib/calendar.ts',
        'lib/photos.ts',
        'lib/page-photos.ts',
        'lib/navigation.ts',
        'lib/engravings.ts',
        'app/page.tsx',
        'app/[slug]/page.tsx',
      ],
      thresholds: { lines: 100, functions: 100, statements: 100, branches: 100 },
    },
  },
});
