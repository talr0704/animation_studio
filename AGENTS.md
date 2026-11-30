# Animation collaboration

For animation work, follow `docs/animation-workflow.md`.
Every new animation must include an initial working motion and an editing path for the user to adjust placement, scale and relevant frames/states, then export/import JSON.
Animation alignment and timing must be edited IN THE LIVE GAME SCENE using the shared in-scene editor (`shared/scene-motion.js`), with the real background, props, camera and actor scale. Standalone studios may remain for asset assembly, but must not be the default animation workflow. Reuse existing animation engines and formats through in-scene adapters. Register editable props in `assets/catalog.json`; expose scene-specific editors in `animation-board.html` via `studio/animation-board.js`.
Show canonical GitHub file paths. Keep art and source sheets in their existing folders; avoid duplicated export/version files.
Distinguish local drafts, review-only animations, and published game data. Preserve user drafts when published defaults change.
