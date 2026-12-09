# Photos du club — inventaire, rafraîchissement et règles de sélection

Le site doit montrer la vie réelle du club, pas seulement des planches de
traités. Les photographies proviennent du compte Instagram public du club,
@lacompagniemedievale — le compte du club lui-même, publié par le club : les
reprendre sur le site du club n'est pas une reprise par un tiers. Elles sont
**téléchargées** dans `public/photos/`, jamais liées à chaud (pas de requête
vers Instagram au chargement d'une page).

- Compte source : <https://www.instagram.com/lacompagniemedievale/>
- La galerie de l'accueil se **rafraîchit toute seule** depuis ce compte : voir
  « Rafraîchissement » ci-dessous.
- Les photos publiées sont redimensionnées à 1400 px de côté maximal,
  recompressées, **métadonnées EXIF supprimées** (une réoptimisation PIL repart
  de zéro, sans date, GPS ou crédits résiduels).
- Les textes alternatifs et légendes sont écrits ici : Instagram n'en fournit
  aucun.
- Le plan de placement page par page vit dans [`docs/photo-placement.md`](photo-placement.md).

## Rafraîchissement de la galerie

La galerie de l'accueil n'est plus une liste figée dans le code. Elle vient du
manifeste **`public/photos/manifest.json`** (identifiant d'origine, date,
publication, fichier, dimensions, légende, texte alternatif). Le
rafraîchissement se lance **à la main**, depuis une machine dont l'adresse n'est
pas bloquée par Instagram :

```sh
pip install instaloader pillow   # une fois
yarn photos                      # récolte, puis met à jour manifeste et photos
yarn photos --dry-run            # montre ce qui entrerait et sortirait, sans écrire
```

Aucun compte, aucune clé : la récolte est anonyme, comme celle qui a assemblé la
galerie à la main. **Aucune tâche planifiée** : elle ne peut pas tourner dans
GitHub Actions (voir la limite ci-dessous) et le club veut garder la main.

- `tools/instagram-fetch.py` lit le profil public avec **instaloader**, parcourt
  les publications et télécharge les images des plus récentes ; il les repasse
  par la chaîne du club (≤ 1400 px, EXIF supprimés, JPEG progressif) et mesure
  chacune.
- `lib/photo-sync.ts` porte les **décisions** — quelles photos entrent, ce qui
  sort, ce qui est écarté — et elles sont testées. `tools/instagram-sync.ts` ne
  fait que les entrées-sorties : lancer la récolte, copier les fichiers, écrire
  le manifeste, supprimer les fichiers sortis.
- **Une récolte refusée par Instagram** (429, mur de connexion) n'échoue pas :
  le manifeste précédent reste en place, le site continue de servir la dernière
  bonne galerie, et l'avertissement est dans le journal du run.
- **Une publication supprimée sur Instagram** disparaît de la galerie au
  rafraîchissement suivant, avec son fichier. La comparaison ne se fait que si
  la marche du compte est allée jusqu'au bout : une récolte interrompue ne
  prouve rien et ne retire aucune photo.
- **Les légendes et les textes alternatifs écrits à la main sont conservés** :
  le rafraîchissement ne réécrit jamais un texte rédigé par le club. Il ne
  remplit que les photos qu'il publie lui-même, avec la première ligne de la
  légende Instagram et une date en repli.

### Pourquoi la récolte est manuelle, et pas dans GitHub Actions

**Une récolte ne peut pas tourner dans GitHub Actions.** Mesuré le 2026-12-04 :
depuis un runner GitHub (ubuntu x64, ubuntu ARM et macOS, essayés tous les
trois), Instagram renvoie une page de connexion sur toute route anonyme du
profil :

- `instaloader` échoue avec `LoginRequiredException: Redirected to login page` ;
- `/api/v1/users/web_profile_info/` renvoie la page de connexion (404) ;
- la GraphQL publique du site répond 403 ;
- un navigateur sans tête (Playwright/Chromium) tombe sur « Connexion •
  Instagram » ;
- la page d'une publication connue répond 200 mais ne porte plus aucune donnée
  (ni `display_url`, ni `shortcode`, ni `og:image`).

Depuis un poste résidentiel, **la même récolte fonctionne** : 52 publications,
38 à 69 images le 2026-12-04. Le blocage vise les plages d'adresses des centres
de données, pas la méthode.

C'est pourquoi **aucune tâche planifiée** n'est en place : `yarn photos` se
lance à la main, depuis une machine ordinaire, puis se commite. Le même
`yarn photos` est inoffensif là où Instagram bloque — il avertit et laisse la
galerie en place plutôt que d'échouer.

### Ce qui pourrait être vivant, dans la page du visiteur

Mesuré le même jour, depuis un domaine étranger, **sans compte ni clé** :

- **L'API est fermée au navigateur.** Les points d'entrée anonymes répondent une
  page de connexion, et leurs réponses ne portent aucun
  `Access-Control-Allow-Origin` : un script de la page n'a pas le droit de les
  lire. L'API Graph officielle, elle, exige une application, un compte
  professionnel et un jeton à renouveler — un secret dans un dépôt public, et
  une tâche pour le rafraîchir.
- **Les iframes d'Instagram sont ouvertes.** Quatre formes rendent pour un
  visiteur qui n'est pas connecté, depuis un autre domaine :
  `/p/<code>/embed/` (carte compacte), `/p/<code>/embed/captioned/` (avec la
  légende), `/reel/<code>/embed/captioned/` (une vidéo) et
  `/<compte>/embed/` (l'en-tête du profil **et une grille des dernières
  publications**). Le widget officiel (`blockquote.instagram-media` +
  `embed.js`) construit la même iframe à partir d'une adresse. La grille du
  profil ne demande aucune liste de publications : Instagram la remplit, dans
  son ordre, avec les plus récentes.
- Ces iframes affichent la **chrome d'Instagram** (bouton « Afficher le
  profil », icônes J'aime et Enregistrer) qu'on ne peut ni styler ni retirer, et
  une grille vivante **ne peut rien écarter** : ni un plan de session, ni une
  photo que le club a retirée. C'est ce qui distingue une reprise vivante de la
  galerie filtrée décrite ici.

### Ce que le rafraîchissement écarte tout seul

Le compte publie beaucoup de **plans de session** et d'affiches, que la règle 3
ci-dessous n'accepte pas dans une galerie photo. Deux mesures suffisent à les
reconnaître, et leur calibration est sur le corpus du club :

- la **part de pixels très sombres** — un plan de session est un tableau clair
  sur fond noir : il dépasse 0,45, aucune photo du club n'y arrive ;
- la **part tenue par une seule couleur** — une affiche à fond uni dépasse 0,30,
  aucune photo du club n'y arrive ;
- la **part de contours nets avec peu de teintes** — un plan de salle ou une
  planche gravée : beaucoup de contours et quelques centaines de teintes.

Une photo limite est **écartée plutôt que publiée**, et le journal du
rafraîchissement la nomme : un refus se voit, une affiche publiée se verrait
aussi. Le rafraîchissement ne devine pas tout pour autant — une **illustration**
colorée (une affiche dessinée, une enluminure) passe ces mesures, parce qu'aucune
statistique ne sépare proprement un dessin d'une photographie. Ces images-là
s'écartent à la main, par la liste d'exclusion.

## Écarter une publication ou une photo

Tout ce que le club ne veut pas voir sur le site s'inscrit dans
**`docs/photo-exclusions.json`**, un fichier versionné qui survit à chaque
rafraîchissement. Une entrée nomme soit une image, soit une publication entière
(tout son lot), et dit toujours **pourquoi** :

```json
{
  "excluded": [
    {
      "id": "2025-07-28_02-57-47_UTC_7",
      "reason": "Démonstration du 2025-07-28 : enfant nettement identifiable. Règle 1."
    },
    {
      "shortcode": "DZlrKjpkTup",
      "reason": "Toute la publication est retirée (demande d'un membre)."
    }
  ]
}
```

- **`id`** : l'identifiant d'une image, de la forme `AAAA-MM-JJ_HH-MM-SS_UTC`
  (avec `_2`, `_3`… pour les images d'un carrousel). C'est aussi la première
  colonne du journal du rafraîchissement, qui liste tout ce qu'il écarte.
- **`shortcode`** : le code de la publication, visible dans son adresse
  (`instagram.com/p/<shortcode>/`). Écarte le lot entier.
- **`reason`** : en clair, et obligatoire. C'est la trace de la décision.

Une entrée prend effet au rafraîchissement suivant : la photo sort de la galerie
au prochain passage du workflow, même si elle y était déjà. Pour aller plus
vite, lancer `node tools/instagram-sync.ts` à la main puis pousser. Une entrée
qui ne nomme ni `id` ni `shortcode` fait **échouer** le rafraîchissement plutôt
que de passer inaperçue.

Exclusions en place aujourd'hui :

| Image                     | Raison                                                  |
| ------------------------- | ------------------------------------------------------- |
| 2025-07-28_02-57-47_UTC_7 | Règle 1 — enfant nettement identifiable (démonstration) |
| 2025-07-28_02-57-47_UTC_2 | Règle 1 — possible mineur au bord du cadre              |
| 2025-07-22_15-07-09_UTC_2 | Règle 3 — affiche dessinée (« L'été sur la Pointe »)    |
| 2025-06-27_18-17-04_UTC   | Règle 3 — enluminure de manuscrit, pas une photographie |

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

Les règles 1 et 3 sont désormais appliquées par le rafraîchissement lui-même
(voir « Ce que le rafraîchissement écarte tout seul » et la liste d'exclusion) ;
les règles 2 et 4 restent un jugement humain, aidé par les planches-contact des
sections suivantes.

## Galerie de l'accueil — `public/photos/manifest.json`

Douze photos au plus, quatre au plus par publication, la plus récente d'abord ;
`lib/photos.ts` les lit du manifeste et les sert par `photoSrc()` avec le base
path du build. Le manifeste est un **fichier de données**, pas du code : le
rafraîchissement le réécrit, et le club peut y corriger une légende ou un texte
alternatif sans toucher à quoi que ce soit d'autre.

Le manifeste de départ reprend les dix photos que la galerie portait à la main :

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

Les photos rafraîchies portent un nom construit sur leur origine
(`2026-06-15-dzlrkjpktup-1.jpg`) : la date et le code de la publication, pour
retrouver d'où vient une photo à partir de son nom. Seuls ces fichiers-là sont
supprimés quand une photo sort — les fichiers du club (portraits, photos de
pages) ne sont jamais touchés.

## Banque pour les autres pages — `public/photos/`

| Fichier                     | Date       | Publication d'origine                    | Usage prévu                             |
| --------------------------- | ---------- | ---------------------------------------- | --------------------------------------- |
| entrainement-halle-bois.jpg | 2019-09-15 | https://www.instagram.com/p/B2csapOA9t9/ | épée longue                             |
| rapiere-cours-gymnase.jpg   | —          | fourni par le club (`CM-20`)             | rapière                                 |
| rapiere-liaison.jpg         | 2025-08-03 | https://www.instagram.com/p/DM3_o-esdno/ | galerie d'accueil                       |
| epee-bocle-drapeau.jpg      | 2025-07-28 | https://www.instagram.com/p/DMorHViMT50/ | épée bocle                              |
| sources-meyer-dussack.jpg   | 2024-08-22 | https://www.instagram.com/p/C-848kHTGfo/ | sources / autres armes (Meyer, dussack) |
| equipement-collectif.jpg    | 2022-07-10 | https://www.instagram.com/p/Cf2ExB3OPcb/ | conseils d'équipement                   |

**Correction du 2026-12-04.** Cette table portait `epee-longue-garde-gymnase.jpg`
comme photo d'épée longue. À l'examen, l'arme est une **rapière** (coquille et
lame fine, à une main) : le nom du fichier affirmait une épée longue à tort, et
le catalogue de l'art direction reprenait la même erreur. Le fichier était en
outre le même cliché que `2024-06-18-c8x-x7gs9y2-1.jpg` de la galerie. Il a été
retiré, et `/epee-longue/` porte maintenant `entrainement-halle-bois.jpg`, une
rangée d'élèves en garde à l'épée longue. Leçon pour la banque : **l'arme se
vérifie à l'œil**, jamais sur la foi d'un nom de fichier ou d'une catégorie.

**Ajout du 2026-12-09.** Le club a fourni une photo du cours de rapière (source
`CM-20`, 3072 × 2047) qui remplace `rapiere-liaison.jpg` en tête de `/rapière/`.
Elle n'est pas passée par la récolte Instagram : elle vient du club, et elle est
rangée dans la banque sous `rapiere-cours-gymnase.jpg` après la chaîne habituelle
(1400 × 680, progressif, EXIF retirés ; le cadrage est décrit dans
[`docs/photo-placement.md`](photo-placement.md)). L'arme est vérifiée à l'œil :
coquille et lame fine, tenue à une main. La photo n'entre pas dans la galerie de
l'accueil — `rapiere-liaison.jpg` y reste, servi par le manifeste.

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
