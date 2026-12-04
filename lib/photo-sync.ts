// Règles du rafraîchissement de la galerie du club : le rapport de
// tools/instagram-fetch.py devient le manifeste que lit lib/photos.ts. Aucune
// entrée-sortie ici — les décisions sont pures et testées —, tools/instagram-sync.ts
// ne fait que récolter et écrire les fichiers. Les règles sont expliquées au
// club dans docs/photos.md.

export type ManifestPhoto = {
  /** Identifiant stable de l'image, du format des originaux téléchargés. */
  id: string;
  /** Date de la publication d'origine, AAAA-MM-JJ. */
  date: string;
  /** Publication Instagram d'origine. */
  postUrl: string;
  /** Nom du fichier dans public/photos/. */
  file: string;
  width: number;
  height: number;
  /** Légende affichée sous la photo, jamais sur l'image. */
  caption: string;
  /** Texte alternatif en français, écrit par le club. */
  alt: string;
};

export type Manifest = {
  /** Date du dernier changement de la galerie, en UTC. */
  syncedAt: string;
  /** Compte source, pour la traçabilité. */
  source: string;
  /** Photos de la galerie, la plus récente d'abord. */
  photos: ManifestPhoto[];
};

export type FetchedImage = {
  id: string;
  kind: 'image';
  /** Copie réencodée produite par la récolte, dans le dossier temporaire. */
  file: string;
  width: number;
  height: number;
  /** Part de pixels très sombres : les plans de session sont sur fond noir. */
  darkShare: number;
  /** Part tenue par une seule couleur : les affiches sont unies. */
  modalShare: number;
  /** Part de contours nets : un plan de salle ou une planche gravée en est
   * plein, une photographie beaucoup moins. */
  edgeShare: number;
  /** Nombre de teintes distinctes : quelques dizaines pour une image
   * fabriquée, des centaines pour une photographie. */
  colours: number;
};

/** Une vidéo du compte : rien à mettre dans une galerie de photos, seulement
 * de quoi savoir que la publication existe. */
type FetchedVideo = { id: string; kind: 'video' };

/** Un média d'une publication : une image mesurée, ou une vidéo sans photo. */
type FetchedMedia = FetchedImage | FetchedVideo;

export type FetchedPost = {
  shortcode: string;
  date: string;
  /** Vide pour les publications plus anciennes que la fenêtre téléchargée. */
  caption: string;
  url: string;
  /** Les images des publications récentes portent leurs mesures ; les autres
   * ne portent rien, ce qui suffit à prouver que la publication existe. */
  media: FetchedMedia[];
};

export type FetchReport = {
  username: string;
  fetchedAt: string;
  /** Vrai quand la marche du compte est allée jusqu'au bout sans être coupée.
   * C'est ce qui autorise à conclure qu'une publication a disparu du compte :
   * une marche interrompue ne prouve rien. Instagram ne annonce pas toujours
   * le nombre de publications sans compte, donc c'est la marche elle-même qui
   * le dit, plutôt qu'une comparaison de chiffres. */
  complete: boolean;
  /** Toutes les publications parcourues, la plus récente d'abord. */
  posts: FetchedPost[];
};

/** Une image, ou une publication entière, que le club ne publie jamais. */
type Exclusion = {
  /** Identifiant d'image, du type 2025-07-28_02-57-47_UTC_7. */
  id?: string;
  /** Code de la publication (DMorHViMT50), pour écarter le lot d'un coup. */
  shortcode?: string;
  /** Pourquoi, en clair : c'est la trace de la décision. */
  reason: string;
};

export type ExclusionList = { excluded: Exclusion[] };

type SyncOptions = {
  /** Taille maximale de la galerie, en photos. */
  maxPhotos: number;
  /** Images retenues au plus par publication, pour qu'un carrousel ne
   * remplisse pas la galerie à lui seul. */
  maxPerPost: number;
};

type SkipReason = 'poster' | 'excluded' | 'extra' | 'deleted' | 'missing-file';

type Skipped = {
  id: string;
  reason: SkipReason;
  /** Détail lisible : la publication concernée, le fichier manquant. */
  detail?: string;
};

type SyncPlan = {
  manifest: Manifest;
  /** Images à copier du dossier de récolte vers public/photos/. */
  copies: { source: string; file: string }[];
  added: ManifestPhoto[];
  removed: ManifestPhoto[];
  /** Fichiers de public/photos/ à supprimer : les photos sorties de la
   * galerie ne sont plus servies du tout, une publication retirée du compte
   * ne peut pas rester en ligne à une adresse devinable. */
  deleteFiles: string[];
  skipped: Skipped[];
  videos: number;
};

// Seuils mesurés sur le corpus du compte — les chiffres sont dans
// docs/photos.md. Les plans de session et les affiches passent loin au-dessus,
// aucune des photographies déjà publiées par le club n'atteint l'un des deux.
// Une photo limite est écartée plutôt que publiée, et le journal du
// rafraîchissement la nomme : un refus se voit, une affiche aussi.
const darkShareLimit = 0.45;
const modalShareLimit = 0.3;
const edgeShareLimit = 0.3;
// Un plan de salle ou une planche gravée est fait de traits nets sur quelques
// teintes ; une photographie, même contrastée, garde des centaines de teintes.
const graphicColourLimit = 600;

/**
 * Une image du compte est-elle un graphique — plan de session, affiche, plan
 * de salle — plutôt qu'une photographie ? La galerie ne montre que la vie du
 * club : ces images-là n'y entrent pas, comme docs/photos.md les écartait déjà
 * à la main.
 */
export function isGraphic(image: FetchedImage): boolean {
  return (
    image.darkShare >= darkShareLimit ||
    image.modalShare >= modalShareLimit ||
    (image.edgeShare >= edgeShareLimit && image.colours < graphicColourLimit)
  );
}

const urlPattern = /https?:\/\/\S+/gu;
const hashtagPattern = /#\S+/gu;
const spacesPattern = /\s+/gu;

/**
 * Légende courte tirée de la publication : sa première ligne, sans adresse
 * web, mot-dièse ni emphase Markdown, coupée proprement si elle est longue.
 * Une légende de compte fait plusieurs paragraphes et finit en mots-dièse, ce
 * qui ne se lit pas sous une photo. Le club réécrit la légende dans le
 * manifeste, où le rafraîchissement la conserve ensuite.
 */
export function shortCaption(caption: string, limit = 140): string {
  const firstLine =
    caption
      .split('\n')
      .map((line) => line.trim())
      .find((line) => line.length > 0) ?? '';
  const cleaned = firstLine
    .replaceAll(urlPattern, '')
    .replaceAll(hashtagPattern, '')
    .replaceAll('*', '')
    .replaceAll(spacesPattern, ' ')
    .trim();

  if (cleaned.length <= limit) {
    return cleaned;
  }

  const cut = cleaned.slice(0, limit);
  const lastSpace = cut.lastIndexOf(' ');

  return `${cut.slice(0, lastSpace > 0 ? lastSpace : limit).trimEnd()}…`;
}

const frenchDate = new Intl.DateTimeFormat('fr-CA', {
  dateStyle: 'long',
  timeZone: 'UTC',
});

/**
 * Date d'une publication en français (« 15 juin 2026 »), en UTC : la date que
 * porte la publication, sans dérive de fuseau.
 */
export function frenchDateOf(date: string): string {
  return frenchDate.format(new Date(`${date}T00:00:00Z`));
}

/**
 * Texte alternatif de repli d'une photo rafraîchie : Instagram n'en fournit
 * aucun, et en inventer un décrirait mal l'image. Le club écrit son propre
 * texte dans le manifeste, où le rafraîchissement le conserve.
 */
export function fallbackAlt(date: string): string {
  return `Photographie du club publiée sur Instagram le ${frenchDateOf(date)}.`;
}

const suffixPattern = /^\d+$/u;
const unsafeNamePattern = /[^a-z0-9-]+/gu;

/**
 * Nom du fichier publié pour une image rafraîchie : la date et le code de la
 * publication, pour retrouver l'origine d'une photo depuis son nom. Les
 * majuscules, les soulignés et les tirets d'un code Instagram (DM3_o-esdno)
 * deviennent des tirets, pour rester en minuscules et en tirets comme le reste
 * de public/photos/ ; le numéro d'un carrousel est repris tel quel.
 */
export function fileNameFor(post: FetchedPost, image: FetchedImage): string {
  const safe = post.shortcode.toLowerCase().replaceAll(unsafeNamePattern, '-');
  const lastPart = image.id.split('_').at(-1) ?? '';
  const suffix = suffixPattern.test(lastPart) ? `-${lastPart}` : '';

  return `${post.date}-${safe}${suffix}.jpg`;
}

/** Un fichier nommé par le rafraîchissement lui-même, pas par le club. */
export function isGeneratedFile(file: string): boolean {
  return /^\d{4}-\d{2}-\d{2}-[a-z0-9-]+\.jpg$/u.test(file);
}

const shortcodePattern = /\/p\/([^/]+)\/?$/u;

/** Code de la publication d'origine, relu dans son adresse. */
function shortcodeOf(postUrl: string): string | undefined {
  return shortcodePattern.exec(postUrl)?.[1];
}

/** La publication d'une image est-elle écartée par le club, par l'image ou
 * par le lot entier ? */
function isExcluded(
  imageId: string,
  shortcode: string | undefined,
  exclusions: ExclusionList,
): boolean {
  return exclusions.excluded.some(
    (entry) =>
      entry.id === imageId || (shortcode !== undefined && entry.shortcode === shortcode),
  );
}

/**
 * Manifeste suivant : les photos des publications récentes d'abord, puis
 * celles déjà publiées et encore en ligne, jusqu'au plafond de la galerie.
 * Une publication disparue du compte, une image écartée par le club ou un
 * fichier manquant sortent de la galerie. Les légendes et les textes
 * alternatifs déjà écrits sont conservés : un rafraîchissement ne réécrit
 * jamais un texte rédigé à la main.
 */
export function buildManifest(
  report: FetchReport,
  previous: Manifest,
  exclusions: ExclusionList,
  existingFiles: ReadonlySet<string>,
  options: SyncOptions,
): SyncPlan {
  const previousById = new Map(previous.photos.map((photo) => [photo.id, photo]));
  const skipped: Skipped[] = [];
  const candidates: ManifestPhoto[] = [];
  // Où trouver chaque image neuve, pour la copier une fois le plafond connu.
  const sources = new Map<string, string>();
  let videos = 0;

  const ordered = [...report.posts].sort((left, right) =>
    right.date.localeCompare(left.date),
  );

  for (const post of ordered) {
    let taken = 0;
    // Une image déjà publiée passe avant une autre image de la même
    // publication : sans cela, le plafond par publication écarterait la
    // sélection du club au profit de cadrages voisins du même carrousel.
    const media = [...post.media].sort((left, right) => {
      const leftKnown = previousById.has(left.id) ? 0 : 1;
      const rightKnown = previousById.has(right.id) ? 0 : 1;

      return leftKnown - rightKnown;
    });
    for (const image of media) {
      if (image.kind === 'video') {
        videos += 1;
        continue;
      }
      if (isExcluded(image.id, post.shortcode, exclusions)) {
        skipped.push({ id: image.id, reason: 'excluded', detail: post.shortcode });
        continue;
      }
      if (isGraphic(image)) {
        skipped.push({ id: image.id, reason: 'poster' });
        continue;
      }
      if (taken >= options.maxPerPost) {
        skipped.push({ id: image.id, reason: 'extra', detail: post.shortcode });
        continue;
      }
      taken += 1;
      const known = previousById.get(image.id);
      candidates.push({
        id: image.id,
        date: post.date,
        postUrl: post.url,
        file: known?.file ?? fileNameFor(post, image),
        width: image.width,
        height: image.height,
        caption: known?.caption ?? shortCaption(post.caption),
        alt: known?.alt ?? fallbackAlt(post.date),
      });
      sources.set(image.id, image.file);
    }
  }

  // Les publications encore en ligne, par leur code : c'est ce qui distingue
  // une publication supprimée d'une publication simplement plus ancienne que
  // la fenêtre téléchargée. La comparaison ne vaut que si la marche est allée
  // jusqu'au bout : une marche coupée ne prouve rien et ne retire aucune photo
  // pour disparition.
  const liveShortcodes = report.complete
    ? new Set(report.posts.map((post) => post.shortcode))
    : undefined;
  const candidateIds = new Set(candidates.map((candidate) => candidate.id));
  const remains: ManifestPhoto[] = [];

  for (const photo of previous.photos) {
    const shortcode = shortcodeOf(photo.postUrl);
    if (!candidateIds.has(photo.id)) {
      if (
        liveShortcodes !== undefined &&
        shortcode !== undefined &&
        !liveShortcodes.has(shortcode)
      ) {
        skipped.push({ id: photo.id, reason: 'deleted', detail: shortcode });
        continue;
      }
      if (isExcluded(photo.id, shortcode, exclusions)) {
        skipped.push({ id: photo.id, reason: 'excluded' });
        continue;
      }
      if (!existingFiles.has(photo.file)) {
        skipped.push({ id: photo.id, reason: 'missing-file', detail: photo.file });
        continue;
      }
      remains.push(photo);
    }
  }

  const photos = [...candidates, ...remains].slice(0, options.maxPhotos);
  const keptIds = new Set(photos.map((photo) => photo.id));

  const copies: SyncPlan['copies'] = [];
  for (const photo of photos) {
    const source = sources.get(photo.id);
    // Une photo déjà publiée garde son fichier ; une photo neuve est copiée
    // depuis la récolte.
    if (source !== undefined && !previousById.has(photo.id)) {
      copies.push({ source, file: photo.file });
    }
  }

  const removed: ManifestPhoto[] = [];
  for (const photo of previous.photos) {
    if (keptIds.has(photo.id)) {
      continue;
    }
    removed.push(photo);
    skipped.push({ id: photo.id, reason: 'extra' });
  }

  // Un fichier n'est supprimé que s'il vient du rafraîchissement : ceux du
  // club (portraits, photos de pages) portent leurs propres noms. On retire
  // aussi un fichier que le manifeste ne référence plus — une récolte
  // interrompue, un manifeste remis à zéro — sinon il resterait servi sous une
  // adresse devinable alors que plus rien ne le nomme.
  const keptFiles = new Set(photos.map((photo) => photo.file));
  const deleteFiles = new Set(
    removed.map((photo) => photo.file).filter((file) => isGeneratedFile(file)),
  );
  for (const file of existingFiles) {
    if (isGeneratedFile(file) && !keptFiles.has(file)) {
      deleteFiles.add(file);
    }
  }

  // La date du manifeste ne bouge que si la galerie change : sinon chaque
  // récolte quotidienne réécrirait le fichier et ferait un commit pour rien,
  // alors que le workflow saute justement les journées sans changement.
  const unchanged = removed.length === 0 && copies.length === 0;

  return {
    manifest: {
      syncedAt: unchanged ? previous.syncedAt : report.fetchedAt,
      source: `https://www.instagram.com/${report.username}/`,
      photos,
    },
    copies,
    added: photos.filter((photo) => !previousById.has(photo.id)),
    removed,
    deleteFiles: [...deleteFiles].sort(),
    skipped,
    videos,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function requiredText(record: Record<string, unknown>, field: string): string {
  const value = record[field];
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`Champ « ${field} » manquant ou vide.`);
  }

  return value.trim();
}

function requiredSize(record: Record<string, unknown>, field: string): number {
  const value = record[field];
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    throw new Error(`Champ « ${field} » : nombre positif attendu.`);
  }

  return value;
}

/**
 * Lit le manifeste publié. Un fichier abîmé échoue ici, en nommant le champ
 * fautif, plutôt que de rendre une galerie vide ou cassée.
 */
export function parseManifest(parsed: unknown): Manifest {
  if (!isRecord(parsed) || !Array.isArray(parsed.photos)) {
    throw new Error('Le manifeste doit porter un tableau « photos ».');
  }

  return {
    syncedAt: requiredText(parsed, 'syncedAt'),
    source: requiredText(parsed, 'source'),
    photos: parsed.photos.map((entry) => {
      if (!isRecord(entry)) {
        throw new Error('Chaque photo du manifeste doit être un objet.');
      }

      return {
        id: requiredText(entry, 'id'),
        date: requiredText(entry, 'date'),
        postUrl: requiredText(entry, 'postUrl'),
        file: requiredText(entry, 'file'),
        width: requiredSize(entry, 'width'),
        height: requiredSize(entry, 'height'),
        caption: requiredText(entry, 'caption'),
        alt: requiredText(entry, 'alt'),
      };
    }),
  };
}

function optionalText(
  record: Record<string, unknown>,
  field: string,
): string | undefined {
  const value = record[field];

  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

/**
 * Lit la liste d'exclusion tenue par le club. Chaque entrée nomme une image ou
 * une publication, et dit pourquoi ; une entrée qui ne nomme rien est une
 * faute de frappe qu'il vaut mieux voir tout de suite que découvrir sur le
 * site.
 */
export function parseExclusionList(parsed: unknown): ExclusionList {
  if (!isRecord(parsed) || !Array.isArray(parsed.excluded)) {
    throw new Error("La liste d'exclusion doit porter un tableau « excluded ».");
  }

  return {
    excluded: parsed.excluded.map((entry) => {
      if (!isRecord(entry)) {
        throw new Error('Chaque exclusion doit être un objet.');
      }
      const reason = requiredText(entry, 'reason');
      const id = optionalText(entry, 'id');
      const shortcode = optionalText(entry, 'shortcode');
      if (id === undefined && shortcode === undefined) {
        throw new Error('Exclusion sans « id » ni « shortcode ».');
      }

      return { id, shortcode, reason };
    }),
  };
}

/** Manifeste d'un site qui n'a pas encore rafraîchi sa galerie. */
export const emptyManifest: Manifest = {
  syncedAt: '',
  source: '',
  photos: [],
};

function requiredCount(record: Record<string, unknown>, field: string): number {
  const value = requiredSize(record, field);
  if (!Number.isInteger(value)) {
    throw new Error(`Champ « ${field} » : entier attendu.`);
  }

  return value;
}

function requiredFlag(record: Record<string, unknown>, field: string): boolean {
  const value = record[field];
  if (typeof value !== 'boolean') {
    throw new Error(`Champ « ${field} » : booléen attendu.`);
  }

  return value;
}

function requiredShare(record: Record<string, unknown>, field: string): number {
  const value = record[field];
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 1) {
    throw new Error(`Champ « ${field} » : part entre 0 et 1 attendue.`);
  }

  return value;
}

function parseFetchedMedia(entry: unknown, post: string): FetchedMedia {
  if (!isRecord(entry)) {
    throw new Error(`Média illisible dans la publication ${post}.`);
  }
  const id = requiredText(entry, 'id');
  if (entry.kind === 'video') {
    return { id, kind: 'video' };
  }
  if (entry.kind !== 'image') {
    throw new Error(`Type de média inconnu dans la publication ${post}.`);
  }

  return {
    id,
    kind: 'image',
    file: requiredText(entry, 'file'),
    width: requiredSize(entry, 'width'),
    height: requiredSize(entry, 'height'),
    darkShare: requiredShare(entry, 'darkShare'),
    modalShare: requiredShare(entry, 'modalShare'),
    edgeShare: requiredShare(entry, 'edgeShare'),
    colours: requiredCount(entry, 'colours'),
  };
}

/**
 * Lit le rapport de tools/instagram-fetch.py. Une récolte abîmée ou tronquée
 * échoue ici, avant que ses chiffres ne deviennent le manifeste publié.
 */
export function parseFetchReport(value: unknown): FetchReport {
  if (!isRecord(value) || !Array.isArray(value.posts)) {
    throw new Error('Le rapport de récolte doit porter un tableau « posts ».');
  }

  return {
    username: requiredText(value, 'username'),
    fetchedAt: requiredText(value, 'fetchedAt'),
    complete: requiredFlag(value, 'complete'),
    posts: value.posts.map((post) => {
      if (!isRecord(post) || !Array.isArray(post.media)) {
        throw new Error('Chaque publication du rapport doit porter ses médias.');
      }
      const shortcode = requiredText(post, 'shortcode');

      return {
        shortcode,
        date: requiredText(post, 'date'),
        caption: typeof post.caption === 'string' ? post.caption : '',
        url: requiredText(post, 'url'),
        media: post.media.map((entry) => parseFetchedMedia(entry, shortcode)),
      };
    }),
  };
}
