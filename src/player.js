const MOVE_SPEED  = 3.2;
const ROT_SPEED   = 2.4;
const COLL_RADIUS = 0.25;
const FOV         = Math.PI / 2.8;

const player = {
  x: PLAYER_START.x,
  y: PLAYER_START.y,
  angle: PLAYER_START.angle,
  health: 100,
  maxHealth: 100,
  armor: 0,
  maxArmor: 100,
  // Rifle (Lee-Enfield)
  rifleAmmo: 30,
  maxRifleAmmo: 30,
  // Tommy gun (Thompson)
  tommyAmmo: 50,
  maxTommyAmmo: 50,
  // Grenades
  grenadeCount: 3,
  maxGrenades: 3,
  // Active weapon
  weapon: 'rifle',
  shootCooldown: 0,
  bobPhase: 0,
  bobOffset: 0,
  isMoving: false,
  stepTimer: 0,
  muzzleFlash: 0,
  dead: false,
  damageFlash: 0,
  shakeTimer: 0,
  shakeAmount: 0,
  hitMarker: 0,   // flash when bullet connects with enemy
};

const keys = {};
let mouseDX = 0;
let mouseDown = false;
let pointerLocked = false;

function initPlayer() {
  player.x = PLAYER_START.x;
  player.y = PLAYER_START.y;
  player.angle = PLAYER_START.angle;
  player.health = 100;
  player.armor = 0;
  player.rifleAmmo = 30;
  player.tommyAmmo = 50;
  player.grenadeCount = 3;
  player.weapon = 'rifle';
  player.shootCooldown = 0;
  player.bobPhase = 0;
  player.bobOffset = 0;
  player.muzzleFlash = 0;
  player.dead = false;
  player.damageFlash = 0;
  player.shakeTimer = 0;
  player.shakeAmount = 0;
  player.hitMarker = 0;

  document.addEventListener('keydown', e => {
    keys[e.code] = true;
    if (e.code === 'Digit1') switchWeapon('rifle');
    if (e.code === 'Digit2') switchWeapon('tommy');
    if (e.code === 'KeyG' && pointerLocked) throwGrenade();
  });
  document.addEventListener('keyup', e => { keys[e.code] = false; });

  document.addEventListener('mousemove', e => {
    if (pointerLocked) mouseDX += e.movementX;
  });

  document.addEventListener('mousedown', e => {
    if (e.button === 0) {
      mouseDown = true;
      if (pointerLocked) playerShoot();
    }
  });
  document.addEventListener('mouseup', e => {
    if (e.button === 0) mouseDown = false;
  });

  document.addEventListener('pointerlockchange', () => {
    pointerLocked = !!document.pointerLockElement;
  });
}

function switchWeapon(w) {
  if (player.weapon === w) return;
  player.weapon = w;
  player.shootCooldown = 0.2; // brief switch delay
  player.muzzleFlash = 0;
}

function playerShoot() {
  if (player.dead) return;
  if (player.shootCooldown > 0) return;

  if (player.weapon === 'rifle') {
    if (player.rifleAmmo <= 0) return;
    player.rifleAmmo--;
    player.shootCooldown = 0.65;
    player.muzzleFlash = 0.09;
    playRifleShot();
    checkBulletHit(50);
  } else {
    if (player.tommyAmmo <= 0) return;
    player.tommyAmmo--;
    player.shootCooldown = 0.09;
    player.muzzleFlash = 0.06;
    playTommyFire();
    checkBulletHit(15);
  }
}

function checkBulletHit(damage) {
  const dx = Math.cos(player.angle);
  const dy = Math.sin(player.angle);
  let minDist = Infinity;
  let hitEnemy = null;

  // Tommy has a slight spread
  const spread = player.weapon === 'tommy' ? (Math.random() - 0.5) * 0.08 : 0;
  const fdx = Math.cos(player.angle + spread);
  const fdy = Math.sin(player.angle + spread);

  for (const e of enemies) {
    if (e.state === 'dead') continue;
    const ex = e.x - player.x;
    const ey = e.y - player.y;
    const dist = Math.sqrt(ex*ex + ey*ey);
    const dot = (ex * fdx + ey * fdy) / dist;
    if (dot < 0.97) continue;
    const cross = Math.abs(ex * fdy - ey * fdx);
    if (cross < 0.4 && dist < minDist) {
      minDist = dist;
      hitEnemy = e;
    }
  }

  if (hitEnemy) {
    hitEnemy.health -= damage;
    hitEnemy.hitTimer = 0.18;
    player.hitMarker = 0.25;
    if (hitEnemy.health <= 0) {
      hitEnemy.state = 'dead';
      playKill();
    } else {
      playHit();
    }
  }
}

function updatePlayer(dt) {
  if (player.dead) return;

  player.shootCooldown = Math.max(0, player.shootCooldown - dt);
  player.muzzleFlash   = Math.max(0, player.muzzleFlash - dt);
  player.damageFlash   = Math.max(0, player.damageFlash - dt);
  player.shakeTimer    = Math.max(0, player.shakeTimer - dt);
  player.hitMarker     = Math.max(0, player.hitMarker - dt);

  // Rotation
  let rotDir = 0;
  if (keys['ArrowLeft']  || keys['KeyQ']) rotDir -= 1;
  if (keys['ArrowRight'] || keys['KeyE']) rotDir += 1;
  player.angle += rotDir * ROT_SPEED * dt;
  player.angle += mouseDX * 0.003;
  mouseDX = 0;

  // Movement
  let mx = 0, my = 0;
  const ca = Math.cos(player.angle), sa = Math.sin(player.angle);
  if (keys['KeyW'] || keys['ArrowUp'])   { mx += ca; my += sa; }
  if (keys['KeyS'] || keys['ArrowDown']) { mx -= ca; my -= sa; }
  if (keys['KeyA']) { mx += sa; my -= ca; }
  if (keys['KeyD']) { mx -= sa; my += ca; }

  player.isMoving = mx !== 0 || my !== 0;

  if (player.isMoving) {
    const len = Math.sqrt(mx*mx + my*my);
    mx = mx/len * MOVE_SPEED * dt;
    my = my/len * MOVE_SPEED * dt;

    const nx = player.x + mx;
    const ny = player.y + my;
    if (!isSolid(nx + Math.sign(mx) * COLL_RADIUS, player.y)) player.x = nx;
    if (!isSolid(player.x, ny + Math.sign(my) * COLL_RADIUS)) player.y = ny;

    player.bobPhase += dt * 8;
    player.bobOffset = Math.sin(player.bobPhase) * 4;

    player.stepTimer += dt;
    if (player.stepTimer > 0.38) {
      player.stepTimer = 0;
      playFootstep();
    }
  } else {
    player.bobOffset *= 0.85;
    player.stepTimer = 0;
  }

  // Auto-fire: Tommy gun fires while mouse/space held
  if (player.weapon === 'tommy' && (mouseDown && pointerLocked || keys['Space'])) {
    playerShoot();
  } else if (player.weapon === 'rifle' && keys['Space']) {
    playerShoot();
  }
}
