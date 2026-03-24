# Ginchy Gifts — Cursor Setup Guide

## What this is

Ginchy Gifts is an AI-powered gift finder widget built for jewelry store websites.
This repo contains:

- A full fake jewelry store (Lumière Jewels) as a demo/portfolio site
- The Ginchy Gifts widget (`js/ginchy-widget.js`) — drop into any website
- A Netlify serverless function that proxies the Claude API (keeps your key safe)
- A one-time AI product tagger that analyses images + text to generate catalog tags
- A 36-product CSV catalog plus matching hard-coded mock product pages for the Lumière demo

**Stack:** Vanilla HTML/CSS/JS · Netlify Functions · Claude Haiku 4.5 · Node.js

**New to the project?** Read **[GUIDE.md](./GUIDE.md)** for an A→Z explanation: **demo (Lumière) vs real client integration**, data flow, glossary (CORS, origins, API URL), and how the code fits together (companion to this setup doc).

---

## Prerequisites

Before opening in Cursor, make sure you have:

1. **Node.js 18+** — check with `node --version`
2. **Netlify CLI** — install with `npm install -g netlify-cli`
3. **An Anthropic API key** — get one at https://console.anthropic.com
   - Create account → API Keys → Create key
   - Add $5 credit (more than enough for months of testing)

---

## Step 1 — Open in Cursor

```bash
# Unzip the downloaded file
unzip ginchy-gifts-cursor.zip -d ginchy-gifts
cd ginchy-gifts

# Open in Cursor
cursor .
```

---

## Step 2 — Install dependencies

This project has no npm dependencies for the frontend.
The Netlify function uses only Node built-ins and `fetch` (Node 18+).

The only thing to install is the Netlify CLI if you haven't already:

```bash
npm install -g netlify-cli
```

---

## Step 3 — Set your API key

Create a `.env` file in the project root:

```bash
# Create .env file
echo "ANTHROPIC_API_KEY=sk-ant-your-key-here" > .env
```

**Important:** The `.env` file is already in `.gitignore` — never commit your key.

The Netlify CLI reads this file automatically when running locally.

---

## Step 4 — Run locally with Netlify Dev

```bash
# Start the local dev server
netlify dev
```

This does three things:
- Serves your HTML/CSS/JS files at http://localhost:8888
- Runs the serverless function at http://localhost:8888/.netlify/functions/recommend
- Loads your `.env` variables into the function automatically

Open http://localhost:8888 in your browser — you should see the Lumière store
with working Ginchy Gifts triggers (nav button / CTA links, and a floating button when no trigger already exists on the page).

---

## Step 5 — Tag your product catalog

### Source data (`products.csv`)

Keep **core columns** filled (id, name, price, category, material, stone, image_url, product_url, description).
Leave **style_tags**, **occasion_tags**, **recipient_tags**, and **ai_description** **empty** until the AI tagger runs (empty fields between commas are fine).

Workflow:

```bash
# 1) CSV → JSON (after editing the spreadsheet)
npm run csv

# 2) AI tagger — vision + text → writes data/products-tagged.json
#    Set ANTHROPIC_API_KEY in .env or your shell first.
#    Node 20.6+: load .env in one line (otherwise export the key in your shell)
node --env-file=.env tag-products.mjs

# Optional: only tag NEW or previously untagged rows (saves API calls)
node --env-file=.env tag-products.mjs --new-only
# or: npm run tag:new   (same as --new-only; use node --env-file=.env if npm scripts don't see your key)
```

- **`data/products.json`** — generated from CSV; tag fields may be empty arrays / blank `ai_description` until you tag. There is **no hidden cache**: `csv-to-json.mjs` always reads `data/products.csv` from disk and **always resolves paths from the script’s folder** (so the wrong `products.json` isn’t written if your terminal cwd differs). If the editor still shows old JSON, **reload the file** from disk.
- **`data/products-tagged.json`** — output of the tagger (commit this if you want rich tags in production without re-running the script). Includes **`visual_notes`** (what the model saw in the image); that field is **not** in `products.csv` / `csv-to-json` columns — JSON only.

**Mock storefront note:** The Lumière website in `index.html` and `pages/` is **static HTML**. Updating `products.csv` changes the **catalog data used by the widget/API**, but it does **not** automatically rebuild the storefront pages. For this POC, the current category pages and 36 product detail pages have been **manually hard-coded once** to match the current CSV.

The **`recommend`** function loads **`products-tagged.json` first** when it exists and is non-empty; otherwise it uses **`products.json`** (recommendations still work using product `description` when tags are empty, but matches are weaker until you tag).

**Same product `id`, new `image_url` or price?** `products-tagged.json` is a **full snapshot** per row, not a live view of `products.json`. After `npm run csv`, run **`npm run catalog:merge-tagged`** (no API) to copy **catalog fields** from `products.json` into `products-tagged.json` while **keeping AI tags**. Or run **`npm run tag:new`** — the tagger now **refreshes catalog fields from `products.json` even when it skips re-calling the API** (cached tags).

**Canonical tags (keep in sync: `tag-products.mjs` → widget → `recommend.mjs` synonym map)**

| Field | Allowed values (examples) |
|--------|---------------------------|
| `style_tags` | Minimalist, Classic, Bold, Bohemian, Romantic, Dainty, Modern, Vintage, Statement |
| `occasion_tags` | Birthday, Anniversary, Holiday, Graduation, Promotion, Everyday, Just because, Mother's Day, Valentine's Day, Wedding |
| `recipient_tags` | Wife, Husband, Mom, Dad, Friend (Female), Friend (Male), Other |

**Utilities**

| Command | Purpose |
|--------|---------|
| `npm run strip-tags` | Clear tag fields in `products.json` and rewrite `products.csv` (reset to “untagged source”) |
| `npm run json:csv` | Write `products.csv` from `data/products.json` (default) |
| `npm run csv` | Write `products.json` from `products.csv` |
| `npm run catalog:reset-json` | Delete `products.json` + `products-tagged.json`, then rebuild `products.json` from CSV (use when you want a clean slate; re-run tagger after) |
| `npm run catalog:merge-tagged` | **No API.** Refresh `image_url`, price, description, etc. in `products-tagged.json` from `products.json` while keeping existing tags (fixes “old images” when ids stay the same) |
| `npm run catalog:template` | Create `data/products-template.csv` (same columns as `products.csv`, one example row, empty tag columns) |
| `npm run catalog:from-csv` | Same as `npm run csv` — CSV → JSON only |
| `npm run catalog:tag-new` | **Pipeline:** CSV → JSON → `tag:new` (AI) → copy tagged JSON → regenerate CSV with tags |
| `npm run catalog:sync-tagged` | After `npm run tag` or `tag:new` alone: copy `products-tagged.json` → `products.json` and refresh `products.csv` |

**Developer workflows**

1. **Manual tags in CSV** — Fill the last four columns in `products.csv` (semicolons between tags). Run `npm run csv`. Because `recommend` prefers `data/products-tagged.json` when it exists, either **delete** `products-tagged.json` or copy your updated catalog into it: `cp data/products.json data/products-tagged.json` (PowerShell: `Copy-Item`) so production uses your manual tags.

2. **Template for new rows** — `npm run catalog:template` writes `data/products-template.csv`. Copy the header + example row into your spreadsheet, or duplicate columns from `products.csv`.

3. **New rows + AI only** — Add rows to `products.csv` (tag columns empty). Run `npm run catalog:tag-new` (needs `ANTHROPIC_API_KEY`). This runs CSV→JSON, AI-tags only new/incomplete products, then updates both `products.json` and `products.csv` with merged tags.

4. **Custom JSON → CSV path** — `node json-to-csv.mjs data/products-tagged.json data/products.csv` exports any product JSON array to CSV.

Cost: on the order of **~$0.05** for ~36 products (Haiku + images). `catalog:tag-new` / `tag:new` only call the API for products not already tagged in `products-tagged.json`.

---

## Step 6 — Deploy to Netlify

### Option A — Netlify CLI (recommended from Cursor terminal)

```bash
# Log in to Netlify
netlify login

# Deploy (first time — creates a new site)
netlify deploy --build

# When prompted:
# - Create & configure a new site: YES
# - Team: your team
# - Site name: ginchy-gifts-lumiere (or anything you like)

# Set your API key as an environment variable
netlify env:set ANTHROPIC_API_KEY sk-ant-your-key-here --scope functions

# Deploy to production
netlify deploy --prod
```

### Option B — Drag and drop (no CLI needed)

1. Go to https://app.netlify.com
2. Drag the entire `ginchy-gifts` folder onto the deploy dropzone
3. Site goes live in ~30 seconds
4. Go to Site configuration → Environment variables → Add variable
   - Key: `ANTHROPIC_API_KEY`
   - Value: `sk-ant-your-key-here`
   - Scope: **Functions** ← important
5. Deploys → Trigger deploy

Your site will be live at something like `ginchy-gifts-lumiere.netlify.app`.

---

## Project structure

```
ginchy-gifts/
│
├── index.html                    ← Homepage (Lumière Jewels demo store)
├── netlify.toml                  ← Netlify config (functions dir, CORS headers)
├── .env                          ← Your API key (create this — not in zip)
├── .gitignore                    ← Ignores .env and node_modules
│
├── netlify/
│   └── functions/
│       └── recommend.mjs         ← Claude API proxy (serverless function)
│                                    Receives widget answers → calls Claude →
│                                    returns 4 ranked recommendations
│
├── data/
│   ├── products.csv              ← Master catalog (edit this to add products)
│   ├── products-template.csv     ← npm run catalog:template (example row + empty tags)
│   ├── products.json             ← Generated from CSV (npm run csv)
│   └── products-tagged.json      ← AI output (npm run tag / catalog:tag-new)
│
├── js/
│   ├── ginchy-widget.js          ← THE WIDGET — drop into any HTML page
│   ├── main.js                   ← Shared JS for demo store pages
│   └── components.js             ← Shared nav/footer templates
│
├── css/
│   └── style.css                 ← Shared styles for demo store
│
├── pages/
│   ├── rings.html                ← Rings category page (9 products)
│   ├── necklaces.html            ← Necklaces category page (9 products)
│   ├── earrings.html             ← Earrings category page (9 products)
│   ├── bracelets.html            ← Bracelets category page (9 products)
│   └── product-*.html            ← 36 hard-coded product detail pages for the demo store
│
├── tag-products.mjs              ← AI tagger (local; use npm run tag / tag:new)
├── csv-to-json.mjs               ← CSV → JSON (npm run csv)
├── json-to-csv.mjs               ← JSON → CSV (npm run json:csv; optional input path)
├── catalog-tag-new.mjs           ← Full pipeline: CSV → tag:new → sync files
├── catalog-reset-json.mjs        ← Delete stale JSON + csv → products.json only
├── merge-catalog-into-tagged.mjs ← Refresh tagged JSON from products.json (no API)
├── export-template-csv.mjs     ← Writes products-template.csv
└── sync-tagged-to-csv.mjs        ← products-tagged.json → products.json + CSV
```

---

## How the widget works

```
Customer clicks "Ginchy Gifts 🎁"
        ↓
Modal opens — 4 steps (tap-only, no typing required)
  Step 1: Who? (Wife / Mom / Friend (Female) / All / Other…)
  Step 2: Occasion? (Birthday / Anniversary / Holiday / Just because / All / Other…)
  Step 3: Budget? (Under $100 / $100–200 / $200–400 / $400+ / All)
  Step 4: Style? (Minimalist / Classic / Bold / Bohemian / All / Other…)
        ↓
Answers POST'd to /.netlify/functions/recommend
        ↓
Function: synonym map normalises custom answers
  e.g. "grandma" → Mom, "partner" → Other, "friend" → Friend (Female),
  "dainty" → Minimalist, "graduation" → Graduation
        ↓
Function: builds Claude prompt with tagged product catalog (prompt-cached)
        ↓
Claude Haiku: returns 4 ranked recommendations as JSON
        ↓
Function: enriches with image_url, product_url from catalog
        ↓
Widget: shows top 2 (image-first cards)
  "Show me different picks" → shows reserve 2 (no extra API call)
  "View piece →" → links to product page
```

---

## Adding the widget to a real client site

Once deployed, the widget is one script tag:

```html
<!-- Add before </body> on any page -->
<script src="https://your-site.netlify.app/js/ginchy-widget.js"></script>
```

The widget injects its own floating "Ginchy Gifts 🎁" button by default.  
If your page already has a Ginchy trigger element (`GG.open()`), it avoids adding a duplicate floating button.

**For Squarespace:** Settings → Advanced → Code Injection → Footer → paste script tag
**For Wix:** Add → Embed → Custom Code → paste script tag
**For Shopify:** Online Store → Themes → Edit Code → theme.liquid → before `</body>`
**For WordPress:** Appearance → Theme Editor → footer.php → before `</body>`

---

## Updating the product catalog

### Adding new products

1. Open `data/products.csv` (or copy columns from `data/products-template.csv`) and add rows; leave tag columns empty for AI or fill them by hand.
2. **AI for new rows only:** `npm run catalog:tag-new` — updates `products.json`, `products.csv`, and `products-tagged.json` in one go.
3. **Or step-by-step:** `npm run csv` → `npm run tag:new` → `npm run catalog:sync-tagged`
4. **Manual tags only:** `npm run csv`, then sync or remove `products-tagged.json` as described above.
5. If you also want the **mock Lumière storefront** to visually match the new catalog, manually update `index.html`, the category pages in `pages/`, and any relevant `product-*.html` detail pages. Those demo pages are intentionally **hard-coded**, not generated from CSV at runtime.
6. Commit and push (if using GitHub → Netlify auto-deploy) or deploy manually.

### CSV column reference

| Column | Description | Example |
|--------|-------------|---------|
| id | Unique ID (never change once set) | ring-001 |
| name | Display name | Soleil Solitaire Ring |
| price | Price as number | 340 |
| category | rings / necklaces / earrings / bracelets | rings |
| material | Primary metal | 18k Yellow Gold |
| stone | Gemstone or None | Diamond 0.5ct |
| image_url | Full image URL | https://images.unsplash.com/... |
| product_url | Relative URL to product page | /pages/product-ring-1.html |
| description | Full product description | Round brilliant diamond... |
| style_tags | Semi-colon separated (often **empty** in CSV; filled by `tag-products.mjs`) | Classic;Romantic |
| occasion_tags | Semi-colon separated (often **empty** until tagged) | Anniversary;Birthday |
| recipient_tags | Semi-colon separated (often **empty** until tagged) | Wife;Mom;Friend (Female) |
| ai_description | One evocative sentence (often **empty** until tagged) | A timeless solitaire... |

---

## API costs

Running locally: free (uses your API key, Claude Haiku rates)
Per widget session: approximately $0.001 (one tenth of a cent)
Per month at 300 sessions: approximately $0.30–$0.50

Full cost calculator is in the PRD document.

---

## Common issues

**Widget button doesn't appear**
→ Check browser console for JS errors
→ Make sure `ginchy-widget.js` path is correct in the script tag

**"API key not configured" error**
→ Check `.env` file exists with `ANTHROPIC_API_KEY=sk-ant-...`
→ Make sure you ran `netlify dev` (not just opened index.html directly)
→ On Netlify: check Environment variables → scope is set to Functions

**"catalog load error" in function logs**
→ Check `data/products.json` exists (run `npm run csv` / `node csv-to-json.mjs` if not)
→ The function searches upward from the function file for `data/products-tagged.json` or `data/products.json`

**Opening index.html directly (without netlify dev)**
→ The widget will error because the function isn't running
→ Always use `netlify dev` for local testing

**Tag script fails on an image**
→ Network timeout — the script catches this and uses text-only tagging for that product
→ Re-run the script and it will retry

---

## Files to customise for a real client

1. `data/products.csv` — replace with client's real products
2. `index.html` — replace Lumière branding with client's store name
3. `css/style.css` — update `--gold`, `--charcoal`, `--cream` variables to match client's brand
4. `js/ginchy-widget.js` — line 1: update `API` constant if deploying to a custom domain
5. `pages/` — demo-only hard-coded storefront pages; keep only if you want a mock site, otherwise clients do not need them

---

## LinkedIn demo checklist

Before posting your LinkedIn demo:

- [ ] `netlify dev` runs without errors
- [ ] Widget opens when clicking "Ginchy Gifts 🎁"
- [ ] All 4 steps work including "Other…" custom input
- [ ] Results show with images and "View piece" links work
- [ ] Deployed to Netlify and accessible at a public URL
- [ ] Loom recording done (60 seconds max)
- [ ] Post draft ready (executive summary: problem → demo → stack → link)
