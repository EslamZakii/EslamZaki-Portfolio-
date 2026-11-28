// Original hand-made pixel sprites (no third-party art).
// Each sprite is an array of equal-length strings; "." is transparent,
// every other character is looked up in the palette.

export const PALETTE = {
  K: "#2b1d0e", // outline
  H: "#d9a441", h: "#a8742a", // safari hat
  S: "#e0a26f", s: "#a86b40", // skin
  E: "#1a1a1a", W: "#ffffff",
  T: "#2aa198", t: "#1c6f69", // teal shirt
  P: "#5a3b22", B: "#3b2414", // pants, boots
  G: "#f2b632", g: "#c4861b", L: "#ffe08a", // gold
  U: "#8b5a2b", u: "#5e3a1a", // used block / stone
  A: "#1f4fa8", a: "#143477", // lapis
  R: "#c8553d",
  C: "#5b8ff0", // light lapis (trophy block highlight)
};

const HERO_HEAD = [
  ".....KKKKKK.....",
  "....KHHHHHHK....",
  "...KHHHHHHHHK...",
  "..KhhhhhhhhhhK..",
  "....KSSSSEWK....",
  "....KSSSSEWK....",
  "....KSSSSSSK....",
  ".....KsSSsK.....",
];

export const HERO_IDLE = [
  ...HERO_HEAD,
  "....KTTTTTTK....",
  "...KTTtTTtTTK...",
  "...KSTTTTTTSK...",
  "....KTTTTTTK....",
  "....KPPPPPPK....",
  "....KPPKKPPK....",
  "....KBBK.KBBK...",
  "...KBBBK.KBBBK..",
];

export const HERO_RUN_A = [
  ...HERO_HEAD,
  "....KTTTTTTK....",
  "...KTTtTTtTSK...",
  "..KSTTTTTTTK....",
  "....KTTTTTTK....",
  "....KPPPPPPK....",
  "...KPPK..KPPK...",
  "..KBBK....KBBK..",
  "..KBK......KBK..",
];

export const HERO_RUN_B = [
  ...HERO_HEAD,
  "....KTTTTTTK....",
  "...KTTtTTtTTK...",
  "....KSTTTTSK....",
  "....KTTTTTTK....",
  "....KPPPPPPK....",
  ".....KPPPPK.....",
  ".....KBBBBK.....",
  "....KBBKKBBK....",
];

export const HERO_JUMP = [
  ...HERO_HEAD,
  "..SKTTTTTTKS....",
  "..KTTtTTtTTK....",
  "...KTTTTTTK.....",
  "....KTTTTTTK....",
  "....KPPPPPPK....",
  "...KPPKKKPPK....",
  "..KBBK...KBBK...",
  "..KK.......KK...",
];

export const BLOCK = [
  "KKKKKKKKKKKKKKKK",
  "KLLLLLLLLLLLLLgK",
  "KLGGGGGGGGGGGGgK",
  "KLGGGGGGGGGGGGgK",
  "KLGGGAAAAAAGGGgK",
  "KLGGAAWWWWAAGGgK",
  "KLGAAWWAAWWAAGgK",
  "KLGGAAWWWWAAGGgK",
  "KLGGGAAAAAAGGGgK",
  "KLGGGGGAGGGGGGgK",
  "KLGGGGGAGGAGGGgK",
  "KLGGGGGAAAGGGGgK",
  "KLGGGGGGGGGGGGgK",
  "KLGGGGGGGGGGGGgK",
  "KggggggggggggggK",
  "KKKKKKKKKKKKKKKK",
];

export const BLOCK_USED = [
  "KKKKKKKKKKKKKKKK",
  "KUUUUUUUUUUUUUuK",
  "KUuUUUUUUUUUUuuK",
  "KUUUUUUUUUUUUUuK",
  "KUUUUUUUUUUUUUuK",
  "KUUUUUUUUUUUUUuK",
  "KUUUUUUUUUUUUUuK",
  "KUUUUUUUUUUUUUuK",
  "KUUUUUUUUUUUUUuK",
  "KUUUUUUUUUUUUUuK",
  "KUUUUUUUUUUUUUuK",
  "KUUUUUUUUUUUUUuK",
  "KUuUUUUUUUUUUuuK",
  "KUUUUUUUUUUUUUuK",
  "KuuuuuuuuuuuuuuK",
  "KKKKKKKKKKKKKKKK",
];

export const COIN = [
  "...KKKK...",
  "..KLLGGK..",
  ".KLGGGGgK.",
  ".KLGKKGgK.",
  ".KLKGGKgK.",
  ".KLGKKGgK.",
  ".KLKGGKgK.",
  ".KLGKKGgK.",
  ".KLGGGGgK.",
  "..KGgggK..",
  "...KKKK...",
];

export const TROPHY = [
  "...KKKKKKKKKK...",
  ".KKLLLLLLLLggKK.",
  "KGKLGGGGGGGGgKGK",
  "KGKLGGAAGGGGgKGK",
  ".KKLGAWWAGGGgKK.",
  "...KLGAAGGGgK...",
  "....KLGGGGgK....",
  ".....KLGGgK.....",
  "......KGgK......",
  "......KGgK......",
  ".....KLGGgK.....",
  "....KUUUUUUK....",
  "....KUuuuuUK....",
  "....KUUUUUUK....",
  "...KKKKKKKKKK...",
  "................",
];

// Final "achievement" block: lapis with a golden cup.
export const TROPHY_BLOCK = [
  "KKKKKKKKKKKKKKKK",
  "KCCCCCCCCCCCCCaK",
  "KCAAAAAAAAAAAAaK",
  "KCAAKLLLLLLKAAaK",
  "KCAKGLLGGGGgKAaK",
  "KCAKGLGGGGGgKAaK",
  "KCAAKLGGGGgKAAaK",
  "KCAAAKLGGgKAAAaK",
  "KCAAAAKGgKAAAAaK",
  "KCAAAAKGgKAAAAaK",
  "KCAAAKLGGgKAAAaK",
  "KCAAKUUUUUUKAAaK",
  "KCAAKKKKKKKKAAaK",
  "KCAAAAAAAAAAAAaK",
  "KaaaaaaaaaaaaaaK",
  "KKKKKKKKKKKKKKKK",
];

export const PLUS_ONE = [
  "..W.....WW.",
  "..W....WWW.",
  "WWWWW...WW.",
  "..W.....WW.",
  "..W.....WW.",
  "........WW.",
  "......WWWWW",
];

export const SPARKLE = [
  "...W...",
  "...L...",
  "..LGL..",
  "WLGWGLW",
  "..LGL..",
  "...L...",
  "...W...",
];

/** Draw a sprite into a 2D context at integer pixel (x, y). */
export function drawSprite(ctx, rows, x = 0, y = 0, palette = PALETTE) {
  rows.forEach((row, ry) => {
    [...row].forEach((ch, rx) => {
      const color = palette[ch];
      if (!color) return;
      ctx.fillStyle = color;
      ctx.fillRect(x + rx, y + ry, 1, 1);
    });
  });
}

/** Render a sprite to its own canvas (1 canvas pixel = 1 art pixel). */
export function spriteCanvas(rows, palette = PALETTE) {
  const canvas = document.createElement("canvas");
  canvas.width = rows[0].length;
  canvas.height = rows.length;
  drawSprite(canvas.getContext("2d"), rows, 0, 0, palette);
  return canvas;
}
