# Pages CMS publishing trial

## What is ready

The site reads the Markdown and YAML in `content/` during the Next.js build. `.pages.yml` organizes the sidebar into four groups matching the site's navigation — **Site & données** (`home.md`, `club.yml`, `layout.yml`), **Cours & disciplines**, **Le club**, and **S'équiper & lire** — with each file exposed as a fixed `file` entry carrying only the fields that belong to that page (`instructors` only on **Équipe**, `href` only on **Cours & sources**, `session` only on **Horaires & tarifs**, typed `block` cards on **Contact**, and simple heading + rich-text cards on standard pages). Editors can change any existing page, but cannot create, rename or delete entries (`operations: false`): the filename is the URL, so adding or moving a route stays a developer change. Images are uploaded through a media library over `public/photos/`.

Editors upload an instructor portrait from the team page: the **Portrait** field is an image field, so it shows a **Téléverser** (upload) button and a picker over the club's published photos. The picker opens on the library folder itself, so the portraits and photos already published are visible and can be reused; **Téléverser** stores a new file beside them and writes its public path (for example `/photos/portrait-nom.jpg`) into the page's front matter — nobody types a path, and the file is committed with the rest of the save. Name an upload `portrait-<name>.jpg`, the shape the seven published portraits already have: the renderer gives that prefix the face-sized portrait card, and the field's help text repeats the convention. A pass during the build (`tools/photo-normalize.ts`) brings any upload into the club's photo pipeline: long edge ≤ 1400 px, EXIF metadata stripped, progressive JPEG. The description of a portrait (`alt`) is no longer asked for: the instructor's name describes the image, and an existing description is kept if one is written.

The club's public WordPress pages were migrated as editable Markdown: about, practices and their weapon pages, schedule and fees, on-request activities, team, registration policies, equipment advice and its subpages, useful links and contact. Pages that only held a Jetpack contact form or a MailChimp signup keep the underlying details (email, phone, social links) as structured data or plain text, since a static export cannot run those forms.

Alongside the Markdown introduction, pages declare their `sections` cards in front matter as a simple heading + rich-text box (`page-section`), with specialised card shapes scoped strictly to the pages that use them (`course-card` on Cours & Sources for card links, `session-card` on Horaires & Tarifs for session schedules, typed `block` cards on Contact for text/venues/socials, and `page-instructor` on Équipe only). The site reads them and recomposes the page; malformed structure — a missing heading, an unsafe link protocol, raw HTML, a portrait outside `/photos/`, a `## ` left in the body of a page that declares cards — fails the build the same way an empty title does, so a bad save never publishes.

Saving an edit to `main` in Pages CMS creates a commit. GitHub Actions then checks types, lint, source-code formatting, unused code, tests and the static export before deploying to GitHub Pages. CMS Markdown is excluded from source-code formatting, so editors do not need to run a formatter. Content still needs a valid, non-empty title, and a non-empty body unless structured content carries the page. If a check fails, GitHub Pages keeps the last successful deployment; the failed run is visible in Actions.

## Owner setup: these steps need your account

1. Open <https://app.pagescms.org/> and sign in with your `SBoudrias` GitHub account. Complete the sign-in and authorization prompts yourself.
2. Install the Pages CMS GitHub App at <https://github.com/apps/pages-cms/installations/new>. Select the **compagniemedievale organization**, not the personal `SBoudrias` account, and choose **Only select repositories → compagniemedievale.ca**. Review the permissions before accepting. A personal-account installation does not grant access to the transferred organization repository. Manage the organization installation at <https://github.com/organizations/compagniemedievale/settings/installations>. The app needs to write content commits; the public site itself needs no credentials.
3. Return to <https://app.pagescms.org/>, search for `compagniemedievale/compagniemedievale.ca`, open it and select the **main** branch. Confirm that **Contenu (français)** shows **Accueil** with the **Titre** and **Message** fields, and **Pages** with the migrated pages, each opening on a **Titre** and a **Contenu**. The configuration is already committed; do not generate a replacement configuration.
4. Open **Collaborators → Invite collaborator** inside that project. Invite yourself at a second email address first, then invite the club editors after the test succeeds. Email-only editors do not need GitHub accounts. The invitation must be sent by the owner; do not add these editors as GitHub repository collaborators just for this test. The official instructions are at <https://pagescms.org/docs/guides/collaborators/>.

GitHub App installation, sign-in, authorization and editor invitations have not been performed by the bootstrap agent. Keep the app restricted to this repository when possible. The hosted service controls email delivery, collaboration limits and pricing; review its current terms before broader adoption.

## First edit-to-publish test

1. As the owner, open **Contenu (français) → Accueil** in Pages CMS on `main`.
2. Add a recognizable short sentence to **Message**, for example `Test de publication du club réussi.`, then choose **Save**. Keep both the title and message non-empty.
3. Confirm the content commit appears at <https://github.com/compagniemedievale/compagniemedievale.ca/commits/main/>.
4. Open <https://github.com/compagniemedievale/compagniemedievale.ca/actions> and wait for **CI and Pages** on that commit to pass, including **Deploy and verify GitHub Pages**. A save does not publish instantly; the checks and build run first.
5. Open <https://compagniemedievale.github.io/compagniemedievale.ca/> and confirm that the sentence appears. Reload if an older page is cached.
6. Open **Pages → Contact** (or any migrated page), make a small edit and save. Confirm the page appears under `/<slug>/`, for example <https://compagniemedievale.github.io/compagniemedievale.ca/contact/>.
7. Accept the test invitation with the exact email address that received it, and repeat a small edit as the email-only collaborator. Confirm that the editor can change the message without a GitHub account.
8. Remove the test sentence through Pages CMS when finished, so the removal also exercises the same workflow.

The two-line flow is:

```text
Pages CMS save → content/home.md commit on main → CI checks and static export.
Verified out/ artifact → GitHub Pages → updated French message on the live test site.
```

## If a save does not publish

- If the repository is missing in Pages CMS, check the GitHub App installation and repository selection. Manage installations at <https://github.com/organizations/compagniemedievale/settings/installations>.
- If the collection is missing or malformed, compare the CMS view with [the committed configuration](https://github.com/compagniemedievale/compagniemedievale.ca/blob/main/.pages.yml). Do not paste tokens into the configuration or Markdown.
- If a check fails, read the failed step in [Actions](https://github.com/compagniemedievale/compagniemedievale.ca/actions). A missing title, an empty page, or malformed structured front matter (a missing card heading, an unsafe link, a portrait outside `/photos/`) should block publication. Fix the content and save again. Code or formatting failures may need a developer.
- If an invitation does not arrive, check the recipient address and spam folder, then resend from **Collaborators**. Do not weaken GitHub repository permissions as a workaround.
- If the deployment succeeds but an old page appears, check the commit and reload. The automated smoke test verifies the deployed commit marker and asset responses.
- To undo an unwanted published edit, restore the previous title/message in Pages CMS and save. The correction creates a new commit and deployment, so the history remains available.

## Verification boundary

On 2026-12-03, the [initial bootstrap run](https://github.com/compagniemedievale/compagniemedievale.ca/actions/runs/47213707036) passed every CI and deployment step. All 12 unit tests passed, with 100% coverage for the content loader and home page. The export check verified the rendered Markdown, and the live smoke test verified the deployed commit and HTTP 200 responses for the home page and its Next.js assets.

We did not perform a visual browser check because no browser with the bise extension was open. This is a hello-world layout, not a completed mobile accessibility or design review.

We cannot verify the hosted CMS form, GitHub App commit, invitation delivery or email-only editor experience until the owner completes the account steps above. No claim of a completed CMS round-trip should be made before that test.
