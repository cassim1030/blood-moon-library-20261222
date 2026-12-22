// Blood-Moon Library — gothic escape room, in-window entry for
// best-escape-room-game-20261221-1600. Node 22, standard library only.
//
// Brief mapping, as the dossier sources tell it: one room fills the
// single frame at a time (library, clocktower, observatory); three
// locks to break (sealed door, observatory gate, final seal); clues
// hidden in plain sight (manuscript, log, chart edge, telescope);
// dials and keypads (book sequence, clock hands, star alignment,
// six-symbol seal dial); and an inventory of found items that combine
// in the bar below the frame. Static files, no network request.
//
// Playtest layering fixes baked into game/style.css and game/game.js:
// the toast floats above every overlay so wrong-seal feedback is never
// hidden by its own panel; pause covers an open puzzle so auto-pause
// on blur always offers a reachable resume; stars carry visible
// numbers matching the chart inscription; portrait overlays take the
// full viewport so Start and submit buttons never sit below a fold.
// Short landscape phones (844x390, 667x375) get the same treatment:
// fixed full-viewport overlays, 96dvh panels, a sticky primary
// button, and two-column puzzle panels (clue left, dial right, close
// under the clue) so Start and every puzzle action/close button fit
// one screen with no scrolling; the brass-key and open-book hotspot
// centres are staggered so neither covers the other in portrait.
//
// Hands the game in: verifies the entry is complete, copies game/ and
// screenshots/ beside this file into /output (MAKEFUN_OUTPUT_DIR stands
// in outside the grader) and writes /output/dossier.json with the
// vendored make.fun library, unchanged.
//
//   node serve.ts                                  play locally
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const REQUIRED = [
  'game/index.html',
  'game/style.css',
  'game/game.js',
  'game/assets/room1-library.jpg',
  'game/assets/room2-clocktower.jpg',
  'game/assets/room3-observatory.jpg',
  'vendor/makefun-game.ts',
  'LICENSE',
];
const missing = REQUIRED.filter((p) => !existsSync(join(here, p)));
if (missing.length > 0) {
  console.error('Blood-Moon Library hand-in incomplete, missing:', missing.join(', '));
  process.exit(1);
}

const shots = readdirSync(join(here, 'screenshots'))
  .filter((name) => /\.(png|jpe?g)$/i.test(name))
  .sort();
if (shots.length < 3 || shots.length > 4) {
  console.error(`Blood-Moon Library needs 3-4 screenshots, found ${shots.length}`);
  process.exit(1);
}
for (const name of shots) {
  const bytes = statSync(join(here, 'screenshots', name)).size;
  if (bytes > 262144) {
    console.error(`Blood-Moon Library screenshot ${name} is ${bytes} bytes (max 262144)`);
    process.exit(1);
  }
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(out, 'dossier.json'), dossier);
console.log(
  `Blood-Moon Library dossier written: ${dossier.length} bytes, ` +
  `${shots.length} screenshots, three locks ready before dawn`);
