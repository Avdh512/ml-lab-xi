/* ==========================================================================
   ML LAB XI — app.js
   Vanilla JS only. Everything runs locally in the browser.
   ========================================================================== */
(() => {
  'use strict';

  /* ------------------------------------------------------------------------
     0. UTILITIES
     ------------------------------------------------------------------------ */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const sum = (arr) => arr.reduce((a, b) => a + b, 0);
  const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const PAL = {
    ink: '#15251e', ink2: '#38473f', muted: '#697367',
    line: '#dccfb8', lineStrong: '#b7a88d', paper: '#fdfaf2', card: '#fffaf0',
    forest: '#0f3d2e',
    blue: '#3556e8', blueInk: '#243fd0', blueSoft: '#e3e8ff',
    orange: '#f05a3c', orangeInk: '#a52d16', orangeSoft: '#ffe2d8',
    violet: '#6e4be0', violetInk: '#4a2cc0', violetSoft: '#ebe4ff',
    teal: '#0e9c89', tealInk: '#0a6b5e', tealSoft: '#d9f2ea',
    yellow: '#f5c84b', yellowDeep: '#d9a21f', yellowSoft: '#fff1c2',
    grey: '#b8b1a2', greyLight: '#d8d0c0', grid: '#e6dcc8'
  };
  const CLUSTER_COLORS = [PAL.blue, PAL.orange, PAL.violet, PAL.teal, PAL.yellowDeep];

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function gaussian(rng) {
    let u = 0, v = 0;
    while (u === 0) u = rng();
    while (v === 0) v = rng();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
  function fmtInt(n) { return Math.round(n).toLocaleString('en-IN'); }
  function signed(n, d = 2) {
    const s = Math.abs(n).toFixed(d);
    return (n < 0 ? '−' : '+') + s;
  }
  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
  function easeInOutCubic(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  function fitCanvas(canvas, cssHeight) {
    const parent = canvas.parentElement;
    const w = Math.max(220, Math.floor(parent.clientWidth));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.style.width = '100%';
    canvas.style.height = cssHeight + 'px';
    const bw = Math.round(w * dpr), bh = Math.round(cssHeight * dpr);
    if (canvas.width !== bw || canvas.height !== bh) { canvas.width = bw; canvas.height = bh; }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, cssHeight);
    return { ctx, w, h: cssHeight };
  }
  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function drawArrowHead(ctx, x1, y1, x2, y2, size = 7) {
    const a = Math.atan2(y2 - y1, x2 - x1);
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - size * Math.cos(a - 0.5), y2 - size * Math.sin(a - 0.5));
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - size * Math.cos(a + 0.5), y2 - size * Math.sin(a + 0.5));
    ctx.stroke();
  }
  function observeSize(el, cb) {
    let lastW = -1, lastH = -1, raf = null;
    const check = () => {
      const w = el.clientWidth, h = el.clientHeight;
      if (w === lastW && h === lastH) return;
      lastW = w; lastH = h;
      cb();
    };
    const schedule = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => { raf = null; check(); });
    };
    if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(el);
    window.addEventListener('resize', schedule, { passive: true });
    // initial call is done by the caller; remember starting size on next frame
    requestAnimationFrame(() => { lastW = el.clientWidth; lastH = el.clientHeight; });
  }
  function isTypingTarget(target) {
    if (!target) return false;
    const tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
  }

  let toastTimer = null;
  function toast(msg, ms = 2500) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), ms);
  }

  function setPressedGroup(buttons, activeBtn) {
    buttons.forEach((b) => {
      const on = b === activeBtn;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  /* ------------------------------------------------------------------------
     1. CHAPTER DATA + TOC + SCROLL PROGRESS
     ------------------------------------------------------------------------ */
  const SECTIONS = [
    { id: 'top', num: '00', title: 'Start here', sub: 'How this lab works' },
    { id: 'nutshell', num: '01', title: 'In a nutshell', sub: 'What ML is · rules vs patterns' },
    { id: 'types', num: '02', title: 'Three ways to learn', sub: 'Supervised · unsupervised · reinforcement' },
    { id: 'regression', num: '03', title: 'Regression', sub: 'Correlation · line of best fit' },
    { id: 'classification', num: '04', title: 'Classification & KNN', sub: 'Labels · four types · K neighbours' },
    { id: 'unsupervised', num: '05', title: 'Clustering & K-Means', sub: 'Similarity · centroids · convergence' },
    { id: 'reinforcement', num: '06', title: 'Reinforcement learning', sub: 'Agent · reward · Q-learning' },
    { id: 'recap', num: '07', title: 'Revision studio', sub: 'Cheat sheet · traps · quiz' }
  ];

  function buildToc() {
    const rail = $('#tocRailNav'), drawerNav = $('#drawerNav');
    if (rail) {
      rail.innerHTML = SECTIONS.map((s) =>
        `<a class="toc-link" href="#${s.id}" data-section="${s.id}"><span class="toc-num">${s.num}</span><span>${s.title}</span></a>`
      ).join('');
    }
    if (drawerNav) {
      drawerNav.innerHTML = SECTIONS.map((s) =>
        `<a class="drawer-link" href="#${s.id}" data-section="${s.id}"><span class="toc-num">${s.num}</span><span>${s.title}<span class="dr-sub">${s.sub}</span></span></a>`
      ).join('');
    }
  }

  const scrollState = { activeSection: '', activeCap: -1, raf: null };

  function buildScrollUI() {
    buildToc();
    const secEls = SECTIONS.map((s) => document.getElementById(s.id)).filter(Boolean);
    const capEls = $$('[data-caption]');
    const railLinks = $$('#tocRailNav .toc-link');
    const drawerLinks = $$('#drawerNav .drawer-link');
    const capText = $('#capText'), capTag = $('#capTag');
    const capPrev = $('#capPrev'), capNext = $('#capNext');
    const topbarSection = $('#topbarSection');
    const railPercent = $('#railPercent'), railProgress = $('#railProgress');
    const topProgress = $('#scrollProgress');
    let capSwapTimer = null;

    function updateSection(activeId) {
      if (activeId === scrollState.activeSection) return;
      scrollState.activeSection = activeId;
      const sec = SECTIONS.find((s) => s.id === activeId) || SECTIONS[0];
      [railLinks, drawerLinks].forEach((links) => {
        links.forEach((a) => {
          const on = a.dataset.section === activeId;
          a.classList.toggle('is-active', on);
          if (on) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
        });
      });
      if (topbarSection) topbarSection.textContent = sec.title;
    }

    function renderCaption(idx) {
      const el = capEls[idx];
      if (!el) return;
      const tag = el.dataset.tag || 'Unit 6';
      const text = el.dataset.caption || '';
      capText.classList.add('swapping');
      clearTimeout(capSwapTimer);
      capSwapTimer = setTimeout(() => {
        capTag.textContent = tag;
        capText.textContent = text;
        capText.classList.remove('swapping');
      }, 120);
      if (capPrev) capPrev.disabled = idx <= 0;
      if (capNext) capNext.disabled = idx >= capEls.length - 1;
    }

    function setActiveCap(idx) {
      idx = clamp(idx, 0, capEls.length - 1);
      if (idx === scrollState.activeCap) return;
      scrollState.activeCap = idx;
      stopSpeaking();
      renderCaption(idx);
    }

    function jumpToCap(idx) {
      idx = clamp(idx, 0, capEls.length - 1);
      const el = capEls[idx];
      const y = el.getBoundingClientRect().top + window.scrollY - 128;
      window.scrollTo({ top: Math.max(0, y), behavior: REDUCED ? 'auto' : 'smooth' });
      setActiveCap(idx);
    }

    if (capPrev) capPrev.addEventListener('click', () => jumpToCap(scrollState.activeCap - 1));
    if (capNext) capNext.addEventListener('click', () => jumpToCap(scrollState.activeCap + 1));
    capEls.forEach((el) => el.setAttribute('data-cap-index', ''));

    function updateOnScroll() {
      scrollState.raf = null;
      const vh = window.innerHeight;
      const probe = window.scrollY + vh * 0.42;

      // active section
      let active = secEls[0] ? secEls[0].id : 'top';
      for (let i = 0; i < secEls.length; i++) {
        const top = secEls[i].getBoundingClientRect().top + window.scrollY;
        if (top <= probe) active = secEls[i].id; else break;
      }
      updateSection(active);

      // active caption
      let capIdx = 0;
      for (let i = 0; i < capEls.length; i++) {
        const top = capEls[i].getBoundingClientRect().top + window.scrollY;
        if (top <= probe) capIdx = i; else break;
      }
      setActiveCap(capIdx);

      // progress
      const doc = document.documentElement;
      const max = Math.max(1, doc.scrollHeight - vh);
      const p = clamp(window.scrollY / max, 0, 1);
      const pct = Math.round(p * 100);
      if (topProgress) topProgress.style.width = (p * 100).toFixed(2) + '%';
      if (railProgress) railProgress.style.width = (p * 100).toFixed(1) + '%';
      if (railPercent) railPercent.textContent = pct + '%';
    }

    function requestScrollUpdate() {
      if (scrollState.raf) return;
      scrollState.raf = requestAnimationFrame(updateOnScroll);
    }
    window.addEventListener('scroll', requestScrollUpdate, { passive: true });
    window.addEventListener('resize', requestScrollUpdate, { passive: true });
    updateOnScroll();

    // keyboard: left/right arrows change caption when not typing and focus isn't in a control
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      if (isTypingTarget(e.target)) return;
      const tag = e.target && e.target.tagName;
      if (tag === 'BUTTON' || tag === 'A' || tag === 'SUMMARY' || tag === 'INPUT') return;
      if (!document.body.classList.contains('captions-off')) {
        jumpToCap(scrollState.activeCap + (e.key === 'ArrowRight' ? 1 : -1));
      }
    });

    return { capEls, updateOnScroll };
  }

  /* ------------------------------------------------------------------------
     2. DRAWER
     ------------------------------------------------------------------------ */
  const drawerState = { open: false, lastFocus: null };
  function initDrawer() {
    const drawer = $('#tocDrawer'), backdrop = $('#drawerBackdrop');
    const btnOpen = $('#btnToc'), btnFooter = $('#btnOpenTocFooter'), btnClose = $('#btnDrawerClose');
    if (!drawer || !backdrop) return;

    function open() {
      if (drawerState.open) return;
      drawerState.open = true;
      drawerState.lastFocus = document.activeElement;
      drawer.classList.add('open');
      backdrop.classList.add('open');
      drawer.removeAttribute('inert');
      drawer.setAttribute('aria-hidden', 'false');
      if (btnOpen) btnOpen.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';
      setTimeout(() => { if (btnClose) btnClose.focus({ preventScroll: true }); }, 60);
    }
    function close(restore = true) {
      if (!drawerState.open) return;
      drawerState.open = false;
      drawer.classList.remove('open');
      backdrop.classList.remove('open');
      drawer.setAttribute('inert', '');
      drawer.setAttribute('aria-hidden', 'true');
      if (btnOpen) btnOpen.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
      if (restore && drawerState.lastFocus && typeof drawerState.lastFocus.focus === 'function') {
        drawerState.lastFocus.focus({ preventScroll: true });
      }
    }
    window.__mlOpenDrawer = open;
    window.__mlCloseDrawer = close;

    if (btnOpen) btnOpen.addEventListener('click', open);
    if (btnFooter) btnFooter.addEventListener('click', open);
    if (btnClose) btnClose.addEventListener('click', () => close());
    backdrop.addEventListener('click', () => close());
    drawer.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (a) close();
    });
    document.addEventListener('keydown', (e) => {
      if (!drawerState.open) return;
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key !== 'Tab') return;
      const focusables = $$('a[href], button:not([disabled])', drawer).filter((el) => el.offsetParent !== null);
      if (!focusables.length) return;
      const first = focusables[0], last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  }

  /* ------------------------------------------------------------------------
     3. CAPTIONS TOGGLE + READ-ALOUD
     ------------------------------------------------------------------------ */
  const captionState = { on: true, speaking: false, speakTimer: null };
  function setSpeaking(on) {
    captionState.speaking = on;
    const btn = $('#capPlay');
    if (!btn) return;
    btn.classList.toggle('is-speaking', on);
    btn.setAttribute('aria-label', on ? 'Stop reading this caption aloud' : 'Read this caption aloud');
    const use = btn.querySelector('use');
    if (use) use.setAttribute('href', on ? '#i-mute' : '#i-volume');
  }
  function stopSpeaking() {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setSpeaking(false);
  }
  function initCaptions() {
    const btn = $('#btnCaptions');
    const dock = $('#captionDock');
    if (btn) {
      btn.addEventListener('click', () => {
        captionState.on = !captionState.on;
        document.body.classList.toggle('captions-off', !captionState.on);
        btn.classList.toggle('is-on', captionState.on);
        btn.setAttribute('aria-pressed', captionState.on ? 'true' : 'false');
        btn.setAttribute('aria-label', captionState.on ? 'Hide on-screen captions' : 'Show on-screen captions');
        if (dock) {
          if (captionState.on) dock.removeAttribute('inert'); else dock.setAttribute('inert', '');
        }
        if (!captionState.on) stopSpeaking();
        toast(captionState.on ? 'Captions on' : 'Captions hidden — click CC to bring them back', 1700);
      });
    }
    const play = $('#capPlay');
    if (!play) return;
    const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
    play.addEventListener('click', () => {
      if (!synth || typeof SpeechSynthesisUtterance === 'undefined') {
        toast('Read-aloud is not supported in this browser.');
        return;
      }
      if (captionState.speaking) { stopSpeaking(); return; }
      const capEls = $$('[data-caption]');
      const el = capEls[clamp(scrollState.activeCap, 0, capEls.length - 1)];
      if (!el) return;
      const text = el.dataset.caption || '';
      synth.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-IN';
      u.rate = 0.98;
      u.pitch = 1.02;
      try {
        const voices = synth.getVoices() || [];
        const voice = voices.find((v) => /^en-IN/i.test(v.lang))
          || voices.find((v) => /^en-GB/i.test(v.lang))
          || voices.find((v) => /^en[-_]/i.test(v.lang));
        if (voice) u.voice = voice;
      } catch (err) { /* voices may not be ready — default voice is fine */ }
      u.onend = () => setSpeaking(false);
      u.onerror = () => setSpeaking(false);
      setSpeaking(true);
      synth.speak(u);
    });
    if (synth && typeof synth.getVoices === 'function') {
      // warm up voice list in Chromium
      try { synth.getVoices(); } catch (err) { /* noop */ }
    }
  }

  /* ------------------------------------------------------------------------
     4. LAB 01 — RULES VS PATTERNS
     ------------------------------------------------------------------------ */
  function initPipeline() {
    const tabs = $$('#pipeTabs [data-pipe]');
    const panels = { traditional: $('#pipeTraditional'), ml: $('#pipeML') };
    if (!tabs.length) return;
    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        setPressedGroup(tabs, tab);
        Object.keys(panels).forEach((key) => {
          if (panels[key]) panels[key].hidden = key !== tab.dataset.pipe;
        });
      });
    });
  }

  /* ------------------------------------------------------------------------
     5. MINI LAB — OVERFITTING
     ------------------------------------------------------------------------ */
  function initOverfit() {
    const tabs = $$('#overfitTabs [data-overfit]');
    const path = $('#overfitPath'), msg = $('#overfitMsg');
    const trainBar = $('#overfitTrainBar'), testBar = $('#overfitTestBar');
    const trainTxt = $('#overfitTrainTxt'), testTxt = $('#overfitTestTxt');
    if (!tabs.length || !path) return;
    const presets = {
      under: {
        d: 'M42 122 L 320 82',
        train: 48, test: 42,
        msg: '<strong>Too simple.</strong> A straight line misses the curve in the data — this is <em>underfitting</em>. It gets both the training points and new data wrong.'
      },
      right: {
        d: 'M42 148 C 86 140, 110 122, 146 110 S 200 88, 236 70 S 264 56, 300 50',
        train: 86, test: 82,
        msg: 'A gentle curve captures the real trend. It fits the training points <em>and</em> lands close to the unseen test point.'
      },
      over: {
        d: 'M40 150 C 46 132, 52 150, 58 144 C 66 124, 78 138, 88 132 C 98 110, 110 124, 122 118 C 134 94, 144 110, 156 104 C 168 84, 180 94, 192 88 C 204 70, 214 82, 228 72 C 240 60, 246 44, 258 38 C 272 32, 286 108, 320 146',
        train: 99, test: 24,
        msg: '<strong>Overfitting.</strong> The wiggly curve memorises every training point — including the noise — then dives away from the unseen test point. Great on practice, poor on the exam.'
      }
    };
    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const p = presets[tab.dataset.overfit];
        if (!p) return;
        setPressedGroup(tabs, tab);
        path.setAttribute('d', p.d);
        msg.innerHTML = p.msg;
        trainBar.style.width = p.train + '%';
        testBar.style.width = p.test + '%';
        trainTxt.textContent = p.train + '%';
        testTxt.textContent = p.test + '%';
      });
    });
  }

  /* ------------------------------------------------------------------------
     6. SCENARIO SORTER (SUPERVISED / UNSUPERVISED / REINFORCEMENT)
     ------------------------------------------------------------------------ */
  function initScenarioSorter() {
    const root = $('#scenarioList');
    const scoreEl = $('#scenarioScore'), resetBtn = $('#scenarioReset');
    if (!root) return;
    const data = {
      s1: { ans: 'S', ok: 'Supervised — the emails carry spam / not-spam labels, which act as the answer key.', hint: 'Look for an answer key: each past example has a label.' },
      s2: { ans: 'U', ok: 'Unsupervised — no groups are given, so the app discovers similar-customer clusters on its own.', hint: 'No labels and no rewards — the app is looking for hidden structure.' },
      s3: { ans: 'R', ok: 'Reinforcement — the vacuum learns from rewards (+1) and penalties (−1) while acting in its environment.', hint: 'Look for an agent acting, then receiving rewards or penalties.' },
      s4: { ans: 'U', ok: 'Unsupervised — with no genre labels, clustering groups songs by similarity in features such as tempo or mood.', hint: 'No labels and no reward — just unlabelled songs being grouped.' },
      s5: { ans: 'R', ok: 'Reinforcement — the engine improves through trial, error and a reward (+1 for a win), not from labelled moves.', hint: 'There is no “correct move” label — only reward after many games.' },
      s6: { ans: 'S', ok: 'Supervised — 5,000 labelled examples (repaid / defaulted) teach the mapping from applicant features to outcome.', hint: 'Each past example comes with the correct answer: repaid or defaulted.' }
    };
    const rows = $$('.scenario', root);
    function updateScore() {
      const solved = rows.filter((r) => r.dataset.solved === '1').length;
      if (scoreEl) scoreEl.textContent = solved + ' / ' + rows.length;
      return solved;
    }
    rows.forEach((row) => {
      const id = row.dataset.scenario;
      const fb = $('.sc-feedback', row);
      const btns = $$('.sc-btn', row);
      btns.forEach((btn) => {
        btn.addEventListener('click', () => {
          if (row.dataset.solved === '1') return;
          const info = data[id];
          if (btn.dataset.choice === info.ans) {
            row.dataset.solved = '1';
            btn.classList.add('is-correct');
            btns.forEach((b) => { b.disabled = true; if (b !== btn) b.classList.add('is-muted'); });
            fb.textContent = '✓ ' + info.ok;
            fb.className = 'sc-feedback show ok';
            const solved = updateScore();
            if (solved === rows.length) toast('All 6 scenarios sorted — you can tell the three learning types apart!');
          } else {
            btn.classList.add('is-wrong');
            btn.disabled = true;
            fb.textContent = 'Not quite — ' + info.hint;
            fb.className = 'sc-feedback show bad';
          }
        });
      });
    });
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        rows.forEach((row) => {
          delete row.dataset.solved;
          row.querySelectorAll('.sc-btn').forEach((b) => { b.disabled = false; b.className = 'sc-btn'; });
          const fb = $('.sc-feedback', row);
          fb.className = 'sc-feedback'; fb.textContent = '';
        });
        updateScore();
      });
    }
    updateScore();
  }

  /* ------------------------------------------------------------------------
     7. LAB 02 — CORRELATION EXPLORER
     ------------------------------------------------------------------------ */
  function initCorrelationLab() {
    const canvas = $('#corrCanvas');
    if (!canvas) return;
    const tabs = $$('#corrTabs [data-corr]');
    const rEl = $('#corrR'), wordEl = $('#corrWord'), descEl = $('#corrDesc'), marker = $('#corrMarker');
    const info = {
      '0.9': { word: 'Strong positive correlation', desc: 'As x increases, y tends to increase strongly.' },
      '0.4': { word: 'Weak positive correlation', desc: 'There is a mild tendency for y to rise with x, with plenty of scatter.' },
      '0': { word: 'No linear correlation', desc: 'Knowing x gives no useful linear clue about y.' },
      '-0.6': { word: 'Moderate negative correlation', desc: 'As x increases, y tends to decrease.' },
      '-0.92': { word: 'Strong negative correlation', desc: 'As x increases, y tends to decrease strongly.' }
    };
    let state = { key: '0.9', pts: [], r: 0 };
    let lastMetrics = null;

    function pearson(arr) {
      const n = arr.length;
      const sx = sum(arr.map((p) => p.x)), sy = sum(arr.map((p) => p.y));
      const sxy = sum(arr.map((p) => p.x * p.y));
      const sx2 = sum(arr.map((p) => p.x * p.x)), sy2 = sum(arr.map((p) => p.y * p.y));
      const num = n * sxy - sx * sy;
      const den = Math.sqrt((n * sx2 - sx * sx) * (n * sy2 - sy * sy));
      return den === 0 ? 0 : num / den;
    }

    function makePoints(target) {
      let seed = Math.round(1000 + (target + 1) * 7919) + 37;
      // nudge a little so sample r lands close to the selected preset
      for (let attempt = 0; attempt < 12; attempt++) {
        const rng = mulberry32(seed + attempt * 101);
        const pts = [];
        const residual = Math.sqrt(Math.max(0, 1 - target * target));
        for (let i = 0; i < 26; i++) {
          const x = clamp(gaussian(rng) * 0.92, -2.3, 2.3);
          const z = gaussian(rng);
          const y = target * x + residual * z * 0.95 + (1 - Math.abs(target)) * 0.05 * z;
          pts.push({ x, y: clamp(y, -2.7, 2.7) });
        }
        const r = pearson(pts);
        if (Math.abs(r - target) < 0.035 || attempt === 11) return { pts, r };
      }
      return { pts: [], r: 0 };
    }

    function select(key, updateButtons = true) {
      const norm = String(parseFloat(key));
      state.key = norm;
      const target = parseFloat(norm);
      const made = makePoints(target);
      state.pts = made.pts;
      state.r = made.r;
      const meta = info[norm] || info['0'];
      if (rEl) rEl.textContent = signed(state.r, 2);
      if (wordEl) wordEl.textContent = meta.word;
      if (descEl) descEl.textContent = meta.desc;
      if (marker) marker.style.left = (((state.r + 1) / 2) * 100).toFixed(1) + '%';
      if (updateButtons) {
        const active = tabs.find((t) => parseFloat(t.dataset.corr).toFixed(2) === target.toFixed(2));
        if (active) setPressedGroup(tabs, active);
      }
      canvas.setAttribute('aria-label', `Scatter plot of 26 observations. Pearson r = ${signed(state.r, 2)}: ${meta.word.toLowerCase()}.`);
      draw();
    }

    function draw() {
      const mobile = window.innerWidth < 600;
      const H = mobile ? 300 : 372;
      const { ctx, w, h } = fitCanvas(canvas, H);
      const narrow = w < 380;
      const M = { l: narrow ? 36 : 46, r: narrow ? 14 : 22, t: narrow ? 26 : 32, b: narrow ? 34 : 42 };
      const pw = w - M.l - M.r, ph = h - M.t - M.b;
      const x0 = M.l, x1 = w - M.r, y0 = h - M.b, y1 = M.t;
      lastMetrics = { x0, x1, y0, y1, pw, ph };

      // grid
      ctx.save();
      ctx.strokeStyle = PAL.grid; ctx.lineWidth = 1;
      for (let i = 0; i <= 6; i++) {
        const gx = x0 + (pw * i) / 6;
        ctx.beginPath(); ctx.moveTo(gx, y1); ctx.lineTo(gx, y0); ctx.stroke();
        const gy = y1 + (ph * i) / 6;
        ctx.beginPath(); ctx.moveTo(x0, gy); ctx.lineTo(x1, gy); ctx.stroke();
      }
      ctx.restore();

      // axes
      ctx.save();
      ctx.strokeStyle = PAL.ink; ctx.lineWidth = 2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x0, y1); ctx.lineTo(x0, y0); ctx.lineTo(x1, y0); ctx.stroke();
      ctx.fillStyle = PAL.muted;
      ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'right'; ctx.textBaseline = 'top';
      ctx.fillText('x →', x1, y0 + 9);
      ctx.save();
      ctx.translate(x0 - 12, y1 + 44);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText('y →', 0, 0);
      ctx.restore();

      // map points
      const sx = pw / 5.0, sy = ph / 5.0; // data range -2.5..2.5
      const tx = (x) => x0 + pw / 2 + x * sx;
      const ty = (y) => y0 - ph / 2 - y * sy;
      const mapped = state.pts.map((p) => ({ px: tx(p.x), py: ty(p.y), x: p.x, y: p.y }));

      // OLS trend line for non-trivial |r|
      if (Math.abs(state.r) > 0.12) {
        const n = mapped.length;
        const mx = sum(mapped.map((p) => p.x)) / n, my = sum(mapped.map((p) => p.y)) / n;
        let num = 0, den = 0;
        mapped.forEach((p) => { num += (p.x - mx) * (p.y - my); den += (p.x - mx) * (p.x - mx); });
        const b = den === 0 ? 0 : num / den;
        const a = my - b * mx;
        ctx.save();
        ctx.beginPath(); ctx.rect(x0, y1, pw, ph); ctx.clip();
        const xa = -2.5, xb = 2.5;
        ctx.strokeStyle = PAL.ink; ctx.lineWidth = 2.6; ctx.setLineDash([7, 6]); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(tx(xa), ty(a + b * xa)); ctx.lineTo(tx(xb), ty(a + b * xb)); ctx.stroke();
        ctx.restore();
      }

      // points
      const rad = mobile ? 5 : 5.8;
      mapped.forEach((p) => {
        ctx.beginPath(); ctx.arc(p.px, p.py, rad, 0, Math.PI * 2);
        ctx.fillStyle = PAL.blue; ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = PAL.card; ctx.stroke();
        ctx.beginPath(); ctx.arc(p.px, p.py, rad, 0, Math.PI * 2);
        ctx.lineWidth = 1.7; ctx.strokeStyle = PAL.ink; ctx.stroke();
      });
      ctx.restore();
    }

    tabs.forEach((tab) => tab.addEventListener('click', () => select(parseFloat(tab.dataset.corr).toFixed(2))));
    select('0.90');
    observeSize(canvas.parentElement, draw);
  }

  /* ------------------------------------------------------------------------
     8. LAB 03 — LINE FITTER (LEAST SQUARES)
     ------------------------------------------------------------------------ */
  function initRegressionLab() {
    const canvas = $('#regCanvas');
    if (!canvas) return;
    const slopeEl = $('#regSlope'), intEl = $('#regIntercept');
    const slopeVal = $('#regSlopeVal'), intVal = $('#regInterceptVal');
    const eqEl = $('#regEq'), predEl = $('#regPred'), sseEl = $('#regSSE'), bestEl = $('#regBestSSE');
    const badge = $('#regBadge'), snapBtn = $('#regSnap'), resetBtn = $('#regReset');
    const residChk = $('#regResiduals');
    const INITIAL = [
      [1.2, 34], [2.1, 41], [2.8, 47], [3.5, 45], [4.2, 56], [4.9, 61],
      [5.8, 60], [6.5, 72], [7.2, 69], [8.1, 82], [8.9, 86]
    ];
    const START = { slope: 2.5, intercept: 40 };
    let pts = INITIAL.map(([x, y]) => ({ x, y }));
    let state = { slope: START.slope, intercept: START.intercept, showResiduals: true };
    let best = { slope: 0, intercept: 0, sse: 0 };
    let layout = null;
    let dragIndex = -1;
    let animId = null;
    let wasClose = false;

    function ols() {
      const n = pts.length;
      const mx = sum(pts.map((p) => p.x)) / n, my = sum(pts.map((p) => p.y)) / n;
      let num = 0, den = 0;
      pts.forEach((p) => { num += (p.x - mx) * (p.y - my); den += (p.x - mx) * (p.x - mx); });
      const b = den === 0 ? 0 : num / den;
      return { slope: b, intercept: my - b * mx };
    }
    function sseOf(b, a) { return sum(pts.map((p) => Math.pow(p.y - (a + b * p.x), 2))); }
    function recomputeBest() {
      const o = ols();
      best = { slope: o.slope, intercept: o.intercept, sse: sseOf(o.slope, o.intercept) };
    }
    function isClose() { return state.sse <= best.sse * 1.02 + 0.5; }
    function eqString(b, a) {
      const bTxt = Math.abs(b).toFixed(1);
      const sign = b < 0 ? '−' : '+';
      return `marks = ${a.toFixed(1)} ${sign} ${bTxt} × hours`;
    }
    function updateUI() {
      state.sse = sseOf(state.slope, state.intercept);
      if (slopeVal) slopeVal.textContent = state.slope.toFixed(1);
      if (intVal) intVal.textContent = Math.round(state.intercept);
      if (eqEl) eqEl.textContent = eqString(state.slope, state.intercept);
      if (sseEl) sseEl.textContent = fmtInt(state.sse);
      if (bestEl) bestEl.textContent = fmtInt(best.sse);
      const pred = state.intercept + state.slope * 6.5;
      if (predEl) {
        const off = pred < 0 || pred > 100;
        predEl.textContent = Math.round(pred) + ' marks' + (off ? ' · off the scale!' : '');
      }
      const close = isClose();
      if (badge) badge.hidden = !close;
      if (close && !wasClose) toast('Within 2% of the least-squares line — nice fitting!', 1900);
      wasClose = close;
    }
    function setSliders() {
      if (slopeEl) slopeEl.value = String(clamp(state.slope, -2, 12));
      if (intEl) intEl.value = String(clamp(state.intercept, 0, 80));
    }
    function draw() {
      const mobile = window.innerWidth < 600;
      const H = mobile ? 350 : 438;
      const { ctx, w, h } = fitCanvas(canvas, H);
      const narrow = w < 390;
      const M = { l: narrow ? 38 : 52, r: 18, t: narrow ? 34 : 38, b: narrow ? 38 : 44 };
      const pw = w - M.l - M.r, ph = h - M.t - M.b;
      const x0 = M.l, x1 = w - M.r, y0 = h - M.b, y1 = M.t;
      const X = (x) => x0 + (x / 10) * pw;
      const Y = (y) => y0 - (y / 100) * ph;
      layout = { x0, x1, y0, y1, pw, ph, w, h };

      // grid + ticks
      ctx.save();
      ctx.strokeStyle = PAL.grid; ctx.lineWidth = 1;
      ctx.fillStyle = PAL.muted; ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      for (let i = 0; i <= 5; i++) {
        const xv = i * 2, gx = X(xv);
        ctx.beginPath(); ctx.moveTo(gx, y1); ctx.lineTo(gx, y0); ctx.stroke();
        ctx.fillText(String(xv), gx, y0 + 7);
      }
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      for (let i = 0; i <= 5; i++) {
        const yv = i * 20, gy = Y(yv);
        ctx.beginPath(); ctx.moveTo(x0, gy); ctx.lineTo(x1, gy); ctx.stroke();
        ctx.fillText(String(yv), x0 - 7, gy);
      }
      ctx.restore();

      // axes
      ctx.save();
      ctx.strokeStyle = PAL.ink; ctx.lineWidth = 2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x0, y1); ctx.lineTo(x0, y0); ctx.lineTo(x1, y0); ctx.stroke();
      ctx.fillStyle = PAL.muted; ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
      ctx.fillText('Study hours →', x1, y0 + (mobile ? 32 : 38));
      ctx.save();
      ctx.translate(narrow ? 12 : 15, (y0 + y1) / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('Marks', 0, 0);
      ctx.restore();
      ctx.restore();

      // plot clip region
      ctx.save();
      ctx.beginPath(); ctx.rect(x0, y1, pw, ph); ctx.clip();

      // residual squares
      if (state.showResiduals) {
        pts.forEach((p, i) => {
          const px = X(p.x), py = Y(p.y);
          const yhat = state.intercept + state.slope * p.x;
          const pyhat = Y(yhat);
          const side = Math.abs(py - pyhat);
          if (side < 1) return;
          const s = Math.min(side, ph + 40);
          const top = Math.min(py, pyhat);
          ctx.fillStyle = i === dragIndex ? 'rgba(240, 90, 60, .28)' : 'rgba(240, 90, 60, .15)';
          ctx.strokeStyle = 'rgba(165, 45, 22, .55)';
          ctx.lineWidth = 1.25;
          ctx.fillRect(px - s / 2, top, s, s);
          ctx.strokeRect(px - s / 2, top, s, s);
        });
      }

      // best-fit line (dashed gold)
      ctx.save();
      ctx.strokeStyle = PAL.yellowDeep; ctx.lineWidth = 2.6; ctx.setLineDash([8, 6]); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(X(0), Y(best.intercept)); ctx.lineTo(X(10), Y(best.intercept + best.slope * 10)); ctx.stroke();
      ctx.restore();

      // user's line (blue)
      ctx.strokeStyle = PAL.blue; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(X(0), Y(state.intercept)); ctx.lineTo(X(10), Y(state.intercept + state.slope * 10)); ctx.stroke();
      ctx.restore();

      // points
      pts.forEach((p, i) => {
        const px = X(p.x), py = Y(p.y);
        const r = i === dragIndex ? 8.5 : 6.5;
        ctx.beginPath(); ctx.arc(px, py, r + 2.5, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,250,240,.9)'; ctx.fill();
        ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fillStyle = PAL.blue; ctx.fill();
        ctx.lineWidth = 2.1; ctx.strokeStyle = PAL.ink; ctx.stroke();
        ctx.beginPath(); ctx.arc(px - r * 0.3, py - r * 0.3, r * 0.22, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fill();
      });
    }

    function refresh() { recomputeBest(); updateUI(); draw(); }

    function handleSlider() {
      cancelAnimationFrame(animId);
      state.slope = parseFloat(slopeEl.value);
      state.intercept = parseFloat(intEl.value);
      updateUI(); draw();
    }
    slopeEl.addEventListener('input', handleSlider);
    intEl.addEventListener('input', handleSlider);
    if (residChk) residChk.addEventListener('change', () => { state.showResiduals = residChk.checked; draw(); });

    function snapToBest() {
      cancelAnimationFrame(animId);
      const fromS = state.slope, fromI = state.intercept;
      const toS = clamp(best.slope, -2, 12), toI = clamp(best.intercept, 0, 80);
      if (REDUCED) {
        state.slope = toS; state.intercept = toI; setSliders(); updateUI(); draw(); return;
      }
      const t0 = performance.now(), dur = 680;
      const step = (now) => {
        const t = clamp((now - t0) / dur, 0, 1), e = easeInOutCubic(t);
        state.slope = lerp(fromS, toS, e);
        state.intercept = lerp(fromI, toI, e);
        setSliders(); updateUI(); draw();
        if (t < 1) animId = requestAnimationFrame(step);
        else { state.slope = toS; state.intercept = toI; setSliders(); updateUI(); draw(); }
      };
      animId = requestAnimationFrame(step);
    }
    if (snapBtn) snapBtn.addEventListener('click', snapToBest);
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        cancelAnimationFrame(animId);
        pts = INITIAL.map(([x, y]) => ({ x, y }));
        state.slope = START.slope; state.intercept = START.intercept;
        state.showResiduals = true;
        if (residChk) residChk.checked = true;
        setSliders(); refresh();
      });
    }

    // dragging points
    canvas.classList.add('draggable');
    canvas.setAttribute('aria-label', 'Scatter plot of study hours against marks. Use the slope and intercept sliders beside the plot to fit the line.');
    function pointerPos(e) {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    }
    canvas.addEventListener('pointerdown', (e) => {
      if (!layout) return;
      const pos = pointerPos(e);
      let hit = -1, bestD = 24;
      pts.forEach((p, i) => {
        const px = layout.x0 + (p.x / 10) * layout.pw, py = layout.y0 - (p.y / 100) * layout.ph;
        const d = Math.hypot(pos.x - px, pos.y - py);
        if (d < bestD) { bestD = d; hit = i; }
      });
      if (hit < 0) return;
      cancelAnimationFrame(animId);
      dragIndex = hit;
      canvas.style.touchAction = 'none';
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
      e.preventDefault();
      draw();
    });
    canvas.addEventListener('pointermove', (e) => {
      if (dragIndex < 0 || !layout) return;
      e.preventDefault();
      const pos = pointerPos(e);
      const x = clamp(((pos.x - layout.x0) / layout.pw) * 10, 0.4, 9.6);
      const y = clamp(((layout.y0 - pos.y) / layout.ph) * 100, 4, 98);
      pts[dragIndex] = { x: Math.round(x * 10) / 10, y: Math.round(y) };
      refresh();
    });
    function endDrag(e) {
      if (dragIndex < 0) return;
      dragIndex = -1;
      canvas.style.touchAction = '';
      try { if (e && canvas.hasPointerCapture && canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId); } catch (err) { /* noop */ }
      refresh();
    }
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
    canvas.addEventListener('keydown', (e) => {
      const st = 0.7; // keyboard contribution: nudge the line itself
      if (e.key === 'ArrowLeft') { state.slope = clamp(state.slope - st, -2, 12); }
      else if (e.key === 'ArrowRight') { state.slope = clamp(state.slope + st, -2, 12); }
      else if (e.key === 'ArrowUp') { state.intercept = clamp(state.intercept + 3, 0, 80); }
      else if (e.key === 'ArrowDown') { state.intercept = clamp(state.intercept - 3, 0, 80); }
      else return;
      e.preventDefault(); cancelAnimationFrame(animId); setSliders(); updateUI(); draw();
    });
    canvas.setAttribute('aria-description', 'With the plot focused, arrow keys adjust the line: left and right change the slope, up and down change the intercept.');

    recomputeBest();
    setSliders();
    updateUI();
    draw();
    observeSize(canvas.parentElement, () => draw());
  }

  /* ------------------------------------------------------------------------
     9. QUICK CHECK — REGRESSION OR CLASSIFICATION?
     ------------------------------------------------------------------------ */
  function initClfCheck() {
    const cards = $$('[data-clfcard]');
    const scoreEl = $('#clfScore');
    if (!cards.length) return;
    const data = [
      { ans: 'reg', ok: 'Regression — temperature is a continuous quantity measured in °C.', hint: 'Could the answer be any number on a scale, like 31.5°C?' },
      { ans: 'clf', ok: 'Classification — the output is a category: spam or not spam.', hint: 'The output is one of two labels, not a quantity.' },
      { ans: 'reg', ok: 'Regression — a price is a continuous number, even if we round it to rupees.', hint: 'A price can take any value on a continuous scale.' },
      { ans: 'clf', ok: 'Classification — “pass” and “fail” are discrete class labels.', hint: 'Two labels, not a number on a scale.' }
    ];
    function updateScore() {
      const solved = cards.filter((c) => c.dataset.solved === '1').length;
      if (scoreEl) scoreEl.textContent = solved + ' / ' + cards.length;
      if (solved === cards.length) toast('4 / 4 — you can tell a number from a label!');
    }
    cards.forEach((card, i) => {
      const btns = $$('.sc-btn', card), fb = $('.sc-feedback', card), info = data[i];
      btns.forEach((btn) => {
        btn.addEventListener('click', () => {
          if (card.dataset.solved === '1') return;
          if (btn.dataset.choice === info.ans) {
            card.dataset.solved = '1';
            btn.classList.add('is-correct');
            btns.forEach((b) => { b.disabled = true; if (b !== btn) b.classList.add('is-muted'); });
            fb.textContent = '✓ ' + info.ok;
            fb.className = 'sc-feedback show ok';
            updateScore();
          } else {
            btn.classList.add('is-wrong'); btn.disabled = true;
            fb.textContent = 'Not quite — ' + info.hint;
            fb.className = 'sc-feedback show bad';
          }
        });
      });
    });
    updateScore();
  }

  /* ------------------------------------------------------------------------
     10. LAB 04 — KNN PLAYGROUND
     ------------------------------------------------------------------------ */
  const KNN_DATA = [
    { x: 6.2, y: 84, cls: 'pass' }, { x: 7.0, y: 90, cls: 'pass' }, { x: 5.6, y: 78, cls: 'pass' },
    { x: 8.2, y: 86, cls: 'pass' }, { x: 6.8, y: 72, cls: 'pass' }, { x: 7.8, y: 76, cls: 'pass' },
    { x: 8.8, y: 92, cls: 'pass' }, { x: 5.4, y: 88, cls: 'pass' }, { x: 7.2, y: 82, cls: 'pass' },
    { x: 6.4, y: 68, cls: 'pass' }, { x: 8.4, y: 74, cls: 'pass' }, { x: 9.0, y: 82, cls: 'pass' },
    { x: 2.2, y: 62, cls: 'risk' }, { x: 3.0, y: 70, cls: 'risk' }, { x: 2.8, y: 56, cls: 'risk' },
    { x: 4.0, y: 64, cls: 'risk' }, { x: 3.6, y: 74, cls: 'risk' }, { x: 5.0, y: 68, cls: 'risk' },
    { x: 4.6, y: 58, cls: 'risk' }, { x: 1.6, y: 70, cls: 'risk' }, { x: 3.2, y: 60, cls: 'risk' },
    { x: 4.4, y: 72, cls: 'risk' }, { x: 5.6, y: 64, cls: 'risk' }, { x: 2.4, y: 76, cls: 'risk' }
  ];

  function initKnnLab() {
    const canvas = $('#knnCanvas');
    if (!canvas) return;
    const kEl = $('#knnK'), kVal = $('#knnKVal'), regionsChk = $('#knnRegions');
    const predEl = $('#knnPred'), subEl = $('#knnPredSub'), votesEl = $('#knnVotes');
    const resultBox = $('#knnResult'), tipEl = $('#knnTip');
    const state = { k: 5, query: { x: 5.3, y: 74 }, showRegions: true, dragging: false, layout: null };
    let regionCache = { key: '', layer: null };
    const P = (p) => [(p.x) / 10, (p.y - 50) / 50]; // scaled feature space 0..1

    function analyze() {
      const q = P(state.query);
      const ranked = KNN_DATA.map((p, i) => {
        const [sx, sy] = P(p);
        return { idx: i, cls: p.cls, x: p.x, y: p.y, d: Math.hypot(sx - q[0], sy - q[1]) };
      }).sort((a, b) => a.d - b.d);
      const nn = ranked.slice(0, state.k);
      const pass = nn.filter((p) => p.cls === 'pass').length;
      const risk = state.k - pass;
      return { ranked, nn, pass, risk, label: pass > risk ? 'pass' : 'risk', nearest: new Set(nn.map((p) => p.idx)) };
    }

    function drawStar(ctx, cx, cy, outer, inner) {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const ang = -Math.PI / 2 + (i * Math.PI) / 5;
        const rad = i % 2 === 0 ? outer : inner;
        const px = cx + Math.cos(ang) * rad, py = cy + Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
    }

    function buildRegions(w, h, M) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const layer = document.createElement('canvas');
      layer.width = Math.round(w * dpr); layer.height = Math.round(h * dpr);
      const c = layer.getContext('2d');
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      const { x0, y1, pw, ph } = M;
      const step = w < 480 ? 6 : 8;
      const k = state.k;
      for (let gy = y1; gy < y1 + ph; gy += step) {
        for (let gx = x0; gx < x0 + pw; gx += step) {
          const px = (gx + step / 2 - x0) / pw; // 0..1 scaled x
          const py = 1 - ((gy + step / 2 - y1) / ph); // 0..1 scaled y
          let best = [];
          for (let i = 0; i < KNN_DATA.length; i++) {
            const p = KNN_DATA[i];
            const d = (p.x / 10 - px) * (p.x / 10 - px) + ((p.y - 50) / 50 - py) * ((p.y - 50) / 50 - py);
            if (best.length < k) { best.push({ d, cls: p.cls }); best.sort((a, b) => a.d - b.d); }
            else if (d < best[k - 1].d) { best[k - 1] = { d, cls: p.cls }; best.sort((a, b) => a.d - b.d); }
          }
          const pass = best.filter((b) => b.cls === 'pass').length;
          c.fillStyle = pass > k - pass ? 'rgba(14,156,137,.16)' : 'rgba(240,90,60,.135)';
          c.fillRect(gx, gy, step + 0.6, step + 0.6);
        }
      }
      return layer;
    }

    function draw() {
      const mobile = window.innerWidth < 600;
      const H = mobile ? 372 : 458;
      const { ctx, w, h } = fitCanvas(canvas, H);
      const narrow = w < 400;
      const M = { l: narrow ? 42 : 54, r: 16, t: narrow ? 38 : 42, b: narrow ? 44 : 48 };
      const pw = w - M.l - M.r, ph = h - M.t - M.b;
      const x0 = M.l, x1 = w - M.r, y1 = M.t, y0 = h - M.b;
      const X = (x) => x0 + (x / 10) * pw;
      const Y = (y) => y0 - ((y - 50) / 50) * ph;
      state.layout = { x0, x1, y0, y1, pw, ph, w, h };

      // decision regions layer
      if (state.showRegions) {
        const key = `${w}x${h}|k${state.k}`;
        if (regionCache.key !== key) {
          regionCache.key = key;
          regionCache.layer = buildRegions(w, h, { x0, y1, pw, ph });
        }
        ctx.drawImage(regionCache.layer, 0, 0, w, h);
      }

      // grid
      ctx.save();
      ctx.strokeStyle = state.showRegions ? 'rgba(21,37,30,.15)' : PAL.grid;
      ctx.lineWidth = 1;
      ctx.setLineDash(state.showRegions ? [4, 5] : []);
      for (let i = 0; i <= 5; i++) {
        const gx = x0 + (pw * i) / 5;
        ctx.beginPath(); ctx.moveTo(gx, y1); ctx.lineTo(gx, y0); ctx.stroke();
        const gy = y1 + (ph * i) / 5;
        ctx.beginPath(); ctx.moveTo(x0, gy); ctx.lineTo(x1, gy); ctx.stroke();
      }
      ctx.restore();

      // axes + ticks
      ctx.save();
      ctx.strokeStyle = PAL.ink; ctx.lineWidth = 2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x0, y1); ctx.lineTo(x0, y0); ctx.lineTo(x1, y0); ctx.stroke();
      ctx.fillStyle = PAL.muted; ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      [0, 2, 4, 6, 8, 10].forEach((v) => ctx.fillText(String(v), X(v), y0 + 8));
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      [50, 60, 70, 80, 90, 100].forEach((v) => ctx.fillText(String(v), x0 - 7, Y(v)));
      ctx.fillStyle = PAL.muted; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
      ctx.fillText('Study hours / week →', x1, y0 + (mobile ? 36 : 42));
      ctx.save();
      ctx.translate(narrow ? 12 : 15, (y0 + y1) / 2);
      ctx.rotate(-Math.PI / 2); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('Attendance % →', 0, 0);
      ctx.restore();
      ctx.restore();

      // clip for lines/dots
      ctx.save();
      ctx.beginPath(); ctx.rect(x0, y1, pw, ph); ctx.clip();
      const analysis = analyze();
      const qx = X(state.query.x), qy = Y(state.query.y);

      // lines to neighbours
      analysis.nn.forEach((n) => {
        const nx = X(n.x), ny = Y(n.y);
        ctx.strokeStyle = n.cls === 'pass' ? 'rgba(10,107,94,.6)' : 'rgba(165,45,22,.55)';
        ctx.lineWidth = 1.8; ctx.setLineDash([4, 4]); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(qx, qy); ctx.lineTo(nx, ny); ctx.stroke();
      });
      ctx.setLineDash([]);

      // training points
      const drawPoint = (p, i, dim) => {
        const px = X(p.x), py = Y(p.y);
        const isNear = analysis.nearest.has(i);
        ctx.save();
        ctx.globalAlpha = dim ? 0.32 : 1;
        if (isNear) {
          ctx.beginPath(); ctx.arc(px, py, mobile ? 12.5 : 14.5, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255,250,240,.82)'; ctx.fill();
          ctx.lineWidth = 2; ctx.strokeStyle = p.cls === 'pass' ? PAL.tealInk : PAL.orangeInk; ctx.stroke();
        }
        if (p.cls === 'pass') {
          ctx.beginPath(); ctx.arc(px, py, mobile ? 5.6 : 6.4, 0, Math.PI * 2);
          ctx.fillStyle = PAL.teal; ctx.fill();
          ctx.lineWidth = 2; ctx.strokeStyle = PAL.ink; ctx.stroke();
        } else {
          ctx.save(); ctx.translate(px, py); ctx.rotate(Math.PI / 4);
          roundRect(ctx, -4.9, -4.9, 9.8, 9.8, 1.6);
          ctx.fillStyle = PAL.orange; ctx.fill();
          ctx.lineWidth = 2; ctx.strokeStyle = PAL.ink; ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      };
      KNN_DATA.forEach((p, i) => { if (!analysis.nearest.has(i)) drawPoint(p, i, true); });
      KNN_DATA.forEach((p, i) => { if (analysis.nearest.has(i)) drawPoint(p, i, false); });

      // query star
      ctx.save();
      ctx.beginPath(); ctx.arc(qx, qy, 16, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,250,240,.9)'; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(110,75,224,.35)'; ctx.setLineDash([3, 4]); ctx.stroke();
      ctx.setLineDash([]);
      drawStar(ctx, qx, qy, 12.5, 5.6);
      ctx.fillStyle = PAL.violet; ctx.fill();
      ctx.lineWidth = 2.4; ctx.strokeStyle = PAL.ink; ctx.lineJoin = 'round'; ctx.stroke();
      ctx.restore();
      ctx.restore();

      // tiny in-plot labels for "all neighbours" legend? keep clean
    }

    function updateUI() {
      const a = analyze();
      const passWin = a.label === 'pass';
      if (predEl) predEl.textContent = passWin ? 'PASS' : 'AT RISK';
      if (subEl) subEl.textContent = passWin
        ? `${a.pass} of ${state.k} nearest neighbour${state.k > 1 ? 's' : ''} voted Pass.`
        : `${a.risk} of ${state.k} nearest neighbour${state.k > 1 ? 's' : ''} voted At risk.`;
      if (resultBox) resultBox.classList.toggle('is-risk', !passWin);
      if (votesEl) {
        votesEl.innerHTML = `<span class="vote-chip pass">Pass · ${a.pass}</span><span class="vote-chip risk">At risk · ${a.risk}</span>`;
      }
      if (tipEl) {
        if (state.k === 1) tipEl.textContent = 'K = 1 listens to one neighbour only: each point draws its own little island. Noisy — easy to overfit.';
        else if (state.k <= 3) tipEl.textContent = 'K = 3 still listens closely. Move the star a little and the prediction can flip.';
        else if (state.k >= 7) tipEl.textContent = 'K = 7 or 9 gives every nearby point a say. The boundary smooths out — but local detail starts to vanish.';
        else tipEl.textContent = 'K = 5 balances nearby evidence with stability. Try K = 1 and K = 9 to compare.';
      }
      canvas.setAttribute('aria-label', `K-nearest-neighbours scatter plot. K equals ${state.k}. The new student at ${state.query.x.toFixed(1)} study hours and ${Math.round(state.query.y)} percent attendance is predicted ${passWin ? 'Pass' : 'At risk'}: ${a.pass} Pass votes and ${a.risk} At risk votes.`);
    }

    function setQueryFromEvent(e) {
      if (!state.layout) return;
      const r = canvas.getBoundingClientRect();
      const px = e.clientX - r.left, py = e.clientY - r.top;
      const L = state.layout;
      state.query.x = clamp(((px - L.x0) / L.pw) * 10, 0.2, 9.8);
      state.query.y = clamp(50 + ((L.y0 - py) / L.ph) * 50, 52, 98);
      updateUI(); draw();
    }

    canvas.classList.add('draggable');
    let suppressClick = false;
    function nearStar(e) {
      if (!state.layout) return false;
      const r = canvas.getBoundingClientRect();
      const px = e.clientX - r.left, py = e.clientY - r.top;
      const sx = state.layout.x0 + (state.query.x / 10) * state.layout.pw;
      const sy = state.layout.y0 - ((state.query.y - 50) / 50) * state.layout.ph;
      return Math.hypot(px - sx, py - sy) < 26;
    }
    canvas.addEventListener('pointerdown', (e) => {
      if (!nearStar(e)) return;
      state.dragging = true;
      state.dragStart = { x: e.clientX, y: e.clientY };
      canvas.style.touchAction = 'none';
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
      e.preventDefault();
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!state.dragging) return;
      e.preventDefault();
      const d = Math.hypot(e.clientX - state.dragStart.x, e.clientY - state.dragStart.y);
      if (d > 4) suppressClick = true;
      setQueryFromEvent(e);
    });
    function stopDrag(e) {
      if (!state.dragging) return;
      state.dragging = false;
      canvas.style.touchAction = '';
      try { if (e && canvas.hasPointerCapture && canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId); } catch (err) { /* noop */ }
      setTimeout(() => { suppressClick = false; }, 60);
    }
    canvas.addEventListener('pointerup', stopDrag);
    canvas.addEventListener('pointercancel', stopDrag);
    canvas.addEventListener('click', (e) => {
      if (suppressClick) return;
      setQueryFromEvent(e);
    });
    canvas.addEventListener('keydown', (e) => {
      const dx = e.key === 'ArrowRight' ? 0.25 : e.key === 'ArrowLeft' ? -0.25 : 0;
      const dy = e.key === 'ArrowUp' ? 1.5 : e.key === 'ArrowDown' ? -1.5 : 0;
      if (!dx && !dy) return;
      e.preventDefault();
      state.query.x = clamp(state.query.x + dx, 0.2, 9.8);
      state.query.y = clamp(state.query.y + dy, 52, 98);
      draw(); updateUI();
    });
    canvas.setAttribute('aria-description', 'Click or drag on the plot to move the new student. With the plot focused, arrow keys nudge the student.');

    kEl.addEventListener('input', () => {
      state.k = parseInt(kEl.value, 10);
      kVal.textContent = String(state.k);
      updateUI(); draw();
    });
    regionsChk.addEventListener('change', () => {
      state.showRegions = regionsChk.checked;
      draw();
    });

    updateUI();
    draw();
    observeSize(canvas.parentElement, () => draw());
  }

  /* ------------------------------------------------------------------------
     11. MINI LAB — THE FRUIT STALL
     ------------------------------------------------------------------------ */
  const FRUITS = [
    { name: 'Mango', cls: 'yellow', size: 70, mixed: [17, 27], color: [11, 34], size: [50, 25] },
    { name: 'Lemon', cls: 'yellow', size: 58, mixed: [42, 19], color: [11, 68], size: [82, 18] },
    { name: 'Orange', cls: 'orange', size: 82, mixed: [72, 24], color: [31, 34], size: [18, 32] },
    { name: 'Peach', cls: 'orange', size: 58, mixed: [86, 51], color: [31, 68], size: [82, 38] },
    { name: 'Apple', cls: 'red', size: 70, mixed: [33, 51], color: [50, 34], size: [50, 50] },
    { name: 'Berry', cls: 'red', size: 58, mixed: [57, 45], color: [50, 68], size: [82, 60] },
    { name: 'Melon', cls: 'green', size: 82, mixed: [17, 72], color: [69, 34], size: [18, 68] },
    { name: 'Guava', cls: 'green', size: 70, mixed: [46, 78], color: [69, 68], size: [50, 75] },
    { name: 'Plum', cls: 'purple', size: 58, mixed: [77, 77], color: [88, 51], size: [82, 82] }
  ];
  function initFruitLab() {
    const arena = $('#fruitArena'), tabs = $$('#fruitTabs [data-fruit]'), note = $('#fruitNote');
    if (!arena) return;
    const nodes = FRUITS.map((f) => {
      const el = document.createElement('span');
      el.className = 'fruit fruit-' + f.cls;
      el.textContent = f.name;
      el.style.width = f.size + 'px';
      el.style.height = f.size + 'px';
      el.style.fontSize = (f.size >= 80 ? 13 : f.size >= 68 ? 12 : 11) + 'px';
      el.title = `${f.name} — ${f.cls}, ${f.size >= 80 ? 'large' : f.size >= 68 ? 'medium' : 'small'}`;
      arena.appendChild(el);
      return el;
    });
    const notes = {
      mixed: 'No features chosen yet — the fruits are just one mixed pile.',
      color: 'Grouped by colour → 5 clusters: yellow, orange, red, green and purple.',
      size: 'Grouped by size → 3 clusters: large (2), medium (3) and small (4).'
    };
    function apply(mode) {
      FRUITS.forEach((f, i) => {
        const pos = f[mode] || f.mixed;
        nodes[i].style.left = pos[0] + '%';
        nodes[i].style.top = pos[1] + '%';
      });
      if (note) note.textContent = notes[mode] || notes.mixed;
    }
    function sizeFruits() {
      const scale = clamp(arena.clientWidth / 420, 0.75, 1);
      FRUITS.forEach((f, i) => {
        const s = Math.round(f.size * scale);
        nodes[i].style.width = s + 'px';
        nodes[i].style.height = s + 'px';
        nodes[i].style.fontSize = Math.max(9.5, Math.round((f.size >= 80 ? 13 : f.size >= 68 ? 12 : 11) * scale)) + 'px';
      });
    }
    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        setPressedGroup(tabs, tab);
        apply(tab.dataset.fruit);
      });
    });
    sizeFruits();
    apply('mixed');
    observeSize(arena, sizeFruits);
  }

  /* ------------------------------------------------------------------------
     12. LAB 05 — K-MEANS SORTER
     ------------------------------------------------------------------------ */
  function makeKmData() {
    const rng = mulberry32(20261106);
    const blobs = [
      { cx: 2.7, cy: 2.8, sd: 0.72, n: 12 },
      { cx: 7.4, cy: 3.1, sd: 0.78, n: 12 },
      { cx: 4.9, cy: 7.5, sd: 0.72, n: 12 }
    ];
    const pts = [];
    blobs.forEach((b) => {
      for (let i = 0; i < b.n; i++) {
        pts.push({
          x: clamp(b.cx + gaussian(rng) * b.sd, 0.65, 9.35),
          y: clamp(b.cy + gaussian(rng) * b.sd, 0.65, 9.35)
        });
      }
    });
    return pts;
  }
  const KM_ANCHORS = [
    [1.5, 8.3], [8.5, 8.2], [5.0, 1.3], [1.4, 1.6], [8.6, 1.6],
    [5.0, 5.0], [8.5, 5.2], [1.5, 5.0], [5.0, 8.6]
  ];
  function initKMeansLab() {
    const canvas = $('#kmCanvas');
    if (!canvas) return;
    const kGroup = $('#kmK'), stepBtn = $('#kmStep'), autoBtn = $('#kmAuto');
    const seedBtn = $('#kmSeed'), resetBtn = $('#kmReset');
    const stateEl = $('#kmState'), roundEl = $('#kmRound'), inertiaEl = $('#kmInertia');
    const countsEl = $('#kmCounts'), convergedEl = $('#kmConverged');
    const P = makeKmData();

    const km = {
      k: 3, seed: 0, centroids: [], display: [], assignments: [], counts: [],
      phase: 'needAssign', round: 0, inertia: NaN, hasAssigned: false,
      converged: false, auto: false, autoTimer: null, anim: null
    };

    function initCentroids(k, seed) {
      const rng = mulberry32(1000 + seed * 7919 + k * 131);
      const pool = KM_ANCHORS.map((a) => [a[0], a[1]]);
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      return pool.slice(0, k).map(([x, y]) => ({ x, y }));
    }
    function nearestIdx(p, cs) {
      let bi = 0, bd = Infinity;
      for (let i = 0; i < cs.length; i++) {
        const d = (p.x - cs[i].x) ** 2 + (p.y - cs[i].y) ** 2;
        if (d < bd) { bd = d; bi = i; }
      }
      return bi;
    }
    function countsOf(assign, k) {
      const c = new Array(k).fill(0);
      assign.forEach((a) => { if (a >= 0) c[a]++; });
      return c;
    }
    function inertiaOf(assign, cs) {
      let s = 0;
      P.forEach((p, i) => { const c = assign[i]; if (c >= 0) s += (p.x - cs[c].x) ** 2 + (p.y - cs[c].y) ** 2; });
      return s;
    }
    function stopAuto() {
      km.auto = false;
      clearTimeout(km.autoTimer);
      km.autoTimer = null;
    }
    function initKm(k, seed) {
      stopAuto();
      if (km.anim) { cancelAnimationFrame(km.anim); km.anim = null; }
      km.k = k; km.seed = seed;
      km.centroids = initCentroids(k, seed);
      km.display = km.centroids.map((c) => ({ ...c }));
      km.assignments = new Array(P.length).fill(-1);
      km.counts = new Array(k).fill(0);
      km.phase = 'needAssign'; km.round = 0; km.inertia = NaN;
      km.hasAssigned = false; km.converged = false;
      updateUI(); draw();
    }
    function updateUI() {
      const counts = countsOf(km.assignments, km.k);
      km.counts = counts;
      const assigned = counts.reduce((a, b) => a + b, 0);
      if (roundEl) roundEl.textContent = String(km.round);
      if (inertiaEl) inertiaEl.textContent = km.inertia == null || isNaN(km.inertia) ? '—' : km.inertia.toFixed(1);
      if (countsEl) {
        if (assigned === 0) countsEl.innerHTML = '';
        else countsEl.innerHTML = counts.map((n, i) =>
          `<span class="km-chip"><i style="background:${CLUSTER_COLORS[i]}"></i>Cluster ${i + 1} · ${n}</span>`
        ).join('');
      }
      if (convergedEl) convergedEl.hidden = !km.converged;
      if (stepBtn) {
        stepBtn.disabled = km.phase === 'done' || km.auto;
        stepBtn.textContent = km.phase === 'needMove' ? 'Move centroids' : (km.phase === 'done' ? 'Converged ✓' : (km.hasAssigned ? 'Reassign points' : 'Assign points'));
        stepBtn.classList.toggle('is-done', km.phase === 'done');
      }
      if (autoBtn) {
        autoBtn.disabled = km.phase === 'done' || km.auto;
        autoBtn.textContent = km.auto ? 'Running…' : 'Auto-run';
      }
      if (stateEl) {
        if (km.phase === 'needMove') stateEl.innerHTML = 'Centroids are in place. Press <strong>Move centroids</strong> — each one jumps to the mean of its cluster.';
        else if (km.phase === 'needAssign' && km.hasAssigned) stateEl.innerHTML = `Round ${km.round + 1} · Centroids moved! <strong>Reassign</strong> each shopper to its nearest coloured centroid.`;
        else if (km.phase === 'done') stateEl.innerHTML = 'Converged! Assignments no longer change, so the clusters are stable. Try another K or a new seed.';
        else stateEl.innerHTML = 'Press <strong>Assign points</strong>. Every shopper joins the nearest coloured centroid.';
      }
      if (kGroup) {
        kGroup.querySelectorAll('[data-km-k]').forEach((b) => {
          const on = parseInt(b.dataset.kmK, 10) === km.k;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
      }
      canvas.setAttribute('aria-label', `K-Means clustering plot with ${P.length} shoppers, K equals ${km.k}, round ${km.round}, ${km.phase === 'done' ? 'converged' : 'not yet converged'}.` + (assigned ? ' Cluster sizes: ' + counts.map((n, i) => `cluster ${i + 1} has ${n}`).join(', ') + '.' : ''));
    }

    function tween(from, to) {
      if (km.anim) { cancelAnimationFrame(km.anim); km.anim = null; }
      if (REDUCED) { km.display = to.map((c) => ({ ...c })); draw(); return; }
      const t0 = performance.now(), dur = 470;
      km.display = from.map((c) => ({ ...c }));
      const frame = (now) => {
        const t = clamp((now - t0) / dur, 0, 1), e = easeOutCubic(t);
        km.display = from.map((c, i) => ({ x: lerp(c.x, to[i].x, e), y: lerp(c.y, to[i].y, e) }));
        draw();
        if (t < 1) km.anim = requestAnimationFrame(frame);
        else { km.anim = null; km.display = to.map((c) => ({ ...c })); draw(); }
      };
      km.anim = requestAnimationFrame(frame);
    }

    function step() {
      if (km.phase === 'done') return;
      if (km.anim) { cancelAnimationFrame(km.anim); km.anim = null; km.display = km.centroids.map((c) => ({ ...c })); }
      if (km.phase === 'needAssign') {
        const next = P.map((p) => nearestIdx(p, km.centroids));
        const first = !km.hasAssigned;
        const changed = first || next.some((c, i) => c !== km.assignments[i]);
        km.assignments = next;
        km.hasAssigned = true;
        if (first) km.round = 1;
        else if (changed) km.round += 1;
        km.counts = countsOf(km.assignments, km.k);
        km.inertia = inertiaOf(km.assignments, km.centroids);
        if (!changed) { km.phase = 'done'; km.converged = true; }
        else km.phase = 'needMove';
        updateUI(); draw();
      } else if (km.phase === 'needMove') {
        const k = km.k;
        const groups = Array.from({ length: k }, () => []);
        km.assignments.forEach((c, i) => groups[c].push(i));
        const stolen = new Set();
        // rescue empty clusters by taking the farthest point from its current centroid
        for (let ci = 0; ci < k; ci++) {
          if (groups[ci].length > 0) continue;
          let far = -1, farD = -1;
          for (let i = 0; i < P.length; i++) {
            if (stolen.has(i)) continue;
            const cur = km.assignments[i];
            if (groups[cur].length <= 1) continue;
            const d = (P[i].x - km.centroids[cur].x) ** 2 + (P[i].y - km.centroids[cur].y) ** 2;
            if (d > farD) { farD = d; far = i; }
          }
          if (far >= 0) {
            const cur = km.assignments[far];
            groups[cur] = groups[cur].filter((i) => i !== far);
            km.assignments[far] = ci;
            groups[ci].push(far);
            stolen.add(far);
          }
        }
        const prev = km.centroids.map((c) => ({ ...c }));
        const next = groups.map((g, ci) => {
          if (!g.length) return { ...km.centroids[ci] };
          return { x: sum(g.map((i) => P[i].x)) / g.length, y: sum(g.map((i) => P[i].y)) / g.length };
        });
        const moved = Math.max(...next.map((c, i) => Math.hypot(c.x - prev[i].x, c.y - prev[i].y)));
        km.centroids = next;
        km.counts = countsOf(km.assignments, k);
        km.inertia = inertiaOf(km.assignments, km.centroids);
        km.phase = 'needAssign';
        if (moved < 0.002 || km.round >= 25) { km.phase = 'done'; km.converged = true; stopAuto(); }
        updateUI();
        if (moved < 0.002) { km.display = next.map((c) => ({ ...c })); draw(); }
        else tween(prev, next);
      }
    }

    function autoTick() {
      if (!km.auto) return;
      step();
      if (km.auto && km.phase !== 'done') {
        km.autoTimer = setTimeout(autoTick, 640);
      } else {
        km.auto = false;
        updateUI();
      }
    }

    if (stepBtn) stepBtn.addEventListener('click', () => { stopAuto(); step(); updateUI(); });
    if (autoBtn) autoBtn.addEventListener('click', () => {
      if (km.auto || km.phase === 'done') return;
      km.auto = true; updateUI();
      clearTimeout(km.autoTimer);
      km.autoTimer = setTimeout(autoTick, 260);
    });
    if (seedBtn) seedBtn.addEventListener('click', () => {
      initKm(km.k, km.seed + 1);
      toast('New starting centroids placed — run K-Means again and compare the clusters.', 2200);
    });
    if (resetBtn) resetBtn.addEventListener('click', () => { initKm(km.k, 0); });
    if (kGroup) {
      kGroup.querySelectorAll('[data-km-k]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const k = parseInt(btn.dataset.kmK, 10);
          if (k === km.k && km.round === 0) return;
          initKm(k, km.seed);
        });
      });
    }

    function draw() {
      const mobile = window.innerWidth < 600;
      const H = mobile ? 362 : 452;
      const { ctx, w, h } = fitCanvas(canvas, H);
      const narrow = w < 400;
      const M = { l: narrow ? 38 : 50, r: 16, t: narrow ? 34 : 38, b: narrow ? 40 : 44 };
      const pw = w - M.l - M.r, ph = h - M.t - M.b;
      const x0 = M.l, x1 = w - M.r, y0 = h - M.b, y1 = M.t;
      const X = (x) => x0 + (x / 10) * pw, Y = (y) => y0 - (y / 10) * ph;

      // grid + ticks
      ctx.save();
      ctx.strokeStyle = PAL.grid; ctx.lineWidth = 1;
      ctx.fillStyle = PAL.muted; ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
      for (let i = 0; i <= 5; i++) {
        const v = i * 2, gx = X(v), gy = Y(v);
        ctx.beginPath(); ctx.moveTo(gx, y1); ctx.lineTo(gx, y0); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x0, gy); ctx.lineTo(x1, gy); ctx.stroke();
        ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillText(String(v), gx, y0 + 7);
        ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillText(String(v), x0 - 7, gy);
      }
      // axes
      ctx.strokeStyle = PAL.ink; ctx.lineWidth = 2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x0, y1); ctx.lineTo(x0, y0); ctx.lineTo(x1, y0); ctx.stroke();
      ctx.fillStyle = PAL.muted; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
      ctx.fillText('Visits per month →', x1, y0 + (mobile ? 33 : 39));
      ctx.save();
      ctx.translate(narrow ? 12 : 15, (y0 + y1) / 2);
      ctx.rotate(-Math.PI / 2); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('Avg. spend index →', 0, 0);
      ctx.restore();
      ctx.restore();

      // points
      const rad = mobile ? 5.3 : 6.2;
      P.forEach((p, i) => {
        const c = km.assignments[i];
        const px = X(p.x), py = Y(p.y);
        ctx.save();
        if (c < 0) {
          ctx.beginPath(); ctx.arc(px, py, rad, 0, Math.PI * 2);
          ctx.fillStyle = '#d3cbbb'; ctx.fill();
          ctx.lineWidth = 1.6; ctx.strokeStyle = '#7c8178'; ctx.setLineDash([2, 2.5]); ctx.stroke();
        } else {
          ctx.beginPath(); ctx.arc(px, py, rad + 2, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,250,240,.9)'; ctx.fill();
          ctx.beginPath(); ctx.arc(px, py, rad, 0, Math.PI * 2);
          ctx.fillStyle = CLUSTER_COLORS[c]; ctx.fill();
          ctx.lineWidth = 1.8; ctx.strokeStyle = PAL.ink; ctx.stroke();
        }
        ctx.restore();
      });

      // centroids
      km.display.forEach((c, i) => {
        const px = X(c.x), py = Y(c.y);
        const col = CLUSTER_COLORS[i];
        ctx.save();
        ctx.globalAlpha = 0.2; ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(px, py, mobile ? 16 : 19, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
        ctx.beginPath(); ctx.arc(px, py, mobile ? 9.5 : 11, 0, Math.PI * 2);
        ctx.fillStyle = PAL.card; ctx.fill();
        ctx.lineWidth = 2.4; ctx.strokeStyle = PAL.ink; ctx.stroke();
        ctx.lineWidth = 3.4; ctx.strokeStyle = col; ctx.lineCap = 'round';
        const q = mobile ? 4 : 4.8;
        ctx.beginPath(); ctx.moveTo(px - q, py - q); ctx.lineTo(px + q, py + q); ctx.moveTo(px + q, py - q); ctx.lineTo(px - q, py + q); ctx.stroke();
        ctx.restore();
      });
    }

    initKm(3, 0);
    observeSize(canvas.parentElement, () => draw());
  }

  /* ------------------------------------------------------------------------
     13. LAB 06 — REWARD RUNNER (Q-LEARNING)
     ------------------------------------------------------------------------ */
  const RL_COLS = 5, RL_ROWS = 4, RL_START = 15, RL_GOAL = 4;
  const RL_TRAPS = new Map([[12, -6], [8, -6]]); // (2,2) and (1,3)
  const RL_ACTIONS = [
    { dr: -1, dc: 0, name: 'up', arrow: '↑' },
    { dr: 0, dc: 1, name: 'right', arrow: '→' },
    { dr: 1, dc: 0, name: 'down', arrow: '↓' },
    { dr: 0, dc: -1, name: 'left', arrow: '←' }
  ];
  const RL_ALPHA = 0.5, RL_GAMMA = 0.92;
  const RL_INITIAL_STATUS = 'Chai-bot knows nothing yet — its Q-table is all zeros. Press Train 300 runs.';

  function rcOf(idx) { return { r: Math.floor(idx / RL_COLS), c: idx % RL_COLS }; }
  function rlTransition(s, a) {
    const r = Math.floor(s / RL_COLS), c = s % RL_COLS;
    const nr = r + RL_ACTIONS[a].dr, nc = c + RL_ACTIONS[a].dc;
    if (nr < 0 || nr >= RL_ROWS || nc < 0 || nc >= RL_COLS) return { ns: s, reward: -0.15, terminal: false, bump: true };
    const ns = nr * RL_COLS + nc;
    if (ns === RL_GOAL) return { ns, reward: 10, terminal: true, goal: true };
    if (RL_TRAPS.has(ns)) return { ns, reward: RL_TRAPS.get(ns), terminal: true, trap: true };
    return { ns, reward: -0.1, terminal: false };
  }

  function initRlLab() {
    const canvas = $('#rlCanvas');
    if (!canvas) return;
    const trainBtn = $('#rlTrain'), runBtn = $('#rlRun'), exploreBtn = $('#rlExplore'), resetBtn = $('#rlReset');
    const arrowsChk = $('#rlArrows'), qvalsChk = $('#rlQvals');
    const episodesEl = $('#rlEpisodes'), rewardEl = $('#rlReward'), statusEl = $('#rlStatus');

    const RL = {
      Q: new Float64Array(20 * 4), episodes: 0, rng: mulberry32(2026),
      exploreState: RL_START, bot: { r: 3, c: 0 }, running: false, runToken: 0,
      runPath: [], runPos: 0, reward: null, exploreTimer: null,
      showArrows: true, showQ: false, status: RL_INITIAL_STATUS
    };
    const maxQ = (s) => Math.max(RL.Q[s * 4], RL.Q[s * 4 + 1], RL.Q[s * 4 + 2], RL.Q[s * 4 + 3]);
    function bestAction(s) {
      let ba = 0, bv = -Infinity;
      for (let a = 0; a < 4; a++) { const v = RL.Q[s * 4 + a]; if (v > bv) { bv = v; ba = a; } }
      return ba;
    }
    function greedyPath() {
      let s = RL_START;
      const path = [s], rewards = [];
      const seen = new Set([s]);
      for (let step = 0; step < 40; step++) {
        const a = bestAction(s), tr = rlTransition(s, a);
        rewards.push(tr.reward); path.push(tr.ns);
        if (tr.terminal) return { path, rewards, reachedGoal: tr.ns === RL_GOAL };
        if (seen.has(tr.ns)) return { path, rewards, reachedGoal: false, loop: true };
        seen.add(tr.ns); s = tr.ns;
      }
      return { path, rewards, reachedGoal: false };
    }
    function cancelExploreTimer() { clearTimeout(RL.exploreTimer); RL.exploreTimer = null; }

    function updateUI() {
      if (episodesEl) episodesEl.textContent = RL.episodes.toLocaleString('en-IN');
      if (rewardEl) rewardEl.textContent = RL.reward == null ? '—' : signed(RL.reward, 1);
      if (statusEl) statusEl.textContent = RL.status;
      if (trainBtn) { trainBtn.disabled = RL.running; }
      if (runBtn) { runBtn.disabled = RL.running || RL.episodes === 0; }
      if (exploreBtn) { exploreBtn.disabled = RL.running; }
    }

    function resetBrain() {
      RL.runToken++;
      RL.running = false;
      cancelExploreTimer();
      RL.Q.fill(0); RL.episodes = 0; RL.rng = mulberry32(2026);
      RL.exploreState = RL_START; RL.bot = { r: 3, c: 0 };
      RL.runPath = []; RL.runPos = 0; RL.reward = null;
      RL.status = RL_INITIAL_STATUS;
      updateUI(); draw();
      toast('Chai-bot reset — Q-table cleared.', 1700);
    }

    function train(count = 300) {
      if (RL.running) return;
      RL.runToken++; cancelExploreTimer();
      for (let i = 0; i < count; i++) {
        const eps = Math.max(0.05, 0.9 * Math.pow(0.985, i));
        let s = RL_START;
        for (let t = 0; t < 60; t++) {
          const a = RL.rng() < eps ? Math.floor(RL.rng() * 4) : bestAction(s);
          const tr = rlTransition(s, a);
          const target = tr.reward + (tr.terminal ? 0 : RL_GAMMA * maxQ(tr.ns));
          RL.Q[s * 4 + a] += RL_ALPHA * (target - RL.Q[s * 4 + a]);
          if (tr.terminal) break;
          s = tr.ns;
        }
        RL.episodes++;
      }
      RL.exploreState = RL_START; RL.bot = { r: 3, c: 0 }; RL.runPath = []; RL.runPos = 0;
      RL.reward = null;
      RL.status = `Trained for ${count} runs (${RL.episodes.toLocaleString('en-IN')} total). Policy arrows show the best action per cell — press Run learned bot.`;
      updateUI(); draw();
      toast(`Trained for ${count} runs — policy arrows are ready.`, 1900);
    }

    function explore() {
      if (RL.running) return;
      cancelExploreTimer();
      if (RL.exploreState === RL_GOAL || RL_TRAPS.has(RL.exploreState)) RL.exploreState = RL_START;
      const s = RL.exploreState;
      const a = RL.rng() < 0.35 ? Math.floor(RL.rng() * 4) : bestAction(s);
      const tr = rlTransition(s, a);
      const target = tr.reward + (tr.terminal ? 0 : RL_GAMMA * maxQ(tr.ns));
      RL.Q[s * 4 + a] += RL_ALPHA * (target - RL.Q[s * 4 + a]);
      RL.bot = rcOf(tr.ns);
      RL.exploreState = tr.ns;
      RL.runPath = []; RL.runPos = 0; RL.reward = null;
      const name = RL_ACTIONS[a].name;
      if (tr.bump) RL.status = `Explored ${name} — bumped into the wall and received −0.15. Q-value updated.`;
      else if (tr.goal) RL.status = `Explored ${name} — reached the goal! Reward +10. Q-value updated.`;
      else if (tr.trap) RL.status = `Explored ${name} — landed on a spill trap! Reward −6. Q-value updated.`;
      else RL.status = `Explored ${name} → received −0.10. Q-value updated. Press Train to learn from many more tries.`;
      updateUI(); draw();
      if (tr.terminal) {
        const token = RL.runToken;
        RL.exploreTimer = setTimeout(() => {
          if (token === RL.runToken && !RL.running) { RL.exploreState = RL_START; RL.bot = { r: 3, c: 0 }; draw(); }
        }, 1000);
      }
    }

    function animateMove(from, to, token, dur) {
      return new Promise((resolve) => {
        if (REDUCED) {
          if (token === RL.runToken) { RL.bot = { ...to }; draw(); }
          resolve(token === RL.runToken);
          return;
        }
        const t0 = performance.now();
        const frame = (now) => {
          if (token !== RL.runToken) { resolve(false); return; }
          const t = clamp((now - t0) / dur, 0, 1), e = easeInOutCubic(t);
          RL.bot = { r: lerp(from.r, to.r, e), c: lerp(from.c, to.c, e) };
          draw();
          if (t < 1) requestAnimationFrame(frame);
          else resolve(true);
        };
        requestAnimationFrame(frame);
      });
    }

    async function runBot() {
      if (RL.running) return;
      if (RL.episodes === 0) { toast('Train Chai-bot first — press “Train 300 runs”.', 2000); return; }
      const gp = greedyPath();
      if (!gp.reachedGoal) {
        RL.status = 'The current policy has not reached the goal yet. Train again to improve it.';
        updateUI(); toast('Not there yet — train a little more.', 1900);
        return;
      }
      cancelExploreTimer();
      const token = ++RL.runToken;
      RL.running = true;
      RL.runPath = gp.path; RL.runPos = 0; RL.reward = null;
      RL.bot = rcOf(RL_START);
      RL.status = 'Chai-bot is following its learned policy…';
      updateUI(); draw();
      let total = 0;
      for (let i = 1; i < gp.path.length; i++) {
        const from = rcOf(gp.path[i - 1]), to = rcOf(gp.path[i]);
        const ok = await animateMove(from, to, token, REDUCED ? 0 : 300);
        if (!ok || token !== RL.runToken) return;
        RL.bot = { ...to }; RL.runPos = i; total += gp.rewards[i - 1];
        draw();
        if (!REDUCED && i < gp.path.length - 1) await new Promise((r) => setTimeout(r, 65));
      }
      if (token !== RL.runToken) return;
      RL.running = false; RL.reward = total;
      RL.status = `Delivered in ${gp.path.length - 1} steps! Total reward ${signed(total, 2)} — that is the policy Q-learning discovered.`;
      updateUI(); draw();
      toast(`Delivered in ${gp.path.length - 1} steps — total reward ${signed(total, 2)}.`, 2800);
    }

    if (trainBtn) trainBtn.addEventListener('click', () => train(300));
    if (runBtn) runBtn.addEventListener('click', runBot);
    if (exploreBtn) exploreBtn.addEventListener('click', explore);
    if (resetBtn) resetBtn.addEventListener('click', resetBrain);
    if (arrowsChk) arrowsChk.addEventListener('change', () => { RL.showArrows = arrowsChk.checked; draw(); });
    if (qvalsChk) qvalsChk.addEventListener('change', () => { RL.showQ = qvalsChk.checked; draw(); });

    function draw() {
      const parentW = canvas.parentElement.clientWidth;
      const cell = Math.floor(Math.min((parentW - 28) / RL_COLS, 88));
      const gridW = cell * RL_COLS;
      const ox = Math.round((parentW - gridW) / 2);
      const oy = 36;
      const H = oy + cell * RL_ROWS + 16;
      const { ctx, w } = fitCanvas(canvas, H);
      const X = (c) => ox + c * cell, Y = (r) => oy + r * cell;

      for (let r = 0; r < RL_ROWS; r++) {
        for (let c = 0; c < RL_COLS; c++) {
          const idx = r * RL_COLS + c;
          const x = X(c) + 3, y = Y(r) + 3, cw = cell - 6, ch = cell - 6;
          const isGoal = idx === RL_GOAL, isTrap = RL_TRAPS.has(idx), isStart = idx === RL_START;
          const pathIdx = RL.runPath.indexOf(idx);
          const inPath = pathIdx >= 0 && pathIdx <= RL.runPos && !isGoal && !isTrap;
          roundRect(ctx, x, y, cw, ch, 11);
          ctx.fillStyle = isGoal ? PAL.teal : isTrap ? 'rgba(240,90,60,.3)' : inPath ? 'rgba(53,86,232,.42)' : 'rgba(255,246,226,.075)';
          ctx.fill();
          ctx.lineWidth = 1.4;
          ctx.strokeStyle = isGoal ? 'rgba(255,246,226,.55)' : isTrap ? 'rgba(240,90,60,.85)' : inPath ? 'rgba(160,175,255,.85)' : 'rgba(255,246,226,.12)';
          ctx.stroke();

          if (isStart) {
            ctx.fillStyle = 'rgba(245,200,75,.9)'; ctx.font = '700 8.5px Bahnschrift, "Arial Narrow", sans-serif';
            ctx.textAlign = 'left'; ctx.textBaseline = 'top';
            ctx.fillText('START', x + 7, y + 6);
          }
          if (isTrap) {
            const cx = x + cw / 2, cy = y + ch / 2 - 5;
            ctx.beginPath(); ctx.moveTo(cx, cy - 9); ctx.lineTo(cx + 11, cy + 9); ctx.lineTo(cx - 11, cy + 9); ctx.closePath();
            ctx.fillStyle = PAL.orange; ctx.fill(); ctx.lineWidth = 1.4; ctx.strokeStyle = '#ffe2d8'; ctx.stroke();
            ctx.fillStyle = '#3a150b'; ctx.font = '800 12px "Segoe UI", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('!', cx, cy + 2.5);
            ctx.fillStyle = '#ffd7ca'; ctx.font = '700 10.5px Bahnschrift, "Arial Narrow", sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillText('−6', cx, cy + 13);
          }
          if (isGoal) {
            const fx = x + cw / 2 - 9, fy = y + ch / 2 - 13;
            ctx.fillStyle = '#fffaf0'; ctx.fillRect(fx, fy, 2.4, 25);
            const sq = 5.4;
            for (let rr = 0; rr < 2; rr++) for (let cc = 0; cc < 3; cc++) {
              ctx.fillStyle = (rr + cc) % 2 === 0 ? PAL.yellow : '#fffaf0';
              ctx.fillRect(fx + 2.4 + cc * sq, fy + rr * sq, sq, sq);
            }
            ctx.fillStyle = '#fffaf0'; ctx.font = '700 10.5px Bahnschrift, "Arial Narrow", sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillText('+10', x + cw / 2, y + ch / 2 + 11);
          }

          // policy arrow
          if (RL.showArrows && !isGoal && !isTrap && (RL.episodes > 0 || maxQ(idx) !== 0)) {
            const a = bestAction(idx);
            const cx = x + cw / 2, cy = y + ch / 2;
            const len = cell * 0.19;
            const dx = RL_ACTIONS[a].dc * len, dy = RL_ACTIONS[a].dr * len;
            ctx.strokeStyle = 'rgba(255,246,226,.55)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(cx - dx, cy - dy); ctx.lineTo(cx + dx, cy + dy); ctx.stroke();
            drawArrowHead(ctx, cx - dx, cy - dy, cx + dx * 1.4, cy + dy * 1.4, cell * 0.12);
          }
          if (RL.showQ) {
            ctx.fillStyle = 'rgba(213,232,221,.82)'; ctx.font = '600 9.5px Consolas, monospace';
            ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
            ctx.fillText(maxQ(idx).toFixed(1), x + cw - 6, y + ch - 5);
          }
        }
      }

      // bot
      const bx0 = ox + (RL.bot.c + 0.5) * cell, by0 = oy + (RL.bot.r + 0.5) * cell;
      const nearGoal = Math.abs(RL.bot.r - 0) < 0.02 && Math.abs(RL.bot.c - 4) < 0.02;
      const nearTrap = Array.from(RL_TRAPS.keys()).some((idx) => {
        const t = rcOf(idx);
        return Math.abs(RL.bot.r - t.r) < 0.02 && Math.abs(RL.bot.c - t.c) < 0.02;
      });
      const restingTerminal = nearGoal || nearTrap;
      const bx = bx0 + (restingTerminal ? cell * 0.17 : 0);
      const by = by0 + (restingTerminal ? -cell * 0.05 : 0);
      const size = Math.min(cell * 0.48, 36) * (restingTerminal ? 0.8 : 1);
      const half = size / 2;
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,.28)';
      ctx.beginPath(); ctx.ellipse(bx, by + half + 3, half * 0.8, 4, 0, 0, Math.PI * 2); ctx.fill();
      // antenna
      ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = 2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(bx, by - half); ctx.lineTo(bx, by - half - 6); ctx.stroke();
      ctx.beginPath(); ctx.arc(bx, by - half - 8, 3.2, 0, Math.PI * 2); ctx.fillStyle = PAL.yellow; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = PAL.ink; ctx.stroke();
      // body
      roundRect(ctx, bx - half, by - half, size, size, size * 0.3);
      ctx.fillStyle = '#5b78ff'; ctx.fill();
      ctx.lineWidth = 2.2; ctx.strokeStyle = '#fffaf0'; ctx.stroke();
      // eyes + smile
      const eyeR = Math.max(2.2, size * 0.085);
      ctx.fillStyle = '#fffaf0';
      ctx.beginPath(); ctx.arc(bx - size * 0.2, by - size * 0.08, eyeR, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(bx + size * 0.2, by - size * 0.08, eyeR, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = Math.max(1.6, size * 0.055); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(bx, by + size * 0.08, size * 0.16, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      ctx.restore();
    }

    updateUI();
    draw();
    observeSize(canvas.parentElement, () => draw());
  }

  /* ------------------------------------------------------------------------
     14. SELF-CHECK QUIZ
     ------------------------------------------------------------------------ */
  const QUIZ = [
    {
      q: 'Which statement best describes machine learning?',
      opts: [
        'A computer follows every rule a programmer writes.',
        'A computer learns patterns from data to make predictions without being explicitly programmed for every rule.',
        'A computer stores data in a spreadsheet.',
        'A computer can only solve maths problems.'
      ],
      a: 1,
      why: 'ML finds patterns and relationships in data, then generalises to make decisions on new, unseen examples.'
    },
    {
      q: 'A model scores 99% on its training data but performs poorly on new data. What has happened?',
      opts: ['Underfitting', 'Overfitting', 'Clustering', 'Reinforcement learning'],
      a: 1,
      why: 'The model memorised the training data — including its noise — instead of learning the underlying pattern. That is overfitting.'
    },
    {
      q: 'A robot vacuum learns which routes work by receiving +1 for clean patches and −1 for collisions. Which type of learning is this?',
      opts: ['Supervised learning', 'Unsupervised learning', 'Reinforcement learning', 'Clustering'],
      a: 2,
      why: 'The agent acts in an environment and learns from rewards and penalties — the hallmark of reinforcement learning.'
    },
    {
      q: 'A music app groups listeners by similar listening habits, with no predefined groups. Which type of learning is this?',
      opts: ['Supervised regression', 'Supervised classification', 'Unsupervised clustering', 'Reinforcement learning'],
      a: 2,
      why: 'There are no labels to predict. The app discovers natural groups by similarity — clustering, an unsupervised method.'
    },
    {
      q: 'Which one of these is a regression problem?',
      opts: [
        'Classifying an email as spam or not spam.',
        'Predicting tomorrow’s temperature in °C.',
        'Grouping unlabelled shoppers into segments.',
        'Deciding whether a student gets “pass” or “fail”.'
      ],
      a: 1,
      why: 'Temperature is a continuous number on a scale, so predicting it is regression. Spam/not spam and pass/fail are labels (classification); grouping is clustering.'
    },
    {
      q: 'In K-Nearest Neighbours, what does K represent?',
      opts: ['The number of clusters', 'The number of features', 'The number of nearest neighbours that vote', 'The number of training epochs'],
      a: 2,
      why: 'K is the number of closest labelled training points allowed to vote on the new example’s class.'
    },
    {
      q: 'In K-Means, right after each point is assigned to its nearest centroid, what happens next?',
      opts: [
        'Each centroid moves to the mean of the points assigned to it.',
        'The number of clusters doubles.',
        'A human relabels every point.',
        'All centroids move to (0, 0).'
      ],
      a: 0,
      why: 'K-Means alternates two moves: assign points to the nearest centroid, then move each centroid to the mean position of its cluster. Repeat until stable.'
    },
    {
      q: 'A correlation coefficient of r = −0.85 indicates:',
      opts: [
        'A weak positive linear relationship.',
        'No relationship between the variables.',
        'A strong negative linear relationship.',
        'Proof that x causes y.'
      ],
      a: 2,
      why: 'The sign is negative (as x increases, y tends to decrease) and 0.85 is close to −1, so the linear relationship is strong. Correlation never proves causation.'
    }
  ];

  function initQuiz() {
    const body = $('#quizBody'), counter = $('#quizCounter'), scorePill = $('#quizScore'), bar = $('#quizBarFill');
    if (!body) return;
    body.setAttribute('tabindex', '-1');
    const letters = 'ABCD';
    let state = { idx: 0, answers: new Array(QUIZ.length).fill(null), score: 0, locked: false };

    function updateBar(frac) { if (bar) bar.style.width = Math.max(4, Math.round(frac * 100)) + '%'; }

    function renderQuestion() {
      state.locked = false;
      const q = QUIZ[state.idx];
      if (counter) counter.textContent = `Question ${state.idx + 1} of ${QUIZ.length}`;
      if (scorePill) scorePill.textContent = `Score ${state.score} / ${QUIZ.length}`;
      updateBar(state.idx / QUIZ.length);
      body.innerHTML = `
        <div class="quiz-question">${q.q}</div>
        <div class="quiz-options" role="group" aria-label="Answer options">
          ${q.opts.map((o, i) => `<button class="quiz-option" type="button" data-opt="${i}"><span class="opt-letter">${letters[i]}</span><span>${o}</span></button>`).join('')}
        </div>
        <div class="quiz-feedback" role="status" hidden></div>
        <div class="quiz-actions">
          <span class="quiz-hint">Pick the best answer — you’ll see why straight away.</span>
          <button class="quiz-next btn btn-primary btn-sm" type="button" hidden>${state.idx === QUIZ.length - 1 ? 'See my result' : 'Next question'} <svg class="icon"><use href="#i-arrow"/></svg></button>
        </div>`;
      const opts = $$('.quiz-option', body), fb = $('.quiz-feedback', body), next = $('.quiz-next', body), hint = $('.quiz-hint', body);
      opts.forEach((btn) => {
        btn.addEventListener('click', () => {
          if (state.locked) return;
          state.locked = true;
          const chosen = parseInt(btn.dataset.opt, 10);
          const correct = chosen === q.a;
          state.answers[state.idx] = chosen;
          if (correct) state.score++;
          opts.forEach((b, i) => {
            b.disabled = true;
            if (i === q.a) b.classList.add('is-correct');
            else if (i === chosen) b.classList.add('is-wrong');
            else b.classList.add('is-dim');
          });
          fb.hidden = false;
          fb.className = 'quiz-feedback ' + (correct ? 'ok' : 'bad');
          fb.innerHTML = correct
            ? `<strong>Correct.</strong> ${q.why}`
            : `<strong>Not quite — the answer is ${letters[q.a]}: ${q.opts[q.a]}.</strong> ${q.why}`;
          if (scorePill) scorePill.textContent = `Score ${state.score} / ${QUIZ.length}`;
          if (hint) hint.textContent = correct ? 'Nice — one more when you are ready.' : 'Read the explanation, then keep going.';
          next.hidden = false;
          next.focus({ preventScroll: true });
        });
      });
      next.addEventListener('click', () => {
        if (state.idx < QUIZ.length - 1) {
          state.idx++;
          renderQuestion();
          body.focus({ preventScroll: true });
        } else {
          renderResult();
        }
      });
    }

    function renderResult() {
      const total = QUIZ.length, score = state.score, pct = Math.round((score / total) * 100);
      let meta;
      if (score === total) meta = { tagClass: 'tag-teal', tag: 'PERFECT SCORE', title: 'Exam ready — full marks!', text: 'You nailed every concept in Unit 6. Keep the cheat sheet handy for a quick revision and help a classmate with the labs.' };
      else if (score >= 6) meta = { tagClass: 'tag-blue', tag: 'STRONG WORK', title: 'Nearly there — just a couple to tidy up.', text: 'Your big-picture understanding is solid. Look at the questions you missed below, revisit that lab, and take another run.' };
      else if (score >= 4) meta = { tagClass: 'tag-violet', tag: 'GOOD START', title: 'The basics are clicking.', text: 'Re-read the six exam traps and replay the two labs tied to the questions you missed. One more attempt will make a big difference.' };
      else meta = { tagClass: 'tag-orange', tag: 'KEEP GOING', title: 'Worth another run — you have the labs right here.', text: 'Don’t just re-read: play with the Line fitter, KNN playground and K-Means sorter first, then return to the cheat sheet and retry the quiz.' };
      if (counter) counter.textContent = 'Your result';
      if (scorePill) scorePill.textContent = `Score ${score} / ${total}`;
      updateBar(1);
      body.innerHTML = `
        <div class="quiz-result" role="region" aria-label="Quiz result">
          <div class="score-ring" style="--score:${pct}"><div><strong>${score}/${total}</strong><span>score</span></div></div>
          <div class="result-copy">
            <span class="tag ${meta.tagClass}">${meta.tag}</span>
            <h4>${meta.title}</h4>
            <p>${meta.text}</p>
          </div>
          <div class="result-review" aria-label="Answer review">
            ${QUIZ.map((q, i) => {
              const chosen = state.answers[i], ok = chosen === q.a;
              return `<div class="result-item ${ok ? 'ok' : 'bad'}"><span class="ri-mark" aria-hidden="true">${ok ? '✓' : '✗'}</span><div><b>Q${i + 1}.</b> ${ok ? 'Correct.' : `Correct answer: ${letters[q.a]} — ${q.opts[q.a]}`}</div></div>`;
            }).join('')}
          </div>
          <div class="result-actions">
            <button class="btn btn-primary btn-sm" type="button" id="quizRetry"><svg class="icon"><use href="#i-reset"/></svg> Try again</button>
          </div>
        </div>`;
      const retry = $('#quizRetry', body);
      if (retry) retry.addEventListener('click', () => {
        state = { idx: 0, answers: new Array(QUIZ.length).fill(null), score: 0, locked: false };
        renderQuestion();
        const quizEl = $('#quiz');
        if (quizEl) window.scrollTo({ top: quizEl.getBoundingClientRect().top + window.scrollY - 110, behavior: REDUCED ? 'auto' : 'smooth' });
      });
      body.focus({ preventScroll: true });
      toast(`Quiz complete — ${score} / ${total}. ${meta.title}`, 2600);
    }

    renderQuestion();
  }

  /* ------------------------------------------------------------------------
     15. STUDY BEAT — GENERATED WITH THE WEB AUDIO API (NO AUDIO FILES)
     ------------------------------------------------------------------------ */
  function initMusic() {
    const btn = $('#btnMusic'), label = $('#btnMusicLabel');
    if (!btn) return;
    let ctx = null, master = null, delayIn = null, noiseBuf = null;
    let timer = null, nextTime = 0, step = 0, playing = false;

    const BPM = 84, STEP_DUR = (60 / BPM) / 4, BAR_DUR = STEP_DUR * 16;
    const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
    const CHORDS = [
      [53, 57, 60, 64, 67], // Fmaj9
      [50, 53, 57, 60, 64], // Dm9
      [46, 50, 53, 57, 62], // Bbmaj7(add9 colour)
      [48, 52, 55, 57, 62]  // C6/9
    ];
    const ROOTS = [41, 38, 34, 36];
    const ARPS = [
      [72, 76, 77, 76, 72, 69, 72, 76],
      [74, 77, 81, 77, 74, 72, 74, 77],
      [70, 74, 77, 74, 70, 69, 70, 74],
      [72, 76, 79, 76, 74, 72, 69, 67]
    ];

    function ensureAudio() {
      if (ctx) return true;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      try {
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 0.0001;
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -18; comp.knee.value = 22; comp.ratio.value = 3;
        comp.attack.value = 0.008; comp.release.value = 0.22;
        master.connect(comp); comp.connect(ctx.destination);
        // tempo delay for the plucks
        delayIn = ctx.createGain();
        const delay = ctx.createDelay(1.0);
        delay.delayTime.value = 0.29;
        const fb = ctx.createGain(); fb.gain.value = 0.26;
        const wet = ctx.createGain(); wet.gain.value = 0.2;
        delayIn.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(master);
        // one shared noise buffer for hats + snare
        const len = Math.floor(ctx.sampleRate * 0.6);
        noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
        const d = noiseBuf.getChannelData(0), rng = mulberry32(909);
        for (let i = 0; i < len; i++) d[i] = rng() * 2 - 1;
        return true;
      } catch (err) {
        ctx = null; return false;
      }
    }

    function pad(bar, t) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass'; filter.frequency.value = 1150; filter.Q.value = 0.4;
      filter.connect(master);
      CHORDS[bar].forEach((note) => {
        const osc = ctx.createOscillator(), g = ctx.createGain();
        osc.type = 'triangle'; osc.frequency.value = midi(note);
        const amp = note >= 60 ? 0.022 : 0.03;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(amp, t + 0.28);
        g.gain.setValueAtTime(amp, t + BAR_DUR * 0.72);
        g.gain.exponentialRampToValueAtTime(0.0001, t + BAR_DUR * 1.04);
        osc.connect(g); g.connect(filter);
        osc.start(t); osc.stop(t + BAR_DUR * 1.08);
      });
    }
    function bass(note, t) {
      const osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = 'sine'; osc.frequency.value = midi(note);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.19, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.52);
      osc.connect(g); g.connect(master);
      osc.start(t); osc.stop(t + 0.56);
    }
    function pluck(note, t) {
      const osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = 'triangle'; osc.frequency.value = midi(note);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.058, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.58);
      osc.connect(g); g.connect(master);
      const send = ctx.createGain(); send.gain.value = 0.38;
      g.connect(send); send.connect(delayIn);
      osc.start(t); osc.stop(t + 0.62);
    }
    function kick(t) {
      const osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(138, t);
      osc.frequency.exponentialRampToValueAtTime(44, t + 0.15);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.42, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
      osc.connect(g); g.connect(master);
      osc.start(t); osc.stop(t + 0.28);
    }
    function noiseHit(t, type, freq, q, peak, decay, sendAmount) {
      const src = ctx.createBufferSource(); src.buffer = noiseBuf;
      const filter = ctx.createBiquadFilter(); filter.type = type; filter.frequency.value = freq; filter.Q.value = q;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
      src.connect(filter); filter.connect(g); g.connect(master);
      if (sendAmount) { const send = ctx.createGain(); send.gain.value = sendAmount; g.connect(send); send.connect(delayIn); }
      src.start(t); src.stop(t + decay + 0.03);
    }
    function snare(t) {
      noiseHit(t, 'bandpass', 1750, 0.8, 0.075, 0.13, 0.18);
      const osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = 'triangle'; osc.frequency.setValueAtTime(190, t); osc.frequency.exponentialRampToValueAtTime(120, t + 0.08);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.035, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      osc.connect(g); g.connect(master); osc.start(t); osc.stop(t + 0.11);
    }

    function scheduleStep(s, t) {
      const bar = Math.floor(s / 16) % 4;
      const b = s % 16;
      if (b === 0) pad(bar, t);
      if (b === 0 || b === 8) bass(ROOTS[bar], t);
      if (b === 0 || b === 8) kick(t);
      if (b === 4 || b === 12) snare(t);
      if (b % 2 === 0) {
        const swing = (b % 4 === 2) ? 0.034 : 0;
        noiseHit(t + swing, 'highpass', 6800, 0.6, (b % 4 === 0) ? 0.036 : 0.02, (b % 4 === 0) ? 0.05 : 0.032, 0);
        const note = ARPS[bar][b / 2];
        pluck(note, t + (b % 4 === 2 ? 0.012 : 0));
      }
    }
    function scheduler() {
      if (!playing || !ctx) return;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      while (nextTime < ctx.currentTime + 0.18) {
        scheduleStep(step, nextTime);
        nextTime += STEP_DUR;
        step = (step + 1) % 64;
      }
    }
    function updateUi() {
      btn.classList.toggle('is-playing', playing);
      btn.setAttribute('aria-pressed', playing ? 'true' : 'false');
      btn.setAttribute('aria-label', playing ? 'Pause the study beat' : 'Play the study beat');
      if (label) label.textContent = playing ? 'Music on' : 'Music off';
    }
    function start() {
      if (!ensureAudio()) { toast('Web Audio is not supported in this browser, so the study beat cannot play.'); return; }
      try {
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});
        playing = true;
        step = 0;
        nextTime = ctx.currentTime + 0.08;
        const now = ctx.currentTime;
        master.gain.cancelScheduledValues(now);
        master.gain.setValueAtTime(0.0001, now);
        master.gain.linearRampToValueAtTime(0.36, now + 0.55);
        clearInterval(timer);
        scheduler();
        timer = setInterval(scheduler, 45);
        updateUi();
        toast('Study beat on — a mellow 84 BPM loop, generated live in your browser.', 2300);
      } catch (err) {
        playing = false; clearInterval(timer); updateUi();
        toast('Could not start audio in this browser.');
      }
    }
    function stop() {
      playing = false;
      clearInterval(timer); timer = null;
      if (ctx && master) {
        const now = ctx.currentTime;
        try {
          master.gain.cancelScheduledValues(now);
          master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
          master.gain.linearRampToValueAtTime(0.0001, now + 0.3);
        } catch (err) { /* noop */ }
      }
      updateUi();
    }
    btn.addEventListener('click', () => { if (playing) stop(); else start(); });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && playing) stop();
    });
  }

  /* ------------------------------------------------------------------------
     16. INITIALISE EVERYTHING
     ------------------------------------------------------------------------ */
  function init() {
    $$('svg.icon').forEach((svg) => {
      svg.setAttribute('aria-hidden', 'true');
      svg.setAttribute('focusable', 'false');
    });
    buildScrollUI();
    initDrawer();
    initCaptions();
    initPipeline();
    initOverfit();
    initScenarioSorter();
    initCorrelationLab();
    initRegressionLab();
    initClfCheck();
    initKnnLab();
    initFruitLab();
    initKMeansLab();
    initRlLab();
    initQuiz();
    initMusic();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
