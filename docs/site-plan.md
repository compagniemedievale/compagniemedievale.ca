# Club site plan

## Goal and current scope

We are testing the publishing workflow before we design or migrate the club site. The bootstrap contains one French Markdown entry, one Next.js page and a deployment to GitHub Pages. It is a hello-world test, not a proposed visual design or a replacement for the current site at <https://compagniemedievale.ca/>.

The public repository is <https://github.com/compagniemedievale/compagniemedievale.ca>. The test site is <https://compagniemedievale.github.io/compagniemedievale.ca/>. The local clone is `~/github/compagnie-medievale`, registered as the `compagnie-medievale` bise project.

## Decisions

- We use a public repository because the site content is public and GitHub Pages can host the static export without a paid plan. Do not commit member details, private calendar events, credentials or unpublished personal information.
- We use Next.js with `output: 'export'` because the site must run entirely on static hosting. Build-time React rendering and Markdown loading produce files in `out/`; no Next.js server, API routes, server actions, middleware or runtime secrets are required or deployed.
- We use GitHub Actions and the official Pages artifact deployment because a commit should run checks, build the site and publish the verified files without manual copying.
- We use Pages CMS because editors can be invited by email without creating GitHub accounts. The GitHub owner connects the repository once. Editors then change the content exposed in `.pages.yml`, and each save becomes a Git commit. Pages CMS is an external editing service; it is not a server component of the public site.
- The club's repeating data — session date ranges, practice slots, venues with their Maps links and getting-there notes — lives in `content/club.yml` (Pages CMS entry **Données du club**), not in free text on each page. The footer and the home hero show the current session, picked at build time; the daily events-sync rebuild switches summer/regular by itself, with no client JS. Tariffs deliberately stay free text on the Horaires & tarifs page (user's decision, 2026-12-04).
- We keep Markdown in Git so the content remains portable. Sveltia CMS is the fallback if the club rejects the Pages CMS editing experience. We have not configured Sveltia; its GitHub authentication and editor access would need a separate decision.
- We will redesign the site for mobile use. Single-page versus multiple-page navigation is not a constraint, so we can choose the structure after we inventory the content.

## Organization and logo

We transferred the repository to the `compagniemedievale` organization on GitHub Free and renamed it `compagniemedievale.ca`. `SBoudrias` remains an organization administrator. The clone path and bise project name above stay unchanged, and the clone fetches over HTTPS and pushes over SSH.

The organization avatar uses the actual club logo. We found it on the club home page, where the structured data identifies it as the organization logo:

- Source page: <https://compagniemedievale.ca/>
- Source image: <https://compagniemedievale.ca/wp-content/uploads/2020/07/cropped-logo_cm_02_a.jpg>
- Original 512 × 512 JPEG: [`assets/club-logo-source.jpg`](assets/club-logo-source.jpg)
- Square 512 × 512 PNG for the GitHub avatar: [`assets/compagniemedievale-logo.png`](assets/compagniemedievale-logo.png)

We converted the JPEG to PNG without cropping or resizing. The user created the organization and uploaded the avatar; we verified that the public organization avatar shows the club emblem. The copy in Downloads is `~/Downloads/compagniemedievale-logo.png`. These files are retained for the organization setup, not added to the hello-world page as a design change.

The repository name matches the existing `compagniemedievale.ca` domain, but the test site still uses the GitHub Pages URL. We have not changed DNS, configured a custom domain or replaced the current club site.

## Architecture

```text
Editor → hosted Pages CMS → GitHub App → commit on main
                                            ↓
                               GitHub Actions quality checks
                                            ↓
                               Next.js static export to out/
                                            ↓
                                      GitHub Pages
```

The initial code stays in one package because a monorepo would add overhead without separating any useful responsibilities yet.

| Path                                        | Purpose                                                                                                                                                                                                                                                                                                                     |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.pages.yml`                                | Pages CMS sidebar organized into four IA groups matching `lib/navigation.ts` (**Site & données**, **Cours & disciplines**, **Le club**, **S'équiper & lire**), with every page exposed as a fixed `file` entry (`operations: false`) carrying only the fields that belong to that page.                                     |
| `content/<slug>.md`                         | One page per file: YAML `title`, an optional SEO `description`, an introductory Markdown body, and the repeating structures in front matter (`sections` for the cards, `instructors` for the team). `home.md` is the site root; every other file is served at `/<slug>/`.                                                   |
| `public/documents/`                         | Public club documents the migrated pages link to, such as the participant contract.                                                                                                                                                                                                                                         |
| `lib/content.ts`                            | Loads, lists and validates the Markdown during the build. A missing or empty title/body, or malformed structured front matter, fails the build instead of publishing a blank or broken page.                                                                                                                                |
| `content/club.yml`                          | The club's repeating data — session date ranges, practice slots (day, time, venue key), venues with name, address, Maps link, season and getting-there notes — edited in Pages CMS as **Données du club**. Validated at build: an unknown venue key, a session without slots, inverted or overlapping dates fail the build. |
| `lib/club-metadata.ts`                      | Loads and validates `club.yml` during the build.                                                                                                                                                                                                                                                                            |
| `lib/club-schedule.ts`                      | Picks the current session — the one covering today, else the next upcoming, else the last — and shapes its slots for the footer and the home hero. The site rebuilds daily (events sync), so the summer/regular switch happens by itself; no client JS.                                                                     |
| `app/page.tsx`                              | Renders the validated home title and Markdown. Raw HTML is skipped and unsafe link protocols are filtered by `react-markdown`.                                                                                                                                                                                              |
| `app/[slug]/page.tsx`                       | Thin static-export dispatcher selecting a typed page component (`TeamPage`, `DisciplinePage`, `CoursesOverviewPage`, `ContactPage`, or `StandardPage` fallback for general and CMS-added pages) under `app/components/pages/`; also emits each page's metadata (title, description, canonical, social tags).                |
| `lib/site-origin.ts`                        | The site's public origin for every absolute address (canonical, Open Graph, Twitter, JSON-LD): the club's GitHub Pages URL until the domain cutover, then `compagniemedievale.ca` — one line to change (or `NEXT_PUBLIC_SITE_ORIGIN`), with the build base path (`NEXT_PUBLIC_BASE_PATH`) for PR previews.                  |
| `lib/seo.ts`                                | The metadata of every page: title, description from the front matter, canonical and social tags (Open Graph + Twitter), all at absolute addresses built from `lib/site-origin.ts`.                                                                                                                                          |
| `lib/schema.ts`                             | The club's JSON-LD (schema.org `Organization`): the logo, the public social profiles. Emitted once in `app/layout.tsx`.                                                                                                                                                                                                     |
| `app/sitemap.ts`, `app/robots.ts`           | The sitemap and robots.txt emitted into the static export, at absolute addresses.                                                                                                                                                                                                                                           |
| `public/og-image.jpg`, `public/og-home.jpg` | The 1200×630 social cards (og:image, twitter card): the home page shares the training-row photo (`og-home.jpg`), every other page the longsword exchange (`og-image.jpg`), both generated from club photos by `tools/og-image.ts` during `yarn build`.                                                                      |
| `app/globals.css`                           | Readable system type, a narrow reading column and small-screen wrapping; no design system or brand treatment.                                                                                                                                                                                                               |
| `next.config.ts`                            | Static export, trailing slashes and `/compagniemedievale.ca` as the project Pages base path.                                                                                                                                                                                                                                |
| `.github/workflows/ci.yml`                  | Quality checks, export verification, artifact deployment and live smoke test.                                                                                                                                                                                                                                               |
| `docs/cms-trial.md`                         | Owner setup and the editor acceptance test.                                                                                                                                                                                                                                                                                 |

The app does not call any model provider. If we add model-assisted tooling later, all model access must go through the Datadog AI gateway.

## French first, with optional English translations

French is the source language. It lives at the plain path — `content/<slug>.md` for pages, `content/club.yml` for the club data — with no language folder or suffix (user's decision, 2026-12-05). `.pages.yml` declares `i18n` with `fr` as the default and `en` as a paired locale: Pages CMS shows a language menu on every entry, with English marked Missing until a translation exists, and a translation starts from a copy of the French file. English files will live at `content/en/<slug>.md`, paired by the same slug; none exist yet.

When someone requests an English page, we will use the English file if it exists. Otherwise, we will show the French content for that page, mark the content language as French and explain the fallback. We will not silently machine-translate text or hide an otherwise available French page. Each translated page needs its own title and body; a deliberately incomplete translation should not replace the complete French page. The site does not load `content/en/` at all yet: no routing, no fallback — that stays a future decision recorded here.

Language links must preserve the current page. We will decide the final route shape, canonical links and `hreflang` entries with the information architecture.

## Google Calendar near the top of the new home page

Upcoming practices and events should be front and center on mobile, before long introductory copy. We will start with a responsive embed of a dedicated public Google Calendar, using agenda mode on small screens and an ordinary link to open or subscribe to the calendar. Google serves the event data, so calendar updates do not require a site rebuild or a server.

The calendar embed is live (`lib/calendar.ts`), in month mode. Above it, the « Prochaines activités » card summarizes the next events from the calendar's public ICS feed: a daily GitHub Action (`tools/events-sync.ts`) fetches the feed, expands the weekly practice recurrences (`lib/ics.ts`, no runtime dependency) and commits a manifest (`public/events.json`) the home page reads at build time. The action is graceful on failure — the last good manifest stays — and the card treats an empty or stale (7+ days) manifest as a first-class state: it shows the club's Facebook page and email instead of a blank card, because the calendar goes quiet between sessions. Venue addresses in the card link to the exact club venues (`lib/venues.ts`).

Only a calendar intended for public viewing may be embedded. We need its public calendar ID, intended time zone, publishing permissions and a decision about which events belong there. A private members calendar must not be made public to satisfy the integration. The embed creates requests to Google; we will check the club privacy requirements before enabling it.

If the embed is not readable or accessible enough, we can assess a browser-only Calendar API view of that public calendar. That alternative needs a browser-visible, referrer-restricted API key and a quota decision. We will not put a secret in the bundle or proxy calendar data through a server. We have not added a calendar integration to this hello-world test because the club has not supplied the public calendar yet.

## Mobile-first redesign

The art direction is decided and implemented: **Option D · Atelier Moderne** (locked by the user from the v3 direction board). A light stone reading surface (`#F5F4F0`) with white cards (`#FFFFFF`), dark structural bands (`#141413`) carrying the white club seal (the vector logo, painted through `currentColor`), engraved white-line friezes as transitions between sections, terracotta accents (`#B83A2D` on light, `#D44B3C` on dark), and Fraunces + Inter self-hosted through `next/font/local` (no Google Fonts requests at runtime). The strict rules hold: no text over images — photographs stay in their own white cards with captions below — and every page renders at 320–430 CSS pixels without sideways scrolling, with comfortable touch targets, accessible link contrast and `prefers-reduced-motion`-safe transitions.

The header and footer cover all 18 migrated pages, grouped by section (cours & disciplines, club, équipement & lecture, références & contact). The mobile menu is a native `<details>` element and the current page is marked with `aria-current="page"`; the exported site therefore ships no client-side JavaScript of its own. The menu data lives in `lib/navigation.ts`, guarded at build time: a page missing from the menu, or a menu entry with no Markdown behind it, fails the build instead of shipping a broken link.

## Development and quality checks

We follow the relevant setup in `SBoudrias/cocktails`: Node 24+, Yarn 4.18.0 with `node-modules` linking, strict TypeScript, type-aware oxlint, oxfmt, Knip, Vitest with V8 coverage, Next.js static export, and `SBoudrias/fast-setup-node` pinned to the same commit in CI. We do not copy the recipe schemas, monorepo orchestration, PWA checks, Codecov integration or content-specific workflows because they do not apply to this trial.

```sh
corepack yarn install --immutable
corepack yarn dev
# Open http://localhost:3000/compagniemedievale.ca/

corepack yarn lint   # Next route types, TypeScript, oxlint, oxfmt check
corepack yarn knip   # Unused code and dependencies
corepack yarn test   # Content validation and page rendering, with coverage
corepack yarn build  # Export, then check rendered CMS content and local asset paths
```

CI runs on pushes to `main`, pull requests and manual dispatch. Publication happens only from `main`, after every check succeeds. The deploy job uses short-lived GitHub credentials with Pages write permission; no stored deployment token is required. The smoke test waits for the deployed commit marker and checks that the home page and referenced Next.js assets return HTTP 200. A failed build leaves the previously published site in place. The Pages CMS App still needs write access to `main` for the direct-save trial.

We exclude `content/**` from oxfmt because Pages CMS writes Markdown for nontechnical editors. A normal CMS save must not fail because its line wrapping or front matter differs from our source-code formatting. Content still passes title/body validation and the export check on every build.

### Dependency audit at bootstrap

On 2026-12-03, `corepack yarn npm audit --all --recursive --environment production --severity high` reported no high or critical advisories for production dependencies. The full audit still reports high-severity advisories for `tar@7.5.24` through the development-only chain `vite → fsevents → node-gyp → tar`. This chain supports the optional macOS file watcher; it is not deployed in the static site. We have not forced an incompatible major-version override of `tar`. We should recheck the upstream tooling before expanding the project; the CI checks above do not include a dependency-audit gate.

## Open questions after the trial

1. Do the owner and an email-only editor find Pages CMS comfortable enough to use?
2. Which public Google Calendar should appear, in what time zone, and which events may be public?
3. Which existing content should move, which pages should exist, and what needs an English translation first?
4. What brand assets, photos, contact details and accessibility requirements should guide the redesign?
5. Who can publish, who reviews changes, and should direct publishing remain the rule after the trial?
6. When should `compagniemedievale.ca` move? The current domain and DNS are unchanged; we will decide redirects and cutover only after the community approves the new site.

## Reference documentation

- [Reference project](https://github.com/SBoudrias/cocktails)
- [Next.js static exports](https://nextjs.org/docs/app/guides/static-exports)
- [Custom GitHub Pages workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)
- [Pages CMS quick start](https://pagescms.org/docs/quick-start/)
- [Pages CMS collections and files](https://pagescms.org/docs/configuration/content/)
- [Pages CMS email collaborators](https://pagescms.org/docs/guides/collaborators/)
- [Google Calendar website embed](https://support.google.com/calendar/answer/41207)
