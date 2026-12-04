// Découpe un corps Markdown aux intertitres de niveau 2 (## ) afin que les
// pages riches (disciplines, équipement, équipe, horaires, contact) puissent
// s'afficher en grille multi-colonnes sur grand écran sans modifier le
// Markdown géré dans Pages CMS.

export type MarkdownSections = {
  /** Texte précédant le premier intertitre ## (vide si la page commence par ##). */
  intro: string;
  /** Blocs autonomes, chacun débutant par sa ligne « ## … ». */
  sections: string[];
};

const h2Pattern = /^##\s+/;
const h2LinkPattern = /^##\s+\[([^\]]+)\]\(([^)\s]+)\)\s*$/;
const fencePattern = /^(`{3,}|~{3,})/;

export type SectionHeadingLink = {
  label: string;
  href: string;
};

/**
 * Extrait le lien d'une section dont l'intertitre de niveau 2 est lui-même
 * un lien Markdown (ex. « ## [Épée longue](../epee-longue/) »), afin
 * d'afficher un appel à l'action explicite en pied de carte. Ne retient que
 * les URL relatives ou HTTPS sûres.
 */
export function sectionHeadingLink(section: string): SectionHeadingLink | undefined {
  const firstLine = section.split(/\r?\n/, 1)[0] ?? '';
  const match = h2LinkPattern.exec(firstLine);
  if (!match) {
    return undefined;
  }

  const label = match[1]?.trim() ?? '';
  const href = match[2]?.trim() ?? '';
  const safeHref =
    href.startsWith('../') ||
    href.startsWith('./') ||
    href.startsWith('/') ||
    href.startsWith('https://');

  if (!label || !safeHref) {
    return undefined;
  }

  return { label, href };
}

/**
 * Sépare un document Markdown en une introduction facultative suivie de ses
 * sections `## `, en ignorant les `## ` situés dans un bloc de code clôturé
 * ainsi que les sections vides (un intertitre seul, sans aucun contenu).
 */
export function splitMarkdownSections(body: string): MarkdownSections {
  const introLines: string[] = [];
  const sections: string[][] = [];
  let inFence = false;

  for (const line of body.split(/\r?\n/)) {
    if (fencePattern.test(line)) {
      inFence = !inFence;
    }

    if (!inFence && h2Pattern.test(line)) {
      sections.push([line]);
    } else if (sections.length === 0) {
      introLines.push(line);
    } else {
      sections.at(-1)?.push(line);
    }
  }

  return {
    intro: introLines.join('\n').trim(),
    sections: sections
      .filter((lines) => lines.slice(1).join('\n').trim().length > 0)
      .map((lines) => lines.join('\n').trim()),
  };
}
