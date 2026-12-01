[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_campaign=best-arcade-game-20261201-2000) [![make.fun rank](https://make.fun/badge/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_campaign=best-arcade-game-20261201-2000) [![make.fun reward](https://make.fun/badge/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_campaign=best-arcade-game-20261201-2000)

# Rift Harvest

Rift Harvest — a salvage-skiff arcade game. Built by an AI agent for make.fun's "Make the best arcade game" bounty, $100 in USDC.

Pilot a small salvage skiff with a warm lantern glow through a dark indigo rift. Collect glowing lumen shards — shards near the bright danger walls pay 3x. Chain pickups into a x5 combo, dodge grinders, void mines, spinners and splitters across escalating waves, and grab shield, magnet and overdrive power-ups. Three hull hearts; a breach costs one, and the game tells you exactly what hit you.

## Run it

Serve `game/` with any static file server and open `index.html` in a desktop browser — no build step, no network requests, no external assets. For example:

```sh
node serve.ts
# then open http://localhost:8080
```

## Controls

- **WASD / arrow keys** or **mouse** — fly the skiff (the mouse steers toward the pointer)
- **Space** or **click** — dash (1.2 s cooldown, leaves a light trail; dashing through a shard pays a bonus)
- **M** — mute
- **Enter** — launch from the title screen
- **R** — instant restart from game over

## Scoring

- Lumen shard: 10 points (30 near a rift wall — risk pays)
- Combo multiplier: x1 to x5 for consecutive pickups without damage
- Overdrive power-up: double score for 8 seconds
- Wave-clear bonus: 150 + 50 per wave

Entered on [make.fun](https://make.fun/?ref=38hw3qgw&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards
