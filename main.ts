// Lantern Bay GP — entry point for the make.fun kart-racer bounty.
// Node 22+ runs this file directly (type stripping):  node main.ts
// It hands the game in the way the bounty asks: copy game/ and screenshots/
// beside this file into the output directory (/output in the grader,
// $MAKEFUN_OUTPUT_DIR locally) and write dossier.json there with the vendored
// make.fun library, so the judge reads exactly the dossier buildDossier makes.
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const root: string = dirname(fileURLToPath(import.meta.url));
const out: string = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Guard rail: the game itself must stay fully offline, whatever else changes.
const html: string = readFileSync(join(root, 'game', 'index.html'), 'utf8');
const forbidden: string[] = ['http://', 'https://', 'fetch(', 'XMLHttpRequest', '<link', 'src="http'];
const hits: string[] = forbidden.filter((needle) => html.includes(needle));
if (hits.length > 0) {
  throw new Error(`game/index.html must make zero network requests; found: ${hits.join(', ')}`);
}

mkdirSync(out, { recursive: true });
cpSync(join(root, 'game'), join(out, 'game'), { recursive: true });
if (existsSync(join(root, 'screenshots'))) {
  cpSync(join(root, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps for this bounty, as the kit's starter declares them.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));

console.log(`Lantern Bay GP: game/, screenshots/ and dossier.json written to ${out}`);
console.log('Open game/index.html in a desktop browser to play; it needs no network.');
