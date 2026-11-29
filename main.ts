// Ember Clash — hand-in program (Node 22, standard library only).
// It copies this repository's game/ and screenshots/ into the output
// directory and writes /output/dossier.json with buildDossier from
// the vendored make.fun library, so the judge can read the entry.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Fresh output: copy the static game, then the screenshots.
mkdirSync(outDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

// The dossier caps mirror the gate: at most 4 screenshots of 256 KiB,
// at most 993 game files totalling 48 MiB, paths under 1000 bytes,
// and the judge-view source text capped at 160 KiB.
const dossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(outDir, dossierCaps);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  // Count what was handed in, so a local run shows the entry is whole.
  const gameFiles = readdirSync(join(outDir, 'game'), { recursive: true });
  const shotFiles = readdirSync(join(outDir, 'screenshots'));
  console.log(`Ember Clash: wrote dossier.json (${gameFiles.length} game entries, ${shotFiles.length} screenshots)`);
} catch (err) {
  console.error('Ember Clash: buildDossier refused the entry:', err.message);
  process.exitCode = 1;
}
