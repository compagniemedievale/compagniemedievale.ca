// Coordonnées et réseaux sociaux officiels du club, partagés entre le pied
// de page et la page Contact. Une seule liste évite toute dérive entre
// emplacements et garde content/fr/contact.md intact pour Pages CMS.

export type SocialIconKind =
  | 'mail'
  | 'facebook'
  | 'facebook-group'
  | 'instagram'
  | 'youtube'
  | 'linkedin'
  | 'discord';

export type SocialLink = {
  /** Identifiant stable pour les clés React et les tests. */
  id: string;
  /** Libellé français complet (utilisé en texte visible ou en aria-label/title). */
  label: string;
  /** URL de destination (mailto: ou https://). */
  href: string;
  /** Icône SVG inline associée. */
  icon: SocialIconKind;
};

/** Les 7 canaux officiels du club (courriel + 6 réseaux), dans l'ordre du site d'origine. */
export const clubSocials: readonly SocialLink[] = [
  {
    id: 'mail',
    label: 'Courriel',
    href: 'mailto:lacompagniemedievale.mtl@gmail.com',
    icon: 'mail',
  },
  {
    id: 'facebook-page',
    label: 'Facebook – Page principale',
    href: 'https://www.facebook.com/compagniemedievale.mtl',
    icon: 'facebook',
  },
  {
    id: 'facebook-group',
    label: 'Facebook – Groupe de discussion',
    href: 'https://www.facebook.com/groups/6158472443',
    icon: 'facebook-group',
  },
  {
    id: 'instagram',
    label: 'Instagram',
    href: 'https://www.instagram.com/lacompagniemedievale/',
    icon: 'instagram',
  },
  {
    id: 'youtube',
    label: 'YouTube',
    href: 'https://www.youtube.com/channel/UC6dteyM9Sv6KoFtXzPcn3ug',
    icon: 'youtube',
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    href: 'https://www.linkedin.com/company/la-compagnie-m%C3%A9di%C3%A9vale',
    icon: 'linkedin',
  },
  {
    id: 'discord',
    label: 'Discord',
    href: 'https://discord.com/invite/xwrMmtBe',
    icon: 'discord',
  },
];

/** Les 6 réseaux sociaux (hors courriel, déjà affiché séparément dans Contact). */
export const socialChannels: readonly SocialLink[] = clubSocials.filter(
  (link) => link.icon !== 'mail',
);
