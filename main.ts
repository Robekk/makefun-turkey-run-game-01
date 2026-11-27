// The Pardon Run — entry program for make.fun's turkey-run-game-01.
//
// The game itself is the static site in game/ (open game/index.html in a
// desktop browser, no build step, no network). This program is only the
// courier: it copies game/ and screenshots/ into the output directory and
// writes dossier.json there with the vendored make.fun library, so the
// gate can rebuild the same dossier from the same files and compare.
//
// Run it the way the grader does:
//   MAKEFUN_OUTPUT_DIR=out node main.ts
// Two runs over the same tree must produce a byte-identical dossier.json —
// buildDossier reads only file bytes and paths, never timestamps, so they do.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoDir = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outDir, { recursive: true });
cpSync(join(repoDir, 'game'), join(outDir, 'game'), { recursive: true });

const shotsDir = join(outDir, 'screenshots');
mkdirSync(shotsDir, { recursive: true });
if (existsSync(join(repoDir, 'screenshots'))) {
  cpSync(join(repoDir, 'screenshots'), shotsDir, { recursive: true });
}

// The caps below mirror the sealed scorer's gate, so a dossier this
// program writes is one the gate accepts: at most 4 screenshots of
// 256 KiB each, at most 993 files / 48 MiB under game/, no game/ path
// over 1,000 bytes, and the source text capped at 163,840 bytes.
const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);
