import { describe, expect, it } from 'vitest';
import { pageMetadata, rootMetadata } from './seo.ts';

const origin = 'https://compagniemedievale.github.io';
const homeUrl = `${origin}/compagniemedievale.ca/`;
const clubName = 'La Compagnie Médiévale';
const homeTitle = `${clubName} — arts martiaux historiques européens à Montréal`;
const ogImage = {
  url: `${homeUrl}og-image.jpg`,
  width: 1200,
  height: 630,
  alt: "Deux escrimeurs masqués en échange d'épée longue à l'entraînement du club",
};

// La carte propre à l'accueil (lib/seo.ts) : la rangée d'élèves.
const homeOgImage = {
  url: `${homeUrl}og-home.jpg`,
  width: 1200,
  height: 630,
  alt: "Rangée d'élèves à l'entraînement d'épée longue, dans un gymnase du club",
};

// Les champs sociaux partagés par toutes les pages (lib/seo.ts) : chaque page
// complète ces bases, elle ne les remplace pas.
const sharedOpenGraph = {
  type: 'website',
  siteName: clubName,
  locale: 'fr_CA',
  images: [ogImage],
};

const sharedTwitter = {
  card: 'summary_large_image',
  images: [`${homeUrl}og-image.jpg`],
};

describe('root metadata', () => {
  it('anchors every absolute address at the site origin', () => {
    expect(rootMetadata().metadataBase?.toString()).toBe(homeUrl);
  });

  it('shares the Open Graph fields across pages, with a 1200×630 image', () => {
    expect(rootMetadata().openGraph).toEqual({
      type: 'website',
      siteName: clubName,
      locale: 'fr_CA',
      images: [
        {
          url: `${homeUrl}og-image.jpg`,
          width: 1200,
          height: 630,
          alt: "Deux escrimeurs masqués en échange d'épée longue à l'entraînement du club",
        },
      ],
    });
  });

  it('asks the networks for a large image card', () => {
    expect(rootMetadata().twitter).toEqual({
      card: 'summary_large_image',
      images: [`${homeUrl}og-image.jpg`],
    });
  });
});

describe('page metadata', () => {
  it('composes the title, canonical and social tags from one origin', () => {
    const metadata = pageMetadata('epee-longue', 'Épée longue', 'Tradition allemande.');

    expect(metadata.title).toEqual({ absolute: `Épée longue | ${clubName}` });
    expect(metadata.description).toBe('Tradition allemande.');
    expect(metadata.alternates?.canonical).toBe(`${homeUrl}epee-longue/`);
    expect(metadata.openGraph).toEqual({
      ...sharedOpenGraph,
      url: `${homeUrl}epee-longue/`,
      title: `Épée longue | ${clubName}`,
      description: 'Tradition allemande.',
    });
    expect(metadata.twitter).toEqual({
      ...sharedTwitter,
      title: `Épée longue | ${clubName}`,
      description: 'Tradition allemande.',
    });
  });

  it('keeps the home title as the club presentation', () => {
    expect(pageMetadata('', clubName, 'AMHE à Montréal.').title).toEqual({
      absolute: homeTitle,
    });
  });

  it('gives the home page its own card, the training row photo', () => {
    const { openGraph, twitter } = pageMetadata('', clubName, 'AMHE à Montréal.');

    expect(openGraph?.images).toEqual([homeOgImage]);
    expect(twitter?.images).toEqual([`${homeUrl}og-home.jpg`]);
  });

  it('leaves the description unset when the page has none, inheriting the site one', () => {
    const metadata = pageMetadata('contact', 'Contact');

    expect(metadata.description).toBeUndefined();
    expect(metadata.openGraph).toEqual({
      ...sharedOpenGraph,
      url: `${homeUrl}contact/`,
      title: `Contact | ${clubName}`,
    });
    expect(metadata.twitter).toEqual({
      ...sharedTwitter,
      title: `Contact | ${clubName}`,
    });
  });
});
