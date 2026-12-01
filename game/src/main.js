// The Jade Apiary — game loop and state machine: title / playing / wave
// banner / game over / victory. Also honours a `?scene=` URL parameter
// used ONLY for screenshots: scene=start shows the title screen,
// scene=play starts mid-action on wave 5 with the Hive Queen present,
// scene=wave shows the wave banner, scene=gameover shows the game-over
// overlay with a final score. Without the parameter the game plays
// normally from the title screen.
(function startJadeApiary() {
  const canvas = document.getElementById('apiary-canvas');
  const ctx = canvas.getContext('2d');
  const cfg = JA_CONFIG;
  canvas.width = cfg.width;
  canvas.height = cfg.height;

  const audio = createJadeAudio();
  const input = createJadeInput(canvas);
  const renderer = createApiaryRenderer(cfg);
  const rng = makeSeededRandom(20261201);
  const world = createApiaryWorld(cfg, rng, audio);
  const state = world.state;

  let mode = 'title'; // title | banner | playing | gameover | victory
  let lastTime = performance.now();

  function launchGame() {
    audio.unlock();
    world.reset(20261201);
    mode = 'banner';
  }

  function restartInstantly() {
    world.reset(20261201 + Math.floor(Math.random() * 100000));
    mode = 'banner';
  }

  // --- screenshot scenes (?scene=...) ---
  function stageField(seed, pollenCount) {
    const sceneRng = makeSeededRandom(seed);
    for (let i = 0; i < pollenCount; i++) {
      const y = sceneRng.range(cfg.wallThickness + 30, cfg.height - cfg.wallThickness - 30);
      state.pollen.push({
        x: sceneRng.range(80, cfg.width - 80), y,
        vx: 0, vy: 0, radius: cfg.pollenRadius,
        edge: world.isHedgePollen(y), pulse: sceneRng.range(0, 6.28), kind: 'pollen',
      });
    }
  }

  function stageEnemies() {
    state.enemies.push(
      { x: 240, y: 200, kind: 'wasp', radius: cfg.grinderRadius, vx: 90, vy: 20, angle: 0.6, spin: 1.1, pulse: 0, born: 0 },
      { x: 980, y: 300, kind: 'wasp', radius: cfg.grinderRadius, vx: -110, vy: -15, angle: 2.1, spin: -0.9, pulse: 0, born: 0 },
      { x: 700, y: 520, kind: 'wasp', radius: cfg.grinderRadius, vx: -80, vy: 30, angle: 4.0, spin: 1.4, pulse: 0, born: 0 },
      { x: 1150, y: 150, kind: 'sporemine', radius: cfg.mineRadius, vx: -30, vy: 8, angle: 0, spin: 0, pulse: 1.2, born: 0 },
      { x: 420, y: 470, kind: 'sporemine', radius: cfg.mineRadius, vx: 26, vy: -6, angle: 0, spin: 0, pulse: 2.6, born: 0 },
      { x: 880, y: 180, kind: 'hornet', radius: cfg.spinnerRadius, vx: -60, vy: 12, angle: 1.0, spin: 1.8, pulse: 0.8, born: 0 },
      { x: 560, y: 600, kind: 'crystal', radius: cfg.splitterRadius, vx: 55, vy: -10, angle: 0.4, spin: 0.5, pulse: 0, born: 0 },
      { x: 150, y: 420, kind: 'leech', radius: cfg.leechRadius, vx: 40, vy: 10, angle: 0.3, spin: 0.4, pulse: 1.0, born: 0, layTimer: 0 },
      { x: 1050, y: 420, kind: 'weaver', radius: cfg.weaverRadius, vx: -45, vy: -8, angle: 0.2, spin: 0.3, pulse: 0.5, born: 0, layTimer: 1200, minesLaid: 0 },
    );
  }

  function applyScene(scene) {
    if (scene === 'start') {
      world.reset(20261201);
      mode = 'title';
      return;
    }
    if (scene === 'play') {
      world.reset(777);
      mode = 'playing';
      state.waveState = 'fighting';
      state.wave = 5;
      state.score = 2480;
      state.combo = 3;
      state.bestCombo = 4;
      state.pollenCollected = 37;
      state.lives = 3;
      // A busy mid-action field on the first boss wave: golden pollen,
      // thorn-wasps, spore-mines, a hornet, a hive-crystal, a leech-moth,
      // a spore-weaver, a nova power-up — and the Hive Queen overhead.
      stageField(4242, 16);
      stageEnemies();
      state.powerups.push({ x: 1020, y: 560, kind: 'nova', radius: 15, vx: 0, vy: 0, pulse: 0.5 });
      world.spawnQueen();
      state.boss.x = 640;
      state.boss.y = 170;
      state.boss.sweepAt = performance.now() + 60000; // hold the sweep for the shot
      state.ship.x = 640;
      state.ship.y = 380;
      state.ship.vx = 60;
      state.ship.vy = -20;
      state.ship.angle = -0.4;
      return;
    }
    if (scene === 'wave') {
      world.reset(20261201);
      mode = 'banner';
      state.waveState = 'banner';
      state.wave = 3;
      state.score = 2480;
      state.combo = 3;
      state.bestCombo = 4;
      state.pollenCollected = 37;
      state.lives = 3;
      state.bannerText = 'WAVE 3 / 12';
      state.bannerSub = world.waveName(3);
      state.bannerUntil = performance.now() + 60000; // hold the banner for the shot
      // Stage a busy wave-3 field FIRST (same cast as scene=play, fresh seed),
      // then show the banner over it — the field must read through the band.
      stageField(5150, 16);
      stageEnemies();
      state.powerups.push({ x: 1020, y: 560, kind: 'guardpetal', radius: 15, vx: 0, vy: 0, pulse: 0.5 });
      // Firefly off-centre, lower-left quadrant — clear of the banner band
      // (y 270–450) and its text, so it stays visible in the shot.
      state.ship.x = 300;
      state.ship.y = 570;
      state.ship.vx = 40;
      state.ship.vy = -15;
      state.ship.angle = -0.4;
      return;
    }
    if (scene === 'gameover') {
      world.reset(20261201);
      mode = 'gameover';
      state.score = 4860;
      state.wave = 4;
      state.pollenCollected = 71;
      state.bestCombo = 5;
      state.lives = 0;
      state.cause = 'HORNET';
      state.gameOverAt = performance.now();
      return;
    }
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    // Global keys.
    if (input.consume('m')) {
      const muted = audio.toggleMute();
      state.mutedNote = muted ? 'MUTED' : 'SOUND ON';
    }
    if (mode === 'title') {
      if (input.consume('Enter') || input.consume('mousedash')) launchGame();
    } else if (mode === 'gameover' || mode === 'victory') {
      if (input.consume('r') || input.consume('Enter') || input.consume('mousedash')) restartInstantly();
    }

    if (mode === 'banner' || mode === 'playing') {
      world.update(dt, input, now);
      if (state.lives <= 0) mode = 'gameover';
      else if (state.victoryAt > 0) mode = 'victory';
      else if (state.waveState === 'banner') mode = 'banner';
      else mode = 'playing';
    }

    input.clearPressed();
    renderer.render(ctx, state, mode, now);
    requestAnimationFrame(frame);
  }

  const params = new URLSearchParams(window.location.search);
  const scene = params.get('scene');
  world.reset(20261201);
  if (scene) applyScene(scene);
  // Small read-only handle so automated playtests can observe the game.
  window.__jadeApiary = { state, mode: () => mode };
  requestAnimationFrame(frame);
})();
