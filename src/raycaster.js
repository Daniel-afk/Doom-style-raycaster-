const SCREEN_W = 480;
const SCREEN_H = 320;
const HALF_H   = SCREEN_H / 2;

let renderCanvas  = null;
let renderCtx     = null;
let renderImgData = null;
let renderPixels  = null;
let zBuffer       = null;

function initRaycaster(canvas) {
  renderCanvas  = canvas;
  renderCtx     = canvas.getContext('2d');
  renderCtx.imageSmoothingEnabled = false;
  renderImgData = renderCtx.createImageData(SCREEN_W, SCREEN_H);
  renderPixels  = new Uint32Array(renderImgData.data.buffer);
  zBuffer       = new Float32Array(SCREEN_W);
}

function applyFog(r, g, b, dist) {
  const fog = Math.max(0, Math.min(1, 1 - (dist - 1.5) / 13));
  return [r * fog, g * fog, b * fog];
}

function drawCeilingAndFloor() {
  for (let y = 0; y < SCREEN_H; y++) {
    if (y < HALF_H) {
      // Ceiling: dark overcast sky gradient
      const t = y / HALF_H;
      const r = Math.floor(18 + t * 22);
      const g = Math.floor(16 + t * 18);
      const b = Math.floor(12 + t * 14);
      const color = (255 << 24) | (b << 16) | (g << 8) | r;
      for (let x = 0; x < SCREEN_W; x++) {
        renderPixels[y * SCREEN_W + x] = color;
      }
    } else {
      // Floor: muddy brown with slight distance darkening
      const rowDist = SCREEN_H / (2 * (y - HALF_H) + 0.5);
      const fog = Math.max(0, Math.min(1, 1 - (rowDist - 1) / 10));
      const r = Math.floor(62 * fog);
      const g = Math.floor(43 * fog);
      const b = Math.floor(26 * fog);
      const color = (255 << 24) | (b << 16) | (g << 8) | r;
      for (let x = 0; x < SCREEN_W; x++) {
        renderPixels[y * SCREEN_W + x] = color;
      }
    }
  }
}

function castWalls() {
  const halfFov = FOV / 2;

  for (let col = 0; col < SCREEN_W; col++) {
    // Ray angle for this column
    const rayAngle = player.angle - halfFov + (col / SCREEN_W) * FOV;
    const rdx = Math.cos(rayAngle);
    const rdy = Math.sin(rayAngle);

    let mapX = Math.floor(player.x);
    let mapY = Math.floor(player.y);

    // DDA setup
    const deltaDistX = Math.abs(1 / rdx);
    const deltaDistY = Math.abs(1 / rdy);

    let stepX, stepY, sideDistX, sideDistY;

    if (rdx < 0) { stepX = -1; sideDistX = (player.x - mapX) * deltaDistX; }
    else          { stepX =  1; sideDistX = (mapX + 1 - player.x) * deltaDistX; }

    if (rdy < 0) { stepY = -1; sideDistY = (player.y - mapY) * deltaDistY; }
    else          { stepY =  1; sideDistY = (mapY + 1 - player.y) * deltaDistY; }

    let side = 0;
    let tileType = 0;

    for (let i = 0; i < 48; i++) {
      if (sideDistX < sideDistY) {
        sideDistX += deltaDistX;
        mapX += stepX;
        side = 0;
      } else {
        sideDistY += deltaDistY;
        mapY += stepY;
        side = 1;
      }
      tileType = mapGet(mapX, mapY);
      if (tileType !== TILE_EMPTY && tileType !== TILE_WIRE) break;
    }

    // Perpendicular distance (fisheye correction)
    let perpDist;
    if (side === 0) perpDist = (mapX - player.x + (1 - stepX) / 2) / rdx;
    else            perpDist = (mapY - player.y + (1 - stepY) / 2) / rdy;

    if (perpDist <= 0) perpDist = 0.001;
    zBuffer[col] = perpDist;

    const wallH   = Math.min(SCREEN_H * 2, Math.floor(SCREEN_H / perpDist));
    const drawTop = Math.max(0, Math.floor((SCREEN_H - wallH) / 2));
    const drawBot = Math.min(SCREEN_H - 1, Math.floor((SCREEN_H + wallH) / 2));

    // Texture UV
    let wallX;
    if (side === 0) wallX = player.y + perpDist * rdy;
    else            wallX = player.x + perpDist * rdx;
    wallX -= Math.floor(wallX);

    const fogFactor = Math.max(0, Math.min(1, 1 - (perpDist - 1.5) / 13));
    const sideDim   = side === 1 ? 0.72 : 1.0;

    for (let y = drawTop; y <= drawBot; y++) {
      const texV = (y - (SCREEN_H - wallH) / 2) / wallH;
      const { r, g, b } = sampleTexture(tileType, wallX, texV);
      const fr = Math.floor(r * fogFactor * sideDim);
      const fg = Math.floor(g * fogFactor * sideDim);
      const fb = Math.floor(b * fogFactor * sideDim);
      renderPixels[y * SCREEN_W + col] = (255 << 24) | (fb << 16) | (fg << 8) | fr;
    }
  }
}

function flushFrame() {
  // Put pixels to canvas
  renderCtx.putImageData(renderImgData, 0, 0);
}
