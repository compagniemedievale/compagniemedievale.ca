# Site plan

The decisions behind the club site and the questions still open. The current state
of the code is in [`README.md`](../README.md) and [`AGENTS.md`](../AGENTS.md);
this file holds the why, not the how.

## What this site is

A replacement for the club's WordPress site at <https://compagniemedievale.ca/>:
a French-first static site, published from this public repository
(<https://github.com/compagniemedievale/compagniemedievale.ca>) to GitHub Pages,
editable by non-technical club editors through Pages CMS. The WordPress site stays
live until the club approves the replacement and the domain is cut over.

## Decisions

- **Public repository.** The site content is public and GitHub Pages hosts the
  static export without a paid plan. Member details, private calendar events,
  credentials and unpublished personal information never go in.
- **Static export only.** Next.js with `output: 'export'`: the build writes files to
  `out/`; no server, no API routes, no runtime secrets. Anything that must run per
  request cannot ship here.
- **Pages CMS for editing.** Editors are invited by email and need no GitHub
  account; every save is a commit on `main`, checked by CI before it publishes.
  Pages CMS is an external hosted service, not part of the site. Sveltia CMS is the
  recorded fallback if the club rejects the editing experience; it is not configured.
- **Markdown in Git.** Content stays portable; the files are the source of truth.
- **Club data is structured, not prose.** Session date ranges, practice slots and
  venues (with Maps links and getting-there notes) live in `content/club.yml`, not
  in page text. The footer and home hero pick the current session at build time, so
  the summer/regular switch happens by itself on the daily events-sync rebuild, with
  no client JS. Tariffs deliberately stay free text on the Horaires & tarifs page.
- **Slugs keep the WordPress URLs.** The migration mapped each public page to the
  same path (see [`content-migration.md`](content-migration.md)), so the domain
  cutover needs no redirects.
- **French at the plain path** (`content/<slug>.md`), no language folder or suffix;
  English will pair by slug under `content/en/`. The site does not serve `content/en/`
  yet (see below).
- **Photos are downloaded, never hotlinked.** Instagram is never contacted by a
  visitor's browser; the gallery refresh runs by hand. Full rules in
  [`photos.md`](photos.md).
- **Mobile-first art direction: Option D · Atelier Moderne** (locked by the user).
  Light stone surface, white cards, dark structural bands with the white club seal,
  engraved friezes, terracotta accents, Fraunces + Inter self-hosted. Strict rules:
  no text over images, every page renders at 320–430 CSS px, the exported site
  ships no client-side JavaScript of its own (the mobile menu is a native
  `<details>`).
- **One package.** A monorepo would separate nothing useful here.

The app does not call any model provider. If model-assisted tooling is added later,
all model access goes through the Datadog AI gateway.

## Organization and logo

The repository lives in the `compagniemedievale` organization (GitHub Free) as
`compagniemedievale.ca`; `SBoudrias` is an organization administrator. The clone
fetches over HTTPS and pushes over SSH.

The organization avatar is the club logo, recovered from the WordPress site's
structured data. Sources retained in [`assets/`](assets/): the original
512 × 512 JPEG (`club-logo-source.jpg`), the PNG avatar
(`compagniemedievale-logo.png`, also the favicon and og-image source) and the
vector seal (`compagniemedievale-logo.svg`, painted through `currentColor` in the
site header and footer).

The domain `compagniemedievale.ca` is not cut over yet: DNS is unchanged and the
WordPress site still answers there. See the open questions.

## Architecture

```text
Editor → hosted Pages CMS → commit on main
                                    ↓
                       GitHub Actions: lint, test, build
                                    ↓
                     Next.js static export to out/
                                    ↓
                        gh-pages branch → GitHub Pages
```

| Path                                              | Purpose                                                                   |
| ------------------------------------------------- | ------------------------------------------------------------------------- |
| `.pages.yml`                                      | What Pages CMS exposes: four groups matching `lib/navigation.ts`, fixed   |
|                                                   | `file` entries (`operations: false`), fields scoped per page, media       |
|                                                   | library over `public/photos/`                                             |
| `content/<slug>.md`                               | One page per file: `title`, optional SEO `description`, body, structured  |
|                                                   | `sections`/`instructors` in front matter. `home.md` is the site root      |
| `content/club.yml`                                | Sessions, practice slots and venues, validated at build                   |
| `content/layout.yml`                              | Header and footer texts                                                   |
| `lib/content.ts`                                  | Loads and validates the Markdown; a bad save fails the build              |
| `lib/club-*.ts`                                   | Load, validate and shape the club data (current session, venue cards)     |
| `lib/navigation.ts`                               | Menu and footer groups; a page missing from the menu fails the build      |
| `lib/calendar.ts`, `lib/ics.ts`, `lib/events*.ts` | Calendar embed, ICS parsing, events manifest and sync                     |
| `lib/photos.ts`, `lib/photo-sync.ts`              | Home gallery from `public/photos/manifest.json`; sync decisions           |
| `lib/page-photos.ts`                              | Markdown photos rendered as cards with intrinsic dimensions               |
| `lib/site-origin.ts`                              | The public origin for canonical/social/JSON-LD URLs — one line changes at |
|                                                   | cutover (`NEXT_PUBLIC_SITE_ORIGIN` for previews)                          |
| `lib/seo.ts`, `lib/schema.ts`                     | Per-page metadata; the club's JSON-LD `Organization`                      |
| `app/[slug]/page.tsx`                             | Static dispatcher over typed page components in `app/components/pages/`   |
| `app/sitemap.ts`, `app/robots.ts`                 | Sitemap and robots.txt, absolute addresses                                |
| `tools/`                                          | Export check, Pages deploy, smoke, og-image, photo and events sync        |
| `docs/`                                           | This plan, the photo pipeline, photo placement, migration notes           |

## French first, English later

French is the source language. `.pages.yml` declares `fr` default and `en` as a
paired locale, so Pages CMS shows a language menu on every entry and a translation
starts from a copy of the French file. English files will live at
`content/en/<slug>.md`, paired by the same slug; none exist yet, and the site does
not load `content/en/` at all — no routing, no fallback.

The intended fallback, when implemented: serve the English file if it exists,
otherwise show the French page marked as French and explain the fallback. Never a
silent machine translation, never a hidden French page, and an incomplete
translation never replaces the complete French one. Language links must preserve
the current page; the route shape, canonical links and `hreflang` will be decided
with the information architecture.

## Events and the calendar

The home page leads with upcoming practices and events: a responsive Google
Calendar embed (month mode, `lib/calendar.ts`) above a « Prochaines activités »
card fed by `public/events.json` — a manifest a daily GitHub Action
(`tools/events-sync.ts`) builds from the calendar's public ICS feed, expanding the
weekly practice recurrences (`lib/ics.ts`) at build time. Only a calendar intended
for public viewing may be embedded; a private members calendar must not be made
public to satisfy the integration. The sync is graceful on failure (the last good
manifest stays), and an empty or stale (7+ days) manifest shows the club's Facebook
page and email instead of a blank card — the calendar goes quiet between sessions.
Refresh it by hand with `yarn events`.

## Open questions

1. When does `compagniemedievale.ca` move? DNS and the WordPress site are
   unchanged; redirects and cutover wait on the club's approval of the new site.
   Technically it is one line in `lib/site-origin.ts`.
2. What needs an English translation first, and do we ever turn on `content/en/`?
3. Where do contact-form submissions go, if a form returns? The migrated contact
   page lists email, phone and social links; the old Jetpack form and MailChimp
   signup could not come along.
4. Should dependency auditing become a CI gate? A production audit is clean; the
   only high advisories are dev-only (`vite → fsevents → node-gyp → tar`).
