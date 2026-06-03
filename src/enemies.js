const enemies = [];

const ENEMY_SPEED       = 1.4;
const ENEMY_ALERT_DIST  = 9;
const ENEMY_ATTACK_DIST = 2.2;
const ENEMY_DAMAGE      = 8; // per second while attacking

function initEnemies() {
  enemies.length = 0;
  for (const s of ENEMY_SPAWNS) {
    enemies.push({
      x: s.x,
      y: s.y,
      angle: s.angle,
      health: 50,
      state: 'patrol',   // patrol | chase | attack | dead
      waypoints: s.waypoints.map(w => ({ ...w })),
      wpIdx: 0,
      alertPlayed: false,
      hitTimer: 0,
      deathTimer: 0,
      animFrame: 0,
      animTimer: 0,
    });
  }
}

function hasLineOfSight(ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const dist = Math.sqrt(dx*dx + dy*dy);
  const steps = Math.ceil(dist * 4);
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const tx = ax + dx * t, ty = ay + dy * t;
    if (isSolid(tx, ty)) return false;
  }
  return true;
}

function updateEnemies(dt) {
  for (const e of enemies) {
    if (e.state === 'dead') {
      e.deathTimer = Math.min(1, e.deathTimer + dt);
      e.hitTimer = 0;
      continue;
    }

    const pdx = player.x - e.x;
    const pdy = player.y - e.y;
    const dist = Math.sqrt(pdx*pdx + pdy*pdy);

    // Animation
    e.hitTimer  = Math.max(0, e.hitTimer - dt);
    e.animTimer += dt;
    if (e.animTimer > 0.25) { e.animTimer = 0; e.animFrame = (e.animFrame + 1) % 2; }

    if (e.state === 'patrol') {
      if (dist < ENEMY_ALERT_DIST && hasLineOfSight(e.x, e.y, player.x, player.y)) {
        e.state = 'chase';
        if (!e.alertPlayed) { e.alertPlayed = true; playEnemyAlert(); }
      } else {
        // Walk toward current waypoint
        const wp = e.waypoints[e.wpIdx];
        const wx = wp.x - e.x, wy = wp.y - e.y;
        const wd = Math.sqrt(wx*wx + wy*wy);
        if (wd < 0.15) {
          e.wpIdx = (e.wpIdx + 1) % e.waypoints.length;
        } else {
          const spd = ENEMY_SPEED * 0.6 * dt;
          const nx = e.x + (wx/wd) * spd;
          const ny = e.y + (wy/wd) * spd;
          if (!isSolid(nx, e.y)) e.x = nx;
          if (!isSolid(e.x, ny)) e.y = ny;
          e.angle = Math.atan2(wy, wx);
        }
      }
    } else if (e.state === 'chase') {
      if (dist < ENEMY_ATTACK_DIST) {
        e.state = 'attack';
      } else if (dist > ENEMY_ALERT_DIST * 1.5) {
        e.state = 'patrol';
      } else {
        const spd = ENEMY_SPEED * dt;
        const nx = e.x + (pdx/dist) * spd;
        const ny = e.y + (pdy/dist) * spd;
        if (!isSolid(nx, e.y)) e.x = nx;
        if (!isSolid(e.x, ny)) e.y = ny;
        e.angle = Math.atan2(pdy, pdx);
      }
    } else if (e.state === 'attack') {
      e.angle = Math.atan2(pdy, pdx);
      if (dist > ENEMY_ATTACK_DIST * 1.3) {
        e.state = 'chase';
      } else {
        const dmg = ENEMY_DAMAGE * dt;
        if (player.armor >= dmg) {
          player.armor -= dmg;
        } else {
          player.health -= dmg - player.armor;
          player.armor = 0;
        }
        player.damageFlash = 0.45;
        player.shakeTimer  = 0.25;
        player.shakeAmount = 4;
        if (player.health <= 0) {
          player.health = 0;
          player.dead = true;
        }
      }
    }
  }
}

function allEnemiesDead() {
  return enemies.length > 0 && enemies.every(e => e.state === 'dead');
}
