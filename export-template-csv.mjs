// export-template-csv.mjs — write data/products-template.csv (headers + example row, empty tag columns)
// Run: node export-template-csv.mjs
// Use as a starting point for new catalogs; copy to products.csv or merge rows.

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '.');

const productsPath = path.join(root, 'data', 'products.csv');
if (!fs.existsSync(productsPath)) {
  console.error('Missing data/products.csv — create it first.');
  process.exit(1);
}

const headerLine = fs.readFileSync(productsPath, 'utf8').split(/\r?\n/)[0].trim();
if (!headerLine) {
  console.error('products.csv has no header row.');
  process.exit(1);
}

// Example row: fill core fields; leave tag columns empty (trailing commas)
const example =
  'your-id-001,Product Name,199,rings,14k Yellow Gold,None,' +
  'https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=600&q=80,' +
  '/pages/product-ring-1.html,' +
  '"Short customer-facing description. No commas here or use quotes.",,,,';

const outPath = path.join(root, 'data', 'products-template.csv');

fs.writeFileSync(outPath, headerLine + '\n' + example + '\n');
console.log(`Wrote ${outPath}`);
console.log('Copy rows into data/products.csv. Leave the last 4 columns empty until AI tag or manual tags.');
