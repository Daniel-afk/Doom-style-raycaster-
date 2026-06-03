let canvas, lastTime = 0, gameState = 'title', showMinimap = true;

function init() {
  canvas = document.getElementById('gameCanvas');
  canvas.width  = SCREEN_W;
  canvas.height = SCREEN_H;

  initTextures();
  initRaycaster(canvas);
  initHud(canvas);
  initSprites();
  initPlayer();
  initEnemies();
  initGrenades();
  initPickups();

  document.addEventListener('keydown', e => {
    if (e.code === 'KeyM') showMinimap = !showMinimap;
    if (e.code === 'KeyR') restartGame();
  });

  document.getElementById('overlay').addEventListener('click', () => startGame());
  document.addEventListener('click', () => {
    if (gameState === 'playing' && !document.pointerLockElement) {
      canvas.requestPointerLock();
    }
  });

  requestAnimationFrame(loop);
}

function startGame() {
  document.getElementById('overlay').classList.remove('active');
  gameState = 'playing';
  canvas.requestPointerLock();
  initAudio();
  lastTime = performance.now();
  requestAnimationFrame(loop);
}

function restartGame() {
  document.getElementById('deathScreen').classList.remove('active');
  document.getElementById('victoryScreen').classList.remove('active');
  initPlayer();
  initEnemies();
  initGrenades();
  initPickups();
  gameState = 'playing';
  canvas.requestPointerLock();
  lastTime = performance.now();
}

function showScreen(id) {
  document.getElementById(id).classList.add('active');
  if (document.pointerLockElement) document.exitPointerLock();
}

function loop(ts) {
  requestAnimationFrame(loop);

  if (gameState !== 'playing') return;

  const dt = Math.min((ts - lastTime) / 1000, 0.05);
  lastTime = ts;

  updatePlayer(dt);
  updateEnemies(dt);
  updateGrenades(dt);
  updatePickups();

  // Screen shake: offset canvas via CSS transform while shakeTimer is active
  if (player.shakeTimer > 0) {
    const intensity = (player.shakeTimer / 0.45) * player.shakeAmount;
    const sx = (Math.random() - 0.5) * 2 * intensity;
    const sy = (Math.random() - 0.5) * 2 * intensity;
    canvas.style.transform = `translate(${sx}px, ${sy}px)`;
  } else {
    canvas.style.transform = '';
  }

  if (player.dead && gameState === 'playing') {
    gameState = 'dead';
    setTimeout(() => showScreen('deathScreen'), 600);
    return;
  }
  if (allEnemiesDead() && gameState === 'playing') {
    gameState = 'victory';
    setTimeout(() => showScreen('victoryScreen'), 1000);
    return;
  }

  drawCeilingAndFloor();
  castWalls();
  renderSprites(renderImgData, zBuffer);
  renderGrenadeSprites(renderImgData, zBuffer);
  renderPickupSprites(renderImgData, zBuffer);
  flushFrame();
  drawHud(showMinimap);
}

window.addEventListener('load', init);
