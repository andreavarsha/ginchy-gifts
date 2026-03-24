# Ginchy Gifts — Product & code guide (A → Z)

Use this doc to remember **what you actually sell**, how the **Lumière demo** works, and how a **real client site** would differ. **`README.md`** stays the hands-on setup checklist; this file is the **mental model**.

---

## What you’re actually building

| Piece | What it is |
|--------|------------|
| **The product** | **Widget** (`ginchy-widget.js`) + **recommend API** (Netlify function) + **catalog data** (tagged JSON bundled with the function). |
| **Not the product** | The fake **Lumière Jewels** storefront (`index.html`, `pages/`, `main.js`, etc.) — that exists only to **demo** the widget in a believable jewelry site. |

You can ship Ginchy **without** shipping the demo HTML: clients only need a **script tag** and your **hosted backend** (see [Part B](#part-b--client-integration-production)).

---

## Technical terms (quick glossary)

Read these once; they’re reused below.

| Term | Plain meaning |
|------|----------------|
| **Origin** | The scheme + host + port of a URL, e.g. `https://yoursite.netlify.app`. Two pages are **same-origin** only if all three match. |
| **Relative URL** | A path like `/.netlify/functions/recommend` or `js/ginchy-widget.js`. The browser resolves it against the **current page’s origin** (the site you’re on). |
| **Absolute URL** | Full address, e.g. `https://yoursite.netlify.app/.netlify/functions/recommend`. Always hits that host, no matter which website loaded the script. |
| **POST** | An HTTP request that **sends a body** (here: JSON with quiz answers). The widget uses `fetch(..., { method: 'POST', body: JSON... })`. |
| **Serverless function** | Code that runs **on the server** when a URL is hit — here, `recommend.mjs`. It can read secret env vars and local files; the browser cannot. |
| **CORS (Cross-Origin Resource Sharing)** | Browsers block random sites from calling APIs on **other** origins unless the **API server** allows it. Our function sends headers like `Access-Control-Allow-Origin: *` so a **client’s domain** may call **your** Netlify function. |
| **API key safety** | `ANTHROPIC_API_KEY` lives only in **Netlify env** (or your machine for dev). The widget never contains it; only the function uses it to call Claude. |

---

# Part A — Demo / mock (this repo)

This section describes **only** how things work **inside this project** for Lumière.

## A.1 What the demo includes

- **`index.html`** — Homepage with nav, hero, categories.
- **`pages/*.html`** — Category listings plus hard-coded mock product detail pages for all 36 catalog items.
- **`js/main.js`**, **`js/components.js`**, **`css/style.css`** — Normal site behavior (nav, product grids, styling).
- **`js/ginchy-widget.js`** — The **real product**; loaded **alongside** the site, not imported by `main.js`.

The widget does **not** read the DOM or share state with `main.js`. It’s a separate script that **injects** its own button and modal when it runs.

### Demo homepage (`index.html`) vs `products.csv`

The **Our Collections** category tiles, **Featured pieces**, and **hero** image on `index.html` are **static HTML** — they are **not** built from `products.csv`. The same is true for the category listing pages and the `pages/product-*.html` detail pages. Only the **widget + Netlify function** read the JSON catalog.

So when you replace the catalog in CSV and regenerate tags, the **recommendations** update, but the **mock storefront HTML** stays whatever is hard-coded until you edit it.

**Practical sync:** For this POC, the current Lumière storefront was manually updated once so the homepage, category pages, and product detail pages match the current CSV. If the catalog changes again later, you would manually edit those HTML files again if you want the mock site to mirror the new catalog.

The hero image can be an **`https://...`** URL or a **project-relative static path** (for example `data/hero.jpg` when served by Netlify/static hosting). A local **`file://`** or raw **`C:\...`** path will not load in the browser.

## A.2 How the widget is “connected” to the demo store

**Connection is only:**

1. **Script tag** — Demo pages include the widget, e.g.  
   - Root: `<script src="js/ginchy-widget.js"></script>`  
   - Under `pages/`: `<script src="../js/ginchy-widget.js"></script>`  
2. **Same Netlify app** — You run `netlify dev` or deploy this repo. The page and the function share one **origin**, so a **relative** API path works (next section).
3. **Catalog links** — In `data/*.json`, each product has **`product_url`** (e.g. `/pages/product-ring-1.html`). The API returns that to the widget; **“View piece →”** sends users to **your hard-coded demo** product pages. That’s data, not code wiring.

There is **no** special integration between `main.js` and the widget.

## A.3 Why `API = '/.netlify/functions/recommend'` works here

In `ginchy-widget.js`, the backend URL is:

```js
const API = '/.netlify/functions/recommend';
```

That means: “call **this same website’s** function path.”

- On `http://localhost:8888/index.html` → POST goes to `http://localhost:8888/.netlify/functions/recommend` ✅  
- On `https://your-demo.netlify.app/...` → POST goes to `https://your-demo.netlify.app/.netlify/functions/recommend` ✅  

So for the **demo**, one deploy serves **static pages + function + catalog**; relative URL is fine.

## A.4 “Shop by category” (Rings, Necklaces, …)

After suggestions, the widget shows **Shop by category** with four links. That block is **hardcoded HTML** in `ginchy-widget.js`, **not** from the AI or catalog.

On init, `wireCategoryLinks()` sets each `href` using `categoryHref(slug)` so links work from **home** (`pages/rings.html`) vs from **`/pages/`** (`rings.html`). It only navigates within **this** fake site.

**Client note:** On a real store you’d **change or remove** this section and point links at **their** collection URLs (or hide it).

## A.5 What you do **not** give a client from the demo

You don’t need to give them `index.html`, `pages/`, or `main.js` unless you want a full site clone. The **sellable** pieces are: hosted **`ginchy-widget.js`**, hosted **`recommend`** endpoint, and **their** catalog in your deploy (or equivalent). The hard-coded Lumière product pages are demo-only.

---

# Part B — Client integration (production)

This section is how Ginchy works when the **store is someone else’s website** (Shopify, Squarespace, custom domain, etc.).

## B.1 What the client actually does

1. Paste **one** `<script>` tag (provided by you) near the end of their layout — same idea as Google Analytics or a chat widget.
2. Optionally adjust theme settings if their platform blocks third-party scripts (rare on paid plans).

They **do not** run Node, Netlify CLI, or your repo on their servers.

## B.2 The problem: relative API URL on another domain

If the **page** is `https://client-jewelry.com` but your function lives on `https://ginchy-client.netlify.app`, then:

- Relative path `/.netlify/functions/recommend` becomes  
  `https://client-jewelry.com/.netlify/functions/recommend` → **404** (unless they somehow host your function, which they don’t).

So for **cross-site** embedding you must point the widget at an **absolute** URL:

`https://<your-deployment>.netlify.app/.netlify/functions/recommend`

That requires a **one-line change** in `ginchy-widget.js` (the `API` constant), or a small config pattern (e.g. `data-api` on the script tag) if you add it later.

## B.3 CORS — why cross-site POST can work

Browsers enforce **same-origin** rules for scripts calling APIs. Your **`recommend`** function responds with permissive CORS headers (see `netlify.toml`) so **client.com**’s JavaScript is allowed to **POST** to **your** Netlify URL. Without that, the browser would block the response.

## B.4 Where the catalog lives

The **catalog never ships inside the client’s HTML**. It’s **bundled with the function** at deploy time (`included_files` in `netlify.toml` reads `data/products.json` and `data/products-tagged.json`).

Per client you typically:

1. Fill **`data/products.csv`** with **their** SKUs, prices, images, descriptions.
2. Set **`product_url`** to **their** real product pages (`https://client.com/products/...` or relative paths on **their** site if the script runs there — usually absolute URLs are safest).
3. Run **`tag-products.mjs`**, sync, **deploy** that Netlify site.

When users click **View piece**, they go to **the client’s** PDP, not Lumière.

## B.5 One deploy per client vs one deploy for many

- **Simplest:** One Netlify site per client — isolated catalog, env, branding, widget variant.
- **Multi-tenant** (one backend, many catalogs) is a **bigger product change** (routing by API key, domain, or path) — not how this repo works out of the box.

## B.6 What to customize for each client

| Item | Action |
|------|--------|
| **API `API` constant** | Use absolute URL to **their** Ginchy deployment’s `recommend` function. |
| **Script `src`** | Point to **your** hosted `ginchy-widget.js` (same deploy as the function, or CDN). |
| **Catalog** | Their products + **their** `product_url`s. |
| **Branding** | Colors/copy in `ginchy-widget.js`; store name string in `buildSystemPrompt` in `recommend.mjs`. |
| **Shop by category** | Replace `categoryHref` / link list with **their** collection URLs, or remove. |

---

# Shared architecture (demo + client)

## The three layers

| Layer | Role | Main files |
|--------|------|------------|
| **Storefront** *(demo only in this repo)* | Static pages, nav, grids, hard-coded PDPs | `index.html`, `pages/`, `css/`, `js/main.js`, `components.js` |
| **Widget (browser)** | Quiz UI, POST answers, render cards | `js/ginchy-widget.js` |
| **API (server)** | Load catalog, call Claude | `netlify/functions/recommend.mjs` |

## End-to-end flow (quiz → picks)

1. User opens a page that loaded `ginchy-widget.js`.
2. User completes 4 steps; widget **POST**s JSON to the **`API`** URL.
3. **`recommend.mjs`** loads catalog from disk, normalises answers (`SYNONYM_MAP`), builds prompt with every product + tags, calls **Claude**, parses JSON.
4. Widget shows 2 cards; **Show me different picks** shows the other 2 (same response).

## Why there are two AI steps

| Step | When | Purpose |
|------|------|--------|
| **Tagging** | You run `tag-products.mjs` locally | Label each product (image + text) → `products-tagged.json`. |
| **Recommend** | Each quiz submit | Match **this** customer to **4** products using tags + descriptions. |

## Data files

| File | Role |
|------|------|
| `data/products.csv` | Editable catalog source. |
| `data/products.json` | From `npm run csv`. |
| `data/products-tagged.json` | From tagger; **preferred** by `recommend` if present. |

The Lumière HTML pages are **not** generated from these files at runtime. They are a separate static mock layer.

**Note:** `npm run csv` does **not** update `products-tagged.json`. Replacing the catalog means regenerate tags (see README). It also does **not** update the mock storefront HTML.

## Tag alignment

Keep in sync: **`tag-products.mjs`** (allowed labels) · **`ginchy-widget.js`** (button labels) · **`recommend.mjs`** (`SYNONYM_MAP`).

## Commands (short)

| Goal | Command |
|------|---------|
| CSV → JSON | `npm run csv` |
| Clean slate JSON + rebuild from CSV | `npm run catalog:reset-json` (removes `products.json` and `products-tagged.json`, then CSV → JSON) |
| Same ids, new images/prices in CSV | `npm run csv` then **`npm run catalog:merge-tagged`** (no API) — `recommend` reads `products-tagged.json`, which otherwise keeps **old** `image_url` until merged or re-tagged |
| Tag all | `node --env-file=.env tag-products.mjs` |
| Tag incomplete only | `node --env-file=.env tag-products.mjs --new-only` |
| Sync tagged → JSON + CSV | `npm run catalog:sync-tagged` |

Full list: **README.md**.

## Local dev

`netlify dev` — static files + functions on one origin (relative `API` works for **this** repo’s demo).

## Deploy checklist

Netlify **Functions** env: `ANTHROPIC_API_KEY`. Catalog included via `netlify.toml` `included_files`.

---

## Troubleshooting

| Symptom | Likely cause |
|---------|----------------|
| Widget works on demo, fails on client site | `API` still **relative** — use **absolute** URL to your Netlify function. |
| CORS / network errors | Rare if function sends `Access-Control-Allow-Origin`; confirm URL is correct. |
| Wrong products | Stale `products-tagged.json` or wrong catalog deploy. |
| No function locally | Use `netlify dev`, not opening `index.html` as a file. |

---

## Quick reference — repo layout

```
ginchy-gifts-cursor/
├── data/                      # Catalog — what recommend.mjs reads (after deploy)
├── netlify/functions/recommend.mjs
├── netlify.toml
├── js/ginchy-widget.js        # THE widget (product)
├── js/main.js                 # Demo site only
├── tag-products.mjs           # Offline AI tagging
├── index.html, pages/         # Demo store only
├── README.md                  # Commands & setup
└── GUIDE.md                   # This file — concepts & demo vs client
```

---

## Relationship to `README.md`

| Doc | Use it for |
|-----|------------|
| **README.md** | Install Node, env, `netlify dev`, npm scripts, deploy steps. |
| **GUIDE.md** | **Demo vs client**, URLs, glossary, architecture, “what is the real product.” |

Read **README** to run the project; read **GUIDE** when you explain or integrate Ginchy for someone else (or future you).
