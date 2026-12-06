// Les liens des textes d'interface — le repli des prochaines activités —
// tissés depuis la liste officielle des canaux du club : ces textes sont du
// chrome (lib/ui-strings.ts), pas de la rédaction, et leurs adresses ne se
// recopient pas non plus. Les champs éditoriaux, eux, portent leurs liens
// en Markdown ordinaire, adresse comprise : aucune convention de marqueurs
// n'y est demandée à l'éditeur.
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
 * Remplace les deux marqueurs du repli des prochaines activités : « [page
 * Facebook du club] » par le lien de la page Facebook, « [courriel] » par
 * l'adresse du club en lien mailto — le marqueur devient le libellé visible
 * du lien. Ce repli est du chrome : seul le site écrit et lit ces marqueurs.
 */
export function fallbackLinks(text: string): string {
  return text
    .replaceAll('[page Facebook du club]', `[page Facebook du club](${facebookPageUrl})`)
    .replaceAll(
      '[courriel]',
      `[${mailtoAddress.replace('mailto:', '')}](${mailtoAddress})`,
    );
}
