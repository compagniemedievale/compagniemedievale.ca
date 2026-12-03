import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'Compagnie médiévale — test CMS',
  description: 'Test de publication de Pages CMS vers un site Next.js statique.',
  other: { 'build-revision': process.env.GITHUB_SHA ?? 'local' },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
