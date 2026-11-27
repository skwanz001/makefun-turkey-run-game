// Turkey Run — the hand-in program (Node 22, standard library only).
//
// The game itself is plain static files under game/: an index.html page
// and ES modules, no build step and no network request. This program's
// only job is to hand those files in: it copies game/ and screenshots/
// from beside this file into /output and writes /output/dossier.json,
// the summary the judge reads, using the vendored make.fun library.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps, mirrored here so a bad hand-in is refused
// locally instead of on the server: at most 4 screenshots, each at most
// 256 KiB; game/ at most 993 files and 48 MiB in all, no path over
// 1000 bytes. game/, screenshots/ and dossier.json share /output's own
// cap of 1000 entries and 64 MiB, so the game is kept well inside it.
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);
