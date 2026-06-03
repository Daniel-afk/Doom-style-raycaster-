const TEX_SIZE = 64;
const textures = {};

// Seeded LCG random for deterministic textures
function makeRng(seed) {
  let s = seed;
  return () => { s = (s * 1664525 + 1013904223) & 0xffffffff; return (s >>> 0) / 0xffffffff; };
}

function createMudTexture() {
  const data = new Uint8ClampedArray(TEX_SIZE * TEX_SIZE * 4);
  const rng = makeRng(42);
  for (let y = 0; y < TEX_SIZE; y++) {
    for (let x = 0; x < TEX_SIZE; x++) {
      const i = (y * TEX_SIZE + x) * 4;
      const n = rng();
      const rock = rng() < 0.04;
      if (rock) {
        const v = 25 + Math.floor(rng() * 20);
        data[i] = v + 10; data[i+1] = v; data[i+2] = v - 5; data[i+3] = 255;
      } else {
        const base = 55 + Math.floor(n * 30);
        data[i]   = base + 15;
        data[i+1] = base - 5;
        data[i+2] = base - 20;
        data[i+3] = 255;
      }
    }
  }
  return new ImageData(data, TEX_SIZE, TEX_SIZE);
}

function createWoodTexture() {
  const data = new Uint8ClampedArray(TEX_SIZE * TEX_SIZE * 4);
  const rng = makeRng(77);
  for (let y = 0; y < TEX_SIZE; y++) {
    const plank = Math.floor(y / 10) % 2;
    const baseR = plank ? 120 : 100;
    const baseG = plank ?  80 :  65;
    const baseB = plank ?  40 :  30;
    for (let x = 0; x < TEX_SIZE; x++) {
      const i = (y * TEX_SIZE + x) * 4;
      const grain = (rng() - 0.5) * 18;
      const knot = rng() < 0.005 ? -30 : 0;
      data[i]   = Math.max(0, Math.min(255, baseR + grain + knot));
      data[i+1] = Math.max(0, Math.min(255, baseG + grain + knot));
      data[i+2] = Math.max(0, Math.min(255, baseB + grain + knot));
      data[i+3] = 255;
      // nail line every 8px horizontal
      if (x % 8 === 0) { data[i] = 40; data[i+1] = 28; data[i+2] = 18; }
    }
    // horizontal plank edge
    if (y % 10 === 0 || y % 10 === 9) {
      for (let x = 0; x < TEX_SIZE; x++) {
        const i = (y * TEX_SIZE + x) * 4;
        data[i] = 35; data[i+1] = 24; data[i+2] = 14;
      }
    }
  }
  return new ImageData(data, TEX_SIZE, TEX_SIZE);
}

function createSandbagTexture() {
  const data = new Uint8ClampedArray(TEX_SIZE * TEX_SIZE * 4);
  const rng = makeRng(113);
  // fill background mud
  for (let i = 0; i < data.length; i += 4) {
    data[i] = 60; data[i+1] = 48; data[i+2] = 28; data[i+3] = 255;
  }
  // draw stacked bag rows
  const bagH = 14;
  const bagW = 28;
  for (let row = 0; row < 5; row++) {
    const offsetX = (row % 2) * (bagW / 2);
    for (let col = -1; col < 3; col++) {
      const bx = Math.floor(offsetX + col * bagW);
      const by = Math.floor(row * bagH + 2);
      const r = 130 + Math.floor(rng() * 25);
      const g = 108 + Math.floor(rng() * 20);
      const b = 62  + Math.floor(rng() * 15);
      for (let py = 0; py < bagH - 2; py++) {
        for (let px = 0; px < bagW - 2; px++) {
          const tx = bx + px, ty = by + py;
          if (tx < 0 || tx >= TEX_SIZE || ty < 0 || ty >= TEX_SIZE) continue;
          const ci = (ty * TEX_SIZE + tx) * 4;
          const edge = (px < 2 || px > bagW-4 || py < 2 || py > bagH-4) ? 0.6 : 1.0;
          data[ci]   = r * edge;
          data[ci+1] = g * edge;
          data[ci+2] = b * edge;
          data[ci+3] = 255;
        }
      }
    }
  }
  return new ImageData(data, TEX_SIZE, TEX_SIZE);
}

function createDarkMudTexture() {
  const data = new Uint8ClampedArray(TEX_SIZE * TEX_SIZE * 4);
  const rng = makeRng(199);
  for (let i = 0; i < TEX_SIZE * TEX_SIZE; i++) {
    const n = rng();
    const v = Math.floor(15 + n * 12);
    data[i*4]   = v + 4;
    data[i*4+1] = v;
    data[i*4+2] = v - 4;
    data[i*4+3] = 255;
  }
  return new ImageData(data, TEX_SIZE, TEX_SIZE);
}

function initTextures() {
  const offscreen = document.createElement('canvas');
  offscreen.width = TEX_SIZE;
  offscreen.height = TEX_SIZE;
  const ctx = offscreen.getContext('2d');

  function toPixelArray(imgData) {
    const arr = new Uint32Array(TEX_SIZE * TEX_SIZE);
    const d = imgData.data;
    for (let i = 0; i < TEX_SIZE * TEX_SIZE; i++) {
      // pack RGBA as 0xAABBGGRR for little-endian ImageData
      arr[i] = (d[i*4+3] << 24) | (d[i*4+2] << 16) | (d[i*4+1] << 8) | d[i*4];
    }
    return arr;
  }

  textures[TILE_MUD]     = toPixelArray(createMudTexture());
  textures[TILE_WOOD]    = toPixelArray(createWoodTexture());
  textures[TILE_SANDBAG] = toPixelArray(createSandbagTexture());
  textures[4]            = toPixelArray(createDarkMudTexture());
}

function sampleTexture(tileType, tx, ty) {
  const texData = textures[tileType] || textures[TILE_MUD];
  const ix = Math.floor(((tx % 1) + 1) % 1 * TEX_SIZE) & (TEX_SIZE - 1);
  const iy = Math.floor(ty * TEX_SIZE) & (TEX_SIZE - 1);
  const raw = texData[iy * TEX_SIZE + ix];
  return {
    r: (raw) & 0xff,
    g: (raw >> 8) & 0xff,
    b: (raw >> 16) & 0xff,
  };
}
