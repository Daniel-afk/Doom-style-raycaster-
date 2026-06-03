const PICKUP_COLLECT_DIST = 0.7;

const PICKUP_DEFS = [
  // Health packs
  { x: 3.5, y: 1.5,  type: 'health' },
  { x: 9.5, y: 1.5,  type: 'health' },
  { x: 2.5, y: 8.5,  type: 'health' },
  { x:21.5, y: 8.5,  type: 'health' },
  // Armor
  { x: 5.5, y: 3.5,  type: 'armor'  },
  { x:14.5, y: 3.5,  type: 'armor'  },
  { x:12.5, y:10.5,  type: 'armor'  },
  // Rifle ammo
  { x: 1.5, y: 5.5,  type: 'rifleAmmo' },
  { x:19.5, y: 3.5,  type: 'rifleAmmo' },
  { x: 2.5, y:19.5,  type: 'rifleAmmo' },
  // Tommy ammo
  { x:10.5, y: 3.5,  type: 'tommyAmmo' },
  { x: 3.5, y:14.5,  type: 'tommyAmmo' },
  { x:21.5, y:19.5,  type: 'tommyAmmo' },
  // Grenades
  { x:14.5, y: 1.5,  type: 'grenade' },
  { x: 9.5, y:21.5,  type: 'grenade' },
];

const pickups = [];

function initPickups() {
  pickups.length = 0;
  for (const d of PICKUP_DEFS) {
    pickups.push({ ...d, collected: false });
  }
}

function updatePickups() {
  for (const p of pickups) {
    if (p.collected) continue;
    const dx = player.x - p.x, dy = player.y - p.y;
    if (dx*dx + dy*dy < PICKUP_COLLECT_DIST * PICKUP_COLLECT_DIST) {
      collectPickup(p);
    }
  }
}

function collectPickup(p) {
  p.collected = true;
  playPickup(p.type);
  switch (p.type) {
    case 'health':
      player.health = Math.min(player.maxHealth, player.health + 25);
      break;
    case 'armor':
      player.armor = Math.min(player.maxArmor, player.armor + 50);
      break;
    case 'rifleAmmo':
      player.rifleAmmo = Math.min(player.maxRifleAmmo, player.rifleAmmo + 15);
      break;
    case 'tommyAmmo':
      player.tommyAmmo = Math.min(player.maxTommyAmmo, player.tommyAmmo + 25);
      break;
    case 'grenade':
      player.grenadeCount = Math.min(player.maxGrenades, player.grenadeCount + 1);
      break;
  }
}

// Colours per type for world-sprite rendering
const PICKUP_COLORS = {
  health:    { r: 200, g: 30,  b: 30  },
  armor:     { r: 80,  g: 140, b: 60  },
  rifleAmmo: { r: 140, g: 90,  b: 30  },
  tommyAmmo: { r: 80,  g: 70,  b: 25  },
  grenade:   { r: 50,  g: 100, b: 35  },
};

function renderPickupSprites(imgData, zBuffer) {
  const sw = imgData.width, sh = imgData.height;
  const halfW = sw / 2, halfH = sh / 2;
  const pixels = new Uint32Array(imgData.data.buffer);

  const invDet = 1.0 / (
    Math.cos(player.angle + FOV/2) * Math.sin(player.angle - FOV/2) -
    Math.cos(player.angle - FOV/2) * Math.sin(player.angle + FOV/2)
  );
  const planeX = Math.cos(player.angle + FOV/2) - Math.cos(player.angle - FOV/2);
  const planeY = Math.sin(player.angle + FOV/2) - Math.sin(player.angle - FOV/2);

  // Gentle float bob using time
  const bob = Math.sin(performance.now() * 0.002) * 0.06;

  for (const p of pickups) {
    if (p.collected) continue;
    const dx = p.x - player.x, dy = p.y - player.y;
    const transformX = invDet * (Math.sin(player.angle - FOV/2) * dx - Math.cos(player.angle - FOV/2) * dy);
    const transformY = invDet * (-planeY * dx + planeX * dy);
    if (transformY <= 0.2) continue;

    const screenX  = Math.floor(halfW * (1 + transformX / transformY));
    const sprH     = Math.max(6, Math.floor(sh / transformY * (0.35 + bob)));
    const sprW     = sprH;
    // Place at floor level (bottom of sprite touches floor line)
    const floorY   = Math.floor(halfH + sh / (2 * transformY));
    const topY     = floorY - sprH;
    const leftX    = screenX - sprW / 2 | 0;

    const fogF = Math.max(0, Math.min(1, 1 - (transformY - 1.5) / 13));
    const col  = PICKUP_COLORS[p.type];
    const r    = Math.floor(col.r * fogF);
    const g    = Math.floor(col.g * fogF);
    const b    = Math.floor(col.b * fogF);

    for (let py = topY; py < floorY; py++) {
      for (let px = leftX; px < leftX + sprW; px++) {
        if (px < 0 || px >= sw || py < 0 || py >= sh) continue;
        if (transformY >= zBuffer[px]) continue;

        // Shape per type
        const u = (px - leftX) / sprW;
        const v = (py - topY)  / sprH;
        let draw = false;

        if (p.type === 'health') {
          // Red cross
          draw = (u > 0.35 && u < 0.65) || (v > 0.35 && v < 0.65);
        } else if (p.type === 'armor') {
          // Helmet outline: ellipse top half + visor brim
          const cx = u - 0.5, cy = v - 0.4;
          draw = (cx*cx)/(0.25) + (cy*cy)/(0.18) < 1 && v < 0.75;
          if (!draw) draw = (v > 0.72 && v < 0.82 && u > 0.1 && u < 0.9);
        } else if (p.type === 'rifleAmmo' || p.type === 'tommyAmmo') {
          // Ammo box (rectangle with dividing line)
          draw = (u > 0.1 && u < 0.9 && v > 0.2 && v < 0.85);
          if (draw && Math.abs(v - 0.52) < 0.04) draw = false; // dividing line gap
        } else if (p.type === 'grenade') {
          // Oval body
          const cx = u - 0.5, cy = v - 0.55;
          draw = (cx*cx)/(0.18) + (cy*cy)/(0.22) < 1;
          // Handle top
          if (!draw) draw = (Math.abs(u - 0.5) < 0.08 && v > 0.05 && v < 0.3);
        }

        if (draw) {
          pixels[py * sw + px] = (255 << 24) | (b << 16) | (g << 8) | r;
        }
      }
    }
  }
}
