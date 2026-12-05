# compagniemedievale.ca

The club site for the Compagnie médiévale, a historical fencing club in Québec. It is a
French-first static site: French is the source language, with optional English
translations at `content/en/<slug>.md` planned but not implemented yet.

The repository is public and the site is published on GitHub Pages. Non-technical
editors change the club's text through Pages CMS, and every save is a commit.

The site at <https://compagniemedievale.ca/> is the club's current WordPress site and
is unchanged. This repository is being built as its replacement; see
[`docs/site-plan.md`](docs/site-plan.md) for the decisions and open questions.

## Stack

- **Next.js 16** in static export mode (`output: 'export'`): the build writes plain files
  to `out/`, and nothing runs on a server. No API routes, server actions, middleware or
  runtime secrets.
- **React 19** and **TypeScript** (strict), with Markdown rendered by `react-markdown`
  and front matter parsed by `gray-matter`.
- **Node 24+** and **Yarn 4** (`nodeLinker: node-modules`). Dependencies are pinned to
  exact versions; Dependabot opens grouped weekly PRs.
- **Pages CMS** for editing, configured in [`.pages.yml`](.pages.yml).
- **GitHub Actions** for checks, the export, and deployment to the `gh-pages` branch.

The site is served from a project Pages path, so the app is built under the base path
`/compagniemedievale.ca` (see [`next.config.ts`](next.config.ts)). PR previews override
it with `NEXT_PUBLIC_BASE_PATH`.

## Working on the site

```sh
corepack yarn install --immutable
corepack yarn dev        # dev server on http://localhost:3000
corepack yarn lint       # Next route types, TypeScript, oxlint, oxfmt --check
corepack yarn events    # refresh public/events.json from the club calendar
corepack yarn test       # Vitest with coverage (100% thresholds)
corepack yarn knip       # unused code and dependencies
corepack yarn build      # static export, then tools/verify-export.ts
corepack yarn format     # rewrite files with oxfmt
```

`yarn lint` is three gates in one: `yarn typecheck` (`next typegen && tsc --noEmit`),
`oxlint . --type-aware`, then `oxfmt . --check`. It does not rewrite files; run
`yarn format` for that.

`yarn test` enforces 100% coverage on `lib/content.ts`, `lib/calendar.ts`,
`app/page.tsx` and `app/[slug]/page.tsx` (thresholds in
[`vitest.config.ts`](vitest.config.ts)).

`yarn build` runs the static export and then
[`tools/verify-export.ts`](tools/verify-export.ts), which re-reads `out/index.html`,
checks that the rendered home content and its `_next` asset paths match the build's base
path, and fails the build otherwise.

### A note on the dev URL

`yarn dev` honours the same base path as the build, but with the dotted
`/compagniemedievale.ca` path the dev server redirects
`/compagniemedievale.ca/` ⇄ `/compagniemedievale.ca` in a loop and serves a 404 at `/`.
That is a Next.js dev-server quirk with dotted base paths, not a site bug: the exported
build and the deployed site are fine.

To preview locally, override the base path with an empty one and open the root:

```sh
NEXT_PUBLIC_BASE_PATH= corepack yarn dev   # http://localhost:3000/
```

## Content

Content is Markdown in Git, so it stays portable. Editors use Pages CMS; a normal save
commits to `main`.

- `content/home.md` — the home page, rendered at the site root by `app/page.tsx`.
- `content/<slug>.md` — every other page, served at `/<slug>/` by `app/[slug]/page.tsx`.
- Each file needs YAML front matter with a non-empty `title` and a non-empty Markdown
  body. [`lib/content.ts`](lib/content.ts) validates both during the build, so a blank
  page fails the build instead of publishing.
- Filenames are URL slugs and must stay lowercase and URL-safe. `app/[slug]/page.tsx`
  enumerates them at build time with `generateStaticParams`.
- Public PDFs (the participant contracts) live in `public/documents/`.

Raw HTML in Markdown is skipped (`<Markdown skipHtml>`) and unsafe link protocols are
filtered by `react-markdown`.

`.pages.yml` organizes the sidebar into four groups matching the site's navigation —
**Site & données** (`home.md`, `club.yml`, `layout.yml`), **Cours & disciplines**,
**Le club**, and **S'équiper & lire** — with each page exposed as a fixed `file` entry
carrying only the fields that belong there (for example, `instructors` only on
**Équipe**, `href` only on **Cours & sources**, `session` only on **Horaires & tarifs**,
typed `block` cards on **Contact**, and simple heading + rich-text cards on standard
pages). All entries set `operations: false`: editors revise existing pages, they cannot
create, rename or delete files, so the CMS never adds a route by accident. It also
configures a **media library** over `public/photos/`: an instructor's `portrait` is an
`image` field, so an editor uploads the file from the form and the public path is written
into the front matter. The picker opens on the library root, so the club's published
photos are visible to reuse, and an upload lands beside them; `tools/photo-normalize.ts`
brings it into the club's photo pipeline (≤ 1400 px, no EXIF, progressive) during the
build. Name a portrait upload `portrait-<name>.jpg` (the shape the seven published
portraits already have): the renderer gives that prefix the face-sized card.

`content/**` is excluded from oxfmt, so a CMS save cannot fail CI because of its line
wrapping or front matter style. Content still passes validation and the export check.

Owner setup and the first end-to-end publish test are in
[`docs/cms-trial.md`](docs/cms-trial.md).

## Deployment

Publication is automatic and only from `main`.

```text
push to main → CI (lint, knip, test, build + verify export)
             → deploy job → tools/gh-pages.ts commits out/ to the gh-pages branch
             → smoke job → tools/smoke.ts checks the live URL
             → GitHub Pages serves the site
```

- **`.github/workflows/ci.yml`** — on pushes to `main`, pull requests and manual runs.
  The `verify` job runs the gates and uploads the verified export as an artifact; the
  `deploy` job downloads exactly that artifact and publishes it to `gh-pages` through a
  scratch clone ([`tools/gh-pages.ts`](tools/gh-pages.ts)), retrying on a fresh clone if
  another writer wins the race; the `smoke` job waits for the deployed commit marker and
  checks that the home page and its assets return HTTP 200.
- **`.github/workflows/preview.yml`** — on each PR push, builds the export under
  `NEXT_PUBLIC_BASE_PATH=/compagniemedievale.ca/pr-preview/pr-N`, publishes it to that
  folder of the same `gh-pages` branch, verifies the preview URL, and links it in a
  single PR comment that is edited in place. The folder is removed when the PR closes.
  Fork PRs get no preview.
- **`.github/workflows/jscpd-gate.yml`** — blocks duplicated code newly introduced by a
  PR (see below).
- **`.github/workflows/dependabot-automerge.yml`** — enables auto-merge on Dependabot PRs.

The deploy job uses short-lived GitHub credentials with Pages write permission; no stored
deployment token is needed. A failed build leaves the previously published site in place.
Production deploys are serialized among themselves by the `gh-pages-writer` concurrency
group; a race with a PR preview writing to the same branch is retried on a fresh clone by
`tools/gh-pages.ts` rather than cancelled mid-publish.

To verify a deployment by hand, run the same check CI does, with the deployed commit:

```sh
GITHUB_SHA=$(git rev-parse HEAD) \
  corepack yarn smoke https://compagniemedievale.github.io/compagniemedievale.ca/
```

## Duplication gate

`jscpd` runs on PRs, comparing the PR's tree against `origin/main` and failing only on
clones that the baseline does not already have. Pre-existing duplication is tolerated.
The exact flags live in `.github/workflows/jscpd-gate.yml`; the bare `yarn jscpd` script
is the plain scan.

## Project files

| Path                                               | What it is                                               |
| -------------------------------------------------- | -------------------------------------------------------- |
| [`docs/site-plan.md`](docs/site-plan.md)           | Decisions, architecture, open questions                  |
| [`docs/cms-trial.md`](docs/cms-trial.md)           | Pages CMS owner setup and the publish test               |
| [`.pages.yml`](.pages.yml)                         | What Pages CMS exposes to editors                        |
| [`next.config.ts`](next.config.ts)                 | Static export, base path, trailing slashes               |
| [`lib/content.ts`](lib/content.ts)                 | Content loading and validation                           |
| [`lib/calendar.ts`](lib/calendar.ts)               | The public Google Calendar embed config                  |
| [`tools/verify-export.ts`](tools/verify-export.ts) | Post-build export check (`yarn build`)                   |
| [`tools/smoke.ts`](tools/smoke.ts)                 | Live-site check (`yarn smoke`, used by CI)               |
| [`tools/gh-pages.ts`](tools/gh-pages.ts)           | Publishes the export and PR previews to `gh-pages`       |
| [`AGENTS.md`](AGENTS.md)                           | Conventions for coding agents working in this repository |

## Constraints

- **No secrets or server code.** The site is a static export on public hosting. Anything
  secret, or anything that must run per request, cannot ship here. All content is public.
- **Never commit private data.** No member details, private calendar events, credentials
  or unpublished personal information.
- **French first.** French is the source language; an English page falls back to the
  French one rather than disappearing, and a deliberately incomplete translation must not
  replace a complete French page.
- **No text over images.** The art direction is being chosen separately; the club's
  photographs stay in their own frames, never behind text.
