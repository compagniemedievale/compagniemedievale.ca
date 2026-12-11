// Prépare les images fixes du référencement : les deux images sociales
// Open Graph (1200×630, JPEG) et l'icône carrée du JSON-LD, toutes servies à
// la racine de l'export.
//
//   node tools/og-image.ts
//
// L'image partagée par toutes les pages internes part d'un échange d'épée
// longue au gymnase (epee-longue-echanges.jpg), recadrée « cover » centrée :
// son sujet est central. L'accueil a la sienne, la rangée d'élèves à l'épée
// longue (entrainement-halle-bois.jpg) : une photo de groupe horizontale se
// recadre au mieux vers ses régions les plus denses, le recadrage
// « attention » de sharp. Une image déjà conforme n'est pas réécrite : le
// script est sûr à relancer.
//
// L'icône du JSON-LD (icon-512.png) est le logo carré du club, copié depuis
// docs/assets/compagniemedievale-logo.png, la même version que l'icône Apple
// de l'application. Elle n'est écrite que si elle diffère.

import { copyFile, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import sharp from 'sharp';

// Le format exigé par les messageries et les réseaux : Twitter, Slack,
// Facebook et LinkedIn affichent proprement du 1200×630 (2:1); plus large,
// Twitter rognerait; plus étroit, Facebook ajouterait des bandes.
const socialWidth = 1200;
const socialHeight = 630;
const jpegQuality = 82;

/**
 * Rend une photo du club en carte sociale 1200×630, recadrée « cover ».
 * `position` est soit un côté de sharp ('centre'), soit sa stratégie de
 * recadrage attentif (sharp.strategy.attention, une valeur numérique).
 */
async function renderSocial(file: string, position: number | string): Promise<Buffer> {
  return sharp(resolve('public/photos', file))
    .resize(socialWidth, socialHeight, { fit: 'cover', position })
    .jpeg({ quality: jpegQuality, progressive: true })
    .toBuffer();
}

/** Écrit l'image si elle diffère de celle déjà publiée. */
async function writeIfChanged(target: string, image: Buffer, name: string) {
  let unchanged = false;
  try {
    unchanged = (await readFile(target)).equals(image);
  } catch {
    // Le fichier n'existe pas encore : il sera écrit.
  }

  if (unchanged) {
    process.stdout.write(`${name} déjà conforme.\n`);
  } else {
    await writeFile(target, image);
    process.stdout.write(
      `${name} écrit (${socialWidth}×${socialHeight}, ${image.length} octets).\n`,
    );
  }
}

// Le logo carré de l'organization schema (lib/schema.ts).
const logoSource = resolve('docs/assets/compagniemedievale-logo.png');
const logoTarget = resolve('public/icon-512.png');

async function main() {
  // L'image partagée par les pages internes du site.
  await writeIfChanged(
    resolve('public/og-image.jpg'),
    await renderSocial('epee-longue-echanges.jpg', 'centre'),
    'og-image.jpg',
  );

  // L'image propre à l'accueil : la rangée d'élèves à l'entraînement.
  await writeIfChanged(
    resolve('public/og-home.jpg'),
    await renderSocial('entrainement-halle-bois.jpg', sharp.strategy.attention),
    'og-home.jpg',
  );

  let logoUnchanged = true;
  try {
    await readFile(logoTarget);
  } catch {
    logoUnchanged = false;
  }

  if (!logoUnchanged) {
    await copyFile(logoSource, logoTarget);
    process.stdout.write('icon-512.png copié depuis docs/assets.\n');
  }
}

await main();
