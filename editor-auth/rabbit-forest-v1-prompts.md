# Forest style option v1

Separate local art option following the user's second Xiaohongshu video reference (note `689212290000000022020164`), inspected in Chrome. Original generated assets use an ink-outlined olive/teal/chartreuse forest style. The two pear-shaped woodland spirits have small ear nubs; Ella keeps her pink ribbon, Blair his rectangular glasses and blue bow tie.

All 28 existing style asset/code/preview files were verified present and byte-for-byte unchanged. The earlier preview server continues on port 8765. This separate option uses port 8766 and `tests/rabbit-forest-preview-server.py`; an import map selects the new renderer and interior without editing the original client, renderer, interior or stylesheet.

## Files

- `assets/rabbit-village/forest-v1/spirits.png`
- `assets/rabbit-village/forest-v1/terrain.jpg`
- `assets/rabbit-village/forest-v1/cottage.png`
- `assets/rabbit-village/forest-v1/garden.png`
- `assets/rabbit-village/forest-v1/lakeside.jpg`
- `assets/rabbit-village/render-forest-v1.mjs`
- `assets/rabbit-village/interior-forest-v1.mjs`
- `assets/rabbit-village/game-forest-v1.css`

Raster art was generated with the built-in image tool. JPEG conversion and proportional PNG optimization used sips; generated originals and transparency are retained. Gameplay, shared-save schema and authentication are untouched. This option is not published.

## Prompts

### forestSpirits

Use case: stylized-concept. Asset type: transparent 2D game sprite atlas. Use the supplied video-frame image ONLY as a visual reference for its simple pear-shaped cream forest creature and ink-drawn green animation style. Create an original pair of gentle woodland spirits for Ella and Blair, NOT obvious rabbits: each is one smooth rounded pear/bean body with NO separate head, two tiny blunt ear nubs less than 8% of body height, dot eyes, a tiny simple w-shaped mouth, short curve-like arms and tiny feet. No muzzle, no visible nose, no fur tufts, no long ears, no pink ear interiors, no cotton rabbit tail. Charming quiet expressions, thin slightly uneven dark olive ink contours, flat hand-painted cel shading and very subtle paper grain. LEFT column Ella is soft warm butter-cream with a small tilted dusty-pink ribbon beside one tiny ear nub. RIGHT column Blair is warm ivory with dark charcoal rounded rectangular glasses like his comment avatar, a small bridge and arms, and a small muted blue bow tie. EXACTLY two columns and four equal rows: row1 front, row2 left profile, row3 right profile, row4 back. Same entire body scale and baseline in all eight cells; each centered with generous transparent margins. Back view retains Ella's ribbon and visible little glasses arms for Blair. True fully transparent surroundings, no gradient, no background color, no shadows, no halo, no scenery, no words, no numbers, no cell borders. Keep the simplified, softly pear-shaped silhouette of the reference, never turn them into furry rabbit mascots. Landscape width1024 height1536 sheet, each of eight sprites stays inside its cell.

### forestTerrain

Use case: illustration-story. Asset type: actual 2D farming-game terrain backdrop, landscape1536x1056, bird's eye orthographic top down with mild oblique plant detail, NO sky or horizon. Follow supplied reference's distinct hand-inked green forest animation style: thin irregular dark olive outlines, layered flat cel-painted shades, subtle paper grain, deep teal forest, olive, chartreuse and soft lime sunlight, mossy rocks, ferns, large leaves and small woodland plants. An intimate forest clearing with towering slim tree trunks and dense layered foliage ONLY along top and far side edges. Center and lower garden must remain open flat walkable moss/short grass. EXACT game layout: turquoise-teal oval pond centered at81%width52%height, width33% height58%, entirely inside x65%-98%,y23%-81%, mossy banks and fern borders. Worn light ochre path from6%90% through44%76% to69%86%, with a narrow branch from40%80% up to40%35%. Reserve empty grass x14%-31% y15%-37% for separately drawn home, also open alternate home sites x35%-55% y6%-33% and x9%-30% y72%-95%. Empty soil rectangle x14%-27% y47%-64% for live vegetable crops. No house, no bench, no stall, no crops planted, no people or characters, no text or UI. Preserve legible flat ground for a walking game. More dense cozy forest and bold illustrated green masses than a realistic sunny meadow; avoid detailed watercolor floral garden, pink flower borders, photorealistic foliage, flat vector clipart.

### forestCottage

Use case: stylized-concept. Asset type: transparent sprite for a 2D forest farming game. Use reference for hand-inked woodland animation style and muted teal/olive/chartreuse palette. One compact rounded storybook forest cottage, front facing with slight bird's eye view, full building visible, centered on genuinely transparent background. Warm honey timber facade, slightly rounded moss-green gabled roof, dark teal window frames, large round-top central wooden door, two golden lit windows, abundant potted leafy plants and small ferns around the sides, a little stone front step. Thin irregular dark olive ink contours, expressive hand-drawn shapes, clean flat cel-painted shadows with light paper texture; warm quiet lived-in atmosphere like the reference's teal room inside the forest. No train, no glass dome, no people, no spirits, no text or labels. Footprint five units wide by four deep, central door at bottom of facade for player access. No background scene, no glow, no gradient matte, no halo. Not the prior detailed red-roof watercolor cottage; this is a distinct simpler ink-drawn forest version.

### forestGarden

Use case: stylized-concept. Asset type: transparent 2D game atlas, EXACT2columns by2rows, four equal cells with generous margins, each isolated centered sprite. Match supplied reference's hand-inked forest animation: fine irregular dark olive outlines, soft flat green cel shading, subtle paper grain, teal/olive/chartreuse and ochre palette, no photorealism or intricate fur-like texture. Top left: small growing carrot plant with leafy green tops and orange carrot shoulders in a little soil mound. Top right: one ruffled pale green lettuce head. Bottom left: compact tomato vine on two bamboo supports, green leaves and ripe red fruit. Bottom right: little rustic wood seed stall with a muted teal-and-cream striped canvas awning, counter and three baskets of seeds and vegetables, no shopkeeper. Same high overhead-front viewing angle for all sprites. True fully transparent background around all four objects, no cell lines, no text, no numbers, no backdrop, no gradient or halo. Every sprite contained in its own equal quadrant.

### forestLake

Use case: illustration-story. Asset type: immersive 2D game lakeside backdrop, landscape1536x1024. Use supplied frame as style reference: hand-inked emerald forest animation, thin irregular dark olive contours, expressive flat cel-painted shapes, soft lime/chartreuse sunlight and deep teal shadows, subtle paper grain. View from just behind an EMPTY rustic two-person wooden bench toward a still teal forest lake. Dense tall green trees, layered fern fronds and big leaves frame the scene, distant mossy forest hills across water, lily pads, small soft patch of pale sunlit sky in upper middle. A calm hidden woodland clearing, luminous filtered leaf light, a few reflected warm glints in water. Bench precise placement: visible back from x11% to49% of frame, top of backrest at y67%, seat at y78%, legs to y95%; bench completely empty for live game spirits to be drawn in. Keep open space directly above bench for two characters' heads. Foreground mossy stones, ferns and small white woodland flowers; no pink hydrangea garden, no dramatic blue-sky clouds. No characters or people, no text, no UI, no watermark. Cozy verdant drawn forest as in reference, not realistic painting. Composition must keep bench at lower left, never centered or viewed from front.


## Verification and previews

- New module syntax checks and whitespace checks pass. The shared client, game model, persistence and authentication are unchanged.
- Browser checks cover the real forest terrain and sprites, transparent edges, lakeside composition, first-person spirit model, phone layout at 375px and returning to 2D. No application console errors were found.
- Hallmark static sweep: 0 FAIL and the existing answered F4 WARN. The separate render tier is unavailable because puppeteer-core is not installed. In-thread visual review resolved the mouth/frame overlap and ceiling shadow artifacts.
- Saved comparison images: `previews/rabbit-village/forest-v1-characters.jpg`, `forest-v1-village.jpg`, `forest-v1-lakeside.jpg`, `forest-v1-cottage.jpg` and `forest-v1-phone.jpg`, outside the repository.
- This is a separate local option. Open the new world on `http://127.0.0.1:8766/our-little-life/rabbit-village/?preview=1`; the previous world stays on port 8765. Nothing has been published.
