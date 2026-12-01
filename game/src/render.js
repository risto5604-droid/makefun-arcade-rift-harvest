// Rift Harvest — all canvas drawing: background, entities, particles, HUD
// and the title / wave-banner / game-over overlays. Nothing here moves the
// game; world.js owns the simulation.
function createRiftRenderer(cfg) {
  const TAU = Math.PI * 2;

  function drawBackground(ctx, state, now) {
    // Deep indigo rift.
    const bg = ctx.createLinearGradient(0, 0, 0, cfg.height);
    bg.addColorStop(0, '#12082e');
    bg.addColorStop(0.5, '#0a0524');
    bg.addColorStop(1, '#160a33');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, cfg.width, cfg.height);

    // Slow violet nebula bands.
    for (const n of state.nebulae) {
      const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.rx);
      g.addColorStop(0, 'rgba(' + n.color + ',0.16)');
      g.addColorStop(1, 'rgba(' + n.color + ',0)');
      ctx.fillStyle = g;
      ctx.save();
      ctx.translate(n.x, n.y);
      ctx.scale(1, n.ry / n.rx);
      ctx.translate(-n.x, -n.y);
      ctx.fillRect(n.x - n.rx, n.y - n.rx, n.rx * 2, n.rx * 2);
      ctx.restore();
    }

    // Parallax starfield.
    for (const s of state.stars) {
      const tw = 0.45 + 0.55 * Math.abs(Math.sin(now / 900 + s.twinkle));
      ctx.globalAlpha = tw * s.depth;
      ctx.fillStyle = '#dfe8ff';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // The bright danger walls, top and bottom, with a hot inner edge.
    drawWall(ctx, 0);
    drawWall(ctx, cfg.height - cfg.wallThickness);
  }

  function drawWall(ctx, y) {
    const g = ctx.createLinearGradient(0, y, 0, y + cfg.wallThickness);
    g.addColorStop(0, '#ff2e63');
    g.addColorStop(0.45, '#a4133c');
    g.addColorStop(1, '#4a0e2e');
    ctx.fillStyle = g;
    ctx.fillRect(0, y, cfg.width, cfg.wallThickness);
    // Hot inner edge line + warning chevrons.
    ctx.fillStyle = 'rgba(255,214,102,0.9)';
    ctx.fillRect(0, y === 0 ? cfg.wallThickness - 4 : y, cfg.width, 4);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    for (let x = 10; x < cfg.width; x += 46) {
      ctx.beginPath();
      ctx.moveTo(x, y + 12);
      ctx.lineTo(x + 12, y + cfg.wallThickness / 2);
      ctx.lineTo(x, y + cfg.wallThickness - 12);
      ctx.lineTo(x + 5, y + cfg.wallThickness - 12);
      ctx.lineTo(x + 17, y + cfg.wallThickness / 2);
      ctx.lineTo(x + 5, y + 12);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawShip(ctx, state, now) {
    const ship = state.ship;
    const blink = now < ship.invulnerableUntil && Math.floor(now / 110) % 2 === 0;
    if (blink) return; // invulnerability blink

    // Dash light trail.
    for (const t of ship.dashTrail) {
      const age = (now - t.born) / 260;
      ctx.globalAlpha = (1 - age) * 0.5;
      ctx.fillStyle = '#7ef0ff';
      ctx.beginPath();
      ctx.arc(t.x, t.y, 10 * (1 - age) + 3, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.rotate(ship.angle);

    // Warm lantern glow.
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 46);
    const overdrive = now < state.overdriveUntil;
    glow.addColorStop(0, overdrive ? 'rgba(255,214,102,0.55)' : 'rgba(255,190,80,0.35)');
    glow.addColorStop(1, 'rgba(255,190,80,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 46, 0, TAU);
    ctx.fill();

    // Hull: a small amber skiff with a cyan canopy.
    ctx.fillStyle = '#ffb347';
    ctx.strokeStyle = '#7a4a00';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-12, -11);
    ctx.lineTo(-7, 0);
    ctx.lineTo(-12, 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7ef0ff';
    ctx.beginPath();
    ctx.arc(4, 0, 6, 0, TAU);
    ctx.fill();
    // Engine flame when thrusting.
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 60) {
      const flick = 8 + Math.random() * 6;
      ctx.fillStyle = '#ff9d00';
      ctx.beginPath();
      ctx.moveTo(-12, -5);
      ctx.lineTo(-12 - flick, 0);
      ctx.lineTo(-12, 5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Golden shield ring.
    if (state.shield) {
      ctx.strokeStyle = 'rgba(255,209,102,0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ship.x, ship.y, cfg.shipRadius + 9 + Math.sin(now / 200) * 2, 0, TAU);
      ctx.stroke();
    }
    // Magnet ring while active.
    if (now < state.magnetUntil) {
      ctx.strokeStyle = 'rgba(255,157,226,0.55)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.arc(ship.x, ship.y, cfg.magnetRadius * 0.55, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    // Dash cooldown bar near the ship.
    const readyIn = Math.max(0, ship.dashReadyAt - now);
    const frac = 1 - readyIn / cfg.dashCooldownMs;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(ship.x - 22, ship.y + 26, 44, 6);
    ctx.fillStyle = frac >= 1 ? '#7ef0ff' : '#3d7ea6';
    ctx.fillRect(ship.x - 22, ship.y + 26, 44 * frac, 6);
    ctx.fillStyle = '#cfe9ff';
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DASH', ship.x, ship.y + 42);
  }

  function drawShard(ctx, shard) {
    const pulse = 1 + Math.sin(shard.pulse) * 0.18;
    const r = shard.radius * pulse;
    const glow = ctx.createRadialGradient(shard.x, shard.y, 1, shard.x, shard.y, r * 3);
    const color = shard.edge ? '255,179,71' : '126,240,255';
    glow.addColorStop(0, 'rgba(' + color + ',0.55)');
    glow.addColorStop(1, 'rgba(' + color + ',0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(shard.x, shard.y, r * 3, 0, TAU);
    ctx.fill();
    // Diamond lumen shard.
    ctx.save();
    ctx.translate(shard.x, shard.y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = shard.edge ? '#ffb347' : '#a5f3ff';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    const s = r * 0.85;
    ctx.fillRect(-s / 2, -s / 2, s, s);
    ctx.strokeRect(-s / 2, -s / 2, s, s);
    ctx.restore();
    if (shard.edge) {
      ctx.fillStyle = '#fff3d6';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('x3', shard.x, shard.y - r - 6);
    }
  }

  function drawPowerup(ctx, p) {
    const pulse = 1 + Math.sin(p.pulse) * 0.15;
    const colors = { shield: '#ffd166', magnet: '#ff9de2', overdrive: '#ffb347' };
    const glyphs = { shield: 'S', magnet: 'M', overdrive: '2x' };
    const color = colors[p.kind];
    const glow = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, 34);
    glow.addColorStop(0, color);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 34, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#0b0620';
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 15 * pulse, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(glyphs[p.kind], p.x, p.y + 1);
    ctx.textBaseline = 'alphabetic';
  }

  function drawEnemy(ctx, e, now) {
    ctx.save();
    ctx.translate(e.x, e.y);
    if (e.kind === 'grinder' || e.kind === 'smallgrinder') {
      // Red angular rock, rotating.
      ctx.rotate(e.angle);
      ctx.fillStyle = '#e63946';
      ctx.strokeStyle = '#ff8a8a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      const spikes = 7;
      for (let i = 0; i < spikes; i++) {
        const a = (i / spikes) * TAU;
        const r = e.radius * (i % 2 === 0 ? 1 : 0.72);
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#7a1010';
      ctx.beginPath();
      ctx.arc(0, 0, e.radius * 0.32, 0, TAU);
      ctx.fill();
    } else if (e.kind === 'mine') {
      // Slow blinking void mine.
      const blink = 0.55 + 0.45 * Math.sin(e.pulse * 2.2);
      ctx.globalAlpha = blink;
      ctx.fillStyle = '#ff2e63';
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#ffd166';
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        ctx.moveTo(Math.cos(a) * e.radius, Math.sin(a) * e.radius);
        ctx.lineTo(Math.cos(a) * (e.radius + 7), Math.sin(a) * (e.radius + 7));
      }
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (e.kind === 'spinner') {
      // Spiked orb that pulses and drifts toward the player.
      const pulse = 1 + Math.sin(e.pulse * 3) * 0.14;
      ctx.rotate(e.angle);
      ctx.fillStyle = '#c026d3';
      ctx.strokeStyle = '#f0abfc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU;
        const r = e.radius * pulse * (i % 2 === 0 ? 1.25 : 0.8);
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fdf4ff';
      ctx.beginPath();
      ctx.arc(0, 0, e.radius * 0.3, 0, TAU);
      ctx.fill();
    } else if (e.kind === 'splitter') {
      // Large crystal that breaks into small grinders on a wall hit.
      ctx.rotate(e.angle * 0.4);
      ctx.fillStyle = '#8b5cf6';
      ctx.strokeStyle = '#ddd6fe';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, -e.radius);
      ctx.lineTo(e.radius * 0.8, -e.radius * 0.25);
      ctx.lineTo(e.radius * 0.55, e.radius * 0.8);
      ctx.lineTo(-e.radius * 0.55, e.radius * 0.8);
      ctx.lineTo(-e.radius * 0.8, -e.radius * 0.25);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath();
      ctx.moveTo(0, -e.radius * 0.7);
      ctx.lineTo(e.radius * 0.35, 0);
      ctx.lineTo(0, e.radius * 0.7);
      ctx.lineTo(-e.radius * 0.35, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawHud(ctx, state, now) {
    // Score, top centre, large — just below the top danger wall so it
    // never sits on the red band.
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(String(state.score).padStart(6, '0'), cfg.width / 2, cfg.wallThickness + 36);
    // Combo multiplier beneath the score.
    ctx.font = 'bold 16px sans-serif';
    ctx.fillStyle = state.combo > 1 ? '#7ef0ff' : '#9aa7c7';
    ctx.fillText('COMBO x' + state.combo + (now < state.overdriveUntil ? '  ·  OVERDRIVE 2x' : ''), cfg.width / 2, cfg.wallThickness + 60);
    if (now < state.magnetUntil) {
      ctx.fillStyle = '#ff9de2';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText('MAGNET ' + Math.ceil((state.magnetUntil - now) / 1000) + 's', cfg.width / 2, cfg.wallThickness + 80);
    }

    // Hull hearts, top left. (Drawn inside the wall band would clash, so
    // hearts sit just below the top wall.)
    ctx.textAlign = 'left';
    for (let i = 0; i < cfg.startLives; i++) {
      const x = 26 + i * 34;
      const y = cfg.wallThickness + 22;
      const alive = i < state.lives;
      ctx.fillStyle = alive ? '#ff4d6d' : 'rgba(255,77,109,0.22)';
      ctx.strokeStyle = alive ? '#ffd166' : 'rgba(255,209,102,0.3)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y + 7);
      ctx.bezierCurveTo(x - 11, y - 3, x - 6, y - 12, x, y - 4);
      ctx.bezierCurveTo(x + 6, y - 12, x + 11, y - 3, x, y + 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#cfe9ff';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('HULL', 26, cfg.wallThickness + 44);

    // Wave number, top right.
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('WAVE ' + state.wave, cfg.width - 26, cfg.wallThickness + 30);
    ctx.fillStyle = '#9aa7c7';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('SHARDS ' + state.shardsCollected, cfg.width - 26, cfg.wallThickness + 58);

    // Controls hint, just above the bottom danger wall, faint.
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(207,233,255,0.55)';
    ctx.font = '12px sans-serif';
    ctx.fillText('WASD / arrows or mouse to fly  ·  SPACE / click to dash  ·  M mute', cfg.width / 2, cfg.height - cfg.wallThickness - 10);
  }

  function drawParticles(ctx, state) {
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawFloats(ctx, state, now) {
    ctx.textAlign = 'center';
    for (const f of state.floats) {
      const age = (now - f.born) / 1100;
      ctx.globalAlpha = Math.max(0, 1 - age);
      ctx.fillStyle = f.color;
      ctx.font = 'bold ' + f.size + 'px sans-serif';
      ctx.fillText(f.text, f.x, f.y - age * 34);
    }
    ctx.globalAlpha = 1;
  }

  function drawBanner(ctx, state) {
    ctx.fillStyle = 'rgba(6,2,20,0.55)';
    ctx.fillRect(0, cfg.height / 2 - 90, cfg.width, 180);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 54px sans-serif';
    ctx.fillText(state.bannerText, cfg.width / 2, cfg.height / 2 - 8);
    ctx.fillStyle = '#e9d5ff';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(state.bannerSub, cfg.width / 2, cfg.height / 2 + 36);
  }

  function drawTitle(ctx, state) {
    ctx.fillStyle = 'rgba(6,2,20,0.72)';
    ctx.fillRect(0, 0, cfg.width, cfg.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 84px sans-serif';
    ctx.fillText('RIFT HARVEST', cfg.width / 2, 210);
    ctx.fillStyle = '#7ef0ff';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('A salvage-skiff arcade run through the dark rift', cfg.width / 2, 258);
    ctx.fillStyle = '#e9d5ff';
    ctx.font = '18px sans-serif';
    ctx.fillText('Collect lumen shards. Edge shards pay 3x — the walls bite.', cfg.width / 2, 320);
    ctx.fillText('Dodge grinders, mines, spinners and splitters. Chain pickups for a x5 combo.', cfg.width / 2, 348);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('WASD / arrows or mouse to fly  ·  SPACE or click to dash', cfg.width / 2, 420);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 28px sans-serif';
    const pulse = 0.7 + 0.3 * Math.sin(performance.now() / 300);
    ctx.globalAlpha = pulse;
    ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', cfg.width / 2, 500);
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(207,233,255,0.6)';
    ctx.font = '14px sans-serif';
    ctx.fillText('3 hull hearts  ·  shield, magnet and overdrive power-ups  ·  M mutes', cfg.width / 2, 556);
  }

  function drawGameOver(ctx, state) {
    ctx.fillStyle = 'rgba(10,2,16,0.82)';
    ctx.fillRect(0, 0, cfg.width, cfg.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff6b6b';
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText('GAME OVER', cfg.width / 2, 190);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('FINAL SCORE', cfg.width / 2, 268);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 72px sans-serif';
    ctx.fillText(String(state.score).padStart(6, '0'), cfg.width / 2, 348);
    ctx.fillStyle = '#e9d5ff';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(
      'Wave reached ' + state.wave + '   ·   Shards ' + state.shardsCollected +
      '   ·   Best combo x' + state.bestCombo,
      cfg.width / 2, 412,
    );
    if (state.cause) {
      ctx.fillStyle = '#ff9d9d';
      ctx.font = '18px sans-serif';
      ctx.fillText('Last breach: ' + state.cause, cfg.width / 2, 452);
    }
    const pulse = 0.7 + 0.3 * Math.sin(performance.now() / 300);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('PRESS R TO RESTART', cfg.width / 2, 530);
    ctx.globalAlpha = 1;
  }

  function render(ctx, state, mode, now) {
    ctx.save();
    // Screen shake while the shake window runs.
    if (now < state.shakeUntil) {
      const k = state.shakePower * ((state.shakeUntil - now) / cfg.shakeMs);
      ctx.translate((Math.random() - 0.5) * k * 2, (Math.random() - 0.5) * k * 2);
    }
    drawBackground(ctx, state, now);
    for (const s of state.shards) drawShard(ctx, s);
    for (const p of state.powerups) drawPowerup(ctx, p);
    for (const e of state.enemies) drawEnemy(ctx, e, now);
    drawParticles(ctx, state);
    if (mode !== 'title') drawShip(ctx, state, now);
    drawFloats(ctx, state, now);
    // Red flash on damage.
    if (now < state.flashUntil) {
      ctx.fillStyle = 'rgba(' + state.flashColor + ',' + (0.22 * (state.flashUntil - now) / 320) + ')';
      ctx.fillRect(-20, -20, cfg.width + 40, cfg.height + 40);
    }
    ctx.restore();

    if (mode === 'title') {
      drawTitle(ctx, state);
    } else {
      drawHud(ctx, state, now);
      if (mode === 'banner') drawBanner(ctx, state);
      if (mode === 'gameover') drawGameOver(ctx, state);
    }
  }

  return { render };
}
