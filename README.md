# EslamZaki-Portfolio

Portfolio of **Eslam Zaki**, Senior Unity Technical Artist (Dubai), built as an Egyptian pixel-art side-scroller.

Live: https://eslamzakii.github.io/EslamZaki-Portfolio-/

## What's inside
- **Scroll-driven pixel world in Three.js.** Two low-resolution canvases (background parallax and a foreground ground strip) are rendered with orthographic cameras and nearest-neighbour upscaling, so every art pixel stays crisp.
- **Original, hand-made pixel art.** Sprites are string grids in `js/pixel/sprites.js`. Pyramids, dunes, palms, obelisks, the sphinx and the ground tiles are painted procedurally in `js/pixel/painters.js`. No third-party game assets are used.
- **Gameplay.** The explorer runs as you scroll and jumps into a hieroglyph block at each section ("world") to pop a scarab coin. The HUD tracks coins and the current world. Reaching the golden ankh at the end unlocks an achievement card.
- **Quest log** with every job's full responsibilities, a featured hackathon win, RetargetStudio (an AI-assisted Unity tool), Space Cleaner by EZ GAMEZ, and a downloadable CV.

## Structure
```
index.html           content
css/style.css        pixel UI (papyrus panels, pixel borders, HUD)
js/pixel/world.js    renderers, parallax, hero, blocks, coins, goal
js/pixel/sprites.js  pixel sprites + drawing helpers
js/pixel/painters.js procedural Egyptian layers
js/ui.js             menu, reveals, counters, achievement card
assets/              CV (PDF)
```

## Run locally
Serve the folder with any static server, for example `npx serve .`, then open the printed URL.
