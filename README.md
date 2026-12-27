# Ours · Ella & Blair

Our shared journal, photographs, and story. The public website is hosted on GitHub Pages; Ella and Blair write through the website editor.

[Visit Ours](https://ellablair.github.io/our-little-life/) · [Open the editor](https://ellablair.github.io/our-little-life/admin/)

## Music across pages

The public site plays `assets/music/01-intro.wav` once, then repeats `assets/music/02-loop.wav`. The player joins both tracks in one Web Audio buffer so the loop can repeat without a gap. If the browser blocks autoplay, the first click or tap starts playback. The record button pauses and resumes the music. The volume slider defaults to 50% and remembers the visitor’s setting in this browser. The song title links to Bilibili.

Internal links, Back and Forward keep the same player and pause state. The record moves from the home invitation to the page header. Rabbit Village and the uploader run in their own frames so their security policies and scripts stay separate. When a full reload is needed, the player can recover its position from the same tab for up to a minute. The editor is separate.

## Sign in

Open the editor and choose **Login with GitHub**. Use **JunBlairGeng** or **elladabai**. The sign-in service checks the permanent IDs of those two accounts and their writing permission for this repository. Other visitors cannot publish changes.

The GitHub app needs to be connected once before sign-in works; setup instructions are in [editor-auth/README.md](editor-auth/README.md).

## Write a journal post

1. Choose **Journal posts → New Journal post**.
2. Write directly on one page, with the title and formatted story together. **Read view** shows that same page without editing controls. **Post details** opens the date, author, place and cover settings. The formatting toolbar supports headings, bold text, lists, and links. A word count and approximate reading time appear underneath, with English and Chinese text supported.
3. Optionally choose a cover photograph and add its description. Use the image component inside the story for more photographs.
4. Draft recovery saves automatically on this device. **Save draft** synchronizes a private draft to GitHub when you want a backup there. **Publish** saves the latest edits and publishes in one step. If offline or saving fails, keep the tab open, reconnect, and retry; the editor preserves your unsaved changes.

GitHub Pages rebuilds after publication. The new entry then appears in the journal and on its calendar date. Publishing takes effect regardless of the chosen date, including when one of us is already on the next day in another time zone. Open an existing entry in the editor to revise it; each published story also has an **Edit this entry** link.

## 宝箱怪Mimic projects

Open **宝箱怪Mimic → Add project**, sign in with GitHub as Ella or Blair, and choose a self-contained `.html` or `.htm` file up to 5 MB. Give it a title and optional description, then choose **Publish project**. The project and code are published together; GitHub Pages rebuilds before its page becomes available. Keep CSS, JavaScript, images, and sounds inside that one file. Multi-file folders and ZIP archives are not supported.

To change a project's title, description, or completion date, open its page and choose **Edit project**, or open **Write & edit → 宝箱怪Mimic projects**. Recovery saves automatically on this device; choose **Publish** when finished, as with journal entries. This editor preserves the game's code file, download name, cover, address, and browser saves.

**Completed on** means the day you finished making the project. Set it when uploading or editing a game to include it on the homepage calendar, beside journal posts and photographs. Selecting its day opens a link labelled **Finished: [project title]**. Leave the date blank when it is unknown; upload dates are not treated as completion dates.

The existing sign-in service checks your permanent account IDs. Every publish checks the account ID and repository writing permission again, then uses GitHub's authenticated API. Tokens stay in page memory. An atomic commit saves the HTML and project page together, and a non-forced branch update prevents simultaneous edits from overwriting each other. No new authentication service or credentials are needed.

Visitors can play projects and download their HTML. Uploaded code is public. HTML is stored as `.html.txt` and runs inside a sandbox without same-origin access, keeping it separate from editor sessions. A storage bridge gives each project its own browser save area; games using `localStorage.getItem`, `setItem`, `removeItem`, `clear`, `key`, and `length` can keep progress without accessing other games or editor data. The player reports storage failures instead of claiming progress was saved.

Bunny Sweets preserves coins, room decorations, records, character selection, and unfinished rounds. Breakout preserves points, trials, bricks, language, and the current round. Both reopen an unfinished game paused. Saves stay in the same browser on the same device, are not uploaded to GitHub, and are removed if that browser's site data is cleared. Private browsing may remove them when its windows close. The Workshop copies of both games include checkpoints; the supplied Desktop files remain untouched.

## 谈情说菜 · shared home and garden

Visit [our village](https://ellablair.github.io/our-little-life/rabbit-village/) and sign in as Ella or Blair. The home, garden, inventory and construction contributions are shared; returning restores the saved world and remembered sign-in. The **家园建设台** beside the garden opens building, crafting and the crop journal. The **种子铺** has seeds, furniture, selling and three recurring orders. Actions appear near their place on the map.

Start a blueprint and contribute materials in stages; either player can continue it. Completing the material list finishes the project. Cancelling returns every contributed resource. Alongside the cottage and its expansion, projects unlock up to 20 garden plots, better gathering tools, automatic irrigation, a kitchen and a greenhouse. Existing furniture stays in the home.

Eight crops offer different growing times, starting with 30-second radishes. Strawberries regrow twice after their first harvest. Crops continue growing while away and never wither; they wait for someone to collect them. Choose a preferred seed once for quick planting. Craft compost for faster, larger harvests, make furniture from gathered materials, or cook shared meals whose bonuses last for a number of harvests rather than a countdown. Harvesting, gathering, crafting, building and orders earn home experience. Each completed order is replaced without a deadline, so there is always another small goal.

The authenticated Cloudflare Durable Object owns costs, rewards and saves. Deploy the Worker before publishing a client that uses a newer save format. The version 2 migration retains the earlier inventory, coins, crops, cottage, furniture and players, adds progression and six starter radish seeds, and stores the original world under `before-homestead-v2`. Older open clients are asked to refresh when the new gameplay starts. Run `npm test`, `npm run test:worker` and the site checks before release; multiplayer tests use an isolated local Worker and synthetic save fixtures.

## Add a photo moment

1. Choose **Photo moments → New Photo moment**.
2. Add the title, date, photograph, and a description of the photograph. Add a place and caption if you want.
3. Recovery saves automatically on this device. Choose **Save draft** to sync privately to GitHub, or **Publish** when finished.

The photograph appears in **Collected moments** and is linked from its calendar date. Image uploads are limited to 10 MB. Supported photographs are resized and have metadata removed before saving. Choose JPG, PNG, or WebP for broad browser support.

## Photos and videos inside a post

Click where the media belongs in your story, then choose **+ Photo** or **+ Video**. The editor splits the paragraph at that exact cursor position and inserts a media block there. The block stays in place while you upload or choose a file, so surrounding text stays intact. The native **+ (Add Component) → Image / Video** menu works too. Videos support MP4/WebM up to 25 MB. You can insert multiple photos and videos in any order, with text between them; they are separate from the cover photograph. Save and publish as usual. Videos have playback controls, play only when clicked, and stay within the post width on phones. Uploaded files and saved draft branches are public in this repository.

Photos and videos display directly in the writing canvas. Choose **Edit photo** or **Edit video** to change the file, description, title or caption, then **Done editing** to return to writing. Inline photos also have the same non-destructive crop, zoom and positioning controls as covers. **Remove photo / Remove video** removes the block from the story; **Undo** restores it until saving. Uploaded files stay in the media library. Post settings retain their native validation, and the details popup opens if a required setting is missing when saving.

Each photo has a **Description (alt text)** for screen readers, an optional visible **Caption**, and optional **Title (tooltip)** text for mouse hover. These remain separate when saving and reopening a post, including brackets, quotes, and Chinese text. Existing Markdown photos remain editable; editing them saves the richer figure format. Choose uploaded photos from the media library: external photo URLs are disabled because the public site only displays its own uploads.

The editor stops empty or invalid image/video blocks from being saved or published. Choose a file, or remove the unfinished block and save again. It also checks upload formats, size limits, and hidden filename prefixes before sending files. Photos support JPG, PNG, WebP, GIF, AVIF and SVG up to 10 MB; videos support MP4/WebM up to 25 MB. Convert HEIC photos or MOV videos before uploading.

## Covers, places, and crops

When a journal post has no cover photograph, its cover card shows the post title. **Place** is the optional location of a memory, such as Shanghai, a favorite café, or at home; leaving it blank hides it.

Chinese filenames are preserved when uploading photographs and creating posts. This prevents an all-Chinese upload name from turning into a hidden file such as `.jpg` and disappearing from the published site. Existing post addresses stay the same.

The editor warns before uploading a file with no name before its extension, such as `.jpg` or `.png`. Rename it to something like `our-memory.jpg` and select it again. If a selection contains an unnamed file, the whole selection is paused; nothing from that selection is uploaded. This check covers the file picker, drag-and-drop and pasted files.

Names starting with `.`, `_`, `#` or `~` are also rejected because the website publisher hides those files. The homepage refreshes post cards and calendar links together when you return to its tab, so a newly published entry appears after the site has finished rebuilding.

After selecting a photograph, choose **Crop photograph**. Pick a shape, pinch with two fingers on a phone or laptop trackpad to zoom, and drag to reposition. Scrolling over the photograph, the **+ / −** buttons, and the zoom slider also adjust zoom. With the photograph focused, use **+ / −** to zoom and arrow keys to move. Zoom ranges from 100% (the widest view for that shape) to 400%. Choose **Apply crop**, then save and publish the post. **Reset to original** removes the crop. Cropping changes the displayed frame; the original uploaded file remains unchanged and public.

## Comments

Every published post has a comment section. Everyone can read it; only **JunBlairGeng** and **elladabai** can sign in and send a comment. After signing in, **Edit** and **Delete** appear beside your own comments. Edit changes the form to **Save changes**; **Cancel edit** restores any new note you were writing. Deleting asks for confirmation. The service verifies account IDs, repository writing permission, and comment ownership on every change; it rejects edits from a stale tab.

Comments are saved as individual JSON files under `_data/comments/<thread-id>/` in the public repository. Simple post names use their filename as the thread ID; other names use a SHA-256 ID so Jekyll does not strip Chinese characters from data directory names. Each new comment stores its original post ID for the page lookup. A comment appears immediately for its sender; GitHub Pages then rebuilds to make it visible to everyone. The sign-in token stays in the page's memory and is discarded when the page closes. Comments are plain text, up to 4,000 characters.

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

## Responsive photographs and local design review

`node scripts/build-image-variants.mjs` creates 480/960/1600 px WebP copies and updates `_data/image_variants.json`. It requires ImageMagick (`magick`, or Ubuntu's `convert`). Originals remain downloadable, alpha is preserved, and saved crop coordinates remain in their original source dimensions. The prepared `publish-pages.yml` workflow runs this before every public build, including new uploads; entries without generated copies fall back to the original image. After local approval, switch the repository’s Pages source to GitHub Actions when releasing this workflow. No Pages settings have been changed during the preview.

For the isolated scrapbook review, build with `bundle exec jekyll build --config _config.yml,tests/refinement-preview.yml --destination data/refinement-site`, then run `OURS_PREVIEW_ROOT=data/refinement-site python3 scripts/serve-preview.py` and open `http://127.0.0.1:8767/our-little-life/preview/`. The preview disables remote connections and replaces comments, uploads, the editor and shared game sessions with local demonstrations. Its draft, note and village storage keys are separate from the live site. Production builds exclude these preview routes and modules.
