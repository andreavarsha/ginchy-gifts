// json-to-csv.mjs — write CSV from a product JSON array file
// Run: node json-to-csv.mjs [input.json] [output.csv]
// Defaults: data/products.json → data/products.csv
// Example: node json-to-csv.mjs data/products-tagged.json data/products.csv

import fs from 'fs';

const HEADERS = [
  'id', 'name', 'price', 'category', 'material', 'stone',
  'image_url', 'product_url', 'description',
  'style_tags', 'occasion_tags', 'recipient_tags', 'ai_description'
];

function escCell(val) {
  if (val === null || val === undefined) return '';
  const s = String(val);
  if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function tagsToCell(val) {
  if (!val) return '';
  if (Array.isArray(val)) return val.join(';');
  return String(val);
}

const inputPath = process.argv[2] || './data/products.json';
const outputPath = process.argv[3] || './data/products.csv';

if (!fs.existsSync(inputPath)) {
  console.error(`Input not found: ${inputPath}`);
  process.exit(1);
}

const products = JSON.parse(fs.readFileSync(inputPath, 'utf8'));
if (!Array.isArray(products)) {
  console.error('JSON must be an array of products');
  process.exit(1);
}

const lines = [HEADERS.join(',')];

for (const p of products) {
  const row = [
    p.id,
    p.name,
    p.price,
    p.category,
    p.material,
    p.stone,
    p.image_url,
    p.product_url,
    p.description,
    tagsToCell(p.style_tags),
    tagsToCell(p.occasion_tags),
    tagsToCell(p.recipient_tags),
    p.ai_description ?? ''
  ].map(escCell);
  lines.push(row.join(','));
}

fs.writeFileSync(outputPath, lines.join('\n') + '\n');
console.log(`Wrote ${products.length} rows: ${outputPath} (from ${inputPath})`);
