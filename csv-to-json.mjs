// csv-to-json.mjs — run once: node csv-to-json.mjs
// Converts products.csv → products.json
//
// Paths are resolved from THIS script's location (not process.cwd()), so the correct
// data/ files are always used even if you run the command from another folder.
// There is no cache — each run reads products.csv fresh from disk.
//
// Tag columns (style_tags, occasion_tags, recipient_tags, ai_description) may be
// left empty in the CSV; run `node tag-products.mjs` to fill products-tagged.json.

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const csvPath = path.join(__dirname, 'data', 'products.csv');
const jsonPath = path.join(__dirname, 'data', 'products.json');

const csv = fs.readFileSync(csvPath, 'utf8');
const lines = csv.trim().split('\n');
// Strip UTF-8 BOM if Excel saved the file with one (breaks header matching)
let headerLine = lines[0] || '';
if (headerLine.charCodeAt(0) === 0xfeff) headerLine = headerLine.slice(1);
const headers = headerLine.split(',');

const products = lines.slice(1).map(line => {
  // Handle commas inside quoted fields
  const cols = [];
  let cur = '', inQ = false;
  for (const ch of line) {
    if (ch === '"') { inQ = !inQ; }
    else if (ch === ',' && !inQ) { cols.push(cur.trim()); cur = ''; }
    else cur += ch;
  }
  cols.push(cur.trim());

  const obj = {};
  headers.forEach((h, i) => {
    const val = cols[i] || '';
    // Split tag fields into arrays
    if (['style_tags','occasion_tags','recipient_tags'].includes(h)) {
      obj[h] = val ? val.split(';').map(t => t.trim()).filter(Boolean) : [];
    } else if (h === 'price') {
      obj[h] = parseFloat(val);
    } else {
      obj[h] = val;
    }
  });
  return obj;
});

fs.writeFileSync(jsonPath, JSON.stringify(products, null, 2));
console.log(`Converted ${products.length} products → ${jsonPath}`);
