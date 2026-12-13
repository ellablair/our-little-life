# Rabbit Village flower house and orchard artwork

Artwork was generated for Rabbit Village using OpenAI ImageGen. The exterior glass building reuses the existing greenhouse sprite. The source PNGs remain in the local generation folder.

| Runtime asset | Generated source | Art direction |
| --- | --- | --- |
| `flower-house.webp` | `exec-65df51e8-6720-4f13-9c71-5800126099a9.png` | Walkable glazed conservatory with a central florist's bench, flowers at the sides and a door at the bottom. |
| `orchard.webp` | `exec-98de5148-4042-4ddc-ac57-419d5190dbf9.png` | Walkable woodland clearing with a grass floor, a path down the middle and an opening at the bottom. |
| `apple-tree.webp`, `pear-tree.webp`, `orchard-gate.webp` | `exec-b11d4a84-e01e-47e3-9cc1-b74f3f046a77.png` | Isolated hand-painted fruit trees and a vine-covered wooden gate on transparent backgrounds. |
| `items.webp` | `exec-6f3d2fe5-0b25-4bfc-b24e-f66acd7d0758.png` | Watercolor inventory art for two flowers, a bouquet, two fruits, two recipes and the seedling bed. |

The scene backgrounds are 1,440 pixels wide. Tree and gate sprites were cropped from the original transparent sheet. The inventory sprites were isolated and centered in transparent 192-pixel cells. Runtime textures use WebP.

The furnished cottage flower vase sprite, `bouquet-display.webp`, was generated for Rabbit Village with OpenAI ImageGen. The source `exec-ca1533bf-9f93-4144-bd50-a84647792a65.png` is retained locally. The transparent sprite was trimmed and bottom-centered in a 384 × 512 WebP. The 3D vase and stand are built with the cottage's existing geometry and material helpers.

The detailed glasshouse refresh uses the original greenhouse interior from the user's reference as the visual basis. The new scene keeps the clay floor open and follows the same workbench, border planters and door positions. Original user and ImageGen artwork for this project.

| File | ImageGen source |
| --- | --- |
| `flower-glasshouse.webp` | `exec-4280997b-09f7-4439-94b5-9ed1f260c628.png` |
| `flower-seeds.webp` | `exec-9b9a1bba-0255-4348-8cb8-8b93dc17fd5d.png` |
| `flower-planter.webp` | `exec-42450be3-cca2-4166-a267-63f262f0ce28.png` |

The room painting is 1440 × 960. The seed packets were isolated in transparent 192-pixel cells. The planter was trimmed to its painted silhouette while preserving transparency and is shared by all four bed states.
