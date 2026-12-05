// Ramène les photos de l'export à la chaîne de publication du club.
//
// docs/photos.md fixe la recette : côté long ≤ 1400 px, métadonnées EXIF
// retirées, JPEG progressif. La récolte Instagram l'applique déjà
// (tools/instagram-fetch.py) ; un portrait téléversé depuis Pages CMS, lui,
// arrive tel que le téléphone l'a produit — plusieurs milliers de pixels, daté,
// parfois géolocalisé.
//
//   node tools/photo-normalize.ts             # réécrit out/photos (défaut)
//   node tools/photo-normalize.ts public/photos
//   node tools/photo-normalize.ts --check     # échoue si une photo n'est pas prête
//
// Le script travaille sur l'export, après `next build` : c'est ce dossier que
// GitHub Pages sert. Le fichier du dépôt reste celui que l'éditeur a envoyé,
// donc rejouer l'export ne touche jamais son envoi, et une photo déjà conforme
// n'est pas rouverte — le script est sûr à relancer, et un export inchangé ne
// bouge pas.
//
// Un fichier que sharp n'arrive pas à lire (un PNG renommé .jpg) fait échouer le
// build : mieux vaut une erreur visible qu'une image cassée en ligne.

import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import sharp from 'sharp';
import {
  maxPhotoDimension,
  normalizationReason,
  publishedPhotos,
} from '../lib/photo-size.ts';

// La qualité de réencodage, la même que tools/instagram-fetch.py : assez haute
// pour une photo d'écran, assez basse pour alléger nettement un cliché de
// téléphone.
const jpegQuality = 82;

const args = process.argv.slice(2);
const check = args.includes('--check');
const root = args.find((arg) => !arg.startsWith('--')) ?? 'out/photos';

const photos = publishedPhotos(root);
const pending = photos.filter((photo) => normalizationReason(photo.bytes) !== undefined);

if (check && pending.length > 0) {
  for (const photo of pending) {
    process.stdout.write(`${photo.path} : ${normalizationReason(photo.bytes)}\n`);
  }

  throw new Error(
    `${pending.length} photo(s) dans ${root} ne suivent pas la chaîne du club (voir docs/photos.md).`,
  );
}

await Promise.all(
  pending.map(async (photo) => {
    // `rotate()` sans argument cuit l'orientation EXIF dans les pixels ; un
    // réencodage sharp repart ensuite d'une image sans date, sans GPS et sans
    // crédit résiduel. `withoutEnlargement` n'agrandit jamais un petit fichier.
    const normalized = await sharp(photo.bytes)
      .rotate()
      .resize({
        width: maxPhotoDimension,
        height: maxPhotoDimension,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .jpeg({ quality: jpegQuality, progressive: true })
      .toBuffer();

    writeFileSync(resolve(process.cwd(), root, photo.file), normalized);
    process.stdout.write(
      `${photo.path} normalisée (${normalizationReason(photo.bytes)}).\n`,
    );
  }),
);

process.stdout.write(
  `${photos.length} photo(s) dans ${root}, ${pending.length} remise(s) dans la chaîne du club.\n`,
);
