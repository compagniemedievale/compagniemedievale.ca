// Les photos publiées : leurs dimensions, et leur conformité à la chaîne du club.
//
// **Dimensions.** Chaque image du site porte `width`/`height` pour que la page ne
// saute pas pendant le chargement. Ces valeurs venaient d'une table écrite à la
// main dans lib/page-photos.ts, tenue en phase avec docs/photo-placement.md ; un
// portrait téléversé depuis Pages CMS arrive sans que personne n'ait touché au
// code, donc la mesure est lue dans le fichier — un seul chemin pour les photos
// migrées comme pour les téléversements.
//
// **Chaîne du club.** docs/photos.md fixe la recette des photos publiées : côté
// long ≤ 1400 px, métadonnées EXIF retirées, JPEG progressif. La récolte
// Instagram l'applique déjà (tools/instagram-fetch.py) ; `normalizationReason`
// la relit ici, et tools/photo-normalize.ts réécrit dans l'export un fichier qui
// n'y satisfait pas — un appareil photo produit couramment 4000 px, daté et
// géolocalisé.
//
// La lecture est synchrone et sans dépendance : le rendu d'une page est
// synchrone, et les octets d'en-tête suffisent.
//
// Seuls les JPEG sont lus : c'est le format de tout le corpus du club, et la
// bibliothèque média de Pages CMS n'en accepte pas d'autre (voir .pages.yml).
// Un en-tête illisible ne rend aucune dimension au lieu d'en inventer une.

import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export type ImageSize = { width: number; height: number };

/**
 * Le côté long d'une photo publiée. La récolte Instagram
 * (tools/instagram-fetch.py) et tools/photo-normalize.ts ramènent l'une et
 * l'autre à ce plafond.
 */
export const maxPhotoDimension = 1400;

// Une photo du site vit dans public/photos/ et son contenu la nomme
// `/photos/<fichier>` : un portrait téléversé depuis Pages CMS atterrit dans ce
// même dossier, à côté des photos publiées.
const photosDir = 'public/photos';
const photosAddress = '/photos/';
const jpegExtensionPattern = /\.jpe?g$/iu;

// Les marqueurs de début de trame (SOFn) portent la hauteur et la largeur.
const frameMarkers = new Set([
  0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf,
]);
// Les trames progressives : le club publie ses JPEG en progressif.
const progressiveMarkers = new Set([0xc2, 0xc6, 0xca, 0xce]);
const startOfScan = 0xda;
const endOfImage = 0xd9;
const startOfImage = 0xd8;
const app1Marker = 0xe1;
const exifSignature = [0x45, 0x78, 0x69, 0x66];
// Les orientations EXIF qui tournent la photo d'un quart de tour : l'image
// servie échange alors sa largeur et sa hauteur. tools/photo-normalize.ts cuit
// l'orientation dans les pixels avant d'écrire le fichier, donc les attributs
// doivent décrire cette image tournée.
const swappedOrientations = new Set([5, 6, 7, 8]);
const orientationTag = 0x0112;
const shortType = 3;

function readBigEndian16(bytes: Uint8Array, at: number): number {
  return (bytes[at] << 8) | bytes[at + 1];
}

/** Un segment JPEG : son marqueur, et où commencent et finissent ses données. */
type Segment = { marker: number; start: number; end: number };

/**
 * Les segments d'un JPEG, dans l'ordre du fichier, jusqu'aux données
 * compressées. Un en-tête illisible (un autre format, un fichier tronqué)
 * arrête l'énumération au lieu de décrire une image qui n'existe pas.
 */
function* jpegSegments(bytes: Uint8Array): Generator<Segment> {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== startOfImage) {
    return;
  }

  let at = 2;

  while (at + 4 <= bytes.length) {
    // Un marqueur commence par un ou plusieurs octets de remplissage 0xFF.
    if (bytes[at] !== 0xff) {
      return;
    }

    while (bytes[at] === 0xff) {
      at += 1;
    }

    const marker = bytes[at];

    // Les données compressées ou la fin du fichier : plus aucun segment.
    if (marker === startOfScan || marker === endOfImage) {
      return;
    }

    const length = readBigEndian16(bytes, at + 1);

    // Une longueur qui sort du fichier décrit un en-tête abîmé, pas une image.
    if (length < 2 || at + 1 + length > bytes.length) {
      return;
    }

    // `at` porte le marqueur, puis sa longueur sur deux octets : les données du
    // segment commencent à `at + 3`.
    yield { marker, start: at + 3, end: at + 1 + length };
    at += 1 + length;
  }
}

/**
 * L'orientation EXIF déclarée dans un segment APP1, ou `undefined`. L'en-tête
 * « Exif\0\0 » est suivi d'un TIFF : ordre des octets, magie 42, adresse de la
 * première IFD, puis les entrées de cette IFD.
 */
function exifOrientation(bytes: Uint8Array, segment: Segment): number | undefined {
  const tiff = segment.start + 6;

  if (
    segment.end - tiff < 8 ||
    !exifSignature.every((byte, index) => bytes[segment.start + index] === byte)
  ) {
    return undefined;
  }

  const littleEndian = bytes[tiff] === 0x49 && bytes[tiff + 1] === 0x49;

  if (!littleEndian && !(bytes[tiff] === 0x4d && bytes[tiff + 1] === 0x4d)) {
    return undefined;
  }

  const read16 = (at: number): number =>
    littleEndian ? bytes[at] | (bytes[at + 1] << 8) : readBigEndian16(bytes, at);
  const read32 = (at: number): number =>
    littleEndian
      ? (bytes[at] |
          (bytes[at + 1] << 8) |
          (bytes[at + 2] << 16) |
          (bytes[at + 3] << 24)) >>>
        0
      : ((bytes[at] << 24) |
          (bytes[at + 1] << 16) |
          (bytes[at + 2] << 8) |
          bytes[at + 3]) >>>
        0;

  if (read16(tiff + 2) !== 42) {
    return undefined;
  }

  const directory = tiff + read32(tiff + 4);

  if (directory + 2 > segment.end) {
    return undefined;
  }

  const entries = read16(directory);

  for (let index = 0; index < entries; index += 1) {
    const entry = directory + 2 + index * 12;

    if (entry + 12 > segment.end) {
      return undefined;
    }

    if (read16(entry) === orientationTag && read16(entry + 2) === shortType) {
      const value = read16(entry + 8);

      return value >= 1 && value <= 8 ? value : undefined;
    }
  }

  return undefined;
}

/** Une trame JPEG : ses dimensions et le marqueur qui les annonçait. */
type JpegFrame = { size: ImageSize; marker: number };

/**
 * La première trame d'un JPEG, ou `undefined` quand l'en-tête est illisible. Les
 * dimensions sont celles de l'image servie, orientation EXIF comprise.
 */
function jpegFrame(bytes: Uint8Array): JpegFrame | undefined {
  let orientation: number | undefined;

  for (const segment of jpegSegments(bytes)) {
    if (segment.marker === app1Marker) {
      orientation ??= exifOrientation(bytes, segment);
    }

    if (frameMarkers.has(segment.marker)) {
      // La précision sur un octet, puis la hauteur et la largeur (16 bits
      // chacune), dans l'ordre du format JPEG.
      const height = readBigEndian16(bytes, segment.start + 1);
      const width = readBigEndian16(bytes, segment.start + 3);
      const swapped = orientation !== undefined && swappedOrientations.has(orientation);

      return {
        marker: segment.marker,
        size: swapped ? { width: height, height: width } : { width, height },
      };
    }
  }

  return undefined;
}

/**
 * Les dimensions intrinsèques d'un JPEG, ou `undefined` quand l'en-tête n'est pas
 * reconnu. L'appelant omet alors les attributs plutôt que de déclarer une taille
 * fausse.
 */
function jpegDimensions(bytes: Uint8Array): ImageSize | undefined {
  return jpegFrame(bytes)?.size;
}

/**
 * La taille servie d'une photo : son côté long ramené à 1400 px au plus, jamais
 * agrandi. Le redimensionnement garde les proportions, donc la hauteur suit la
 * même échelle que la largeur — la règle que tools/photo-normalize.ts applique
 * au fichier, pour que les attributs et l'image coïncident même si l'envoi
 * arrive encore en pleine résolution.
 */
function servedSize(size: ImageSize): ImageSize {
  const longEdge = Math.max(size.width, size.height);

  if (longEdge <= maxPhotoDimension) {
    return size;
  }

  const scale = maxPhotoDimension / longEdge;

  return {
    width: Math.max(1, Math.round(size.width * scale)),
    height: Math.max(1, Math.round(size.height * scale)),
  };
}

/**
 * Pourquoi cette photo n'est pas passée par la chaîne du club, en clair, ou
 * `undefined` quand elle l'est. Un fichier au mauvais format est décrit comme
 * tel plutôt que réécrit à l'aveugle.
 */
export function normalizationReason(bytes: Uint8Array): string | undefined {
  const frame = jpegFrame(bytes);

  if (frame === undefined) {
    return 'the header is not a readable JPEG image';
  }

  const longEdge = Math.max(frame.size.width, frame.size.height);

  if (longEdge > maxPhotoDimension) {
    return `its long edge is ${longEdge} px, past the club's ${maxPhotoDimension} px cap`;
  }

  for (const segment of jpegSegments(bytes)) {
    if (
      segment.marker === app1Marker &&
      exifSignature.every((byte, index) => bytes[segment.start + index] === byte)
    ) {
      return 'it still carries EXIF metadata (date, camera, sometimes GPS)';
    }
  }

  return progressiveMarkers.has(frame.marker) ? undefined : 'the JPEG is not progressive';
}

/** Une photo du dossier : son nom relatif, son adresse de contenu, ses octets. */
export type PublishedPhoto = { file: string; path: string; bytes: Uint8Array };

/**
 * Les photos d'un dossier, récursivement, sous leur adresse de contenu. Le
 * dossier par défaut est celui des photos du club ; tools/photo-normalize.ts
 * lit `out/photos`, l'export que GitHub Pages sert.
 */
export function publishedPhotos(root: string = photosDir): PublishedPhoto[] {
  const directory = resolve(process.cwd(), root);

  return (
    readdirSync(directory, { recursive: true })
      // Sans encodage explicite, un nom peut revenir en octets : le site ne nomme
      // que des chemins, donc tout le reste est écarté plutôt que deviné.
      .filter((file): file is string => typeof file === 'string')
      .filter((file) => jpegExtensionPattern.test(file))
      .map((file) => ({
        file,
        path: `${photosAddress}${file}`,
        bytes: readFileSync(resolve(directory, file)),
      }))
  );
}

// Les dimensions des photos publiées, lues une fois par processus : une page
// peut les demander pour chaque image qu'elle rend.
let publishedSizes: Map<string, ImageSize> | undefined;

/**
 * Les dimensions servies d'une photo publiée, ou `undefined` pour une image que
 * le site ne sert pas depuis public/photos/ — une adresse externe, un document.
 * L'appelant omet alors les attributs plutôt que de déclarer une taille fausse ;
 * le contrôle de l'export nomme, lui, un fichier absent.
 */
export function publishedPhotoSize(src: string): ImageSize | undefined {
  publishedSizes ??= new Map(
    publishedPhotos().flatMap((photo) => {
      const dimensions = jpegDimensions(photo.bytes);

      return dimensions === undefined
        ? []
        : [[photo.path, servedSize(dimensions)] as const];
    }),
  );

  return publishedSizes.get(src);
}
