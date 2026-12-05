import { readdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import matter from 'gray-matter';

/**
 * Une entrée d'une liste de liens, décrite en front matter au lieu d'être
 * recopiée comme une puce Markdown. Les champs recomposent la ligne d'origine
 * dans cet ordre : `title` en gras au-dessus, `prefix` avant les liens, les
 * liens, `note` entre parenthèses, puis `description` après un deux-points.
 *
 * `text` porte la ligne entière, verbatim, pour les rares entrées dont les
 * liens sont imbriqués dans la phrase (« Livre papier ([ici](…) ou [là](…)) ») :
 * mieux vaut garder la phrase intacte que la déformer en champs.
 */
export type LinkItem = {
  /** Ligne en gras au-dessus du lien (sources présentées en paragraphes). */
  title?: string;
  /** Texte avant les liens, ex. « Blackfencer » ou « Courriel ». */
  prefix?: string;
  /** Libellé du lien ; sans `url`, c'est un simple texte. */
  label?: string;
  /** Destination du lien porté par `label`. */
  url?: string;
  /** Destinations sans libellé commun, affichées à la suite du `prefix`. */
  links?: { label: string; url: string }[];
  /**
   * Ce qui sépare les `links`. Les espaces comptent (« , » et « , » rendent
   * des lignes différentes), donc la valeur est gardée telle quelle ; seule
   * une valeur vide est refusée.
   */
  separator?: string;
  /** Entoure les `links` de parenthèses, comme « Blackfencer ([UE](…)…) ». */
  grouped?: boolean;
  /** Précision entre parenthèses, ex. « (USA) ». Markdown en ligne. */
  note?: string;
  /** Précision après deux-points, ex. « : Wikipedia, mais moins fourni ». */
  description?: string;
  /** La ligne entière, verbatim, quand les champs ne la décrivent pas. */
  text?: string;
};

/** Un bloc de carte : un paragraphe de prose, ou une liste de liens. */
export type CardBlock =
  | { text: string; items?: undefined }
  | { items: LinkItem[]; text?: undefined };

/**
 * Une carte d'une page : son intertitre, puis son contenu. Une carte porte
 * soit `text` (du Markdown gardé tel quel), soit `blocks` (des liens
 * structurés). `href` rend l'intertitre cliquable et ajoute l'appel « En
 * apprendre plus » ; `socials` affiche les réseaux du club ; `session` et
 * `venues` composent la carte depuis les données du club (content/fr/club.yml)
 * au lieu d'un contenu recopié : horaires d'une session, liste des lieux.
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
  /** `paragraph` sépare les entrées par une ligne vide au lieu de puces. */
  layout?: 'bullet' | 'paragraph';
  /** Le corps Markdown de la carte, gardé verbatim (prose, horaires, etc.). */
  text?: string;
  /** Les blocs de liens structurés, dans l'ordre d'affichage. */
  blocks?: CardBlock[];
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
  body: string;
} & PageStructures;

// French is the source language; optional translations would live in
// content/en/<slug>.md, paired by the same slug.
const contentDir = 'content/fr';
const extension = '.md';

// The home page is rendered at the site root by app/page.tsx; every other
// Markdown file in content/fr becomes its own route, /<slug>/.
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

// A label is spliced into `[label](url)`, so a bracket in it would end the link
// early and leak the rest of the label as a stray URL.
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

/**
 * Un texte gardé tel quel : non vide, mais sans rognage. Les espaces d'un
 * séparateur comptent (« , » et « , » ne rendent pas la même ligne), donc les
 * rogner changerait le rendu de la page.
 */
function asRawText(value: unknown, slug: string, where: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    invalid(slug, `needs a non-empty ${where}.`);
  }

  return value;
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

/** Un texte tenu sur une seule ligne : un intertitre, un libellé. */
function asInlineText(value: unknown, slug: string, where: string): string {
  const text = asText(value, slug, where);

  if (text.includes('\n')) {
    invalid(slug, `must keep ${where} on a single line.`);
  }

  return text;
}

/** Un indicateur strictement booléen, pour une carte ou une entrée. */
function asBoolean(value: unknown, slug: string, where: string): boolean {
  if (typeof value !== 'boolean') {
    invalid(slug, `needs ${where} to be true or false.`);
  }

  return value;
}

/** Un libellé de lien, sans crochets qui casseraient la composition Markdown. */
function asLabel(value: unknown, slug: string, where: string): string {
  const label = asInlineText(value, slug, where);

  if (bracketPattern.test(label)) {
    invalid(slug, `must not put brackets inside ${where}.`);
  }

  return label;
}

/**
 * Un texte Markdown rendu dans une carte : il peut porter du gras, des liens,
 * des listes, mais ni intertitre de carte ni balise HTML brute.
 */
function asCardMarkdown(value: unknown, slug: string, where: string): string {
  const text = asText(value, slug, where);

  if (cardBreakingHeadingPattern.test(text)) {
    invalid(slug, `must not put a level-1 or level-2 heading inside ${where}.`);
  }

  if (rawHtmlPattern.test(text)) {
    invalid(slug, `must not put raw HTML inside ${where}; use Markdown instead.`);
  }

  return text;
}

/** Une précision ponctuant une entrée, en Markdown mais sur une seule ligne. */
function asInlineMarkdown(value: unknown, slug: string, where: string): string {
  const text = asCardMarkdown(value, slug, where);

  if (text.includes('\n')) {
    invalid(slug, `must keep ${where} on a single line.`);
  }

  return text;
}

/** Un champ facultatif : absent ou vide vaut absent, sinon validé. */
function optional<T>(value: unknown, validate: (value: unknown) => T): T | undefined {
  return value === undefined || value === null ? undefined : validate(value);
}

function parseLinkItem(value: unknown, slug: string, where: string): LinkItem {
  const item = asRecord(value, slug, where);
  const title = optional(item.title, (v) => asInlineMarkdown(v, slug, `${where}.title`));
  const prefix = optional(item.prefix, (v) =>
    asInlineMarkdown(v, slug, `${where}.prefix`),
  );
  const label = optional(item.label, (v) => asLabel(v, slug, `${where}.label`));
  const url = optional(item.url, (v) => asUrl(v, slug, `${where}.url`));
  const note = optional(item.note, (v) => asInlineMarkdown(v, slug, `${where}.note`));
  const description = optional(item.description, (v) =>
    asInlineMarkdown(v, slug, `${where}.description`),
  );
  const text = optional(item.text, (v) => asCardMarkdown(v, slug, `${where}.text`));
  const separator = optional(item.separator, (v) =>
    asRawText(v, slug, `${where}.separator`),
  );
  const grouped = optional(item.grouped, (v) => asBoolean(v, slug, `${where}.grouped`));
  const links = optional(item.links, (v) => {
    const entries = asList(v, slug, `${where}.links`);

    if (entries.length === 0) {
      invalid(slug, `needs at least one link in ${where}.links.`);
    }

    return entries.map((link, index) => {
      const entry = asRecord(link, slug, `${where}.links[${index}]`);

      return {
        label: asLabel(entry.label, slug, `${where}.links[${index}].label`),
        url: asUrl(entry.url, slug, `${where}.links[${index}].url`),
      };
    });
  });

  // Two ways to carry the same destinations would silently drop one of them.
  if (links !== undefined && (url !== undefined || label !== undefined)) {
    invalid(slug, `must not give ${where} both a label and a links list.`);
  }

  // `text` is the whole line; other fields next to it would render twice.
  if (
    text !== undefined &&
    (label !== undefined || links !== undefined || title !== undefined)
  ) {
    invalid(slug, `must not give ${where} both a text and a label or links.`);
  }

  // With nothing renderable, the entry would show as an empty bullet.
  if (text === undefined && label === undefined && links === undefined) {
    invalid(slug, `needs ${where} to carry a label, a links list or a text.`);
  }

  return {
    ...(title === undefined ? {} : { title }),
    ...(prefix === undefined ? {} : { prefix }),
    ...(label === undefined ? {} : { label }),
    ...(url === undefined ? {} : { url }),
    ...(links === undefined ? {} : { links }),
    ...(separator === undefined ? {} : { separator }),
    ...(grouped === undefined ? {} : { grouped }),
    ...(note === undefined ? {} : { note }),
    ...(description === undefined ? {} : { description }),
    ...(text === undefined ? {} : { text }),
  };
}

function parseCardBlock(value: unknown, slug: string, where: string): CardBlock {
  const block = asRecord(value, slug, where);

  if (block.items !== undefined) {
    if (block.text !== undefined) {
      invalid(slug, `must not give ${where} both a text and an items list.`);
    }

    const items = asList(block.items, slug, `${where}.items`);

    if (items.length === 0) {
      invalid(slug, `needs at least one link in ${where}.items.`);
    }

    return {
      items: items.map((item, index) =>
        parseLinkItem(item, slug, `${where}.items[${index}]`),
      ),
    };
  }

  if (block.text === undefined) {
    invalid(slug, `needs ${where} to hold either a text or an items list.`);
  }

  return { text: asCardMarkdown(block.text, slug, `${where}.text`) };
}

function parseCard(value: unknown, slug: string, index: number): PageCard {
  const where = `sections[${index}]`;
  const card = asRecord(value, slug, where);
  const heading = asInlineText(card.heading, slug, `${where}.heading`);
  const href = optional(card.href, (v) => asUrl(v, slug, `${where}.href`));
  const layout = card.layout;

  if (layout !== undefined && layout !== 'bullet' && layout !== 'paragraph') {
    invalid(slug, `needs ${where}.layout to be bullet or paragraph.`);
  }

  if (card.socials === true) {
    if (card.blocks !== undefined || card.text !== undefined) {
      invalid(slug, `must not give ${where} content when it is a socials card.`);
    }

    return { heading, socials: true };
  }

  if (card.socials !== undefined && card.socials !== false) {
    invalid(slug, `needs ${where}.socials to be true or false.`);
  }

  // Une carte de session se compose depuis les données du club : ses blocs
  // n'ajoutent que les tarifs, tout le reste (horaires, lieux) vient du
  // fichier de données — un texte libre à côté y serait recopié pour rien.
  const session = optional(card.session, (v) => {
    const text = asText(v, slug, `${where}.session`);

    if (text !== 'standard' && text !== 'ete') {
      invalid(slug, `needs ${where}.session to be standard or ete.`);
    }

    return text;
  });
  const venues = optional(card.venues, (v) => asBoolean(v, slug, `${where}.venues`));
  const intro = optional(card.intro, (v) => asCardMarkdown(v, slug, `${where}.intro`));
  const outro = optional(card.outro, (v) => asCardMarkdown(v, slug, `${where}.outro`));

  if (card.venues !== true && (intro !== undefined || outro !== undefined)) {
    invalid(slug, `may only give ${where} an intro or an outro on a venues card.`);
  }

  if (session !== undefined && venues !== undefined) {
    invalid(slug, `must not give ${where} both a session and a venues flag.`);
  }

  if (session !== undefined && card.text !== undefined) {
    invalid(
      slug,
      `must not give ${where} a text when it is a session card; the schedule comes from the club data.`,
    );
  }

  if (card.venues === true) {
    if (card.blocks !== undefined || card.text !== undefined) {
      invalid(slug, `must not give ${where} content when it is a venues card.`);
    }

    return {
      heading,
      venues: true,
      ...(intro === undefined ? {} : { intro }),
      ...(outro === undefined ? {} : { outro }),
    };
  }

  // Une carte de session se compose depuis les données du club : ses blocs
  // n'ajoutent que les tarifs, tout le reste (horaires, lieux) vient du
  // fichier de données — et une session sans blocs est valide, la carte
  // tient déjà debout par ses créneaux.
  if (session !== undefined) {
    const blocks =
      card.blocks === undefined
        ? []
        : asList(card.blocks, slug, `${where}.blocks`).map((block, blockIndex) =>
            parseCardBlock(block, slug, `${where}.blocks[${blockIndex}]`),
          );

    return {
      heading,
      blocks,
      session,
      ...(href === undefined ? {} : { href }),
      ...(layout === undefined ? {} : { layout }),
    };
  }

  if (card.blocks !== undefined) {
    if (card.text !== undefined) {
      invalid(slug, `must not give ${where} both a text and a blocks list.`);
    }

    const blocks = asList(card.blocks, slug, `${where}.blocks`);

    if (blocks.length === 0) {
      invalid(slug, `needs at least one block in ${where}.blocks.`);
    }

    return {
      heading,
      blocks: blocks.map((block, blockIndex) =>
        parseCardBlock(block, slug, `${where}.blocks[${blockIndex}]`),
      ),
      ...(href === undefined ? {} : { href }),
      ...(layout === undefined ? {} : { layout }),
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

  return { title: (record.title as string).trim(), body, sections, instructors };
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
