// The Jade Apiary — the world: entities, spawning, waves, collisions,
// scoring, lives and power-ups. Rendering lives in render.js; this file
// only moves things and decides what happens when they meet.
function createApiaryWorld(cfg, rng, audio) {
  const TAU = Math.PI * 2;

  function waveTable(wave) {
    if (wave <= cfg.waves.length) return cfg.waves[wave - 1];
    return {
      wasp: 0.3, sporemine: 0.18, hornet: 0.2, crystal: 0.15, leech: 0.08, weaver: 0.09,
      spawnMs: cfg.waveBeyond.spawnMs,
      speed: cfg.waveBeyond.speed,
      count: cfg.waveBeyond.count + (wave - cfg.maxWave) * 2,
      boss: false,
    };
  }

  function waveName(wave) {
    const names = {
      1: 'FIRST LIGHT',
      2: 'SPORES IN THE DUSK',
      3: 'THE HORNETS WAKE',
      4: 'LEECH-MOTHS DRIFT IN',
      5: 'THE HIVE QUEEN',
      6: 'THORNS THICKEN',
      7: 'WEAVERS AT WORK',
      8: 'THE SWARM GATHERS',
      9: 'DUSK DEEPENS',
      10: 'THE HIVE QUEEN RETURNS',
      11: 'THE LAST HEDGE',
      12: 'THE HIVE QUEEN — FINAL',
    };
    return names[wave] || 'THE APIARY ENDURES';
  }

  function freshState() {
    return {
      score: 0,
      lives: cfg.startLives,
      wave: 1,
      pollenCollected: 0, // golden pollen gathered
      bestCombo: 1,
      combo: 1,
      comboProgress: 0,
      kills: 0,
      ship: {
        x: cfg.width / 2, y: cfg.height / 2, vx: 0, vy: 0,
        angle: -Math.PI / 2, invulnerableUntil: 0, dashUntil: 0,
        dashReadyAt: 0, dashTrail: [],
      },
      pollen: [],
      enemies: [],
      powerups: [],
      particles: [],
      floats: [], // floating score / event text
      stars: [], // drifting pollen motes
      nebulae: [], // soft gold-green glows
      boss: null, // the Hive Queen, when present
      bossSpawned: false,
      shakeUntil: 0,
      shakePower: 0,
      flashUntil: 0,
      flashColor: '255,60,60',
      waveState: 'banner', // banner | fighting | clearing
      bannerUntil: 0,
      bannerText: '',
      bannerSub: '',
      spawnTimer: 0,
      pollenTimer: 0,
      spawnedThisWave: 0,
      waveActiveAt: 0,
      overdriveUntil: 0, // sunburst 2x score
      magnetUntil: 0, // scent-lure
      slowUntil: 0, // time dilation: enemies at half speed
      shield: false, // guard-petal
      lastWallHit: 0,
      gameOverAt: 0,
      victoryAt: 0,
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
    const hues = ['212,175,55', '120,200,90', '255,220,120', '80,180,120'];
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
    state.bannerText = 'WAVE ' + wave + ' / ' + cfg.maxWave;
    state.bannerSub = waveName(wave);
    state.bannerUntil = performance.now() + (bannerMs || cfg.bannerMs);
    state.spawnedThisWave = 0;
    state.spawnTimer = 0;
    state.pollenTimer = 0;
    state.boss = null;
    state.bossSpawned = false;
    audio.waveStart();
  }

  function isHedgePollen(y) {
    // Pollen glowing near the thorn hedges pays 3x.
    return y < cfg.wallThickness + 70 || y > cfg.height - cfg.wallThickness - 70;
  }

  function spawnPollen() {
    const y = rng.range(cfg.wallThickness + 26, cfg.height - cfg.wallThickness - 26);
    const edge = isHedgePollen(y);
    state.pollen.push({
      x: rng.range(70, cfg.width - 70),
      y,
      vx: rng.range(-cfg.pollenDriftMax, -cfg.pollenDriftMin) * (rng.chance(0.5) ? -1 : 1),
      vy: rng.range(-18, 18),
      radius: cfg.pollenRadius,
      edge,
      pulse: rng.range(0, TAU),
      kind: 'pollen',
    });
  }

  function wakeThornWasp() {
    // THE REVERSAL HOOK: the safe middle feeds the swarm — a middle-band
    // pollen pickup can wake a thorn-wasp at a screen edge.
    const fromLeft = rng.chance(0.5);
    const y = rng.range(cfg.wallThickness + 50, cfg.height - cfg.wallThickness - 50);
    state.enemies.push({
      x: fromLeft ? -40 : cfg.width + 40,
      y, kind: 'wasp',
      radius: cfg.grinderRadius,
      vx: (fromLeft ? 1 : -1) * rng.range(cfg.grinderSpeedMin, cfg.grinderSpeedMax),
      vy: rng.range(-40, 40),
      angle: rng.range(0, TAU),
      spin: rng.range(-1.6, 1.6),
      pulse: rng.range(0, TAU),
      born: performance.now(),
    });
    addFloat(cfg.width / 2, cfg.height / 2 - 90, 'A WASP WAKES!', '#ff8a5a', 20);
    audio.damage();
  }

  function spawnPowerup() {
    const kinds = ['guardpetal', 'scentlure', 'sunburst', 'nova', 'slow'];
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
    let kind = 'wasp';
    const cWasp = table.wasp;
    const cMine = cWasp + table.sporemine;
    const cHornet = cMine + table.hornet;
    const cCrystal = cHornet + table.crystal;
    const cLeech = cCrystal + table.leech;
    if (roll > cLeech) kind = 'weaver';
    else if (roll > cCrystal) kind = 'leech';
    else if (roll > cHornet) kind = 'crystal';
    else if (roll > cMine) kind = 'hornet';
    else if (roll > cWasp) kind = 'sporemine';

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
    if (kind === 'wasp') {
      base.radius = cfg.grinderRadius;
      base.vx = (fromLeft ? 1 : -1) * rng.range(cfg.grinderSpeedMin, cfg.grinderSpeedMax) * speedScale;
      base.vy = rng.range(-40, 40);
    } else if (kind === 'sporemine') {
      base.radius = cfg.mineRadius;
      base.vx = (fromLeft ? 1 : -1) * rng.range(cfg.mineSpeedMin, cfg.mineSpeedMax) * speedScale;
      base.vy = rng.range(-16, 16);
    } else if (kind === 'hornet') {
      base.radius = cfg.spinnerRadius;
      base.vx = (fromLeft ? 1 : -1) * rng.range(cfg.spinnerSpeedMin, cfg.spinnerSpeedMax) * speedScale;
      base.vy = rng.range(-30, 30);
    } else if (kind === 'crystal') {
      base.radius = cfg.splitterRadius;
      base.vx = (fromLeft ? 1 : -1) * rng.range(cfg.splitterSpeedMin, cfg.splitterSpeedMax) * speedScale;
      base.vy = rng.range(-24, 24);
    } else if (kind === 'leech') {
      base.radius = cfg.leechRadius;
      base.vx = (fromLeft ? 1 : -1) * rng.range(cfg.leechSpeedMin, cfg.leechSpeedMax) * speedScale;
      base.vy = rng.range(-24, 24);
      base.layTimer = 0;
    } else { // weaver
      base.radius = cfg.weaverRadius;
      base.vx = (fromLeft ? 1 : -1) * rng.range(cfg.weaverSpeedMin, cfg.weaverSpeedMax) * speedScale;
      base.vy = rng.range(-18, 18);
      base.layTimer = cfg.weaverLayIntervalMs;
      base.minesLaid = 0;
    }
    state.enemies.push(base);
  }

  function spawnQueen() {
    state.boss = {
      x: cfg.width / 2,
      y: cfg.wallThickness + 120,
      vx: 0, vy: 0,
      radius: cfg.queenRadius,
      hp: cfg.queenHp,
      maxHp: cfg.queenHp,
      angle: 0,
      spin: 0.5,
      pulse: 0,
      sweepAt: performance.now() + cfg.queenSweepIntervalMs,
      hitUntil: 0,
      born: performance.now(),
    };
    state.bossSpawned = true;
    addFloat(cfg.width / 2, cfg.height / 2 - 60, 'THE HIVE QUEEN!', '#ff5a7a', 30);
    audio.waveStart();
  }

  function queenSweep() {
    const q = state.boss;
    if (!q) return;
    for (let i = 0; i < cfg.queenSweepCount; i++) {
      const a = (i / cfg.queenSweepCount) * TAU;
      state.enemies.push({
        x: q.x, y: q.y, kind: 'wasp',
        radius: cfg.smallGrinderRadius,
        vx: Math.cos(a) * cfg.smallGrinderSpeed,
        vy: Math.sin(a) * cfg.smallGrinderSpeed,
        angle: rng.range(0, TAU),
        spin: rng.range(-3, 3),
        pulse: 0,
        born: performance.now(),
      });
    }
    addFloat(q.x, q.y - q.radius - 16, 'QUEEN SWEEP!', '#ff8a5a', 18);
    q.sweepAt = performance.now() + cfg.queenSweepIntervalMs;
    audio.damage();
  }

  function defeatQueen() {
    const q = state.boss;
    burst(q.x, q.y, '#ffd166', 40, 320);
    burst(q.x, q.y, '#ff5a7a', 30, 260);
    state.score += cfg.queenBonus;
    addFloat(cfg.width / 2, cfg.height / 2 - 40, 'QUEEN FELLED +' + cfg.queenBonus, '#ffd166', 28);
    state.boss = null;
    audio.waveClear();
    if (state.wave >= cfg.maxWave) {
      // Final boss down: the apiary is safe — victory.
      state.victoryAt = performance.now();
      state.waveState = 'clearing';
    } else {
      state.waveState = 'clearing';
      startWave(state.wave + 1, cfg.bannerMs + 700);
    }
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
      addFloat(state.ship.x, state.ship.y - 34, 'COMBO x' + state.combo, '#ffe9a8', 20);
    }
  }

  function collectPollen(pollen, index) {
    state.pollen.splice(index, 1);
    state.pollenCollected += 1;
    const dashing = performance.now() < state.ship.dashUntil;
    const value = pollen.edge ? cfg.pollenHedgeValue : cfg.pollenBaseValue;
    addScore(value, pollen.x, pollen.y - 14, pollen.edge ? 'HEDGE x3' : '');
    if (dashing) {
      state.score += cfg.dashPollenBonus;
      addFloat(pollen.x, pollen.y + 16, '+' + cfg.dashPollenBonus + ' DASH', '#ff9de2', 14);
    }
    burst(pollen.x, pollen.y, pollen.edge ? '#ffb347' : '#ffd166', pollen.edge ? 12 : 8, 130);
    audio.pickup(state.combo);
    growCombo();
    // The safe middle feeds the swarm: a middle-band pickup may wake a wasp.
    if (!pollen.edge && rng.chance(cfg.middlePollenWakeChance)) wakeThornWasp();
  }

  function collectPowerup(powerup, index) {
    state.powerups.splice(index, 1);
    const now = performance.now();
    if (powerup.kind === 'guardpetal') {
      state.shield = true;
      addFloat(powerup.x, powerup.y - 16, 'GUARD-PETAL UP', '#ffd166', 19);
    } else if (powerup.kind === 'scentlure') {
      state.magnetUntil = now + cfg.magnetDurationMs;
      addFloat(powerup.x, powerup.y - 16, 'SCENT-LURE 6s', '#ff9de2', 19);
    } else if (powerup.kind === 'sunburst') {
      state.overdriveUntil = now + cfg.overdriveDurationMs;
      addFloat(powerup.x, powerup.y - 16, 'SUNBURST 2x 8s', '#ffb347', 19);
    } else if (powerup.kind === 'nova') {
      // Nova: a flash that clears every enemy on screen.
      const cleared = state.enemies.length;
      for (const e of state.enemies) burst(e.x, e.y, '#ffffff', 8, 180);
      state.enemies.length = 0;
      state.kills += cleared;
      state.score += cleared * 10;
      state.flashUntil = now + 320;
      state.flashColor = '255,240,180';
      addFloat(powerup.x, powerup.y - 16, 'NOVA! ' + cleared + ' CLEARED', '#ffffff', 20);
    } else { // slow
      state.slowUntil = now + cfg.slowDurationMs;
      addFloat(powerup.x, powerup.y - 16, 'SLOW 5s', '#9ecfff', 19);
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
      addFloat(state.ship.x, state.ship.y - 30, 'GUARD-PETAL ABSORBED ' + cause, '#ffd166', 17);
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

  function drainCombo(cause) {
    // A leech-moth touch drains the combo to x1 — it never costs a life.
    const now = performance.now();
    if (now < state.ship.invulnerableUntil) return false;
    state.combo = 1;
    state.comboProgress = 0;
    state.ship.invulnerableUntil = now + 900;
    burst(state.ship.x, state.ship.y, '#b388ff', 16, 180);
    addFloat(state.ship.x, state.ship.y - 30, 'COMBO DRAINED — ' + cause, '#b388ff', 17);
    audio.damage();
    return true;
  }

  function splitCrystal(enemy, index) {
    state.enemies.splice(index, 1);
    burst(enemy.x, enemy.y, '#ffd166', 16, 200);
    for (let i = 0; i < cfg.splitCount; i++) {
      const a = rng.range(0, TAU);
      state.enemies.push({
        x: enemy.x, y: enemy.y, kind: 'smallwasp',
        radius: cfg.smallGrinderRadius,
        vx: Math.cos(a) * cfg.smallGrinderSpeed,
        vy: Math.sin(a) * cfg.smallGrinderSpeed,
        angle: rng.range(0, TAU),
        spin: rng.range(-3, 3),
        pulse: 0,
        born: performance.now(),
      });
    }
    addFloat(enemy.x, enemy.y - 20, 'SPLIT!', '#ffd166', 16);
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

    // --- firefly steering ---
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

    // --- thorn hedges: deep-green danger bands, cost a life on touch ---
    const top = cfg.wallThickness;
    const bottom = cfg.height - cfg.wallThickness;
    if (ship.y - cfg.shipRadius < top || ship.y + cfg.shipRadius > bottom) {
      if (now - state.lastWallHit > cfg.wallDamageCooldownMs) {
        state.lastWallHit = now;
        ship.y = Math.max(top + cfg.shipRadius + 2, Math.min(bottom - cfg.shipRadius - 2, ship.y));
        ship.vy *= -0.4;
        hurtShip('THORN HEDGE');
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
      state.pollenTimer -= dt * 1000;
      if (state.pollenTimer <= 0 && state.pollen.length < cfg.pollenMax) {
        if (rng.chance(cfg.powerupChance) && state.powerups.length < 2) spawnPowerup();
        else spawnPollen();
        state.pollenTimer = cfg.pollenSpawnIntervalMs * rng.range(0.7, 1.3);
      }
      // Wave clear: everything spawned and everything gone.
      if (state.spawnedThisWave >= table.count && state.enemies.length === 0 && !state.boss) {
        if (table.boss && !state.bossSpawned) {
          spawnQueen();
        } else if (!table.boss) {
          const bonus = cfg.waveClearBonusBase + cfg.waveClearBonusPerWave * state.wave;
          state.score += bonus;
          addFloat(cfg.width / 2, cfg.height / 2 - 40, 'WAVE CLEAR +' + bonus, '#ffd166', 26);
          audio.waveClear();
          state.waveState = 'clearing';
          startWave(state.wave + 1, cfg.bannerMs + 700);
        }
      }
    }

    // --- pollen drifts and wraps ---
    for (let i = state.pollen.length - 1; i >= 0; i--) {
      const s = state.pollen[i];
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
      if (d < s.radius + cfg.shipRadius + 4) collectPollen(s, i);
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

    // --- the Hive Queen: slow drift toward the firefly, telegraphed sweeps,
    // 5 dash hits to defeat ---
    const slowFactor = now < state.slowUntil ? 0.5 : 1;
    const q = state.boss;
    if (q) {
      q.angle += q.spin * dt;
      q.pulse += dt * 2.4;
      const dx = ship.x - q.x;
      const dy = ship.y - q.y;
      const d = Math.hypot(dx, dy);
      if (d > 1) {
        q.vx += (dx / d) * cfg.queenDrift * dt * slowFactor;
        q.vy += (dy / d) * cfg.queenDrift * dt * slowFactor;
      }
      const qSpeed = Math.hypot(q.vx, q.vy);
      if (qSpeed > 90) { q.vx = (q.vx / qSpeed) * 90; q.vy = (q.vy / qSpeed) * 90; }
      q.x += q.vx * dt * slowFactor;
      q.y += q.vy * dt * slowFactor;
      if (q.y < top + q.radius) { q.y = top + q.radius; q.vy = Math.abs(q.vy); }
      if (q.y > bottom - q.radius) { q.y = bottom - q.radius; q.vy = -Math.abs(q.vy); }
      if (q.x < q.radius) { q.x = q.radius; q.vx = Math.abs(q.vx); }
      if (q.x > cfg.width - q.radius) { q.x = cfg.width - q.radius; q.vx = -Math.abs(q.vx); }
      if (now >= q.sweepAt) queenSweep();
      // Dashing through the Queen damages it.
      const dashing = now < ship.dashUntil;
      if (dashing && now >= q.hitUntil && d < q.radius + cfg.shipRadius) {
        q.hp -= 1;
        q.hitUntil = now + cfg.queenHitCooldownMs;
        q.vx = (dx / d) * -140;
        q.vy = (dy / d) * -140;
        burst(ship.x, ship.y, '#ffd166', 18, 220);
        addFloat(q.x, q.y - q.radius - 34, 'QUEEN HIT ' + (cfg.queenHp - q.hp) + '/' + cfg.queenHp, '#ffd166', 18);
        audio.powerup();
        if (q.hp <= 0) defeatQueen();
      } else if (!dashing && d < q.radius + cfg.shipRadius - 6) {
        // Brushing the Queen without a dash hurts like any other enemy.
        hurtShip('HIVE QUEEN');
      }
    }

    // --- enemies move, spin, chase, split, weave ---
    for (let i = state.enemies.length - 1; i >= 0; i--) {
      const e = state.enemies[i];
      e.angle += e.spin * dt * slowFactor;
      e.pulse += dt * 2.4;
      if (e.kind === 'hornet' || e.kind === 'leech') {
        const chase = e.kind === 'hornet' ? cfg.spinnerChase : cfg.leechChase;
        const dx = ship.x - e.x;
        const dy = ship.y - e.y;
        const d = Math.hypot(dx, dy);
        if (d > 1) {
          e.vx += (dx / d) * chase * dt * slowFactor;
          e.vy += (dy / d) * chase * dt * slowFactor;
        }
      }
      if (e.kind === 'weaver') {
        e.layTimer -= dt * 1000 * slowFactor;
        if (e.layTimer <= 0 && e.minesLaid < cfg.weaverMaxMines) {
          state.enemies.push({
            x: e.x, y: e.y, kind: 'sporemine',
            radius: cfg.weaverMineRadius,
            vx: rng.range(-14, 14), vy: rng.range(-10, 10),
            angle: 0, spin: 0, pulse: rng.range(0, TAU),
            born: performance.now(),
          });
          e.minesLaid += 1;
          e.layTimer = cfg.weaverLayIntervalMs;
          burst(e.x, e.y, '#c084fc', 5, 60);
        }
      }
      e.x += e.vx * dt * slowFactor;
      e.y += e.vy * dt * slowFactor;
      if (e.y < top + e.radius) { e.y = top + e.radius; e.vy = Math.abs(e.vy); }
      if (e.y > bottom - e.radius) { e.y = bottom - e.radius; e.vy = -Math.abs(e.vy); }

      const offScreen = e.x < -70 || e.x > cfg.width + 70;
      if (offScreen) {
        if (e.kind === 'crystal') splitCrystal(e, i);
        else state.enemies.splice(i, 1);
        continue;
      }
      // Hive-crystals break into small wasps when they hit a thorn hedge.
      if (e.kind === 'crystal' && (e.y <= top + e.radius + 1 || e.y >= bottom - e.radius - 1)) {
        splitCrystal(e, i);
        continue;
      }
      const d = Math.hypot(e.x - ship.x, e.y - ship.y);
      if (d < e.radius + cfg.shipRadius - 3) {
        if (e.kind === 'leech') {
          // Leech-moths never cost a life — they drain the combo instead.
          state.enemies.splice(i, 1);
          burst(e.x, e.y, '#b388ff', 14, 200);
          drainCombo('LEECH-MOTH');
          continue;
        }
        const label = e.kind === 'smallwasp' ? 'WASP SHARD'
          : e.kind === 'wasp' ? 'THORN-WASP'
          : e.kind === 'sporemine' ? 'SPORE-MINE'
          : e.kind === 'hornet' ? 'HORNET'
          : e.kind === 'weaver' ? 'SPORE-WEAVER' : 'HIVE-CRYSTAL';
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
    // Gold-green glows drift slowly.
    for (const n of state.nebulae) {
      n.x += n.drift * dt;
      if (n.x - n.rx > cfg.width) n.x = -n.rx;
      if (n.x + n.rx < 0) n.x = cfg.width + n.rx;
    }
  }

  return { state, reset, startWave, update, waveName, buildSky, isHedgePollen, spawnQueen };
}
