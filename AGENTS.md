# Animation collaboration

For animation work, follow `docs/animation-workflow.md`.
Every new animation must include an initial working motion and an editing path for the user to adjust placement, scale and relevant frames/states, then export/import JSON.
Animation alignment and timing must be edited IN THE LIVE GAME SCENE using the shared in-scene editor (`shared/scene-motion.js`), with the real background, props, camera and actor scale. Standalone studios may remain for asset assembly, but must not be the default animation workflow. Reuse existing animation engines and formats through in-scene adapters. Register editable props in `assets/catalog.json`; expose scene-specific editors in `animation-board.html` via `studio/animation-board.js`.
Show canonical GitHub file paths. Keep art and source sheets in their existing folders; avoid duplicated export/version files.
Distinguish local drafts, review-only animations, and published game data. Preserve user drafts when published defaults change.

## Game immersion

Design game scenes to fill the viewport with the illustrated world and keep navigation and instructions in compact overlays. Stage player actions from the player's first-person point of view, with paws or hands entering from the foreground and interacting with props at their positions in the room. Keep companions visible within the scene.

In the kitchen, the player interacts directly with the ingredients and tools through dragging or clicking. Keep the first-person view free of a visible player hand or paw.

Match new backgrounds to the illustrated world of Popa. Use clear outlines, rounded shapes, clean color fills and simple shading so the scenery and existing character and prop art feel like the same world.
