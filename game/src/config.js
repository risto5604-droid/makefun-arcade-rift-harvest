// The Jade Apiary — tuning constants. Every number that shapes how the game
// feels lives here so a balance pass touches one file.
const JA_CONFIG = {
  width: 1280,
  height: 720,

  // The thorn hedges: deep-green danger bands at the top and bottom.
  wallThickness: 46,
  wallDamageCooldownMs: 900,

  // The firefly shepherd.
  shipRadius: 15,
  shipThrust: 950,
  shipMaxSpeed: 340,
  shipDrag: 2.4,
  dashSpeed: 780,
  dashTimeMs: 170,
  dashCooldownMs: 1200,
  dashPollenBonus: 25,

  // Lives and mercy.
  startLives: 3,
  invulnerableMs: 2000,

  // Golden pollen.
  pollenRadius: 9,
  pollenBaseValue: 10,
  pollenHedgeValue: 30, // 3x — pollen near a hedge pays triple
  pollenSpawnIntervalMs: 620,
  pollenMax: 26,
  pollenDriftMin: 22,
  pollenDriftMax: 60,
  magnetRadius: 190,
  magnetPull: 420,

  // The reversal hook: the safe middle feeds the swarm — every middle-band
  // pollen pickup has this chance to wake a thorn-wasp at a screen edge.
  middlePollenWakeChance: 0.12,

  // Combo: consecutive pickups without damage, x1 .. x5.
  comboStep: 4, // pickups per combo step
  comboMax: 5,

  // Power-ups (5): guard-petal, scent-lure, sunburst, nova, slow.
  powerupChance: 0.16, // chance a pollen spawn is a power-up instead
  shieldDurationMs: 0, // guard-petal lasts until it absorbs one hit
  magnetDurationMs: 6000,
  overdriveDurationMs: 8000,
  slowDurationMs: 5000,

  // Scoring.
  waveClearBonusBase: 150,
  waveClearBonusPerWave: 50,
  queenBonus: 500,

  // The campaign: 12 waves. The Hive Queen appears at the end of waves 5
  // and 10, and as the final boss at wave 12. Leech-moths join from wave 4,
  // spore-weavers from wave 3.
  maxWave: 12,
  waves: [
    { wasp: 1.0, sporemine: 0, hornet: 0, crystal: 0, leech: 0, weaver: 0, spawnMs: 1500, speed: 1.0, count: 6, boss: false },
    { wasp: 0.7, sporemine: 0.3, hornet: 0, crystal: 0, leech: 0, weaver: 0, spawnMs: 1350, speed: 1.08, count: 9, boss: false },
    { wasp: 0.5, sporemine: 0.22, hornet: 0.2, crystal: 0, leech: 0, weaver: 0.08, spawnMs: 1200, speed: 1.16, count: 12, boss: false },
    { wasp: 0.42, sporemine: 0.22, hornet: 0.18, crystal: 0.1, leech: 0.08, weaver: 0, spawnMs: 1080, speed: 1.24, count: 15, boss: false },
    { wasp: 0.4, sporemine: 0.2, hornet: 0.18, crystal: 0.12, leech: 0.05, weaver: 0.05, spawnMs: 950, speed: 1.34, count: 17, boss: true },
    { wasp: 0.38, sporemine: 0.2, hornet: 0.2, crystal: 0.1, leech: 0.06, weaver: 0.06, spawnMs: 900, speed: 1.38, count: 19, boss: false },
    { wasp: 0.36, sporemine: 0.2, hornet: 0.2, crystal: 0.12, leech: 0.06, weaver: 0.06, spawnMs: 870, speed: 1.42, count: 20, boss: false },
    { wasp: 0.34, sporemine: 0.2, hornet: 0.2, crystal: 0.13, leech: 0.07, weaver: 0.06, spawnMs: 840, speed: 1.46, count: 21, boss: false },
    { wasp: 0.32, sporemine: 0.2, hornet: 0.2, crystal: 0.14, leech: 0.07, weaver: 0.07, spawnMs: 810, speed: 1.5, count: 22, boss: false },
    { wasp: 0.32, sporemine: 0.18, hornet: 0.2, crystal: 0.14, leech: 0.08, weaver: 0.08, spawnMs: 780, speed: 1.54, count: 22, boss: true },
    { wasp: 0.3, sporemine: 0.18, hornet: 0.2, crystal: 0.15, leech: 0.08, weaver: 0.09, spawnMs: 750, speed: 1.58, count: 23, boss: false },
    { wasp: 0.3, sporemine: 0.18, hornet: 0.2, crystal: 0.15, leech: 0.08, weaver: 0.09, spawnMs: 720, speed: 1.62, count: 23, boss: true },
  ],
  waveBeyond: { spawnMs: 700, speed: 1.65, count: 24, boss: false }, // safety net past wave 12

  // Enemies.
  grinderRadius: 22, // thorn-wasp
  grinderSpeedMin: 70,
  grinderSpeedMax: 150,
  mineRadius: 16, // spore-mine
  mineSpeedMin: 18,
  mineSpeedMax: 42,
  spinnerRadius: 19, // hornet
  spinnerSpeedMin: 55,
  spinnerSpeedMax: 95,
  spinnerChase: 26, // drift toward the player, px/s
  splitterRadius: 34, // hive-crystal
  splitterSpeedMin: 55,
  splitterSpeedMax: 90,
  splitCount: 3, // small wasps born when a hive-crystal hits a hedge
  smallGrinderRadius: 12,
  smallGrinderSpeed: 210,
  leechRadius: 20, // leech-moth: slow chaser, drains the combo on touch
  leechSpeedMin: 55,
  leechSpeedMax: 85,
  leechChase: 55,
  weaverRadius: 24, // spore-weaver: drifts across, lays spore-mines
  weaverSpeedMin: 40,
  weaverSpeedMax: 70,
  weaverLayIntervalMs: 1200,
  weaverMaxMines: 6,
  weaverMineRadius: 10,

  // The Hive Queen: big spiked orb, 5 dash hits to defeat.
  queenRadius: 62,
  queenHp: 5,
  queenDrift: 46,
  queenSweepIntervalMs: 4200,
  queenSweepCount: 6, // wasps released in a ring per sweep
  queenHitCooldownMs: 700,

  // Presentation.
  shakeMs: 260,
  shakeStrength: 9,
  bannerMs: 2100,
  floatTextLifeMs: 1100,
  starCount: 130, // drifting pollen motes / firefly lights
  nebulaBands: 4, // soft gold-green glows
};
