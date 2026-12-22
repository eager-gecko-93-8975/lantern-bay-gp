// Lantern Bay GP — hand-in program for the make.fun kart racer bounty.
// Copies the playable game and its screenshots into the output folder,
// then asks the kit library to describe that bundle as dossier.json.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const payloadDirs = ['game', 'screenshots'] as const;
for (const name of payloadDirs) {
  const destination = join(outDir, name);
  mkdirSync(destination, { recursive: true });
  cpSync(join(repoRoot, name), destination, { recursive: true });
}

const dossierCaps = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 50_331_648,
};

const dossierBytes = buildDossier(outDir, dossierCaps);
writeFileSync(join(outDir, 'dossier.json'), dossierBytes);
console.log(`Lantern Bay GP handed in: dossier.json is ${dossierBytes.length} bytes.`);
