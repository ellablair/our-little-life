# 谈情说菜

The new `/rabbit-village/` page is a trusted first-party game. It does not run inside the uploaded-project sandbox. Its public snapshots and spectator sockets are read-only; only the existing Ella/Blair GitHub IDs with repository write permission can obtain a controlling connection.

## Build and verify

Use Node 24, then `npm ci --ignore-scripts`, `npm run build:game`, `npm test`, and `npm run test:worker`. The Worker integration test runs real SQLite Durable Objects and WebSockets locally with test identities. It never connects to the production saved world. Existing Jekyll rendering/link checks remain `bundle exec ruby tests/check_site.rb`.

For a local visual preview: `python3 tests/rabbit-preview-server.py`, then open `http://127.0.0.1:8765/our-little-life/rabbit-village/?preview=1`. Add `&view=lake` or `&view=inside`. These fixtures are explicitly labeled and do not connect to the online world. The preview module is excluded from the published site.

## Flower house rollout

The client requests `app=7&garden=1&market=1`. Gateways with versions 7 and 8 can continue to handle shared gameplay during rollout. Version 9 advertises both `flowerGarden` and `flowerMarket`. After deploying the existing Worker with `npm run deploy:worker`, check both flags and twelve beds at `/rabbit-home/world?app=7&garden=1&market=1`. Four- and eight-bed saves retain their indices, crops, seed balances and watering times. Only newly introduced species receive two starter packets. Keep the existing house and Durable Object namespace.

Until that deployment, each browser and account has a private flower basket. On v7, slots 4 through 11 are local, and the five newer flowers and their seeds trade in local flower tickets. The initial grant of 20 tickets and two packets per species is applied once when an account starts using the new garden. Existing v7 baskets keep their previous four plots and inventory. On v8 only the four outer plots and nemophila use this fallback. The basket cannot change shared coins, experience or inventory. On v7, gifting a local arrangement still consumes one shared four-season bouquet and one local arrangement after acknowledgement. Only its design travels in the gift identifier. The basket stores no messages. On v9 the shared garden supersedes the device basket and uses rabbit coins. Device balances cannot be imported into the shared world.

## Deploy

Deploy the existing `ours-editor-auth` Worker with the checked-in Wrangler configuration using an authenticated Cloudflare session. Preserve its encrypted GitHub secrets. Migration `rabbit-home-v1` creates the new SQLite `RabbitHome` class and the `RABBIT_HOME` binding. Do not enable a paid plan. Do not delete or rename the namespace on subsequent releases.

The existing `/health` endpoint reports `rabbit_home: true` after the binding exists. Deploy the Worker before releasing the website. Verify `/rabbit-home/world` and the allowed-origin WebSocket flow before publishing the new navigation entry.

OAuth with `purpose=rabbit-home` returns an `rh1` encrypted game credential, never the GitHub bearer token. The game credential cannot be used for comments or editor operations. A successful permission recheck issues a single-use 30-second socket ticket, carried in `Sec-WebSocket-Protocol`, not a URL. Only one connection per identity controls a rabbit; a second window must explicitly take over.

World `ella-blair-v1` is versioned and persisted before durable actions are acknowledged. Recent command IDs prevent retry duplication, and the previous committed snapshot is retained. Avatar positions survive hibernation in socket attachments and are stored on disconnect. Free visitors cannot reserve bench seats, change scenes, or alter inventory. No offline world fork is created.

## Art and third-party code

Original game assets were made with the built-in image-generation tool, then copied into `assets/rabbit-village/`:

- `countryside-v2.jpg`, `cottage-v2.png`, `garden-v2.png` and `lakeside-v2.jpg`: richly painted countryside terrain, transparent cottage, transparent crop/market atlas and an empty lakeside bench. The user’s video supplied the visual direction. The game draws the live crops and rabbits and applies six scenic moods. The lakeside painting loads on arrival. Full built-in prompts are recorded in [rabbit-art-prompts.md](rabbit-art-prompts.md).
- `rabbits-ghibli-v1.png`: transparent 2-column, 4-row painted atlas; Ella/pink ear ribbon on the left and Blair/charcoal rectangular glasses plus blue bow tie on the right. Front, left, right and back poses retain the comment-avatar identities. The earlier `rabbits.png` is retained as the visual-review source. Full prompts are in [rabbit-character-prompts.md](rabbit-character-prompts.md).

Three.js 0.187.0 is pinned and served locally; its MIT license is included beside the two vendor modules. It is loaded only when a player requests 3D. Room and rabbit geometry are original code-native game models. Furniture placements and collision footprints are shared by the 2D renderer, the 3D renderer, and the server.


## Approved release appearance

The production entrypoint loads `render-forest-v3.mjs`, `interior-forest-v3.mjs` and `game-forest-v2.css` directly. Forest scenery is in `forest-v1/`; Ella's white ear atlas is `forest-v2/ella-white.png`. Blair uses the original forest spirit atlas. All earlier style files are retained. The shared `walk-motion.mjs` animates only real movement and leaves the first-person camera stable.


## Automatic sign-in

A successful game sign-in is remembered in this browser automatically. Existing valid tab-only credentials migrate to persistent storage when the updated client opens. Each socket ticket request rechecks the GitHub identity and repository write permission, then rotates the encrypted game credential for another 30 days. An expired or revoked GitHub grant requires sign-in again. Sign-out clears both browser storage areas. The shared world is independent of browser credentials and is never reset by sign-out.


## In-game memes

The game reuses the journal's 36 bunny stickers. The in-game 表情包 button opens a picker in the 2D world, lakeside, fullscreen or 3D cottage. Only the two authenticated controllers can send. Everyone watching can see sent stickers. Incoming stickers appear briefly over the game; the most recent 12 stay in the shared save and appear in the picker after reopening.

Meme sends use the existing idempotent command/save pipeline. The server allows only catalog IDs and one send every two seconds per player. Sending does not consume resources or move a character. Custom image uploads and external meme searches are outside this small addition.

## In-game controls and private messages

The full-width playfield shows interaction icons near resources, crops, the lake and the cottage. Inventory, seed choices, shop, building and decoration tools open inside the game. The bottom message bar accepts plain text (240 characters, one send per second) and the existing bunny stickers. Typing pauses movement; Escape returns to the game.

Text messages are private to Ella and Blair, including authenticated read-only windows. Public HTTP snapshots and viewer sockets omit private text and retry inputs. The latest 40 messages persist atomically with the shared world; existing public stickers retain their prior behavior. Saved-world version 1 remains compatible through optional message fields. Deploy the compatible Worker before releasing the new client.

Wood and stone use a small illustrated atlas with depleted remnants. Accepted shared resource changes trigger a short pickup effect; reduced motion replaces flight with a stationary label. Gathering rewards and cooldowns are unchanged. This release was approved for publication on December 11, 2026.

### Direct 3D furniture editing, December 13, 2026

Inside the cottage, **3D 第一视角 → 调整家具** enables picking and dragging the actual furnishing mesh. Dragging snaps to the same integer floor grid as 2D; the arrows nudge relative to the nearest camera direction. Rotation remains a quarter turn. The selected item has an outline and a floor marker; an invalid position turns red and cannot be confirmed.

**调整视角** enables press-drag look without requesting pointer lock. **继续摆放** returns to furniture dragging. Right-button dragging also looks around while editing. Movement and nearby gameplay actions pause during editing. Escape cancels the current preview; with no preview it leaves editing. The existing cottage list and bag can also open a 3D placement preview without returning to 2D.

The renderer owns the preview, cloned materials and temporary contact shadow. It restores the original furnishing on cancel and releases preview resources before a room rebuild or view disposal. World data changes only after the existing explicit `place` or compare-and-set `rearrange` confirmation. Auth, storage, the command protocol and the Worker deployment are unchanged.


### Draggable rotation grip, December 13, 2026

Selecting furniture in 3D now shows a 52px rotation grip projected beside the furnishing. Drag it left or right to change orientation in 90-degree steps; the caption and accessible slider value show the current angle. The grip stays at its starting screen position during a drag and avoids the HUD and placement toolbar. It hides while looking around, moving furniture, opening a modal or saving.

Rotation is recomputed from the gesture origin to prevent integer-grid drift when reversing or completing a full turn. Pointer cancellation and focus loss restore that gesture's starting pose. Left/right arrows, Home/End, Enter/Space and the existing rotation button provide alternatives. All changes remain local previews until the existing confirmation action, with unchanged shared-save validation and stale-edit rejection.
