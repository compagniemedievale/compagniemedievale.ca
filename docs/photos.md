# Photos

The site shows the club's real life, not only treatise plates. The photographs come
from the club's own public Instagram account,
[@lacompagniemedievale](https://www.instagram.com/lacompagniemedievale/), and a few
from the club itself. They are **downloaded** into `public/photos/`, never hotlinked:
no page load ever contacts Instagram.

Every published photo goes through the club pipeline: longest side ≤ 1400 px,
recompressed, **EXIF metadata stripped**, progressive JPEG
(`tools/photo-normalize.ts` enforces it at build). Alt texts and captions are written
here — Instagram provides none. Page-by-page placement lives in
[`photo-placement.md`](photo-placement.md).

## Refreshing the home gallery

The home gallery is not a frozen list in code: it reads
`public/photos/manifest.json` (origin id, date, publication, file, dimensions,
caption, alt text). The refresh runs **by hand**:

```sh
pip install instaloader pillow   # once
yarn photos                      # harvest, then update manifest and files
yarn photos --dry-run            # show what would enter and leave, write nothing
```

- No account, no key: the harvest is anonymous. `tools/instagram-fetch.py` reads the
  public profile with instaloader and downloads the latest images;
  `tools/instagram-sync.ts` does the file and manifest I/O; the decisions live in
  `lib/photo-sync.ts` and are tested.
- **It cannot run in GitHub Actions.** Instagram serves a login page to every
  anonymous request from datacenter IPs (measured on ubuntu x64, ARM and macOS
  runners: instaloader, the web API, GraphQL and a headless browser all fail). From
  a residential machine the same harvest works. That is why there is no scheduled
  task: the club keeps its hand on it, and `yarn photos` is harmless where Instagram
  blocks — it warns and leaves the last good gallery in place.
- A refused harvest (429, login wall) does not fail anything: the previous manifest
  stays and the site keeps serving it.
- A post deleted on Instagram leaves the gallery at the next **completed** run, with
  its file. An interrupted run proves nothing and removes nothing.
- Hand-written captions and alt texts are never rewritten: the refresh fills only
  the photos it publishes itself, with the first line of the Instagram caption and a
  fallback date.

The gallery serves at most twelve photos, at most four per publication, newest
first (`lib/photos.ts`). The manifest is a **data file**: the club can correct a
caption in it without touching anything else. Refresh-sourced files are named
`YYYY-MM-DD-<shortcode>-N.jpg`, so a photo's name says where it came from. Only
those files are deleted when a photo leaves; club files (portraits, page photos)
are never touched.

## What the refresh excludes on its own

The account posts many session plans and posters, which have no place in a photo
gallery. Two measurements calibrated on the club's corpus recognize them:

- very dark pixels share > 0.45 — a session plan is a light table on black;
- single-colour share > 0.30 — a flat-colour poster;
- many sharp contours with few hues — a room plan or an engraved plate.

A borderline photo is **excluded rather than published**, and the log names it. The
refresh cannot guess everything: a colourful **illustration** (a drawn poster, an
illuminated manuscript) passes the measurements — no statistic cleanly separates a
drawing from a photograph. Those are excluded by hand, through the exclusion list.

## Excluding a post or a photo

Anything the club does not want on the site goes into
[`photo-exclusions.json`](photo-exclusions.json), a versioned file that survives
every refresh. An entry names either an image or a whole post, and always says why:

- `id` — an image's identifier, `YYYY-MM-DD_HH-MM-SS_UTC` (with `_2`, `_3`… for
  carousel images); also the first column of the refresh log.
- `shortcode` — the post's code from its URL (`instagram.com/p/<shortcode>/`);
  excludes the whole set.
- `reason` — in plain words, required. It is the trace of the decision.

An entry takes effect at the next refresh (or run `yarn photos` by hand to apply it
now). An entry naming neither `id` nor `shortcode` **fails** the refresh rather than
passing unnoticed. Five exclusions are in place: two identifiable-minor photos from
the 2025-07-28 demonstration (rule 1), a drawn poster, an illuminated manuscript
page and a neighbourhood map (rule 3).

## Selection rules

1. **No identifiable minors.** No exception. (Applied by the refresh and the
   exclusion list.)
2. **Avoid identifiable faces.** Prefer masked action shots and wide shots; a few
   blurry backgrounds remain, no close-up on a face.
3. **The practice, not the posters.** Session plans and flat posters do not enter a
   photo gallery; the home calendar serves that need. (Applied by the refresh.)
4. **One club trait per photo**: the gym, the Père-Marquette park, the snow, the
   flag at a demonstration, the gear.

Rules 1 and 3 are enforced by the refresh itself; rules 2 and 4 stay a human
judgement.

## The photo bank — `public/photos/`

Photos for content pages live beside the gallery:

| File                        | Origin                  | Used on                           |
| --------------------------- | ----------------------- | --------------------------------- |
| entrainement-halle-bois.jpg | Instagram, 2019-09-15   | `/epee-longue/` head card         |
| rapiere-cours-gymnase.jpg   | from the club (`CM-20`) | `/rapiere/` head card             |
| epee-bocle-drapeau.jpg      | Instagram, 2025-07-28   | `/epee-bocle/` head card          |
| sources-meyer-dussack.jpg   | Instagram, 2024-08-22   | `/autres-armes-historiques/` head |
| equipement-collectif.jpg    | Instagram, 2022-07-10   | `/conseils-dequipement/` head     |
| rapiere-liaison.jpg         | Instagram, 2025-08-03   | home gallery (via the manifest)   |

The rapier photo was provided by the club (not harvested from Instagram) and does
not enter the home gallery — it serves the page head card.

One lesson is kept from the bank's history: a file once named
`epee-longue-garde-gymnase.jpg` showed a **rapier** (shell guard, thin one-handed
blade), not a longsword, and the art-direction catalogue repeated the error.
**Verify the weapon by eye** before placing a photo under a discipline — never on
the strength of a filename or a category.

## Instructor portraits — `public/photos/`

The seven portraits come from the WordPress site, not Instagram: downloaded from
`wp-content/uploads` and passed through the same pipeline. Five carry a photo
credit in their metadata, shown below the photo on the page. Rule 2 does not apply
to them: portraits are named by design, that is their role.

| File                                      | Credit                        |
| ----------------------------------------- | ----------------------------- |
| portrait-philippe-mandeville-gauthier.jpg | —                             |
| portrait-jerome-vigeant.jpg               | Sophie Baillargeon-Laporte    |
| portrait-jordi-creus-arnau.jpg            | Sophie Baillargeon-Laporte    |
| portrait-jeremi-cyr.jpg                   | Sophie Baillargeon-Laporte    |
| portrait-david-mene.jpg                   | BG Photographie / Amici Armis |
| portrait-manuel-mineau.jpg                | Sophie Baillargeon-Laporte    |
| portrait-katelyn-pringarbe.jpg            | Sophie Baillargeon-Laporte    |

`portrait-david-mene.jpg` exists only at 512 × 640 in the sources; it is kept at
that size rather than enlarged.

The photos are published by the club on its own account; no external photographer
credit appears on the reused posts. The profile picture and the session posters are
not reused. To re-optimize or add a photo: download from Instagram (never
hotlink), drop it in `public/photos/`, add the row here, and follow the selection
rules above.
