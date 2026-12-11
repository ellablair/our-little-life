# Soft walking motion

The approved white rabbit Ella and glasses-wearing Blair retain their exact artwork. New `render-forest-v3.mjs` and `interior-forest-v3.mjs` add a gentle lean, small upward step and squash/stretch while walking. Earlier style files and previews are retained unchanged.

`assets/rabbit-village/walk-motion.mjs` observes actual position changes, so fresh timestamps, turning in place and pressing against a wall do not trigger motion. A short hold bridges the normal 120ms network updates; the pose settles smoothly after stopping. Sitting, teleporting, stale frames and reduced motion reset it. These transforms affect only drawing, never collisions or saved data. The first-person camera is unchanged.

The local game preview is `http://127.0.0.1:8766/our-little-life/data/rabbit-forest-walk-v3.html?preview=1`. The side-by-side movement demonstration is `http://127.0.0.1:8766/our-little-life/data/rabbit-walk-motion-v3.html`, using the same real renderer and motion code, with visible walk/stop controls. Both are local fixtures and do not write to the online world.

Checks: 12 focused motion/game tests pass, including stationary input, real walking, network gaps, settling, seating, teleporting, reduced motion and unchanged game state. Browser checks cover actual navigation to the seed stand and the 3D/2D switch without application errors. The demonstration produced 32 distinct moving screenshots and two byte-identical stopped screenshots. All 48 existing style and preview files were verified unchanged.

`previews/rabbit-village/walk-soft-v3.gif`, outside the repository, is encoded with ffmpeg from real browser frames. No replacement character artwork was generated. This remains a local preview and has not been published.
