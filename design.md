# Design: Ours, Ella & Blair

The public website shares this system. The integrated writing screen keeps its own styles.

The project gallery's public name is 宝箱怪Mimic. Its existing `/workshop/` routes, project files, and browser-save keys stay stable. The homepage headline is “May the memories be with us.” and its introduction is “Our adventure log, penned for one another since the day we met.”

The Mimic gallery welcomes visitors with `assets/mimic-rescue.png`, a transparent watercolor sticker generated with the built-in image tool. It depicts Frieren stuck head-first in a plain toothy mimic while Himmel pulls her out by her ankles, following the user's manga reference. It sits beside the title on wider screens and above it on phones, without animation.

## System
- Genre: playful. Theme: Ella & Blair’s approved scrapbook concept.
- Shape: an open scrapbook spread with a welcome, two real post-cover prints, Frieren and Himmel, and one working tear-off calendar.
- Tone: handmade keepsake, cream paper, blush gingham, sage and butter-yellow tape, small ink doodles. The user approved this more decorative direction.
- Preserve the site title Ours, the Ella&Blair header wordmark, the pink heart, Frieren and Himmel, all post content and editing links.
- No Our story introduction, stock photographs, extra marketing sections, or decorative animation.

## Tokens
`assets/tokens.css` is the source of truth for colour, typography, spacing, sizes and controls.
- Paper: #fbf4ef; secondary paper: #f4e6e6; deeper paper: #ecd8dd.
- Ink: #523e45; secondary ink: #654753; muted text: #735f66.
- Accent: #85556a; paired ink: #fffcf7; focus: #754158; pink heart: #c57591.
- Display: the self-hosted Keepsake true italic with serif fallbacks.
- Body and labels: the system sans face, with Chinese fallbacks.
- Reading and Chinese headings: Georgia / Songti SC / STSong serif.
- No tracked capital labels or headings with one differently styled word.
- Page shell: 1440px including gutters. Article: 900px. Reading measure: 720px.
- Shared column gap: 32px, 16px on phones. Media radius: 12px; fields: 8px. Scrapbook frames and book corners have their own paper-edge treatment.

## Composition
- Compact edge header with Journal and Moments destinations.
- Header wordmark: Ella&Blair in the existing true italic display face, with no separate logo or subtitle, as requested. The wordmark links home with a full accessible label and keeps a 44px hit target.
- Welcome: editable headline and introduction, Come on in, linked post-cover prints, Frieren and Himmel reading together, sign-off, calendar and live day counter.
- Desktop: the calendar sits in the right-hand book page; two journal paper cards follow below. At 1200px the calendar moves to a second row within the book.
- Phone: welcome, photo/sticker collage, calendar, then Journal, Moments and footer. No duplicated calendar.
- Keep both Add links next to collection headings. Long headings can wrap with the action below.
- Post: heading and date, cover, story, sign-off, edit link, public comments.
- Full covers are contained; grid thumbnails use their saved crop, or a normal cover fit.
- Inline images and video remain in the post's reading flow.
- Footer is a letter close. Published posts and comments use paper surfaces; reading order and image/video behavior are preserved. Error pages use the same shell.

## Controls and access
- Primary: dusty rose fill, cream text, pill shape, 48px tall.
- Secondary: quiet outline, same shape, at least 44px tall.
- Calendar and comment controls keep the existing handlers and accessibility labels.
- Keyboard focus is immediate and visible. Every phone control has a 44px hit height.
- Content is visible without scripting; calendar explains when scripting is required.
- Motion: still, except a one-pixel button press, removed with reduced motion.

## Exports
`assets/tokens.css` and `assets/base.css`. No new libraries, routes, schemas or authentication permissions.

## Scrapbook material
- The implementation uses real HTML, links, images and controls, not the flattened concept image.
- Paper texture: assets/paper-grain.svg, decorative and noninteractive.
- Couple sticker: assets/frieren-himmel.png, generated with the built-in image tool using the former Frieren sticker as its reference, optimized to 960 × 640 with transparency preserved.
- Tape, paper layers, book fold and doodles follow the approved mockup. Decoration never receives pointer events or hides keyboard focus.
- Existing cover crops are reused in the collage and post cards. No invented photographs, dates, quotes or numbers.
- The integrated editor, uploads, cursor insertion, cropping, comments service, and two-editor access policy keep their existing code.

## Workshop, December 3, 2026

- Workshop extends the approved scrapbook system with a project gallery, an isolated player, and a signed-in upload form. It reuses the shared tokens, page container, focus treatment, and primary button.
- The two bundled games use original watercolor cover art generated with the built-in image tool: `assets/workshop/bunny-sweets-cover.jpg` shows six bunnies catching a shower of sweets; `assets/workshop/breakout-cover.jpg` shows a ball breaking a loose arch of painted bricks. Both are 1200 × 800 illustrations without interface elements. Their original game source remains downloadable.
- Project scripts run in a sandbox without same-origin access. The uploader reuses the existing two-account GitHub sign-in and commits project files and metadata together through GitHub.
- New project covers use a typographic code symbol until a cover is supplied. No stock photographs or invented activity counts are used.
- Hallmark sweep of the shared and Workshop styles plus three rendered routes: 0 FAIL, 0 WARN, 4 instances of the existing true-italic waiver. Fifteen automated captures cover the desktop, wide-screen, and phone layouts. In-thread finish review: ship.
- Browser checks cover 320/375/768/1280/1920px, both real games starting, sandbox isolation, refusal to run the helper without its sandbox, popup identity validation, a Chinese project title, publishing conflicts and retry, sign-out, and token privacy. Upload tests simulate GitHub; no real account credentials were used.

## Workshop saves, December 3, 2026

- Each project has its own local save area in the player's browser. The sandbox receives only that project's data; it retains no access to editor storage or other games. Writes are checked for source, origin, play session, operation, and size.
- The two bundled games now checkpoint their unfinished rounds and restore them paused. Bunny Sweets also keeps coins, room decorations, records, and character selection; Breakout keeps points, trials, bricks, and language.
- The player explains that saves belong to the current browser and device and reports storage failures. These saves are not uploaded or synchronized between devices.
- Verification: 76 automated tests, Jekyll rendering/link checks, Chrome refresh and full browser restart, room purchases, storage isolation and failure feedback. The existing styles and both player routes pass Hallmark with 0 FAIL and 0 WARN.

## Workshop editing and calendar, December 3, 2026

- Every project links directly to its Workshop entry in the existing editor. Titles, descriptions, and optional completion dates are editable; code paths and covers are preserved in hidden metadata fields.
- Completion dates mean when a project was finished, and are never inferred from upload dates. Dated projects appear on the same calendar as journal and photo entries and link to their player.
- The existing scrapbook typography, tokens, and controls are reused. Game code, isolated browser saves, editor permissions, and authentication scopes remain in place.
- Ella and Blair supplied November 17, 2026 as the completion date for both games. Calendar links, date inputs, and project editing links pass browser checks; all 80 automated tests and the Hallmark render sweep pass.

## Hallmark review, December 2, 2026
- The welcome spread now uses flat paper edges rather than nested heavy frames. Journal cover images no longer add a second shadowed frame inside their paper cards.
- Cover captions remain visible. On phones and tablets, two prints sit alongside each other above the complete Frieren and Himmel artwork.
- Calendar labels are larger; the existing date counter, month navigation and entry links are preserved.
- Hallmark static sweep: 0 FAIL, 0 open REFLEX, 0 WARN. The retained true italic display is recorded under gate 38ii; the prose measure is answered under F15.
- Independent hero review: one phone composition finding, corrected and verified. Independent finish review: ship.
- The separate automated render tier could not run because puppeteer-core is unavailable. Actual CUA browser captures and checks are recorded separately at 320/375, 768, 1280, 1440 and 1920px.
- Publication approved with the Ella&Blair wordmark replacing the proposed stamp. Source posts, photos, comments, editor code and access policy remain unchanged.
