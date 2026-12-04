// Galerie du club : photos publiques tirées du compte Instagram
// @lacompagniemedievale et téléchargées dans public/photos/ (jamais liées à
// chaud). La galerie n'est plus figée dans ce fichier : elle vient du manifeste
// public/photos/manifest.json, que tools/instagram-sync.ts rafraîchit depuis le
// compte. L'inventaire, les règles de sélection et la marche à suivre pour
// écarter une publication vivent dans docs/photos.md.

import manifest from '../public/photos/manifest.json' with { type: 'json' };
import type { Manifest } from './photo-sync.ts';

/**
 * Une photo telle que la page la rend. Le manifeste porte plus de champs
 * (identifiant d'origine, publication) qui servent au rafraîchissement et à la
 * traçabilité, pas au rendu.
 */
export type Photo = {
  /**
   * Nom du fichier dans public/photos/.
   */
  file: string;
  width: number;
  height: number;
  /**
   * Texte alternatif en français, obligatoire : Instagram ne fournit
   * aucun alt, il est écrit ici.
   */
  alt: string;
  /**
   * Légende affichée sous la photo, dans la carte, jamais sur l'image.
   */
  caption: string;
};

// Base path des GitHub Pages, en phase avec next.config.ts et
// tools/verify-export.ts. Les aperçus de PR la surchargent par variable
// d'environnement ; elle est lue à l'appel, pas à l'import, pour que les
// tests comme les builds voient la valeur du moment.
const defaultBasePath = '/compagniemedievale.ca';

/**
 * URL servie d'une photo du dossier public/, préfixée du base path du build.
 */
export function photoSrc(file: string): string {
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? defaultBasePath;
  return `${basePath}/photos/${file}`;
}

// Le manifeste lu sur le disque. Le typage vient du fichier lui-même
// (`resolveJsonModule`) pour les valeurs, et du type partagé pour la forme : un
// manifeste abîmé à la main ne compile pas, au lieu de rendre une galerie vide
// sans rien dire.
const gallery: Manifest = manifest;

/**
 * Galerie de la page d'accueil : les photos du manifeste, de la plus récente à
 * la plus ancienne. Elles montrent la vie du club (pratiques, démonstrations
 * publiques), sans visage nettement identifiable ni mineur identifiable, et
 * jamais un plan de session ni une affiche : ces règles de sélection sont
 * appliquées à chaque rafraîchissement et détaillées dans docs/photos.md.
 */
export const homeGallery: Photo[] = gallery.photos.map((photo) => ({
  file: photo.file,
  width: photo.width,
  height: photo.height,
  alt: photo.alt,
  caption: photo.caption,
}));
