// La mise en page du site — l'en-tête et le pied de page — lue d'un fichier
// éditable dans Pages CMS, content/layout.yml, avec la même discipline que
// les données du club : un texte vide, un lien vers une page inconnue, une
// liste sans entrée — le build échoue au lieu de publier une page déformée.
//
// Les colonnes de liens du pied de page et du menu restent du code
// (lib/navigation.ts) : le pied de page liste toujours toutes les pages du
// club, ce n'est pas un choix éditorial. Ce fichier ne porte que les textes
// et les liens du haut de l'en-tête.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { load as loadYaml } from 'js-yaml';

/** Un lien de la barre du haut : la page visée et son libellé. */
export type LayoutLink = {
  /** Segment d'une page du site (vide pour l'accueil). */
  slug: string;
  /** Libellé affiché dans la barre. */
  label: string;
};

/** L'en-tête : le nom du club, sa ligne de sous-titre, les liens du haut. */
type LayoutHeader = {
  name: string;
  subtitle: string;
  links: LayoutLink[];
};

/** Une planche gravée du bas de page : son auteur, son œuvre, son année. */
type LayoutPlate = {
  author: string;
  /** L'œuvre, en italique ; absente quand l'auteur n'en cite pas (Meyer). */
  work?: string;
  year: string;
};

/** Le pied de page : ses textes, hors horaires (club.yml) et colonnes (code). */
type LayoutFooter = {
  /** La ligne identité sous le nom, ex. « Montréal · Depuis 1995 ». */
  identity: string;
  /** La phrase de présentation du club. */
  tagline: string;
  /** La ligne de bas de page, droits et sources. */
  note: string;
  /** Ce qui précède la liste des planches, ex. « Planches (domaine public) : ». */
  platePrefix: string;
  /** Les planches gravées, dans l'ordre d'affichage. */
  plates: LayoutPlate[];
};

/** Le fichier de mise en page, lu et validé une fois au build. */
export type LayoutMetadata = {
  header: LayoutHeader;
  footer: LayoutFooter;
};

// Le fichier vit dans content/ comme les pages et les données du club ; il
// n'est pas un .md, donc le routeur des pages l'ignore.
const layoutPath = 'content/layout.yml';

// Les segments d'URL des pages du site, tels que les valide lib/content.ts.
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * L'adresse d'un lien du haut, ramenée au segment de la page : « ./contact »
 * devient « contact », « ./ » devient l'accueil. Un segment nu (« contact »)
 * reste accepté : c'est la même adresse, sans son préfixe.
 */
function normalizeLinkSlug(written: string, index: number): string {
  const slug = written.startsWith('./') ? written.slice(2) : written;

  if (slug !== '' && !slugPattern.test(slug)) {
    invalid(
      `needs header.links[${index}].slug to be a page address, not ${JSON.stringify(written)}.`,
    );
  }

  return slug;
}

function invalid(message: string): never {
  throw new Error(`${layoutPath} ${message}`);
}

/** Un objet décrit en YAML : une suite de champs nommés. */
function asRecord(value: unknown, where: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    invalid(`must describe ${where} as named fields (a mapping).`);
  }

  return value as Record<string, unknown>;
}

/** Une liste décrite en YAML (un tableau). */
function asList(value: unknown, where: string): unknown[] {
  if (!Array.isArray(value)) {
    invalid(`must describe ${where} as a list of entries.`);
  }

  return value;
}

/** Un texte obligatoire, non vide après rognage. */
function asText(value: unknown, where: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    invalid(`needs a non-empty ${where}.`);
  }

  return value.trim();
}

function parseHeader(value: unknown): LayoutHeader {
  const header = asRecord(value, 'header');
  const links = asList(header.links, 'header.links');

  if (links.length === 0) {
    invalid('needs at least one link in header.links.');
  }

  return {
    name: asText(header.name, 'header.name'),
    subtitle: asText(header.subtitle, 'header.subtitle'),
    links: links.map((link, index) => {
      const entry = asRecord(link, `header.links[${index}]`);
      // Le slug vide est l'accueil : un lien du haut peut y pointer. Un slug
      // absent ou réduit à des espaces, lui, ne mène nulle part.
      const slug =
        entry.slug === '' ? '' : asText(entry.slug, `header.links[${index}].slug`);

      return {
        slug: normalizeLinkSlug(slug, index),
        label: asText(entry.label, `header.links[${index}].label`),
      };
    }),
  };
}

function parseFooter(value: unknown): LayoutFooter {
  const footer = asRecord(value, 'footer');
  const plates = asList(footer.plates, 'footer.plates');

  if (plates.length === 0) {
    invalid('needs at least one plate in footer.plates.');
  }

  return {
    identity: asText(footer.identity, 'footer.identity'),
    tagline: asText(footer.tagline, 'footer.tagline'),
    note: asText(footer.note, 'footer.note'),
    platePrefix: asText(footer.platePrefix, 'footer.platePrefix'),
    plates: plates.map((plate, index) => {
      const entry = asRecord(plate, `footer.plates[${index}]`);

      // Une œuvre vidée dans le CMS vaut une planche sans titre (Meyer
      // n'en cite pas) : le champ se laisse vider sans casser le build.
      const work = typeof entry.work === 'string' ? entry.work.trim() : '';

      return {
        author: asText(entry.author, `footer.plates[${index}].author`),
        ...(work.length > 0 ? { work } : {}),
        year: asText(entry.year, `footer.plates[${index}].year`),
      };
    }),
  };
}

/** Valide le fichier de mise en page avant publication, champ par champ. */
export function parseLayoutMetadata(source: string): LayoutMetadata {
  const data: unknown = loadYaml(source);

  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    invalid('must be a mapping of named fields.');
  }

  const record = data as Record<string, unknown>;

  return {
    header: parseHeader(record.header),
    footer: parseFooter(record.footer),
  };
}

const fileCache: { source?: string; value?: LayoutMetadata } = {};

/** Le fichier de mise en page, lu au build et validé une fois. */
export function readLayoutMetadata(): LayoutMetadata {
  const source = readFileSync(resolve(process.cwd(), layoutPath), 'utf8');

  if (fileCache.source !== source) {
    fileCache.source = source;
    fileCache.value = parseLayoutMetadata(source);
  }

  return fileCache.value as LayoutMetadata;
}

/**
 * Vérifie que les liens du haut pointent vers des pages servies : un lien
 * vers une page inconnue — ou un lien répété — échoue le build au lieu de
 * publier un menu mort. L'accueil (slug vide) est servi par app/page.tsx,
 * il est toujours valide.
 */
export function layoutLinkProblems(servedSlugs: string[], links: LayoutLink[]): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();

  for (const link of links) {
    if (link.slug !== '' && !servedSlugs.includes(link.slug)) {
      problems.push(
        `the header links to « ${link.slug} », which is not a page of the site.`,
      );
    }

    if (seen.has(link.slug)) {
      problems.push(`the header links to « ${link.slug || 'the home page'} » twice.`);
    }

    seen.add(link.slug);
  }

  return problems;
}
