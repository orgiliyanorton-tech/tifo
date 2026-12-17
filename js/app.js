/* =========================================================
   TIFO — UI, scroll choreography, live data mocks
   (the 3D scene lives inline at the bottom of index.html)
   ========================================================= */
(() => {
  'use strict';
  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const fmt = (n, d = 2) => n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const rand = (a, b) => a + Math.random() * (b - a);
  const isTouch = matchMedia('(hover: none), (pointer: coarse)').matches;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- Data ---------------- */
  const CLUBS = [
    { t: 'HCF', n: 'Harbor City FC',       l: 'North',   p: 212.40, c1: '#2b4bff', c2: '#3ee8ff' },
    { t: 'NGR', n: 'Northgate Rovers',     l: 'North',   p: 168.15, c1: '#e11d48', c2: '#fda4af' },
    { t: 'VMU', n: 'Valemont United',      l: 'South',   p: 241.88, c1: '#7c3aed', c2: '#c4b5fd' },
    { t: 'IBA', n: 'Ironbridge Athletic',  l: 'North',   p: 97.32,  c1: '#475569', c2: '#cbd5e1' },
    { t: 'SMT', n: 'Saltmarsh Town',       l: 'Coastal', p: 74.90,  c1: '#ff2e88', c2: '#ffb03a' },
    { t: 'KPK', n: 'Kestrel Park',         l: 'South',   p: 133.04, c1: '#059669', c2: '#6ee7b7' },
    { t: 'RCW', n: 'Redcliffe Wanderers',  l: 'Coastal', p: 118.60, c1: '#dc2626', c2: '#fdba74' },
    { t: 'LMA', n: 'Lumen Albion',         l: 'South',   p: 189.27, c1: '#eab308', c2: '#fef08a' },
    { t: 'OKC', n: 'Oakhurst County',      l: 'North',   p: 86.45,  c1: '#166534', c2: '#a3e635' },
    { t: 'FRV', n: 'Ferrovia AC',          l: 'South',   p: 156.70, c1: '#0f172a', c2: '#e4ff3a' },
    { t: 'BWF', n: 'Brightwater FC',       l: 'Coastal', p: 64.18,  c1: '#0284c7', c2: '#7dd3fc' },
    { t: 'HMC', n: 'Highmoor Celtic',      l: 'Coastal', p: 101.55, c1: '#15803d', c2: '#f0fdf4' },
  ].map(c => {
    const hist = [];
    let v = c.p * rand(0.86, 1.04);
    for (let i = 0; i < 28; i++) { v *= 1 + rand(-0.03, 0.033); hist.push(v); }
    hist.push(c.p);
    return { ...c, open: c.p / (1 + rand(-0.06, 0.07)), hist, vol: rand(0.2, 3.4), watch: ['HCF', 'VMU', 'LMA'].includes(c.t) };
  });
  const chgOf = c => (c.p / c.open - 1) * 100;
  const crest = c => `<div class="crest" style="--c1:${c.c1};--c2:${c.c2}">${c.t.slice(0, 2)}</div>`;

  /* ---------------- Smooth scroll ---------------- */
  const lenis = new Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 1 });
  window.lenis = lenis;
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  lenis.stop();

  $$('[data-scroll]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    if (!id || !id.startsWith('#')) return;
    e.preventDefault();
    lenis.scrollTo(id === '#hero' ? 0 : id, { duration: 1.8, easing: t => 1 - Math.pow(1 - t, 4) });
  }));

  /* ---------------- Split text helpers ---------------- */
  function splitWords(el, wrapCls = 'w', innerCls = 'wi') {
    const walk = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            const w = document.createElement('span'); w.className = wrapCls;
            const i = document.createElement('span'); i.className = innerCls; i.textContent = part;
            w.appendChild(i); frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
      });
    };
    walk(el);
    return $$('.' + innerCls, el);
  }

  /* ---------------- Ticker ---------------- */
  const track = $('#tickerTrack');
  const tickerHTML = CLUBS.map(c => {
    const ch = chgOf(c);
    return `<span class="tk mono"><b>${c.t}</b><span class="p" data-t="${c.t}">${fmt(c.p)}</span><span class="${ch >= 0 ? 'up' : 'down'}" data-tc="${c.t}">${ch >= 0 ? '▲' : '▼'} ${Math.abs(ch).toFixed(2)}%</span></span>`;
  }).join('');
  track.innerHTML = tickerHTML + tickerHTML;
  let tickerX = 0, tickerBoost = 0;
  lenis.on('scroll', e => { tickerBoost = Math.max(-30, Math.min(30, e.velocity)); });
  gsap.ticker.add(() => {
    const half = track.scrollWidth / 2;
    tickerX -= 0.6 + Math.abs(tickerBoost) * 0.35;
    tickerBoost *= 0.92;
    if (tickerX <= -half) tickerX += half;
    track.style.transform = `translate3d(${tickerX}px,0,0) skewX(${-tickerBoost * 0.25}deg)`;
  });

  /* ---------------- Canvas helpers ---------------- */
  function fitCanvas(cv) {
    const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio, 2);
    if (cv.width !== Math.round(r.width * d) || cv.height !== Math.round(r.height * d)) {
      cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d);
    }
    const ctx = cv.getContext('2d'); ctx.setTransform(d, 0, 0, d, 0, 0);
    return { ctx, w: r.width, h: r.height };
  }
  function drawLine(cv, data, opt = {}) {
    const { ctx, w, h } = fitCanvas(cv);
    ctx.clearRect(0, 0, w, h);
    if (data.length < 2) return;
    const pad = opt.pad ?? 6;
    const min = opt.min ?? Math.min(...data), max = opt.max ?? Math.max(...data);
    const n = opt.total ?? data.length;
    const X = i => pad + (i / (n - 1)) * (w - pad * 2);
    const Y = v => pad + (1 - (v - min) / (max - min || 1)) * (h - pad * 2);
    if (opt.grid) {
      ctx.strokeStyle = 'rgba(238,241,246,.06)'; ctx.lineWidth = 1;
      for (let i = 1; i < 5; i++) { const y = (h / 5) * i; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      ctx.fillStyle = 'rgba(135,144,166,.8)'; ctx.font = '10px JetBrains Mono';
      for (let i = 1; i < 5; i++) { const v = max - ((max - min) / 5) * i; ctx.fillText(v.toFixed(2), w - 46, (h / 5) * i - 4); }
    }
    const col = opt.color || '#3ee8ff';
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, col + '55'); g.addColorStop(1, col + '00');
    ctx.beginPath();
    data.forEach((v, i) => i ? ctx.lineTo(X(i), Y(v)) : ctx.moveTo(X(i), Y(v)));
    ctx.lineTo(X(data.length - 1), h); ctx.lineTo(X(0), h); ctx.closePath();
    ctx.fillStyle = g; ctx.fill();
    ctx.beginPath();
    data.forEach((v, i) => i ? ctx.lineTo(X(i), Y(v)) : ctx.moveTo(X(i), Y(v)));
    ctx.strokeStyle = col; ctx.lineWidth = opt.lw || 2; ctx.lineJoin = 'round';
    ctx.shadowColor = col; ctx.shadowBlur = 12; ctx.stroke(); ctx.shadowBlur = 0;
    const lx = X(data.length - 1), ly = Y(data[data.length - 1]);
    if (opt.markers) opt.markers(ctx, X, Y, w, h);
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(lx, ly, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = col; ctx.globalAlpha = .35; ctx.beginPath(); ctx.arc(lx, ly, 9, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
    if (opt.lastLine) { ctx.setLineDash([3, 4]); ctx.strokeStyle = 'rgba(238,241,246,.25)'; ctx.beginPath(); ctx.moveTo(0, ly); ctx.lineTo(w, ly); ctx.stroke(); ctx.setLineDash([]); }
  }

  /* ---------------- Live price engine ---------------- */
  const hcf = CLUBS[0];
  const live = [];
  { let v = hcf.p * 0.97; for (let i = 0; i < 90; i++) { v *= 1 + rand(-0.004, 0.0048); live.push(v); } live.push(hcf.p); }
  const lcPrice = $('#lcPrice'), lcChg = $('#lcChg'), lcSpark = $('#lcSpark');
  const tPrice = $('#tPrice'), tChg = $('#tChg'), termChart = $('#termChart');

  function renderLive() {
    const ch = chgOf(hcf), cls = ch >= 0 ? 'chg up' : 'chg down', txt = (ch >= 0 ? '+' : '') + ch.toFixed(2) + '%';
    lcPrice.textContent = tPrice.textContent = fmt(hcf.p);
    lcChg.textContent = tChg.textContent = txt; lcChg.className = tChg.className = 'mono ' + cls;
    drawLine(lcSpark, live.slice(-40), { color: ch >= 0 ? '#3ee8ff' : '#ff4d6d' });
    if (termVisible) drawLine(termChart, live, { grid: true, pad: 10, lastLine: true });
    updateOrder();
  }

  function tick() {
    // every club drifts; HCF drifts a bit upward (they're winning)
    CLUBS.forEach(c => {
      const drift = c === hcf ? 0.00012 : 0;
      c.p = Math.max(5, c.p * (1 + rand(-0.0035, 0.0035) + drift));
    });
    live.push(hcf.p); if (live.length > 120) live.shift();
    renderLive();
    $$('[data-t]').forEach(el => { const c = CLUBS.find(k => k.t === el.dataset.t); el.textContent = fmt(c.p); });
    $$('[data-tc]').forEach(el => {
      const ch = chgOf(CLUBS.find(k => k.t === el.dataset.tc));
      el.className = ch >= 0 ? 'up' : 'down'; el.textContent = `${ch >= 0 ? '▲' : '▼'} ${Math.abs(ch).toFixed(2)}%`;
    });
    renderWatch(); renderBook(); updateMarketPrices();
  }

  /* ---------------- Terminal ---------------- */
  let termVisible = false;
  ScrollTrigger.create({ trigger: '#terminal', start: 'top bottom', end: 'bottom top', onToggle: s => { termVisible = s.isActive; if (termVisible) renderLive(); } });

  const watchList = $('#watchList');
  function renderWatch() {
    watchList.innerHTML = CLUBS.slice(0, 8).map(c => {
      const ch = chgOf(c);
      return `<li class="${c === hcf ? 'on' : ''}"><b>${c.t}</b><span>${fmt(c.p)}</span><small>${c.n}</small><span class="${ch >= 0 ? 'up' : 'down'}" style="grid-column:2;grid-row:2;font-size:10px">${ch >= 0 ? '+' : ''}${ch.toFixed(2)}%</span></li>`;
    }).join('');
  }
  const book = $('#book');
  function renderBook() {
    const p = hcf.p; let html = '';
    for (let i = 5; i >= 1; i--) html += `<div class="ask"><span>${fmt(p + i * 0.08 + rand(0, .04))}</span><span>${Math.round(rand(80, 2400))}</span><i style="width:${rand(10, 90)}%"></i></div>`;
    html += `<div class="mid">${fmt(p)}</div>`;
    for (let i = 1; i <= 5; i++) html += `<div class="bid"><span>${fmt(p - i * 0.08 - rand(0, .04))}</span><span>${Math.round(rand(80, 2400))}</span><i style="width:${rand(10, 90)}%"></i></div>`;
    book.innerHTML = html;
  }
  let side = 'buy';
  const ordUnits = $('#ordUnits'), ordRange = $('#ordRange'), ordBtn = $('#ordBtn');
  function updateOrder() {
    const u = Math.max(1, +ordUnits.value || 1);
    $('#ordPrice').textContent = fmt(hcf.p);
    $('#ordTotal').textContent = fmt(u * hcf.p);
  }
  ordUnits.addEventListener('input', () => { ordRange.value = ordUnits.value; updateOrder(); });
  ordRange.addEventListener('input', () => { ordUnits.value = ordRange.value; updateOrder(); });
  $$('.seg button').forEach(b => b.addEventListener('click', () => {
    $$('.seg button').forEach(x => x.classList.toggle('on', x === b));
    side = b.dataset.side; ordBtn.textContent = `Place ${side} order`;
  }));
  ordBtn.addEventListener('click', () => {
    ordBtn.textContent = `✓ ${side === 'buy' ? 'Bought' : 'Sold'} ${ordUnits.value} HCF (demo)`;
    gsap.fromTo(ordBtn, { scale: .96 }, { scale: 1, duration: .5, ease: 'back.out(3)' });
    setTimeout(() => { ordBtn.textContent = `Place ${side} order`; }, 1800);
  });
  $$('.tf button').forEach(b => b.addEventListener('click', () => $$('.tf button').forEach(x => x.classList.toggle('on', x === b))));

  /* ---------------- Replay ---------------- */
  const EVENTS = [
    { m: 0,  k: 'KO',   txt: 'Kick-off',           d: 0 },
    { m: 12, k: 'SHOT', txt: 'Shot on target',     d: 0.8 },
    { m: 23, k: 'GOAL', txt: 'Goal — Harbor 1–0',  d: 4.2, s: [1, 0] },
    { m: 31, k: 'CARD', txt: 'Yellow card',        d: -0.6 },
    { m: 45, k: 'HT',   txt: 'Half-time',          d: 0 },
    { m: 52, k: 'GOAL', txt: 'Saltmarsh 1–1',      d: -3.9, s: [1, 1] },
    { m: 64, k: 'SUB',  txt: 'Double substitution', d: 0.5 },
    { m: 71, k: 'SAVE', txt: 'Penalty saved',      d: 2.1 },
    { m: 88, k: 'GOAL', txt: 'Late winner 2–1',    d: 5.6, s: [2, 1] },
    { m: 93, k: 'FT',   txt: 'Full-time',          d: 0.4 },
  ];
  const RP_BASE = 200, RP_STEPS = 94 * 4;
  const rpSeries = [];
  {
    let v = RP_BASE;
    for (let i = 0; i <= RP_STEPS; i++) {
      const m = i / 4;
      EVENTS.forEach(e => { if (e.m > 0 && Math.abs(e.m - m) < 0.13) v *= 1 + e.d / 100; });
      v *= 1 + Math.sin(i * 0.7) * 0.0006 + (Math.random() - .5) * 0.0018;
      rpSeries.push(v);
    }
  }
  const rpMax = Math.max(...rpSeries) * 1.005, rpMin = Math.min(...rpSeries) * 0.995;
  const rpChart = $('#rpChart'), rpRange = $('#rpRange');
  $('#rpEvents').innerHTML = EVENTS.map(e => `<span data-m="${e.m}"><em>${e.m}′</em>${e.txt}</span>`).join('');
  const rpState = { m: 0 };
  function renderReplay() {
    const m = rpState.m, n = Math.max(2, Math.round(m * 4) + 1);
    const data = rpSeries.slice(0, n), v = data[data.length - 1], ch = (v / RP_BASE - 1) * 100;
    drawLine(rpChart, data, {
      min: rpMin, max: rpMax, total: rpSeries.length, grid: true, pad: 10, color: ch >= 0 ? '#3ee8ff' : '#ff4d6d',
      markers: (ctx, X, Y, w, h) => {
        EVENTS.forEach(e => {
          if (e.m > m) return;
          const x = X(e.m * 4);
          ctx.strokeStyle = e.k === 'GOAL' ? 'rgba(228,255,58,.6)' : 'rgba(238,241,246,.12)';
          ctx.setLineDash([2, 4]); ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); ctx.setLineDash([]);
          if (e.k === 'GOAL') { ctx.fillStyle = '#e4ff3a'; ctx.font = 'bold 10px JetBrains Mono'; ctx.fillText('⚽ ' + e.m + '′', x + 5, 14); }
        });
      },
    });
    $('#rpMin').textContent = (m > 90 ? '90+' + Math.floor(m - 90) : Math.floor(m)) + '′';
    $('#rpPrice').textContent = fmt(v);
    const c = $('#rpChg'); c.textContent = (ch >= 0 ? '+' : '') + ch.toFixed(2) + '%'; c.className = ch >= 0 ? 'up' : 'down';
    let s = [0, 0]; EVENTS.forEach(e => { if (e.s && e.m <= m) s = e.s; });
    $('#rpScore').textContent = `${s[0]} — ${s[1]}`;
    $$('#rpEvents span').forEach(sp => sp.classList.toggle('hit', +sp.dataset.m <= m));
    rpRange.value = m;
  }
  let rpTween = null;
  function playReplay() {
    if (rpTween && rpTween.isActive()) { rpTween.pause(); $('#rpPlayTxt').textContent = '▶ Resume'; return; }
    if (rpState.m >= 93) rpState.m = 0;
    rpTween = gsap.to(rpState, {
      m: 93, duration: (93 - rpState.m) / 93 * 9, ease: 'none', onUpdate: renderReplay,
      onComplete: () => { $('#rpPlayTxt').textContent = '↺ Replay'; },
    });
    $('#rpPlayTxt').textContent = '❚❚ Pause';
  }
  $('#rpPlay').addEventListener('click', playReplay);
  rpRange.addEventListener('input', () => { rpTween && rpTween.pause(); rpState.m = +rpRange.value; renderReplay(); $('#rpPlayTxt').textContent = '▶ Play'; });
  ScrollTrigger.create({ trigger: '.rp', start: 'top 70%', once: true, onEnter: () => { if (!reduced) playReplay(); else { rpState.m = 93; renderReplay(); } } });

  /* ---------------- Market ---------------- */
  const mkBody = $('#mkBody'), mkSearch = $('#mkSearch');
  let mkFilter = 'all';
  const spark = c => {
    const h = c.hist, min = Math.min(...h), max = Math.max(...h);
    const pts = h.map((v, i) => `${(i / (h.length - 1)) * 100},${28 - ((v - min) / (max - min || 1)) * 26}`).join(' ');
    const up = h[h.length - 1] >= h[0];
    return `<svg viewBox="0 0 100 30" preserveAspectRatio="none"><polyline points="${pts}" fill="none" stroke="${up ? '#35f2a5' : '#ff4d6d'}" stroke-width="1.6" vector-effect="non-scaling-stroke"/></svg>`;
  };
  function renderMarket() {
    const q = mkSearch.value.trim().toLowerCase();
    const rows = CLUBS
      .filter(c => mkFilter === 'all' || (mkFilter === 'watch' ? c.watch : c.l === mkFilter))
      .filter(c => !q || c.n.toLowerCase().includes(q) || c.t.toLowerCase().includes(q))
      .sort((a, b) => b.p - a.p);
    mkBody.innerHTML = rows.length ? rows.map((c, i) => {
      const ch = chgOf(c);
      return `<div class="mk-row" data-row="${c.t}">
        <span class="mono mute">${String(i + 1).padStart(2, '0')}</span>
        <span class="mk-club">${crest(c)}<span><strong>${c.n}</strong><span class="mono mute">${c.t}</span></span></span>
        <span class="mono mute">${c.l}</span>
        <span class="num" data-mp="${c.t}">${fmt(c.p)}</span>
        <span class="num ${ch >= 0 ? 'up' : 'down'}" data-mc="${c.t}">${ch >= 0 ? '+' : ''}${ch.toFixed(2)}%</span>
        <span>${spark(c)}</span>
        <span class="num mute">${c.vol.toFixed(2)}M</span>
        <button class="star ${c.watch ? 'on' : ''}" data-star="${c.t}" aria-label="Toggle watchlist">★</button>
      </div>`;
    }).join('') : `<div class="mk-empty mono">No clubs match “${mkSearch.value}”.</div>`;
    gsap.from('#mkBody .mk-row', { opacity: 0, y: 14, duration: .5, stagger: .03, ease: 'power3.out' });
  }
  function updateMarketPrices() {
    $$('[data-mp]').forEach(el => {
      const c = CLUBS.find(k => k.t === el.dataset.mp), old = parseFloat(el.textContent.replace(/,/g, ''));
      el.textContent = fmt(c.p);
      if (Math.abs(old - c.p) > c.p * 0.002) { el.classList.remove('flash-up', 'flash-down'); void el.offsetWidth; el.classList.add(c.p > old ? 'flash-up' : 'flash-down'); }
    });
    $$('[data-mc]').forEach(el => {
      const ch = chgOf(CLUBS.find(k => k.t === el.dataset.mc));
      el.className = 'num ' + (ch >= 0 ? 'up' : 'down'); el.textContent = (ch >= 0 ? '+' : '') + ch.toFixed(2) + '%';
    });
  }
  $('#chips').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    $$('#chips button').forEach(x => x.classList.toggle('on', x === b));
    mkFilter = b.dataset.f; renderMarket();
  });
  mkSearch.addEventListener('input', renderMarket);
  mkBody.addEventListener('click', e => {
    const s = e.target.closest('[data-star]'); if (!s) return;
    const c = CLUBS.find(k => k.t === s.dataset.star); c.watch = !c.watch;
    s.classList.toggle('on', c.watch);
    gsap.fromTo(s, { rotate: -40, scale: .6 }, { rotate: 0, scale: c.watch ? 1.15 : 1, duration: .6, ease: 'back.out(3)' });
    if (mkFilter === 'watch') renderMarket();
  });

  /* ---------------- Signup ---------------- */
  $('#club').innerHTML += CLUBS.map(c => `<option value="${c.t}">${c.n}</option>`).join('');
  $('#form').addEventListener('submit', e => {
    e.preventDefault();
    const email = $('#email'), club = $('#club'), msg = $('#formMsg');
    const okEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value), okClub = !!club.value;
    email.parentElement.classList.toggle('err', !okEmail);
    club.parentElement.classList.toggle('err', !okClub);
    if (!okEmail || !okClub) { msg.className = 'form-msg mono err'; msg.textContent = !okEmail ? 'That email looks offside — check it again.' : 'Pick the club you back.'; return; }
    const c = CLUBS.find(k => k.t === club.value);
    msg.className = 'form-msg mono ok';
    msg.textContent = `You're on the list. Welcome to the ${c.n} end. (Demo — nothing was sent.)`;
    e.target.reset();
  });
  const kickoff = Date.now() + ((2 * 24 + 5) * 3600 + 17 * 60) * 1000;
  const pad2 = n => String(n).padStart(2, '0');
  function countdown() {
    let s = Math.max(0, Math.floor((kickoff - Date.now()) / 1000));
    $('#cdD').textContent = pad2(Math.floor(s / 86400)); s %= 86400;
    $('#cdH').textContent = pad2(Math.floor(s / 3600)); s %= 3600;
    $('#cdM').textContent = pad2(Math.floor(s / 60));
    $('#cdS').textContent = pad2(s % 60);
  }
  countdown(); setInterval(countdown, 1000);

  /* ---------------- Cursor + magnetic + tilt ---------------- */
  if (!isTouch) {
    const cur = $('.cursor');
    const xTo = gsap.quickTo(cur, 'x', { duration: .45, ease: 'power3' }), yTo = gsap.quickTo(cur, 'y', { duration: .45, ease: 'power3' });
    addEventListener('pointermove', e => { xTo(e.clientX); yTo(e.clientY); });
    document.addEventListener('pointerover', e => cur.classList.toggle('is-hover', !!e.target.closest('a, button, .card, input, select')));

    $$('.magnetic').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        gsap.to(el, { x: (e.clientX - r.left - r.width / 2) * .3, y: (e.clientY - r.top - r.height / 2) * .4, duration: .5, ease: 'power3.out' });
      });
      el.addEventListener('pointerleave', () => gsap.to(el, { x: 0, y: 0, duration: .8, ease: 'elastic.out(1, .4)' }));
    });

    $$('.tilt').forEach(card => {
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        card.style.setProperty('--mx', px * 100 + '%'); card.style.setProperty('--my', py * 100 + '%');
        gsap.to(card, { rotateY: (px - .5) * 14, rotateX: (.5 - py) * 12, duration: .6, ease: 'power3.out', transformPerspective: 900 });
      });
      card.addEventListener('pointerleave', () => gsap.to(card, { rotateX: 0, rotateY: 0, duration: 1, ease: 'elastic.out(1, .5)' }));
    });
  }

  /* ---------------- Scroll animations ---------------- */
  // headings: word mask reveal
  $$('[data-split]').forEach(h => {
    const words = splitWords(h);
    gsap.set(words, { yPercent: 110 });
    ScrollTrigger.create({
      trigger: h, start: 'top 85%', once: true,
      onEnter: () => gsap.to(words, { yPercent: 0, duration: 1.1, stagger: .06, ease: 'expo.out' }),
    });
  });

  // tags & leads
  $$('section .tag, section .lead').forEach(el => gsap.from(el, {
    opacity: 0, y: 24, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' },
  }));

  // manifesto: word-by-word light-up scrubbed with scroll
  const mWords = splitWords($('[data-words]'), 'mw-wrap', 'mw');
  gsap.to(mWords, {
    opacity: 1, stagger: .08, ease: 'none',
    scrollTrigger: { trigger: '.manifesto-text', start: 'top 80%', end: 'bottom 40%', scrub: true },
  });

  // count-ups
  $$('[data-count]').forEach(el => {
    const end = +el.dataset.count, o = { v: 0 };
    ScrollTrigger.create({
      trigger: el, start: 'top 90%', once: true,
      onEnter: () => gsap.to(o, { v: end, duration: 1.8, ease: 'power3.out', onUpdate: () => { el.textContent = Math.round(o.v); } }),
    });
  });

  // stats & signals
  gsap.from('.stat', { opacity: 0, y: 40, duration: 1, stagger: .12, ease: 'power3.out', scrollTrigger: { trigger: '.stats', start: 'top 85%' } });
  gsap.from('.signals li', { opacity: 0, x: -30, duration: .9, stagger: .08, ease: 'power3.out', scrollTrigger: { trigger: '.signals', start: 'top 80%' } });
  gsap.to('.s-bar i', { scaleX: 1, duration: 1.6, stagger: .1, ease: 'expo.out', scrollTrigger: { trigger: '.signals', start: 'top 75%' } });
  gsap.to('.orbit-label', {
    opacity: 1, duration: .8, stagger: .1, ease: 'power2.out',
    scrollTrigger: { trigger: '#index', start: 'top 30%', end: 'bottom 60%', toggleActions: 'play reverse play reverse' },
  });

  // product cards: 3D flip-in
  gsap.from('.card', {
    opacity: 0, y: 120, rotateX: -35, transformOrigin: '50% 100%', duration: 1.3, stagger: .12, ease: 'expo.out',
    scrollTrigger: { trigger: '.cards', start: 'top 85%' },
  });

  // terminal: scale up from perspective
  gsap.fromTo('#term', { rotateX: 28, scale: .86, y: 80, opacity: .2, transformPerspective: 1400, transformOrigin: '50% 0%' },
    { rotateX: 0, scale: 1, y: 0, opacity: 1, ease: 'none', scrollTrigger: { trigger: '#term', start: 'top 95%', end: 'top 30%', scrub: 1 } });

  // horizontal floodlights gallery (pinned)
  const hz = $('#hzTrack');
  const hzDist = () => Math.max(0, hz.scrollWidth - innerWidth);
  gsap.to(hz, {
    x: () => -hzDist(), ease: 'none',
    scrollTrigger: { trigger: '#floodlights', pin: true, scrub: 1, start: 'top top', end: () => '+=' + (hzDist() + innerHeight * 0.3), invalidateOnRefresh: true, anticipatePin: 1 },
  });
  $$('.hz-panel .art').forEach(a => gsap.fromTo(a, { xPercent: 8 }, {
    xPercent: -8, ease: 'none', scrollTrigger: { trigger: '#floodlights', start: 'top top', end: () => '+=' + (hzDist() + innerHeight * 0.3), scrub: true },
  }));

  // compare rows
  gsap.from('.table .tr', { opacity: 0, y: 30, duration: .8, stagger: .07, ease: 'power3.out', scrollTrigger: { trigger: '.table', start: 'top 80%' } });
  gsap.from('.rp', { opacity: 0, y: 80, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.rp', start: 'top 90%' } });
  gsap.from('.mk', { opacity: 0, y: 80, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.mk', start: 'top 90%' } });
  gsap.from('.form > *, .countdown', { opacity: 0, y: 30, duration: 1, stagger: .08, ease: 'power3.out', scrollTrigger: { trigger: '.form', start: 'top 90%' } });
  gsap.from('.foot-word', { yPercent: 40, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.foot-word', start: 'top bottom', end: 'bottom bottom', scrub: true } });

  // hero parallax out
  gsap.to('.hero-copy', { yPercent: -18, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.live-card', { yPercent: -60, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

  /* ---------------- HUD: match clock, progress, active nav ---------------- */
  const sections = $$('[data-min]');
  const clockEl = $('#clock'), prog = $('#hudProgress'), navLinks = $$('.nav a');
  function updateHud() {
    const y = scrollY + innerHeight * 0.5, max = document.documentElement.scrollHeight - innerHeight;
    prog.style.width = (max > 0 ? scrollY / max * 100 : 0) + '%';
    let i = 0;
    sections.forEach((s, k) => { if (s.getBoundingClientRect().top + scrollY <= y) i = k; });
    const s = sections[i], next = sections[i + 1];
    const top = s.getBoundingClientRect().top + scrollY;
    const end = next ? next.getBoundingClientRect().top + scrollY : document.documentElement.scrollHeight;
    const f = Math.min(1, Math.max(0, (y - top) / (end - top)));
    const a = +s.dataset.min, b = next ? +next.dataset.min : 94;
    const m = Math.floor(a + (b - a) * f);
    clockEl.textContent = m > 90 ? `90+${m - 90}′` : `${String(m).padStart(2, '0')}′`;
    navLinks.forEach(l => l.classList.toggle('active', l.getAttribute('href') === '#' + s.id));
  }
  lenis.on('scroll', updateHud);

  /* ---------------- Init + loader ---------------- */
  renderLive(); renderWatch(); renderBook(); renderMarket(); renderReplay(); updateHud();
  setInterval(tick, 1400);
  addEventListener('resize', () => { renderLive(); renderReplay(); });

  const loaderNum = $('#loaderNum'), loaderBar = $('#loaderBar');
  const counter = { v: 0 };
  let sceneReady = !!window.__tifoReady;
  addEventListener('tifo:ready', () => { sceneReady = true; });
  const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();

  const waitScene = new Promise(res => {
    const t0 = performance.now();
    (function check() { if (sceneReady || performance.now() - t0 > 6000) res(); else requestAnimationFrame(check); })();
  });

  gsap.to(counter, {
    v: 90, duration: 1.6, ease: 'power2.inOut',
    onUpdate: () => { loaderNum.textContent = String(Math.round(counter.v)).padStart(2, '0'); loaderBar.style.width = counter.v / 0.9 * 0.9 + '%'; },
  });

  Promise.all([waitScene, fontsReady, new Promise(r => setTimeout(r, 1700))]).then(() => {
    const tl = gsap.timeline();
    tl.to(counter, { v: 90, duration: .1 })
      .add(() => { loaderNum.textContent = '90'; loaderBar.style.width = '100%'; })
      .to('#loader', { clipPath: 'inset(0 0 100% 0)', duration: 1.1, ease: 'expo.inOut' }, '+=.15')
      .add(() => { window.dispatchEvent(new Event('tifo:intro')); document.body.classList.remove('is-loading'); }, '-=.6')
      .to('.hud', { y: 0, duration: 1, ease: 'expo.out' }, '-=.4')
      .to('.hero-title .li', { y: 0, duration: 1.3, stagger: .1, ease: 'expo.out' }, '<')
      .from('.hero .reveal-up', { opacity: 0, y: 30, duration: 1, stagger: .1, ease: 'power3.out' }, '-=1')
      .from('.scroll-cue', { opacity: 0, duration: 1 }, '-=.6')
      .add(() => { $('#loader').style.display = 'none'; lenis.start(); ScrollTrigger.refresh(); });
  });
})();
