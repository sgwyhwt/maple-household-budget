// Maple Household — handover script for the make.fun household-budget bounty.
//
// What this does, in plain terms: it takes the finished site in app/ and the
// screenshots in screenshots/, copies both into the output folder the grader
// reads, and writes dossier.json there — the summary the judge reads, built
// with the vendored make.fun library in vendor/makefun-frontend.ts. That
// vendor file stays exactly as handed out; the scorer re-runs its own copy
// and requires dossier.json to match it byte for byte.
//
// Run it locally with:
//   MAKEFUN_OUTPUT_DIR=out node main.ts
// then serve the site itself with `node serve.ts` and open http://localhost:8080.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

// The folder this file lives in, and where the hand-in goes. Inside the
// grader the output folder is /output; locally MAKEFUN_OUTPUT_DIR stands in.
const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const appDir = join(repoRoot, 'app');
const shotsDir = join(repoRoot, 'screenshots');
const outAppDir = join(outputDir, 'app');
const outShotsDir = join(outputDir, 'screenshots');

// Keep a directory present, creating parents as needed.
function ensureDir(dir: string): void {
  mkdirSync(dir, { recursive: true });
}

// Copy a whole tree (files and subfolders) from one place to another.
function copyTree(from: string, to: string): void {
  cpSync(from, to, { recursive: true });
}

// A screenshot only counts if it is a real image file with bytes in it.
// Returns the names of the usable screenshots, in order.
function usableScreenshots(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => /\.(png|jpe?g)$/i.test(name))
    .filter((name) => statSync(join(dir, name)).size > 0)
    .sort();
}

// The caps the scorer enforces: at most 4 screenshots, each at most 256 KiB,
// at most 993 files and 16 MiB under app/. Anything over those is refused,
// so check early and say so plainly instead of handing in a bad dossier.
const dossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};

const shots = usableScreenshots(shotsDir);
if (shots.length === 0) {
  throw new Error(`no screenshots found in ${shotsDir}: put 3 or 4 PNG or JPEG captures of the running site there first`);
}
if (shots.length > dossierCaps.screenshots.max) {
  throw new Error(`too many screenshots: ${shots.length} found, at most ${dossierCaps.screenshots.max} allowed`);
}
for (const shot of shots) {
  const bytes = statSync(join(shotsDir, shot)).size;
  if (bytes > dossierCaps.screenshots.max_bytes) {
    throw new Error(`screenshot ${shot} is ${bytes} bytes, over the ${dossierCaps.screenshots.max_bytes} byte limit`);
  }
}

ensureDir(outputDir);
copyTree(appDir, outAppDir);
ensureDir(outShotsDir);
copyTree(shotsDir, outShotsDir);

// Build the judge's summary from what was just copied, and write it out.
const dossier = buildDossier(outputDir, dossierCaps);
writeFileSync(join(outputDir, 'dossier.json'), dossier);

console.log(`Maple Household handed in: ${shots.length} screenshot(s) (${shots.join(', ')}), dossier.json written to ${outputDir}`);
