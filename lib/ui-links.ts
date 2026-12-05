// Deux liens récurrents des textes d'interface, où l'URL n'est pas de la
// rédaction : le profil Instagram du club dans l'intro de la galerie, la
// page Facebook et le courriel dans le repli des prochaines activités.
// L'éditeur écrit le texte et place un marqueur — [son compte Instagram],
// [page Facebook du club], [courriel] — et le site tisse le lien réel sur
// ces mots-là : une coquille de texte ne casse plus l'adresse, et l'adresse
// ne se recopie plus dans trois fichiers.
//
// Ces adresses sont celles de lib/socials.ts, la liste officielle des
// canaux du club : elles ne sont pas définies une seconde fois ici.

import { clubSocials, type SocialLink } from './socials.ts';
import { uiStrings } from './ui-strings.ts';

/**
 * Le canal officiel du club portant cet identifiant, ou une erreur de build :
 * les textes d'interface référencent les canaux par identifiant stable,
 * jamais par une adresse recopiée. Une erreur ici signifie que la liste des
 * canaux (lib/socials.ts) a perdu une entrée que l'interface cite encore.
 */
export function socialChannel(id: string): SocialLink {
  const channel = clubSocials.find((link) => link.id === id);

  if (channel === undefined) {
    throw new Error(`lib/socials.ts is missing the social channel « ${id} ».`);
  }

  return channel;
}

const instagramUrl = socialChannel('instagram').href;
const facebookPageUrl = socialChannel('facebook-page').href;
const mailtoAddress = socialChannel('mail').href;

/** Un segment de texte inline : du texte plein, ou un lien tressé. */
export type InlineSegment = { text: string } | { link: { label: string; href: string } };

/**
 * Découpe un texte portant des liens Markdown inline — « [libellé](adresse) »
 * — en segments : texte plein et liens, dans l'ordre. Le composant d'appel
 * tisse les <a> dans son propre paragraphe : le balisage de la page ne
 * change pas quand le texte devient éditable.
 */
export function inlineSegments(text: string): InlineSegment[] {
  const pattern = /\[([^\]]+)\]\(([^)\s]+)\)/gu;
  const segments: InlineSegment[] = [];
  let cursor = 0;

  for (const match of text.matchAll(pattern)) {
    const index = match.index;

    if (index > cursor) {
      segments.push({ text: text.slice(cursor, index) });
    }

    segments.push({ link: { label: match[1], href: match[2] } });
    cursor = index + match[0].length;
  }

  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor) });
  }

  return segments;
}

/**
 * Le title du lien d'un lieu de pratique vers Google Maps, avec l'adresse
 * du lieu à la place de « {address} ». Le libellé vit dans
 * lib/ui-strings.ts avec le reste de l'interface.
 */
export function venueMapsTitle(address: string): string {
  return uiStrings.venueMapsTitle.replace('{address}', address);
}

/**
 * Remplace « [son compte Instagram] » par le lien vers le profil du club.
 * Le marqueur n'apparaît nulle part d'autre : une occurrence du mot sans
 * crochets reste du texte plein.
 */
export function instagramLink(text: string): string {
  return text.replaceAll(
    '[son compte Instagram]',
    `[son compte Instagram](${instagramUrl})`,
  );
}

/**
 * Remplace les deux marqueurs du repli des prochaines activités : « [page
 * Facebook du club] » par le lien de la page Facebook, « [courriel] » par
 * l'adresse du club en lien mailto — le marqueur devient le libellé visible
 * du lien, pour l'Instagram comme pour la page Facebook.
 */
export function fallbackLinks(text: string): string {
  return text
    .replaceAll('[page Facebook du club]', `[page Facebook du club](${facebookPageUrl})`)
    .replaceAll(
      '[courriel]',
      `[${mailtoAddress.replace('mailto:', '')}](${mailtoAddress})`,
    );
}
