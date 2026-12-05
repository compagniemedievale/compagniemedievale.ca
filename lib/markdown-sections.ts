// Découpe un corps Markdown sans front-matter `sections` aux intertitres de
// niveau 2 (## ) pour le repli des pages purement Markdown (et la vérification
// de l'export).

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
