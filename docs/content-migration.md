# Content migration

The club's public WordPress pages were ported by hand to French Markdown in
`content/`, so they can be edited in Pages CMS and rendered by the static export.
French is the source language; nothing here is a translation. The WordPress site
(<https://compagniemedievale.ca/>) is unchanged until the cutover.

## Where each page went

Slugs keep the existing public URLs, so a future cutover to `compagniemedievale.ca`
needs no redirects. The old site's short aliases (`/equipe/`, `/armes/`, …) are
dropped: only the canonical slugs below are served.

| Source URL                                       | New file                              | Route                        |
| ------------------------------------------------ | ------------------------------------- | ---------------------------- |
| `/`                                              | `content/home.md`                     | `/`                          |
| `/activites-proposees/` (Cours & Sources)        | `content/activites-proposees.md`      | `/activites-proposees/`      |
| `/activites-proposees/epee-longue/`              | `content/epee-longue.md`              | `/epee-longue/`              |
| `/activites-proposees/rapiere/`                  | `content/rapiere.md`                  | `/rapiere/`                  |
| `/activites-proposees/epee-bocle/`               | `content/epee-bocle.md`               | `/epee-bocle/`               |
| `/activites-proposees/autres-armes-historiques/` | `content/autres-armes-historiques.md` | `/autres-armes-historiques/` |
| `/activites-sur-demande/`                        | `content/activites-sur-demande.md`    | `/activites-sur-demande/`    |
| `/calendrier/` (Horaires & Tarifs)               | `content/calendrier.md`               | `/calendrier/`               |
| `/equipe-dinstructeurs/` (Équipe)                | `content/equipe-dinstructeurs.md`     | `/equipe-dinstructeurs/`     |
| `/politiques/` (Inscriptions)                    | `content/politiques.md`               | `/politiques/`               |
| `/conseils-dequipement/` (Équipement)            | `content/conseils-dequipement.md`     | `/conseils-dequipement/`     |
| `/conseils-dequipement/protections/`             | `content/protections.md`              | `/protections/`              |
| `/conseils-dequipement/armes/`                   | `content/armes.md`                    | `/armes/`                    |
| `/conseils-dequipement/livres/`                  | `content/livres.md`                   | `/livres/`                   |
| `/conseils-dequipement/accessoires/`             | `content/accessoires.md`              | `/accessoires/`              |
| `/liens-utiles/` (Liens)                         | `content/liens-utiles.md`             | `/liens-utiles/`             |
| `/contact/`                                      | `content/contact.md`                  | `/contact/`                  |

## What was left out, and why

- The stock WordPress sample page and sample posts (« Blogging University », byline
  Rachel Pfuetzner) — no club content, never belonged on the site.
- The Jetpack contact form and the MailChimp signup on `/contact/` — a static export
  cannot run them. Email, phone, addresses and social links are kept as text; a new
  form needs a decision about where submissions go (see
  [`site-plan.md`](site-plan.md)).
- Images — the migration moved text only; the photos were placed later, per
  [`photos.md`](photos.md) and [`photo-placement.md`](photo-placement.md).
- Members-only material: there is none on the public site (those paths return 404
  on WordPress).

## Corrections made while porting

Porting was done by hand, reading each page; the wording is otherwise unchanged.
What was fixed on the way:

- Obvious typos (`efforcons`, `sonnée`, `gambsion` → `gambison`, `un chaîne` →
  `une chaîne`, …) and punctuation slips.
- The FFAMHE wiki link pointed at a whole paragraph of text as its URL; the Discord
  link went through a tracking redirector. Both now point at their real targets.
- Real headings where WordPress used bold paragraphs, so each page has an outline
  under its `h1`; heading levels normalised. No wording added.
- The two schedule tables on `/calendrier/` were four columns with two empty ones;
  they are lists now (`react-markdown` here has no GFM plugin, so a table would
  render as literal pipes).
- The two price blocks on `/calendrier/` keep the published figures: `150$` for the
  12-week regular session and the 3-month summer session (the same duration by two
  names), drop-in at `20$` regular / `10$` summer — read as deliberate and left
  alone.

## How correctness is kept

Every page loads through `lib/content.ts` and reaches `out/<slug>/index.html`;
`tools/verify-export.ts` asserts each exported page's own title and body, so a
broken slug fails the build instead of shipping. A word-by-word comparison against
the WordPress source was done at migration time; the only differences are the
corrections above, plus the WordPress share widgets and the two forms' messages,
which are not content.
