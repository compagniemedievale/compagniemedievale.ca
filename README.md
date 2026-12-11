# compagniemedievale.ca

The club site for the Compagnie médiévale, a historical fencing club in Montréal.
It is a French-first static site: plain files, no server, published on GitHub Pages
at <https://compagniemedievale.github.io/compagniemedievale.ca/>. The club's current
WordPress site at <https://compagniemedievale.ca/> is unchanged; this repository is
its replacement.

## Quick start

You need Node 24+ and Yarn 4 (comes with corepack).

```sh
corepack yarn install --immutable
NEXT_PUBLIC_BASE_PATH= corepack yarn dev   # open http://localhost:3000/
```

The site serves from a project Pages path, so the build adds a base path
(`/compagniemedievale.ca`, set in `next.config.ts`). The dev server chokes on that
dotted path and loops between URLs — the empty override above sidesteps it. The
exported build and the live site are fine.

## Commands

```sh
yarn lint     # typecheck + oxlint + oxfmt --check (checks only)
yarn format   # rewrite files with oxfmt
yarn test     # Vitest, 100% coverage thresholds (vitest.config.ts)
yarn knip     # unused code and dependencies; must report nothing
yarn build    # static export, then tools/verify-export.ts
yarn events   # refresh public/events.json from the club calendar
yarn photos   # refresh the Instagram gallery (manual; see docs/photos.md)
```

CI runs the same gates on every push and pull request.

## Content

Every page is a Markdown file in `content/`, edited through Pages CMS (configured in
[`.pages.yml`](.pages.yml)). Editors are invited by email, need no GitHub account,
and every save is a commit on `main` that goes live once the checks pass.

- `content/home.md` renders at the site root; `content/<slug>.md` serves at `/<slug>/`.
- A file needs a non-empty `title` in its front matter and a non-empty body (or
  structured sections). The build fails rather than publishing a blank or broken
  page — malformed front matter, a missing photo or an unsafe link all block it.
- Filenames are URL slugs: lowercase and URL-safe. Editors revise existing pages;
  creating, renaming or deleting routes is a developer change.
- The club's repeating data — session dates, practice slots, venues — lives in
  `content/club.yml`, not in page text. Header and footer texts live in
  `content/layout.yml`.
- Public PDFs (the participant contracts) are in `public/documents/`; photos are in
  `public/photos/` (see [`docs/photos.md`](docs/photos.md)).

Raw HTML in Markdown is skipped and unsafe link protocols are filtered
(`react-markdown` with `skipHtml`).

## Deployment

Push to `main` — that is all. CI runs the gates, builds the export,
[`tools/gh-pages.ts`](tools/gh-pages.ts) commits it to the `gh-pages` branch, and a
smoke job checks the live URL. A failed build leaves the previous site in place.
Pull requests get a preview at `/compagniemedievale.ca/pr-preview/pr-N`.

Moving to the real domain `compagniemedievale.ca` is one line in
[`lib/site-origin.ts`](lib/site-origin.ts) — still waiting on the club's go.

## Docs

- [`docs/site-plan.md`](docs/site-plan.md) — the decisions and open questions
- [`docs/photos.md`](docs/photos.md) — the photo pipeline and its rules
- [`docs/photo-placement.md`](docs/photo-placement.md) — how photos sit on pages

## Constraints

- **No secrets, no server code.** The site is a static export on public hosting:
  anything secret, or anything that must run per request, cannot ship here.
- **Never commit private data**: member details, private calendar events,
  credentials, unpublished personal information.
- **French first.** English translations will pair by slug under `content/en/` and
  are not served yet.
- **No text over images**: photos live in their own cards with captions below.
- **Public calendar only** ([`lib/calendar.ts`](lib/calendar.ts)).
