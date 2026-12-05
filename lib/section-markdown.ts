// Recompose le Markdown d'une carte ou d'un portrait déclaré en front matter.
// Le rendu garde donc le même pipeline react-markdown : mêmes cartes, mêmes
// liens filtrés, mêmes photos. La structure déplace la source de vérité,
// jamais l'apparence.

import type { Instructor, PageCard, PageContent } from './content.ts';

/**
 * Le Markdown d'une carte : son intertitre de niveau 2, puis son contenu. Un
 * `href` transforme l'intertitre en lien (« ## [Épée longue](../epee-longue/) »),
 * que le routeur affiche en appel « En apprendre plus ».
 */
export function cardMarkdown(card: PageCard): string {
  const heading =
    card.href === undefined ? card.heading : `[${card.heading}](${card.href})`;

  if (card.text === undefined) {
    return `## ${heading}`;
  }

  return `## ${heading}\n\n${card.text}`;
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
