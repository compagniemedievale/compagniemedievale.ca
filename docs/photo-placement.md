# Placement des photos — plan par page

Direction artistique verrouillée : **Option D · Atelier Moderne**. Les photos
du club vivent dans des **cartes blanches** (`#FFFFFF`, radius 0.25rem, ombre
légère, padding 0.5rem) posées sur la surface claire (`#F5F4F0`) ; les bandes
gravées sombres (`#141413`) restent les éléments structurels (titres,
séparateurs de sections). **Jamais de texte sur une photo** : la légende
s'écrit dans la carte, sous l'image.

Le traitement de carte est implémenté dans `app/globals.css`
(`.gallery-card`) et sert partout où une photo apparaît.

## Implémenté — accueil

- **Galerie « La vie du club »** sous le contenu édité (section
  `app/page.tsx`), les photos de `public/photos/manifest.json` servies par
  `lib/photos.ts`, douze au plus. Une colonne sur mobile, deux colonnes dès
  40rem. Chaque carte : photo (dimensions intrinsèques, `loading="lazy"`),
  légende dessous. La galerie se rafraîchit depuis le compte Instagram du club
  (voir [`docs/photos.md`](photos.md)).

## Implémenté — pages migrées

Les pages de contenu sont du Markdown géré par Pages CMS. Les photos y sont
appelées en Markdown, sur leur propre ligne :

```markdown
![texte alternatif](/photos/entrainement-halle-bois.jpg 'légende de la carte')
```

`lib/page-photos.ts` rend cette image en carte `.gallery-card` (le même
traitement que la galerie de l'accueil), ajoute le base path du build au
chemin, et pose les dimensions intrinsèques du fichier pour que la page ne
saute pas pendant le chargement. Le texte entre guillemets devient la légende ;
sans lui, la carte n'a pas de légende (les portraits, déjà nommés par leur
titre de section). L'éditeur peut donc déplacer ou retirer une photo sans
toucher au code, et ne renseigne que le chemin et la légende.

Une photo doit exister dans `public/photos/` : un test le vérifie (chaque image
appelée depuis `content/` ou par un portrait a son fichier), et
`tools/verify-export.ts` refuse un build dont la photo n'est pas publiée.

Les dimensions intrinsèques ne sont plus une table écrite à la main : elles sont
lues dans l'en-tête du fichier (`lib/photo-size.ts`) au moment du rendu. Une
photo téléversée depuis Pages CMS arrive donc avec sa place réservée, sans que
personne ait touché au code.

### Pages de discipline — `/epee-longue/`, `/rapiere/`, `/epee-bocle/`

Fait : une carte photo en tête de page, après le titre, avant le texte.

| Page        | Photo (`public/photos/`)    | Légende publiée                                 |
| ----------- | --------------------------- | ----------------------------------------------- |
| épée longue | entrainement-halle-bois.jpg | « Entraînement à l'épée longue, automne 2019. » |
| rapière     | rapiere-cours-gymnase.jpg   | « Cours de rapière, en salle d'entraînement. »  |
| épée bocle  | epee-bocle-drapeau.jpg      | « Épée et bocle en démonstration publique. »    |

**Correction du 2026-12-04 — la photo de rapière.** Le club a demandé de
remplacer la carte de tête de `/rapière/` par `rapiere-liaison.jpg` (deux
escrimeurs qui croisent le fer, un troisième qui observe). Le fichier était
déjà publié et conforme à la chaîne (1367 × 1367, progressif, EXIF supprimés),
donc aucune retouche n'a été nécessaire. `rapiere-affrontement.jpg`, qui
occupait la place, reste publié sous `public/photos/` : c'est une photo du club,
et la banque ne supprime que les fichiers rafraîchis depuis Instagram.

**Correction du 2026-12-09 — la carte de rapière vient du club.** Le club a
fourni une nouvelle photo (source `CM-20`, 3072 × 2047) pour la carte de tête de
`/rapière/` ; elle remplace `rapiere-liaison.jpg`, qui reste publié et vit dans
la galerie de l'accueil depuis le manifeste. Repassée par la chaîne sous
`rapiere-cours-gymnase.jpg` (progressif, EXIF retirés). À noter : la photo montre
un visage nettement identifiable au premier plan, ce que la règle 2 de
[`docs/photos.md`](photos.md) évite pour les photos de la banque ; elle est
publiée sur demande du club.

**Cadrage du 2026-12-09 — couper juste au-dessus de la tête.** La carte de tête
montrait le plafond du gymnase : le plafond de `.gallery-card img`
(`max-height: 24rem`, `object-position: 50% 25%`) ne rogne l'image qu'au-dessus
d'environ 656 px de fenêtre — sur mobile la carte montre la photo entière. Un
réglage `object-position` n'aurait donc corrigé que le bureau, et il est partagé
par les cinq photos de page (épée longue, épée & bocle, sources, équipement). Le
fichier a plutôt été **recadré à la source** : `rapiere-cours-gymnase.jpg` est
passé de 1400 × 933 à **1400 × 680** (proportion 2,059, plus large que la carte
2,042), donc la carte ne le rogne plus jamais et le cadrage est le même partout.
Vérifié au rendu à 320, 390 et 1280 px.

La légende de l'épée longue ne nomme pas de lieu : le plan proposait « au
gymnase du Collège Rosemont. », mais le site du club ne nomme aucun lieu de
pratique qui s'appelle Rosemont (ses salles publiées sont le gymnase
St-Brendan, le Centre du plateau, Cartier et le parc du Père-Marquette). Une
légende ne doit pas affirmer un lieu que rien ne confirme.

**Correction du 2026-12-04 — la photo d'épée longue était une rapière.** La
carte de tête de `/epee-longue/` portait `epee-longue-garde-gymnase.jpg` : à
l'examen, l'arme est une rapière (coquille et lame fine, à une main), pas une
épée longue. Le fichier a été écarté. C'était le même cliché que
`2024-06-18-c8x-x7gs9y2-1.jpg` de la galerie d'accueil, tiré de la publication
Instagram du 2024-06-18 qui annonce la session d'été : la photo n'a rien d'une
épée longue et son nom l'affirmait à tort. Le catalogue de photos établi par
l'art direction portait la même erreur (« masked fencer in black kit holding
longsword in gym »), donc un nom de fichier ou une catégorie ne suffit pas :
l'arme se vérifie à l'œil. Remplacée par `entrainement-halle-bois.jpg`, une
rangée d'élèves en garde à l'épée longue (deux mains sur la poignée, longue
garde droite), déjà dans `public/photos/`. La règle vaut pour toute la banque :
ne placer une photo sous une discipline qu'après avoir regardé l'arme.

### Équipe des instructeurs — `/equipe-dinstructeurs/`

Fait : les sept portraits sont dans `public/photos/` et posés en cartes
blanches au-dessus de chaque bio, une par instructeur. Ils venaient du site
WordPress, pas d'Instagram ; crédits et sources dans
[`docs/photos.md`](photos.md). Une photo sans légende ne reçoit pas de
`figcaption` : les portraits sont nommés par leur titre de section, et le
crédit figure dans la légende de la carte.

### Conseils d'équipement — `/conseils-dequipement/`

Fait : `equipement-collectif.jpg` en tête.

### Autres armes / sources — `/autres-armes-historiques/`

Fait : `sources-meyer-dussack.jpg` en tête.

## Reste à faire — avec la reprise du style (tâche séparée)

La reprise typographique Option D (Fraunces + Inter, palette) reste à faire.
Les cartes blanches fonctionnent déjà sur la surface actuelle, donc les photos
posées ici n'attendent rien d'autre.

### Ce qu'on ne fait pas

- Pas de carrousel automatique ni de lightbox : dix cartes défilables
  suffisent, et un carrousel casse le rythme de lecture mobile.
- Pas de photos dans les pages contractuelles (`politiques`, `contact`,
  `calendrier`, `liens-utiles`) : rien à y montrer.
- Pas de reprise des affiches « Plan de session » d'Instagram : le calendrier
  de l'accueil rend ce service.

## Référence du traitement de carte (Option D)

```css
.gallery-card {
  background: #ffffff; /* carte blanche */
  border-radius: 0.25rem;
  padding: 0.5rem;
  box-shadow: 0 1px 3px rgb(20 20 19 / 0.12);
}
/* la légende vit dans la carte, jamais sur l'image */
.gallery-caption {
  margin: 0.5rem 0.25rem 0.25rem;
  font-size: 0.875rem;
  color: #141413;
}
```
