// =============================================
// GIFT FINDER WIDGET (shared across all pages)
// =============================================
const CATALOG_DATA = {
  rings: [
    { name: 'Soleil Solitaire Ring', price: '$340', url: '../pages/product-ring-1.html' },
    { name: 'Pétale Stacking Set', price: '$124', url: '../pages/product-ring-2.html' },
    { name: 'Lumière Pavé Band', price: '$210', url: '../pages/product-ring-3.html' }
  ],
  necklaces: [
    { name: 'Larme Pearl Pendant', price: '$195', url: '../pages/product-necklace-1.html' },
    { name: 'Étoile Collar Necklace', price: '$420', url: '../pages/product-necklace-2.html' },
    { name: 'Fil d\'Or Chain', price: '$285', url: '../pages/product-necklace-3.html' }
  ],
  earrings: [
    { name: 'Goutte Drop Earrings', price: '$158', url: '../pages/product-earring-1.html' },
    { name: 'Perle Freshwater Studs', price: '$95', url: '../pages/product-earring-2.html' },
    { name: 'Arc Sculptural Hoops', price: '$178', url: '../pages/product-earring-3.html' }
  ],
  bracelets: [
    { name: 'Ondine Hammered Bangle', price: '$89', url: '../pages/product-bracelet-1.html' },
    { name: 'Chaîne Delicate Bracelet', price: '$145', url: '../pages/product-bracelet-2.html' },
    { name: 'Gemme Tennis Bracelet', price: '$390', url: '../pages/product-bracelet-3.html' }
  ]
};

const RECS = {
  Minimalist: {
    desc: 'Clean lines, understated elegance, made for everyday.',
    items: ['Pétale Stacking Set', 'Fil d\'Or Chain', 'Perle Freshwater Studs', 'Ondine Hammered Bangle']
  },
  Classic: {
    desc: 'Timeless designs that never go out of style.',
    items: ['Soleil Solitaire Ring', 'Larme Pearl Pendant', 'Goutte Drop Earrings', 'Chaîne Delicate Bracelet']
  },
  Bold: {
    desc: 'Statement pieces that start conversations.',
    items: ['Étoile Collar Necklace', 'Gemme Tennis Bracelet', 'Arc Sculptural Hoops', 'Lumière Pavé Band']
  },
  Bohemian: {
    desc: 'Organic shapes and a free-spirited aesthetic.',
    items: ['Ondine Hammered Bangle', 'Goutte Drop Earrings', 'Fil d\'Or Chain', 'Perle Freshwater Studs']
  }
};

function findProductByName(name) {
  for (const cat of Object.values(CATALOG_DATA)) {
    const found = cat.find(p => p.name === name);
    if (found) return found;
  }
  return null;
}

const wans = {};
let wcur = 0;

function wpick(btn, key, val) {
  wans[key] = val;
  btn.closest('.w-options').querySelectorAll('.w-opt').forEach(b => b.classList.remove('sel'));
  btn.classList.add('sel');
  const nb = document.getElementById('wn-' + wcur);
  if (nb) nb.disabled = false;
}

function wupdatedots() {
  const dots = document.querySelectorAll('.w-dot');
  dots.forEach((d, i) => {
    d.className = 'w-dot' + (i < wcur ? ' done' : i === wcur ? ' active' : '');
  });
}

function wnext() {
  document.getElementById('ws-' + wcur).classList.remove('active');
  wcur++;
  document.getElementById('ws-' + wcur).classList.add('active');
  wupdatedots();
}

function wprev() {
  document.getElementById('ws-' + wcur).classList.remove('active');
  wcur--;
  document.getElementById('ws-' + wcur).classList.add('active');
  wupdatedots();
}

function wshow() {
  document.getElementById('ws-3').classList.remove('active');
  document.getElementById('ws-result').classList.add('active');
  document.getElementById('w-dots').innerHTML = '';

  const style = wans.style || 'Classic';
  const rec = RECS[style];
  const picks = rec.items.slice(0, 2).map(name => findProductByName(name)).filter(Boolean);

  document.getElementById('w-context').textContent =
    'For ' + (wans.recipient || 'them') + ' · ' + (wans.occasion || 'Special occasion') + ' · ' + (wans.budget || 'Any budget');

  const container = document.getElementById('w-recs');
  container.innerHTML = '';
  picks.forEach((p, i) => {
    const el = document.createElement('div');
    el.className = 'w-rec';
    el.innerHTML = `
      <p class="w-rec-tag">${i === 0 ? 'Top pick' : 'Also love'}</p>
      <p class="w-rec-name">${p.name}</p>
      <p class="w-rec-desc">${rec.desc}</p>
      <div class="w-rec-footer">
        <span class="w-rec-price">${p.price}</span>
        <a class="w-rec-link" href="${p.url}">View piece →</a>
      </div>`;
    container.appendChild(el);
  });
}

function wreset() {
  wcur = 0;
  Object.keys(wans).forEach(k => delete wans[k]);
  document.querySelectorAll('.widget-step').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.w-opt').forEach(b => b.classList.remove('sel'));
  document.querySelectorAll('.w-btn-next').forEach(b => b.disabled = true);
  document.getElementById('ws-0').classList.add('active');
  const dotsEl = document.getElementById('w-dots');
  dotsEl.innerHTML = '';
  for (let i = 0; i < 4; i++) {
    const d = document.createElement('div');
    d.className = 'w-dot' + (i === 0 ? ' active' : '');
    dotsEl.appendChild(d);
  }
}

function openFinder() {
  document.getElementById('finder-overlay').classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeFinder() {
  document.getElementById('finder-overlay').classList.remove('open');
  document.body.style.overflow = '';
}

// Size selector
function selectSize(btn) {
  btn.closest('.size-options').querySelectorAll('.size-btn').forEach(b => b.classList.remove('sel'));
  btn.classList.add('sel');
}

// Gallery thumbs
function switchGallery(src, thumb) {
  document.getElementById('main-img').src = src;
  document.querySelectorAll('.gallery-thumb').forEach(t => t.classList.remove('active'));
  thumb.classList.add('active');
}

// Cart notification
function addToCart(name) {
  const note = document.createElement('div');
  note.style.cssText = 'position:fixed;bottom:6rem;left:50%;transform:translateX(-50%);background:#1C1A17;color:#FAF8F3;padding:0.75rem 1.75rem;font-family:Jost,sans-serif;font-size:0.75rem;letter-spacing:0.1em;z-index:900;animation:fadeUp 0.3s ease;';
  note.textContent = '✓  Added to cart — ' + name;
  document.body.appendChild(note);
  setTimeout(() => note.remove(), 2800);
}

document.addEventListener('DOMContentLoaded', () => {
  // Close finder on overlay click
  const overlay = document.getElementById('finder-overlay');
  if (overlay) {
    overlay.addEventListener('click', e => {
      if (e.target === overlay) closeFinder();
    });
  }
});
