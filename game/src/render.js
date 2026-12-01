// The Jade Apiary — all canvas drawing: background, entities, particles,
// HUD and the title / wave-banner / game-over / victory overlays. Nothing
// here moves the game; world.js owns the simulation.
function createApiaryRenderer(cfg) {
  const TAU = Math.PI * 2;

  function drawBackground(ctx, state, now) {
    // Deep jade green at dusk.
    const bg = ctx.createLinearGradient(0, 0, 0, cfg.height);
    bg.addColorStop(0, '#0a1f16');
    bg.addColorStop(0.5, '#0e2a1c');
    bg.addColorStop(1, '#123524');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, cfg.width, cfg.height);

    // Slow gold-green glows, like lantern light through leaves.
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

    // Drifting pollen motes / firefly lights.
    for (const s of state.stars) {
      const tw = 0.45 + 0.55 * Math.abs(Math.sin(now / 900 + s.twinkle));
      ctx.globalAlpha = tw * s.depth;
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // The thorn hedges, top and bottom.
    drawHedge(ctx, 0);
    drawHedge(ctx, cfg.height - cfg.wallThickness);
  }

  function drawHedge(ctx, y) {
    const top = y === 0;
    const g = ctx.createLinearGradient(0, y, 0, y + cfg.wallThickness);
    if (top) {
      g.addColorStop(0, '#052e16');
      g.addColorStop(0.6, '#14532d');
      g.addColorStop(1, '#1a6b38');
    } else {
      g.addColorStop(0, '#1a6b38');
      g.addColorStop(0.4, '#14532d');
      g.addColorStop(1, '#052e16');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, y, cfg.width, cfg.wallThickness);
    // Thorn spikes along the inner edge.
    ctx.fillStyle = '#2d7a44';
    const inner = top ? y + cfg.wallThickness : y;
    const dir = top ? 1 : -1;
    for (let x = 6; x < cfg.width; x += 34) {
      ctx.beginPath();
      ctx.moveTo(x, inner);
      ctx.lineTo(x + 9, inner + dir * 16);
      ctx.lineTo(x + 18, inner);
      ctx.closePath();
      ctx.fill();
    }
    // Pale-gold inner edge line.
    ctx.fillStyle = 'rgba(255,233,168,0.9)';
    ctx.fillRect(0, top ? cfg.wallThickness - 4 : y, cfg.width, 4);
    // Leaf flecks inside the hedge.
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    for (let x = 22; x < cfg.width; x += 58) {
      ctx.beginPath();
      ctx.ellipse(x, y + (top ? 14 : cfg.wallThickness - 14), 9, 4, top ? 0.5 : -0.5, 0, TAU);
      ctx.fill();
    }
  }

  function drawShip(ctx, state, now) {
    const ship = state.ship;
    const blink = now < ship.invulnerableUntil && Math.floor(now / 110) % 2 === 0;
    if (blink) return; // invulnerability blink

    // Dash light trail. (Age is guarded: the trail is only pruned while the
    // world updates, so on the game-over / victory overlays an old entry
    // must never produce a negative arc radius.)
    for (const t of ship.dashTrail) {
      const age = (now - t.born) / 260;
      if (age >= 1 || age < 0) continue;
      ctx.globalAlpha = (1 - age) * 0.5;
      ctx.fillStyle = '#ffd166';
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
    const sunburst = now < state.overdriveUntil;
    glow.addColorStop(0, sunburst ? 'rgba(255,214,102,0.55)' : 'rgba(255,190,80,0.35)');
    glow.addColorStop(1, 'rgba(255,190,80,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 46, 0, TAU);
    ctx.fill();

    // Firefly wings: pale translucent ovals above the body.
    ctx.fillStyle = 'rgba(220,240,210,0.35)';
    ctx.beginPath();
    ctx.ellipse(-2, -9, 13, 5, -0.5, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-2, 9, 13, 5, 0.5, 0, TAU);
    ctx.fill();

    // Body: a small dark firefly with a glowing amber lantern abdomen.
    ctx.fillStyle = '#1d2b1a';
    ctx.strokeStyle = '#8a6d2f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(2, 0, 15, 8, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    // Lantern abdomen (rear, glowing gold).
    const lanternPulse = 0.75 + 0.25 * Math.sin(now / 240);
    ctx.fillStyle = 'rgba(255,214,102,' + lanternPulse + ')';
    ctx.beginPath();
    ctx.ellipse(-11, 0, 7, 5.5, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#3a2c00';
    ctx.beginPath();
    ctx.arc(12, 0, 3.5, 0, TAU);
    ctx.fill();
    ctx.restore();

    // Golden guard-petal ring.
    if (state.shield) {
      ctx.strokeStyle = 'rgba(255,209,102,0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ship.x, ship.y, cfg.shipRadius + 9 + Math.sin(now / 200) * 2, 0, TAU);
      ctx.stroke();
    }
    // Scent-lure ring while active.
    if (now < state.magnetUntil) {
      ctx.strokeStyle = 'rgba(255,157,226,0.55)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.arc(ship.x, ship.y, cfg.magnetRadius * 0.55, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    // Slow shimmer while time is dilated.
    if (now < state.slowUntil) {
      ctx.strokeStyle = 'rgba(158,207,255,0.6)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ship.x, ship.y, cfg.shipRadius + 16 + Math.sin(now / 160) * 2, 0, TAU);
      ctx.stroke();
    }
    // Dash cooldown bar near the firefly.
    const readyIn = Math.max(0, ship.dashReadyAt - now);
    const frac = 1 - readyIn / cfg.dashCooldownMs;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(ship.x - 22, ship.y + 26, 44, 6);
    ctx.fillStyle = frac >= 1 ? '#ffd166' : '#3d7a5a';
    ctx.fillRect(ship.x - 22, ship.y + 26, 44 * frac, 6);
    ctx.fillStyle = '#f5e6b8';
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DASH', ship.x, ship.y + 42);
  }

  function drawPollen(ctx, pollen) {
    const pulse = 1 + Math.sin(pollen.pulse) * 0.18;
    const r = pollen.radius * pulse;
    const glow = ctx.createRadialGradient(pollen.x, pollen.y, 1, pollen.x, pollen.y, r * 3);
    const color = pollen.edge ? '255,179,71' : '255,214,102';
    glow.addColorStop(0, 'rgba(' + color + ',0.55)');
    glow.addColorStop(1, 'rgba(' + color + ',0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(pollen.x, pollen.y, r * 3, 0, TAU);
    ctx.fill();
    // Golden pollen diamond.
    ctx.save();
    ctx.translate(pollen.x, pollen.y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = pollen.edge ? '#ffb347' : '#ffd166';
    ctx.strokeStyle = '#fff8dc';
    ctx.lineWidth = 1.5;
    const s = r * 0.85;
    ctx.fillRect(-s / 2, -s / 2, s, s);
    ctx.strokeRect(-s / 2, -s / 2, s, s);
    ctx.restore();
    if (pollen.edge) {
      ctx.fillStyle = '#fff3d6';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('x3', pollen.x, pollen.y - r - 6);
    }
  }

  function drawPowerup(ctx, p) {
    const pulse = 1 + Math.sin(p.pulse) * 0.15;
    const colors = { guardpetal: '#ffd166', scentlure: '#ff9de2', sunburst: '#ffb347', nova: '#ffffff', slow: '#9ecfff' };
    const glyphs = { guardpetal: 'P', scentlure: 'S', sunburst: '2x', nova: 'N', slow: 'T' };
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
    ctx.fillStyle = '#0a1f16';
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
    if (e.kind === 'wasp' || e.kind === 'smallwasp') {
      // Thorn-wasp: red angular wasp, rotating, with gold stripes.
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
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-e.radius * 0.5, -e.radius * 0.4);
      ctx.lineTo(e.radius * 0.5, -e.radius * 0.4);
      ctx.moveTo(-e.radius * 0.5, e.radius * 0.35);
      ctx.lineTo(e.radius * 0.5, e.radius * 0.35);
      ctx.stroke();
      ctx.fillStyle = '#7a1010';
      ctx.beginPath();
      ctx.arc(0, 0, e.radius * 0.32, 0, TAU);
      ctx.fill();
    } else if (e.kind === 'sporemine') {
      // Slow blinking spore-mine.
      const blink = 0.55 + 0.45 * Math.sin(e.pulse * 2.2);
      ctx.globalAlpha = blink;
      ctx.fillStyle = '#c026d3';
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
    } else if (e.kind === 'hornet') {
      // Hornet: orange spiked orb that pulses and drifts toward the player.
      const pulse = 1 + Math.sin(e.pulse * 3) * 0.14;
      ctx.rotate(e.angle);
      ctx.fillStyle = '#f97316';
      ctx.strokeStyle = '#fdba74';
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
      ctx.fillStyle = '#431407';
      ctx.beginPath();
      ctx.arc(0, 0, e.radius * 0.3, 0, TAU);
      ctx.fill();
    } else if (e.kind === 'crystal') {
      // Hive-crystal: amber crystal that breaks into small wasps on a hedge hit.
      ctx.rotate(e.angle * 0.4);
      ctx.fillStyle = '#d97706';
      ctx.strokeStyle = '#fde68a';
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
      ctx.fillStyle = 'rgba(255,248,220,0.85)';
      ctx.beginPath();
      ctx.moveTo(0, -e.radius * 0.7);
      ctx.lineTo(e.radius * 0.35, 0);
      ctx.lineTo(0, e.radius * 0.7);
      ctx.lineTo(-e.radius * 0.35, 0);
      ctx.closePath();
      ctx.fill();
    } else if (e.kind === 'leech') {
      // Leech-moth: dark purple moth, slow flap, drifts toward the firefly.
      const flap = Math.sin(e.pulse * 4) * 0.35;
      ctx.fillStyle = 'rgba(76,29,149,0.9)';
      ctx.beginPath();
      ctx.ellipse(-e.radius * 0.55, -e.radius * 0.3, e.radius * 0.75, e.radius * 0.45, -0.5 - flap, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(-e.radius * 0.55, e.radius * 0.3, e.radius * 0.75, e.radius * 0.45, 0.5 + flap, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#2e1065';
      ctx.beginPath();
      ctx.ellipse(0, 0, e.radius * 0.7, e.radius * 0.32, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#c4b5fd';
      ctx.beginPath();
      ctx.arc(e.radius * 0.55, -e.radius * 0.12, 2.5, 0, TAU);
      ctx.arc(e.radius * 0.55, e.radius * 0.12, 2.5, 0, TAU);
      ctx.fill();
    } else if (e.kind === 'weaver') {
      // Spore-weaver: green-teal moth leaving a trail of spore-mines.
      const flap = Math.sin(e.pulse * 3) * 0.3;
      ctx.fillStyle = 'rgba(20,120,80,0.35)';
      for (let i = 1; i <= 3; i++) {
        ctx.beginPath();
        ctx.arc(-e.radius * 0.5 - i * 12, Math.sin(e.pulse + i) * 4, 3.5, 0, TAU);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(45,160,110,0.9)';
      ctx.beginPath();
      ctx.ellipse(-e.radius * 0.4, -e.radius * 0.35, e.radius * 0.8, e.radius * 0.45, -0.45 - flap, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(-e.radius * 0.4, e.radius * 0.35, e.radius * 0.8, e.radius * 0.45, 0.45 + flap, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#064e3b';
      ctx.beginPath();
      ctx.ellipse(0, 0, e.radius * 0.7, e.radius * 0.34, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#a7f3d0';
      ctx.beginPath();
      ctx.arc(e.radius * 0.55, 0, 3, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawBoss(ctx, q, now) {
    ctx.save();
    ctx.translate(q.x, q.y);
    // Telegraphed sweep: a pulsing warning ring while the sweep charges.
    const sweepIn = q.sweepAt - now;
    if (sweepIn < 900 && sweepIn > 0) {
      ctx.strokeStyle = 'rgba(255,90,122,' + (0.35 + 0.45 * Math.abs(Math.sin(now / 90))) + ')';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, q.radius + 26 + Math.sin(now / 120) * 6, 0, TAU);
      ctx.stroke();
    }
    // Big spiked orb with a crown of spikes.
    ctx.rotate(q.angle);
    const flash = now < q.hitUntil;
    ctx.fillStyle = flash ? '#ff8fa3' : '#9f1239';
    ctx.strokeStyle = '#fda4af';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      const r = q.radius * (i % 2 === 0 ? 1.18 : 0.85);
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Crown spikes.
    ctx.fillStyle = '#ffd166';
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i - 2) * 0.42;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a - 0.12) * q.radius * 0.95, Math.sin(a - 0.12) * q.radius * 0.95);
      ctx.lineTo(Math.cos(a) * q.radius * 1.45, Math.sin(a) * q.radius * 1.45);
      ctx.lineTo(Math.cos(a + 0.12) * q.radius * 0.95, Math.sin(a + 0.12) * q.radius * 0.95);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#4c0519';
    ctx.beginPath();
    ctx.arc(0, 0, q.radius * 0.42, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(-q.radius * 0.16, -q.radius * 0.1, 5, 0, TAU);
    ctx.arc(q.radius * 0.16, -q.radius * 0.1, 5, 0, TAU);
    ctx.fill();
    ctx.restore();

    // Health pips above the Queen.
    const pipW = 22;
    const totalW = q.maxHp * (pipW + 6) - 6;
    for (let i = 0; i < q.maxHp; i++) {
      const x = q.x - totalW / 2 + i * (pipW + 6);
      const y = q.y - q.radius - 26;
      ctx.fillStyle = i < q.hp ? '#ffd166' : 'rgba(255,209,102,0.25)';
      ctx.strokeStyle = '#fff8dc';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x + pipW / 2, y, pipW / 2 - 2, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('THE HIVE QUEEN', q.x, q.y - q.radius - 36);
  }

  function drawHud(ctx, state, now) {
    // Score, top centre, large — just below the top hedge so it never sits
    // on the green band.
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff8dc';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(String(state.score).padStart(6, '0'), cfg.width / 2, cfg.wallThickness + 36);
    // Combo multiplier beneath the score.
    ctx.font = 'bold 16px sans-serif';
    ctx.fillStyle = state.combo > 1 ? '#ffd166' : '#a8c9a8';
    ctx.fillText('COMBO x' + state.combo + (now < state.overdriveUntil ? '  ·  SUNBURST 2x' : ''), cfg.width / 2, cfg.wallThickness + 60);
    if (now < state.magnetUntil) {
      ctx.fillStyle = '#ff9de2';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText('SCENT-LURE ' + Math.ceil((state.magnetUntil - now) / 1000) + 's', cfg.width / 2, cfg.wallThickness + 80);
    }
    if (now < state.slowUntil) {
      ctx.fillStyle = '#9ecfff';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText('SLOW ' + Math.ceil((state.slowUntil - now) / 1000) + 's', cfg.width / 2, cfg.wallThickness + (now < state.magnetUntil ? 98 : 80));
    }

    // Hearts, top left, just below the top hedge.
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
    ctx.fillStyle = '#f5e6b8';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('HEARTS', 26, cfg.wallThickness + 44);

    // Wave number, top right.
    ctx.textAlign = 'right';
    ctx.fillStyle = '#fff8dc';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('WAVE ' + state.wave + ' / ' + cfg.maxWave, cfg.width - 26, cfg.wallThickness + 30);
    ctx.fillStyle = '#a8c9a8';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('POLLEN ' + state.pollenCollected, cfg.width - 26, cfg.wallThickness + 58);

    // Controls hint, just above the bottom hedge, faint.
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(245,230,184,0.55)';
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
    ctx.fillStyle = 'rgba(4,20,11,0.55)';
    ctx.fillRect(0, cfg.height / 2 - 90, cfg.width, 180);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 54px sans-serif';
    ctx.fillText(state.bannerText, cfg.width / 2, cfg.height / 2 - 8);
    ctx.fillStyle = '#e9f5e9';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(state.bannerSub, cfg.width / 2, cfg.height / 2 + 36);
  }

  function drawTitle(ctx, state) {
    ctx.fillStyle = 'rgba(4,20,11,0.72)';
    ctx.fillRect(0, 0, cfg.width, cfg.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 80px sans-serif';
    ctx.fillText('THE JADE APIARY', cfg.width / 2, 190);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText("A firefly shepherd's run through the thorn hedges", cfg.width / 2, 240);
    ctx.fillStyle = '#e9f5e9';
    ctx.font = '18px sans-serif';
    ctx.fillText('Collect golden pollen. Hedge pollen pays 3x — the thorns bite.', cfg.width / 2, 306);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 19px sans-serif';
    ctx.fillText('Middle pollen is plentiful — but every bite can wake a wasp. Hedge pollen pays 3x.', cfg.width / 2, 336);
    ctx.fillStyle = '#e9f5e9';
    ctx.font = '18px sans-serif';
    ctx.fillText('Dodge thorn-wasps, spore-mines, hornets, hive-crystals, leech-moths and spore-weavers.', cfg.width / 2, 372);
    ctx.fillText('Chain pickups for a x5 combo. Dash through the Hive Queen to hurt her — 5 hits.', cfg.width / 2, 400);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('WASD / arrows or mouse to fly  ·  SPACE or click to dash', cfg.width / 2, 462);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 28px sans-serif';
    const pulse = 0.7 + 0.3 * Math.sin(performance.now() / 300);
    ctx.globalAlpha = pulse;
    ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', cfg.width / 2, 530);
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(245,230,184,0.65)';
    ctx.font = '14px sans-serif';
    ctx.fillText('12 waves  ·  the Hive Queen waits at waves 5, 10 and 12  ·  3 hearts  ·  5 power-ups  ·  M mutes', cfg.width / 2, 580);
  }

  function drawGameOver(ctx, state) {
    ctx.fillStyle = 'rgba(10,20,11,0.82)';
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
    ctx.fillStyle = '#e9f5e9';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(
      'Wave reached ' + state.wave + '   ·   Pollen ' + state.pollenCollected +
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

  function drawVictory(ctx, state) {
    ctx.fillStyle = 'rgba(4,20,11,0.85)';
    ctx.fillRect(0, 0, cfg.width, cfg.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText('THE APIARY IS SAFE', cfg.width / 2, 170);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('VICTORY — the Hive Queen is felled!', cfg.width / 2, 220);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('FINAL SCORE', cfg.width / 2, 290);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 72px sans-serif';
    ctx.fillText(String(state.score).padStart(6, '0'), cfg.width / 2, 370);
    ctx.fillStyle = '#e9f5e9';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(
      'All 12 waves cleared   ·   Pollen ' + state.pollenCollected +
      '   ·   Best combo x' + state.bestCombo,
      cfg.width / 2, 434,
    );
    const pulse = 0.7 + 0.3 * Math.sin(performance.now() / 300);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('PRESS R TO PLAY AGAIN', cfg.width / 2, 520);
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
    for (const s of state.pollen) drawPollen(ctx, s);
    for (const p of state.powerups) drawPowerup(ctx, p);
    for (const e of state.enemies) drawEnemy(ctx, e, now);
    if (state.boss) drawBoss(ctx, state.boss, now);
    drawParticles(ctx, state);
    if (mode !== 'title') drawShip(ctx, state, now);
    drawFloats(ctx, state, now);
    // Red flash on damage (gold flash for a nova).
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
      if (mode === 'victory') drawVictory(ctx, state);
    }
  }

  return { render };
}
