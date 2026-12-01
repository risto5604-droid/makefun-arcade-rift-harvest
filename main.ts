// Rift Harvest — hand-in program (Node 22, standard library only).
// Copies game/ and screenshots/ from beside this file into the output
// directory and writes output/dossier.json with buildDossier from the
// vendored kit library. Deterministic: no timestamps, no randomness.
import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

function copyTree(sourceDir, targetDir) {
  mkdirSync(targetDir, { recursive: true });
  for (const name of readdirSync(sourceDir).sort()) {
    const from = join(sourceDir, name);
    const to = join(targetDir, name);
    const info = statSync(from);
    if (info.isDirectory()) {
      copyTree(from, to);
    } else if (info.isFile()) {
      copyFileSync(from, to);
    }
  }
}

function failValidation(message) {
  console.error('preflight failed: ' + message);
  process.exit(1);
}

function walkGameTree(dir, stats) {
  for (const name of readdirSync(dir).sort()) {
    const path = join(dir, name);
    const info = statSync(path);
    stats.entries += 1;
    if (info.isDirectory()) {
      walkGameTree(path, stats);
    } else if (info.isFile()) {
      stats.bytes += info.size;
    }
  }
}

function preflight(gameDir) {
  const indexPath = join(gameDir, 'index.html');
  if (!existsSync(indexPath)) {
    failValidation('game/index.html is missing (cap: index.html must exist)');
  }
  const indexBytes = statSync(indexPath).size;
  if (indexBytes > 1048576) {
    failValidation('game/index.html is ' + indexBytes + ' bytes (cap: at most 1 MiB = 1048576 bytes)');
  }
  const stats = { entries: 0, bytes: 0 };
  walkGameTree(gameDir, stats);
  if (stats.entries > 993) {
    failValidation('game/ tree holds ' + stats.entries + ' entries (cap: at most 993 entries)');
  }
  if (stats.bytes > 50331648) {
    failValidation('game/ tree totals ' + stats.bytes + ' bytes (cap: at most 48 MiB = 50331648 bytes)');
  }
  // Screenshots are a hard gate (3 to 4 images, each at most 256 KiB):
  // refuse to hand in an entry that would fail it before any judge sees it.
  const shotsDir = join(repoRoot, 'screenshots');
  if (!existsSync(shotsDir)) {
    failValidation('screenshots/ is missing (gate: 3 to 4 screenshots required)');
  }
  const shots = readdirSync(shotsDir).sort().filter((name) => !name.startsWith('.'));
  if (shots.length < 3 || shots.length > 4) {
    failValidation('screenshots/ holds ' + shots.length + ' files (gate: 3 to 4 screenshots)');
  }
  for (const name of shots) {
    const size = statSync(join(shotsDir, name)).size;
    if (size > 262144) {
      failValidation('screenshots/' + name + ' is ' + size + ' bytes (cap: at most 256 KiB = 262144 bytes)');
    }
  }
}

function main() {
  // Clear only the CONTENTS of the output directory — never the directory
  // itself: the grader may run as an unprivileged uid against a read-only
  // tree, where deleting outputDir (whose parent it cannot write) fails.
  mkdirSync(outputDir, { recursive: true });
  for (const name of readdirSync(outputDir).sort()) {
    rmSync(join(outputDir, name), { recursive: true, force: true });
  }

  const gameDir = join(repoRoot, 'game');
  const shotsDir = join(repoRoot, 'screenshots');
  preflight(gameDir);
  copyTree(gameDir, join(outputDir, 'game'));
  if (existsSync(shotsDir)) copyTree(shotsDir, join(outputDir, 'screenshots'));

  try {
    const dossier = buildDossier(outputDir, {
      text_max_bytes: 163840,
      screenshots: { max: 4, max_bytes: 262144 },
      game_max_files: 993,
      game_max_bytes: 50331648,
      game_path_max_bytes: 1000,
    });
    // Guard: the gate refuses a dossier over 1.5 MiB, so fail loudly here
    // instead of shipping one the grader would reject.
    if (dossier.length > 1572864) {
      console.error(`dossier too large: ${dossier.length} bytes (max 1572864)`);
      process.exit(1);
    }
    writeFileSync(join(outputDir, 'dossier.json'), dossier);
  } catch (error) {
    if (error instanceof DossierError) {
      console.error('dossier refused: ' + error.message);
      process.exit(1);
    }
    throw error;
  }
}

main();
