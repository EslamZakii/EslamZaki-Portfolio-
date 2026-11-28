# EslamZaki-Portfolio

Portfolio of **Eslam Zaki**, Senior Unity Technical Artist (Dubai).

Live: https://eslamzakii.github.io/EslamZaki-Portfolio-/

## What's inside
- **Three.js water drop**: a `MeshPhysicalMaterial` with transmission, IOR 1.333 and dispersion. Simplex-noise vertex displacement is injected via `onBeforeCompile`, with analytic normals recomputed in the vertex shader. Scroll speed stretches it into a teardrop, and it travels between sections along keyframed anchors.
- **Engine-style HUD** with live FPS, triangle count and draw calls. Press **W** to toggle the wireframe view.
- Static site with no build step. Three.js is loaded from jsDelivr through an import map.

## Structure
```
index.html        content
css/style.css     design tokens, layout, responsive rules
js/scene.js       WebGL scene (drop, backdrop shader, gizmo, bubbles, HUD)
js/ui.js          nav, mobile menu, reveal-on-scroll, counters
assets/           CV (PDF)
```

## Run locally
Serve the folder with any static server, for example `npx serve .`, then open the printed URL.

## Edit
- Section copy is in `index.html`.
- Colors and type are the CSS variables at the top of `css/style.css`.
- Drop positions per section are in `KEYFRAMES` in `js/scene.js`.
