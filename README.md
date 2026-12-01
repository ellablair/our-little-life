# Ours · Ella & Blair

Our shared journal, photographs, and story. The public website is hosted on GitHub Pages; Ella and Blair write through the website editor.

[Visit Ours](https://ellablair.github.io/our-little-life/) · [Open the editor](https://ellablair.github.io/our-little-life/admin/)

## Sign in

Open the editor and choose **Login with GitHub**. Use **JunBlairGeng** or **elladabai**. The sign-in service checks the permanent IDs of those two accounts and their writing permission for this repository. Other visitors cannot publish changes.

The GitHub app needs to be connected once before sign-in works; setup instructions are in [editor-auth/README.md](editor-auth/README.md).

## Write a journal post

1. Choose **Journal posts → New Journal post**.
2. Enter the title, date, author, and story. The formatting toolbar supports headings, bold text, lists, and links.
3. Optionally choose a cover photograph and add its description. Use the image component inside the story for more photographs.
4. **Save** keeps an unpublished draft. When ready, use the publishing controls to publish it.

GitHub Pages rebuilds after publication. The new entry then appears in the journal and on its calendar date. Publishing takes effect regardless of the chosen date, including when one of us is already on the next day in another time zone. Open an existing entry in the editor to revise it; each published story also has an **Edit this entry** link.

## Add a photo moment

1. Choose **Photo moments → New Photo moment**.
2. Add the title, date, photograph, and a description of the photograph. Add a place and caption if you want.
3. Save a draft or publish it.

The photograph appears in **Collected moments** and is linked from its calendar date. Image uploads are limited to 10 MB. Supported photographs are resized and have metadata removed before saving. Choose JPG, PNG, or WebP for broad browser support.

## Change the homepage

Choose **Homepage → Our homepage** to edit the names, headline, introduction, story, and together-since date. The date controls the calendar's days-together counter.

## Drafts and privacy

The repository is public. **Draft branches, uploaded photographs, and revision history are readable through GitHub**, even before a story is published on the website. Only upload material both of you are comfortable sharing publicly. The editor's sign-in restricts who can save changes.

Drafts saved in the editor use Decap CMS's editorial branches. Files in the legacy `_drafts` folder are excluded from the public website but remain visible in the public repository.

## GitHub fallback

The content remains ordinary Markdown and YAML. You can still edit files through GitHub:

- Journal posts and photo moments: `_posts/YYYY-MM-DD-title.md`; use `kind: journal` or `kind: moment`.
- Photographs: `assets/photos`; cover-photo fields use paths such as `/assets/photos/our-walk.jpg`.
- Images inside story text: `![Description](/our-little-life/assets/photos/our-walk.jpg)`.
- Homepage text: `_data/profile.yml`.

Never put passwords, GitHub tokens, OAuth client secrets, private backups, or database files in the repository. The login credentials belong in Cloudflare's encrypted secrets.

## Local development

Use Ruby 3.3 and Bundler:

```sh
bundle install
bundle exec jekyll serve
bundle exec ruby tests/check_site.rb
node --test tests/*.test.mjs
```

The public site is at `http://localhost:4000/our-little-life/`. The authentication Worker and tests are excluded from the published website. The GitHub workflow checks page rendering, links, publication boundaries, and sign-in access.
