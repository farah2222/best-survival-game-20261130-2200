// Emberfall Wilds — the entry program for the make.fun survival-game bounty.
//
// It copies the playable game (game/) and its screenshots (screenshots/)
// from this repository into the output directory and writes dossier.json
// there, using buildDossier from the kit's vendored library. It runs twice
// in the grader and both runs must write identical bytes, so it writes
// nothing but file contents: no timestamps, no random data, no ordering
// that depends on the filesystem.
//
// The output directory itself is never removed: in the grader it may be a
// bind-mounted directory, and removing it fails. Only its contents are
// cleared, then the game, the screenshots and the dossier are written fresh.
//
// Usage:  MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts
// (without the variable it writes to /output, the grader's directory.)

import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function fail(message: string): never {
  console.error('main.ts: ' + message);
  process.exit(1);
}

function clearDirectoryContents(dir: string): void {
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

function main(): void {
  const gameDir = join(REPO_ROOT, 'game');
  const shotsDir = join(REPO_ROOT, 'screenshots');
  if (!existsSync(gameDir)) fail('game/ is missing from the repository');
  if (!existsSync(shotsDir)) fail('screenshots/ is missing from the repository');

  // Make sure the output directory exists, then empty it without ever
  // removing the directory itself, so a stale file can never leak in.
  mkdirSync(OUT_DIR, { recursive: true });
  clearDirectoryContents(OUT_DIR);

  // Copy the game and its screenshots verbatim. cpSync copies file
  // contents only, in a stable order, so the bytes are deterministic.
  cpSync(gameDir, join(OUT_DIR, 'game'), { recursive: true });
  cpSync(shotsDir, join(OUT_DIR, 'screenshots'), { recursive: true });

  // The dossier is built from what was just copied, so it always matches.
  const dossier = buildDossier(OUT_DIR, DOSSIER_CAPS);
  writeFileSync(join(OUT_DIR, 'dossier.json'), dossier);
  console.log(
    'main.ts: wrote ' + OUT_DIR + ' (dossier.json ' + dossier.length + ' bytes)',
  );
}

main();
