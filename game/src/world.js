// Rift Harvest — the world: entities, spawning, waves, collisions, scoring,
// lives and power-ups. Rendering lives in render.js; this file only moves
// things and decides what happens when they meet.
function createRiftWorld(cfg, rng, audio) {
  const TAU = Math.PI * 2;

  function waveTable(wave) {
    if (wave <= cfg.waves.length) return cfg.waves[wave - 1];
    return {
      grinder: 0.38, mine: 0.24, spinner: 0.2, splitter: 0.18,
      spawnMs: cfg.waveBeyond.spawnMs,
      speed: cfg.waveBeyond.speed,
      count: cfg.waveBeyond.count + (wave - 5) * 2,
    };
  }

  function waveName(wave) {
    const names = {
      1: 'THE RIFT OPENS',
      2: 'MINES IN THE DARK',
      3: 'THE SPINNERS WAKE',
      4: 'THE SPLITTERS COME',
    };
    return names[wave] || 'THE RIFT DEEPENS';
  }

  function freshState() {
    return {
      score: 0,
      lives: cfg.startLives,
      wave: 1,
      shardsCollected: 0,
      bestCombo: 1,
      combo: 1,
      comboProgress: 0,
      kills: 0,
      ship: {
        x: cfg.width / 2, y: cfg.height / 2, vx: 0, vy: 0,
        angle: -Math.PI / 2, invulnerableUntil: 0, dashUntil: 0,
        dashReadyAt: 0, dashTrail: [],
      },
      shards: [],
      enemies: [],
      powerups: [],
      particles: [],
      floats: [], // floating score / event text
      stars: [],
      nebulae: [],
      shakeUntil: 0,
      shakePower: 0,
      flashUntil: 0,
      flashColor: '255,60,60',
      waveState: 'banner', // banner | fighting | clearing
      bannerUntil: 0,
      bannerText: '',
      bannerSub: '',
      spawnTimer: 0,
      shardTimer: 0,
      spawnedThisWave: 0,
      waveActiveAt: 0,
      overdriveUntil: 0,
      magnetUntil: 0,
      shield: false,
      lastWallHit: 0,
      gameOverAt: 0,
      cause: '',
    };
  }

  const state = freshState();

  function buildSky(seed) {
    const sky = makeSeededRandom(seed);
    state.stars = [];
    for (let i = 0; i < cfg.starCount; i++) {
      state.stars.push({
        x: sky.range(0, cfg.width),
        y: sky.range(0, cfg.height),
        depth: sky.range(0.25, 1),
        size: sky.range(0.6, 2.2),
        twinkle: sky.range(0, TAU),
      });
    }
    state.nebulae = [];
    const hues = ['168,85,247', '88,60,220', '236,72,153', '56,189,248'];
    for (let i = 0; i < cfg.nebulaBands; i++) {
      state.nebulae.push({
        x: sky.range(0, cfg.width),
        y: sky.range(0, cfg.height),
        rx: sky.range(260, 520),
        ry: sky.range(60, 130),
        color: hues[i % hues.length],
        drift: sky.range(-6, 6),
      });
    }
  }

  function reset(seed) {
    const keep = freshState();
    for (const key of Object.keys(keep)) state[key] = keep[key];
    buildSky(seed || 20261201);
    startWave(1, 1600);
  }

  function startWave(wave, bannerMs) {
    state.wave = wave;
    state.waveState = 'banner';
    state.bannerText = 'WAVE ' + wave;
    state.bannerSub = waveName(wave);
    state.bannerUntil = performance.now() + (bannerMs || cfg.bannerMs);
    state.spawnedThisWave = 0;
    state.spawnTimer = 0;
    state.shardTimer = 0;
    audio.waveStart();
  }

  function isEdgeShard(y) {
    // Shards glowing near the bright danger walls pay 3x.
    return y < cfg.wallThickness + 70 || y > cfg.height - cfg.wallThickness - 70;
  }

  function spawnShard() {
    const y = rng.range(cfg.wallThickness + 26, cfg.height - cfg.wallThickness - 26);
    const edge = isEdgeShard(y);
    state.shards.push({
      x: rng.range(70, cfg.width - 70),
      y,
      vx: rng.range(-cfg.shardDriftMax, -cfg.shardDriftMin) * (rng.chance(0.5) ? -1 : 1),
      vy: rng.range(-18, 18),
      radius: cfg.shardRadius,
      edge,
      pulse: rng.range(0, TAU),
      kind: 'shard',
    });
  }

  function spawnPowerup() {
    const kinds = ['shield', 'magnet', 'overdrive'];
    const kind = rng.pick(kinds);
    state.powerups.push({
      x: rng.range(90, cfg.width - 90),
      y: rng.range(cfg.wallThickness + 40, cfg.height - cfg.wallThickness - 40),
      vx: rng.range(-30, 30),
      vy: rng.range(-14, 14),
      radius: 15,
      kind,
      pulse: 0,
    });
  }

  function spawnEnemy() {
    const table = waveTable(state.wave);
    const roll = rng.next();
    let kind = 'grinder';
    if (roll > table.grinder + table.mine + table.spinner) kind = 'splitter';
    else if (roll > table.grinder + table.mine) kind = 'spinner';
    else if (roll > table.grinder) kind = 'mine';

    const fromLeft = rng.chance(0.5);
    const x = fromLeft ? -40 : cfg.width + 40;
    const y = rng.range(cfg.wallThickness + 50, cfg.height - cfg.wallThickness - 50);
    const speedScale = table.speed;
    const base = {
      x, y, kind,
      angle: rng.range(0, TAU),
      spin: rng.range(-1.6, 1.6),
      pulse: rng.range(0, TAU),
      born: performance.now(),
    };
    if (kind === 'grinder') {
      base.radius = cfg.grinderRadius;
      base.vx = (fromLeft ? 1 : -1) * rng.range(cfg.grinderSpeedMin, cfg.grinderSpeedMax) * speedScale;
      base.vy = rng.range(-40, 40);
    } else if (kind === 'mine') {
      base.radius = cfg.mineRadius;
      base.vx = (fromLeft ? 1 : -1) * rng.range(cfg.mineSpeedMin, cfg.mineSpeedMax) * speedScale;
      base.vy = rng.range(-16, 16);
    } else if (kind === 'spinner') {
      base.radius = cfg.spinnerRadius;
      base.vx = (fromLeft ? 1 : -1) * rng.range(cfg.spinnerSpeedMin, cfg.spinnerSpeedMax) * speedScale;
      base.vy = rng.range(-30, 30);
    } else {
      base.radius = cfg.splitterRadius;
      base.vx = (fromLeft ? 1 : -1) * rng.range(cfg.splitterSpeedMin, cfg.splitterSpeedMax) * speedScale;
      base.vy = rng.range(-24, 24);
    }
    state.enemies.push(base);
  }

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const a = rng.range(0, TAU);
      const s = rng.range(speed * 0.3, speed);
      state.particles.push({
        x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
        life: rng.range(0.35, 0.8), maxLife: 0.8,
        size: rng.range(1.5, 3.5), color,
      });
    }
  }

  function addFloat(x, y, text, color, size) {
    state.floats.push({ x, y, text, color: color || '#ffd166', size: size || 18, born: performance.now() });
  }

  function addScore(base, x, y, label) {
    let value = base * state.combo;
    if (performance.now() < state.overdriveUntil) value *= 2;
    state.score += value;
    addFloat(x, y, '+' + value + (label ? ' ' + label : ''), '#ffd166', 17);
    return value;
  }

  function growCombo() {
    state.comboProgress += 1;
    if (state.comboProgress >= cfg.comboStep && state.combo < cfg.comboMax) {
      state.combo += 1;
      state.comboProgress = 0;
      state.bestCombo = Math.max(state.bestCombo, state.combo);
      addFloat(state.ship.x, state.ship.y - 34, 'COMBO x' + state.combo, '#7ef0ff', 20);
    }
  }

  function collectShard(shard, index) {
    state.shards.splice(index, 1);
    state.shardsCollected += 1;
    const dashing = performance.now() < state.ship.dashUntil;
    const value = shard.edge ? cfg.shardEdgeValue : cfg.shardBaseValue;
    let gained = addScore(value, shard.x, shard.y - 14, shard.edge ? 'EDGE x3' : '');
    if (dashing) {
      state.score += cfg.dashShardBonus;
      addFloat(shard.x, shard.y + 16, '+' + cfg.dashShardBonus + ' DASH', '#ff9de2', 14);
    }
    burst(shard.x, shard.y, shard.edge ? '#ffb347' : '#7ef0ff', shard.edge ? 12 : 8, 130);
    audio.pickup(state.combo);
    growCombo();
    return gained;
  }

  function collectPowerup(powerup, index) {
    state.powerups.splice(index, 1);
    const now = performance.now();
    if (powerup.kind === 'shield') {
      state.shield = true;
      addFloat(powerup.x, powerup.y - 16, 'SHIELD UP', '#ffd166', 19);
    } else if (powerup.kind === 'magnet') {
      state.magnetUntil = now + cfg.magnetDurationMs;
      addFloat(powerup.x, powerup.y - 16, 'MAGNET 6s', '#ff9de2', 19);
    } else {
      state.overdriveUntil = now + cfg.overdriveDurationMs;
      addFloat(powerup.x, powerup.y - 16, 'OVERDRIVE 2x 8s', '#ffb347', 19);
    }
    burst(powerup.x, powerup.y, '#ffffff', 14, 160);
    audio.powerup();
  }

  function hurtShip(cause) {
    const now = performance.now();
    if (now < state.ship.invulnerableUntil) return false;
    if (state.shield) {
      state.shield = false;
      state.ship.invulnerableUntil = now + 900;
      burst(state.ship.x, state.ship.y, '#ffd166', 18, 200);
      addFloat(state.ship.x, state.ship.y - 30, 'SHIELD ABSORBED ' + cause, '#ffd166', 17);
      audio.damage();
      return true;
    }
    state.lives -= 1;
    state.cause = cause;
    state.combo = 1;
    state.comboProgress = 0;
    state.ship.invulnerableUntil = now + cfg.invulnerableMs;
    state.shakeUntil = now + cfg.shakeMs;
    state.shakePower = cfg.shakeStrength;
    state.flashUntil = now + 320;
    state.flashColor = '255,60,60';
    burst(state.ship.x, state.ship.y, '#ff5a5a', 26, 260);
    addFloat(state.ship.x, state.ship.y - 30, 'HULL BREACH — ' + cause, '#ff6b6b', 20);
    audio.damage();
    if (state.lives <= 0) {
      state.gameOverAt = now;
      audio.gameOver();
    }
    return true;
  }

  function splitSplitter(enemy, index) {
    state.enemies.splice(index, 1);
    burst(enemy.x, enemy.y, '#c084fc', 16, 200);
    for (let i = 0; i < cfg.splitCount; i++) {
      const a = rng.range(0, TAU);
      state.enemies.push({
        x: enemy.x, y: enemy.y, kind: 'smallgrinder',
        radius: cfg.smallGrinderRadius,
        vx: Math.cos(a) * cfg.smallGrinderSpeed,
        vy: Math.sin(a) * cfg.smallGrinderSpeed,
        angle: rng.range(0, TAU),
        spin: rng.range(-3, 3),
        pulse: 0,
        born: performance.now(),
      });
    }
    addFloat(enemy.x, enemy.y - 20, 'SPLIT!', '#c084fc', 16);
  }

  function update(dt, input, now) {
    const ship = state.ship;

    // --- wave banner timing ---
    if (state.waveState === 'banner') {
      if (now >= state.bannerUntil) {
        state.waveState = 'fighting';
        state.waveActiveAt = now;
      }
    }

    // --- ship steering ---
    const steer = input.steerVector(ship.x, ship.y);
    const strength = steer.strength !== undefined ? steer.strength : 1;
    ship.vx += steer.x * cfg.shipThrust * strength * dt;
    ship.vy += steer.y * cfg.shipThrust * strength * dt;
    const speed = Math.hypot(ship.vx, ship.vy);
    const maxSpeed = cfg.shipMaxSpeed * (now < ship.dashUntil ? 2.3 : 1);
    if (speed > maxSpeed) {
      ship.vx = (ship.vx / speed) * maxSpeed;
      ship.vy = (ship.vy / speed) * maxSpeed;
    }
    ship.vx *= Math.exp(-cfg.shipDrag * dt);
    ship.vy *= Math.exp(-cfg.shipDrag * dt);
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    if (speed > 40) ship.angle = Math.atan2(ship.vy, ship.vx);

    // Dash: short burst, 1.2 s cooldown, leaves a light trail.
    if (input.dashPressed() && now >= ship.dashReadyAt && state.waveState !== 'banner') {
      ship.dashUntil = now + cfg.dashTimeMs;
      ship.dashReadyAt = now + cfg.dashCooldownMs;
      audio.dash();
    }
    if (now < ship.dashUntil) {
      ship.dashTrail.push({ x: ship.x, y: ship.y, born: now });
    }
    ship.dashTrail = ship.dashTrail.filter((t) => now - t.born < 260);

    // --- rift walls: bright danger bands, cost a life on touch ---
    const top = cfg.wallThickness;
    const bottom = cfg.height - cfg.wallThickness;
    if (ship.y - cfg.shipRadius < top || ship.y + cfg.shipRadius > bottom) {
      if (now - state.lastWallHit > cfg.wallDamageCooldownMs) {
        state.lastWallHit = now;
        ship.y = Math.max(top + cfg.shipRadius + 2, Math.min(bottom - cfg.shipRadius - 2, ship.y));
        ship.vy *= -0.4;
        hurtShip('RIFT WALL');
      }
    }
    ship.x = Math.max(cfg.shipRadius, Math.min(cfg.width - cfg.shipRadius, ship.x));
    ship.y = Math.max(cfg.shipRadius, Math.min(cfg.height - cfg.shipRadius, ship.y));

    // --- spawning ---
    if (state.waveState === 'fighting') {
      const table = waveTable(state.wave);
      state.spawnTimer -= dt * 1000;
      if (state.spawnTimer <= 0 && state.spawnedThisWave < table.count) {
        spawnEnemy();
        state.spawnedThisWave += 1;
        state.spawnTimer = table.spawnMs * rng.range(0.75, 1.25);
      }
      state.shardTimer -= dt * 1000;
      if (state.shardTimer <= 0 && state.shards.length < cfg.shardMax) {
        if (rng.chance(cfg.powerupChance) && state.powerups.length < 2) spawnPowerup();
        else spawnShard();
        state.shardTimer = cfg.shardSpawnIntervalMs * rng.range(0.7, 1.3);
      }
      // Wave clear: everything spawned and everything gone.
      if (state.spawnedThisWave >= table.count && state.enemies.length === 0) {
        const bonus = cfg.waveClearBonusBase + cfg.waveClearBonusPerWave * state.wave;
        state.score += bonus;
        addFloat(cfg.width / 2, cfg.height / 2 - 40, 'WAVE CLEAR +' + bonus, '#ffd166', 26);
        audio.waveClear();
        state.waveState = 'clearing';
        startWave(state.wave + 1, cfg.bannerMs + 700);
      }
    }

    // --- shards drift and wrap ---
    for (let i = state.shards.length - 1; i >= 0; i--) {
      const s = state.shards[i];
      s.pulse += dt * 3;
      if (now < state.magnetUntil) {
        const dx = ship.x - s.x;
        const dy = ship.y - s.y;
        const d = Math.hypot(dx, dy);
        if (d < cfg.magnetRadius && d > 1) {
          s.x += (dx / d) * cfg.magnetPull * dt;
          s.y += (dy / d) * cfg.magnetPull * dt;
        }
      } else {
        s.x += s.vx * dt;
        s.y += s.vy * dt;
      }
      if (s.x < -20) s.x = cfg.width + 20;
      if (s.x > cfg.width + 20) s.x = -20;
      if (s.y < top + 14) { s.y = top + 14; s.vy = Math.abs(s.vy); }
      if (s.y > bottom - 14) { s.y = bottom - 14; s.vy = -Math.abs(s.vy); }
      const d = Math.hypot(s.x - ship.x, s.y - ship.y);
      if (d < s.radius + cfg.shipRadius + 4) collectShard(s, i);
    }

    // --- power-ups drift ---
    for (let i = state.powerups.length - 1; i >= 0; i--) {
      const p = state.powerups[i];
      p.pulse += dt * 3;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.x < 20 || p.x > cfg.width - 20) p.vx *= -1;
      if (p.y < top + 16 || p.y > bottom - 16) p.vy *= -1;
      const d = Math.hypot(p.x - ship.x, p.y - ship.y);
      if (d < p.radius + cfg.shipRadius + 4) collectPowerup(p, i);
    }

    // --- enemies move, spin, chase, split ---
    for (let i = state.enemies.length - 1; i >= 0; i--) {
      const e = state.enemies[i];
      e.angle += e.spin * dt;
      e.pulse += dt * 2.4;
      if (e.kind === 'spinner') {
        const dx = ship.x - e.x;
        const dy = ship.y - e.y;
        const d = Math.hypot(dx, dy);
        if (d > 1) {
          e.vx += (dx / d) * cfg.spinnerChase * dt;
          e.vy += (dy / d) * cfg.spinnerChase * dt;
        }
      }
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      if (e.y < top + e.radius) { e.y = top + e.radius; e.vy = Math.abs(e.vy); }
      if (e.y > bottom - e.radius) { e.y = bottom - e.radius; e.vy = -Math.abs(e.vy); }

      const offScreen = e.x < -70 || e.x > cfg.width + 70;
      if (offScreen) {
        if (e.kind === 'splitter') splitSplitter(e, i);
        else state.enemies.splice(i, 1);
        continue;
      }
      // Splitters break into small grinders when they hit a rift wall.
      if (e.kind === 'splitter' && (e.y <= top + e.radius + 1 || e.y >= bottom - e.radius - 1)) {
        splitSplitter(e, i);
        continue;
      }
      const d = Math.hypot(e.x - ship.x, e.y - ship.y);
      if (d < e.radius + cfg.shipRadius - 3) {
        const label = e.kind === 'smallgrinder' ? 'GRINDER SHARD'
          : e.kind === 'grinder' ? 'GRINDER'
          : e.kind === 'mine' ? 'VOID MINE'
          : e.kind === 'spinner' ? 'SPINNER' : 'SPLITTER';
        state.enemies.splice(i, 1);
        burst(e.x, e.y, '#ff5a5a', 14, 200);
        hurtShip(label);
      }
    }

    // --- particles and floating text age out ---
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.floats.length - 1; i >= 0; i--) {
      if (now - state.floats[i].born > cfg.floatTextLifeMs) state.floats.splice(i, 1);
    }
    // Nebula bands drift slowly.
    for (const n of state.nebulae) {
      n.x += n.drift * dt;
      if (n.x - n.rx > cfg.width) n.x = -n.rx;
      if (n.x + n.rx < 0) n.x = cfg.width + n.rx;
    }
  }

  return { state, reset, startWave, update, waveName, buildSky, isEdgeShard };
}
