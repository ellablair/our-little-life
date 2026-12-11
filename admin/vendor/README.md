# Decap CMS

Pinned browser runtime: Decap CMS **3.18.0**, from `https://unpkg.com/decap-cms@3.18.0/dist/`, stored in `decap-3.18.0/`.

SHA-256: `ff32452465bb6d18557b53d3345da4c79d13e0e4fabc74971e72e1152bda384e`

Source: https://github.com/decaporg/decap-cms/releases/tag/decap-cms%403.18.0

All Decap runtime chunks, image codecs, WebAssembly files, and CSS are included. Each download was verified against the publisher's integrity hash; `manifest.json` records local SHA-256 hashes for the build check. Source maps and the duplicate `cms.js` build are omitted.

The editor is distributed under the included MIT license. Bundled dependency notices are in `decap-3.18.0/decap-cms.js.LICENSE.txt`. Keeping this version local avoids loading a changing third-party script into an authenticated editor.

## Local deletion crash fix

The unmodified pinned runtime and its integrity manifest remain intact. The editor loads `decap-3.18.0/decap-cms-delete-fix.js`, a Jekyll-assembled copy stored as raw include parts to accommodate repository upload size limits. Only two shortcode insertion-point expressions are changed: both the Slate and Plate render paths check for a valid root-level path, an existing current node, and a nonmissing following node before calling `isVoid`. No deletion operation, content serialization, authentication, CSP, or save logic changes. The runtime stays in the original vendor directory so lazy-loaded chunks and WASM resolve as before. Build tests assert that the assembled file matches exactly the upstream runtime plus those two replacements; Node regression tests exercise the actual guarded expressions. Keep the original license and manifest when updating the upstream runtime.
