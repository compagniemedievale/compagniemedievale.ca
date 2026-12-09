import { readdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import matter from 'gray-matter';

/**
 * Une carte d'une page : son intertitre, puis son contenu en Markdown libre.
 * Les quelques pages spéciales portent en plus un champ dédié dans leur propre
 * entrée Pages CMS : `href` rend l'intertitre cliquable sur Cours & Sources
 * (« En apprendre plus → ») ; `session` compose les horaires et les lieux
 * depuis content/club.yml sur Horaires & Tarifs ; `venues` et `socials`
 * (ou `kind: venues | socials | text` via les blocs Pages CMS) composent la
 * liste des lieux et les réseaux sociaux sur Contact.
 */
export type PageCard = {
  heading: string;
  /** Rend l'intertitre cliquable et ajoute « En apprendre plus → ». */
  href?: string;
  /** Affiche les réseaux sociaux du club à la place du contenu. */
  socials?: boolean;
  /** Compose la carte depuis la session du club : `standard` ou `ete`. */
  session?: 'standard' | 'ete';
  /** Compose la carte depuis la liste des lieux du club. */
  venues?: boolean;
  /** Texte au-dessus de la liste des lieux d'une carte `venues`. */
  intro?: string;
  /** Texte en-dessous de la liste des lieux d'une carte `venues`. */
  outro?: string;
  /** Le corps Markdown de la carte (ou les tarifs d'une carte `session`). */
  text?: string;
};

/**
 * Un membre de l'équipe : son portrait et sa biographie ne sont plus recopiés
 * comme une suite « ## nom, image, texte » dans le Markdown, où une seule ligne
 * mal placée cassait la carte.
 */
export type Instructor = {
  name: string;
  /** Chemin publié du portrait, sous /photos/. */
  portrait: string;
  /**
   * Texte de remplacement du portrait (accessibilité, image bloquée). Il n'est
   * pas demandé à l'éditeur : un portrait est nommé par l'intertitre au-dessus,
   * donc le nom du membre sert de description tant qu'aucune n'est écrite.
   */
  alt: string;
  /** Crédit photo affiché sous le portrait (facultatif). */
  credit?: string;
  /** Biographie en Markdown (liens, gras, plusieurs paragraphes). */
  bio: string;
};

/**
 * Les structures répétitives d'une page, sorties du corps Markdown : le corps
 * garde la prose d'introduction, les cartes et les portraits viennent du front
 * matter, et le rendu les recompose dans l'ordre.
 */
type PageStructures = {
  /** Les cartes de la page, dans l'ordre d'affichage. */
  sections: PageCard[];
  /** Les membres de l'équipe, une carte chacun. */
  instructors: Instructor[];
};

export type PageContent = {
  title: string;
  /**
   * La description SEO de la page, une à deux phrases écrites dans Pages
   * CMS : elle sert de description dans les métadonnées et d'aperçu sous le
   * titre dans les résultats de recherche. Facultative pour garder une page
   * CMS sans description publiée — le champ y est offert, et la description
   * de l'accueil la remplace.
   */
  description?: string;
  body: string;
} & PageStructures;

// French is the source language and lives at the plain path; optional English
// translations would live in content/en/<slug>.md, paired by the same slug.
const contentDir = 'content';
const extension = '.md';

// The home page is rendered at the site root by app/page.tsx; every other
// Markdown file in content becomes its own route, /<slug>/.
const homeSlug = 'home';

// Route slugs stay URL-safe so a typo in a filename cannot reach the router.
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// A structured link is composed by this module rather than filtered by
// react-markdown at render time, so the build refuses an unsafe protocol up
// front instead of trusting a `javascript:` URL written in front matter.
const safeUrlPattern = /^(?:https?:\/\/|mailto:|tel:|\/|\.{1,2}\/)/;

// A card's text is rendered as Markdown inside the card, so it must not bring
// its own card structure: a level-1 or level-2 heading would split the card in
// two. Level-3 subheadings inside a card (the Contact hours) stay allowed.
const cardBreakingHeadingPattern = /^#{1,2}\s/m;

// `react-markdown` renders with `skipHtml`, so a tag written in front matter
// would silently disappear from the page instead of showing.
const rawHtmlPattern = /<\/?[A-Za-z][^>]*>/;

// Refuse unsafe protocols inside Markdown links written in a card, matching
// the URL check applied to `href`.
const unsafeMarkdownLinkPattern = /\]\(\s*(?:javascript|vbscript|data):/i;

// A label is spliced into `![alt](portrait)`, so a bracket in an instructor's
// name would close the alt text early and break the image Markdown.
const bracketPattern = /[[\]]/;

function contentPath(slug: string): string {
  return `${contentDir}/${slug}${extension}`;
}

function invalid(slug: string, message: string): never {
  throw new Error(`${contentPath(slug)} ${message}`);
}

/** Un objet décrit en front matter : une suite de champs nommés. */
function asRecord(value: unknown, slug: string, where: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    invalid(slug, `must describe ${where} as named fields (a mapping).`);
  }

  return value as Record<string, unknown>;
}

/** Une liste décrite en front matter (un tableau YAML). */
function asList(value: unknown, slug: string, where: string): unknown[] {
  if (!Array.isArray(value)) {
    invalid(slug, `must describe ${where} as a list of entries.`);
  }

  return value;
}

/** Un texte obligatoire, non vide après rognage. */
function asText(value: unknown, slug: string, where: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    invalid(slug, `needs a non-empty ${where}.`);
  }

  return value.trim();
}

/** Une destination sûre : https, mailto, tel, ou un chemin du site. */
function asUrl(value: unknown, slug: string, where: string): string {
  const url = asText(value, slug, where);

  if (!safeUrlPattern.test(url)) {
    invalid(
      slug,
      `needs ${where} to be a safe link (https, mailto, tel or a site path), not ${JSON.stringify(url)}.`,
    );
  }

  return url;
}

/** Un texte tenu sur une seule ligne : un intertitre, un nom. */
function asInlineText(value: unknown, slug: string, where: string): string {
  const text = asText(value, slug, where);

  if (text.includes('\n')) {
    invalid(slug, `must keep ${where} on a single line.`);
  }

  return text;
}

/** Un indicateur strictement booléen, pour une carte. */
function asBoolean(value: unknown, slug: string, where: string): boolean {
  if (typeof value !== 'boolean') {
    invalid(slug, `needs ${where} to be true or false.`);
  }

  return value;
}

/** Un nom d'instructeur, sans crochets qui casseraient la composition Markdown. */
function asLabel(value: unknown, slug: string, where: string): string {
  const label = asInlineText(value, slug, where);

  if (bracketPattern.test(label)) {
    invalid(slug, `must not put brackets inside ${where}.`);
  }

  return label;
}

/**
 * Un texte Markdown rendu dans une carte : il peut porter du gras, des liens,
 * des listes et des sous-titres `### `, mais ni intertitre de carte (`#`/`##`),
 * ni balise HTML brute, ni lien au protocole dangereux.
 */
function asCardMarkdown(value: unknown, slug: string, where: string): string {
  const text = asText(value, slug, where);

  if (cardBreakingHeadingPattern.test(text)) {
    invalid(slug, `must not put a level-1 or level-2 heading inside ${where}.`);
  }

  if (rawHtmlPattern.test(text)) {
    invalid(slug, `must not put raw HTML inside ${where}; use Markdown instead.`);
  }

  if (unsafeMarkdownLinkPattern.test(text)) {
    invalid(slug, `must not put an unsafe link protocol inside ${where}.`);
  }

  return text;
}

/** Un champ facultatif : absent ou vide vaut absent, sinon validé. */
function optional<T>(value: unknown, validate: (value: unknown) => T): T | undefined {
  return value === undefined || value === null ? undefined : validate(value);
}

/**
 * Discriminant écrit par les blocs Pages CMS de la page Contact (`blockKey: kind`).
 */
function parseCardKind(
  value: unknown,
  slug: string,
  where: string,
): 'text' | 'venues' | 'socials' {
  const kind = asText(value, slug, `${where}.kind`);

  if (kind !== 'text' && kind !== 'venues' && kind !== 'socials') {
    invalid(slug, `needs ${where}.kind to be text, venues or socials.`);
  }

  return kind;
}

function parseCard(value: unknown, slug: string, index: number): PageCard {
  const where = `sections[${index}]`;
  const card = asRecord(value, slug, where);
  const heading = asInlineText(card.heading, slug, `${where}.heading`);
  const href = optional(card.href, (v) => asUrl(v, slug, `${where}.href`));
  const kind = optional(card.kind, (v) => parseCardKind(v, slug, where));
  const socialsFlag = optional(card.socials, (v) =>
    asBoolean(v, slug, `${where}.socials`),
  );
  const venuesFlag = optional(card.venues, (v) => asBoolean(v, slug, `${where}.venues`));
  const session = optional(card.session, (v) => {
    const text = asText(v, slug, `${where}.session`);

    if (text !== 'standard' && text !== 'ete') {
      invalid(slug, `needs ${where}.session to be standard or ete.`);
    }

    return text;
  });

  if (
    kind !== undefined &&
    (socialsFlag !== undefined || venuesFlag !== undefined || session !== undefined)
  ) {
    invalid(
      slug,
      `must not combine ${where}.kind with socials, venues or session flags.`,
    );
  }

  const isSocials = kind === 'socials' || socialsFlag === true;
  const isVenues = kind === 'venues' || venuesFlag === true;
  const intro = optional(card.intro, (v) => asCardMarkdown(v, slug, `${where}.intro`));
  const outro = optional(card.outro, (v) => asCardMarkdown(v, slug, `${where}.outro`));

  if (!isVenues && (intro !== undefined || outro !== undefined)) {
    invalid(slug, `may only give ${where} an intro or an outro on a venues card.`);
  }

  if (isSocials && (isVenues || session !== undefined)) {
    invalid(
      slug,
      `must not combine ${where} as a socials card with a session or venues flag.`,
    );
  }

  if (session !== undefined && isVenues) {
    invalid(slug, `must not give ${where} both a session and a venues flag.`);
  }

  if (isSocials) {
    if (card.text !== undefined) {
      invalid(slug, `must not give ${where} content when it is a socials card.`);
    }

    return { heading, socials: true };
  }

  if (isVenues) {
    if (card.text !== undefined) {
      invalid(slug, `must not give ${where} content when it is a venues card.`);
    }

    return {
      heading,
      venues: true,
      ...(intro === undefined ? {} : { intro }),
      ...(outro === undefined ? {} : { outro }),
    };
  }

  // Une carte de session se compose depuis les données du club : son texte
  // facultatif (les tarifs) s'insère entre les créneaux et les lieux. Une
  // session sans texte reste valide, la carte tient déjà par ses créneaux.
  if (session !== undefined) {
    const text = optional(card.text, (v) => asCardMarkdown(v, slug, `${where}.text`));

    return {
      heading,
      session,
      ...(text === undefined ? {} : { text }),
      ...(href === undefined ? {} : { href }),
    };
  }

  return {
    heading,
    text: asCardMarkdown(card.text, slug, `${where}.text`),
    ...(href === undefined ? {} : { href }),
  };
}

function parseInstructor(value: unknown, slug: string, index: number): Instructor {
  const where = `instructors[${index}]`;
  const entry = asRecord(value, slug, where);
  const portrait = asText(entry.portrait, slug, `${where}.portrait`);
  const credit = optional(entry.credit, (v) => asInlineText(v, slug, `${where}.credit`));
  const name = asLabel(entry.name, slug, `${where}.name`);

  // The renderer reserves a portrait's space by reading the published file; a
  // shape it cannot resolve would give the image no size and the page would jump
  // as it loads.
  if (!portrait.startsWith('/photos/')) {
    invalid(slug, `must point ${where}.portrait at a club photo under /photos/.`);
  }

  // `alt` n'est plus demandé à l'éditeur : un portrait est nommé par son
  // intertitre, donc le nom du membre décrit l'image tant qu'aucune description
  // n'est écrite. Les descriptions déjà rédigées sont gardées telles quelles.
  const alt = optional(entry.alt, (v) => asInlineText(v, slug, `${where}.alt`)) ?? name;

  return {
    name,
    alt,
    portrait,
    bio: asCardMarkdown(entry.bio, slug, `${where}.bio`),
    ...(credit === undefined ? {} : { credit }),
  };
}

function parsePageStructures(data: Record<string, unknown>, slug: string) {
  const sections = (data.sections ? asList(data.sections, slug, 'sections') : []).map(
    (entry, index) => parseCard(entry, slug, index),
  );
  const instructors = (
    data.instructors ? asList(data.instructors, slug, 'instructors') : []
  ).map((entry, index) => parseInstructor(entry, slug, index));

  // A page is either a set of cards or a list of people: the card layouts
  // (split, grid) mean nothing for the team list, so declaring both would
  // silently drop one of the two.
  if (sections.length > 0 && instructors.length > 0) {
    invalid(slug, 'must not declare both sections and instructors.');
  }

  return { sections, instructors };
}

/**
 * Validates one Markdown page before publication. A missing or empty title
 * fails the build instead of publishing a blank page, and so does an empty
 * page: with no Markdown body, a structured list has to hold the content (the
 * team page is written entirely in `instructors`). Malformed structured data
 * fails the same way, field by field.
 */
export function parsePageContent(source: string, slug: string): PageContent {
  const parsed = matter(source);
  const data: unknown = parsed.data;

  if (
    typeof data !== 'object' ||
    data === null ||
    !('title' in data) ||
    typeof data.title !== 'string' ||
    !data.title.trim()
  ) {
    invalid(slug, 'must have a non-empty title in YAML front matter.');
  }

  const record = data as Record<string, unknown>;
  const { sections, instructors } = parsePageStructures(record, slug);
  // Une description sur une seule ligne, telle quelle : les balises META
  // n'acceptent pas les sauts de ligne, et un saut y est le symptôme d'un
  // collage venu du corps de la page.
  const description = optional(record.description, (v) =>
    asInlineText(v, slug, 'description'),
  );
  const body = parsed.content.trim();

  if (!body && sections.length === 0 && instructors.length === 0) {
    invalid(slug, 'must have a non-empty Markdown body.');
  }

  // On a page whose cards live in `sections`, the body holds the introduction
  // only: an `## ` left behind there would be dropped from the page instead of
  // failing loudly, which is exactly the half-state this change removes.
  if (sections.length > 0 && /^##\s/m.test(body)) {
    invalid(slug, 'must keep the body prose-only when it declares sections.');
  }

  return {
    title: (record.title as string).trim(),
    ...(description === undefined ? {} : { description }),
    body,
    sections,
    instructors,
  };
}

export async function readPageContent(slug: string): Promise<PageContent> {
  if (!slugPattern.test(slug)) {
    throw new Error(`Unsupported content slug: ${slug}`);
  }

  const source = await readFile(resolve(process.cwd(), contentPath(slug)), 'utf8');

  return parsePageContent(source, slug);
}

/**
 * Every page served at /<slug>/, in stable order. The home page is excluded
 * because app/page.tsx already renders it at the site root.
 */
export async function readPageSlugs(): Promise<string[]> {
  const entries = await readdir(resolve(process.cwd(), contentDir));

  return entries
    .filter((name) => name.endsWith(extension) && name !== `${homeSlug}${extension}`)
    .map((name) => name.slice(0, -extension.length))
    .sort();
}

export function parseHomeContent(source: string): PageContent {
  return parsePageContent(source, homeSlug);
}

export async function readHomeContent(): Promise<PageContent> {
  return readPageContent(homeSlug);
}
