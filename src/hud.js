let hudCanvas  = null;
let hudCtx     = null;
let hudOverlay = null;
let hudOCtx    = null;

function initHud(mainCanvas) {
  // HUD is drawn directly on the main canvas context after 3D rendering
  hudCtx = mainCanvas.getContext('2d');
}

function drawWeapon() {
  const ctx = hudCtx;
  const w = SCREEN_W, h = SCREEN_H;
  const bob = player.bobOffset;
  const recoil = player.muzzleFlash > 0 ? -12 : 0;

  // Lee-Enfield silhouette
  const bx = w / 2 + 40;
  const by = h - 60 + bob * 0.5 + recoil;

  ctx.save();
  ctx.translate(bx, by);

  // Stock
  ctx.fillStyle = '#5a3a18';
  ctx.fillRect(-70, 10, 55, 12);
  ctx.fillRect(-70, 22, 20, 20);

  // Receiver / body
  ctx.fillStyle = '#2a2010';
  ctx.fillRect(-55, 4, 90, 10);

  // Barrel
  ctx.fillStyle = '#1a1a1a';
  ctx.fillRect(30, 5, 55, 5);

  // Bolt handle
  ctx.fillStyle = '#3a3020';
  ctx.fillRect(-10, 0, 10, 18);
  ctx.beginPath();
  ctx.arc(-5, 18, 4, 0, Math.PI * 2);
  ctx.fill();

  // Muzzle flash
  if (player.muzzleFlash > 0) {
    const alpha = player.muzzleFlash / 0.08;
    ctx.fillStyle = `rgba(255,200,80,${alpha * 0.9})`;
    ctx.beginPath();
    ctx.arc(86, 7, 8 * alpha, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(255,240,180,${alpha})`;
    ctx.beginPath();
    ctx.arc(86, 7, 4 * alpha, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawHealthBar() {
  const ctx = hudCtx;
  const x = 10, y = SCREEN_H - 28;
  const bw = 110, bh = 16;
  const hpFrac = Math.max(0, player.health / player.maxHealth);

  // Border
  ctx.strokeStyle = '#6b4f2a';
  ctx.lineWidth = 1;
  ctx.strokeRect(x - 1, y - 1, bw + 2, bh + 2);

  // Background
  ctx.fillStyle = '#1a0e08';
  ctx.fillRect(x, y, bw, bh);

  // HP fill
  const hpColor = hpFrac > 0.5 ? '#8b2020' : hpFrac > 0.25 ? '#a03020' : '#c04010';
  ctx.fillStyle = hpColor;
  ctx.fillRect(x, y, Math.floor(bw * hpFrac), bh);

  // Label
  ctx.fillStyle = '#c8a96e';
  ctx.font = 'bold 9px monospace';
  ctx.fillText('HP', x + 4, y + 11);
  ctx.fillText(Math.ceil(player.health), x + 22, y + 11);
}

function drawAmmoCounter() {
  const ctx = hudCtx;
  ctx.fillStyle = '#c8a96e';
  ctx.font = 'bold 11px monospace';
  const txt = `AMMO ${player.ammo}/${player.maxAmmo}`;
  const tw = ctx.measureText(txt).width;
  ctx.fillText(txt, SCREEN_W - tw - 10, SCREEN_H - 14);

  // Tick marks
  for (let i = 0; i < player.maxAmmo; i++) {
    const cx = SCREEN_W - player.maxAmmo * 5 - 8 + i * 5;
    const cy = SCREEN_H - 26;
    ctx.fillStyle = i < player.ammo ? '#8b6a3a' : '#2a2010';
    ctx.fillRect(cx, cy, 3, 8);
  }
}

function drawMinimap(showMap) {
  if (!showMap) return;
  const ctx = hudCtx;
  const tileSize = 4;
  const mmW = MAP_W * tileSize;
  const mmH = MAP_H * tileSize;
  const ox = SCREEN_W - mmW - 6;
  const oy = 6;

  ctx.globalAlpha = 0.7;
  ctx.fillStyle = '#0a0604';
  ctx.fillRect(ox - 1, oy - 1, mmW + 2, mmH + 2);

  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const t = RAW_MAP[y][x];
      if (t === 0) ctx.fillStyle = '#2a1e14';
      else if (t === TILE_MUD) ctx.fillStyle = '#5a3a18';
      else if (t === TILE_WOOD) ctx.fillStyle = '#8b5a28';
      else if (t === TILE_SANDBAG) ctx.fillStyle = '#8b7a48';
      else if (t === TILE_WIRE) ctx.fillStyle = '#3a3a18';
      else ctx.fillStyle = '#4a3020';
      ctx.fillRect(ox + x * tileSize, oy + y * tileSize, tileSize, tileSize);
    }
  }

  // Enemies
  for (const e of enemies) {
    if (e.state === 'dead') continue;
    ctx.fillStyle = e.state === 'attack' ? '#cc3030' : '#cc7030';
    ctx.fillRect(ox + e.x * tileSize - 1, oy + e.y * tileSize - 1, 3, 3);
  }

  // Player
  ctx.fillStyle = '#60c040';
  ctx.fillRect(
    ox + player.x * tileSize - 2,
    oy + player.y * tileSize - 2, 4, 4
  );
  // Direction arrow
  ctx.strokeStyle = '#90ff60';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(ox + player.x * tileSize, oy + player.y * tileSize);
  ctx.lineTo(
    ox + (player.x + Math.cos(player.angle) * 2) * tileSize,
    oy + (player.y + Math.sin(player.angle) * 2) * tileSize
  );
  ctx.stroke();

  ctx.globalAlpha = 1;
}

function drawDamageFlash() {
  if (player.damageFlash <= 0) return;
  const ctx = hudCtx;
  const alpha = (player.damageFlash / 0.18) * 0.35;
  ctx.fillStyle = `rgba(180,20,20,${alpha})`;
  ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
}

function drawCrosshair() {
  const ctx = hudCtx;
  const cx = SCREEN_W / 2, cy = SCREEN_H / 2;
  ctx.strokeStyle = 'rgba(200,170,110,0.6)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx - 8, cy); ctx.lineTo(cx - 3, cy);
  ctx.moveTo(cx + 3, cy); ctx.lineTo(cx + 8, cy);
  ctx.moveTo(cx, cy - 8); ctx.lineTo(cx, cy - 3);
  ctx.moveTo(cx, cy + 3); ctx.lineTo(cx, cy + 8);
  ctx.stroke();
}

function drawVignette() {
  const ctx = hudCtx;
  const grad = ctx.createRadialGradient(
    SCREEN_W/2, SCREEN_H/2, SCREEN_H * 0.3,
    SCREEN_W/2, SCREEN_H/2, SCREEN_H * 0.8
  );
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
}

function drawHud(showMap) {
  drawVignette();
  drawDamageFlash();
  drawCrosshair();
  drawWeapon();
  drawHealthBar();
  drawAmmoCounter();
  drawMinimap(showMap);
}
