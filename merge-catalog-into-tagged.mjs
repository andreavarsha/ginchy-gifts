// merge-catalog-into-tagged.mjs — copy catalog fields from products.json into products-tagged.json
// while keeping existing AI tags. No API key. Use after you change image_url, price, or copy in CSV
// but keep the same product ids.
//
// Run: node merge-catalog-into-tagged.mjs
// Or:  npm run catalog:merge-tagged

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const productsPath = path.join(__dirname, 'data', 'products.json');
const taggedPath = path.join(__dirname, 'data', 'products-tagged.json');

function mergeCatalogWithTags(p, ex) {
  return {
    ...p,
    style_tags: Array.isArray(ex.style_tags) ? ex.style_tags : [],
    occasion_tags: Array.isArray(ex.occasion_tags) ? ex.occasion_tags : [],
    recipient_tags: Array.isArray(ex.recipient_tags) ? ex.recipient_tags : [],
    ai_description:
      ex.ai_description && String(ex.ai_description).trim()
        ? ex.ai_description
        : (p.description || ''),
    visual_notes: ex.visual_notes != null ? ex.visual_notes : ''
  };
}

if (!fs.existsSync(productsPath)) {
  console.error('Missing', productsPath);
  process.exit(1);
}

const catalog = JSON.parse(fs.readFileSync(productsPath, 'utf8'));
let byId = new Map();
if (fs.existsSync(taggedPath)) {
  try {
    const prev = JSON.parse(fs.readFileSync(taggedPath, 'utf8'));
    prev.forEach((row) => byId.set(row.id, row));
  } catch (e) {
    console.warn('Could not parse products-tagged.json:', e.message);
  }
}

const out = catalog.map((p) => {
  const ex = byId.get(p.id);
  if (ex) return mergeCatalogWithTags(p, ex);
  return { ...p };
});

fs.writeFileSync(taggedPath, JSON.stringify(out, null, 2));
console.log(`Merged ${out.length} rows → ${taggedPath}`);
console.log('Catalog fields (image_url, price, description, …) now match products.json; AI tags preserved where present.\n');
