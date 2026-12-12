# Cottage craft pass — December 12, 2026

The existing two windows repeated a close landscape with a large bench. A painting fixed to the window opening cannot change relative to the sill as a player walks, and its near-object scale did not match the cottage. Both openings now look onto one shared exterior: near branching trees, curved leaf sprays, a grass bank, stones, reeds and a lake, backed by a single curved distant landscape. The old painting remains as the framed indoor picture.

Art direction: a quiet forest cottage with rounded wood joinery and restrained botanical fabric details. Keep honey oak `#ad804b`, deep green `#526f5b`, sage `#899367`, ivory `#f3e9cf`, faded rose `#c39791`, and teal water `#3f8578`. Keep the approved rabbits, controls, interface type, camera height and furniture footprints. The visual emphasis is the pair of open forest windows and a set table for two; detail should reward approaching furniture rather than clutter distant silhouettes.

The new engine-native geometry retains earlier modules and their assets. It adds turned wooden legs, aprons and joinery pins, ceramic tea service, cushion piping and buttons, a folded throw, quilt seams, book spine bands/page blocks, lamp hardware, curved plant leaves and a panelled exit door. Material batches combine static details; transparent botanical decals and lights remain separate. Colour maps use sRGB; height and normal maps use linear data. Furniture collision and save records continue to use the existing model footprints.

## Image provenance

- Built-in `image_gen.imagegen`, one generated edit, December 12, 2026.
- Reference: the existing project asset `assets/rabbit-village/forest-v1/lakeside.jpg`, used for palette, lighting and painted background language.
- Original generated output retained as `lake-distance-source.png`; runtime WebP is `assets/rabbit-village/cottage-v5/lake-distance.webp` (2048 × 683, 166516 bytes).
- No external stock pack or model was added. Generated output is used as project art under the image generation service terms; no third-party pack attribution is required. The retained reference's original provenance is unchanged.
- Deterministic preparation: `cwebp -q 88 -resize 2048 0 lake-distance-source.png -o lake-distance.webp`.

Final built-in prompt:

> Edit this landscape into a production distant matte painting for the 3D windows of a cozy forest cottage game. Preserve the hand-painted Japanese animated-background look, natural botanical detail, warm late-afternoon sun, muted olive foliage, teal lake and softly hazy forested hills. Remove ALL foreground objects: no bench, no near trees framing edges, no ferns close to camera, no flowers, no cottage, no window, no furniture, no characters, no text. Compose one uninterrupted extra-wide panoramic landscape 3:1: distant forest across a calm lake, layered tree crowns and hills with atmospheric depth, pale warm blue sky occupying roughly the upper third. Eye-level ground perspective, natural tree scale, soft water reflections. All visible terrain starts at least 20 metres from the viewer. Bottom quarter is unobstructed teal lake water. This image will be placed far behind actual 3D near trees and a real 3D lake, so it must be a distant landscape, not a self-contained framed postcard. Detailed brushwork with restrained contrast and no thick black outlines. Keep distant trees continuous across the full width. No black borders, no collage.

## Validation

The raster report confirms exact runtime dimensions and an opaque RGB WebP. Browser screenshots cover the room, close window, sideways parallax, table and sofa. Geometry tests cover finite vertices/normals/UVs, transformed static batching, both furniture rotations, retained footprints, a shared curved backdrop, and near/far parallax. The eight props remain below 13 material draws and 10000 triangles each; the exterior uses at most 12 draws and 110000 triangles. These are geometry budgets, not a claim of a measured frame rate on physical phones. No 2D art or earlier style file was removed.
