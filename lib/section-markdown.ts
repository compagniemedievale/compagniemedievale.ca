// Recompose le Markdown d'une carte structurée, exactement comme le club
// l'écrivait à la main avant la migration. Le rendu garde donc le même
// pipeline react-markdown : mêmes cartes, mêmes liens filtrés, mêmes photos.
// La structure déplace la source de vérité, jamais l'apparence.

import type {
  CardBlock,
  Instructor,
  LinkItem,
  PageCard,
  PageContent,
} from './content.ts';

/**
 * Les liens d'une entrée, joints par son séparateur (« / », « , » ou « ou »).
 * `grouped` les entoure de parenthèses, comme la puce d'origine
 * « Blackfencer ([UE](…), [Canada](…)) ».
 */
function linksLine(links: { label: string; url: string }[], item: LinkItem): string {
  const line = links
    .map((link) => `[${link.label}](${link.url})`)
    .join(item.separator ?? ' / ');

  return item.grouped === true ? `(${line})` : line;
}

/** Le lien porté par l'entrée : ses `links`, son `url`, ou son libellé nu. */
function itemLink(item: LinkItem): string {
  if (item.links !== undefined) {
    return linksLine(item.links, item);
  }

  if (item.url !== undefined) {
    return `[${item.label}](${item.url})`;
  }

  // Le validateur exige un libellé ou une liste de liens : sans l'un des deux,
  // l'entrée fait échouer le build. Le repli n'existe que pour le type, et une
  // entrée réduite à son titre n'a pas de ligne à elle.
  return item.label ?? '';
}

/**
 * Une entrée d'une liste à puces. `text` porte les rares entrées dont les
 * liens sont imbriqués dans la phrase ou qui citent un tarif ; sinon les
 * champs se recomposent dans l'ordre de la puce d'origine.
 */
function bulletItem(item: LinkItem): string {
  if (item.text !== undefined) {
    return item.text;
  }

  const prefix = item.prefix === undefined ? '' : `${item.prefix} `;
  const note = item.note === undefined ? '' : ` (${item.note})`;
  const description = item.description === undefined ? '' : ` : ${item.description}`;

  return `${prefix}${itemLink(item)}${note}${description}`;
}

/**
 * Une entrée d'une liste en paragraphes (les sources de l'épée longue) : son
 * titre en gras, puis ses liens, chacun sur sa propre ligne.
 */
function paragraphItem(item: LinkItem): string {
  const content = item.text ?? itemLink(item);

  return item.title === undefined ? content : `**${item.title}**\n\n${content}`;
}

/** Un bloc : son texte verbatim, ou ses entrées selon la présentation. */
function blockMarkdown(block: CardBlock, layout: PageCard['layout']): string {
  if (block.text !== undefined) {
    return block.text;
  }

  const paragraph = layout === 'paragraph';

  return block.items
    .map((item) => (paragraph ? paragraphItem(item) : `- ${bulletItem(item)}`))
    .join(paragraph ? '\n\n' : '\n');
}

/**
 * Le Markdown d'une carte : son intertitre de niveau 2, puis son contenu. Un
 * `href` transforme l'intertitre en lien (« ## [Épée longue](../epee-longue/) »),
 * que le routeur affiche en appel « En apprendre plus ».
 */
export function cardMarkdown(card: PageCard): string {
  const heading =
    card.href === undefined ? card.heading : `[${card.heading}](${card.href})`;

  if (card.text !== undefined) {
    return `## ${heading}\n\n${card.text}`;
  }

  if (card.blocks === undefined) {
    return `## ${heading}`;
  }

  return `## ${heading}\n\n${card.blocks
    .map((block) => blockMarkdown(block, card.layout))
    .join('\n\n')}`;
}

/**
 * Le Markdown d'un membre de l'équipe : son nom en intertitre, puis son
 * portrait — crédité par le titre Markdown quand il y en a un.
 */
export function instructorMarkdown(instructor: Instructor): string {
  const credit = instructor.credit === undefined ? '' : ` "${instructor.credit}"`;

  return `## ${instructor.name}\n\n![${instructor.alt}](${instructor.portrait}${credit})\n\n${instructor.bio}`;
}

/**
 * Le Markdown que le routeur rend : la prose d'introduction, puis les cartes
 * structurées et les portraits, dans l'ordre. Les cartes de réseaux sociaux en
 * sont exclues : le routeur y dessine le widget du club, pas du Markdown, et un
 * intertitre seul serait écarté par le découpage des sections vides.
 */
export function pageMarkdown(content: PageContent): string {
  return [
    content.body,
    ...content.sections
      .filter((section) => section.socials !== true)
      .map((card) => cardMarkdown(card)),
    ...content.instructors.map((instructor) => instructorMarkdown(instructor)),
  ]
    .filter((part) => part.length > 0)
    .join('\n\n');
}

/** Les cartes de réseaux sociaux de la page, rendues à part. */
export function socialsCards(content: PageContent): PageCard[] {
  return content.sections.filter((section) => section.socials === true);
}
