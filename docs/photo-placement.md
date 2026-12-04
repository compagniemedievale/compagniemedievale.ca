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
  `app/page.tsx`), dix photos en `lib/photos.ts`. Une colonne sur mobile,
  deux colonnes dès 40rem. Chaque carte : photo (dimensions intrinsèques,
  `loading="lazy"`), légende dessous.

## À implémenter avec la reprise du style (tâche séparée)

Le reste suppose la reprise typographique Option D (Fraunces + Inter,
palette). Les photos peuvent néanmoins être posées avant elle : les cartes
blanches fonctionnent déjà sur la surface actuelle.

### Pages de discipline — `/epee-longue/`, `/rapiere/`, `/epee-bocle/`

Une carte photo en tête de page, après le titre, avant le texte : la photo
réelle remplace la planche de traité comme accroche visuelle. La planche
(Talhoffer, Destreza, I.33) reste en contrepoint plus bas dans la page si le
style la garde.

| Page        | Photo (`public/photos/`)      | Légende proposée                                     |
| ----------- | ----------------------------- | ---------------------------------------------------- |
| épée longue | epee-longue-garde-gymnase.jpg | « La garde longue, au gymnase du Collège Rosemont. » |
| rapière     | rapiere-affrontement.jpg      | « Affrontement à la rapière, atelier d'été 2025. »   |
| épée bocle  | epee-bocle-drapeau.jpg        | « Épée et bocle en démonstration publique. »         |

### Équipe des instructeurs — `/equipe-dinstructeurs/`

Sept portraits existent déjà côté WordPress (crédit Sophie
Baillargeon-Laporte pour cinq d'entre eux) — ils sont dans l'inventaire de la
migration, pas encore dans `public/photos/`. À télécharger depuis les URLs
WordPress et à poser en cartes blanches à côté de chaque bio, une par
instructeur. Les portraits sont nominaux par nature (c'est leur rôle), la
règle « pas de visage identifiable » ne s'applique pas à cette page.

### Conseils d'équipement — `/conseils-dequipement/`

`equipement-collectif.jpg` en tête : le club réel, arme et bocles posés au
sol, plutôt qu'une vignette de produit seul.

### Autres armes / sources — `/autres-armes-historiques/`

`sources-meyer-dussack.jpg` : le Meyer relié et le dussack font le pont entre
la source et la pratique — exactement le sujet de la page.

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
