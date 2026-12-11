# Photo placement

How photos sit on the site, page by page. The pipeline and the selection rules are
in [`photos.md`](photos.md).

Art direction: **Option D · Atelier Moderne**. Every photo lives in a white card
(`.gallery-card` in `app/globals.css`: white, 0.25rem radius, light shadow, 0.5rem
padding) on the light stone surface. **Never text over a photo**: the caption is
written in the card, below the image.

## The home gallery

« La vie du club », below the edited content: the photos of
`public/photos/manifest.json` served by `lib/photos.ts`, at most twelve, one column
on mobile and two from 40rem. Each card: photo (intrinsic dimensions,
`loading="lazy"`) and caption below. It refreshes from Instagram by hand
(`yarn photos`, see [`photos.md`](photos.md)).

## Content pages

Pages are Markdown managed in Pages CMS; a photo is called on its own line:

```markdown
![alt text](/photos/entrainement-halle-bois.jpg 'caption of the card')
```

`lib/page-photos.ts` renders it as a `.gallery-card` (the same treatment as the
home gallery), adds the build's base path, and reads the file's intrinsic
dimensions from its header (`lib/photo-size.ts`) so the page never jumps while
loading. The quoted text becomes the caption; without it the card has none (the
portraits are already named by their section titles). An editor moves or removes a
photo without touching code, and only ever writes a path and a caption.

A photo must exist in `public/photos/`: a test checks every image called from
`content/` or by a portrait field, and `tools/verify-export.ts` refuses a build
whose photo is not published.

## Page head cards

| Page                         | Photo (`public/photos/`)    | Published caption                               |
| ---------------------------- | --------------------------- | ----------------------------------------------- |
| `/epee-longue/`              | entrainement-halle-bois.jpg | « Entraînement à l'épée longue, automne 2019. » |
| `/rapiere/`                  | rapiere-cours-gymnase.jpg   | « Cours de rapière, en salle d'entraînement. »  |
| `/epee-bocle/`               | epee-bocle-drapeau.jpg      | « Épée et bocle en démonstration publique. »    |
| `/autres-armes-historiques/` | sources-meyer-dussack.jpg   | —                                               |
| `/conseils-dequipement/`     | equipement-collectif.jpg    | —                                               |

`/rapiere/`'s card is the club-provided photo (`CM-20`, cropped to 1400 × 680 so the
card never trims it on any screen). It shows a clearly identifiable face in the
foreground, which rule 2 of [`photos.md`](photos.md) would avoid for bank photos —
the club asked for it.

## Instructor portraits — `/equipe-dinstructeurs/`

The seven portraits sit in white cards above each bio, one per instructor, without
captions: they are named by their section titles, and the credit is in the card
caption. Sources and credits are in [`photos.md`](photos.md).

## What we do not do

- No carousel, no lightbox: scrollable cards are enough, and a carousel breaks
  mobile reading rhythm.
- No photos on the contract pages (`politiques`, `contact`, `calendrier`,
  `liens-utiles`): nothing to show there.
- No session-plan posters from Instagram: the home calendar serves that.

## A caution kept from the record

The first head card of `/epee-longue/` showed a **rapier**, misnamed
`epee-longue-garde-gymnase.jpg`, and the art-direction catalogue repeated the
error. A caption was also corrected once for naming a gym no club page confirms
(« Collège Rosemont »). Never trust a filename, a category or an unconfirmed
detail: **verify the weapon and the facts by eye** before placing a photo, and let
a caption assert only what the site confirms.
