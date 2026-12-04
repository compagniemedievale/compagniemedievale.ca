import type { Metadata } from 'next';
import localFont from 'next/font/local';
import type { ReactNode } from 'react';
import { ClubSealDef } from './components/club-seal.tsx';
import './globals.css';

// Polices auto-hébergées (app/fonts) : le site exporté n'appelle aucun
// service de polices au chargement — les fichiers sont servis depuis la
// build, avec le préchargement et le CSS générés par next/font.
const fraunces = localFont({
  src: './fonts/fraunces-latin.woff2',
  weight: '300 700',
  style: 'normal',
  display: 'swap',
  variable: '--font-fraunces',
});

const inter = localFont({
  src: './fonts/inter-latin.woff2',
  weight: '400 700',
  style: 'normal',
  display: 'swap',
  variable: '--font-inter',
});

export const metadata: Metadata = {
  title: 'Compagnie médiévale — escrime ancienne à Montréal',
  description:
    "Académie d'escrime ancienne établie à Montréal depuis 1995 : épée longue, rapière et épée-bocle, des cours pour tous niveaux.",
  other: { 'build-revision': process.env.GITHUB_SHA ?? 'local' },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr" className={`${fraunces.variable} ${inter.variable}`}>
      <body>
        {/* Le sceau, gravé une fois par document pour tous les <use>. */}
        <ClubSealDef />
        {children}
      </body>
    </html>
  );
}
