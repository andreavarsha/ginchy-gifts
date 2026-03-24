// Shared nav HTML — injected by each page
function renderNav(activePage) {
  const pages = ['rings','necklaces','earrings','bracelets'];
  const links = pages.map(p =>
    `<li><a href="${p}.html" class="${activePage===p?'active':''}">${p.charAt(0).toUpperCase()+p.slice(1)}</a></li>`
  ).join('');
  return `
<nav>
  <a class="nav-logo" href="../index.html">Lumi<span>è</span>re</a>
  <ul class="nav-links">${links}</ul>
  <div class="nav-right">
    <a class="nav-gift" href="#" onclick="openFinder();return false;">Find a Gift 🎁</a>
  </div>
</nav>`;
}

function renderFinderModal() {
  return `
<div class="finder-overlay" id="finder-overlay">
  <div class="finder-modal">
    <button class="finder-close" onclick="closeFinder()">×</button>
    <p class="finder-modal-title">Find the Perfect Gift</p>
    <p class="finder-modal-sub">4 quick questions. Instant recommendation.</p>
    <div class="w-progress" id="w-dots">
      <div class="w-dot active"></div><div class="w-dot"></div>
      <div class="w-dot"></div><div class="w-dot"></div>
    </div>
    <div class="widget-step active" id="ws-0">
      <p class="w-step-label">Step 1 of 4</p>
      <p class="w-step-q">Who are you shopping for?</p>
      <div class="w-options">
        <button class="w-opt" onclick="wpick(this,'recipient','Partner')">Partner / Spouse</button>
        <button class="w-opt" onclick="wpick(this,'recipient','Mom')">Mom</button>
        <button class="w-opt" onclick="wpick(this,'recipient','Friend')">Friend</button>
        <button class="w-opt" onclick="wpick(this,'recipient','Myself')">Myself</button>
      </div>
      <div class="w-nav"><span></span><button class="w-btn-next" id="wn-0" onclick="wnext()" disabled>Continue</button></div>
    </div>
    <div class="widget-step" id="ws-1">
      <p class="w-step-label">Step 2 of 4</p>
      <p class="w-step-q">What's the occasion?</p>
      <div class="w-options">
        <button class="w-opt" onclick="wpick(this,'occasion','Birthday')">Birthday</button>
        <button class="w-opt" onclick="wpick(this,'occasion','Anniversary')">Anniversary</button>
        <button class="w-opt" onclick="wpick(this,'occasion','Holiday')">Holiday gift</button>
        <button class="w-opt" onclick="wpick(this,'occasion','Just because')">Just because</button>
      </div>
      <div class="w-nav"><button class="w-btn-back" onclick="wprev()">← Back</button><button class="w-btn-next" id="wn-1" onclick="wnext()" disabled>Continue</button></div>
    </div>
    <div class="widget-step" id="ws-2">
      <p class="w-step-label">Step 3 of 4</p>
      <p class="w-step-q">What's your budget?</p>
      <div class="w-options">
        <button class="w-opt" onclick="wpick(this,'budget','Under $100')">Under $100</button>
        <button class="w-opt" onclick="wpick(this,'budget','$100–200')">$100 – $200</button>
        <button class="w-opt" onclick="wpick(this,'budget','$200–400')">$200 – $400</button>
        <button class="w-opt" onclick="wpick(this,'budget','$400+')">$400+</button>
      </div>
      <div class="w-nav"><button class="w-btn-back" onclick="wprev()">← Back</button><button class="w-btn-next" id="wn-2" onclick="wnext()" disabled>Continue</button></div>
    </div>
    <div class="widget-step" id="ws-3">
      <p class="w-step-label">Step 4 of 4</p>
      <p class="w-step-q">What's their style?</p>
      <div class="w-options">
        <button class="w-opt" onclick="wpick(this,'style','Minimalist')">Minimalist</button>
        <button class="w-opt" onclick="wpick(this,'style','Classic')">Classic & timeless</button>
        <button class="w-opt" onclick="wpick(this,'style','Bold')">Bold & statement</button>
        <button class="w-opt" onclick="wpick(this,'style','Bohemian')">Bohemian</button>
      </div>
      <div class="w-nav"><button class="w-btn-back" onclick="wprev()">← Back</button><button class="w-btn-next" id="wn-3" onclick="wshow()" disabled>Find my gift →</button></div>
    </div>
    <div class="widget-step" id="ws-result">
      <p class="w-step-label" id="w-context"></p>
      <p class="w-step-q">Your perfect picks</p>
      <div id="w-recs"></div>
      <button class="w-restart" onclick="wreset()">Start over</button>
    </div>
  </div>
</div>`;
}

function renderFooter() {
  return `
<footer>
  <div class="footer-top">
    <div class="footer-brand">
      <span class="footer-logo">Lumière</span>
      <p>Fine jewelry handcrafted in 14k and 18k gold. Ethically sourced gemstones. Designed to be worn for generations.</p>
    </div>
    <div class="footer-col">
      <h4>Collections</h4>
      <ul>
        <li><a href="rings.html">Rings</a></li>
        <li><a href="necklaces.html">Necklaces</a></li>
        <li><a href="earrings.html">Earrings</a></li>
        <li><a href="bracelets.html">Bracelets</a></li>
      </ul>
    </div>
    <div class="footer-col">
      <h4>Service</h4>
      <ul>
        <li><a href="#">Sizing guide</a></li>
        <li><a href="#">Care instructions</a></li>
        <li><a href="#">Returns</a></li>
        <li><a href="#">Gift wrapping</a></li>
      </ul>
    </div>
    <div class="footer-col">
      <h4>About</h4>
      <ul>
        <li><a href="#">Our story</a></li>
        <li><a href="#">Sustainability</a></li>
        <li><a href="#">Press</a></li>
        <li><a href="#">Contact</a></li>
      </ul>
    </div>
  </div>
  <div class="footer-bottom">
    <span>© 2025 Lumière Jewels. Demo store.</span>
    <span>Built with Claude AI · Gift finder powered by Anthropic</span>
  </div>
</footer>`;
}
