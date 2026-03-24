// sync-tagged-to-csv.mjs — after tag-products.mjs (full or new-only), copy products-tagged.json → products.json and regenerate products.csv
// Run: node sync-tagged-to-csv.mjs

import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = __dirname;

const tagged = path.join(root, 'data', 'products-tagged.json');
if (!fs.existsSync(tagged)) {
  console.error('Missing data/products-tagged.json — run npm run tag or npm run tag:new first.');
  process.exit(1);
}

fs.copyFileSync(tagged, path.join(root, 'data', 'products.json'));
console.log('Copied products-tagged.json → products.json');

const r = spawnSync(process.execPath, [path.join(root, 'json-to-csv.mjs')], {
  cwd: root,
  stdio: 'inherit'
});
process.exit(r.status ?? 0);
