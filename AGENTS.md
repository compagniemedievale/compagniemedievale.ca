# AGENTS.md

Working conventions for coding agents in this repository. It is a public, French-first
static site (Next.js export to GitHub Pages) for the Compagnie médiévale. Read
[`docs/site-plan.md`](docs/site-plan.md) before changing the site's shape; it holds the
decisions and the open questions, and this file must stay consistent with it.

## Flow: trunk

- Work lands on `main`. There is no `dev` branch and no long-lived feature branch.
- Run the gates locally, then commit. We do not open a PR for every change: `main` is
  the integration branch, and CI runs on it after the push.
- Never force-push, rebase or amend `main`. Commit messages: a short imperative subject
  line (about 55 characters) that says what changed, details in the body.
- The repository is public. Never commit secrets, tokens, credentials, member details,
  private calendar events or unpublished personal information — and nothing that has to
  run per request (no API routes, server actions, middleware or server components).

## Gates

Every change must pass all of these before it lands. CI runs the same commands.

```sh
yarn lint    # = yarn typecheck + oxlint . --type-aware + oxfmt . --check
yarn test    # Vitest with coverage
yarn knip    # unused code and dependencies; must report nothing
yarn build   # static export, then tools/verify-export.ts
```

- `yarn typecheck` is `next typegen && tsc --noEmit`. TypeScript is strict.
- Linting is `oxlint`, not ESLint; formatting is `oxfmt`, not Prettier. Rules live in
  [`.oxlintrc.json`](.oxlintrc.json), formatting in [`.oxfmtrc.json`](.oxfmtrc.json).
- `yarn lint` checks only. Run `yarn format` (or `yarn oxfmt <file>`) to rewrite files.
- `yarn test` enforces **100% coverage** on `lib/content.ts`, `lib/calendar.ts`,
  `app/page.tsx` and `app/[slug]/page.tsx` (thresholds in
  [`vitest.config.ts`](vitest.config.ts)). New untested branches fail the gate.
- `yarn knip` must report zero findings. Its entries and ignores are in
  [`knip.json`](knip.json).
- `yarn build` ends with [`tools/verify-export.ts`](tools/verify-export.ts), which fails
  if the export drops the home content or references an asset outside the build's base
  path.
- **jscpd** runs on PRs (`.github/workflows/jscpd-gate.yml`) and fails only on clones the
  PR introduces relative to `origin/main`; pre-existing duplication is tolerated. Avoid
  copy-pasting a function instead of sharing it.
- Hooks: a pre-commit hook runs `nano-staged` ([`nano-staged.js`](nano-staged.js)),
  which autofixes staged files with `oxfmt` and `oxlint --fix`; a pre-push hook runs
  `yarn lint && yarn test`. Do not bypass them with `--no-verify`.

## Constraints

- **French first.** French is the source language. Optional English translations would
  live at `content/en/<slug>.md`, paired by the same slug, and a missing translation
  falls back to the French page marked as French — never a silent machine translation and
  never a hidden French page. Routing and the fallback are not implemented yet.
- **Content is data, not code.** Managed Markdown lives in `content/`, mirrored by
  [`.pages.yml`](.pages.yml) for Pages CMS. `content/**` is ignored by oxfmt and by knip:
  leave that exclusion alone, so a CMS save never fails on line wrapping or front matter.
- **Validate content, never publish a blank page.** Every `content/fr/<slug>.md` needs a
  non-empty `title` in YAML front matter and a non-empty Markdown body. Loading and
  validation live in [`lib/content.ts`](lib/content.ts); filenames are URL slugs
  (`/^[a-z0-9]+(?:-[a-z0-9]+)*$/`) and must stay URL-safe.
- **Render Markdown safely.** `react-markdown` is used with `skipHtml`: raw HTML is
  skipped and unsafe link protocols are filtered. Keep it that way.
- **No text over images.** The art direction is being chosen separately (see
  `docs/site-plan.md`). Photographs and engravings belong in their own frames; do not
  place text on top of an image.
- **Mobile first.** Start at 320–430 CSS pixels, keep touch targets comfortable, text
  readable without zooming, and no sideways scrolling.
- **Public calendar only.** `lib/calendar.ts` embeds a public Google Calendar. Never put
  a private or members-only calendar there, and never an API key or other secret in the
  client bundle.

## Layout

| Path                     | What it is                                                    |
| ------------------------ | ------------------------------------------------------------- |
| `app/page.tsx`           | The home route, rendered from `content/fr/home.md`            |
| `app/[slug]/page.tsx`    | Every other page, from `content/fr/<slug>.md` (static params) |
| `app/layout.tsx`         | Root layout and metadata (`<html lang="fr">`)                 |
| `app/globals.css`        | Global styles                                                 |
| `lib/content.ts`         | Content loading and validation                                |
| `lib/club-metadata.ts`   | Club data (`club.yml`) loading and validation                 |
| `lib/club-schedule.ts`   | Current-session selection and practice-slot summaries         |
| `lib/club-sections.ts`   | Session and venue cards composed from the club data           |
| `lib/venues.ts`          | Calendar venue matching over the club data's venues           |
| `lib/calendar.ts`        | Public Google Calendar embed + ICS feed URLs                  |
| `lib/ics.ts`             | Pure ICS parsing and weekly recurrence expansion              |
| `lib/events.ts`          | Events manifest reading, staleness guard, French labels       |
| `lib/events-sync.ts`     | Events manifest building and validation                       |
| `tools/verify-export.ts` | Post-build export check (run by `yarn build`)                 |
| `tools/events-sync.ts`   | Daily calendar ICS → `public/events.json` manifest refresh    |
| `tools/smoke.ts`         | Live-site check (`yarn smoke`, used by CI)                    |
| `tools/gh-pages.ts`      | Publishes the export and PR previews to `gh-pages`            |
| `content/fr/`            | The French Markdown, one file per page (home at the root)     |
| `content/fr/club.yml`    | CMS-editable club data: sessions, practice slots, venues      |
| `public/documents/`      | Public PDFs served as-is                                      |
| `next.config.ts`         | Static export, base path, trailing slashes                    |

## Deployment

`main` is deployed: CI builds and verifies the export, `tools/gh-pages.ts` commits `out/`
to the `gh-pages` branch, and a smoke job checks the live URL. PR previews build the same
app under `/compagniemedievale.ca/pr-preview/pr-N` on the same Pages site. Nothing to do
by hand beyond pushing `main`.

`yarn dev` builds under the same base path, but the dotted `/compagniemedievale.ca` path
loops in the Next.js dev server. Preview with `NEXT_PUBLIC_BASE_PATH= yarn dev` and open
`http://localhost:3000/`.
