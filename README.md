# Our little life · Ella & Blair

Our shared journal, photographs, and story, built for GitHub Pages. Both of us edit through GitHub. Saving a change updates the website after GitHub finishes its build; no separate server, login app, or credentials are needed.

**Repository:** private, owned by [ellablair](https://github.com/ellablair), with editing access reserved for [JunBlairGeng](https://github.com/JunBlairGeng) and [elladabai](https://github.com/elladabai). **Website:** published pages are public. A private organization repository needs GitHub Team or higher to use GitHub Pages; keep the repository private while that is being arranged.

## Write a journal entry

1. Open the [`_posts` folder](https://github.com/ellablair/our-little-life/tree/main/_posts), then choose **Add file → Create new file**.
2. Name the file `YYYY-MM-DD-a-short-title.md`, replacing the date with the day you want to publish.
3. Copy this starting point, then replace the title and story:

```markdown
---
title: "Our title"
kind: journal
author: Ella & Blair
---

Write our story here. A blank line starts a new paragraph.

**Bold text** and *italic text* work too.
```

4. Choose **Preview** to review the text, then **Commit changes** to save to the `main` branch. GitHub then rebuilds the website.

To edit an existing entry, open its file and choose the pencil icon. The **Edit this entry on GitHub** link beneath a published story opens the same editor.

## Add a photo moment

1. Open [`assets/photos`](https://github.com/ellablair/our-little-life/tree/main/assets/photos), choose **Add file → Upload files**, upload a JPG, PNG, or WebP photo, and commit the change. Use a short filename such as `our-walk.jpg`.
2. Create an entry in `_posts`, with a filename such as `YYYY-MM-DD-our-walk.md`:

```markdown
---
title: "Our walk"
kind: moment
author: Ella & Blair
photo: /assets/photos/our-walk.jpg
photo_alt: "Describe what is in our photograph"
location: "Optional place"
---

A few words about this moment.
```

The photograph appears in **Collected moments**. You can also add `photo` and `photo_alt` to a journal entry to give it a cover photo. To add more photographs inside the text, use:

```liquid
![Describe the photo]({{ '/assets/photos/another-photo.jpg' | relative_url }})
```

## Keep a draft

Write unfinished stories in [`_drafts`](https://github.com/ellablair/our-little-life/tree/main/_drafts). They are excluded from the website. The first-entry example there is a private template, not a published memory.

Keep draft photographs in `_drafts/photos`. **Everything placed in `assets/photos` is publicly reachable after publication, even when its story is still a draft.** Move a draft photograph into `assets/photos` when you are ready to share it.

To publish a draft, use GitHub's pencil editor to move/rename it from `_drafts/a-title.md` to `_posts/YYYY-MM-DD-a-title.md`, then commit. To unpublish an entry, move it back into `_drafts`. Move any photographs you also want to unpublish out of `assets/photos`; visitors may still retain copies they previously downloaded.

## Change our homepage

Edit [`_data/profile.yml`](https://github.com/ellablair/our-little-life/blob/main/_data/profile.yml) to change our names, headline, introduction, story, or cover photograph. Keep the existing field names.

- `cover_photo`: a path such as `/assets/photos/our-photo.jpg`, or `''` to keep the illustration.
- `cover_caption`: the handwritten caption below the cover photograph.
- `together_since`: a date such as `'2026-01-01'`, or `''` to leave the date off the homepage.

Edit the `title` in [`_config.yml`](https://github.com/ellablair/our-little-life/blob/main/_config.yml) to change the website name.

## Private access and publication

In **Settings → Collaborators and teams**, give elladabai **Write** access. JunBlairGeng manages the repository through the ellablair organization. Ella can edit after accepting the invitation. GitHub controls editing access; visitors cannot change the website.

After GitHub Team is active for the ellablair organization, open **Settings → Pages**, choose **Deploy from a branch**, select **main** and **/ (root)**, and save. The expected address is:

`https://ellablair.github.io/our-little-life/`

The existing personal website stays in its own repository. Do not change this repository to public unless both of you want its full source and draft history to be public.

Never upload passwords, client secrets, `.env`, private backups, or the old server's database. This version does not need them. The initial wording and illustration are editable starter content; no real memories or relationship dates have been invented.

## Local preview and checks

The **Check website** workflow verifies every change on GitHub, including draft exclusion and links. GitHub Pages handles publication separately after Pages is enabled. For a local preview, install Ruby 3.3 and Bundler, then run:

```sh
bundle install
bundle exec jekyll serve
```

Open `http://localhost:4000/our-little-life/`.

To check publication boundaries, Markdown rendering, and links under the project address:

```sh
bundle exec ruby tests/check_site.rb
```
