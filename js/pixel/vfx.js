// Pixel VFX for the foreground: block-hit burst, spinning coin, sparkles, "+1", landing dust.
import * as THREE from "three";
import { spriteCanvas, COIN, SPARKLE, PLUS_ONE, PALETTE } from "./sprites.js?v=20261129b";

const GRAVITY = -260;
const POOL_SIZE = 64;
const COIN_RISE_TIME = 0.45;
const SPARK_COLORS = [0xffe08a, 0xf2b632, 0xffffff, 0xff9f43];
const DUST_COLORS = [0xf6d993, 0xe8bf6e, 0xfff3c4];

function nearestTexture(canvas) {
  const t = new THREE.CanvasTexture(canvas);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function spriteMesh(canvas) {
  const geo = new THREE.PlaneGeometry(canvas.width, canvas.height);
  geo.translate(0, canvas.height / 2, 0);
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: nearestTexture(canvas), transparent: true, alphaTest: 0.5 }));
}

/** "+1" with a 1px dark drop shadow, baked into one canvas. */
function plusOneCanvas() {
  const light = spriteCanvas(PLUS_ONE);
  const dark = spriteCanvas(PLUS_ONE, { ...PALETTE, W: PALETTE.K });
  const c = document.createElement("canvas");
  c.width = light.width + 1;
  c.height = light.height + 1;
  const ctx = c.getContext("2d");
  ctx.drawImage(dark, 1, 1);
  ctx.drawImage(light, 0, 0);
  return c;
}

export function createVfx(scene) {
  const coinCanvas = spriteCanvas(COIN);
  const sparkleCanvas = spriteCanvas(SPARKLE);
  const plusCanvas = plusOneCanvas();

  const pixelGeo = new THREE.PlaneGeometry(1, 1);
  const particles = Array.from({ length: POOL_SIZE }, () => {
    const mesh = new THREE.Mesh(pixelGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }));
    mesh.visible = false;
    scene.add(mesh);
    return { mesh, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 0, size: 1, active: false };
  });
  const actors = []; // coins, sparkles, "+1" labels

  function emit(x, y, count, { colors, speed, up, life, size }) {
    let spawned = 0;
    for (const p of particles) {
      if (p.active) continue;
      const angle = Math.random() * Math.PI;
      Object.assign(p, {
        active: true, x, y, life: 0,
        vx: Math.cos(angle) * speed * (0.4 + Math.random() * 0.6),
        vy: up * (0.5 + Math.random() * 0.7),
        max: life * (0.7 + Math.random() * 0.5),
        size: size + (Math.random() < 0.3 ? 1 : 0),
      });
      p.mesh.material.color.setHex(colors[(Math.random() * colors.length) | 0]);
      p.mesh.visible = true;
      if (++spawned >= count) break;
    }
  }

  function addActor(canvas, x, y, kind) {
    const mesh = spriteMesh(canvas);
    scene.add(mesh);
    actors.push({ mesh, x, y, kind, life: 0 });
  }

  function removeActor(i) {
    const { mesh } = actors[i];
    scene.remove(mesh);
    mesh.geometry.dispose();
    mesh.material.map.dispose();
    mesh.material.dispose();
    actors.splice(i, 1);
  }

  function updateCoin(a, camX) {
    const t = Math.min(a.life / COIN_RISE_TIME, 1);
    const rise = 30 * (1 - (1 - t) * (1 - t));
    a.mesh.position.set(Math.round(a.x - camX), Math.round(a.y + rise), 4);
    const spin = Math.cos(a.life * 18);
    a.mesh.scale.x = Math.abs(spin) < 0.3 ? 0.3 : Math.sign(spin);
    if (a.life < COIN_RISE_TIME) return false;
    emit(a.x, a.y + 34, 8, { colors: SPARK_COLORS, speed: 60, up: 60, life: 0.4, size: 1 });
    addActor(sparkleCanvas, a.x - 7, a.y + 30, "sparkle");
    addActor(sparkleCanvas, a.x + 7, a.y + 36, "sparkle");
    addActor(plusCanvas, a.x, a.y + 38, "plus");
    return true;
  }

  return {
    /** Block hit at world x, with the block's top edge at y. */
    hit(x, blockTop) {
      emit(x, blockTop, 12, { colors: SPARK_COLORS, speed: 70, up: 120, life: 0.55, size: 1 });
      addActor(coinCanvas, x, blockTop, "coin");
    },
    /** Big finale burst for the achievement block. */
    celebrate(x, blockTop) {
      emit(x, blockTop, 28, { colors: SPARK_COLORS, speed: 110, up: 170, life: 0.9, size: 2 });
      addActor(coinCanvas, x, blockTop, "coin");
      for (let i = 0; i < 4; i++) addActor(sparkleCanvas, x - 18 + i * 12, blockTop + 8 + (i % 2) * 14, "sparkle");
    },
    /** Hero landed at world x on ground y. */
    dust(x, y) {
      emit(x, y, 6, { colors: DUST_COLORS, speed: 40, up: 30, life: 0.35, size: 1 });
    },
    update(dt, camX) {
      for (const p of particles) {
        if (!p.active) continue;
        p.life += dt;
        p.vy += GRAVITY * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const s = p.life / p.max > 0.7 ? Math.max(1, p.size - 1) : p.size;
        p.mesh.scale.set(s, s, 1);
        p.mesh.position.set(Math.round(p.x - camX), Math.round(p.y), 3);
        if (p.life >= p.max) { p.active = false; p.mesh.visible = false; }
      }
      for (let i = actors.length - 1; i >= 0; i--) {
        const a = actors[i];
        a.life += dt;
        let done;
        if (a.kind === "coin") {
          done = updateCoin(a, camX);
        } else if (a.kind === "sparkle") {
          a.mesh.position.set(Math.round(a.x - camX), Math.round(a.y), 4);
          a.mesh.visible = Math.floor(a.life * 24) % 2 === 0;
          const k = a.life < 0.15 ? 1 : a.life < 0.3 ? 0.6 : 0.3;
          a.mesh.scale.set(k, k, 1);
          done = a.life > 0.4;
        } else {
          a.mesh.position.set(Math.round(a.x - camX), Math.round(a.y + a.life * 22), 5);
          a.mesh.visible = a.life < 0.5 || Math.floor(a.life * 16) % 2 === 0;
          done = a.life > 0.8;
        }
        if (done) removeActor(i);
      }
    },
  };
}
