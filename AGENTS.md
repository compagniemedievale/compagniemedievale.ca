# AGENTS.md

Working conventions for coding agents in this repository: a public, French-first
static site (Next.js export to GitHub Pages) for the Compagnie médiévale.
[`README.md`](README.md) is the human tour of the repo; [`docs/site-plan.md`](docs/site-plan.md)
holds the decisions and the open questions, and this file must stay consistent
with them. Where the docs and the code disagree, the code wins.

## Flow: trunk

- Work lands on `main`. No `dev` branch, no long-lived feature branch. Run the gates,
  then commit: `main` is the integration branch and CI runs on it after the push.
- Never force-push, rebase or amend `main`. Commit messages: a short imperative
  subject line (about 55 characters), details in the body.
- The repository is public. Never commit secrets, tokens, credentials, member
  details, private calendar events or unpublished personal information — and nothing
  that has to run per request (no API routes, server actions, middleware or server
  components).

## Gates

Every change passes all of these before it lands. CI runs the same commands.

```sh
yarn lint    # = yarn typecheck + oxlint . --type-aware + oxfmt . --check
yarn test    # Vitest with coverage
yarn knip    # unused code and dependencies; must report nothing
yarn build   # static export, then tools/verify-export.ts
```

- `yarn lint` checks only; `yarn format` rewrites files. Linting is `oxlint` and
  formatting is `oxfmt` — not ESLint or Prettier.
- `yarn test` enforces **100% coverage** on the files listed in
  [`vitest.config.ts`](vitest.config.ts). New untested branches fail the gate.
- The jscpd gate on PRs fails only on clones the PR introduces; pre-existing
  duplication is tolerated. Share a function instead of copy-pasting it.
- Hooks: pre-commit autofixes staged files (`nano-staged`), pre-push runs
  `yarn lint && yarn test`. Never bypass them with `--no-verify`.
- `yarn dev` under the dotted base path loops in the dev server. Preview with
  `NEXT_PUBLIC_BASE_PATH= yarn dev` (see README).

## Constraints

- **French first.** French lives at the plain path; English translations will pair
  by slug under `content/en/<slug>.md` and are not served yet. A missing translation
  must fall back to the French page marked as French — never a machine translation,
  never a hidden French page.
- **Content is data, not code.** Markdown and YAML live in `content/`, mirrored by
  [`.pages.yml`](.pages.yml) for Pages CMS. `content/**` is ignored by oxfmt and
  knip: leave that exclusion alone, so a CMS save never fails CI on formatting.
- **Never publish a blank or broken page.** Every `content/<slug>.md` needs a
  non-empty `title` and a non-empty body (or structured sections); validation lives
  in [`lib/content.ts`](lib/content.ts) and fails the build. Filenames are URL slugs
  (`/^[a-z0-9]+(?:-[a-z0-9]+)*$/`).
- **Render Markdown safely.** `react-markdown` with `skipHtml`: raw HTML is skipped
  and unsafe link protocols are filtered. Keep it that way.
- **No text over images.** Photographs belong in their own cards with captions
  below; never place text on top of an image.
- **Mobile first.** 320–430 CSS pixels, comfortable touch targets, readable without
  zooming, no sideways scrolling.
- **Public calendar only.** `lib/calendar.ts` embeds a public Google Calendar.
  Never a private or members-only calendar, and never a secret in the client bundle.

## Layout

| Path                   | What it is                                                 |
| ---------------------- | ---------------------------------------------------------- |
| `app/page.tsx`         | The home route, rendered from `content/home.md`            |
| `app/[slug]/page.tsx`  | Every other page, from `content/<slug>.md` (static params) |
| `app/components/`      | Page components and shared UI                              |
| `lib/navigation.ts`    | The menu and footer groups; menu/content drift fails build |
| `lib/content.ts`       | Content loading and validation                             |
| `lib/club-metadata.ts` | Club data (`club.yml`) loading and validation              |
| `lib/club-schedule.ts` | Current-session selection and practice-slot summaries      |
| `lib/calendar.ts`      | Public Google Calendar embed + ICS feed URLs               |
| `lib/ics.ts`           | Pure ICS parsing and weekly recurrence expansion           |
| `lib/events.ts`        | Events manifest reading, staleness guard, French labels    |
| `lib/photos.ts`        | The home gallery, from `public/photos/manifest.json`       |
| `lib/page-photos.ts`   | Markdown photos rendered as cards, with dimensions         |
| `lib/photo-sync.ts`    | Photo-sync decisions: what enters, stays, is excluded      |
| `lib/site-origin.ts`   | The public origin: one line to change at domain cutover    |
| `lib/seo.ts`           | Per-page metadata, canonical and social tags               |
| `content/`             | The French Markdown, one file per page (home at the root)  |
| `content/club.yml`     | Club data: sessions, practice slots, venues                |
| `content/layout.yml`   | Header and footer texts                                    |
| `public/photos/`       | The club's photos (see `docs/photos.md`)                   |
| `public/documents/`    | Public PDFs served as-is                                   |
| `tools/`               | Build, deploy, sync and check scripts                      |
| `docs/`                | Site plan, photo pipeline, photo placement                 |
| `next.config.ts`       | Static export, base path, trailing slashes                 |

## Deployment

Push `main`; CI builds, verifies and publishes the export to the `gh-pages` branch
([`tools/gh-pages.ts`](tools/gh-pages.ts)), then smoke-checks the live URL. PR previews
build under `/compagniemedievale.ca/pr-preview/pr-N`. Nothing to do by hand.
