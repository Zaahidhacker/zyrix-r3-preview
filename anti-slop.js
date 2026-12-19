/* Anti-slop ports — vanilla JS companions to anti-slop.css.
   Free effects from bencho.dev, beui.dev, libraries.dev,
   untitledui.com/react, kibo-ui.com, tailark.com, lightswind.com.
   No framework, no extra WebGL, no CDN scripts. All motion gates on
   prefers-reduced-motion and pauses off-screen. */
(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const money = new Intl.NumberFormat('en-LK');

  /* ---------------------------------------------------------------- */
  /* 1. Cursor glow (lightswind Glowing Cards) — capability cards +   */
  /*    motion-lab demo card. Writes --gx/--gy; CSS does the rest.    */
  /* ---------------------------------------------------------------- */
  function setUpGlow() {
    if (!finePointer.matches || reduced.matches) return;
    const cards = [...document.querySelectorAll('.capability-link, .lab-card.lab-glow')];
    for (const card of cards) {
      card.addEventListener('pointermove', (event) => {
        const box = card.getBoundingClientRect();
        card.style.setProperty('--gx', `${event.clientX - box.left}px`);
        card.style.setProperty('--gy', `${event.clientY - box.top}px`);
      }, { passive: true });
    }
  }

  /* ---------------------------------------------------------------- */
  /* 2. Count up (lightswind Count Up) — plan prices + lab demo.      */
  /*    Animates the price text node in place; the real price is the  */
  /*    only copy, so reduced-motion / no-JS still reads true and     */
  /*    the plan picker (which reads .amount textContent) is safe.    */
  /* ---------------------------------------------------------------- */
  function setUpCountUp() {
    if (reduced.matches) return;
    const targets = [];
    for (const amount of document.querySelectorAll('.plan .amount')) {
      const textNode = [...amount.childNodes].find(
        (node) => node.nodeType === Node.TEXT_NODE && /[\d,]/.test(node.textContent),
      );
      if (!textNode) continue;
      const match = textNode.textContent.match(/([\d,]+)(\+?)/);
      if (!match) continue;
      const value = Number(match[1].replace(/,/g, ''));
      const suffix = match[2] || '';
      // Animate the text node in place: studio.js reads .amount textContent
      // for the plan picker, so no extra spans may be added here.
      const prefix = textNode.textContent.slice(0, match.index);
      targets.push({ node: textNode, prefix, value, suffix, done: false });
    }
    for (const el of document.querySelectorAll('[data-countup]')) {
      const value = Number(el.dataset.countup);
      if (!Number.isFinite(value)) continue;
      targets.push({ el, value, suffix: '', done: false });
    }
    if (!targets.length || !('IntersectionObserver' in window)) {
      for (const t of targets) {
        if (t.node) t.node.textContent = t.prefix + money.format(t.value) + t.suffix;
        else t.el.textContent = money.format(t.value);
      }
      return;
    }
    const render = (t, v) => {
      const text = money.format(v) + t.suffix;
      if (t.node) t.node.textContent = t.prefix + text;
      else t.el.textContent = text;
    };
    const run = (t) => {
      if (t.done) return;
      t.done = true;
      const start = performance.now();
      const tick = (now) => {
        const progress = Math.min((now - start) / 1200, 1);
        const eased = 1 - (1 - progress) ** 3;
        render(t, Math.round(t.value * eased));
        if (progress < 1 && !reduced.matches) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const t = targets.find((item) => (item.node || item.el) === entry.target);
        if (t) {
          observer.unobserve(entry.target);
          run(t);
        }
      }
    }, { threshold: 0.4 });
    for (const t of targets) observer.observe(t.node ? t.node.parentElement : t.el);
  }

  /* ---------------------------------------------------------------- */
  /* 3. Process timeline progress (lightswind Scroll Timeline).       */
  /*    The existing Scope / Build / Launch switcher is untouched;    */
  /*    this only moves the rail fill to the active step.              */
  /* ---------------------------------------------------------------- */
  function setUpTimeline() {
    const process = document.querySelector('.studio-process');
    if (!process) return;
    const buttons = [...process.querySelectorAll('button')];
    if (buttons.length < 2) return;
    const sync = () => {
      const index = buttons.findIndex((b) => b.getAttribute('aria-pressed') === 'true');
      const pct = index <= 0 ? 0 : (index / (buttons.length - 1)) * 100;
      process.style.setProperty('--tp', `${pct}%`);
    };
    sync();
    const observer = new MutationObserver(sync);
    for (const b of buttons) observer.observe(b, { attributes: true, attributeFilter: ['aria-pressed'] });
  }

  /* ---------------------------------------------------------------- */
  /* 4. Before / after grading slider (beui BeforeAfterSlider,        */
  /*    kibo-ui Comparison). Same Oakridge artwork, grey vs graded.    */
  /* ---------------------------------------------------------------- */
  function setUpCompare() {
    const compare = document.querySelector('[data-compare]');
    if (!compare) return;
    const range = compare.querySelector('.grade-compare-range');
    const stage = compare.querySelector('.grade-compare-stage');
    if (!range || !stage) return;
    const setSplit = (pct) => {
      const clamped = Math.max(2, Math.min(98, pct));
      stage.style.setProperty('--split', `${clamped}%`);
      range.value = String(Math.round(clamped));
    };
    range.addEventListener('input', () => setSplit(Number(range.value)));
    let dragging = false;
    const fromEvent = (event) => {
      const box = stage.getBoundingClientRect();
      setSplit(((event.clientX - box.left) / box.width) * 100);
    };
    stage.addEventListener('pointerdown', (event) => {
      if (event.target === range) return;
      dragging = true;
      stage.setPointerCapture(event.pointerId);
      fromEvent(event);
    });
    stage.addEventListener('pointermove', (event) => {
      if (dragging) fromEvent(event);
    });
    stage.addEventListener('pointerup', () => { dragging = false; });
    stage.addEventListener('pointercancel', () => { dragging = false; });
  }

  /* ---------------------------------------------------------------- */
  /* 5. Checklist reveal (bencho Checklist) + signal bars             */
  /*    (lightswind Gradient Bars). Decorative; no-JS = static.       */
  /* ---------------------------------------------------------------- */
  function setUpReveals() {
    const list = document.querySelector('.next-steps');
    if (list && 'IntersectionObserver' in window && !reduced.matches) {
      const observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          list.classList.add('in-view');
          observer.disconnect();
        }
      }, { threshold: 0.4 });
      observer.observe(list);
    } else if (list) {
      list.classList.add('in-view');
    }
    for (const bars of document.querySelectorAll('.signal-bars')) {
      if (bars.children.length) continue;
      for (let i = 0; i < 28; i++) {
        const bar = document.createElement('i');
        bar.style.setProperty('--d', `${((i * 67) % 115) / 100}s`);
        bars.append(bar);
      }
    }
  }

  /* ---------------------------------------------------------------- */
  /* 6. Marquee loop (beui Marquee) — duplicate the track once so    */
  /*    the -50% CSS loop is seamless.                                */
  /* ---------------------------------------------------------------- */
  function setUpMarquee() {
    const track = document.querySelector('.service-marquee-track');
    if (!track || track.children.length < 2) return;
    track.innerHTML += track.innerHTML;
  }

  /* ---------------------------------------------------------------- */
  /* 7. Brief form sending beam (libraries.dev Voice Glow,            */
  /*    processing state) — shows while the review step opens.         */
  /* ---------------------------------------------------------------- */
  function setUpBriefBeam() {
    const form = document.querySelector('.brief-form');
    if (!form) return;
    form.addEventListener('submit', () => {
      if (reduced.matches) return;
      form.classList.add('is-sending');
      setTimeout(() => form.classList.remove('is-sending'), 950);
    });
  }

  /* ---------------------------------------------------------------- */
  /* 8. Copy email (beui CopyButton).                                 */
  /* ---------------------------------------------------------------- */
  function setUpCopyEmail() {
    const button = document.querySelector('[data-copy-email]');
    if (!button) return;
    button.addEventListener('click', async () => {
      const value = button.dataset.copyEmail;
      let ok = false;
      try {
        await navigator.clipboard.writeText(value);
        ok = true;
      } catch {
        const area = document.createElement('textarea');
        area.value = value;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.append(area);
        area.select();
        try { ok = document.execCommand('copy'); } catch { ok = false; }
        area.remove();
      }
      const original = button.textContent;
      button.textContent = ok ? 'Copied to clipboard' : 'Copy failed — long-press the address';
      setTimeout(() => { button.textContent = original; }, 2200);
    });
  }

  /* ---------------------------------------------------------------- */
  /* 9. WhatsApp QR (kibo-ui QRCode) via vendored qrcode-generator    */
  /*    1.4.4 (MIT, kazuhikoarase) — local file, no CDN. If the lib   */
  /*    is missing the card hides itself; the text link stays.        */
  /* ---------------------------------------------------------------- */
  function setUpQr() {
    const figure = document.querySelector('.whatsapp-qr');
    const host = figure?.querySelector('.qr-code');
    if (!figure || !host) return;
    try {
      if (typeof window.qrcode !== 'function') throw new Error('qrcode lib unavailable');
      const url = host.dataset.qr || '';
      const qr = window.qrcode(0, 'M');
      qr.addData(url);
      qr.make();
      const modules = qr.getModuleCount();
      const cell = Math.max(1, Math.floor(84 / modules));
      host.innerHTML = qr.createSvgTag({ cellSize: cell, margin: 0 });
    } catch {
      figure.hidden = true;
    }
  }

  /* ---------------------------------------------------------------- */
  /* 10. Interactive grid (lightswind Interactive Grid Background).   */
  /*     One small 2D canvas in the contact section only. Trail      */
  /*     follows the pointer; idle cells light at random. Paused      */
  /*     off-screen, off for reduced motion / coarse pointers.        */
  /* ---------------------------------------------------------------- */
  function setUpGrid() {
    const section = document.querySelector('.contact');
    const canvas = document.querySelector('.contact-grid');
    if (!section || !canvas) return;
    if (reduced.matches || !finePointer.matches) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const CELL = 52;
    let dpr = 1;
    let cols = 0;
    let rows = 0;
    let visible = false;
    let frame = 0;
    let lastIdle = 0;
    const trail = []; // {col, row, born}
    const resize = () => {
      dpr = Math.min(devicePixelRatio || 1, 1.5);
      const box = section.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(box.width * dpr));
      canvas.height = Math.max(1, Math.round(box.height * dpr));
      cols = Math.ceil(box.width / CELL);
      rows = Math.ceil(box.height / CELL);
    };
    const draw = (now) => {
      frame = 0;
      if (!visible) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const cutoff = now - 900;
      for (let i = trail.length - 1; i >= 0; i--) {
        if (trail[i].born < cutoff) trail.splice(i, 1);
      }
      if (now - lastIdle > 1600 && trail.length < 14) {
        lastIdle = now;
        trail.push({ col: Math.floor(Math.random() * cols), row: Math.floor(Math.random() * rows), born: now - 350 });
      }
      for (const cell of trail) {
        const age = (now - cell.born) / 900;
        const alpha = Math.max(0, 0.32 * (1 - age));
        if (alpha <= 0) continue;
        const x = (cell.col + 0.5) * CELL * dpr;
        const y = (cell.row + 0.5) * CELL * dpr;
        const r = 74 * dpr;
        const glow = ctx.createRadialGradient(x, y, 0, x, y, r);
        glow.addColorStop(0, `rgba(255, 109, 19, ${alpha})`);
        glow.addColorStop(1, 'rgba(255, 109, 19, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
      frame = requestAnimationFrame(draw);
    };
    const kick = () => { if (visible && !frame) frame = requestAnimationFrame(draw); };
    section.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'touch') return;
      const box = section.getBoundingClientRect();
      const col = Math.floor((event.clientX - box.left) / CELL);
      const row = Math.floor((event.clientY - box.top) / CELL);
      const last = trail[trail.length - 1];
      if (last && last.col === col && last.row === row) return;
      trail.push({ col, row, born: performance.now() });
      if (trail.length > 24) trail.shift();
      kick();
    }, { passive: true });
    new IntersectionObserver((entries) => {
      visible = entries.some((e) => e.isIntersecting);
      if (visible) { resize(); kick(); }
      else if (frame) { cancelAnimationFrame(frame); frame = 0; }
    }, { threshold: 0.02 }).observe(section);
    new ResizeObserver(() => { if (visible) resize(); }).observe(section);
    resize();
  }

  setUpGlow();
  setUpCountUp();
  setUpTimeline();
  setUpCompare();
  setUpReveals();
  setUpMarquee();
  setUpBriefBeam();
  setUpCopyEmail();
  setUpQr();
  setUpGrid();
})();
