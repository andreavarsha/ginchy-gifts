// catalog-reset-json.mjs — remove stale JSON outputs, then rebuild products.json from products.csv only.
// Use when you suspect old files or cwd issues; there is no separate "cache" in Node for csv-to-json.
//
// Run: node catalog-reset-json.mjs
// Or:  npm run catalog:reset-json
//
// After this, run the tagger if you need products-tagged.json:
//   node --env-file=.env tag-products.mjs

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { spawnSync } from 'child_process';

const root = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(root, 'data');

for (const name of ['products.json', 'products-tagged.json']) {
  const p = path.join(dataDir, name);
  if (fs.existsSync(p)) {
    fs.unlinkSync(p);
    console.log('Removed:', p);
  }
}

const r = spawnSync(process.execPath, [path.join(root, 'csv-to-json.mjs')], {
  cwd: root,
  stdio: 'inherit',
  env: process.env
});
if (r.status !== 0 && r.status !== null) process.exit(r.status);
console.log('\n✅  Fresh products.json from data/products.csv');
console.log('   Next: node --env-file=.env tag-products.mjs  (to rebuild products-tagged.json)\n');
