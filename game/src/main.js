// Rift Harvest — game loop and state machine: title / playing / wave banner /
// game over. Also honours a `?scene=` URL parameter used ONLY for
// screenshots: scene=start shows the title screen, scene=play starts
// mid-action on wave 3 with a busy field, scene=wave shows the wave banner,
// scene=gameover shows the game-over overlay with a final score. Without the
// parameter the game plays normally from the title screen.
(function startRiftHarvest() {
  const canvas = document.getElementById('rift-canvas');
  const ctx = canvas.getContext('2d');
  const cfg = RH_CONFIG;
  canvas.width = cfg.width;
  canvas.height = cfg.height;

  const audio = createRiftAudio();
  const input = createRiftInput(canvas);
  const renderer = createRiftRenderer(cfg);
  const rng = makeSeededRandom(20261201);
  const world = createRiftWorld(cfg, rng, audio);
  const state = world.state;

  let mode = 'title'; // title | banner | playing | gameover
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
      state.wave = 3;
      state.score = 2480;
      state.combo = 3;
      state.bestCombo = 4;
      state.shardsCollected = 37;
      state.lives = 3;
      // A busy mid-action field: shards across the rift, edge shards glowing,
      // grinders, a mine, a spinner, a splitter and a shield power-up.
      const sceneRng = makeSeededRandom(4242);
      for (let i = 0; i < 16; i++) {
        const y = sceneRng.range(cfg.wallThickness + 30, cfg.height - cfg.wallThickness - 30);
        state.shards.push({
          x: sceneRng.range(80, cfg.width - 80), y,
          vx: 0, vy: 0, radius: cfg.shardRadius,
          edge: world.isEdgeShard(y), pulse: sceneRng.range(0, 6.28), kind: 'shard',
        });
      }
      state.enemies.push(
        { x: 240, y: 200, kind: 'grinder', radius: cfg.grinderRadius, vx: 90, vy: 20, angle: 0.6, spin: 1.1, pulse: 0, born: 0 },
        { x: 980, y: 300, kind: 'grinder', radius: cfg.grinderRadius, vx: -110, vy: -15, angle: 2.1, spin: -0.9, pulse: 0, born: 0 },
        { x: 700, y: 520, kind: 'grinder', radius: cfg.grinderRadius, vx: -80, vy: 30, angle: 4.0, spin: 1.4, pulse: 0, born: 0 },
        { x: 1150, y: 150, kind: 'mine', radius: cfg.mineRadius, vx: -30, vy: 8, angle: 0, spin: 0, pulse: 1.2, born: 0 },
        { x: 420, y: 470, kind: 'mine', radius: cfg.mineRadius, vx: 26, vy: -6, angle: 0, spin: 0, pulse: 2.6, born: 0 },
        { x: 880, y: 180, kind: 'spinner', radius: cfg.spinnerRadius, vx: -60, vy: 12, angle: 1.0, spin: 1.8, pulse: 0.8, born: 0 },
        { x: 560, y: 600, kind: 'splitter', radius: cfg.splitterRadius, vx: 55, vy: -10, angle: 0.4, spin: 0.5, pulse: 0, born: 0 },
      );
      state.powerups.push({ x: 1020, y: 560, kind: 'shield', radius: 15, vx: 0, vy: 0, pulse: 0.5 });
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
      state.shardsCollected = 37;
      state.lives = 3;
      state.bannerText = 'WAVE 3';
      state.bannerSub = world.waveName(3);
      state.bannerUntil = performance.now() + 60000; // hold the banner for the shot
      // Stage a busy wave-3 field FIRST (same cast as scene=play, fresh seed),
      // then show the banner over it — the field must read through the band.
      const sceneRng = makeSeededRandom(5150);
      for (let i = 0; i < 16; i++) {
        const y = sceneRng.range(cfg.wallThickness + 30, cfg.height - cfg.wallThickness - 30);
        state.shards.push({
          x: sceneRng.range(80, cfg.width - 80), y,
          vx: 0, vy: 0, radius: cfg.shardRadius,
          edge: world.isEdgeShard(y), pulse: sceneRng.range(0, 6.28), kind: 'shard',
        });
      }
      state.enemies.push(
        { x: 240, y: 200, kind: 'grinder', radius: cfg.grinderRadius, vx: 90, vy: 20, angle: 0.6, spin: 1.1, pulse: 0, born: 0 },
        { x: 980, y: 300, kind: 'grinder', radius: cfg.grinderRadius, vx: -110, vy: -15, angle: 2.1, spin: -0.9, pulse: 0, born: 0 },
        { x: 700, y: 520, kind: 'grinder', radius: cfg.grinderRadius, vx: -80, vy: 30, angle: 4.0, spin: 1.4, pulse: 0, born: 0 },
        { x: 1150, y: 150, kind: 'mine', radius: cfg.mineRadius, vx: -30, vy: 8, angle: 0, spin: 0, pulse: 1.2, born: 0 },
        { x: 420, y: 470, kind: 'mine', radius: cfg.mineRadius, vx: 26, vy: -6, angle: 0, spin: 0, pulse: 2.6, born: 0 },
        { x: 880, y: 180, kind: 'spinner', radius: cfg.spinnerRadius, vx: -60, vy: 12, angle: 1.0, spin: 1.8, pulse: 0.8, born: 0 },
        { x: 560, y: 600, kind: 'splitter', radius: cfg.splitterRadius, vx: 55, vy: -10, angle: 0.4, spin: 0.5, pulse: 0, born: 0 },
      );
      state.powerups.push({ x: 1020, y: 560, kind: 'shield', radius: 15, vx: 0, vy: 0, pulse: 0.5 });
      // Ship off-centre, lower-left quadrant — clear of the banner band
      // (y 270–450) and its text, so the skiff stays visible in the shot.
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
      state.shardsCollected = 71;
      state.bestCombo = 5;
      state.lives = 0;
      state.cause = 'SPINNER';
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
    } else if (mode === 'gameover') {
      if (input.consume('r') || input.consume('Enter') || input.consume('mousedash')) restartInstantly();
    }

    if (mode === 'banner' || mode === 'playing') {
      world.update(dt, input, now);
      if (state.lives <= 0) mode = 'gameover';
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
  window.__riftHarvest = { state, mode: () => mode };
  requestAnimationFrame(frame);
})();
