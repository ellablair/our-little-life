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

## 谈情说菜, December 10, 2026

- A dedicated `/rabbit-village/` game uses the existing scrapbook shell, tokens and two distinct rabbits. Ella keeps her approved pink ear bow; Blair keeps his blue bow tie.
- The playable map, real-time shared garden, home building and furnished interior lead the screen. Visitors watch; Ella and Blair control their own rabbits. The lakeside bench has two independently reserved seats and six shared scenic moods.
- The cottage has a lazy-loaded, softly shaded first-person 3D view. Both views use the same furniture placements, collision footprints and online save. The UI keeps a visible return-to-2D control and supports keyboard, touch and reduced motion.
- Original raster rabbit sprites and lakeside scenery were generated with the built-in image tool. The 3D room is real game geometry. Existing Workshop game files and their local saves remain unchanged.
- Implementation/deployment notes and art descriptions are in `editor-auth/rabbit-home.md`.

### Countryside visual revision, December 11, 2026

- The user’s linked video sets the art direction: lush rural animation backgrounds, vivid green fields, wisteria and hydrangeas, warm timber and mint cottage windows. The new terrain, cottage, crop/stall atlas and lakeside are original generated assets. The rabbit identities remain consistent with Notes.
- The 3D room now has timber panelling, curtains, garden window views, a flower rug, quilt patterns, rounded cushions, pottery and soft shadows. Furniture rotations and all movement still use the shared canonical floor plan.
- Desktop and 375px Chrome checks cover the actual game, map selection, scenic mood changes and return from 3D. All 117 unit tests pass. Hallmark static sweep: 0 FAIL, 1 answered F4 WARN; its separate render tier remains unavailable locally. In-thread finish review resolved two visual findings: the lakeside crop and rabbit visibility behind the backrest.
- A first-person mouse pointer-capture error found in the final check was fixed; entering, mouse capture, Escape and returning to 2D were rechecked without new browser errors.
- Revised screenshots are saved outside the repository under `previews/rabbit-village/*-v2.jpg`. Visual approval and publication are pending. The full prompts and asset paths are in `editor-auth/rabbit-art-prompts.md`.

### Rabbit character revision, December 11, 2026

- Both game rabbits now use a Ghibli-inspired painted fur atlas, with fine ink contours and more expressive faces. Ella retains her tilted pink ear ribbon. Blair wears charcoal rounded rectangular glasses matching `blair-bunny-glasses-v2.webp`, plus his blue bow tie. Front, left, right and rear views are all supplied.
- The 2D renderer preserves each frame’s natural proportions, and its loading fallback uses the correct existing comment avatar for each person. The 3D rabbits have matching glasses, fur materials and contour lines.
- Browser checks cover the front and rear sprites, transparent edges, the 3D glasses and return to 2D, with no new browser errors. Source syntax and whitespace checks pass. The earlier 117-test run covers unchanged game logic; tests were not rerun for this art-only revision. Publication is still pending.
- The asset and full built-in prompts are recorded in `editor-auth/rabbit-character-prompts.md`.


### Approved forest release, December 11, 2026

- The active game uses the forest ink illustrations and rounded spirit characters. Ella is white with long rabbit ears and no ribbon; Blair retains dark rectangular glasses and a blue bow tie. Earlier scenery, sprites and renderer variants are retained.
- Both 2D and 3D use the approved gentle walking bob, lean and squash. They settle while idle, stop while seated and respect reduced motion. The first-person camera stays stable.
- Publication is authorized. The release connects the approved forest renderer, matching cottage palette and stylesheet directly, with no inline import map. Shared-save deployment must precede the Pages release.

## Local scrapbook refinement, December 11, 2026

- Impeccable leads this refinement; UI UX Pro Max supplies navigation, focus, touch and responsive guidance. Preserve the approved scrapbook, logo, illustrations, rabbits, current routes and save keys.
- The phone header is 170–176 px with all five destinations visible. Posts highlight their parent archive. Archive artwork remains beside a smaller heading; the first journal card begins around 512 px on a 375 px phone.
- Home shows two journal entries, up to four moments and two projects, with archive links and a quiet Play together link. The calendar reads a complete inert published-entry index, independently of visible previews, with one keyboard entry point and arrow/Home/End movement.
- Readers retain the 720 px measure and Chinese body sizing; author metadata and journal/moment navigation appear around the story. Project descriptions follow the player; gallery descriptions stop at three lines.
- Publishing remains explicit and one step: Publish saves latest edits before release. Recovery is automatic on the device; Save draft optionally synchronizes privately to GitHub. Status copy and help describe that existing behavior accurately.
- Phone game screens use a compact return link, visible map/movement/selected action and folding tools. Native fullscreen has a keyboard-accessible in-page fallback; memes and the 2D return stay reachable. Existing world art, prior style files and real authentication/shared-save behavior remain intact.
- ImageMagick produces responsive WebP copies. Shared covers and inline media use them while originals, transparency and saved crop coordinates remain intact. The prepared Pages workflow generates new copies during future publication builds; switching Pages to that workflow belongs to the approved release.
- Local review: `http://127.0.0.1:8767/our-little-life/preview/`. The editor is an explicitly labeled local demonstration, notes/uploads never call live services, and the village uses a separate persistent local world with two preview identities. A strict local CSP blocks external connections. Production builds exclude preview routes/modules.
- Verified: 136 Node tests; production and local Jekyll rendering, links, draft exclusion and preview isolation; responsive checks at 320/375/768/1280/1920 px; real-browser calendar keyboard use, local notes, draft recovery and offline feedback, two-tab meme delivery, gathering and refresh persistence, cottage 3D, native fullscreen and in-page fallback. Live sign-in and backend storage were not redeployed or retested during this isolated design review.
- Release gate: this work stays local until Ella and Blair approve the preview. No GitHub or Cloudflare mutations were made.


## Local village gameplay refinement, December 11, 2026

- Game UI/UX and Game Feel lead a focused interaction pass; Impeccable preserves the forest ink art direction. The custom Canvas world, three.js cottage, approved rabbits and prior style files stay intact. Survival Crafting informs clear next goals and material costs; no new needs, economy, or save schema is introduced.
- Four destination controls guide gardening, fishing, home and lakeside visits. Gardening chooses ripe, then unwatered, then empty plots. A quiet dotted route and stop control explain automatic walking; the desktop view fills the stage and clamps to the world bounds; manual movement clears the old target.
- The primary action follows model state rather than DOM button order. The lake always offers Stand, crops offer plant/water/harvest, missing resources explain a next step, and fishing exposes a timed bite window with one assistive announcement. Confirmations only appear after accepted commands.
- The compact game shell keeps controls below the world. Phone movement, context and action share one row. Fullscreen and the in-page fallback retain safe-area padding, memes and the 2D return.
- Review: http://127.0.0.1:8767/our-little-life/preview/village/. Query review=game-design uses isolated local saves per scene, with Ella/Blair preview identities. Production authentication, backend and real shared progress are untouched. Approved for publication to GitHub and the live website on December 11, 2026.
- Verified locally: 142 Node tests and production Jekyll checks; actual browser planting/watering/harvesting, timed fishing, material gathering, seed purchase and affordability states, cottage 3D/2D, travel out of the cottage, keyboard/manual steering, route cancellation, fullscreen fallback, visitor permissions, 320/375/768/1280 px layouts, two-tab meme/resource sharing, refresh and reopening. Real account login and cross-device backend behavior were not retested in this isolated preview.


## Local in-game interface and messages, December 11, 2026

- Game UI/UX leads the interaction model; Impeccable preserves the forest identity. Experience mode owns the playfield; Operate mode owns inventory, seed choices, shop, building and decoration overlays. No right sidebar or permanent destination menu remains.
- Proximity controls appear at plots, resources, the shoreline, building sites, the door, furniture and the bench. Their geometry follows the existing Canvas transform. Tooltip layout is independent of button position and empty prompt space passes map input through. The approved illustrations, both rabbits and all older art/style files remain intact.
- Inventory, account controls, resource status, view switching and help live inside the game. Tools open over the playfield with focus containment and Escape dismissal. Furniture placement has rotation/cancel controls. Chat input releases movement and pointer lock; WASD/E/B typing does not trigger game actions.
- The bottom composer sends plain text and existing bunny stickers. Text is limited to 240 characters, rate limited and retained as the latest 40 messages. Private text and retry inputs are omitted from public HTTP snapshots and visitor sockets; authenticated member sessions receive it. Existing public sticker history retains its prior behavior. Drafts survive failed sends and temporary reauthentication in the same page; explicit sign-out clears the local draft.
- Saved-world version 1 remains compatible through optional message fields. The Worker persists chat atomically with the shared world, without changing the economy or player progress. When publication is approved, deploy the compatible Worker before Pages so the new message action is available.
- Preview: http://127.0.0.1:8767/our-little-life/preview/village/. The review=in-game scenes use separate local saves. No GitHub or Cloudflare deployment has been made for this pass.
- Verified: 149 Node tests, three real local Durable Object socket tests, production Jekyll rendering/link/privacy checks, actual browser two-player text/sticker delivery, history after refresh, visitor redaction, keyboard input isolation, fishing, three seed choices, planting/watering/harvest, shop purchasing, building costs, furniture placement/cancellation, 3D/2D, lakeside scenery/standing, 320/375 px controls and fullscreen fallback. Real-account login and physical mobile keyboards were not retested for this local review.

### Gathering visuals, December 11, 2026

- The separate pink/cream flower-dot strip shown in the user screenshot is removed. Painted terrain, crops, lakeside scenes, rabbits and earlier style files remain intact.
- A small transparent illustrated atlas supplies log piles, mossy rock clusters and distinct depleted remnants. Shared node cooldown changes trigger a brief chip burst and resource-local +3 label, placed beside the object so the proximity button does not hide it. Stone gathering has a pickaxe icon; resource selection uses a quieter woodland outline.
- Effects follow accepted shared-world changes, including the other player's collection. They never award inventory or change cooldowns. Initial loads and repeated snapshots stay still; reduced motion uses a stationary label without flying chips. The existing save schema and gathering rules remain intact.
- Verified: 152 Node tests, production Jekyll checks, atlas size/real-alpha report and contact sheet; actual local browser wood and stone collection, shared material updates, saved quantities after refresh/reopening, depleted visuals and 375px layout. Screenshots and reports: `data/village-gathering-review/`. Real-account sign-in and production storage were not retested for this visual pass.
- Source, full generation prompt and atlas manifest are recorded in `editor-auth/rabbit-resource-art.md`. Local gathering review: `/rabbit-village/?review=in-game&scenario=gathering&user=ella`. Publication remains pending approval; no GitHub or Cloudflare changes were made.

### Approved in-game interface release, December 11, 2026

- The user approved the in-game controls, private messaging and gathering artwork for GitHub and live publication. The release includes the complete reviewed implementation and optimized 139KB resource atlas.
- Deploy the existing Worker first, preserving its secrets, Durable Object namespace and shared save. Merge the tested website release afterward through the existing Pages workflow. Local preview identities and review-only modules remain excluded from production.

## Local movable chat and lakeside animation, December 11, 2026

- Game UI/UX leads the movable overlay; Game Feel leads fishing feedback; Impeccable refines legibility and motion. The forest, typography, rabbits, gameplay and earlier artwork remain intact. The world stays an Experience surface, with chat and tools in Operate mode.
- The message handle supports pointer dragging, arrow-key movement and Home/return-to-bottom. Only normalized layout coordinates are stored in `ours-village-chat-position-v1` on this browser. Drafts, shared messages and game saves keep their existing storage. Resize, history expansion, safe areas and the visual viewport re-clamp the panel; stickers also stay inside the game. Secondary pointers cannot take over an active drag. Storage failures leave chat usable and report that the position was not saved.
- Accepted shared fishing state drives a rod and line, curved cast, settled float, gentle bob, bite dip/ripples and a short accepted-catch fish pickup. The prompt sits away from the line; the bite label sits on the other side of the float. Routine fishing confirmations remain available to assistive technology while visual feedback avoids covering the rabbit. Timing, rewards, input responsiveness and backend state are unchanged.
- Reduced motion keeps a stationary rod/float, readable bite/catch cues, no flying cast or fish jump. The local `motion=reduce` review selects the same renderer path as the system preference; it does not change the OS setting.
- A generated two-seat bench replaces the small rectangle on the map. Its optimized WebP is 47,054 bytes; the normalized PNG and all prior art are retained. Existing bench coordinates, two seat reservations and the separate lakeside painting stay intact. Source, prompts and alpha checks are in `editor-auth/rabbit-bench-art.md` and the adjacent asset manifest.
- Verified: 159 Node tests; production Jekyll rendering/link/privacy checks; native browser pointer/keyboard dragging, refresh/reopening position recovery, reset, draft retention, two-player local chat, history and sticker bounds, both players fishing, accepted catches and missed-bite recovery, 320/375px layouts and cottage 3D/2D overlay use. Matched normal/reduced captures include 33 frames each through the catch exit. No device FPS measurement, native OS preference toggle or physical phone keyboard/touch test was performed.
- Motion review uses a fresh independent generic agent with Impeccable's shipped fallback rubric because the named reviewer type is not exposed by this harness. Review status is recorded below after the final verdict. Screenshots, sampled GIFs and reports live under `data/village-lakeside-review/`.
- Review: `http://127.0.0.1:8767/our-little-life/rabbit-village/?review=lake-details&scenario=fishing&user=ella`. Normal and reduced local worlds are isolated from one another and from production. No GitHub or Cloudflare mutation has been made for this pass; publication awaits user approval.
- Independent motion verdict: ship. All 66 supplied frames decoded; the sampled cast, bite, pickup and confirmation exits showed no visible replay, brightness dip, lingering element or final-paint jump. The reduced renderer kept stationary cues with equivalent meaning. No material fixes remain. This verdict covers the supplied desktop crop; native OS preference switching and device FPS remain unmeasured.

### Approved lakeside interface release, December 11, 2026

- The user approved movable chat, fishing animations and the new bench for GitHub and live publication. Publish the complete reviewed implementation, optimized bench and retained PNG, tests and isolated preview fixtures through the existing Pages workflow.
- This is a website-only release. Existing authentication, shared messages, save storage, world rules and older artwork remain intact; no Worker deployment or live gameplay mutation is required.
- A live browser with the previous chat module cached exposed a release-cache issue. Version the updated chat import and its new handle icons so an ordinary refresh loads the movable controls alongside the updated page.

## Mobile touch-control follow-up, December 11, 2026

- Reproduced two mobile obstructions: a two-line message covered the joystick center at 320px, and moving chat over the shoreline covered the fishing action. Controls now choose the nearest clear position around chat and one another while respecting the HUD and safe-area insets. Saved chat coordinates retain their existing normalized format.
- Expanded phone history is bounded to leave movement space. Short landscape views use narrower chat so movement and fishing still fit beside it. Chat buttons, including the drag handle in landscape, have 44px touch targets. Module versions ensure returning browsers receive the fix together.
- Verified: 162 Node tests, production rendering/link/privacy checks, 320/375px portrait and 568/667px landscape checks, five hit points per control, expanded and moved chat, accepted cast/bite/reel flows, missed-bite recovery, reset and placement after refresh. Chrome device mode generated trusted touch pointer events for dragging, reset, casting and an accepted catch; precise viewport geometry was checked separately through CUA. The browser inspector can temporarily override viewport metrics, and slow native accessibility inspection missed some timed reel attempts.
- Physical iPhone/Android, native Safari, on-screen keyboards and device FPS remain untested. Local tests use an isolated preview save; no live game commands or messages were sent. No authentication, shared-save protocol, gameplay timing or artwork changes are included.
- Publication status: local preview only. Automatic approval review rejected the GitHub upload because the user's standing preview-before-publication instruction requires approval of these mobile fixes. No branch, PR, merge or live deployment was created for this pass.

## Local popup chat and character speech, December 11, 2026

- The bottom-left message button opens and hides the existing movable composer. Chat starts closed; hiding it retains the current draft and message history. Escape and a header close control dismiss it and return focus to the corner button. Enter from the playfield opens it. The default desktop popup is 420px wide and docks above the button; the earlier normalized drag position remains compatible.
- Newly accepted text and bunny stickers appear briefly above the appropriate character, including both scenic lake seats and the visible partner in the first-person cottage. Bubbles follow scene coordinates, avoid controls and each other, expire after 6–12 seconds, and never replay historical messages on refresh or reconnect. The full text remains in chat history. Self speech is omitted in first person because the player's own head is not visible.
- Hidden chat shows an incoming unread count and one assistive announcement; opening it clears the count. Speech is decorative to assistive technology to avoid duplicate announcements. Visitor previews receive no private text or speech. Authentication, shared-world saves, server message rules and all older artwork remain unchanged.
- Verified in isolated local two-player previews: open/close, keyboard movement/reset, draft retention, two-speaker bubbles, unread count, text/sticker delivery, expiry, refresh without replay, visitor redaction, 2D village, scenic lake and first-person cottage; 320/375px portrait and 568px landscape layouts with clear movement, fishing and chat targets. No physical phone keyboard, Safari or production account session was tested for this pass.
- Screenshots and Node test results are in `data/village-chat-review/`. Local review: `http://127.0.0.1:8767/our-little-life/rabbit-village/?review=chat-bubbles&scenario=fishing&user=ella`. This change and the preceding mobile fixes remain local for approval before GitHub publication.
- Final validation: all 168 Node tests passed, production rendering/link/draft-privacy checks passed, and the local Jekyll preview rebuilt successfully. The published-character check accepts a cache-version query on the same approved cottage module, matching the existing Canvas check.

### Approved popup chat release, December 11, 2026

- The user approved the local chat popup, character speech bubbles and the reviewed mobile control refinements for GitHub and live publication. Ship the complete reviewed source and tests through the existing Pages workflow; preview identities remain excluded from production.
- This is a website-only release. Existing authentication, shared-message storage, save data, gameplay rules and older artwork remain intact. No Worker deployment or live game mutation is needed.

## Quiet material replenishment, December 11, 2026

- Depleted wood and stone are excluded from proximity prompts, including a resource explicitly selected on the map. The gathering prompt returns when its existing five-minute replenishment finishes; another available nearby interaction can still appear. Depleted artwork, shared cooldowns, inventory and server validation are unchanged.
- The user requested direct GitHub and live publication without another approval. Version the proximity import so returning players receive the fix on refresh.
- Verified: 169 Node tests, including depletion and exact replenishment boundaries for all six wood/stone nodes and selected resources; local browser wood/stone collection with no waiting prompt or console errors. Browser checks used an isolated preview save, leaving live progress untouched.

## Local cottage art and depth, December 11, 2026

- Experience mode preserves the approved forest, white Ella and glasses-wearing Blair. Create Game Assets supplies a coherent honey-oak/sage/cream/rose furniture family; Game UI/UX and Game Playtest cover controls and scene readability. Earlier styles and source art remain intact.
- The v4 Canvas renderer puts characters, furniture, buildings, resources and growing crops in one stable foot-depth order. Rear characters get an occlusion contour only where covered; tall objects fade when hiding the controlled rabbit. Separate nameplates and foot markers distinguish tightly overlapping players. Interaction controls avoid character bounds.
- The 2D cottage gains cutaway walls, framed forest windows, warm plank floors, window light and eight illustrated furnishing types in both supported orientations. Phone cameras use a closer, bounded view rather than shrinking the whole room. Click-to-walk, furniture placement and speech anchors share the same transform.
- The v4 three.js cottage reuses the established controls, rabbits and lifecycle. Rounded oak joinery, pleated warm lamps, sage cushions, cream botanical textiles, terracotta, arched windows and real window openings match the 2D palette. The floor uses one repeating textured plane instead of hundreds of plank meshes; materials remain matte and the existing resolution budget is retained.
- Asset source, complete generation prompt and provenance: editor-auth/cottage-v4/README.md. Runtime atlas: assets/rabbit-village/cottage-v4/furniture-atlas.webp. Earlier renderers/assets are unchanged; no save schema, authentication, backend or gameplay-rule change is included.
- Local review: /rabbit-village/?review=cottage-depth&scenario=inside&user=ella. Overlap cases use scenario=inside-overlap and scenario=outside-overlap. These isolated preview worlds never connect to production storage. Publish under the user's most recent instruction to update GitHub directly without another approval; no separate visual approval is claimed.
- Verified: 174 Node tests, native 3D mesh bounds in both furniture rotations, consistent height for square-footprint props across atlas orientations, atlas dimensions/transparency, production rendering/link/privacy checks, actual local browser overlap/separation, chair rotation/placement/packing and refresh persistence, 2D/3D switching, two-player phone speech, and 375px portrait/568px landscape controls. Physical phones, native Safari and device FPS are not measured. Short landscape uses compact tool icons to keep account text readable.


## Icon-led village collections, December 12, 2026

- Game UI/UX owns interaction and Impeccable leads this focused simplification of the workbench, seed shop and shared bag. Reference patterns are Genshin Impact's categorized inventory grid and Serenitea Pot's furnishing catalogue, adapted to the existing cream, sage and ink village style.
- Original SVG item pictograms, quantities, category icons and selected-item details replace repeated descriptions and action lists. No invented rarity tiers, star ratings or capacity limits are added. Requirements expose their names and owned/needed counts to assistive technology.
- Selecting a tile only inspects it. Buying, selling, crafting, contributing, choosing a preferred seed, using meals and placing furniture retain explicit actions and existing authoritative commands. The compact level/wallet strip replaces repeated progression paragraphs.
- Desktop uses a modal grid with a selected-item pane; phones place details below the grid, and short screens retain a scrolling body with a fixed close control. Arrow/Home/End navigation, contained focus, Escape dismissal, scroll/selection restoration, locked/empty/viewer states and reduced motion are supported. This adds no permanent sidebar.
- The change is frontend-only. Authentication, save format, multiplayer rules, crop timers, material costs and rewards stay unchanged. All previous art and renderer files remain available.


## Painted inventory materials, December 12, 2026

- The user requested richer, dimensional inventory art. Create Game Assets leads a replacement of item pictograms with 44 original raster icons; the category and action symbols, menu layout and game rules are preserved.
- Three related generated families share upper-left light, a three-quarter view, painted volume and tactile materials: oak grain, stone facets, translucent glass, fabric folds, ceramic glaze and glossy produce. Seed packets use a consistent paper-and-twine silhouette with different crop pictures.
- Three transparent WebP atlases, 256px padded cells and stable region mapping replace independent remote image requests. The previous vectors remain loading/error fallbacks. Native-scale browser review covers 29–100px icons on desktop and phone-sized layouts. No copied Genshin assets or invented item rarities are used.
- Provenance, final built-in prompts, immutable source PNGs and verification notes: `editor-auth/inventory-painted-v1/`. Runtime assets and per-item manifest: `assets/rabbit-village/inventory-painted-v1/`.

## Cottage daylight and surface materials, December 12, 2026

- The existing Three.js first-person room keeps the 2D layout, furniture footprints and shared save format. The bed and sofa use curved, stitched fabric panels. The bookcase has cloth bindings, two glazed rabbits and trailing ivy. Gathered curtains frame the garden.
- Oak, floorboards, linen and plaster use matched sRGB colour and linear relief maps. Red stores height and green stores roughness. Regenerate the eight WebP tiles with `node scripts/bake-cottage-surfaces.mjs` and ImageMagick 7. These files load with the 3D interior.
- An arched window reflection probe lights glazed ceramics and brass. The ceiling blocks direct sunlight. Soft furniture shadows and floor contact shading refresh after layout changes. The sunlight shadow map also refreshes while the other player is indoors. Touch devices use smaller shadow maps.
- Local review uses `?review=cottage-craft&scenario=furniture&user=ella`, with `window` and `lounge` as alternate scenarios. The desktop, 390×844 and 844×390 views use isolated preview data. No physical phone performance measurement was made.
