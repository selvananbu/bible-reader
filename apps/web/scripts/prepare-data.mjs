// Splits the pipeline's packs into one small JSON per chapter under public/data,
// so the browser can fetch a second version for compare and the daily verse.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.resolve(here, '../../../content/dist');
const out = path.resolve(here, '../public/data');
const books = JSON.parse(fs.readFileSync(path.resolve(here, '../../../packages/core/src/books.json'), 'utf8'));

if (!fs.existsSync(path.join(dist, 'manifest.json'))) {
  console.error('content/dist missing: run `npm run content` at the repo root first');
  process.exit(1);
}
const manifest = JSON.parse(fs.readFileSync(path.join(dist, 'manifest.json'), 'utf8'));
fs.rmSync(out, { recursive: true, force: true });
let files = 0;
for (const v of manifest.versions) {
  const pack = JSON.parse(fs.readFileSync(path.join(dist, 'packs', `${v.id}.json`), 'utf8'));
  fs.mkdirSync(path.join(out, v.id), { recursive: true });
  fs.copyFileSync(path.join(dist, 'packs', `${v.id}.json`), path.join(out, v.id, 'all.json')); // whole version, for search
  for (const b of books) {
    const dir = path.join(out, v.id, b.osis.toLowerCase());
    fs.mkdirSync(dir, { recursive: true });
    pack[b.no - 1].forEach((verses, ci) => {
      fs.writeFileSync(path.join(dir, `${ci + 1}.json`), JSON.stringify(verses));
      files++;
    });
  }
}
fs.writeFileSync(path.join(out, 'manifest.json'), JSON.stringify(manifest));
// Cross-references, one file per book, fetched when a reader opens them.
fs.cpSync(path.join(dist, 'xrefs'), path.join(out, 'xrefs'), { recursive: true });
// Hebrew and Greek word by word plus lexicon (STEPBible, CC BY 4.0), fetched per book on demand by web and mobile.
fs.cpSync(path.join(dist, 'original'), path.join(out, 'original'), { recursive: true });
// People and places per verse (STEPBible TIPNR, CC BY 4.0).
fs.cpSync(path.join(dist, 'insights'), path.join(out, 'insights'), { recursive: true });
console.log(`prepared ${files} chapter files for ${manifest.versions.length} versions`);
