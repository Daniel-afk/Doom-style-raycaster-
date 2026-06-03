// Sprite rendering: enemy soldiers drawn procedurally, sorted by distance

const SPRITE_SCALE = 1.0;

// Pre-render enemy sprite frames to ImageData
const enemyFrames = {};

function drawSoldierFrame(ctx, w, h, frame, state) {
  ctx.clearRect(0, 0, w, h);
  const cxPos = w / 2;

  if (state === 'dead') {
    // Lying down silhouette
    ctx.fillStyle = '#3a3020';
    ctx.fillRect(cxPos - 22, h * 0.78, 44, 10);
    ctx.fillStyle = '#2a2010';
    ctx.fillRect(cxPos - 24, h * 0.76, 12, 14);
    return;
  }

  const bobY = (state === 'attack') ? 0 : (frame === 0 ? -2 : 2);
  const legSwing = frame === 0 ? 3 : -3;
  const by = h * 0.25 + bobY;

  // Helmet (Stahlhelm / Brodie style)
  ctx.fillStyle = '#4a4a2e';
  ctx.beginPath();
  ctx.ellipse(cxPos, by + 8, 11, 7, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#3a3a22';
  ctx.beginPath();
  ctx.ellipse(cxPos, by + 10, 13, 3, 0, 0, Math.PI);
  ctx.fill();

  // Face (just a dark patch)
  ctx.fillStyle = '#5a3828';
  ctx.beginPath();
  ctx.ellipse(cxPos, by + 17, 7, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Body / greatcoat
  const coatColor = state === 'attack' ? '#4a3020' : '#3a3a1e';
  ctx.fillStyle = coatColor;
  ctx.fillRect(cxPos - 10, by + 22, 20, 28);

  // Belt
  ctx.fillStyle = '#2a2010';
  ctx.fillRect(cxPos - 11, by + 36, 22, 4);

  // Arms
  ctx.fillStyle = '#3a3a1e';
  if (state === 'attack') {
    // Raised rifle
    ctx.fillRect(cxPos + 8, by + 20, 5, 22);
    ctx.fillStyle = '#5a3a18';
    ctx.fillRect(cxPos + 11, by + 14, 3, 28);
  } else {
    ctx.fillRect(cxPos - 14, by + 24, 5, 18);
    ctx.fillRect(cxPos + 9, by + 24, 5, 18);
    // Rifle at side
    ctx.fillStyle = '#5a3a18';
    ctx.fillRect(cxPos + 12, by + 24, 3, 30);
  }

  // Legs
  ctx.fillStyle = '#2e2e1a';
  ctx.fillRect(cxPos - 8 + legSwing, by + 50, 8, 18);
  ctx.fillRect(cxPos + 1 - legSwing, by + 50, 8, 18);

  // Boots
  ctx.fillStyle = '#1a1008';
  ctx.fillRect(cxPos - 10 + legSwing, by + 65, 10, 6);
  ctx.fillRect(cxPos - 1 - legSwing, by + 65, 10, 6);
}

const SPRITE_SIZE = 64;

function initSprites() {
  const offCanvas = document.createElement('canvas');
  offCanvas.width  = SPRITE_SIZE;
  offCanvas.height = SPRITE_SIZE;
  const ctx = offCanvas.getContext('2d');

  const states = ['patrol', 'chase', 'attack', 'dead'];
  const frames = [0, 1];

  for (const st of states) {
    enemyFrames[st] = [];
    for (const fr of frames) {
      drawSoldierFrame(ctx, SPRITE_SIZE, SPRITE_SIZE, fr, st);
      enemyFrames[st].push(ctx.getImageData(0, 0, SPRITE_SIZE, SPRITE_SIZE));
      if (st === 'dead') break; // only 1 dead frame
    }
  }
}

// Called each frame to render sprites into the pixel buffer
// zBuffer: Float32Array of per-column perpendicular distances from raycaster
function renderSprites(imgData, zBuffer) {
  const sw = imgData.width, sh = imgData.height;
  const halfW = sw / 2, halfH = sh / 2;
  const pixels = new Uint32Array(imgData.data.buffer);

  // Sort enemies far to near
  const sorted = enemies
    .map(e => {
      const dx = e.x - player.x, dy = e.y - player.y;
      return { e, dist2: dx*dx + dy*dy };
    })
    .sort((a, b) => b.dist2 - a.dist2);

  for (const { e, dist2 } of sorted) {
    const dist = Math.sqrt(dist2);
    if (dist < 0.1) continue;

    // Transform sprite to camera space
    const dx = e.x - player.x;
    const dy = e.y - player.y;

    const invDet = 1.0 / (
      Math.cos(player.angle + FOV/2) * Math.sin(player.angle - FOV/2) -
      Math.cos(player.angle - FOV/2) * Math.sin(player.angle + FOV/2)
    );
    const camRX = Math.cos(player.angle - FOV/2);
    const camRY = Math.sin(player.angle - FOV/2);
    const planeX = Math.cos(player.angle + FOV/2) - camRX;
    const planeY = Math.sin(player.angle + FOV/2) - camRY;

    const transformX = invDet * (Math.sin(player.angle - FOV/2) * dx - Math.cos(player.angle - FOV/2) * dy);
    const transformY = invDet * (-planeY * dx + planeX * dy);

    if (transformY <= 0.1) continue;

    const spriteScreenX = Math.floor(halfW * (1 + transformX / transformY));
    const spriteH = Math.abs(Math.floor(sh / transformY)) * SPRITE_SCALE;
    const spriteW = spriteH;

    const drawStartY = Math.floor(-spriteH / 2 + halfH + player.bobOffset);
    const drawEndY   = Math.floor( spriteH / 2 + halfH + player.bobOffset);
    const drawStartX = Math.floor(-spriteW / 2 + spriteScreenX);
    const drawEndX   = Math.floor( spriteW / 2 + spriteScreenX);

    const frame = enemyFrames[e.state] || enemyFrames['patrol'];
    const frameImg = frame[e.animFrame < frame.length ? e.animFrame : 0];
    const fdata = frameImg.data;

    // Distance fog
    const fogFactor = Math.max(0, Math.min(1, 1 - (dist - 2) / 12));

    for (let stripe = drawStartX; stripe < drawEndX; stripe++) {
      if (stripe < 0 || stripe >= sw) continue;
      if (transformY >= zBuffer[stripe]) continue; // occluded by wall

      const texX = Math.floor((stripe - drawStartX) / spriteW * SPRITE_SIZE);

      for (let y = drawStartY; y < drawEndY; y++) {
        if (y < 0 || y >= sh) continue;
        const texY = Math.floor((y - drawStartY) / spriteH * SPRITE_SIZE);
        const fi = (texY * SPRITE_SIZE + texX) * 4;
        const alpha = fdata[fi + 3];
        if (alpha < 128) continue;

        let r = Math.floor(fdata[fi]   * fogFactor);
        let g = Math.floor(fdata[fi+1] * fogFactor);
        let b = Math.floor(fdata[fi+2] * fogFactor);

        // Red flash when hit
        if (e.hitTimer > 0) {
          const t = e.hitTimer / 0.18;
          r = Math.min(255, r + Math.floor(120 * t));
          g = Math.floor(g * (1 - 0.6 * t));
          b = Math.floor(b * (1 - 0.6 * t));
        }

        pixels[y * sw + stripe] = (255 << 24) | (b << 16) | (g << 8) | r;
      }
    }
  }
}
