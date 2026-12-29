(() => {
  'use strict';

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const W = 1024;
  const H = 640;

  // --- DOM refs ---
  const hudLevel = document.getElementById('hudLevel');
  const hudRescued = document.getElementById('hudRescued');
  const hullBar = document.getElementById('hullBar');
  const battBar = document.getElementById('battBar');
  const missionBar = document.getElementById('missionBar');
  const hudProgressPct = document.getElementById('hudProgressPct');
  const hudTime = document.getElementById('hudTime');
  const hudScore = document.getElementById('hudScore');
  const levelBanner = document.getElementById('levelBanner');

  const overlayStart = document.getElementById('overlayStart');
  const overlayLevels = document.getElementById('overlayLevels');
  const overlayPause = document.getElementById('overlayPause');
  const overlayClear = document.getElementById('overlayClear');
  const overlayOver = document.getElementById('overlayOver');
  const overlayVictory = document.getElementById('overlayVictory');
  const levelGrid = document.getElementById('levelGrid');

  const btnHome = document.getElementById('btnHome');
  const btnMute = document.getElementById('btnMute');
  const btnRestart = document.getElementById('btnRestart');
  const btnPause = document.getElementById('btnPause');

  // --- Sound (Web Audio API, zero external assets) ---
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }
    unlock() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }
    tone(freq, dur, type = 'sine', gainVal = 0.08, slide = null) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slide) osc.frequency.exponentialRampToValueAtTime(slide, now + dur);
      gain.gain.setValueAtTime(gainVal, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur);
    }
    pickup() {
      this.tone(520, 0.12, 'triangle', 0.1, 780);
      setTimeout(() => this.tone(780, 0.14, 'triangle', 0.09, 1040), 90);
    }
    detect() {
      this.tone(880, 0.09, 'sine', 0.08, 1180);
    }
    deliver() {
      this.tone(440, 0.12, 'sine', 0.1);
      setTimeout(() => this.tone(554, 0.12, 'sine', 0.1), 80);
      setTimeout(() => this.tone(659, 0.22, 'triangle', 0.12), 160);
    }
    hit() {
      this.tone(150, 0.18, 'sawtooth', 0.1, 60);
    }
    zap() {
      this.tone(240, 0.22, 'square', 0.08, 90);
    }
    win() {
      [523, 659, 784, 1046].forEach((f, i) => {
        setTimeout(() => this.tone(f, 0.22, 'triangle', 0.11), i * 110);
      });
    }
    over() {
      [260, 220, 170].forEach((f, i) => {
        setTimeout(() => this.tone(f, 0.25, 'sawtooth', 0.09, f * 0.8), i * 140);
      });
    }
  }
  const sfx = new SoundEngine();

  // --- 6 Playable Levels ---
  const LEVELS = [
    {
      name: 'Rooftop Evac',
      theme: 'dusk',
      parTime: 40,
      timeLimit: 60,
      wind: { x: 0, y: 0, gust: 0 },
      dark: false,
      rain: false,
      debrisRate: 0,
      pad: { x: 70, y: 516, w: 120, h: 16 },
      chargePads: [],
      buildings: [
        { x: 0, y: 532, w: 220, h: 108 },
        { x: 260, y: 430, w: 150, h: 210 },
        { x: 470, y: 310, w: 130, h: 330 },
        { x: 660, y: 460, w: 140, h: 180 },
        { x: 840, y: 340, w: 184, h: 300 }
      ],
      survivors: [
        { x: 335, y: 416 },
        { x: 535, y: 296 },
        { x: 925, y: 326 }
      ],
      hazards: [],
      patrols: []
    },
    {
      name: 'Crosswind Canyon',
      theme: 'canyon',
      parTime: 55,
      timeLimit: 80,
      wind: { x: -42, y: 0, gust: 22 },
      dark: false,
      rain: false,
      debrisRate: 0,
      pad: { x: 56, y: 274, w: 112, h: 16 },
      chargePads: [{ x: 492, y: 524, w: 80, h: 12 }],
      buildings: [
        { x: 0, y: 290, w: 190, h: 350 },
        { x: 260, y: 180, w: 110, h: 220 },
        { x: 240, y: 500, w: 170, h: 140 },
        { x: 440, y: 540, w: 180, h: 100 },
        { x: 640, y: 140, w: 100, h: 240 },
        { x: 670, y: 450, w: 140, h: 190 },
        { x: 860, y: 260, w: 164, h: 380 }
      ],
      survivors: [
        { x: 320, y: 486 },
        { x: 740, y: 436 },
        { x: 910, y: 246 },
        { x: 315, y: 166 }
      ],
      hazards: [
        { type: 'fire', x: 202, y: 560, w: 28, h: 170, period: 3.4, offset: 0.0 },
        { type: 'fire', x: 626, y: 560, w: 28, h: 190, period: 3.0, offset: 1.4 },
        { type: 'wire', x1: 370, y1: 210, x2: 640, y2: 185 }
      ],
      patrols: [
        { x: 520, y: 295, vx: 92, vy: 0, minX: 380, maxX: 820, r: 15 }
      ]
    },
    {
      name: 'Night Blackout',
      theme: 'night',
      parTime: 72,
      timeLimit: 105,
      wind: { x: 20, y: 0, gust: 14 },
      dark: true,
      rain: false,
      debrisRate: 0,
      pad: { x: 452, y: 556, w: 120, h: 16 },
      chargePads: [{ x: 48, y: 234, w: 74, h: 12 }],
      buildings: [
        { x: 0, y: 250, w: 160, h: 390 },
        { x: 220, y: 360, w: 120, h: 280 },
        { x: 390, y: 572, w: 244, h: 68 },
        { x: 455, y: 190, w: 114, h: 200 },
        { x: 690, y: 330, w: 120, h: 310 },
        { x: 860, y: 210, w: 164, h: 430 }
      ],
      survivors: [
        { x: 112, y: 236 },
        { x: 280, y: 346 },
        { x: 512, y: 176 },
        { x: 750, y: 316 },
        { x: 940, y: 196 }
      ],
      hazards: [
        { type: 'wire', x1: 160, y1: 270, x2: 220, y2: 380 },
        { type: 'wire', x1: 569, y1: 220, x2: 690, y2: 350 },
        { type: 'wire', x1: 810, y1: 360, x2: 860, y2: 250 },
        { type: 'fire', x: 350, y: 560, w: 28, h: 180, period: 3.1, offset: 0.6 }
      ],
      patrols: [
        { x: 280, y: 125, vx: 110, vy: 0, minX: 140, maxX: 830, r: 16 }
      ]
    },
    {
      name: 'Blazing High-Rise',
      theme: 'fire',
      parTime: 82,
      timeLimit: 115,
      wind: { x: -24, y: 0, gust: 18 },
      dark: false,
      rain: false,
      debrisRate: 0,
      pad: { x: 48, y: 540, w: 116, h: 16 },
      chargePads: [{ x: 468, y: 244, w: 74, h: 12 }],
      buildings: [
        { x: 0, y: 556, w: 188, h: 84 },
        { x: 230, y: 380, w: 130, h: 260 },
        { x: 230, y: 120, w: 130, h: 72 },
        { x: 420, y: 260, w: 170, h: 380 },
        { x: 640, y: 420, w: 140, h: 220 },
        { x: 650, y: 165, w: 120, h: 64 },
        { x: 830, y: 200, w: 194, h: 440 }
      ],
      survivors: [
        { x: 295, y: 366 },
        { x: 295, y: 106 },
        { x: 560, y: 246 },
        { x: 710, y: 406 },
        { x: 880, y: 186 },
        { x: 960, y: 186 }
      ],
      hazards: [
        { type: 'fire', x: 375, y: 560, w: 32, h: 155, period: 3.1, offset: 0 },
        { type: 'fire', x: 600, y: 560, w: 32, h: 210, period: 2.8, offset: 1.1 },
        { type: 'fire', x: 790, y: 560, w: 32, h: 185, period: 3.0, offset: 2.0 },
        { type: 'fire', x: 420, y: 120, w: 28, h: 130, period: 2.6, offset: 0.4 },
        { type: 'wire', x1: 590, y1: 270, x2: 650, y2: 200 }
      ],
      patrols: [
        { x: 310, y: 275, vx: 112, vy: 0, minX: 165, maxX: 410, r: 15 },
        { x: 720, y: 110, vx: -125, vy: 0, minX: 390, maxX: 830, r: 16 }
      ]
    },
    {
      name: 'Stormfront Harbour',
      theme: 'storm',
      parTime: 88,
      timeLimit: 115,
      wind: { x: 58, y: 0, gust: 34 },
      dark: false,
      rain: true,
      debrisRate: 0.65,
      pad: { x: 54, y: 500, w: 112, h: 16 },
      chargePads: [{ x: 484, y: 380, w: 74, h: 12 }],
      buildings: [
        { x: 0, y: 516, w: 190, h: 124 },
        { x: 250, y: 450, w: 120, h: 190 },
        { x: 440, y: 396, w: 160, h: 244 },
        { x: 660, y: 290, w: 130, h: 350 },
        { x: 860, y: 410, w: 164, h: 230 }
      ],
      survivors: [
        { x: 310, y: 436 },
        { x: 568, y: 382 },
        { x: 725, y: 276 },
        { x: 688, y: 276 },
        { x: 920, y: 396 },
        { x: 970, y: 396 }
      ],
      hazards: [
        { type: 'wire', x1: 190, y1: 520, x2: 250, y2: 460 },
        { type: 'wire', x1: 600, y1: 410, x2: 660, y2: 310 },
        { type: 'wire', x1: 790, y1: 310, x2: 860, y2: 420 },
        { type: 'fire', x: 395, y: 560, w: 28, h: 170, period: 2.7, offset: 0.7 },
        { type: 'fire', x: 618, y: 560, w: 28, h: 195, period: 2.5, offset: 1.5 },
        { type: 'fire', x: 814, y: 560, w: 28, h: 175, period: 2.9, offset: 0.2 }
      ],
      patrols: [
        { x: 360, y: 175, vx: 155, vy: 0, minX: 190, maxX: 820, r: 16 },
        { x: 720, y: 112, vx: -145, vy: 0, minX: 250, maxX: 900, r: 16 }
      ]
    },
    {
      name: 'Megaquake Rescue',
      theme: 'quake',
      parTime: 88,
      timeLimit: 105,
      wind: { x: -58, y: 0, gust: 36 },
      dark: false,
      rain: false,
      debrisRate: 2.1,
      pad: { x: 458, y: 540, w: 108, h: 16 },
      chargePads: [
        { x: 48, y: 214, w: 68, h: 12 },
        { x: 904, y: 214, w: 68, h: 12 }
      ],
      buildings: [
        { x: 0, y: 230, w: 160, h: 410 },
        { x: 205, y: 420, w: 125, h: 220 },
        { x: 400, y: 556, w: 224, h: 84 },
        { x: 448, y: 280, w: 128, h: 120 },
        { x: 690, y: 420, w: 125, h: 220 },
        { x: 864, y: 230, w: 160, h: 410 }
      ],
      survivors: [
        { x: 115, y: 216 },
        { x: 268, y: 406 },
        { x: 512, y: 266 },
        { x: 752, y: 406 },
        { x: 890, y: 216 },
        { x: 512, y: 542 }
      ],
      hazards: [
        { type: 'fire', x: 168, y: 560, w: 28, h: 190, period: 2.5, offset: 0.2 },
        { type: 'fire', x: 345, y: 560, w: 30, h: 170, period: 2.9, offset: 1.3 },
        { type: 'fire', x: 642, y: 560, w: 30, h: 170, period: 2.6, offset: 0.8 },
        { type: 'fire', x: 824, y: 560, w: 28, h: 190, period: 3.1, offset: 1.8 }
      ],
      patrols: [
        { x: 220, y: 120, vx: 165, vy: 0, minX: 160, maxX: 840, r: 16 },
        { x: 760, y: 185, vx: -155, vy: 0, minX: 180, maxX: 830, r: 16 }
      ]
    }
  ];

  // --- Progress persistence (in-memory + localStorage safe) ---
  let levelStars = Array(LEVELS.length).fill(0);
  let unlockedLevel = 0; // 0-indexed: only Level 1 unlocked initially
  try {
    const saved = JSON.parse(localStorage.getItem('emergency_drone_stars') || 'null');
    if (Array.isArray(saved) && saved.length === LEVELS.length) levelStars = saved;
    const savedUnlock = parseInt(localStorage.getItem('emergency_drone_unlocked') || '0', 10);
    if (!Number.isNaN(savedUnlock) && savedUnlock >= 0 && savedUnlock < LEVELS.length) {
      unlockedLevel = savedUnlock;
    }
  } catch {}

  function saveStars() {
    try {
      localStorage.setItem('emergency_drone_stars', JSON.stringify(levelStars));
      localStorage.setItem('emergency_drone_unlocked', String(unlockedLevel));
    } catch {}
  }

  // --- Game state ---
  let mode = 'menu'; // menu | playing | paused | clear | over | victory
  let levelIdx = 0;
  let currentLevel = null;
  let totalScore = 0;
  let levelScore = 0;
  let elapsed = 0;
  let timeLeft = 60;
  let rotorAngle = 0;
  let hitCooldown = 0;
  let screenShake = 0;
  let lightningAlpha = 0;
  let debrisTimer = 0;
  let autoNextTimer = null;
  let autoNextSecs = 0;

  const drone = {
    x: 120,
    y: 470,
    vx: 0,
    vy: 0,
    w: 44,
    h: 18,
    tilt: 0,
    hull: 100,
    battery: 100,
    carrying: null,
    onPad: false
  };

  let survivors = [];
  let patrols = [];
  let debris = [];
  let particles = [];
  let callouts = [];
  const SCAN_RADIUS = 135;
  let raindrops = Array.from({ length: 90 }, () => ({
    x: Math.random() * W,
    y: Math.random() * H,
    len: 10 + Math.random() * 14,
    spd: 420 + Math.random() * 200
  }));

  const keys = new Set();

  // --- UI Helpers ---
  function showOnly(el) {
    [overlayStart, overlayLevels, overlayPause, overlayClear, overlayOver, overlayVictory].forEach(o => {
      o.classList.add('hidden');
    });
    if (el) el.classList.remove('hidden');
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function renderLevelGrid() {
    levelGrid.innerHTML = '';
    LEVELS.forEach((lvl, i) => {
      const btn = document.createElement('button');
      const locked = i > unlockedLevel;
      btn.className = locked ? 'level-tile locked' : 'level-tile';
      btn.disabled = locked;
      const stars = levelStars[i] || 0;
      const starStr = locked ? '🔒' : ('★'.repeat(stars) + '☆'.repeat(3 - stars));
      btn.innerHTML = `
        <div class="num">LEVEL ${i + 1}${locked ? ' · LOCKED' : ''}</div>
        <div class="name">${lvl.name}</div>
        <div class="meta"><span>${lvl.survivors.length} SOS</span><span>${starStr}</span></div>
      `;
      if (!locked) {
        btn.addEventListener('click', () => {
          sfx.unlock();
          startLevel(i);
        });
      }
      levelGrid.appendChild(btn);
    });
  }

  function clearAutoNext() {
    if (autoNextTimer) {
      clearInterval(autoNextTimer);
      autoNextTimer = null;
    }
  }

  function startLevel(idx) {
    clearAutoNext();
    levelIdx = idx;
    const src = LEVELS[idx];
    currentLevel = src;
    elapsed = 0;
    timeLeft = src.timeLimit || 60;
    levelScore = 0;
    hitCooldown = 0;
    screenShake = 0;
    lightningAlpha = 0;
    debrisTimer = 0.8;

    drone.x = src.pad.x + src.pad.w / 2;
    drone.y = src.pad.y - 24;
    drone.vx = 0;
    drone.vy = 0;
    drone.tilt = 0;
    drone.hull = 100;
    drone.battery = 100;
    drone.carrying = null;
    drone.onPad = true;

    survivors = src.survivors.map((s, i) => ({
      id: i,
      x: s.x,
      y: s.y,
      state: 'waiting', // waiting | carried | rescued
      detected: false,
      rescueProgress: 0, // 0 to 1 while drone hovers to winch
      phase: Math.random() * Math.PI * 2
    }));

    patrols = src.patrols.map(p => ({ ...p }));
    debris = [];
    particles = [];
    callouts = [];

    hudLevel.textContent = `${idx + 1} / ${LEVELS.length}`;
    levelBanner.textContent = `Level ${idx + 1}: ${src.name}`;
    updateHUD();
    mode = 'playing';
    showOnly(null);
  }

  function updateHUD() {
    const rescued = survivors.filter(s => s.state === 'rescued').length;
    const total = survivors.length || 1;
    const pct = Math.round((rescued / total) * 100);
    hudRescued.textContent = `${rescued} / ${survivors.length}`;
    if (missionBar) missionBar.style.width = `${pct}%`;
    if (hudProgressPct) hudProgressPct.textContent = `${pct}%`;
    hullBar.style.width = `${Math.max(0, Math.min(100, drone.hull))}%`;
    battBar.style.width = `${Math.max(0, Math.min(100, drone.battery))}%`;
    hudTime.textContent = formatTime(timeLeft);
    hudTime.classList.toggle('timer-low', timeLeft <= 15 && mode === 'playing');
    hudScore.textContent = String(totalScore + levelScore);
  }

  function spawnParticles(x, y, color, count = 10, speed = 110) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 25 + Math.random() * speed;
      particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 20,
        life: 0.35 + Math.random() * 0.45,
        maxLife: 0.8,
        r: 2 + Math.random() * 3.5,
        color
      });
    }
  }

  function damageDrone(amount, reason = 'Hull integrity breached.', isElectric = false) {
    if (hitCooldown > 0 || mode !== 'playing') return;
    drone.hull -= amount;
    hitCooldown = 0.65;
    screenShake = 8;
    spawnParticles(drone.x, drone.y, isElectric ? '#38bdf8' : '#fb923c', 14, 140);
    if (isElectric) sfx.zap();
    else sfx.hit();

    if (drone.hull <= 0) {
      drone.hull = 0;
      triggerGameOver(reason);
    }
  }

  function triggerGameOver(reason, badge = 'SIGNAL LOST', title = 'DRONE DOWN') {
    mode = 'over';
    sfx.over();
    document.getElementById('overBadge').textContent = badge;
    document.getElementById('overTitle').textContent = title;
    document.getElementById('overReason').textContent = reason;
    showOnly(overlayOver);
    updateHUD();
  }

  function triggerClear() {
    mode = 'clear';
    sfx.win();
      const hullBonus = 0;
      const timeBonus = 0;
      levelScore += hullBonus + timeBonus;
      totalScore += levelScore;

    let stars = 1;
    if (drone.hull >= 50 && elapsed <= currentLevel.parTime * 1.4) stars = 2;
    if (drone.hull >= 80 && elapsed <= currentLevel.parTime) stars = 3;
    if (stars > levelStars[levelIdx]) {
      levelStars[levelIdx] = stars;
    }
    if (levelIdx + 1 > unlockedLevel && levelIdx + 1 < LEVELS.length) {
      unlockedLevel = levelIdx + 1;
    }
    saveStars();

    if (levelIdx === LEVELS.length - 1) {
      mode = 'victory';
      document.getElementById('victoryScore').textContent = String(totalScore);
      showOnly(overlayVictory);
    } else {
      document.getElementById('clearTitle').textContent = `${currentLevel.name.toUpperCase()} CLEARED`;
      document.getElementById('clearStars').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
      document.getElementById('clearTime').textContent = formatTime(elapsed);
      document.getElementById('clearHull').textContent = `${Math.round(drone.hull)}%`;
      document.getElementById('clearScore').textContent = String(totalScore);
      const nextBtn = document.getElementById('btnNextLevel');
      autoNextSecs = 3;
      nextBtn.textContent = `NEXT LEVEL (${autoNextSecs}s)`;
      clearAutoNext();
      autoNextTimer = setInterval(() => {
        autoNextSecs -= 1;
        if (autoNextSecs <= 0) {
          clearAutoNext();
          if (mode === 'clear') startLevel(levelIdx + 1);
        } else {
          nextBtn.textContent = `NEXT LEVEL (${autoNextSecs}s)`;
        }
      }, 1000);
      showOnly(overlayClear);
    }
    updateHUD();
  }

  // --- Collision Helpers ---
  function circleRectHit(cx, cy, r, rect) {
    const nx = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
    const ny = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
    const dx = cx - nx;
    const dy = cy - ny;
    return dx * dx + dy * dy < r * r;
  }

  function pointSegDist(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const l2 = dx * dx + dy * dy;
    let t = l2 === 0 ? 0 : ((px - x1) * dx + (py - y1) * dy) / l2;
    t = Math.max(0, Math.min(1, t));
    const cx = x1 + t * dx;
    const cy = y1 + t * dy;
    return Math.hypot(px - cx, py - cy);
  }

  // --- Update Loop ---
  function update(dt) {
    if (mode === 'menu') {
      elapsed += dt;
      rotorAngle += dt * 36;
      // Gentle cinematic drone hover on the title screen
      drone.x = 560 + Math.sin(elapsed * 0.7) * 140;
      drone.y = 175 + Math.sin(elapsed * 1.6) * 22;
      drone.tilt = Math.cos(elapsed * 0.7) * 0.14;
      for (const s of survivors) s.phase += dt * 4;
      return;
    }
    if (mode !== 'playing') return;
    elapsed += dt;
    timeLeft = Math.max(0, timeLeft - dt);
    if (timeLeft <= 0) {
      triggerGameOver('Time expired before all survivors were rescued.', 'TIME EXPIRED', 'MISSION FAILED');
      return;
    }
    rotorAngle += dt * 42;
    if (hitCooldown > 0) hitCooldown -= dt;
    if (screenShake > 0) screenShake = Math.max(0, screenShake - dt * 24);

    // Storm lightning
    if (currentLevel.rain && Math.random() < dt * 0.14) {
      lightningAlpha = 0.55;
    }
    if (lightningAlpha > 0) lightningAlpha = Math.max(0, lightningAlpha - dt * 2.2);

    // Input
    let ax = 0;
    let ay = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) ax -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) ax += 1;
    if (keys.has('ArrowUp') || keys.has('KeyW')) ay -= 1;
    if (keys.has('ArrowDown') || keys.has('KeyS')) ay += 1;

    const boosting = (keys.has('Space') || keys.has('ShiftLeft') || keys.has('ShiftRight')) && drone.battery > 4;
    const thrust = boosting ? 760 : 500;
    const carryFactor = drone.carrying ? 0.86 : 1;

    drone.vx += ax * thrust * carryFactor * dt;
    drone.vy += ay * thrust * carryFactor * dt;

    // Subtle gravity & wind
    drone.vy += 90 * dt;
    const windNow = currentLevel.wind.x + Math.sin(elapsed * 1.1) * currentLevel.wind.gust;
    drone.vx += windNow * dt * 0.9;

    // Air drag (extra damping when no input for crisp stopping)
    const drag = (ax === 0 && ay === 0) ? Math.pow(0.08, dt) : Math.pow(0.24, dt);
    drone.vx *= drag;
    drone.vy *= drag;

    // Cap max flight speed for predictable, responsive handling
    const maxSpeed = boosting ? 430 : 310;
    const speed = Math.hypot(drone.vx, drone.vy);
    if (speed > maxSpeed) {
      drone.vx = (drone.vx / speed) * maxSpeed;
      drone.vy = (drone.vy / speed) * maxSpeed;
    }

    // Move
    drone.x += drone.vx * dt;
    drone.y += drone.vy * dt;
    drone.tilt = Math.max(-0.34, Math.min(0.34, drone.vx / 480));

    // Battery drain / thruster dust
    const moving = ax !== 0 || ay !== 0;
    drone.battery -= (boosting ? 9.5 : moving ? 2.1 : 1.0) * dt;
    if (boosting && moving && Math.random() < 0.7) {
      particles.push({
        x: drone.x + (Math.random() - 0.5) * 20,
        y: drone.y + 8,
        vx: -drone.vx * 0.15 + (Math.random() - 0.5) * 30,
        vy: 50 + Math.random() * 40,
        life: 0.25,
        maxLife: 0.25,
        r: 3,
        color: '#7dd3fc'
      });
    }

    // World bounds (aligned inside arena border & caution strip)
    if (drone.x < 30) { drone.x = 30; drone.vx = Math.abs(drone.vx) * 0.3; }
    if (drone.x > W - 30) { drone.x = W - 30; drone.vx = -Math.abs(drone.vx) * 0.3; }
    if (drone.y < 28) { drone.y = 28; drone.vy = Math.abs(drone.vy) * 0.3; }
    if (drone.y > H - 24) {
      drone.y = H - 24;
      drone.vy = -Math.abs(drone.vy) * 0.25;
      damageDrone(18, 'Crashed below sea level.');
    }

    // Building collisions (accurate MTV push-out so drone never snags on corners)
    const r = 14;
    for (const b of currentLevel.buildings) {
      if (circleRectHit(drone.x, drone.y, r, b)) {
        const nx = Math.max(b.x, Math.min(drone.x, b.x + b.w));
        const ny = Math.max(b.y, Math.min(drone.y, b.y + b.h));
        let dx = drone.x - nx;
        let dy = drone.y - ny;
        const dist = Math.hypot(dx, dy);
        const impact = Math.hypot(drone.vx, drone.vy);

        if (dist > 0.001) {
          const overlap = r - dist;
          dx /= dist;
          dy /= dist;
          drone.x += dx * overlap;
          drone.y += dy * overlap;
          // Reflect only the velocity component moving into the surface
          const vn = drone.vx * dx + drone.vy * dy;
          if (vn < 0) {
            drone.vx -= 1.25 * vn * dx;
            drone.vy -= 1.25 * vn * dy;
          }
          if (impact > 210 && Math.abs(dy) > 0.6 && dy < 0) {
            damageDrone(Math.min(24, impact * 0.06), 'Hard rooftop impact.');
          } else if (impact > 180) {
            damageDrone(10, 'Collided with building.');
          }
        } else {
          // Fallback if center is inside rect: push out along shallowest axis
          const left = Math.abs(drone.x - b.x);
          const right = Math.abs(b.x + b.w - drone.x);
          const top = Math.abs(drone.y - b.y);
          const bottom = Math.abs(b.y + b.h - drone.y);
          const m = Math.min(left, right, top, bottom);
          if (m === top) { drone.y = b.y - r; drone.vy = -Math.abs(drone.vy) * 0.2; }
          else if (m === bottom) { drone.y = b.y + b.h + r; drone.vy = Math.abs(drone.vy) * 0.2; }
          else if (m === left) { drone.x = b.x - r; drone.vx = -Math.abs(drone.vx) * 0.3; }
          else { drone.x = b.x + b.w + r; drone.vx = Math.abs(drone.vx) * 0.3; }
        }
      }
    }

    // Pad detection (helipad & charge pads)
    const pad = currentLevel.pad;
    const onHomePad =
      drone.x > pad.x + 8 &&
      drone.x < pad.x + pad.w - 8 &&
      Math.abs(drone.y - (pad.y - 16)) < 26 &&
      Math.abs(drone.vy) < 120;

    let onChargePad = false;
    for (const cp of currentLevel.chargePads) {
      if (
        drone.x > cp.x &&
        drone.x < cp.x + cp.w &&
        Math.abs(drone.y - (cp.y - 16)) < 26
      ) {
        onChargePad = true;
      }
    }

    drone.onPad = onHomePad || onChargePad;
    if (drone.onPad) {
      drone.battery = Math.min(100, drone.battery + 36 * dt);
      if (onHomePad && drone.carrying) {
        drone.carrying.state = 'rescued';
        drone.carrying = null;
        drone.hull = Math.min(100, drone.hull + 8);
        levelScore += 100;
        sfx.deliver();
        spawnParticles(pad.x + pad.w / 2, pad.y - 10, '#34d399', 20, 150);
        callouts.push({ x: pad.x + pad.w / 2, y: pad.y - 36, text: '+100 RESCUED!', color: '#34d399', life: 1.4, maxLife: 1.4 });

        if (survivors.every(s => s.state === 'rescued')) {
          triggerClear();
          return;
        }
      }
    }

    // Out of battery
    if (drone.battery <= 0) {
      drone.battery = 0;
      triggerGameOver('Battery depleted.');
      return;
    }

    // Survivor detection (radar scan) & pickup (auto-winch when hovering close)
    for (const s of survivors) {
      s.phase += dt * 4;
      if (s.state === 'waiting') {
        const d = Math.hypot(drone.x - s.x, drone.y - (s.y - 8));
        if (!s.detected && d < SCAN_RADIUS) {
          s.detected = true;
          sfx.detect();
          spawnParticles(s.x, s.y - 14, '#38bdf8', 10, 80);
          callouts.push({ x: s.x, y: s.y - 54, text: 'FOUND!', color: '#34d399', life: 1.2, maxLife: 1.2 });
        }
        if (!drone.carrying && d < 58 && s.detected) {
          s.rescueProgress = Math.min(1, s.rescueProgress + dt / 1.1);
          if (s.rescueProgress >= 1) {
            s.rescueProgress = 1;
            s.state = 'carried';
            drone.carrying = s;
            sfx.pickup();
            spawnParticles(s.x, s.y - 10, '#fbbf24', 14, 95);
            callouts.push({ x: s.x, y: s.y - 54, text: 'WINCHED!', color: '#fbbf24', life: 1.2, maxLife: 1.2 });
          }
        } else if (s.rescueProgress > 0) {
          s.rescueProgress = Math.max(0, s.rescueProgress - dt * 0.55);
        }
      } else if (s.state === 'carried') {
        s.x += (drone.x - s.x) * Math.min(1, dt * 10);
        s.y += (drone.y + 34 - s.y) * Math.min(1, dt * 10);
      }
    }

    // Hazards (fire vents & electric wires — forgiving inner hitboxes)
    for (const h of currentLevel.hazards) {
      if (h.type === 'fire') {
        const cycle = (elapsed + h.offset) % h.period;
        const active = cycle < h.period * 0.52;
        if (active) {
          const rect = { x: h.x + 3, y: h.y - h.h + 8, w: Math.max(8, h.w - 6), h: Math.max(8, h.h - 8) };
          if (circleRectHit(drone.x, drone.y, 12, rect)) {
            damageDrone(20, 'Engulfed by flames.');
          }
        }
      } else if (h.type === 'wire') {
        const dist = pointSegDist(drone.x, drone.y, h.x1, h.y1, h.x2, h.y2);
        if (dist < 12) {
          damageDrone(18, 'Electrocuted by power line.', true);
        }
      }
    }

    // Patrol drones
    for (const p of patrols) {
      p.x += p.vx * dt;
      if (p.x < p.minX || p.x > p.maxX) p.vx *= -1;
      if (Math.hypot(drone.x - p.x, drone.y - p.y) < p.r + 11) {
        damageDrone(20, 'Mid-air collision with rogue drone.');
      }
    }

    // Falling debris (Level 6)
    if (currentLevel.debrisRate > 0) {
      debrisTimer -= dt;
      if (debrisTimer <= 0) {
        debrisTimer = 1 / currentLevel.debrisRate + Math.random() * 0.6;
        debris.push({
          x: 60 + Math.random() * (W - 120),
          y: -20,
          vy: 150 + Math.random() * 120,
          r: 8 + Math.random() * 7,
          rot: Math.random() * 6
        });
      }
      for (let i = debris.length - 1; i >= 0; i--) {
        const d = debris[i];
        d.y += d.vy * dt;
        d.rot += dt * 4;
        if (Math.hypot(drone.x - d.x, drone.y - d.y) < d.r + 11) {
          damageDrone(16, 'Struck by falling debris.');
          debris.splice(i, 1);
          continue;
        }
        if (d.y > H + 30) debris.splice(i, 1);
      }
    }

    // Rain
    if (currentLevel.rain) {
      for (const drop of raindrops) {
        drop.x += windNow * 1.4 * dt;
        drop.y += drop.spd * dt;
        if (drop.y > H) { drop.y = -20; drop.x = Math.random() * W; }
        if (drop.x < 0) drop.x += W;
        if (drop.x > W) drop.x -= W;
      }
    }

    // Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 120 * dt;
    }

    // Floating callouts
    for (let i = callouts.length - 1; i >= 0; i--) {
      const c = callouts[i];
      c.life -= dt;
      if (c.life <= 0) { callouts.splice(i, 1); continue; }
      c.y -= 28 * dt;
    }

    updateHUD();
  }

  // --- Rendering ---
  function drawBackground(theme) {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    if (theme === 'dusk') {
      grad.addColorStop(0, '#1e2952');
      grad.addColorStop(0.55, '#4b3b6e');
      grad.addColorStop(1, '#c96f53');
    } else if (theme === 'canyon') {
      grad.addColorStop(0, '#2c5e8a');
      grad.addColorStop(0.6, '#7aa4bf');
      grad.addColorStop(1, '#d99a6c');
    } else if (theme === 'night') {
      grad.addColorStop(0, '#050814');
      grad.addColorStop(1, '#101b36');
    } else if (theme === 'fire') {
      grad.addColorStop(0, '#1f1018');
      grad.addColorStop(0.6, '#5c1f1a');
      grad.addColorStop(1, '#b84a1b');
    } else if (theme === 'storm') {
      grad.addColorStop(0, '#0f172a');
      grad.addColorStop(0.6, '#1e2e45');
      grad.addColorStop(1, '#334a61');
    } else {
      grad.addColorStop(0, '#1c1926');
      grad.addColorStop(0.6, '#3d2c36');
      grad.addColorStop(1, '#7a4437');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Distant silhouette skyline
    ctx.fillStyle = 'rgba(8, 12, 24, 0.36)';
    for (let i = 0; i < 16; i++) {
      const bx = i * 70 - 10;
      const bh = 120 + ((i * 53) % 140);
      ctx.fillRect(bx, H - bh, 56, bh);
      // Rooftop aviation warning beacon
      if (i % 3 === 0) {
        const blink = Math.sin(elapsed * 4 + i) > 0.2;
        ctx.fillStyle = blink ? 'rgba(248, 113, 113, 0.8)' : 'rgba(248, 113, 113, 0.2)';
        ctx.beginPath();
        ctx.arc(bx + 28, H - bh - 3, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(8, 12, 24, 0.36)';
      }
    }

    // Drifting smoke / cloud bands
    ctx.fillStyle = theme === 'fire' || theme === 'quake'
      ? 'rgba(255, 180, 120, 0.08)'
      : 'rgba(226, 232, 240, 0.08)';
    for (let i = 0; i < 4; i++) {
      const cx = ((i * 310 + elapsed * (14 + i * 3)) % (W + 260)) - 130;
      const cy = 85 + i * 48;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 110 + i * 18, 22 + (i % 2) * 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle tactical grid overlay
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.05)';
    ctx.lineWidth = 1;
    for (let gx = 64; gx < W; gx += 64) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, H);
      ctx.stroke();
    }
    for (let gy = 64; gy < H; gy += 64) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(W, gy);
      ctx.stroke();
    }

    // Subtle stars on night/storm
    if (theme === 'night' || theme === 'quake') {
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      for (let i = 0; i < 42; i++) {
        const sx = (i * 97) % W;
        const sy = (i * 41) % 240;
        ctx.fillRect(sx, sy, 2, 2);
      }
    }

    // Ground / danger zone floor strip
    ctx.fillStyle = theme === 'storm' ? 'rgba(14, 116, 144, 0.45)' : 'rgba(15, 23, 42, 0.65)';
    ctx.fillRect(0, H - 18, W, 18);
  }

  function drawArenaBoundaries() {
    // Hazard-striped top & bottom perimeter bars
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, W - 4, H - 4);

    // Subtle diagonal caution stripes at the bottom danger edge
    ctx.fillStyle = 'rgba(251, 191, 36, 0.28)';
    for (let sx = -18; sx < W + 18; sx += 28) {
      ctx.beginPath();
      ctx.moveTo(sx, H);
      ctx.lineTo(sx + 12, H);
      ctx.lineTo(sx + 20, H - 8);
      ctx.lineTo(sx + 8, H - 8);
      ctx.closePath();
      ctx.fill();
    }

    // Corner HUD brackets for clear arena framing
    const bl = 22;
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    // Top-left
    ctx.beginPath();
    ctx.moveTo(6, 6 + bl); ctx.lineTo(6, 6); ctx.lineTo(6 + bl, 6);
    // Top-right
    ctx.moveTo(W - 6 - bl, 6); ctx.lineTo(W - 6, 6); ctx.lineTo(W - 6, 6 + bl);
    // Bottom-left
    ctx.moveTo(6, H - 6 - bl); ctx.lineTo(6, H - 6); ctx.lineTo(6 + bl, H - 6);
    // Bottom-right
    ctx.moveTo(W - 6 - bl, H - 6); ctx.lineTo(W - 6, H - 6); ctx.lineTo(W - 6, H - 6 - bl);
    ctx.stroke();

    // Small airspace label
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(125, 211, 252, 0.72)';
    ctx.fillText('RESCUE AIRSPACE  //  BOUNDARY ACTIVE', 16, 20);
    ctx.restore();
  }

  function drawBuildings(lvl) {
    for (const b of lvl.buildings) {
      ctx.fillStyle = lvl.theme === 'canyon' ? '#5e3c2c' : '#151e31';
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.fillStyle = lvl.theme === 'canyon' ? '#8c5a3f' : '#263452';
      ctx.fillRect(b.x, b.y, b.w, 8);
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);

      // Windows on city themes
      if (lvl.theme !== 'canyon') {
        for (let wy = b.y + 22; wy < b.y + b.h - 16; wy += 24) {
          for (let wx = b.x + 14; wx < b.x + b.w - 18; wx += 22) {
            const lit = ((wx * 7 + wy * 13) % 5) === 0;
            ctx.fillStyle = lit ? 'rgba(251, 191, 36, 0.45)' : 'rgba(56, 189, 248, 0.08)';
            ctx.fillRect(wx, wy, 10, 12);
          }
        }
      }
    }
  }

  function drawPads(lvl) {
    // Home helipad
    const p = lvl.pad;
    ctx.fillStyle = '#064e3b';
    ctx.fillRect(p.x, p.y, p.w, p.h);
    ctx.fillStyle = '#34d399';
    ctx.fillRect(p.x, p.y, p.w, 5);
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ecfdf5';
    ctx.fillText('H  BASE', p.x + p.w / 2, p.y - 6);

    // Charge pads
    for (const cp of lvl.chargePads) {
      ctx.fillStyle = '#78350f';
      ctx.fillRect(cp.x, cp.y, cp.w, cp.h);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(cp.x, cp.y, cp.w, 4);
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.fillStyle = '#fef3c7';
      ctx.fillText('⚡', cp.x + cp.w / 2, cp.y - 5);
    }
  }

  function drawHazards(lvl) {
    for (const h of lvl.hazards) {
      if (h.type === 'fire') {
        const cycle = (elapsed + h.offset) % h.period;
        const active = cycle < h.period * 0.52;
        if (active) {
          const g = ctx.createLinearGradient(h.x, h.y, h.x, h.y - h.h);
          g.addColorStop(0, '#fef08a');
          g.addColorStop(0.45, '#f97316');
          g.addColorStop(1, 'rgba(239,68,68,0)');
          ctx.fillStyle = g;
          ctx.fillRect(h.x, h.y - h.h, h.w, h.h);
        } else {
          ctx.fillStyle = 'rgba(251, 146, 60, 0.35)';
          ctx.fillRect(h.x, h.y - 10, h.w, 10);
        }
      } else if (h.type === 'wire') {
        ctx.save();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(h.x1, h.y1);
        const midX = (h.x1 + h.x2) / 2 + Math.sin(elapsed * 26) * 4;
        const midY = (h.y1 + h.y2) / 2 + Math.cos(elapsed * 21) * 4;
        ctx.lineTo(midX, midY);
        ctx.lineTo(h.x2, h.y2);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  function drawSurvivors() {
    for (const s of survivors) {
      if (s.state === 'rescued') continue;

      if (s.state === 'waiting') {
        // Soft vertical SOS light beam for instant spotting
        const isLocked = s.detected;
        const beamGrad = ctx.createLinearGradient(s.x, s.y, s.x, s.y - 78);
        beamGrad.addColorStop(0, isLocked ? 'rgba(52, 211, 153, 0.36)' : 'rgba(251, 191, 36, 0.34)');
        beamGrad.addColorStop(1, isLocked ? 'rgba(52, 211, 153, 0)' : 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = beamGrad;
        ctx.fillRect(s.x - 10, s.y - 78, 20, 78);

        // Pulsing SOS target ring
        const pulse = 15 + ((elapsed * 28 + s.phase * 10) % 26);
        ctx.strokeStyle = isLocked
          ? `rgba(52, 211, 153, ${Math.max(0, 1 - (pulse - 15) / 26)})`
          : `rgba(251, 191, 36, ${Math.max(0, 1 - (pulse - 15) / 26)})`;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(s.x, s.y - 10, pulse, 0, Math.PI * 2);
        ctx.stroke();

        // Lock-on corner brackets when detected by drone scanner
        if (isLocked) {
          ctx.strokeStyle = '#34d399';
          ctx.lineWidth = 2;
          const bx = s.x - 18, by = s.y - 34, bw = 36, bh = 36, bl = 7;
          ctx.beginPath();
          ctx.moveTo(bx, by + bl); ctx.lineTo(bx, by); ctx.lineTo(bx + bl, by);
          ctx.moveTo(bx + bw - bl, by); ctx.lineTo(bx + bw, by); ctx.lineTo(bx + bw, by + bl);
          ctx.moveTo(bx, by + bh - bl); ctx.lineTo(bx, by + bh); ctx.lineTo(bx + bl, by + bh);
          ctx.moveTo(bx + bw - bl, by + bh); ctx.lineTo(bx + bw, by + bh); ctx.lineTo(bx + bw, by + bh - bl);
          ctx.stroke();
        }

        // Crisp floating badge ("SOS" or "FOUND")
        const bob = Math.sin(elapsed * 4 + s.phase) * 3;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
        ctx.strokeStyle = isLocked ? '#34d399' : '#fbbf24';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(s.x - 20, s.y - 48 + bob, 40, 15, 4);
        ctx.fill();
        ctx.stroke();
        ctx.font = 'bold 9px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = isLocked ? '#6ee7b7' : '#fef08a';
        ctx.fillText(isLocked ? 'FOUND' : 'SOS', s.x, s.y - 37.5 + bob);

        // Active winch rescue beam & progress bar
        if (s.rescueProgress > 0) {
          // Winch beam from drone down to survivor
          ctx.save();
          ctx.strokeStyle = 'rgba(52, 211, 153, 0.85)';
          ctx.lineWidth = 2.5;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(drone.x, drone.y + 12);
          ctx.lineTo(s.x, s.y - 18);
          ctx.stroke();
          ctx.setLineDash([]);

          // Circular progress arc around survivor
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.arc(s.x, s.y - 14, 24, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = '#34d399';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(s.x, s.y - 14, 24, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * s.rescueProgress);
          ctx.stroke();

          // Progress bar above badge
          const bw = 54, bh = 7;
          const bx = s.x - bw / 2, by = s.y - 62;
          ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
          ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
          ctx.fillStyle = '#34d399';
          ctx.fillRect(bx, by, bw * s.rescueProgress, bh);
          ctx.restore();
        }
      }

      // Ground shadow
      if (s.state === 'waiting') {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.beginPath();
        ctx.ellipse(s.x, s.y, 10, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Survivor silhouette with high-contrast rescue vest
      const wave = s.state === 'waiting' ? Math.sin(s.phase * 1.4) * 7 : 2;
      // Legs
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(s.x - 3, s.y - 7); ctx.lineTo(s.x - 4, s.y);
      ctx.moveTo(s.x + 3, s.y - 7); ctx.lineTo(s.x + 4, s.y);
      ctx.stroke();

      // Torso (bright orange jacket + reflective yellow stripe)
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.roundRect(s.x - 6, s.y - 19, 12, 13, 3);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(s.x - 6, s.y - 13, 12, 2.5);

      // Head
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(s.x, s.y - 24, 5.5, 0, Math.PI * 2);
      ctx.fill();

      // Hardhat / rescue cap
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(s.x, s.y - 25.5, 5.2, Math.PI, 0);
      ctx.fill();

      // Waving arms
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(s.x - 6, s.y - 16);
      ctx.lineTo(s.x - 13, s.y - 23 + wave);
      ctx.moveTo(s.x + 6, s.y - 16);
      ctx.lineTo(s.x + 13, s.y - 23 - wave);
      ctx.stroke();
    }
  }

  function drawPatrols() {
    for (const p of patrols) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(0, 0, p.r * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fee2e2';
      ctx.fillRect(-16, -2, 32, 4);
      ctx.fillStyle = '#1f2937';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawDebris() {
    for (const d of debris) {
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(d.rot);
      ctx.fillStyle = '#9ca3af';
      ctx.fillRect(-d.r, -d.r * 0.7, d.r * 2, d.r * 1.4);
      ctx.restore();
    }
  }

  function drawDrone() {
    // Rescue winch cable when carrying a survivor
    if (drone.carrying) {
      ctx.save();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([5, 3]);
      ctx.beginPath();
      ctx.moveTo(drone.x, drone.y + 12);
      ctx.lineTo(drone.carrying.x, drone.carrying.y - 18);
      ctx.stroke();
      ctx.setLineDash([]);
      // Hook clasp
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(drone.carrying.x, drone.carrying.y - 17, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const thrustUp = keys.has('ArrowUp') || keys.has('KeyW');
    const boosting = (keys.has('Space') || keys.has('ShiftLeft') || keys.has('ShiftRight')) && drone.battery > 4;
    const isMoving = Math.hypot(drone.vx, drone.vy) > 25;

    ctx.save();
    ctx.translate(drone.x, drone.y);
    ctx.rotate(drone.tilt);

    if (hitCooldown > 0 && Math.floor(hitCooldown * 18) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }

    // Rotor downwash / thruster plumes
    const plumeH = boosting ? 28 + Math.sin(elapsed * 48) * 6 : thrustUp ? 18 + Math.sin(elapsed * 38) * 4 : 9 + Math.sin(elapsed * 26) * 2;
    const plumeColor = boosting ? 'rgba(56, 189, 248, 0.72)' : 'rgba(186, 230, 253, 0.42)';
    [-26, 26].forEach((rx) => {
      const pg = ctx.createLinearGradient(rx, -2, rx, plumeH);
      pg.addColorStop(0, plumeColor);
      pg.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.moveTo(rx - 9, 0);
      ctx.lineTo(rx + 9, 0);
      ctx.lineTo(rx + 4, plumeH);
      ctx.lineTo(rx - 4, plumeH);
      ctx.closePath();
      ctx.fill();
    });

    // Articulated landing skids with shock struts
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-12, 8); ctx.lineTo(-17, 16);
    ctx.moveTo(12, 8); ctx.lineTo(17, 16);
    ctx.moveTo(-6, 9); ctx.lineTo(-6, 16);
    ctx.moveTo(6, 9); ctx.lineTo(6, 16);
    ctx.stroke();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-22, 16); ctx.lineTo(22, 16);
    ctx.stroke();

    // Underside winch housing
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.roundRect(-7, 7, 14, 6, 3);
    ctx.fill();

    // Twin rotor arms
    ctx.fillStyle = '#475569';
    ctx.fillRect(-30, -5, 60, 5);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(-29, -5, 58, 2);

    // Motor pods & protective rotor guards
    [-26, 26].forEach((rx) => {
      // Shroud ring
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(rx, -10, 15, 4.2, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Motor nacelle
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(rx - 5, -9, 10, 10, 3);
      ctx.fill();
      ctx.fillStyle = '#f97316';
      ctx.fillRect(rx - 5, -6, 10, 2);

      // Visible spinning propeller disc + blades
      const bladeAlpha = boosting ? 0.52 : 0.3;
      ctx.fillStyle = `rgba(226, 232, 240, ${bladeAlpha})`;
      ctx.beginPath();
      ctx.ellipse(rx, -10.5, 14, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();

      const bladeLen = 6 + Math.abs(Math.cos(rotorAngle * (rx < 0 ? 1 : 1.12))) * 10;
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(rx - bladeLen, -10.5);
      ctx.lineTo(rx + bladeLen, -10.5);
      ctx.stroke();

      // Hub cap
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(rx, -10.5, 2.4, 0, Math.PI * 2);
      ctx.fill();
    });

    // Main aerodynamic fuselage
    const bodyGrad = ctx.createLinearGradient(0, -11, 0, 10);
    bodyGrad.addColorStop(0, '#f8fafc');
    bodyGrad.addColorStop(0.58, '#e2e8f0');
    bodyGrad.addColorStop(1, '#94a3b8');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.roundRect(-19, -10, 38, 19, 8);
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Emergency red rescue stripe along lower body
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.roundRect(-18, 2, 36, 5, 2);
    ctx.fill();

    // Medical rescue cross badge
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-12, -6, 10, 10);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-8.5, -5, 3, 8);
    ctx.fillRect(-11, -2.5, 8, 3);

    // Tinted sensor cockpit visor with glare
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(2, -7, 14, 9, 4);
    ctx.fill();
    ctx.fillStyle = boosting ? '#38bdf8' : '#0ea5e9';
    ctx.beginPath();
    ctx.roundRect(4, -5.5, 9, 5, 2.5);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.ellipse(6.5, -4, 3, 1.2, -0.3, 0, Math.PI * 2);
    ctx.fill();

    // Alternating red/blue emergency roof strobe bar
    const strobeRed = Math.sin(elapsed * 14) > 0;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-8, -13, 16, 3.5);
    ctx.fillStyle = strobeRed ? '#ef4444' : '#7f1d1d';
    ctx.fillRect(-7, -12.5, 6, 2.5);
    ctx.fillStyle = !strobeRed ? '#38bdf8' : '#1e3a8a';
    ctx.fillRect(1, -12.5, 6, 2.5);

    // Soft glow around active strobe
    ctx.fillStyle = strobeRed ? 'rgba(239, 68, 68, 0.35)' : 'rgba(56, 189, 248, 0.35)';
    ctx.beginPath();
    ctx.arc(strobeRed ? -4 : 4, -11.5, isMoving ? 9 : 7, 0, Math.PI * 2);
    ctx.fill();

    // Wingtip navigation lights (port red, starboard green)
    ctx.fillStyle = '#f87171';
    ctx.beginPath();
    ctx.arc(-30, -2.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#34d399';
    ctx.beginPath();
    ctx.arc(30, -2.5, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawDarknessOverlay() {
    if (!currentLevel.dark) return;
    ctx.save();
    ctx.fillStyle = 'rgba(4, 8, 20, 0.72)';
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.arc(drone.x, drone.y, 175, 0, Math.PI * 2, true);
    ctx.fill('evenodd');
    ctx.restore();
  }

  function drawTutorialBanner() {
    if (mode !== 'playing') return;
    if (levelIdx === 4) {
      const remaining = survivors.filter(s => s.state !== 'rescued').length;
      ctx.save();
      const bw = 470, bh = 36, bx = (W - bw) / 2, by = 18;
      ctx.fillStyle = 'rgba(11, 18, 36, 0.88)';
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 10);
      ctx.fill();
      ctx.stroke();
      ctx.font = 'bold 10px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#fb923c';
      ctx.fillText('OBJECTIVE', bx + 14, by + 22);
      ctx.font = '600 13px system-ui, sans-serif';
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(`Locate & rescue all ${survivors.length} survivors (${remaining} remaining)`, bx + 84, by + 22.5);
      ctx.restore();
      return;
    }
    if (levelIdx !== 0) return;

    const rescuedCount = survivors.filter(s => s.state === 'rescued').length;
    const anyDetected = survivors.some(s => s.detected);
    const padCenterX = currentLevel.pad.x + currentLevel.pad.w / 2;
    const movedAway = Math.hypot(drone.x - padCenterX, drone.y - (currentLevel.pad.y - 24)) > 48;

    let step = 'STEP 1/4';
    let msg = 'Use WASD or Arrow Keys to take off and fly right';
    let accent = '#38bdf8';

    if (rescuedCount >= 1) {
      step = 'GREAT JOB!';
      msg = `Rescue the remaining ${survivors.length - rescuedCount} survivor(s) to clear the tutorial`;
      accent = '#34d399';
    } else if (drone.carrying) {
      step = 'STEP 4/4';
      msg = 'Return and land gently on the green H BASE pad';
      accent = '#34d399';
    } else if (anyDetected) {
      step = 'STEP 3/4';
      msg = 'Hover closely over the FOUND survivor to winch them aboard';
      accent = '#fbbf24';
    } else if (movedAway) {
      step = 'STEP 2/4';
      msg = 'Fly close to a waving SOS survivor to scan & locate them';
      accent = '#fbbf24';
    }

    ctx.save();
    const bw = 490;
    const bh = 38;
    const bx = (W - bw) / 2;
    const by = 18;
    ctx.fillStyle = 'rgba(11, 18, 36, 0.88)';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 10);
    ctx.fill();
    ctx.stroke();

    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = accent;
    ctx.fillText(step, bx + 14, by + 23);

    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(msg, bx + 84, by + 23.5);
    ctx.restore();
  }

  function render() {
    const lvl = currentLevel || LEVELS[0];
    ctx.save();
    if (screenShake > 0) {
      ctx.translate((Math.random() - 0.5) * screenShake, (Math.random() - 0.5) * screenShake);
    }

    drawBackground(lvl.theme);
    drawBuildings(lvl);
    drawPads(lvl);
    drawHazards(lvl);
    drawSurvivors();
    drawPatrols();
    drawDebris();

    // Drone detection / scanner area (visible while flying)
    if (mode === 'playing') {
      const scanAngle = elapsed * 2.2;
      const lockedNearby = survivors.some(
        s => s.state === 'waiting' && Math.hypot(drone.x - s.x, drone.y - (s.y - 8)) < SCAN_RADIUS
      );
      ctx.save();
      ctx.strokeStyle = lockedNearby ? 'rgba(52, 211, 153, 0.5)' : 'rgba(56, 189, 248, 0.28)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(drone.x, drone.y, SCAN_RADIUS, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Rotating radar sweep wedge
      ctx.fillStyle = lockedNearby ? 'rgba(52, 211, 153, 0.08)' : 'rgba(56, 189, 248, 0.06)';
      ctx.beginPath();
      ctx.moveTo(drone.x, drone.y);
      ctx.arc(drone.x, drone.y, SCAN_RADIUS, scanAngle, scanAngle + 0.65);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    drawDrone();

    // Floating callouts ("FOUND! +50", "WINCHED +100")
    for (const c of callouts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, c.life / c.maxLife);
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0f172a';
      ctx.fillText(c.text, c.x + 1, c.y + 1);
      ctx.fillStyle = c.color;
      ctx.fillText(c.text, c.x, c.y);
      ctx.restore();
    }

    // Particles
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Rain
    if (lvl.rain) {
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (const drop of raindrops) {
        ctx.moveTo(drop.x, drop.y);
        ctx.lineTo(drop.x + lvl.wind.x * 0.06, drop.y + drop.len);
      }
      ctx.stroke();
    }

    if (lightningAlpha > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${lightningAlpha})`;
      ctx.fillRect(0, 0, W, H);
    }

    drawDarknessOverlay();
    // Keep faint SOS beacon pips visible through darkness on Night Blackout
    if (currentLevel.dark) {
      for (const s of survivors) {
        if (s.state !== 'waiting') continue;
        const pulse = 0.5 + 0.5 * Math.sin(elapsed * 6 + s.phase);
        ctx.fillStyle = `rgba(251, 191, 36, ${0.35 + pulse * 0.55})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y - 18, 4.5 + pulse * 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    drawArenaBoundaries();
    drawTutorialBanner();

    // Subtle searchlight beam on title screen
    if (mode === 'menu') {
      ctx.save();
      const beam = ctx.createLinearGradient(drone.x, drone.y + 8, drone.x - 10, drone.y + 220);
      beam.addColorStop(0, 'rgba(125, 211, 252, 0.36)');
      beam.addColorStop(1, 'rgba(125, 211, 252, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(drone.x - 8, drone.y + 10);
      ctx.lineTo(drone.x + 8, drone.y + 10);
      ctx.lineTo(drone.x + 95, drone.y + 230);
      ctx.lineTo(drone.x - 115, drone.y + 230);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  // --- Main loop ---
  let lastTs = 0;
  function loop(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016);
    lastTs = ts;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // --- Events ---
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    keys.add(e.code);
    if (e.code === 'KeyR' && (mode === 'playing' || mode === 'over' || mode === 'paused')) {
      startLevel(levelIdx);
    }
    if (e.code === 'KeyP' || e.code === 'Escape') {
      if (mode === 'playing') {
        mode = 'paused';
        showOnly(overlayPause);
      } else if (mode === 'paused') {
        mode = 'playing';
        showOnly(null);
      }
    }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));

  btnHome.addEventListener('click', () => {
    clearAutoNext();
    mode = 'menu';
    showOnly(overlayStart);
  });
  btnMute.addEventListener('click', () => {
    sfx.unlock();
    sfx.muted = !sfx.muted;
    btnMute.textContent = sfx.muted ? '🔇' : '🔊';
  });
  btnRestart.addEventListener('click', () => { sfx.unlock(); startLevel(levelIdx); });
  btnPause.addEventListener('click', () => {
    if (mode === 'playing') { mode = 'paused'; showOnly(overlayPause); }
    else if (mode === 'paused') { mode = 'playing'; showOnly(null); }
  });

  document.getElementById('btnPlay').addEventListener('click', () => { sfx.unlock(); totalScore = 0; startLevel(0); });
  document.getElementById('btnNewGame').addEventListener('click', () => {
    sfx.unlock();
    totalScore = 0;
    unlockedLevel = 0;
    levelStars = Array(LEVELS.length).fill(0);
    saveStars();
    renderLevelGrid();
    startLevel(0);
  });
  document.getElementById('btnLevels').addEventListener('click', () => { renderLevelGrid(); showOnly(overlayLevels); });
  document.getElementById('btnBackTitle').addEventListener('click', () => showOnly(overlayStart));
  document.getElementById('btnResume').addEventListener('click', () => { mode = 'playing'; showOnly(null); });
  document.getElementById('btnPauseRestart').addEventListener('click', () => startLevel(levelIdx));
  document.getElementById('btnPauseLevels').addEventListener('click', () => { renderLevelGrid(); showOnly(overlayLevels); });
  document.getElementById('btnNextLevel').addEventListener('click', () => startLevel(levelIdx + 1));
  document.getElementById('btnClearReplay').addEventListener('click', () => startLevel(levelIdx));
  document.getElementById('btnRetry').addEventListener('click', () => startLevel(levelIdx));
  document.getElementById('btnOverLevels').addEventListener('click', () => { renderLevelGrid(); showOnly(overlayLevels); });
  document.getElementById('btnPlayAgain').addEventListener('click', () => { totalScore = 0; startLevel(0); });
  document.getElementById('btnVictoryLevels').addEventListener('click', () => { renderLevelGrid(); showOnly(overlayLevels); });

  // Initial render
  currentLevel = LEVELS[0];
  renderLevelGrid();
  requestAnimationFrame(loop);
})();
