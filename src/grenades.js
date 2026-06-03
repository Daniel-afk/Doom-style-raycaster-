const grenades = [];

const GRENADE_SPEED  = 7.0;
const GRENADE_FUSE   = 3.0;
const GRENADE_RADIUS = 3.0;
const GRENADE_DAMAGE = 100;

function initGrenades() {
  grenades.length = 0;
}

function throwGrenade() {
  if (player.dead) return;
  if (player.grenadeCount <= 0) return;
  player.grenadeCount--;
  playGrenadeThrow();
  grenades.push({
    x: player.x + Math.cos(player.angle) * 0.6,
    y: player.y + Math.sin(player.angle) * 0.6,
    vx: Math.cos(player.angle) * GRENADE_SPEED,
    vy: Math.sin(player.angle) * GRENADE_SPEED,
    timer: GRENADE_FUSE,
    exploding: false,
    flashTimer: 0,
  });
}

function updateGrenades(dt) {
  for (let i = grenades.length - 1; i >= 0; i--) {
    const g = grenades[i];
    if (g.exploding) {
      g.flashTimer -= dt;
      if (g.flashTimer <= 0) grenades.splice(i, 1);
      continue;
    }

    g.timer -= dt;

    // Move with simple friction/bounce off walls
    const nx = g.x + g.vx * dt;
    const ny = g.y + g.vy * dt;
    if (!isSolid(nx, g.y)) g.x = nx; else g.vx *= -0.4;
    if (!isSolid(g.x, ny)) g.y = ny; else g.vy *= -0.4;
    g.vx *= 0.96;
    g.vy *= 0.96;

    if (g.timer <= 0) explodeGrenade(g);
  }
}

function explodeGrenade(g) {
  g.exploding = true;
  g.flashTimer = 0.35;
  playExplosion();

  for (const e of enemies) {
    if (e.state === 'dead') continue;
    const dx = e.x - g.x, dy = e.y - g.y;
    const dist = Math.sqrt(dx*dx + dy*dy);
    if (dist < GRENADE_RADIUS) {
      e.health -= GRENADE_DAMAGE * (1 - dist / GRENADE_RADIUS);
      if (e.health <= 0) e.state = 'dead';
    }
  }

  // Self-damage if close
  const pdx = player.x - g.x, pdy = player.y - g.y;
  const pdist = Math.sqrt(pdx*pdx + pdy*pdy);
  if (pdist < GRENADE_RADIUS) {
    const dmg = 60 * (1 - pdist / GRENADE_RADIUS);
    player.health = Math.max(0, player.health - dmg);
    player.damageFlash = 0.6;
    player.shakeTimer  = 0.45;
    player.shakeAmount = 9;
    if (player.health <= 0) player.dead = true;
  }
}

function getExplosionFlash() {
  for (const g of grenades) {
    if (g.exploding && g.flashTimer > 0) return g.flashTimer / 0.35;
  }
  return 0;
}

function renderGrenadeSprites(imgData, zBuffer) {
  const sw = imgData.width, sh = imgData.height;
  const halfW = sw / 2, halfH = sh / 2;
  const pixels = new Uint32Array(imgData.data.buffer);

  const invDet = 1.0 / (
    Math.cos(player.angle + FOV/2) * Math.sin(player.angle - FOV/2) -
    Math.cos(player.angle - FOV/2) * Math.sin(player.angle + FOV/2)
  );
  const planeX = Math.cos(player.angle + FOV/2) - Math.cos(player.angle - FOV/2);
  const planeY = Math.sin(player.angle + FOV/2) - Math.sin(player.angle - FOV/2);

  for (const g of grenades) {
    if (g.exploding) continue;
    const dx = g.x - player.x, dy = g.y - player.y;
    const transformX = invDet * (Math.sin(player.angle - FOV/2) * dx - Math.cos(player.angle - FOV/2) * dy);
    const transformY = invDet * (-planeY * dx + planeX * dy);
    if (transformY <= 0.2) continue;

    const screenX = Math.floor(halfW * (1 + transformX / transformY));
    const sprH = Math.max(4, Math.floor(sh / transformY * 0.18));
    const sprW = sprH;
    const screenY = Math.floor(halfH + sh / (2 * transformY));

    const fogF = Math.max(0, Math.min(1, 1 - (transformY - 1.5) / 13));

    // Draw grenade as a dark olive oval
    const cx = screenX, cy = Math.floor(screenY - sprH * 0.5);
    for (let py = -sprH/2 | 0; py <= sprH/2 | 0; py++) {
      for (let px = -sprW/2 | 0; px <= sprW/2 | 0; px++) {
        if ((px*px)/(sprW/2*sprW/2 + 1) + (py*py)/(sprH/2*sprH/2 + 1) > 1) continue;
        const sx = cx + px, sy = cy + py;
        if (sx < 0 || sx >= sw || sy < 0 || sy >= sh) continue;
        if (transformY >= zBuffer[sx]) continue;
        const r = Math.floor(60  * fogF);
        const gbr = Math.floor(90  * fogF);
        const b = Math.floor(30  * fogF);
        pixels[sy * sw + sx] = (255 << 24) | (b << 16) | (gbr << 8) | r;
      }
    }
    // Fuse spark when < 1s left
    if (g.timer < 1.0 && Math.floor(g.timer * 10) % 2 === 0) {
      const sx = cx, sy = cy - sprH/2 - 1;
      if (sx >= 0 && sx < sw && sy >= 0 && sy < sh) {
        pixels[sy * sw + sx] = (255 << 24) | (50 << 16) | (180 << 8) | 255;
      }
    }
  }
}
