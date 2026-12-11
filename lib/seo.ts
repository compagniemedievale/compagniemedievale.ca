// Les métadonnées de chaque page du site, composées au build : le titre,
// la description du front matter, le lien canonique et les balises des
// réseaux sociaux (Open Graph pour Facebook, LinkedIn et les messageries ;
// Twitter pour X). Tout est écrit à partir d'une seule origine
// (lib/site-origin.ts), pour que la bascule du domaine change une ligne.
//
// Les adresses y sont absolues : un canonical, un og:image ou un og:url
// relatif est ignoré par les robots et par les messageries — la preview
// Slack d'un /photos/... sans domaine est une image cassée.

import type { Metadata } from 'next';
import { siteUrl } from './site-origin.ts';

const clubName = 'La Compagnie Médiévale';
const homeTitle = `${clubName} — arts martiaux historiques européens à Montréal`;

// Les cartes sociales, servies à la racine de l'export en 1200×630
// (générées depuis public/photos/ par tools/og-image.ts — voir ce fichier
// pour la recette du recadrage). L'accueil a la rangée d'élèves à
// l'entraînement ; les autres pages partagent l'échange d'épée longue.
const homeOgImage = {
  url: `${siteUrl('')}og-home.jpg`,
  width: 1200,
  height: 630,
  alt: "Rangée d'élèves à l'entraînement d'épée longue, dans un gymnase du club",
};

const ogImage = {
  url: `${siteUrl('')}og-image.jpg`,
  width: 1200,
  height: 630,
  alt: "Deux escrimeurs masqués en échange d'épée longue à l'entraînement du club",
};

// Les champs sociaux partagés par toutes les pages : chaque page précise son
// adresse, son titre et sa description, mais l'image, le format et le nom du
// club sont ceux du site. Les deux objets existent pour être à la fois les
// champs de la racine et la base que chaque page complète — sans eux, la
// page remplacerait la racine et perdrait son image de partage.
const sharedOpenGraph: NonNullable<Metadata['openGraph']> = {
  type: 'website',
  siteName: clubName,
  locale: 'fr_CA',
  images: [ogImage],
};

const sharedTwitter: NonNullable<Metadata['twitter']> = {
  card: 'summary_large_image',
  images: [ogImage.url],
};

/**
 * Les métadonnées racines du site, sur app/layout.tsx : l'origine des
 * adresses absolues, le titre par défaut, et les champs sociaux partagés par
 * toutes les pages. Chaque page les précise avec pageMetadata.
 */
export function rootMetadata(): Metadata {
  return {
    metadataBase: new URL(siteUrl('')),
    title: homeTitle,
    description:
      "Académie d'escrime ancienne établie à Montréal depuis 1995 : épée longue, rapière et épée-bocle, des cours pour tous niveaux.",
    openGraph: sharedOpenGraph,
    twitter: sharedTwitter,
  };
}

/**
 * Les métadonnées propres à une page : son titre (le nom du club y est
 * ajouté, sauf pour l'accueil, dont le titre est déjà le nom du club), son
 * adresse absolue et son canonical, et sa description — facultative : une
 * page sans description (créée dans le CMS sans en écrire) hérite de celle
 * du site plutôt que de n'en publier aucune. `slug` est le segment de la
 * page, '' pour l'accueil.
 */
export function pageMetadata(
  slug: string,
  title: string,
  description?: string,
): Metadata {
  const fullTitle = slug === '' ? homeTitle : `${title} | ${clubName}`;
  const described = description === undefined ? {} : { description };
  // L'accueil partage sa propre carte (la rangée d'élèves), les autres pages
  // partagent celle du site.
  const image = slug === '' ? homeOgImage : ogImage;

  return {
    title: { absolute: fullTitle },
    ...described,
    alternates: { canonical: siteUrl(slug) },
    openGraph: {
      ...sharedOpenGraph,
      images: [image],
      url: siteUrl(slug),
      title: fullTitle,
      ...described,
    },
    twitter: { ...sharedTwitter, images: [image.url], title: fullTitle, ...described },
  };
}
