// catalog-tag-new.mjs — pipeline: CSV → JSON → AI tag new rows only → sync products.json + products.csv
// Requires ANTHROPIC_API_KEY. Run: node catalog-tag-new.mjs

import { spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = __dirname;

function runNode(script, args = []) {
  const r = spawnSync(process.execPath, [path.join(root, script), ...args], {
    cwd: root,
    stdio: 'inherit',
    env: process.env
  });
  if (r.status !== 0 && r.status !== null) process.exit(r.status);
}

console.log('\n📦 Catalog pipeline — tag NEW products only\n');
console.log('  1) data/products.csv → data/products.json\n');

runNode('csv-to-json.mjs');

console.log('\n  2) AI tagging (API calls for new / incomplete rows only)…\n');

runNode('tag-products.mjs', ['--new-only']);

const taggedPath = path.join(root, 'data', 'products-tagged.json');
if (!fs.existsSync(taggedPath)) {
  console.error('\n❌  Expected data/products-tagged.json after tagger.');
  process.exit(1);
}

console.log('\n  3) Copy products-tagged.json → products.json (single source for app + deploy)\n');

fs.copyFileSync(taggedPath, path.join(root, 'data', 'products.json'));

console.log('  4) Regenerate data/products.csv from tagged JSON\n');

runNode('json-to-csv.mjs', ['./data/products.json', './data/products.csv']);

console.log('\n✅  Done. products.csv and products.json include AI tags where the API ran.');
console.log('   Cached rows in products-tagged.json were reused for unchanged products.\n');
