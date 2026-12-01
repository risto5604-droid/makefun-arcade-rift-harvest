// Rift Harvest — tuning constants. Every number that shapes how the game
// feels lives here so a balance pass touches one file.
const RH_CONFIG = {
  width: 1280,
  height: 720,

  // The rift walls: bright danger bands at the top and bottom of the screen.
  wallThickness: 46,
  wallDamageCooldownMs: 900,

  // The salvage skiff.
  shipRadius: 15,
  shipThrust: 950,
  shipMaxSpeed: 340,
  shipDrag: 2.4,
  dashSpeed: 780,
  dashTimeMs: 170,
  dashCooldownMs: 1200,
  dashShardBonus: 25,

  // Lives and mercy.
  startLives: 3,
  invulnerableMs: 2000,

  // Lumen shards.
  shardRadius: 9,
  shardBaseValue: 10,
  shardEdgeValue: 30, // 3x — shards near a wall pay triple
  shardSpawnIntervalMs: 620,
  shardMax: 26,
  shardDriftMin: 22,
  shardDriftMax: 60,
  magnetRadius: 190,
  magnetPull: 420,

  // Combo: consecutive pickups without damage, x1 .. x5.
  comboStep: 4, // pickups per combo step
  comboMax: 5,

  // Power-ups.
  powerupChance: 0.16, // chance a shard spawn is a power-up instead
  shieldDurationMs: 0, // shield lasts until it absorbs one hit
  magnetDurationMs: 6000,
  overdriveDurationMs: 8000,

  // Scoring.
  waveClearBonusBase: 150,
  waveClearBonusPerWave: 50,

  // Waves: each entry lists what a wave may spawn and how fast it comes.
  // wave 1 grinders only, 2 adds mines, 3 adds spinners, 4 adds splitters,
  // 5+ faster and denser.
  waves: [
    { grinder: 1.0, mine: 0, spinner: 0, splitter: 0, spawnMs: 1500, speed: 1.0, count: 6 },
    { grinder: 0.7, mine: 0.3, spinner: 0, splitter: 0, spawnMs: 1350, speed: 1.08, count: 9 },
    { grinder: 0.55, mine: 0.25, spinner: 0.2, splitter: 0, spawnMs: 1200, speed: 1.16, count: 12 },
    { grinder: 0.45, mine: 0.25, spinner: 0.18, splitter: 0.12, spawnMs: 1080, speed: 1.24, count: 15 },
    { grinder: 0.4, mine: 0.25, spinner: 0.2, splitter: 0.15, spawnMs: 950, speed: 1.34, count: 19 },
  ],
  waveBeyond: { spawnMs: 850, speed: 1.45, count: 23 }, // wave 6 and up

  // Enemies.
  grinderRadius: 22,
  grinderSpeedMin: 70,
  grinderSpeedMax: 150,
  mineRadius: 16,
  mineSpeedMin: 18,
  mineSpeedMax: 42,
  spinnerRadius: 19,
  spinnerSpeedMin: 55,
  spinnerSpeedMax: 95,
  spinnerChase: 26, // drift toward the player, px/s
  splitterRadius: 34,
  splitterSpeedMin: 55,
  splitterSpeedMax: 90,
  splitCount: 3, // small grinders born when a splitter hits a wall
  smallGrinderRadius: 12,
  smallGrinderSpeed: 210,

  // Presentation.
  shakeMs: 260,
  shakeStrength: 9,
  bannerMs: 2100,
  floatTextLifeMs: 1100,
  starCount: 130,
  nebulaBands: 4,
};
