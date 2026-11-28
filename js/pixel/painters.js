// Procedural pixel painters for the Egyptian parallax layers.
// Every function draws on whole pixels so the art stays crisp when upscaled.

const C = {
  skyBands: ["#3a6fd8", "#4a85e6", "#5c9cf0", "#74b3f7", "#8fc8fb", "#b2dafb", "#d6e6f0", "#f6e3b4", "#fbcf8a"],
  cloud: "#ffffff", cloudShade: "#cfe3f7",
  sun: "#fff3b0", sunRim: "#ffd166",
  pyrLit: "#efcd8c", pyrShade: "#c99a58", pyrLine: "#b9864a", pyrCap: "#ffe08a",
  duneLit: "#e9b96a", duneShade: "#cf9a4e", dune2: "#d8a85a",
  trunk: "#7a4a24", trunkDark: "#55321a", frond: "#3e8e41", frondDark: "#2a6630",
  stone: "#d7b377", stoneShade: "#b48a52", stoneDark: "#8a6436", glyph: "#1f4fa8", glyphRed: "#c8553d",
  sandTop: "#f6d993", sand: "#e8bf6e", mortar: "#a57b44",
  water: "#2f7fd1", waterLit: "#7fc4ff",
};

function canvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")];
}

const px = (ctx, color, x, y, w = 1, h = 1) => { ctx.fillStyle = color; ctx.fillRect(x | 0, y | 0, w, h); };

/** Banded vertical sky gradient, 1px wide (stretched by the renderer). */
export function paintSky(height = 120) {
  const [c, ctx] = canvas(1, height);
  const bands = C.skyBands;
  for (let y = 0; y < height; y++) {
    const i = Math.min(bands.length - 1, Math.floor((y / height) * bands.length));
    px(ctx, bands[i], 0, y);
  }
  return c;
}

export function paintSun(r = 14) {
  const size = r * 2 + 6;
  const [c, ctx] = canvas(size, size);
  const m = size / 2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x + 0.5 - m, y + 0.5 - m);
      if (d < r - 2) px(ctx, C.sun, x, y);
      else if (d < r) px(ctx, C.sunRim, x, y);
      else if (d < r + 3 && (x + y) % 2 === 0) px(ctx, C.sunRim, x, y);
    }
  }
  return c;
}

function cloud(ctx, x, y, w) {
  const h = Math.round(w / 3);
  for (let yy = 0; yy < h; yy++) {
    for (let xx = 0; xx < w; xx++) {
      const nx = (xx - w / 2) / (w / 2);
      const ny = (yy - h / 2) / (h / 2);
      const bump = Math.sin(xx * 0.45) * 0.18;
      if (nx * nx + ny * ny < 1 + bump) px(ctx, yy > h * 0.65 ? C.cloudShade : C.cloud, x + xx, y + yy);
    }
  }
}

export function paintClouds(w = 400, h = 40) {
  const [c, ctx] = canvas(w, h);
  cloud(ctx, 12, 6, 42); cloud(ctx, 120, 18, 30); cloud(ctx, 210, 4, 54); cloud(ctx, 320, 16, 36);
  return c;
}

function pyramid(ctx, cx, baseY, height) {
  for (let row = 0; row < height; row++) {
    const y = baseY - height + row;
    const half = row;
    px(ctx, C.pyrLit, cx - half, y, half, 1);
    px(ctx, C.pyrShade, cx, y, half + 1, 1);
    if (row % 4 === 3) { px(ctx, C.pyrLine, cx - half, y, half, 1); }
  }
  for (let row = 0; row < 4; row++) px(ctx, C.pyrCap, cx - row, baseY - height + row, row * 2 + 1, 1);
}

export function paintPyramids(w = 360, h = 80) {
  const [c, ctx] = canvas(w, h);
  pyramid(ctx, 60, h, 62);
  pyramid(ctx, 128, h, 44);
  pyramid(ctx, 168, h, 28);
  pyramid(ctx, 280, h, 54);
  return c;
}

function palm(ctx, x, baseY, height) {
  for (let i = 0; i < height; i++) {
    const sway = Math.round(Math.sin(i / height * 1.6) * 3);
    px(ctx, i % 3 === 0 ? C.trunkDark : C.trunk, x + sway, baseY - i, 2, 1);
  }
  const topX = x + Math.round(Math.sin(1.6) * 3);
  const topY = baseY - height;
  const fronds = [[-1, 0.35], [1, 0.35], [-1, -0.25], [1, -0.25], [-0.4, 0.9], [0.4, 0.9]];
  for (const [dir, slope] of fronds) {
    for (let i = 0; i < 9; i++) {
      const fx = topX + Math.round(dir * i);
      const fy = topY + Math.round(i * slope * 0.6 + (i * i) / 18);
      px(ctx, i > 5 ? C.frondDark : C.frond, fx, fy, 2, 1);
    }
  }
}

export function paintDunes(w = 320, h = 60) {
  const [c, ctx] = canvas(w, h);
  for (let x = 0; x < w; x++) {
    const t = (x / w) * Math.PI * 2;
    const crest = Math.round(h * 0.45 + Math.sin(t * 2) * 7 + Math.sin(t * 5 + 1) * 3);
    for (let y = crest; y < h; y++) {
      const shade = Math.cos(t * 2) > 0.2;
      const dither = (x + y) % 2 === 0;
      px(ctx, shade && dither ? C.duneShade : y > crest + 10 ? C.dune2 : C.duneLit, x, y);
    }
  }
  palm(ctx, 40, h - 14, 22);
  palm(ctx, 52, h - 12, 16);
  palm(ctx, 210, h - 16, 24);
  return c;
}

function obelisk(ctx, x, baseY, height) {
  const w = 8;
  for (let i = 0; i < height; i++) {
    const inset = Math.floor((i / height) * 2);
    px(ctx, C.stone, x + inset, baseY - i, w - inset * 2 - 2, 1);
    px(ctx, C.stoneShade, x + w - inset - 2, baseY - i, 2, 1);
    if (i % 6 === 2 && i < height - 4) px(ctx, C.glyph, x + 3, baseY - i, 1, 1);
    if (i % 6 === 4 && i < height - 4) px(ctx, C.glyphRed, x + 3, baseY - i, 1, 1);
  }
  for (let r = 0; r < 4; r++) px(ctx, C.pyrCap, x + 4 - r, baseY - height - 3 + r, r * 2, 1);
}

function columns(ctx, x, baseY) {
  for (let k = 0; k < 3; k++) {
    const cx = x + k * 14;
    const height = [26, 20, 30][k];
    px(ctx, C.stone, cx, baseY - height, 8, height);
    px(ctx, C.stoneShade, cx + 6, baseY - height, 2, height);
    px(ctx, C.stoneDark, cx - 1, baseY - height - 3, 10, 3);
    for (let g = 4; g < height - 2; g += 5) px(ctx, C.glyph, cx + 3, baseY - height + g, 2, 2);
  }
  px(ctx, C.stoneDark, x - 2, baseY - 33, 34, 3);
}

function sphinx(ctx, x, baseY) {
  px(ctx, C.stone, x, baseY - 10, 34, 10);
  px(ctx, C.stoneShade, x, baseY - 3, 34, 3);
  px(ctx, C.stone, x + 26, baseY - 20, 9, 12);
  px(ctx, C.glyph, x + 26, baseY - 20, 9, 3);
  px(ctx, C.glyph, x + 25, baseY - 17, 2, 7);
  px(ctx, C.glyph, x + 34, baseY - 17, 2, 7);
  px(ctx, C.stoneDark, x + 31, baseY - 15, 1, 1);
}

export function paintTemples(w = 420, h = 64) {
  const [c, ctx] = canvas(w, h);
  obelisk(ctx, 20, h - 1, 44);
  columns(ctx, 90, h);
  sphinx(ctx, 200, h);
  palm(ctx, 260, h - 1, 26);
  obelisk(ctx, 330, h - 1, 36);
  palm(ctx, 380, h - 1, 20);
  return c;
}

/** Tileable ground: sandy top over limestone bricks with tiny glyphs. 32x16. */
export function paintGround(w = 32, h = 16) {
  const [c, ctx] = canvas(w, h);
  px(ctx, C.sandTop, 0, 0, w, 2);
  px(ctx, C.sand, 0, 2, w, 2);
  for (let x = 0; x < w; x += 2) px(ctx, C.sandTop, x, 2, 1, 1);
  for (let row = 0; row < 3; row++) {
    const y = 4 + row * 4;
    const offset = row % 2 ? 8 : 0;
    px(ctx, C.stone, 0, y, w, 4);
    px(ctx, C.mortar, 0, y + 3, w, 1);
    for (let x = offset; x < w + 16; x += 16) {
      px(ctx, C.mortar, x % w, y, 1, 4);
      px(ctx, C.stoneShade, (x + 1) % w, y + 2, 14, 1);
    }
  }
  px(ctx, C.glyph, 5, 6, 2, 1); px(ctx, C.glyph, 6, 5, 1, 1);
  px(ctx, C.glyphRed, 21, 10, 1, 2); px(ctx, C.glyph, 13, 14, 2, 1);
  return c;
}

/** Golden ankh gate marking the end of the level. */
export function paintAnkh(w = 20, h = 40) {
  const [c, ctx] = canvas(w, h);
  const gold = "#f2b632", dark = "#2b1d0e", lit = "#ffe08a";
  for (let y = 0; y < 14; y++) {
    for (let x = 0; x < w; x++) {
      const nx = (x + 0.5 - w / 2) / 7;
      const ny = (y + 0.5 - 7) / 7;
      const d = nx * nx + ny * ny;
      if (d < 1 && d > 0.35) px(ctx, x < w / 2 ? lit : gold, x, y);
    }
  }
  px(ctx, gold, 1, 14, w - 2, 4);
  px(ctx, lit, 1, 14, w - 2, 1);
  px(ctx, gold, w / 2 - 2, 18, 4, h - 18);
  px(ctx, lit, w / 2 - 2, 18, 1, h - 18);
  px(ctx, dark, 0, h - 2, w, 2);
  return c;
}
