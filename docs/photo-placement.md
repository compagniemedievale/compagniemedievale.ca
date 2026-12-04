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
![texte alternatif](/photos/epee-longue-garde-gymnase.jpg 'légende de la carte')
```

`lib/page-photos.ts` rend cette image en carte `.gallery-card` (le même
traitement que la galerie de l'accueil), ajoute le base path du build au
chemin, et pose les dimensions intrinsèques du fichier pour que la page ne
saute pas pendant le chargement. Le texte entre guillemets devient la légende ;
sans lui, la carte n'a pas de légende (les portraits, déjà nommés par leur
titre de section). L'éditeur peut donc déplacer ou retirer une photo sans
toucher au code, et ne renseigne que le chemin et la légende.

Une photo doit exister dans `public/photos/` et figurer dans la table des
dimensions de `lib/page-photos.ts` : deux tests le vérifient (le rendu, et le
fait que chaque image appelée depuis `content/fr/` ait sa taille), et
`tools/verify-export.ts` refuse un build dont la photo n'est pas publiée.

### Pages de discipline — `/epee-longue/`, `/rapiere/`, `/epee-bocle/`

Fait : une carte photo en tête de page, après le titre, avant le texte.

| Page        | Photo (`public/photos/`)      | Légende publiée                                    |
| ----------- | ----------------------------- | -------------------------------------------------- |
| épée longue | epee-longue-garde-gymnase.jpg | « La garde longue, en entraînement au gymnase. »   |
| rapière     | rapiere-affrontement.jpg      | « Affrontement à la rapière, atelier d'été 2025. » |
| épée bocle  | epee-bocle-drapeau.jpg        | « Épée et bocle en démonstration publique. »       |

La légende de l'épée longue a été raccourcie : le plan proposait « au gymnase
du Collège Rosemont. », mais le site du club ne nomme aucun lieu de pratique
qui s'appelle Rosemont (ses salles publiées sont le gymnase St-Brendan, le
Centre du plateau, Cartier et le parc du Père-Marquette). Une légende ne doit
pas affirmer un lieu que rien ne confirme ; si le club confirme que la photo a
bien été prise là, on remet le nom.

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
