# Painted inventory icons

The user's reference is the material richness and dimensional lighting of Genshin Impact inventory art. These are original generated items for the existing woodland village; no game artwork was downloaded or copied. Simple navigation and action symbols remain vector-based.

Generated with the built-in `image_gen` tool, with native transparent-background output. `prompts.json` contains all three complete final prompts. `harvest-source.png` is the chosen visual target; the home and pantry prompts use that source as their style reference. Original source PNGs are retained unchanged here, including their embedded metadata, and excluded from the public Pages build.

- Harvest: 16 materials, crops and fish; source 1254 × 1254.
- Home: 8 furniture items, 7 construction projects and a coin; source 1254 × 1254.
- Pantry: 8 seed packets, 3 meals and a generic cloth pouch; source 1448 × 1086.

Art direction: warm light from the upper left, three-quarter viewpoint, softly shaded volume, honey oak, cream fabric, sage foliage, pink accents, glass bevels, natural stone and glossy produce. Crops and fish retain distinct silhouettes. Functional labels, quantities, prices and states remain live HTML.

Run `scripts/build-inventory-atlases.py` with Pillow to locate transparent grid gutters, crop and center each item into a 256px transparent cell with at least 16px padding, then pack three WebP atlases. Output: `assets/rabbit-village/inventory-painted-v1/`. The manifest records every item region, source hash, normalized atlas hash, dimensions, provenance and technical checks. The three runtime atlases total 1,096,268 bytes; region data is shared by all menu instances, with the original vector art retained as the loading/error fallback.

Verification: 44 normalized cells and all three runtime atlases pass the create-game-assets `asset_report.py` size/alpha checks. The generated contact sheet was inspected. Actual Chrome checks cover the bag, materials, all furniture, construction costs, crafting and meals, at 29/52/58/70/100px display sizes and a 375 × 812 responsive viewport. Art loaded successfully, transparent gutters did not show neighboring sprites, and no local game console errors were observed. Viewport overrides were reset. No physical-device or gamepad testing is claimed. Local review screenshots and QA JSON are under `data/inventory-art-review/`; synthetic preview data never writes the live world. This record reports agent verification, not a separate human visual approval.
