// ginchy-widget.js — Ginchy Gifts v1.0
// Drop into any page with: <script src="/js/ginchy-widget.js"></script>

(function () {
  const API = '/.netlify/functions/recommend';

  /** Category page URLs: from site root use pages/*.html; from /pages/* use *.html */
  function categoryHref(slug) {
    const path = window.location.pathname || '';
    const inPagesFolder = /\/pages\//.test(path);
    return (inPagesFolder ? '' : 'pages/') + slug + '.html';
  }

  const QUESTIONS = [
    { key:'recipient', step:'1', q:"Who are you shopping for?",
      opts:['Wife','Mom','Friend (Female)','All'],
      custom:true, placeholder:'Other — e.g. grandma, teacher, myself…' },
    { key:'occasion', step:'2', q:"What\u2019s the occasion?",
      opts:['Birthday','Anniversary','Holiday gift','Just because','All'],
      custom:true, placeholder:'e.g. graduation, promotion, Valentine\u2019s, Mother\u2019s Day\u2026' },
    { key:'budget', step:'3', q:"What\u2019s your budget?",
      opts:['Under \$100','\$100\u2013200','\$200\u2013400','\$400+','All'],
      custom:false },
    { key:'style', step:'4', q:"What\u2019s their style?",
      opts:['Minimalist','Classic & timeless','Bold & statement','Bohemian','All'],
      custom:true, placeholder:'e.g. dainty, romantic, modern, vintage, edgy\u2026' }
  ];

  const S = { step:0, answers:{}, customs:{}, results:[], shown:0, loading:false };

  // ── STYLES ──────────────────────────────────────────────────────────────────
  const css = document.createElement('style');
  css.textContent = `
#gg-overlay{display:none;position:fixed;inset:0;z-index:9000;background:rgba(28,26,23,.6);align-items:center;justify-content:center;padding:1rem}
#gg-overlay.open{display:flex}
#gg-modal{background:#1C1A17;width:100%;max-width:500px;max-height:92vh;overflow-y:auto;position:relative;padding:2rem 2rem 1.5rem;border:0.5px solid rgba(201,168,76,.3)}
/* Match scrollbar styling with widget palette */
#gg-modal{scrollbar-width:thin;scrollbar-color:rgba(201,168,76,.55) rgba(250,248,243,.06)}
#gg-modal::-webkit-scrollbar{width:10px}
#gg-modal::-webkit-scrollbar-track{background:rgba(250,248,243,.06)}
#gg-modal::-webkit-scrollbar-thumb{background:linear-gradient(180deg,rgba(201,168,76,.75),rgba(201,168,76,.5));border:2px solid rgba(28,26,23,.95);border-radius:8px}
#gg-modal::-webkit-scrollbar-thumb:hover{background:linear-gradient(180deg,rgba(232,213,163,.95),rgba(201,168,76,.7))}
#gg-close{position:absolute;top:1rem;right:1.1rem;background:none;border:none;color:rgba(250,248,243,.3);font-size:1.5rem;cursor:pointer;line-height:1;font-family:inherit;transition:color .2s}
#gg-close:hover{color:rgba(250,248,243,.8)}
.gg-wordmark{font-size:.65rem;letter-spacing:.28em;text-transform:uppercase;color:rgba(201,168,76,.7);margin-bottom:.35rem;font-family:'Jost',sans-serif}
.gg-title{font-family:'Cormorant Garamond',serif;font-size:1.75rem;font-weight:300;color:#FAF8F3;margin-bottom:.25rem;line-height:1.15}
.gg-sub{font-size:.77rem;color:rgba(250,248,243,.35);margin-bottom:1.4rem;font-family:'Jost',sans-serif}
.gg-prog{display:flex;gap:4px;margin-bottom:1.4rem}
.gg-dot{height:2px;flex:1;background:rgba(201,168,76,.15);transition:background .3s;border-radius:1px}
.gg-dot.done{background:rgba(201,168,76,.55)}
.gg-dot.active{background:#C9A84C}
.gg-step{display:none}.gg-step.on{display:block}
.gg-lbl{font-size:.6rem;letter-spacing:.2em;text-transform:uppercase;color:rgba(201,168,76,.65);margin-bottom:.35rem;font-family:'Jost',sans-serif}
.gg-q{font-family:'Cormorant Garamond',serif;font-size:1.3rem;font-weight:300;color:#FAF8F3;margin-bottom:1rem}
.gg-opts{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-bottom:.7rem}
.gg-opt{background:transparent;border:0.5px solid rgba(201,168,76,.22);color:rgba(250,248,243,.58);font-family:'Jost',sans-serif;font-size:.79rem;padding:.62rem .85rem;cursor:pointer;text-align:left;transition:all .15s}
.gg-opt:hover{border-color:#C9A84C;color:#FAF8F3}
.gg-opt.sel{border-color:#C9A84C;background:rgba(201,168,76,.1);color:#E8D5A3;border-width:1px}
.gg-opt.all{font-style:italic;opacity:.65}.gg-opt.all.sel{opacity:1}
.gg-custom-row{display:none;gap:7px;margin-bottom:.85rem}.gg-custom-row.show{display:flex}
.gg-input{flex:1;background:transparent;border:0.5px solid rgba(201,168,76,.25);color:#FAF8F3;font-family:'Jost',sans-serif;font-size:.79rem;padding:.58rem .85rem;outline:none;transition:border-color .15s}
.gg-input::placeholder{color:rgba(250,248,243,.25)}
.gg-input:focus{border-color:#C9A84C}
.gg-use-btn{background:rgba(201,168,76,.14);border:0.5px solid rgba(201,168,76,.35);color:#E8D5A3;font-family:'Jost',sans-serif;font-size:.72rem;padding:0 1rem;cursor:pointer;white-space:nowrap;transition:all .15s}
.gg-use-btn:hover{background:rgba(201,168,76,.25)}
.gg-nav{display:flex;justify-content:space-between;align-items:center;margin-top:.25rem}
.gg-next{background:#C9A84C;color:#1C1A17;border:none;font-family:'Jost',sans-serif;font-size:.67rem;font-weight:500;letter-spacing:.15em;text-transform:uppercase;padding:.62rem 1.5rem;cursor:pointer;transition:background .15s}
.gg-next:hover{background:#E8D5A3}
.gg-next:disabled{background:rgba(201,168,76,.14);color:rgba(250,248,243,.22);cursor:default}
.gg-back{background:none;border:none;font-size:.7rem;color:rgba(250,248,243,.28);cursor:pointer;font-family:'Jost',sans-serif;transition:color .15s}
.gg-back:hover{color:rgba(250,248,243,.7)}
.gg-loading{text-align:center;padding:2.5rem 0}
.gg-loading-text{font-family:'Cormorant Garamond',serif;font-size:1.15rem;font-weight:300;color:rgba(250,248,243,.5);margin-bottom:1rem}
.gg-dots{display:flex;gap:6px;justify-content:center}
.gg-ldot{width:6px;height:6px;border-radius:50%;background:rgba(201,168,76,.45);animation:ggP 1.2s ease-in-out infinite}
.gg-ldot:nth-child(2){animation-delay:.2s}.gg-ldot:nth-child(3){animation-delay:.4s}
@keyframes ggP{0%,100%{opacity:.25;transform:scale(.8)}50%{opacity:1;transform:scale(1)}}
.gg-ctx{font-size:.58rem;letter-spacing:.13em;text-transform:uppercase;color:rgba(250,248,243,.3);margin-bottom:.45rem;font-family:'Jost',sans-serif}
.gg-result-title{font-family:'Cormorant Garamond',serif;font-size:1.35rem;font-weight:300;color:#FAF8F3;margin-bottom:1rem}
.gg-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:.85rem}
.gg-card{background:rgba(250,248,243,.03);border:0.5px solid rgba(201,168,76,.22);overflow:hidden;transition:border-color .2s}
.gg-card:hover{border-color:rgba(201,168,76,.55)}
.gg-img{width:100%;aspect-ratio:1;object-fit:cover;display:block;background:rgba(250,248,243,.05)}
.gg-body{padding:9px 10px 11px}
.gg-tag{font-size:.57rem;letter-spacing:.14em;text-transform:uppercase;color:#C9A84C;margin-bottom:3px;font-family:'Jost',sans-serif}
.gg-name{font-family:'Cormorant Garamond',serif;font-size:.98rem;font-weight:400;color:#FAF8F3;margin-bottom:2px;line-height:1.25}
.gg-price{font-size:.76rem;color:rgba(250,248,243,.45);margin-bottom:4px;font-family:'Jost',sans-serif}
.gg-reason{font-size:.7rem;color:rgba(250,248,243,.35);line-height:1.5;margin-bottom:7px;font-family:'Jost',sans-serif;font-style:italic}
.gg-cta{display:block;width:100%;padding:7px;text-align:center;background:rgba(201,168,76,.1);border:0.5px solid rgba(201,168,76,.35);color:#E8D5A3;font-family:'Jost',sans-serif;font-size:.63rem;font-weight:500;letter-spacing:.12em;text-transform:uppercase;text-decoration:none;cursor:pointer;transition:background .15s}
.gg-cta:hover{background:rgba(201,168,76,.22)}
.gg-more{width:100%;background:transparent;border:0.5px solid rgba(201,168,76,.2);color:rgba(250,248,243,.4);font-family:'Jost',sans-serif;font-size:.7rem;padding:.62rem;cursor:pointer;transition:all .15s;margin-bottom:.45rem;letter-spacing:.05em}
.gg-more:hover{border-color:rgba(201,168,76,.45);color:rgba(250,248,243,.75)}
.gg-more:disabled{opacity:.28;cursor:default}
.gg-restart{width:100%;background:none;border:none;font-size:.6rem;letter-spacing:.1em;text-transform:uppercase;color:rgba(250,248,243,.18);cursor:pointer;padding:.45rem;font-family:'Jost',sans-serif;transition:color .15s}
.gg-restart:hover{color:rgba(250,248,243,.45)}
.gg-error{text-align:center;padding:2rem 0;color:rgba(250,248,243,.4);font-family:'Jost',sans-serif;font-size:.85rem}
.gg-err-hint{max-width:280px;margin-left:auto;margin-right:auto}
.gg-float{position:fixed;bottom:2rem;right:2rem;z-index:8000;background:#1C1A17;color:#FAF8F3;border:0.5px solid rgba(201,168,76,.38);font-family:'Jost',sans-serif;font-size:.68rem;font-weight:400;letter-spacing:.13em;text-transform:uppercase;padding:.88rem 1.6rem;cursor:pointer;transition:all .2s;display:flex;align-items:center;gap:.5rem;box-shadow:0 4px 24px rgba(0,0,0,.25)}
.gg-float:hover{border-color:#C9A84C;background:#2C2A27}
.gg-prev{width:100%;background:transparent;border:0.5px solid rgba(201,168,76,.25);color:rgba(250,248,243,.55);font-family:'Jost',sans-serif;font-size:.68rem;padding:.55rem .75rem;cursor:pointer;margin-bottom:.5rem;letter-spacing:.04em;transition:all .15s;display:none}
.gg-prev.show{display:block}
.gg-prev:hover{border-color:rgba(201,168,76,.5);color:#E8D5A3}
.gg-browse{margin-top:.75rem;margin-bottom:.65rem;padding-top:.85rem;border-top:0.5px solid rgba(201,168,76,.2)}
.gg-browse-lbl{font-size:.58rem;letter-spacing:.18em;text-transform:uppercase;color:rgba(201,168,76,.6);margin-bottom:.6rem;font-family:'Jost',sans-serif;text-align:center}
.gg-browse-grid{display:grid;grid-template-columns:1fr 1fr;gap:7px}
.gg-cat{display:block;text-align:center;padding:.58rem .35rem;background:rgba(201,168,76,.08);border:0.5px solid rgba(201,168,76,.28);color:rgba(250,248,243,.82);font-family:'Jost',sans-serif;font-size:.69rem;letter-spacing:.04em;text-decoration:none;transition:all .15s;border-radius:1px}
.gg-cat:hover{border-color:#C9A84C;background:rgba(201,168,76,.14);color:#FAF8F3}
  `;
  document.head.appendChild(css);

  // ── BUILD HTML ───────────────────────────────────────────────────────────────
  function build() {
    // Many demo pages already provide their own "Find gift" trigger; avoid duplicate floating buttons.
    const hasExistingTrigger = !!document.querySelector('[onclick*="GG.open"], .finder-float-btn, .nav-gift');
    const floatButton = hasExistingTrigger ? '' : '<button class="gg-float" id="gg-float" onclick="GG.open()">🎁 Ginchy Gifts</button>';

    const dots = QUESTIONS.map((_,i) => `<div class="gg-dot${i===0?' active':''}"></div>`).join('');

    const steps = QUESTIONS.map((q,i) => {
      const opts = q.opts.map(o =>
        `<button class="gg-opt${o==='All'?' all':''}" onclick="GG.pick(this,'${q.key}','${o.replace(/'/g,"\\'")}',${i})">${o}</button>`
      ).join('');

      const customRow = q.custom ? `
        <div class="gg-custom-row" id="gg-cr-${i}">
          <input class="gg-input" id="gg-ci-${i}" placeholder="${q.placeholder||'Type your answer\u2026'}"
            onkeydown="if(event.key==='Enter')GG.useCustom(${i},'${q.key}')">
          <button class="gg-use-btn" onclick="GG.useCustom(${i},'${q.key}')">Use \u2192</button>
        </div>` : '';

      const back = i > 0 ? `<button class="gg-back" onclick="GG.back()">← Back</button>` : '<span></span>';
      const nextFn = i < QUESTIONS.length-1 ? `GG.next()` : `GG.fetch()`;

      return `<div class="gg-step${i===0?' on':''}" id="gg-s${i}">
        <p class="gg-lbl">Step ${q.step} of ${QUESTIONS.length}</p>
        <p class="gg-q">${q.q}</p>
        <div class="gg-opts">${opts}
          ${q.custom?`<button class="gg-opt" id="gg-ob-${i}" onclick="GG.showCustom(${i})">Other\u2026</button>`:''}
        </div>
        ${customRow}
        <div class="gg-nav">${back}<button class="gg-next" id="gg-n${i}" onclick="${nextFn}" disabled>${i<QUESTIONS.length-1?'Continue':'Find my gift \u2192'}</button></div>
      </div>`;
    }).join('');

    document.body.insertAdjacentHTML('beforeend', `
      ${floatButton}

      <div id="gg-overlay" onclick="GG.bgClick(event)">
        <div id="gg-modal">
          <button id="gg-close" onclick="GG.close()">×</button>
          <p class="gg-wordmark">Ginchy Gifts · AI-Powered</p>
          <p class="gg-title">Find the Perfect Gift</p>
          <p class="gg-sub">4 questions · 60 seconds · perfect recommendation</p>
          <div class="gg-prog" id="gg-prog">${dots}</div>
          ${steps}
          <div class="gg-step" id="gg-sload">
            <div class="gg-loading">
              <p class="gg-loading-text">Finding your perfect pieces\u2026</p>
              <div class="gg-dots"><div class="gg-ldot"></div><div class="gg-ldot"></div><div class="gg-ldot"></div></div>
            </div>
          </div>
          <div class="gg-step" id="gg-sresult">
            <p class="gg-ctx" id="gg-ctx"></p>
            <p class="gg-result-title">Your perfect picks</p>
            <div class="gg-grid" id="gg-grid"></div>
            <div class="gg-browse" id="gg-browse">
              <p class="gg-browse-lbl">Shop by category</p>
              <div class="gg-browse-grid">
                <a class="gg-cat" id="gg-cat-rings" href="#">Rings</a>
                <a class="gg-cat" id="gg-cat-necklaces" href="#">Necklaces</a>
                <a class="gg-cat" id="gg-cat-earrings" href="#">Earrings</a>
                <a class="gg-cat" id="gg-cat-bracelets" href="#">Bracelets</a>
              </div>
            </div>
            <button type="button" class="gg-prev" id="gg-prev" onclick="GG.prevPicks()">\u2190 Previous picks</button>
            <button type="button" class="gg-more" id="gg-more" onclick="GG.more()">Show me different picks \u2192</button>
            <button type="button" class="gg-restart" onclick="GG.restart()">Start over</button>
          </div>
          <div class="gg-step" id="gg-serr">
            <div class="gg-error"><p>Something went wrong.</p>
              <p id="gg-err-hint" class="gg-err-hint" style="display:none;font-size:.72rem;color:rgba(250,248,243,.35);margin-top:.75rem;line-height:1.45"></p>
              <button class="gg-restart" style="margin-top:1rem" onclick="GG.restart()">Try again</button></div>
          </div>
        </div>
      </div>
    `);
  }

  // ── LOGIC ────────────────────────────────────────────────────────────────────
  const TAGS = ['Top pick','Also love','Hidden gem','Great value'];

  window.GG = {
    open()  { document.getElementById('gg-overlay').classList.add('open'); document.body.style.overflow='hidden'; this.ga('widget_opened',{}); },
    close() { document.getElementById('gg-overlay').classList.remove('open'); document.body.style.overflow=''; },
    bgClick(e){ if(e.target===document.getElementById('gg-overlay')) this.close(); },

    prog() {
      document.querySelectorAll('.gg-dot').forEach((d,i)=>{
        d.className='gg-dot'+(i<S.step?' done':i===S.step?' active':'');
      });
    },

    show(id) { document.querySelectorAll('.gg-step').forEach(s=>s.classList.remove('on')); document.getElementById(id)?.classList.add('on'); },

    pick(btn, key, val, idx) {
      S.answers[key]=val; delete S.customs[key];
      btn.closest('.gg-opts').querySelectorAll('.gg-opt').forEach(b=>b.classList.remove('sel'));
      btn.classList.add('sel');
      const cr=document.getElementById(`gg-cr-${idx}`); if(cr) cr.classList.remove('show');
      document.getElementById(`gg-n${S.step}`).disabled=false;
    },

    showCustom(idx) {
      const cr=document.getElementById(`gg-cr-${idx}`); if(cr){cr.classList.add('show'); document.getElementById(`gg-ci-${idx}`)?.focus();}
      document.querySelectorAll(`#gg-s${idx} .gg-opt`).forEach(b=>b.classList.remove('sel'));
      document.getElementById(`gg-n${S.step}`).disabled=true;
    },

    useCustom(idx, key) {
      const input=document.getElementById(`gg-ci-${idx}`);
      const val=input?.value?.trim(); if(!val) return;
      S.customs[key]=val; S.answers[key]=val;
      const ob=document.getElementById(`gg-ob-${idx}`);
      document.querySelectorAll(`#gg-s${idx} .gg-opt`).forEach(b=>b.classList.remove('sel'));
      if(ob){ob.classList.add('sel'); ob.textContent=`"${val.length>18?val.slice(0,18)+'…':val}"`;}
      document.getElementById(`gg-n${S.step}`).disabled=false;
      this.ga('custom_answer',{question:key,answer:val});
    },

    next() { this.show(`gg-s${++S.step}`); this.prog(); },
    back() { this.show(`gg-s${--S.step}`); this.prog(); },

    async fetch() {
      this.show('gg-sload');
      document.getElementById('gg-prog').style.opacity='0.3';
      S.loading=true; S.results=[]; S.shown=0;
      this.ga('widget_completed', S.answers);

      try {
        const hintEl = document.getElementById('gg-err-hint');
        if (hintEl) { hintEl.style.display = 'none'; hintEl.textContent = ''; }
        const res = await fetch(API, {
          method:'POST', headers:{'Content-Type':'application/json'},
          body: JSON.stringify({ recipient:S.answers.recipient, occasion:S.answers.occasion,
            budget:S.answers.budget, style:S.answers.style, custom_answers:S.customs })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          console.error('Ginchy API error:', res.status, data);
          const hint = data.hint || (data.detail?.error?.message) || (typeof data.detail === 'string' ? data.detail : '');
          if (hintEl && hint) {
            hintEl.textContent = hint;
            hintEl.style.display = 'block';
          }
          throw new Error(data.error || data.message || `HTTP ${res.status}`);
        }
        S.results = data.recommendations || [];
        this.render();
      } catch(e) {
        console.error('Ginchy error:',e);
        this.show('gg-serr');
      }
      S.loading=false;
    },

    render() {
      const slice = S.results.slice(S.shown, S.shown+2);
      if(!slice.length){ this.show('gg-serr'); return; }

      document.getElementById('gg-ctx').textContent =
        `For ${S.answers.recipient||'them'} · ${S.answers.occasion||'Special occasion'} · ${S.answers.budget||'Any budget'}`;

      const grid=document.getElementById('gg-grid'); grid.innerHTML='';
      slice.forEach((r,i)=>{
        const card=document.createElement('div'); card.className='gg-card';
        card.innerHTML=`<img class="gg-img" src="${r.image_url}" alt="${r.name}" loading="lazy" onerror="this.style.background='rgba(250,248,243,.08)'">
          <div class="gg-body">
            <p class="gg-tag">${TAGS[S.shown+i]||'Pick'}</p>
            <p class="gg-name">${r.name}</p>
            <p class="gg-price">$${r.price}</p>
            <p class="gg-reason">${r.reason||r.ai_description||''}</p>
            <a class="gg-cta" href="${r.product_url||'#'}">View piece →</a>
          </div>`;
        grid.appendChild(card);
        this.ga('rec_shown',{product:r.name,rank:S.shown+i+1});
      });

      const hasMore = S.shown+2 < S.results.length;
      const btn=document.getElementById('gg-more');
      btn.disabled=!hasMore;
      btn.textContent=hasMore?'Show me different picks →':'No more picks — start over?';
      const prevBtn=document.getElementById('gg-prev');
      if (prevBtn) prevBtn.classList.toggle('show', S.shown >= 2);
      wireCategoryLinks();
      this.show('gg-sresult');
      document.getElementById('gg-prog').style.display='none';
    },

    more() { S.shown+=2; this.render(); this.ga('more_clicked',{style:S.answers.style}); },

    prevPicks() {
      if (S.shown < 2) return;
      S.shown -= 2;
      this.render();
      this.ga('prev_picks_clicked',{});
    },

    restart() {
      const hintEl = document.getElementById('gg-err-hint');
      if (hintEl) { hintEl.style.display = 'none'; hintEl.textContent = ''; }
      S.step=0; S.answers={}; S.customs={}; S.results=[]; S.shown=0;
      document.querySelectorAll('.gg-opt').forEach(b=>b.classList.remove('sel'));
      document.querySelectorAll('.gg-next').forEach(b=>b.disabled=true);
      document.querySelectorAll('.gg-custom-row').forEach(r=>r.classList.remove('show'));
      document.querySelectorAll('.gg-input').forEach(i=>i.value='');
      QUESTIONS.forEach((_,i)=>{ const ob=document.getElementById(`gg-ob-${i}`); if(ob) ob.textContent='Other\u2026'; });
      const pg=document.getElementById('gg-prog'); pg.style.opacity='1'; pg.style.display='flex';
      this.show('gg-s0'); this.prog();
    },

    ga(name, params) { if(typeof gtag!=='undefined') gtag('event',name,{event_category:'ginchy_gifts',...params}); }
  };

  function wireCategoryLinks() {
    const pairs = [
      ['gg-cat-rings', 'rings'],
      ['gg-cat-necklaces', 'necklaces'],
      ['gg-cat-earrings', 'earrings'],
      ['gg-cat-bracelets', 'bracelets']
    ];
    pairs.forEach(([id, slug]) => {
      const el = document.getElementById(id);
      if (el) el.href = categoryHref(slug);
    });
  }

  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',()=>{build();wireCategoryLinks();});
  else { build(); wireCategoryLinks(); }
})();
