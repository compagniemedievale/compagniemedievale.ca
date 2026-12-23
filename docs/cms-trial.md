# Pages CMS

The club's editors change the site through Pages CMS at <https://app.pagescms.org/> —
no GitHub account, no local tooling. This file records what the editing flow is and
what was verified; the configuration itself lives in [`.pages.yml`](../.pages.yml).

The editors' tutorial is the repository wiki, in French, one page per task:
<https://github.com/compagniemedievale/compagniemedievale.ca/wiki>. It names the
French labels this configuration sets (a page name, a field label, a group) and
shows the service's own English buttons. **Rename a label or a group here and the
wiki page that names it has to follow** — a search of the old word in the wiki
finds the pages to update. Screenshots are dated on each page; recheck them once a
year or when Pages CMS changes its layout.

## The flow

1. An editor opens Pages CMS, picks **Contenu (français)** or **Pages**, edits,
   and saves.
2. The save is a commit on `main` with the editor's name on it.
3. CI checks the content, builds the export and publishes it; the change is live
   a few minutes later. A failed check keeps the previously published site.

Editors revise existing pages; creating, renaming or deleting routes stays a
developer change (`operations: false` in `.pages.yml`). Images upload through the
media library over `public/photos/` — an instructor portrait is an image field;
an upload keeps whatever name Pages CMS gives it, and the build's photo pass
(`tools/photo-normalize.ts`) brings it into the club pipeline. Nobody types a
file path, and no filename convention decides how a photo is shown: the field it
lands in does.

## Keys that link the data

Data in `content/club.yml` refers to itself by a fixed key, not by a name: a
session's key (`standard`, `ete`), a venue's key (`st-brendan`,
`centre-du-plateau`, …). A slot picks its venue by that key, an Horaires & tarifs
card picks its session by that key, and the public calendar matches its event
locations against the venue keys (`lib/venues.ts`). In Pages CMS, every field
that stores a key is a `select` whose `options.values` are `{ value, label }`
objects: the editor reads a human label (« Été », « Parc du Père Marquette »)
while the file keeps the key. The lists' collapsed summaries show stored values,
so they show the venue's `name` and the session's dates rather than the raw key.
Editing a venue's name, address or text is free; changing a key is a developer
change — the site holds both lists closed (`lib/club-metadata.ts`) and the build
refuses a key it does not know.

## What a bad save does

A missing title, an empty page, malformed structured front matter (a card without
its heading, an unsafe link, raw HTML, a portrait outside `/photos/`), or a photo
the site does not have — each **fails the build instead of publishing**. Fix the
content and save again; the failed run is visible in
[Actions](https://github.com/compagniemedievale/compagniemedievale.ca/actions).
To undo a published edit, restore the text in Pages CMS and save: the correction
is a new commit, and the history stays.

## Access

The owner manages collaborators from inside the Pages CMS project (**Collaborators
→ Invite collaborator**); email-only editors need no GitHub account. Never weaken
GitHub repository permissions as a workaround for a missing invitation, and never
paste tokens into the configuration or the Markdown. The official instructions:
<https://pagescms.org/docs/guides/collaborators/>.

## What was verified

The hosted service is the editing path — no GitHub App installation and no local
instance are needed. The full round trip (edit → commit → checks → publish → live
page) has been driven and verified end-to-end, including portrait uploads and body
images from the media library, in December 2026. Sveltia CMS remains the recorded
fallback if the club rejects the editing experience (see
[`site-plan.md`](site-plan.md)).
