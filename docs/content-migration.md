# Content migration from the club's WordPress site

The club's public site <https://compagniemedievale.ca/> is a WordPress.com site (Pique
theme, `compagniemedievalecom.wordpress.com`). Its public pages were inventoried and
ported to French Markdown in `content/fr/` so the content can be edited in Pages CMS
and rendered by the Next.js static export.

French is the source language; nothing here is a translation. The pages ship as plain
semantic Markdown with no styling, because the art direction is decided separately.

## Source to destination

Slugs keep the existing public URLs, so a future cutover to `compagniemedievale.ca`
needs no redirects.

| Source URL                                       | New file                                 | Route                        |
| ------------------------------------------------ | ---------------------------------------- | ---------------------------- |
| `/`                                              | `content/fr/home.md`                     | `/`                          |
| `/activites-proposees/` (Cours & Sources)        | `content/fr/activites-proposees.md`      | `/activites-proposees/`      |
| `/activites-proposees/epee-longue/`              | `content/fr/epee-longue.md`              | `/epee-longue/`              |
| `/activites-proposees/rapiere/`                  | `content/fr/rapiere.md`                  | `/rapiere/`                  |
| `/activites-proposees/epee-bocle/`               | `content/fr/epee-bocle.md`               | `/epee-bocle/`               |
| `/activites-proposees/autres-armes-historiques/` | `content/fr/autres-armes-historiques.md` | `/autres-armes-historiques/` |
| `/activites-sur-demande/`                        | `content/fr/activites-sur-demande.md`    | `/activites-sur-demande/`    |
| `/calendrier/` (Horaires & Tarifs)               | `content/fr/calendrier.md`               | `/calendrier/`               |
| `/equipe-dinstructeurs/` (Équipe)                | `content/fr/equipe-dinstructeurs.md`     | `/equipe-dinstructeurs/`     |
| `/politiques/` (Inscriptions)                    | `content/fr/politiques.md`               | `/politiques/`               |
| `/conseils-dequipement/` (Équipement)            | `content/fr/conseils-dequipement.md`     | `/conseils-dequipement/`     |
| `/conseils-dequipement/protections/`             | `content/fr/protections.md`              | `/protections/`              |
| `/conseils-dequipement/armes/`                   | `content/fr/armes.md`                    | `/armes/`                    |
| `/conseils-dequipement/livres/`                  | `content/fr/livres.md`                   | `/livres/`                   |
| `/conseils-dequipement/accessoires/`             | `content/fr/accessoires.md`              | `/accessoires/`              |
| `/liens-utiles/` (Liens)                         | `content/fr/liens-utiles.md`             | `/liens-utiles/`             |
| `/contact/`                                      | `content/fr/contact.md`                  | `/contact/`                  |

The old site also serves these short aliases (`/rapiere/`, `/epee-bocle/`,
`/autres-armes-historiques/`, `/armes/`, `/protections/`, `/livres/`, `/accessoires/`,
`/equipe/`). The new site uses only the canonical slugs above.

## What was left out, and why

- `/about/` — a stock WordPress "À propos" sample page ("Ceci est un exemple de page").
  No club content. It never belonged on the site.
- `/2020/07/18/example-post/`, `/example-post-2/`, `/example-post-3/` — three copies of a
  WordPress "Blogging University" sample post, byline Rachel Pfuetzner. No club content.
- The Jetpack contact form and the MailChimp email signup on `/contact/`. A static
  export cannot run either: they need a WordPress back end and a MailChimp account.
  Contact details (email, phone, the addresses) and the social links are kept as text;
  a new form needs a decision about where submissions go.
- Members-only or private material: there is none on this site. `/membres/`,
  `/adhesion/`, `/inscription/` and similar paths return 404. The `robots.txt` only
  closes the WordPress admin paths.
- Images. The migration itself moved text only: the art direction was being decided
  separately, so no image came with the pages. The media inventory (the 44 files under
  `wp-content/uploads`, their sizes and any EXIF credit) went to the photos task, and
  the pictures were placed afterwards — see the photo placement plan in
  [`docs/photo-placement.md`](photo-placement.md).

## Migrated with small corrections

Porting by hand rather than scraping, so a few obvious defects were fixed. The wording is
otherwise unchanged.

- Typos: `redirigerons`, `efforcons`, `sonnée`, `retrnascrits`, `SI` → `Si`, `basique` →
  `basiques`, `instructeur` → `instructeurs`, `déplacé` → `déplacés`, `gambsion` →
  `gambison`, `un chaîne` → `une chaîne`, `Peut-être` → `peut-être`.
- The FFAMHE wiki link on `/liens-utiles/` pointed at the whole Wiktenauer description as
  its URL (a WordPress editing mistake). It now points to <https://wiki.ffamhe.fr/>.
- The Discord link went through a Facebook redirector with tracking parameters. It now
  points to <https://discord.com/invite/xwrMmtBe>.
- `/inscriptions/` and its WooCommerce-styled headings were plain paragraphs and a broken
  inline link; they are now `##`, `###` and real Markdown links.
- The two schedule tables on `/calendrier/` were four-column tables with two empty
  columns; they are now lists. `react-markdown` here has no GFM plugin, so a Markdown
  table would have rendered as literal pipes.
- **Headings, added.** The source marked sections with bold paragraphs as often as with
  headings. The port uses real headings so the pages have an outline: `## Déroulement des
  cours` on `/activites-proposees/`, `### Horaire régulier` and `### Horaire d'été` plus
  `## Courriel / Téléphone` and `## Nous suivre` on `/contact/`, `## Documents` on
  `/politiques/`, `## Conseils par catégorie` on `/conseils-dequipement/`, and `## Tarifs`
  on `/activites-sur-demande/`. Where the source had headings, their levels were
  normalised to sit under the page `h1`. No wording was added by these.
- The home page's `<h1>` was the site name, with the tagline and intro as plain
  paragraphs. It is now one page with the site name as the `title`; the same words are
  the body. The old WordPress panel widgets (which showed a tile per section on the home
  page) are not reproduced: they were a theme widget, not content.
- `/calendrier/` keeps the two price blocks as published. `150$` appears for both the
  regular 12-week session and the 3-month summer session — the same duration by two
  names, so the two figures agree. Drop-in is the one real difference: `20$` for a
  visitor during the regular session, `10$` in the summer. That reads as deliberate
  (outdoor summer sessions cost the club less), so it was left alone.

## Still open

- **English.** `content/en/<slug>.md` is planned in `docs/site-plan.md` but no translation
  exists. The only English artefact is the participant contract PDF.
- **Navigation.** These pages have no index or menu; the site is a flat set of routes, and
  the home page does not link to them yet. That is design work.
- **Photos on the remaining pages.** The placement in [`docs/photo-placement.md`](photo-placement.md)
  is done. That plan deliberately leaves the contract pages (`politiques`, `contact`,
  `calendrier`, `liens-utiles`) and the practice/sources pages that only carry a treatise
  plate without a club photograph.
- **Broken or missing search hits.** `<https://compagniemedievale.ca/rapiere/>` and a few
  other short aliases answered 429 during the crawl, then 200 later; they are aliases, so
  nothing was lost.

## How the port was checked

- Every page loads through `lib/content.ts` and reaches `out/<slug>/index.html`;
  `tools/verify-export.ts` asserts each exported page's own title and body, so a broken
  slug fails the build instead of shipping a 404.
- The source text of each page was compared word by word against the exported page. All
  differences are the corrections listed above, plus WordPress share/like widgets, the
  Jetpack form's status messages ("Traitement en cours…", "Terminé !") and the two
  forms' fields.
