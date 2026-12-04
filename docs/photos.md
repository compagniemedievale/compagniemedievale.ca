# Photos du club — inventaire et règles de sélection

Le site doit montrer la vie réelle du club, pas seulement des planches de
traités. Les photographies proviennent du compte Instagram public du club,
@lacompagniemedievale — le compte du club lui-même, publié par le club : les
reprendre sur le site du club n'est pas une reprise par un tiers. Elles sont
**téléchargées** dans `public/photos/`, jamais liées à chaud (pas de requête
vers Instagram au chargement d'une page).

- Compte source : <https://www.instagram.com/lacompagniemedievale/> (52
  publications, 84 fichiers photo, relevés du 2026-12-04)
- Sélection : 15 photos retenues, ~2,9 Mo au total, redimensionnées à 1400 px
  de côté maximal, recompressées, **métadonnées EXIF supprimées** (une
  réoptimisation PIL repart de zéro, sans date, GPS ou crédits résiduels).
- Les textes alternatifs et légendes sont écrits ici : Instagram n'en fournit
  aucun.
- Le plan de placement page par page vit dans [`docs/photo-placement.md`](photo-placement.md).

## Règles de sélection

1. **Aucun mineur identifiable.** Deux photos de la démonstration du
   2025-07-28 sont exclues pour cette raison (`_UTC_7` : enfant nettement
   identifiable derrière la clôture ; `_UTC_2` : possible mineur au bord du
   cadre). Exclusion sans exception.
2. **Visages identifiables évités.** Priorité aux prises d'action masquées et
   aux plans larges ; quelques arrière-plans flous restent, aucun gros plan
   sur un visage.
3. **La pratique, pas les affiches.** Les nombreux « Plan de session »
   publiés sur Instagram sont des graphiques — calqués de texte — qui
   n'entrent pas dans les galeries photo ; le calendrier de la page
   d'accueil rend ce service.
4. **Un trait du club par photo** : le gymnase, le parc Père-Marquette, la
   neige, le drapeau en démonstration, le matériel.

## Galerie de l'accueil — `lib/photos.ts` (`homeGallery`)

Dix photos, servies par `photoSrc()` avec le base path du build.

| Fichier                             | Date       | Publication d'origine                    |
| ----------------------------------- | ---------- | ---------------------------------------- |
| epee-longue-affrontement.jpg        | 2024-09-02 | https://www.instagram.com/p/C_ZdF3usD_X/ |
| epee-longue-echanges.jpg            | 2023-04-15 | https://www.instagram.com/p/CrElDkiLrPp/ |
| gymnase-complete.jpg                | 2022-10-11 | https://www.instagram.com/p/Cjk7POFMQxG/ |
| pratique-parc.jpg                   | 2022-07-03 | https://www.instagram.com/p/Cfjiva6MqMY/ |
| demonstration-epee-bocle-ciel.jpg   | 2025-07-28 | https://www.instagram.com/p/DMorHViMT50/ |
| demonstration-epee-longue-garde.jpg | 2025-07-28 | https://www.instagram.com/p/DMorHViMT50/ |
| rapiere-liaison.jpg                 | 2025-08-03 | https://www.instagram.com/p/DM3_o-esdno/ |
| rapiere-gardes.jpg                  | 2025-08-03 | https://www.instagram.com/p/DM3_o-esdno/ |
| epee-longue-neige.jpg               | 2020-02-27 | https://www.instagram.com/p/B9FO3-2HQ57/ |
| entrainement-halle-bois.jpg         | 2019-09-15 | https://www.instagram.com/p/B2csapOA9t9/ |

## Banque pour les autres pages — `public/photos/`

| Fichier                       | Date       | Publication d'origine                    | Usage prévu                             |
| ----------------------------- | ---------- | ---------------------------------------- | --------------------------------------- |
| epee-longue-garde-gymnase.jpg | 2024-06-18 | https://www.instagram.com/p/C8X-X7Gs9y2/ | épée longue                             |
| rapiere-affrontement.jpg      | 2025-08-03 | https://www.instagram.com/p/DM3_o-esdno/ | rapière                                 |
| epee-bocle-drapeau.jpg        | 2025-07-28 | https://www.instagram.com/p/DMorHViMT50/ | épée bocle                              |
| sources-meyer-dussack.jpg     | 2024-08-22 | https://www.instagram.com/p/C-848kHTGfo/ | sources / autres armes (Meyer, dussack) |
| equipement-collectif.jpg      | 2022-07-10 | https://www.instagram.com/p/Cf2ExB3OPcb/ | conseils d'équipement                   |

## Portraits des instructeurs — `public/photos/`

Ces sept-là ne viennent pas d'Instagram mais du site WordPress du club (voir
l'inventaire de la migration de contenu). Téléchargés depuis `wp-content/uploads`
et repassés par la même chaîne que le reste : 1400 px de côté maximal,
recompressés, **EXIF supprimés**. Cinq portaient un crédit photo dans leurs
métadonnées, conservé ci-dessous et affiché sous la photo sur la page.

| Fichier                                   | Source WordPress (`wp-content/uploads/`)                            | Crédit                        |
| ----------------------------------------- | ------------------------------------------------------------------- | ----------------------------- |
| portrait-philippe-mandeville-gauthier.jpg | 2022/02/50234363_10161531133645413_8677441213466411008_n-edited.jpg | —                             |
| portrait-jerome-vigeant.jpg               | 2024/11/cm-45.jpg                                                   | Sophie Baillargeon-Laporte    |
| portrait-jordi-creus-arnau.jpg            | 2024/11/cm-46.jpg                                                   | Sophie Baillargeon-Laporte    |
| portrait-jeremi-cyr.jpg                   | 2024/11/cm-41.jpg                                                   | Sophie Baillargeon-Laporte    |
| portrait-david-mene.jpg                   | 2025/07/c19c7bad-6832-443f-be96-77b331300311.jpg                    | BG Photographie / Amici Armis |
| portrait-manuel-mineau.jpg                | 2024/11/cm-47.jpg                                                   | Sophie Baillargeon-Laporte    |
| portrait-katelyn-pringarbe.jpg            | 2024/11/cm-37.jpg                                                   | Sophie Baillargeon-Laporte    |

La règle « pas de visage identifiable » de la section suivante ne s'applique pas
à cette page : les portraits sont nominaux par nature, c'est leur rôle.
`portrait-david-mene.jpg` n'existe qu'en 512 × 640 dans les sources WordPress ;
il est conservé à cette taille plutôt qu'agrandi.

## Crédits et suivi

Les photos sont publiées par le club sur son propre compte ; aucune mention
de photographe externe n'apparaît sur les publications reprises. Le
`profile_pic` et les affiches de session ne sont pas reprises. Pour
réoptimiser ou ajouter une photo : télécharger depuis Instagram (jamais
hotlinker), dépasser l'original de `public/photos/`, inscrire la ligne dans
ce tableau, et respecter les règles de sélection ci-dessus.
