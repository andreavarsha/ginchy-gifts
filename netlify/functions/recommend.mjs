// netlify/functions/recommend.mjs
// Ginchy Gifts — Claude API proxy
// Endpoint: /.netlify/functions/recommend

import { readFileSync, existsSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const fnDir = path.dirname(fileURLToPath(import.meta.url));

/** Prefer products-tagged.json (after running tag-products.mjs), else products.json. */
function loadCatalog() {
  const tryRead = (filePath) => {
    if (!existsSync(filePath)) return null;
    try {
      return JSON.parse(readFileSync(filePath, 'utf8'));
    } catch (e) {
      console.error('Catalog parse failed:', filePath, e.message);
      return null;
    }
  };

  const prefer = ['products-tagged.json', 'products.json'];

  const tryDir = (dir) => {
    for (const name of prefer) {
      const filePath = path.join(dir, 'data', name);
      const data = tryRead(filePath);
      if (Array.isArray(data) && data.length) return data;
    }
    return null;
  };

  let dir = fnDir;
  for (let i = 0; i < 14; i++) {
    const found = tryDir(dir);
    if (found) return found;
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }

  const cwdTry = tryDir(process.cwd());
  if (cwdTry) return cwdTry;

  console.error('Catalog load error: data/products-tagged.json or data/products.json not found from', fnDir);
  return [];
}

/** Strip whitespace / quotes from .env values (common cause of invalid x-api-key). */
function getAnthropicKey() {
  const raw = process.env.ANTHROPIC_API_KEY || '';
  return raw.trim().replace(/^['"]|['"]$/g, '');
}

function budgetMaxPrice(budgetLabel) {
  if (!budgetLabel || budgetLabel === 'All') return Infinity;
  const b = String(budgetLabel).replace(/\u2013/g, '-'); // en-dash → hyphen
  if (b.includes('Under')) return 99;
  if (b.includes('400+')) return Infinity;
  if (b.includes('200') && b.includes('400')) return 400;
  if (b.includes('100') && b.includes('200')) return 200;
  return Infinity;
}

/** If Claude returns IDs that don't match, still show something useful. */
function fallbackRecommendations(catalog, budgetLabel, count = 4) {
  const max = budgetMaxPrice(budgetLabel);
  const inBudget = catalog.filter((p) => p.price <= max);
  const pool = inBudget.length ? inBudget : catalog;
  return pool.slice(0, count).map((p) => ({
    id: p.id,
    name: p.name,
    price: p.price,
    reason: 'Hand-picked from our collection for your answers.',
    image_url: p.image_url,
    product_url: p.product_url,
    category: p.category,
    material: p.material,
    ai_description: p.ai_description
  }));
}

const SYNONYM_MAP = {
  // Recipients — backend/tagger support a broader label set than the current widget UI.
  'wife':'Wife','husband':'Husband','mom':'Mom','dad':'Dad',
  'mother':'Mom','father':'Dad','mama':'Mom','papa':'Dad',
  'grandma':'Mom','grandmother':'Mom','nana':'Mom','gran':'Mom',
  'grandpa':'Dad','grandfather':'Dad',
  'stepdad':'Dad','stepmom':'Mom',
  'boyfriend':'Husband','girlfriend':'Wife',
  'fiancé':'Husband','fiancee':'Wife','fiance':'Husband',
  'spouse':'Other','partner':'Other',
  'sister':'Friend (Female)','bff':'Friend (Female)','bestie':'Friend (Female)',
  'niece':'Friend (Female)','daughter':'Friend (Female)',
  'brother':'Friend (Male)','son':'Friend (Male)',
  'friend (female)':'Friend (Female)','friend (male)':'Friend (Male)',
  'friend':'Friend (Female)',
  'colleague':'Other','coworker':'Other','workmate':'Other',
  'teacher':'Other','boss':'Other','mentor':'Other',
  'me':'Other','for me':'Other','for myself':'Other','myself':'Other',
  // Occasions
  'graduation':'Graduation','grad':'Graduation','graduating':'Graduation',
  'promotion':'Promotion','got promoted':'Promotion','new job':'Promotion',
  'valentines':'Anniversary',"valentine's day":'Anniversary','vday':'Anniversary',
  'mothers day':'Birthday',"mother's day":'Birthday','mothers':'Birthday',
  'christmas':'Holiday','xmas':'Holiday','hanukkah':'Holiday',
  'diwali':'Holiday','eid':'Holiday','holiday':'Holiday',
  'engagement':'Anniversary','engaged':'Anniversary',
  'wedding':'Anniversary','wedding anniversary':'Anniversary',
  'just because':'Just because','no reason':'Just because','random':'Just because',
  // Styles
  'dainty':'Dainty','delicate':'Dainty','tiny':'Dainty','petite':'Dainty',
  'simple':'Minimalist','minimal':'Minimalist','understated':'Minimalist',
  'elegant':'Classic','timeless':'Classic','traditional':'Classic','refined':'Classic',
  'edgy':'Bold','chunky':'Bold','statement':'Bold','dramatic':'Bold',
  'boho':'Bohemian','earthy':'Bohemian','natural':'Bohemian','organic':'Bohemian',
  'romantic':'Romantic','feminine':'Romantic','pretty':'Romantic','soft':'Romantic',
  'vintage':'Classic','antique':'Classic','retro':'Classic',
  'modern':'Modern','contemporary':'Modern','geometric':'Modern','architectural':'Modern',
};

function normaliseSynonym(val) {
  if (!val) return null;
  const lower = val.toLowerCase().trim();
  return SYNONYM_MAP[lower] || val;
}

function tagList(tags) {
  if (!tags) return 'any';
  if (Array.isArray(tags)) return tags.length ? tags.join(',') : 'any';
  return String(tags);
}

function buildSystemPrompt(catalog) {
  const lines = catalog.map(p =>
    `[${p.id}] ${p.name} | $${p.price} | ${p.category} | ${p.material}` +
    (p.stone && p.stone !== 'None' ? ` | ${p.stone}` : '') +
    ` | style:${tagList(p.style_tags)}` +
    ` | occasions:${tagList(p.occasion_tags)}` +
    ` | for:${tagList(p.recipient_tags)}` +
    ` | "${p.ai_description || p.description}"`
  ).join('\n');

  return `You are Ginchy Gifts — an AI gift advisor for Lumière Jewels.
Given a customer's answers, pick the 4 best products from the catalog.

STRICT RULES:
1. Return ONLY valid JSON — absolutely no markdown, no preamble, no extra text.
2. Recommend exactly 4 products ranked best-first.
3. Every recommended product MUST exist in the catalog (use exact id).
4. NEVER recommend a product outside the customer's budget range.
5. If recipient or style is "All" — ignore that filter, match on the others only.
6. For unusual inputs (e.g. "grandma", "teacher", "dainty") — interpret generously. Recipient labels in catalog use: Wife, Husband, Mom, Dad, Friend (Female), Friend (Male), Other.
7. reason field: max 12 words explaining why this suits this specific customer.

BUDGET RANGES:
Under $100 → $0–$99
$100–200 → $100–$200
$200–400 → $200–$400
$400+ → $400 and above
All / Any → no price filter

CATALOG (36 products):
${lines}

RESPONSE FORMAT — JSON only:
{"recommendations":[{"id":"ring-001","name":"Product Name","price":340,"reason":"Short reason max 12 words"}]}`;
}

/** Extract JSON object from Claude text (handles markdown fences and extra prose). */
function parseRecommendationsJson(text) {
  const cleaned = String(text || '')
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start === -1 || end <= start) throw new Error('No JSON object in model response');
    return JSON.parse(cleaned.slice(start, end + 1));
  }
}

export default async (request) => {
  const headers = {
    'Access-Control-Allow-Origin': 'https://client-a.com',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json'
  };

  if (request.method === 'OPTIONS') return new Response('', { status: 200, headers });
  if (request.method !== 'POST') return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405, headers });

  try {
    const body = await request.json();
    const { recipient, occasion, budget, style, custom_answers = {} } = body;

    const normRecipient = normaliseSynonym(custom_answers.recipient || recipient);
    const normOccasion  = normaliseSynonym(custom_answers.occasion  || occasion);
    const normStyle     = normaliseSynonym(custom_answers.style     || style);
    const normBudget    = budget || 'All';

    // Log genuinely new custom answers (not in synonym map)
    const customLog = {};
    ['recipient','occasion','style'].forEach(k => {
      const raw = custom_answers[k];
      if (raw && !SYNONYM_MAP[raw.toLowerCase()?.trim()]) customLog[k] = raw;
    });

    const catalogRaw = loadCatalog();
    const catalog = Array.isArray(catalogRaw) ? catalogRaw : [];
    if (!catalog.length) {
      return new Response(JSON.stringify({ error: 'Catalog empty or missing' }), { status: 500, headers });
    }
    const systemPrompt = buildSystemPrompt(catalog);

    const userMessage = `Customer:
- Shopping for: ${normRecipient || 'All'}${customLog.recipient ? ` (typed: "${customLog.recipient}")` : ''}
- Occasion: ${normOccasion || 'All'}${customLog.occasion ? ` (typed: "${customLog.occasion}")` : ''}
- Budget: ${normBudget}
- Style: ${normStyle || 'All'}${customLog.style ? ` (typed: "${customLog.style}")` : ''}

Return 4 recommendations as JSON.`;

    const apiKey = getAnthropicKey();
    if (!apiKey) {
      return new Response(JSON.stringify({ error: 'API key not configured', hint: 'Add ANTHROPIC_API_KEY to .env and restart netlify dev' }), { status: 500, headers });
    }

    const anthropicBody = (model) => ({
      model,
      max_tokens: 600,
      system: systemPrompt,
      messages: [{ role: 'user', content: userMessage }]
    });

    // Try Haiku 4.5 snapshot, then public alias, then last stable Haiku 3.5 (accounts differ).
    const models = ['claude-haiku-4-5-20251001', 'claude-haiku-4-5', 'claude-3-5-haiku-20241022'];
    let response;
    let data;
    let lastAnthropicError = null;

    for (const model of models) {
      response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify(anthropicBody(model))
      });
      try {
        data = await response.json();
      } catch {
        return new Response(JSON.stringify({ error: 'AI error', detail: 'Invalid response from API' }), { status: 502, headers });
      }
      if (response.ok) break;
      lastAnthropicError = data;
      const notFound = response.status === 404 || data?.error?.type === 'not_found_error';
      if (notFound) {
        console.warn('Anthropic model not available, trying next:', model, data?.error?.message);
        continue;
      }
      // Auth / billing / other: don't retry with another model
      return new Response(JSON.stringify({
        error: 'AI error',
        detail: data,
        hint: data?.error?.type === 'authentication_error'
          ? 'Invalid API key — copy from console.anthropic.com, no spaces; restart netlify dev after editing .env'
          : undefined
      }), { status: 502, headers });
    }

    if (!response.ok) {
      return new Response(JSON.stringify({ error: 'AI error', detail: lastAnthropicError }), { status: 502, headers });
    }

    const text = data.content?.[0]?.text || '{}';
    let parsed;
    try {
      parsed = parseRecommendationsJson(text);
    } catch (parseErr) {
      console.error('Claude JSON parse error:', parseErr.message, text?.slice?.(0, 500));
      const fallback = fallbackRecommendations(catalog, normBudget, 4);
      return new Response(JSON.stringify({
        recommendations: fallback,
        custom_logged: customLog,
        fallback: 'parse_error',
        usage: data.usage
      }), { status: 200, headers });
    }

    // Enrich with full product data
    let enriched = (parsed.recommendations || []).map(rec => {
      const p = catalog.find(x => x.id === rec.id);
      if (!p) return null;
      return { ...rec, image_url: p.image_url, product_url: p.product_url,
               category: p.category, material: p.material, ai_description: p.ai_description };
    }).filter(Boolean);

    if (enriched.length === 0) {
      console.warn('No matching product IDs from model; using catalog fallback');
      enriched = fallbackRecommendations(catalog, normBudget, 4);
    }

    return new Response(JSON.stringify({
      recommendations: enriched,
      custom_logged: customLog,
      usage: data.usage
    }), { status: 200, headers });

  } catch (err) {
    console.error('Function error:', err);
    return new Response(JSON.stringify({ error: 'Internal error', message: err.message }), { status: 500, headers });
  }
};
