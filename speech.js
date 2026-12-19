(() => {
  const STAGE_W = 1920;
  const STAGE_H = 1080;
  const STORE_KEY = 'speech-ux-ai';
  const isPresenter = new URLSearchParams(location.search).has('presenter');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  const viewport = $('#viewport');
  const stage = $('#stage');
  const slides = $$('.slide', stage);
  const notes = window.SPEECH_NOTES || [];
  const channel = 'BroadcastChannel' in window ? new BroadcastChannel('speech-ux-ai') : null;

  const maxStep = (slide) => Math.max(0, ...$$('[data-build]', slide).map((el) => +el.dataset.build));

  const state = { index: 0, step: 0 };

  /* ---------- Stage scaling ---------- */

  function fit() {
    const r = viewport.getBoundingClientRect();
    const s = Math.min(r.width / STAGE_W, r.height / STAGE_H);
    stage.style.setProperty('--scale', s);
    fitClones();
  }

  function fitClones() {
    $$('.thumb, .presenter__next-frame').forEach((box) => {
      const clone = $('.stage-clone', box);
      if (clone) clone.style.setProperty('--s', box.clientWidth / STAGE_W);
    });
  }

  new ResizeObserver(fit).observe(viewport);

  /* ---------- Navigation ---------- */

  function render() {
    slides.forEach((slide, i) => {
      const active = i === state.index;
      slide.classList.toggle('is-active', active);
      slide.setAttribute('aria-hidden', String(!active));
      slide.inert = !active;
      if (active) {
        $$('[data-build]', slide).forEach((el) => el.classList.toggle('is-built', +el.dataset.build <= state.step));
      }
    });
    $('#counter').textContent = `${state.index + 1} / ${slides.length}`;
    $('#progress').style.width = `${((state.index + 1) / slides.length) * 100}%`;
    document.title = `${state.index + 1}. ${slides[state.index].dataset.title}`;
    const hash = `#${state.index + 1}`;
    if (location.hash !== hash) history.replaceState(null, '', hash + '');
    if (isPresenter) renderPresenter();
  }

  function go(index, step = 0, { broadcast = true } = {}) {
    index = Math.max(0, Math.min(slides.length - 1, index));
    step = Math.max(0, Math.min(maxStep(slides[index]), step));
    // Going to another slide resets the builds of the one we leave.
    if (index !== state.index) {
      $$('[data-build]', slides[state.index]).forEach((el) => el.classList.remove('is-built'));
    }
    const entered = index !== state.index || !state.started;
    state.started = true;
    state.index = index;
    state.step = step;
    render();
    if (entered) countUp(slides[index]);
    if (broadcast && channel) channel.postMessage({ type: 'go', index, step });
    startTimer();
  }

  // Numbers marked data-count roll up from 0 when their slide opens,
  // in step with their card's entrance (--i on the card).
  function countUp(slide) {
    $$('[data-count]', slide).forEach((el) => {
      const to = +el.dataset.count;
      const suffix = el.dataset.suffix || '';
      if (reduceMotion) { el.textContent = to + suffix; return; }
      const i = +(getComputedStyle(el.closest('.card') || el).getPropertyValue('--i') || 0);
      const start = performance.now() + 250 + i * 110;
      const dur = 1200;
      el.textContent = '0' + suffix;
      const tick = (now) => {
        const p = Math.min(1, Math.max(0, (now - start) / dur));
        el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))) + suffix;
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      // Safety net: always land on the final number, even if frames are paused.
      setTimeout(() => { el.textContent = to + suffix; }, 250 + i * 110 + dur + 100);
    });
  }

  function next() {
    if (state.step < maxStep(slides[state.index])) go(state.index, state.step + 1);
    else if (state.index < slides.length - 1) go(state.index + 1, 0);
  }

  function prev() {
    if (state.step > 0) go(state.index, state.step - 1);
    else if (state.index > 0) go(state.index - 1, maxStep(slides[state.index - 1]));
  }

  const fromHash = () => {
    const n = parseInt(location.hash.slice(1), 10);
    return Number.isFinite(n) ? n - 1 : 0;
  };
  window.addEventListener('hashchange', () => {
    const i = fromHash();
    if (i !== state.index) go(i);
  });

  /* ---------- Clones (overview thumbnails, presenter preview) ---------- */

  function cloneSlide(i) {
    const wrap = document.createElement('div');
    wrap.className = 'stage-clone';
    const copy = slides[i].cloneNode(true);
    copy.classList.add('is-active');
    copy.removeAttribute('aria-hidden');
    copy.inert = true;
    $$('[data-build]', copy).forEach((el) => el.classList.add('is-built'));
    $$('[id]', copy).forEach((el) => el.removeAttribute('id'));
    $$('[contenteditable]', copy).forEach((el) => el.removeAttribute('contenteditable'));
    wrap.append(copy);
    wrap.setAttribute('aria-hidden', 'true');
    return wrap;
  }

  /* ---------- Overview ---------- */

  const overview = $('#overview');

  function openOverview() {
    closeOverlays();
    overview.replaceChildren(
      ...slides.map((slide, i) => {
        const b = document.createElement('button');
        b.className = 'thumb' + (i === state.index ? ' is-current' : '');
        b.setAttribute('aria-label', `Slide ${i + 1}: ${slide.dataset.title}`);
        const num = document.createElement('span');
        num.className = 'thumb__num';
        num.textContent = String(i + 1).padStart(2, '0');
        b.append(num, cloneSlide(i));
        b.addEventListener('click', () => { closeOverlays(); go(i); });
        return b;
      })
    );
    overview.hidden = false;
    requestAnimationFrame(fitClones);
    $('.thumb.is-current', overview)?.focus();
  }

  /* ---------- Overlays ---------- */

  const overlays = ['#overview', '#lightbox', '#help', '#blackout'].map((s) => $(s));
  const anyOverlay = () => overlays.some((o) => !o.hidden);
  function closeOverlays() { overlays.forEach((o) => (o.hidden = true)); }
  const toggle = (el) => { const open = el.hidden; closeOverlays(); el.hidden = !open; };

  $('#lightbox').addEventListener('click', closeOverlays);
  $('#help').addEventListener('click', closeOverlays);
  $('#blackout').addEventListener('click', closeOverlays);

  $$('[data-zoom]').forEach((btn) =>
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      $('#lightbox img').src = btn.dataset.zoom;
      $('#lightbox img').alt = $('img', btn).alt;
      closeOverlays();
      $('#lightbox').hidden = false;
    })
  );

  /* ---------- Input ---------- */

  const isEditing = (el) => el && (el.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(el.tagName));

  document.addEventListener('keydown', (e) => {
    if (isEditing(e.target)) {
      if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); e.target.blur(); }
      return;
    }
    if (e.metaKey || e.ctrlKey || e.altKey) return;

    // Arrow keys move the selection inside the overview grid.
    if (!overview.hidden && ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(e.key)) {
      const thumbs = $$('.thumb', overview);
      const cur = thumbs.indexOf(document.activeElement);
      const cols = Math.max(1, Math.round(overview.clientWidth / (thumbs[0].offsetWidth + 24)));
      const delta = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[e.key];
      thumbs[Math.max(0, Math.min(thumbs.length - 1, (cur < 0 ? state.index : cur) + delta))].focus();
      e.preventDefault();
      return;
    }

    switch (e.key) {
      case 'ArrowRight': case 'ArrowDown': case 'PageDown': case ' ': case 'Enter':
        if (e.key === 'Enter' && document.activeElement?.closest('button')) return;
        if (anyOverlay()) { closeOverlays(); if (e.key !== ' ') return; }
        e.preventDefault(); next(); break;
      case 'ArrowLeft': case 'ArrowUp': case 'PageUp': case 'Backspace':
        if (anyOverlay()) closeOverlays();
        e.preventDefault(); prev(); break;
      case 'Home': e.preventDefault(); go(0); break;
      case 'End': e.preventDefault(); go(slides.length - 1, maxStep(slides[slides.length - 1])); break;
      case 'o': case 'O': overview.hidden ? openOverview() : closeOverlays(); break;
      case 'Escape': anyOverlay() ? closeOverlays() : openOverview(); break;
      case 'f': case 'F': toggleFullscreen(); break;
      case 'p': case 'P': openPresenter(); break;
      case 'b': case 'B': case '.': toggle($('#blackout')); break;
      case '?': case 'h': case 'H': toggle($('#help')); break;
      default:
        if (/^[0-9]$/.test(e.key)) go(e.key === '0' ? 9 : +e.key - 1);
    }
  });

  // Click the slide to advance, unless the click lands on something interactive.
  stage.addEventListener('click', (e) => {
    if (e.target.closest('button, a, [data-edit]') || window.getSelection().toString()) return;
    next();
  });

  // Swipe on touch screens.
  let touch = null;
  stage.addEventListener('touchstart', (e) => { touch = e.touches[0]; }, { passive: true });
  stage.addEventListener('touchend', (e) => {
    if (!touch) return;
    const dx = e.changedTouches[0].clientX - touch.clientX;
    const dy = e.changedTouches[0].clientY - touch.clientY;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) (dx < 0 ? next : prev)();
    touch = null;
  });

  $('#prev').addEventListener('click', prev);
  $('#next').addEventListener('click', next);
  $('#btn-overview').addEventListener('click', openOverview);
  $('#btn-presenter').addEventListener('click', openPresenter);
  $('#btn-full').addEventListener('click', toggleFullscreen);
  $('#btn-help').addEventListener('click', () => toggle($('#help')));

  function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.();
  }

  // Hide the controls and cursor while presenting.
  let idleTimer;
  const wake = () => {
    document.body.classList.remove('is-idle');
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => document.body.classList.add('is-idle'), 2200);
  };
  ['mousemove', 'mousedown', 'touchstart'].forEach((t) => document.addEventListener(t, wake, { passive: true }));
  wake();

  /* ---------- Ambient motion ---------- */

  if (!reduceMotion) {
    // Backdrop drifts slightly with the pointer.
    document.addEventListener('mousemove', (e) => {
      const x = e.clientX / innerWidth - 0.5;
      const y = e.clientY / innerHeight - 0.5;
      stage.style.setProperty('--px', `${(-x * 24).toFixed(1)}px`);
      stage.style.setProperty('--py', `${(-y * 16).toFixed(1)}px`);
    });

    // Takeaway slide: the coin tilts toward the pointer.
    const field = $('#coin-field');
    const coin = $('#coin');
    if (field && coin) field.addEventListener('mousemove', (e) => {
      const r = field.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      coin.style.setProperty('--ry', `${(x * 36).toFixed(1)}deg`);
      coin.style.setProperty('--rx', `${(-y * 28).toFixed(1)}deg`);
    });
    if (field && coin) field.addEventListener('mouseleave', () => {
      coin.style.setProperty('--ry', '0deg');
      coin.style.setProperty('--rx', '0deg');
    });
  }

  /* ---------- Editable placeholders (saved in this browser) ---------- */

  const store = (() => {
    try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch { return {}; }
  })();
  const save = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch {} };

  const editable = $$('[data-edit]', stage);
  editable.forEach((el) => {
    el.dataset.default = el.textContent;
    if (store[el.dataset.edit] != null) el.textContent = store[el.dataset.edit];
    el.contentEditable = 'plaintext-only';
    if (el.contentEditable !== 'plaintext-only') el.contentEditable = 'true';
    el.spellcheck = false;
    el.addEventListener('input', () => {
      store[el.dataset.edit] = el.textContent;
      save();
      if (channel) channel.postMessage({ type: 'edit', key: el.dataset.edit, value: el.textContent });
      if (el.dataset.token) applyTokens();
    });
    el.addEventListener('blur', () => {
      // Empty field: restore the original text.
      if (!el.textContent.trim()) {
        el.textContent = el.dataset.default;
        delete store[el.dataset.edit];
        save();
        if (el.dataset.token) applyTokens();
      }
    });
    el.addEventListener('paste', (e) => {
      e.preventDefault();
      document.execCommand('insertText', false, e.clipboardData.getData('text/plain').replace(/\s+/g, ' '));
    });
  });

  /* ---------- Slide 06: apply the example tokens to the whole deck ---------- */

  const applyBtn = $('#apply-tokens');
  const root = document.documentElement;
  const tokenVars = ['--ink', '--accent', '--sheet', '--font-display', '--bg-hue'];

  function hexHue(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
    if (!m) return null;
    const [r, g, b] = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16) / 255);
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    if (!d) return 0;
    const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return (h * 60 + 360) % 360;
  }
  const validColor = (v) => CSS.supports('color', v.trim()) ? v.trim() : null;

  function applyTokens() {
    if (!applyBtn) return;
    const on = !!store.tokensOn;
    applyBtn.setAttribute('aria-pressed', String(on));
    root.classList.toggle('tokens-on', on);
    if (!on) { tokenVars.forEach((v) => root.style.removeProperty(v)); return; }
    const val = (k) => $(`[data-token="${k}"]`).textContent;
    const brand = validColor(val('brand'));
    const accent = validColor(val('accent'));
    const text = validColor(val('text'));
    brand ? root.style.setProperty('--ink', brand) : root.style.removeProperty('--ink');
    accent ? root.style.setProperty('--accent', accent) : root.style.removeProperty('--accent');
    text ? root.style.setProperty('--sheet', text) : root.style.removeProperty('--sheet');
    root.style.setProperty('--font-display', `"${val('font').trim().replace(/"/g, '')}"`);
    // Turn the brown backdrop toward the brand hue (the backdrop’s own hue is about 20°).
    const hue = brand ? hexHue(brand) : null;
    hue == null ? root.style.removeProperty('--bg-hue') : root.style.setProperty('--bg-hue', `${Math.round(hue - 20)}deg`);
  }

  if (applyBtn) applyBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    store.tokensOn = !store.tokensOn;
    save();
    applyTokens();
    if (channel) channel.postMessage({ type: 'tokens', on: store.tokensOn });
  });

  /* ---------- Presenter view ---------- */

  let presenterWin = null;
  function openPresenter() {
    if (isPresenter) return;
    const url = `${location.pathname}?presenter${location.hash}`;
    presenterWin = window.open(url, 'speech-presenter', 'width=1400,height=820');
  }

  let timerStart = null;
  function startTimer() { if (isPresenter && timerStart == null) timerStart = Date.now(); }

  function renderPresenter() {
    const nextFrame = $('#next-frame');
    const hasMoreSteps = state.step < maxStep(slides[state.index]);
    const nextIndex = state.index + 1;
    $('#next-label').textContent = hasMoreSteps
      ? `Next: ${maxStep(slides[state.index]) - state.step} more on this slide, then`
      : 'Next slide';
    nextFrame.replaceChildren(...(nextIndex < slides.length ? [cloneSlide(nextIndex)] : []));
    requestAnimationFrame(fitClones);
    const text = notes[state.index] || '';
    $('#notes').replaceChildren(
      ...text.split(/\n\s*\n/).map((para) => {
        const p = document.createElement('p');
        p.textContent = para.trim();
        return p;
      })
    );
    $('#presenter-count').textContent = `Slide ${state.index + 1} of ${slides.length}`;
  }

  if (isPresenter) {
    document.body.classList.add('is-presenter');
    $('#presenter').hidden = false;
    const pad = (n) => String(n).padStart(2, '0');
    const tick = () => {
      const s = timerStart == null ? 0 : Math.floor((Date.now() - timerStart) / 1000);
      $('#timer').textContent = `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
      $('#clock').textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };
    setInterval(tick, 500);
    tick();
    $('#timer').addEventListener('click', () => { timerStart = Date.now(); tick(); });
  }

  /* ---------- Sync between the audience window and the presenter window ---------- */

  if (channel) {
    channel.addEventListener('message', ({ data }) => {
      if (data.type === 'go') go(data.index, data.step, { broadcast: false });
      if (data.type === 'hello') channel.postMessage({ type: 'go', index: state.index, step: state.step });
      if (data.type === 'edit') {
        const el = $(`[data-edit="${data.key}"]`, stage);
        if (el && document.activeElement !== el) el.textContent = data.value;
        store[data.key] = data.value;
        if (el?.dataset.token) applyTokens();
      }
      if (data.type === 'tokens') { store.tokensOn = data.on; applyTokens(); }
    });
  }

  /* ---------- Start ---------- */

  applyTokens();
  go(fromHash(), 0, { broadcast: false });
  // A newly opened presenter window asks the deck where it is.
  if (isPresenter && channel) channel.postMessage({ type: 'hello' });
  fit();
})();
