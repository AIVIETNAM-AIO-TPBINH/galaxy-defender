// Galaxy Defender hand-in (Node 22, standard library only): copies game/ and
// screenshots/ from beside this file to /output (or $MAKEFUN_OUTPUT_DIR) and
// writes /output/dossier.json with the vendored make.fun library.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Refuse a broken hand-in early, with a clear error, instead of copying a
// half-empty tree and letting buildDossier fail on it.
if (!existsSync(join(here, 'game', 'index.html'))) {
  console.error('main.ts: game/index.html is missing; nothing to hand in');
  process.exit(1);
}
const shotDir = join(here, 'screenshots');
const shotImages = existsSync(shotDir)
  ? readdirSync(shotDir).filter((f) => /\.(jpe?g|png)$/i.test(f))
  : [];
if (shotImages.length === 0) {
  console.error('main.ts: screenshots/ has no images; the entry needs 1-4 screenshots');
  process.exit(1);
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the bytes; the others
// refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB; more than 993 files in game/ or 48 MiB of game files in all,
// or a path under game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exit(1);
  }
  throw err;
}
