// Les données structurées du club, en JSON-LD : l'Organization schema.org
// que portait l'ancien site WordPress (avec le logo), enrichie des profils
// sociaux officiels. Google comprend le JSON-LD partout dans le document ;
// l'objet est sérialisé ici, sans secret ni détail de membre.

import { siteUrl } from './site-origin.ts';

/**
 * Le JSON-LD de l'organisation, en chaîne prête à l'inscrire dans une balise
 * `<script type="application/ld+json">`. Le logo est le PNG carré du club
 * (docs/assets/compagniemedievale-logo.png, copié en public/icon-512.png) ;
 * les adresses sont absolues pour que le validateur de Google les résolve.
 */
export function organizationSchema(): string {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'La Compagnie Médiévale',
    alternateName: 'Compagnie médiévale',
    url: siteUrl(''),
    logo: `${siteUrl('')}icon-512.png`,
    description:
      "Académie d'escrime ancienne établie à Montréal depuis 1995 : épée longue, rapière et épée-bocle, des cours pour tous niveaux.",
    foundingDate: '1995',
    email: 'mailto:lacompagniemedievale.mtl@gmail.com',
    // Les profils publics du club (les groupes de discussion ne sont pas des
    // profils) : c'est ce qui rattache les pages du site à la base de
    // connaissances de l'organisation.
    sameAs: [
      'https://www.facebook.com/compagniemedievale.mtl',
      'https://www.instagram.com/lacompagniemedievale/',
      'https://www.youtube.com/channel/UC6dteyM9Sv6KoFtXzPcn3ug',
      'https://www.linkedin.com/company/la-compagnie-m%C3%A9di%C3%A9vale',
    ],
  });
}
