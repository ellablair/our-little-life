# Ella white rabbit revision

User request: remove Ella's bow, make her body white, and give her rabbit ears. Blair remains unchanged. Every earlier style file is retained.

Built-in image tool edit of `assets/rabbit-village/forest-v1/spirits.png`, saved as `assets/rabbit-village/forest-v2/ella-white.png` with transparency and proportionally resized using sips. Only Ella's left-column poses are consumed from the edited image. Blair still uses his original atlas, so his artwork is byte-for-byte unchanged.

New preview files are `render-forest-v2.mjs`, `interior-forest-v2.mjs` and `game-forest-v2.css` under `assets/rabbit-village/`. The game and character review are served from `data/rabbit-forest-ella-v2.html` and `data/rabbit-ella-character-review-v2.html` on the existing local preview server. Earlier modules and previews are untouched.

Ella's four generated poses have uneven row spacing. Explicit row bounds keep all ears and feet intact. Her 3D model uses a white material, long white ears and no bow; Blair's glasses, ear nubs and bow tie are preserved. Gameplay and saved data are unchanged.

## Prompt

Use case: precise-object-edit. Edit this forest-spirit sprite atlas for a game. Change ONLY Ella, the female character in the LEFT column, in every one of her four views: remove the pink ribbon/bow completely, turn her entire body a clean bright WHITE (not yellow, beige or cream), and replace her tiny rounded ear nubs with two clearly recognizable upright rabbit ears. Ears are smooth white with no pink interiors, gently rounded tips, roughly one third of her body height. Keep her large simple rounded pear-shaped body, tiny dot eyes, small w-shaped mouth, short curve arms and tiny feet. Do not add fur, clothes, eyelashes, tail, nose, glasses or any accessory. Keep the thin dark olive hand-inked outlines, flat cel shading with very pale cool-gray shadows, subtle paper texture, and forest-animation style. The RIGHT column is Blair: preserve his ivory body, tiny round ear nubs, rectangular charcoal glasses and blue bow tie exactly. Layout stays exactly TWO columns and FOUR equal rows: front, left-facing profile, right-facing profile, back view. Create the revised atlas at 1024px wide by 2048px high with eight equal SQUARE 512x512 cells, giving Ella extra headroom for her rabbit ears without shrinking her body. Keep all bodies at the same pixel scale; put feet on a common baseline near the bottom of each cell. Every whole character, including long ears, stays inside its own cell. No bow on Ella in ANY view, especially rear and profile views. Genuine transparent PNG surroundings with no gradient, no glow, no shadow matte, no cell lines, no text and no scenery. This is a specific female character correction, not a redesign of Blair or the game style.

## Checks

Source syntax and whitespace checks pass. Browser checks confirm the white, bow-free rabbit appearance in 2D, 3D and the rear lakeside pose; returning from 3D to 2D works without application console errors. All four sprite bounds contain the complete opaque pose. All 41 previous style/code/preview files were verified unchanged. The earlier unit-test run covers untouched game logic; no broad test rerun was needed for this visual revision.

The updated review image is `previews/rabbit-village/ella-white-v2-characters.jpg`, with `ella-white-v2-3d.jpg` and `ella-white-v2-lakeside.jpg` beside it, outside the repository. This remains a local preview and is not published.
