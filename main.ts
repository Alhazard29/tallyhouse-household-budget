// Hands the site in: copies app/ and screenshots/ from this repository to the output folder and writes
// dossier.json there with the kit's own buildDossier.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const here = dirname(fileURLToPath(import.meta.url));
const output = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// The limits the bounty's gate holds an entry to (RULES.txt, "The gate" and "The dossier").
const GATE_CAPS = {
  text_max_bytes: 160 * 1024,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  app_max_files: 993,
  app_max_bytes: 16 * 1024 * 1024,
  app_path_max_bytes: 1000,
};

/** Copies plain files and folders by content, in name order; `keep` can leave a file out. Returns how many files. */
function copyFolder(from: string, to: string, keep: (name: string) => boolean = () => true): number {
  mkdirSync(to, { recursive: true });
  let copied = 0;
  const entries = readdirSync(from, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (const entry of entries) {
    if (entry.isDirectory()) copied += copyFolder(join(from, entry.name), join(to, entry.name), keep);
    else if (entry.isFile() && keep(entry.name)) {
      writeFileSync(join(to, entry.name), readFileSync(join(from, entry.name)));
      copied += 1;
    }
  }
  return copied;
}

const isScreenshot = (name: string): boolean => !name.startsWith('.') && /\.(png|jpe?g)$/i.test(name);

const appFiles = copyFolder(join(here, 'app'), join(output, 'app'));
const shots = copyFolder(join(here, 'screenshots'), join(output, 'screenshots'), isScreenshot);
if (shots < 3 || shots > GATE_CAPS.screenshots.max) throw new Error(`screenshots/ must hold 3 or 4 images, found ${shots}`);

const dossier = buildDossier(output, GATE_CAPS);
writeFileSync(join(output, 'dossier.json'), dossier);
console.log(`Tallyhouse handed in: ${appFiles} app files, ${shots} screenshots, dossier ${dossier.length} bytes`);
