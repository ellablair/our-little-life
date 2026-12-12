# Lakeside bench visual target, December 11, 2026

One empty two-seat bench for the existing Canvas forest map. Preserve the approved forest, both rabbits, lakeside painting and prior styles. The new map sprite replaces the code-drawn rectangle only; the bench's existing world coordinate and seat reservations stay unchanged.

Technical target: transparent PNG, normalized to a maximum width of 512px with padding and a bottom-center ground pivot. Elevated front three-quarter view, linear Canvas filtering, approximately 3.4 world units wide. Warm weathered timber, fine olive ink contours, visible seat/back/armrests/legs, modest moss and a small contact shadow. No flowers or backdrop.

## Motion thesis

The focal sequence is fishing: a curved cast lands in the water, the float settles and gently bobs, a stronger dip/ripple marks the bite, and accepted catches reel back with a brief fish pickup. These visual effects follow shared fishing state without changing timers, inventory, or movement. Reduced motion retains a stationary rod/float and readable bite/catch confirmation. Work is bounded to the two players and short-lived catch effects; no screen shake or new rendering dependency.

Chat movement uses direct manipulation rather than a decorative animation. A dedicated handle supports pointer/touch dragging and keyboard arrows, stays inside the game viewport, and has a return-to-bottom control. Only layout coordinates are remembered on this browser.

## Built-in image generation prompt

undefined

Native option: `transparent_background: true`. Publication awaits approval of the local preview.
## Final sprite and transparency

Runtime: `assets/rabbit-village/forest-v1/bench-v1.webp` (512×342, 47,054 bytes). Normalized PNG retained beside it as `bench-v1.png` (213,072 bytes). Both formats passed the asset size/real-alpha report, and the contact sheet was inspected. The map sprite covers 3.4 world units with its feet aligned to the existing bench point; the larger lakeside scene is unchanged.

The original built-in outputs are retained at:
- `/Users/blair/.codex/generated_images/01a263d5-fa46-7f53-a325-ad0069e0005f/exec-a19bf1ea-65f3-49a7-a610-efae6474fd0a.png`
- `/Users/blair/.codex/generated_images/01a263d5-fa46-7f53-a325-ad0069e0005f/exec-d5e0cabc-676f-450a-b61a-155f42e1c47a.png`

The second built-in call used the first output as its local edit target, with `transparent_background: true` and this prompt:

Edit ONLY the background/transparency and shadow of this bench sprite. Remove the broad brown/yellow glow or halo all around the bench and remove every trace of backdrop. The bench must be cleanly isolated on real transparent alpha so a green game forest shows immediately next to its wooden outline, including through the gaps between slats and below the seat. Keep ONLY a tiny neutral dark soft contact shadow directly underneath the feet, no surrounding ambient glow. Preserve the bench itself exactly: silhouette, curved slats, armrests, proportions, warm timber paint texture, moss feet, ink edges and elevated front camera. Do not add any scenery, grass, flowers, characters, labels or border. Actual transparent background, not a solid or painted checkerboard.

RGBA pixels and a checkerboard contact sheet confirmed that the surrounding RGB glow in the tool's raw preview is fully transparent in the actual sprite. No hand-made matte or raster repaint was used.
