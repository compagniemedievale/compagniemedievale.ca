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
const fencePattern = /^(`{3,}|~{3,})/;

/**
 * Sépare un document Markdown en une introduction facultative suivie de ses
 * sections `## `, en ignorant les `## ` situés dans un bloc de code clôturé.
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
    sections: sections.map((lines) => lines.join('\n').trim()),
  };
}
