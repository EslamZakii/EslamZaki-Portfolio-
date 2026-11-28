// Egyptian pixel side-scroller driven by page scroll.
// Two low-resolution Three.js canvases, upscaled with nearest filtering:
//   #bg  — sky, sun, clouds, pyramids, dunes, temples (behind content)
//   #fg  — ground, hieroglyph blocks, coins, hero, ankh goal (in front, bottom strip)
import * as THREE from "three";
import { spriteCanvas, HERO_IDLE, HERO_RUN_A, HERO_RUN_B, HERO_JUMP, BLOCK, TROPHY_BLOCK } from "./sprites.js?v=20261129b";
import { createVfx } from "./vfx.js?v=20261129b";
import { paintSky, paintSun, paintClouds, paintPyramids, paintDunes, paintTemples, paintGround, paintAnkh } from "./painters.js?v=20261129b";

const TARGET_LOW_HEIGHT = 210;   // art pixels visible vertically
const FG_HEIGHT = 104;           // art pixels in the (transparent) foreground strip — room for coin VFX
const GROUND_H = 16;
const BLOCK_Y = GROUND_H + 28;   // bottom of hieroglyph blocks
const JUMP_RANGE = 16;           // horizontal art px over which the hero jumps
const JUMP_HEIGHT = 13;
const SCROLL_TO_WORLD = 0.9;     // world px per (screen px / scale)
const FINALE_JUMP_TIME = 0.55;   // seconds for the timed jump into the trophy block
const REDUCED_MOTION = matchMedia("(prefers-reduced-motion: reduce)").matches;

function texture(canvas, repeat = false) {
  const t = new THREE.CanvasTexture(canvas);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = THREE.RepeatWrapping;
  return t;
}

function makeRenderer(canvas) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true });
  r.setPixelRatio(1);
  r.setClearColor(0x000000, 0);
  return r;
}

/** Plane anchored at its bottom-centre so flipping / positioning is pixel-exact. */
function spriteMesh(canvas) {
  const geo = new THREE.PlaneGeometry(canvas.width, canvas.height);
  geo.translate(0, canvas.height / 2, 0);
  const mat = new THREE.MeshBasicMaterial({ map: texture(canvas), transparent: true, alphaTest: 0.5 });
  return new THREE.Mesh(geo, mat);
}

/** Horizontally tiling parallax strip. */
function strip(canvas, factor, y, drift = 0) {
  const map = texture(canvas, true);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.5 }));
  return {
    mesh,
    update(camX, lowW, t) {
      mesh.scale.set(lowW, canvas.height, 1);
      mesh.position.set(lowW / 2, y + canvas.height / 2, 0);
      map.repeat.x = lowW / canvas.width;
      map.offset.x = Math.round(camX * factor + t * drift) / canvas.width;
    },
  };
}

function orthoCamera() {
  const cam = new THREE.OrthographicCamera(0, 1, 1, 0, -10, 10);
  cam.position.z = 5;
  return cam;
}

function setCamera(cam, w, h) {
  cam.left = 0; cam.right = w; cam.top = h; cam.bottom = 0;
  cam.updateProjectionMatrix();
}

function init() {
  const bgCanvas = document.getElementById("bg");
  const fgCanvas = document.getElementById("fg");
  const bg = makeRenderer(bgCanvas);
  const fg = makeRenderer(fgCanvas);
  const bgScene = new THREE.Scene();
  const fgScene = new THREE.Scene();
  const bgCam = orthoCamera();
  const fgCam = orthoCamera();

  // ---- Background layers ----
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: texture(paintSky()) }));
  const sun = spriteMesh(paintSun());
  const layers = [
    strip(paintClouds(), 0.06, 0, REDUCED_MOTION ? 0 : 3),
    strip(paintPyramids(), 0.15, 34),
    strip(paintDunes(), 0.32, 18),
    strip(paintTemples(), 0.55, 10),
  ];
  bgScene.add(sky, sun, ...layers.map((l) => l.mesh));

  // ---- Foreground ----
  const ground = strip(paintGround(), 1, 0);
  fgScene.add(ground.mesh);

  const heroFrames = [HERO_IDLE, HERO_RUN_A, HERO_RUN_B, HERO_JUMP].map((f) => texture(spriteCanvas(f)));
  const hero = spriteMesh(spriteCanvas(HERO_IDLE));
  fgScene.add(hero);

  const blockTex = texture(spriteCanvas(BLOCK));
  const vfx = createVfx(fgScene);
  const ankh = spriteMesh(paintAnkh());
  fgScene.add(ankh);
  // Achievement block: sits exactly above where the hero stops at the bottom of the page.
  const trophy = spriteMesh(spriteCanvas(TROPHY_BLOCK));
  fgScene.add(trophy);
  const finale = { x: 0, t: -1, armed: true, hitDone: false, bump: 0 };

  const hud = {
    coins: document.getElementById("hud-coins"),
    world: document.getElementById("hud-world"),
    fps: document.getElementById("hud-fps"),
  };

  // ---- Layout-dependent state ----
  let scale = 3, lowW = 0, lowH = 0, heroScreenX = 0, worldEnd = 0;
  let blocks = [];
  let coins = 0;

  function toWorld(scrollY) { return (scrollY / scale) * SCROLL_TO_WORLD; }

  // Blocks are re-placed whenever page height changes (fonts, images, opened quests);
  // already-collected blocks stay collected. Blocks never change look: they stay gold.
  function buildBlocks() {
    const collected = new Set(blocks.filter((b) => b.collected).map((b) => b.level));
    blocks.forEach((b) => fgScene.remove(b.mesh));
    blocks = [...document.querySelectorAll("[data-level]")].map((section) => {
      const mesh = spriteMesh(spriteCanvas(BLOCK));
      mesh.material.map = blockTex;
      fgScene.add(mesh);
      const triggerScroll = section.offsetTop - window.innerHeight * 0.55;
      return {
        mesh, bump: 0, armed: true, level: section.dataset.level,
        collected: collected.has(section.dataset.level),
        x: toWorld(Math.max(triggerScroll, 0)) + heroScreenX + 40,
      };
    });
    const endHeroX = toWorld(document.documentElement.scrollHeight - window.innerHeight) + heroScreenX;
    worldEnd = endHeroX + 48;
    finale.x = endHeroX;
    resyncHits = true; // collect any block that now sits behind the hero
  }
  let resyncHits = false;

  function layout() {
    scale = Math.max(2, Math.round(window.innerHeight / TARGET_LOW_HEIGHT));
    lowW = Math.ceil(window.innerWidth / scale);
    lowH = Math.ceil(window.innerHeight / scale);
    heroScreenX = Math.round(lowW * (lowW < 260 ? 0.22 : 0.16));

    bg.setSize(lowW, lowH, false);
    fg.setSize(lowW, FG_HEIGHT, false);
    for (const [c, h] of [[bgCanvas, lowH], [fgCanvas, FG_HEIGHT]]) {
      c.style.width = `${lowW * scale}px`;
      c.style.height = `${h * scale}px`;
    }
    document.documentElement.style.setProperty("--ground-px", `${GROUND_H * scale}px`);
    document.documentElement.style.setProperty("--px", `${scale}px`);
    setCamera(bgCam, lowW, lowH);
    setCamera(fgCam, lowW, FG_HEIGHT);

    sky.scale.set(lowW, lowH, 1);
    sky.position.set(lowW / 2, lowH / 2, -1);
    sun.position.set(Math.round(lowW * 0.8), Math.round(lowH * 0.62), 0);
    buildBlocks();
  }

  function collect(b) {
    if (b.collected) return;
    b.collected = true;
    coins += 1;
    if (hud.coins) hud.coins.textContent = String(coins).padStart(2, "0");
  }

  // Timed (not position-based) jump so the hero lands instead of hovering under the
  // block when the page stops scrolling. The hit at the jump apex unlocks the achievement.
  function updateFinale(dt, heroWorldX, camX, heroY) {
    const dx = heroWorldX - finale.x;
    if (dx < -JUMP_RANGE) finale.armed = true;
    if (finale.armed && finale.t < 0 && dx >= -4) { finale.t = 0; finale.armed = false; }
    let y = heroY;
    if (finale.t >= 0) {
      finale.t += dt;
      const p = finale.t / FINALE_JUMP_TIME;
      if (p < 1) y = Math.max(y, GROUND_H + JUMP_HEIGHT * Math.sin(Math.PI * p));
      if (!finale.hitDone && p >= 0.5) {
        finale.hitDone = true;
        finale.bump = 1;
        vfx.celebrate(finale.x, BLOCK_Y + 16);
        // Fires on every hit, so the achievement card opens each time.
        window.dispatchEvent(new CustomEvent("level-complete", { detail: { coins, total: blocks.length } }));
      }
      if (p >= 1) { finale.t = -1; finale.hitDone = false; }
    }
    finale.bump = Math.max(0, finale.bump - dt * 5);
    trophy.position.set(Math.round(finale.x - camX), BLOCK_Y + Math.round(Math.sin(finale.bump * Math.PI) * 4), 0);
    return y;
  }

  // ---- Loop ----
  const clock = new THREE.Clock();
  let lastWorldX = 0, facing = 1, frames = 0, fpsTimer = 0, wasAirborne = false;

  function frame() {
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    const camX = toWorld(window.scrollY);
    const heroWorldX = camX + heroScreenX;
    const moved = heroWorldX - lastWorldX;
    const prevWorldX = lastWorldX;
    lastWorldX = heroWorldX;
    if (Math.abs(moved) > 0.3) facing = moved > 0 ? 1 : -1;

    layers.forEach((l) => l.update(camX, lowW, t));
    ground.update(camX, lowW, t);

    // Jump arc is a pure function of distance to the nearest block → scrubbable.
    let heroY = GROUND_H;
    let currentLevel = null;
    for (const b of blocks) {
      const dx = heroWorldX - b.x;
      if (Math.abs(dx) < JUMP_RANGE) heroY = Math.max(heroY, GROUND_H + JUMP_HEIGHT * (1 - (dx / JUMP_RANGE) ** 2));
      // Hit when the hero is under the block OR passed it this frame (fast scroll / nav jump).
      // Each forward pass plays the full hit VFX; the coin counter counts each world once.
      if (Math.abs(dx) > JUMP_RANGE) b.armed = true;
      if (resyncHits) {
        if (dx >= 0) { collect(b); b.armed = false; } // silently collect worlds already passed
      } else {
        const crossed = (prevWorldX - b.x) * dx <= 0 && Math.abs(moved) > 0;
        if (b.armed && (Math.abs(dx) < 3 || crossed)) {
          b.armed = false;
          b.bump = 1;
          vfx.hit(b.x, BLOCK_Y + 16);
          collect(b);
        }
      }
      if (dx >= -3) currentLevel = b.level;
      b.bump = Math.max(0, b.bump - dt * 6);
      b.mesh.position.set(Math.round(b.x - camX), BLOCK_Y + Math.round(Math.sin(b.bump * Math.PI) * 3), 0);
      b.mesh.visible = b.x - camX > -20 && b.x - camX < lowW + 20;
    }
    resyncHits = false;
    if (hud.world && currentLevel) hud.world.textContent = currentLevel;
    heroY = updateFinale(dt, heroWorldX, camX, heroY);

    const running = Math.abs(moved) > 0.3;
    const runFrame = 1 + (Math.floor(Math.abs(heroWorldX) / 5) % 2);
    hero.material.map = heroFrames[heroY > GROUND_H + 0.5 ? 3 : running ? runFrame : 0];
    hero.position.set(heroScreenX, Math.round(heroY), 1);
    hero.scale.x = facing;

    const airborne = heroY > GROUND_H + 0.5;
    if (wasAirborne && !airborne) vfx.dust(heroWorldX, GROUND_H);
    wasAirborne = airborne;
    vfx.update(dt, camX);

    ankh.position.set(Math.round(worldEnd - camX), GROUND_H, 0);

    bg.render(bgScene, bgCam);
    fg.render(fgScene, fgCam);

    frames++; fpsTimer += dt;
    if (fpsTimer > 0.5 && hud.fps) { hud.fps.textContent = Math.round(frames / fpsTimer); frames = 0; fpsTimer = 0; }
    requestAnimationFrame(frame);
  }

  layout();
  window.addEventListener("resize", layout);
  let rebuildTimer = 0;
  new ResizeObserver(() => {
    clearTimeout(rebuildTimer);
    rebuildTimer = setTimeout(buildBlocks, 150);
  }).observe(document.body);
  requestAnimationFrame(frame);
}

try {
  init();
} catch (err) {
  console.error("Pixel world failed to start:", err);
  document.documentElement.classList.add("no-webgl");
}
