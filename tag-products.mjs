// tag-products.mjs
// Run once at setup: node tag-products.mjs
// Uses Claude Haiku with vision to tag each product from image + text
// Output: data/products-tagged.json

import fs from 'fs';
import https from 'https';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { URL } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PRODUCTS_JSON = path.join(__dirname, 'data', 'products.json');
const PRODUCTS_TAGGED_JSON = path.join(__dirname, 'data', 'products-tagged.json');

/** When --new-only skips API, still apply fresh catalog row `p` (new image_url, price, etc.) and keep tags from `ex`. */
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

function getApiKey() {
  const raw = process.env.ANTHROPIC_API_KEY || '';
  return raw.trim().replace(/^['"]|['"]$/g, '');
}

const API_KEY = getApiKey();
if (!API_KEY) {
  console.error('\n❌  Set ANTHROPIC_API_KEY first:\n    export ANTHROPIC_API_KEY=sk-ant-your-key\n');
  process.exit(1);
}

const NEW_ONLY = process.argv.includes('--new-only');

// Tag vocabulary must stay aligned with netlify/functions/recommend.mjs.
const SYSTEM = `You are a jewelry catalog tagger for the Ginchy Gifts gift-finder. You receive one product at a time: an optional product photo plus structured text (name, category, materials, price, description).

OUTPUT: Return ONLY a single JSON object — no markdown fences, no commentary before or after.

=== FIELD: style_tags (1–3 values) ===
WHAT IT IS: Design aesthetic — how the piece looks and feels (not who it is for).
HOW TO CHOOSE: Use the product image (silhouette, finish, scale) AND the description. Pick 1–3 labels from this CLOSED LIST only:
[Minimalist, Classic, Bold, Bohemian, Romantic, Dainty, Modern, Vintage, Statement]
RULES: "Dainty" = very fine/light scale; "Statement" = large or high visual impact; "Classic" = timeless/traditional; "Modern" = clean/contemporary lines.

=== FIELD: occasion_tags (1–4 values) ===
WHAT IT IS: When this piece fits as a gift or wear moment.
HOW TO CHOOSE: Infer from style, stone, formality, and description (e.g. wedding band → Wedding; pearl studs → Mother's Day or Graduation).
Pick 1–4 from this CLOSED LIST only:
[Birthday, Anniversary, Holiday, Graduation, Promotion, Everyday, Just because, Mother's Day, Valentine's Day, Wedding]

=== FIELD: recipient_tags (1–4 values) ===
WHAT IT IS: Who would realistically receive or wear this piece — gendered where helpful for gift matching.
HOW TO CHOOSE: Use category (e.g. typical men's wedding band vs delicate pendant), scale, marketing tone in the description, and visual cues. Pick 1–4 from this CLOSED LIST only (use EXACT spelling, including parentheses and spaces):
[Wife, Husband, Mom, Dad, Friend (Female), Friend (Male), Other]
RULES: Unisex or ambiguous pieces can include multiple recipients (e.g. small gold hoops → Friend (Female) and Friend (Male)). Use "Other" for clearly self-purchase, gender-neutral "anyone", or when none of the six specific labels fit well.

=== FIELD: ai_description (one string) ===
WHAT IT IS: A single marketing line shown next to recommendations (max 20 words). Evocative, not repeating the full description verbatim.

=== FIELD: visual_notes (one string) ===
WHAT IT IS: Objective notes on what the IMAGE shows — metal colour, stone, texture, size impression — max 15 words. If there is no image or it failed to load, infer briefly from the text only.

Use BOTH image (when present) and text together. Example: a hammered silver cuff may read "Bohemian" from texture in the image even if the text only says "sterling silver".

Return ONLY valid JSON. Example:
{"style_tags":["Minimalist","Dainty"],"occasion_tags":["Birthday","Just because"],"recipient_tags":["Mom","Friend (Female)"],"ai_description":"A barely-there gold chain that feels like wearing sunlight.","visual_notes":"Fine yellow gold chain, bright links, neutral background"}`;

async function fetchImage(url) {
  return new Promise((resolve) => {
    try {
      const parsed = new URL(url);
      const lib = parsed.protocol === 'https:' ? https : http;
      lib.get(url, { timeout: 8000 }, (res) => {
        const chunks = [];
        res.on('data', c => chunks.push(c));
        res.on('end', () => resolve(Buffer.concat(chunks).toString('base64')));
        res.on('error', () => resolve(null));
      }).on('error', () => resolve(null))
        .on('timeout', () => resolve(null));
    } catch { resolve(null); }
  });
}

async function tagProduct(p) {
  const content = [];
  const img = await fetchImage(p.image_url);
  if (img) {
    content.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: img } });
  }
  content.push({ type: 'text', text:
    `Product: ${p.name}\nCategory: ${p.category}\nMaterial: ${p.material}\nStone: ${p.stone}\nPrice: $${p.price}\nDescription: ${p.description}\n\nTag this product.`
  });

  const body = JSON.stringify({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 400,
    system: SYSTEM,
    messages: [{ role: 'user', content }]
  });

  return new Promise((resolve, reject) => {
    const req = https.request({
      hostname: 'api.anthropic.com',
      path: '/v1/messages',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': API_KEY,
        'anthropic-version': '2023-06-01',
        'Content-Length': Buffer.byteLength(body)
      }
    }, (res) => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          const text = parsed.content?.[0]?.text || '{}';
          resolve(JSON.parse(text.replace(/```json|```/g, '').trim()));
        } catch (e) {
          console.warn(`  ⚠️  Parse error for ${p.name}: ${e.message}`);
          resolve({ style_tags: [], occasion_tags: [], recipient_tags: [], ai_description: p.description, visual_notes: '' });
        }
      });
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

function productNeedsTagging(p) {
  const hasStyle = Array.isArray(p.style_tags) && p.style_tags.length > 0;
  const hasAi = !!(p.ai_description && String(p.ai_description).trim());
  return !hasStyle || !hasAi;
}

async function main() {
  const catalog = JSON.parse(fs.readFileSync(PRODUCTS_JSON, 'utf8'));

  let existingById = new Map();
  if (fs.existsSync(PRODUCTS_TAGGED_JSON)) {
    try {
      const prev = JSON.parse(fs.readFileSync(PRODUCTS_TAGGED_JSON, 'utf8'));
      prev.forEach((row) => existingById.set(row.id, row));
    } catch { /* ignore */ }
  }

  const toTagCount = NEW_ONLY
    ? catalog.filter((p) => {
        const ex = existingById.get(p.id);
        return !ex || productNeedsTagging(ex);
      }).length
    : catalog.length;

  console.log(`\n✨ Ginchy Gifts — AI Product Tagger`);
  if (NEW_ONLY) {
    console.log(`   --new-only: will call API for ${toTagCount} product(s) (skips rows already tagged in products-tagged.json)`);
  }
  console.log(`   Source: data/products.json · Output: data/products-tagged.json`);
  console.log(`   Note: --new-only keeps AI tags but always refreshes image_url, price, etc. from products.json.\n`);

  const tagged = [];
  let cost = 0;
  let idx = 0;

  for (const p of catalog) {
    idx++;
    if (NEW_ONLY) {
      const ex = existingById.get(p.id);
      if (ex && !productNeedsTagging(ex)) {
        const merged = mergeCatalogWithTags(p, ex);
        tagged.push(merged);
        existingById.set(p.id, merged);
        console.log(`  [${String(idx).padStart(2,'0')}/${catalog.length}] ${p.name}... ✓ (cached tags, catalog refreshed)`);
        continue;
      }
    }

    process.stdout.write(`  [${String(idx).padStart(2,'0')}/${catalog.length}] ${p.name}...`);
    try {
      const tags = await tagProduct(p);
      const merged = { ...p, ...tags };
      tagged.push(merged);
      existingById.set(p.id, merged);
      cost += 0.0015; // rough estimate per product
      console.log(` ✓  [${(tags.style_tags||[]).join(', ')}]`);
    } catch (e) {
      console.log(` ✗  Error: ${e.message}`);
      tagged.push(p);
    }
    await new Promise(r => setTimeout(r, 400));
  }

  fs.writeFileSync(PRODUCTS_TAGGED_JSON, JSON.stringify(tagged, null, 2));
  console.log(`\n✅  Done! Saved to data/products-tagged.json`);
  console.log(`💰  Estimated cost: ~$${cost.toFixed(3)}`);
  console.log(`\nSample tags for first product:`);
  const s = tagged[0];
  console.log(`  ${s.name}`);
  console.log(`  Style: ${(s.style_tags||[]).join(', ')}`);
  console.log(`  Occasions: ${(s.occasion_tags||[]).join(', ')}`);
  console.log(`  Recipients: ${(s.recipient_tags||[]).join(', ')}`);
  console.log(`  AI desc: "${s.ai_description}"\n`);
}

main().catch(console.error);
