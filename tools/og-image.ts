// Prépare les images fixes du référencement : l'image sociale Open Graph
// (1200×630, JPEG) et l'icône carrée du JSON-LD, toutes deux servies à la
// racine de l'export.
//
//   node tools/og-image.ts
//
// L'image sociale part d'une photo publique du club, recadrée « cover »
// centrée : epee-longue-echanges.jpg (1440×810) garde son sujet central.
// Le fichier est réécrit dans public/, donc servi à la racine de l'export —
// l'URL absolue de la balise og:image pointe là, sans base path de PR.
// Une image déjà conforme n'est pas réécrite : le script est sûr à relancer.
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

// La photo choisie : un échange d'épée longue au gymnase, la pratique même du
// club, plus expressive qu'un logo sur fond blanc pour un partage de page.
const sourcePhoto = 'epee-longue-echanges.jpg';

// Le logo carré de l'organization schema (lib/schema.ts).
const logoSource = resolve('docs/assets/compagniemedievale-logo.png');
const logoTarget = resolve('public/icon-512.png');

async function main() {
  const social = await sharp(resolve('public/photos', sourcePhoto))
    .resize(socialWidth, socialHeight, { fit: 'cover', position: 'centre' })
    .jpeg({ quality: jpegQuality, progressive: true })
    .toBuffer();

  const socialTarget = resolve('public/og-image.jpg');
  let socialUnchanged = false;
  try {
    socialUnchanged = (await readFile(socialTarget)).equals(social);
  } catch {
    // Le fichier n'existe pas encore : il sera écrit.
  }

  if (socialUnchanged) {
    process.stdout.write('og-image.jpg déjà conforme.\n');
  } else {
    await writeFile(socialTarget, social);
    process.stdout.write(
      `og-image.jpg écrit (${socialWidth}×${socialHeight}, ${social.length} octets).\n`,
    );
  }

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
