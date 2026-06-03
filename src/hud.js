let hudCtx = null;

function initHud(mainCanvas) {
  hudCtx = mainCanvas.getContext('2d');
}

function drawRifle(ctx, bx, by) {
  // Lee-Enfield silhouette
  ctx.fillStyle = '#5a3a18';
  ctx.fillRect(-70, 10, 55, 12);
  ctx.fillRect(-70, 22, 20, 20);
  ctx.fillStyle = '#2a2010';
  ctx.fillRect(-55, 4, 90, 10);
  ctx.fillStyle = '#1a1a1a';
  ctx.fillRect(30, 5, 55, 5);
  ctx.fillStyle = '#3a3020';
  ctx.fillRect(-10, 0, 10, 18);
  ctx.beginPath();
  ctx.arc(-5, 18, 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawTommyGun(ctx) {
  // Thompson SMG silhouette — stubby with drum mag
  // Stock
  ctx.fillStyle = '#5a3a18';
  ctx.fillRect(-60, 8, 45, 11);
  ctx.fillRect(-60, 19, 16, 18);

  // Receiver body
  ctx.fillStyle = '#252015';
  ctx.fillRect(-42, 2, 80, 12);

  // Barrel (shorter than rifle)
  ctx.fillStyle = '#1a1a1a';
  ctx.fillRect(32, 3, 36, 7);
  // Compensator at muzzle
  ctx.fillRect(65, 1, 5, 11);

  // Drum magazine (below receiver)
  ctx.fillStyle = '#2a2810';
  ctx.beginPath();
  ctx.ellipse(-5, 28, 16, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a3818';
  ctx.beginPath();
  ctx.ellipse(-5, 28, 12, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  // Hub
  ctx.fillStyle = '#1a1a0a';
  ctx.beginPath();
  ctx.arc(-5, 28, 4, 0, Math.PI * 2);
  ctx.fill();

  // Pistol grip
  ctx.fillStyle = '#4a2e10';
  ctx.fillRect(-20, 10, 10, 22);

  // Foregrip
  ctx.fillStyle = '#4a2e10';
  ctx.fillRect(10, 10, 10, 20);
}

function drawWeapon() {
  const ctx = hudCtx;
  const w = SCREEN_W, h = SCREEN_H;
  const bob = player.bobOffset;
  const recoil = player.muzzleFlash > 0 ? (player.weapon === 'tommy' ? -6 : -12) : 0;

  const bx = w / 2 + 40;
  const by = h - 60 + bob * 0.5 + recoil;

  ctx.save();
  ctx.translate(bx, by);

  if (player.weapon === 'rifle') {
    drawRifle(ctx, bx, by);
  } else {
    drawTommyGun(ctx);
  }

  // Muzzle flash
  if (player.muzzleFlash > 0) {
    const alpha = player.muzzleFlash / (player.weapon === 'tommy' ? 0.06 : 0.09);
    const flashX = player.weapon === 'tommy' ? 70 : 86;
    ctx.fillStyle = `rgba(255,200,80,${alpha * 0.85})`;
    ctx.beginPath();
    ctx.arc(flashX, 7, (player.weapon === 'tommy' ? 6 : 8) * alpha, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(255,240,180,${alpha})`;
    ctx.beginPath();
    ctx.arc(flashX, 7, (player.weapon === 'tommy' ? 3 : 4) * alpha, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawHealthBar() {
  const ctx = hudCtx;
  const x = 10, y = SCREEN_H - 28;
  const bw = 110, bh = 16;
  const hpFrac = Math.max(0, player.health / player.maxHealth);

  ctx.strokeStyle = '#6b4f2a';
  ctx.lineWidth = 1;
  ctx.strokeRect(x - 1, y - 1, bw + 2, bh + 2);
  ctx.fillStyle = '#1a0e08';
  ctx.fillRect(x, y, bw, bh);

  const hpColor = hpFrac > 0.5 ? '#8b2020' : hpFrac > 0.25 ? '#a03020' : '#c04010';
  ctx.fillStyle = hpColor;
  ctx.fillRect(x, y, Math.floor(bw * hpFrac), bh);

  ctx.fillStyle = '#c8a96e';
  ctx.font = 'bold 9px monospace';
  ctx.fillText('HP', x + 4, y + 11);
  ctx.fillText(Math.ceil(player.health), x + 22, y + 11);
}

function drawArmorBar() {
  if (player.armor <= 0) return;
  const ctx = hudCtx;
  const x = 10, y = SCREEN_H - 46;
  const bw = 80, bh = 10;
  const arFrac = player.armor / player.maxArmor;

  ctx.strokeStyle = '#4a6a3a';
  ctx.lineWidth = 1;
  ctx.strokeRect(x - 1, y - 1, bw + 2, bh + 2);
  ctx.fillStyle = '#0e1a0a';
  ctx.fillRect(x, y, bw, bh);
  ctx.fillStyle = '#4a8a40';
  ctx.fillRect(x, y, Math.floor(bw * arFrac), bh);

  ctx.fillStyle = '#90c870';
  ctx.font = 'bold 8px monospace';
  ctx.fillText('ARM', x + 3, y + 8);
  ctx.fillText(Math.ceil(player.armor), x + 28, y + 8);
}

function drawAmmoCounter() {
  const ctx = hudCtx;
  const isRifle = player.weapon === 'rifle';
  const ammo    = isRifle ? player.rifleAmmo    : player.tommyAmmo;
  const maxAmmo = isRifle ? player.maxRifleAmmo : player.maxTommyAmmo;
  const label   = isRifle ? 'RIFLE' : 'TOMMY';

  ctx.fillStyle = '#c8a96e';
  ctx.font = 'bold 9px monospace';
  const txt = `${label} ${ammo}/${maxAmmo}`;
  const tw = ctx.measureText(txt).width;
  ctx.fillText(txt, SCREEN_W - tw - 10, SCREEN_H - 14);

  if (isRifle) {
    for (let i = 0; i < maxAmmo; i++) {
      const cx = SCREEN_W - maxAmmo * 5 - 8 + i * 5;
      const cy = SCREEN_H - 26;
      ctx.fillStyle = i < ammo ? '#8b6a3a' : '#2a2010';
      ctx.fillRect(cx, cy, 3, 8);
    }
  } else {
    // Tommy: compact bar
    const bw = 80, bh = 5;
    const bx = SCREEN_W - bw - 10, by = SCREEN_H - 28;
    ctx.fillStyle = '#1a1008';
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = '#8b6a3a';
    ctx.fillRect(bx, by, Math.floor(bw * ammo / maxAmmo), bh);
  }
}

function drawGrenadeCounter() {
  const ctx = hudCtx;
  const gx = 10, gy = SCREEN_H - 64;

  ctx.fillStyle = '#c8a96e';
  ctx.font = 'bold 9px monospace';
  ctx.fillText('[G] GRENADES', gx, gy);

  for (let i = 0; i < player.maxGrenades; i++) {
    const cx = gx + i * 16 + 6;
    const cy = gy + 10;
    ctx.fillStyle = i < player.grenadeCount ? '#5a7030' : '#2a2010';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 4, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Lever
    if (i < player.grenadeCount) {
      ctx.fillStyle = '#3a4a20';
      ctx.fillRect(cx - 1, cy - 7, 2, 4);
    }
  }
}

function drawWeaponSelector() {
  const ctx = hudCtx;
  ctx.font = 'bold 9px monospace';
  const rifle = player.weapon === 'rifle';

  ctx.fillStyle = rifle ? '#c8a96e' : '#4a3828';
  ctx.fillText('[1] RIFLE', 10, 14);
  ctx.fillStyle = !rifle ? '#c8a96e' : '#4a3828';
  ctx.fillText('[2] TOMMY', 10, 26);
}

function drawExplosionFlash() {
  const f = getExplosionFlash();
  if (f <= 0) return;
  const ctx = hudCtx;
  ctx.fillStyle = `rgba(255,180,40,${f * 0.55})`;
  ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
  // Vignette inversion at peak
  if (f > 0.7) {
    ctx.fillStyle = `rgba(255,255,200,${(f - 0.7) * 0.4})`;
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
  }
}

function drawDamageFlash() {
  const ctx = hudCtx;
  const now = performance.now();

  // Blood-edge vignette when hit
  if (player.damageFlash > 0) {
    const t = player.damageFlash / 0.45;

    // Outer ring — heavy red at edges
    const outerGrad = ctx.createRadialGradient(
      SCREEN_W/2, SCREEN_H/2, SCREEN_H * 0.15,
      SCREEN_W/2, SCREEN_H/2, SCREEN_H * 0.95
    );
    outerGrad.addColorStop(0,   `rgba(140,0,0,0)`);
    outerGrad.addColorStop(0.6, `rgba(160,0,0,${t * 0.35})`);
    outerGrad.addColorStop(1,   `rgba(200,0,0,${t * 0.85})`);
    ctx.fillStyle = outerGrad;
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

    // Central wash at peak (first ~30% of flash duration)
    if (t > 0.7) {
      ctx.fillStyle = `rgba(160,0,0,${(t - 0.7) / 0.3 * 0.28})`;
      ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
    }
  }

  // Low-health persistent pulse: pulsing red border below 30 HP
  if (player.health > 0 && player.health < 30) {
    const urgency = 1 - player.health / 30;           // 0→1 as HP drops
    const speed   = 2 + urgency * 5;                  // heartbeat speeds up
    const pulse   = Math.pow(Math.sin(now * 0.001 * speed * Math.PI), 2);
    const alpha   = pulse * urgency * 0.55;

    const pulseGrad = ctx.createRadialGradient(
      SCREEN_W/2, SCREEN_H/2, SCREEN_H * 0.25,
      SCREEN_W/2, SCREEN_H/2, SCREEN_H * 1.0
    );
    pulseGrad.addColorStop(0, 'rgba(120,0,0,0)');
    pulseGrad.addColorStop(1, `rgba(200,0,0,${alpha})`);
    ctx.fillStyle = pulseGrad;
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
  }
}

function drawCrosshair() {
  const ctx = hudCtx;
  const cx = SCREEN_W / 2, cy = SCREEN_H / 2;
  const gap = player.weapon === 'tommy' ? 5 : 3;
  const len = 8;

  // Hit marker: red X flash when bullet connects
  if (player.hitMarker > 0) {
    const alpha = player.hitMarker / 0.25;
    ctx.strokeStyle = `rgba(255,60,30,${alpha})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 6, cy - 6); ctx.lineTo(cx + 6, cy + 6);
    ctx.moveTo(cx + 6, cy - 6); ctx.lineTo(cx - 6, cy + 6);
    ctx.stroke();
    ctx.lineWidth = 1;
  }

  ctx.strokeStyle = player.hitMarker > 0
    ? `rgba(255,100,50,${player.hitMarker / 0.25 * 0.8})`
    : 'rgba(200,170,110,0.6)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx - gap - len, cy); ctx.lineTo(cx - gap, cy);
  ctx.moveTo(cx + gap, cy);       ctx.lineTo(cx + gap + len, cy);
  ctx.moveTo(cx, cy - gap - len); ctx.lineTo(cx, cy - gap);
  ctx.moveTo(cx, cy + gap);       ctx.lineTo(cx, cy + gap + len);
  ctx.stroke();
}

function drawHitFlash() {
  if (player.hitMarker <= 0) return;
  const ctx = hudCtx;
  const alpha = (player.hitMarker / 0.25) * 0.12;
  // Subtle edge pulse — warm orange tint
  const grad = ctx.createRadialGradient(
    SCREEN_W/2, SCREEN_H/2, SCREEN_H * 0.1,
    SCREEN_W/2, SCREEN_H/2, SCREEN_H * 0.75
  );
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, `rgba(220,120,20,${alpha})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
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
  drawExplosionFlash();
  drawDamageFlash();
  drawHitFlash();
  drawCrosshair();
  drawWeapon();
  drawHealthBar();
  drawArmorBar();
  drawAmmoCounter();
  drawGrenadeCounter();
  drawWeaponSelector();
  drawMinimap(showMap);
}
