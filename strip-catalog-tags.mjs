// strip-catalog-tags.mjs — clear AI/tag fields in products.json and sync products.csv
// Run: node strip-catalog-tags.mjs

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '.');

const raw = JSON.parse(fs.readFileSync(path.join(root, 'data/products.json'), 'utf8'));
const stripped = raw.map((p) => ({
  ...p,
  style_tags: [],
  occasion_tags: [],
  recipient_tags: [],
  ai_description: ''
}));

fs.writeFileSync(
  path.join(root, 'data/products.json'),
  JSON.stringify(stripped, null, 2)
);
console.log(`Cleared tag fields on ${stripped.length} products in data/products.json`);

await import('./json-to-csv.mjs');
