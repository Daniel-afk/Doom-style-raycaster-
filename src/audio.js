let audioCtx = null;
let windGain = null;
let stepPan = 1;

function initAudio() {
  if (audioCtx) return;
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  startAmbientWind();
}

function startAmbientWind() {
  const bufSize = audioCtx.sampleRate * 2;
  const buf = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;

  const src = audioCtx.createBufferSource();
  src.buffer = buf;
  src.loop = true;

  const lpf = audioCtx.createBiquadFilter();
  lpf.type = 'lowpass';
  lpf.frequency.value = 220;

  windGain = audioCtx.createGain();
  windGain.gain.value = 0.04;

  src.connect(lpf);
  lpf.connect(windGain);
  windGain.connect(audioCtx.destination);
  src.start();
}

function playFootstep() {
  if (!audioCtx) return;
  const t = audioCtx.currentTime;
  const bufSize = Math.floor(audioCtx.sampleRate * 0.06);
  const buf = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < bufSize; i++) {
    const env = 1 - i / bufSize;
    data[i] = (Math.random() * 2 - 1) * env * env;
  }
  const src = audioCtx.createBufferSource();
  src.buffer = buf;

  const lpf = audioCtx.createBiquadFilter();
  lpf.type = 'lowpass';
  lpf.frequency.value = 300;

  const panner = audioCtx.createStereoPanner();
  panner.pan.value = stepPan * 0.3;
  stepPan *= -1;

  const g = audioCtx.createGain();
  g.gain.value = 0.3;

  src.connect(lpf);
  lpf.connect(panner);
  panner.connect(g);
  g.connect(audioCtx.destination);
  src.start(t);
}

function playRifleShot() {
  if (!audioCtx) return;
  const t = audioCtx.currentTime;

  // Sharp crack
  const crackLen = Math.floor(audioCtx.sampleRate * 0.08);
  const crackBuf = audioCtx.createBuffer(1, crackLen, audioCtx.sampleRate);
  const cd = crackBuf.getChannelData(0);
  for (let i = 0; i < crackLen; i++) {
    const e = Math.exp(-i / (crackLen * 0.15));
    cd[i] = (Math.random() * 2 - 1) * e;
  }
  const crack = audioCtx.createBufferSource();
  crack.buffer = crackBuf;

  const hpf = audioCtx.createBiquadFilter();
  hpf.type = 'highpass';
  hpf.frequency.value = 1200;

  const crackGain = audioCtx.createGain();
  crackGain.gain.value = 0.8;
  crack.connect(hpf);
  hpf.connect(crackGain);
  crackGain.connect(audioCtx.destination);
  crack.start(t);

  // Low thump
  const osc = audioCtx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(80, t);
  osc.frequency.exponentialRampToValueAtTime(30, t + 0.12);

  const thumpGain = audioCtx.createGain();
  thumpGain.gain.setValueAtTime(0.6, t);
  thumpGain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);

  osc.connect(thumpGain);
  thumpGain.connect(audioCtx.destination);
  osc.start(t);
  osc.stop(t + 0.15);
}

function playEnemyAlert() {
  if (!audioCtx) return;
  const t = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(200, t);
  osc.frequency.linearRampToValueAtTime(600, t + 0.18);

  const g = audioCtx.createGain();
  g.gain.setValueAtTime(0.15, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);

  const lpf = audioCtx.createBiquadFilter();
  lpf.type = 'lowpass';
  lpf.frequency.value = 800;

  osc.connect(lpf);
  lpf.connect(g);
  g.connect(audioCtx.destination);
  osc.start(t);
  osc.stop(t + 0.2);
}

function playHit() {
  if (!audioCtx) return;
  const t = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(120, t);
  osc.frequency.exponentialRampToValueAtTime(40, t + 0.1);

  const g = audioCtx.createGain();
  g.gain.setValueAtTime(0.4, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);

  osc.connect(g);
  g.connect(audioCtx.destination);
  osc.start(t);
  osc.stop(t + 0.12);
}

function playTommyFire() {
  if (!audioCtx) return;
  const t = audioCtx.currentTime;

  // Short sharp bark
  const len = Math.floor(audioCtx.sampleRate * 0.04);
  const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.2));
  }
  const src = audioCtx.createBufferSource();
  src.buffer = buf;

  const hpf = audioCtx.createBiquadFilter();
  hpf.type = 'highpass';
  hpf.frequency.value = 800;

  const g = audioCtx.createGain();
  g.gain.value = 0.55;

  // Low body thump
  const osc = audioCtx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(100, t);
  osc.frequency.exponentialRampToValueAtTime(45, t + 0.06);
  const og = audioCtx.createGain();
  og.gain.setValueAtTime(0.35, t);
  og.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
  osc.connect(og); og.connect(audioCtx.destination);
  osc.start(t); osc.stop(t + 0.07);

  src.connect(hpf); hpf.connect(g); g.connect(audioCtx.destination);
  src.start(t);
}

function playGrenadeThrow() {
  if (!audioCtx) return;
  const t = audioCtx.currentTime;
  // Pin pull click + swoosh
  const osc = audioCtx.createOscillator();
  osc.type = 'square';
  osc.frequency.setValueAtTime(800, t);
  osc.frequency.exponentialRampToValueAtTime(200, t + 0.08);
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(0.15, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
  osc.connect(g); g.connect(audioCtx.destination);
  osc.start(t); osc.stop(t + 0.1);
}

function playExplosion() {
  if (!audioCtx) return;
  const t = audioCtx.currentTime;

  // Long rumble noise burst
  const dur = 0.6;
  const bufSize = Math.floor(audioCtx.sampleRate * dur);
  const buf = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < bufSize; i++) {
    d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufSize, 1.5);
  }
  const src = audioCtx.createBufferSource();
  src.buffer = buf;

  const lpf = audioCtx.createBiquadFilter();
  lpf.type = 'lowpass';
  lpf.frequency.value = 600;

  const g = audioCtx.createGain();
  g.gain.value = 1.2;

  src.connect(lpf); lpf.connect(g); g.connect(audioCtx.destination);
  src.start(t);

  // Deep boom oscillator
  const boom = audioCtx.createOscillator();
  boom.type = 'sine';
  boom.frequency.setValueAtTime(55, t);
  boom.frequency.exponentialRampToValueAtTime(18, t + 0.5);
  const bg = audioCtx.createGain();
  bg.gain.setValueAtTime(0.9, t);
  bg.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
  boom.connect(bg); bg.connect(audioCtx.destination);
  boom.start(t); boom.stop(t + 0.55);
}

function playPickup(type) {
  if (!audioCtx) return;
  const t = audioCtx.currentTime;
  // Two-tone chime: low note then higher note
  const freqs = type === 'health'    ? [440, 660] :
                type === 'armor'     ? [330, 495] :
                type === 'grenade'   ? [370, 555] :
                                       [300, 450];
  freqs.forEach((freq, i) => {
    const osc = audioCtx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const g = audioCtx.createGain();
    g.gain.setValueAtTime(0, t + i * 0.08);
    g.gain.linearRampToValueAtTime(0.22, t + i * 0.08 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.08 + 0.18);
    osc.connect(g); g.connect(audioCtx.destination);
    osc.start(t + i * 0.08);
    osc.stop(t + i * 0.08 + 0.2);
  });
}

function playKill() {
  if (!audioCtx) return;
  const t = audioCtx.currentTime;
  // Descending thump — more satisfying than a hit
  const osc = audioCtx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(200, t);
  osc.frequency.exponentialRampToValueAtTime(55, t + 0.18);

  const lpf = audioCtx.createBiquadFilter();
  lpf.type = 'lowpass';
  lpf.frequency.value = 500;

  const g = audioCtx.createGain();
  g.gain.setValueAtTime(0.45, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);

  osc.connect(lpf); lpf.connect(g); g.connect(audioCtx.destination);
  osc.start(t); osc.stop(t + 0.2);
}
