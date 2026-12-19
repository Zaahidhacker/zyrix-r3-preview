(() => {
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const fullMotion = () => motion.matches && !document.documentElement.hasAttribute('data-lite');
  const ease = 'cubic-bezier(0.23, 1, 0.32, 1)';
  const spring = getComputedStyle(document.documentElement).getPropertyValue('--ease-spring').trim() || ease;
  const format = new Intl.NumberFormat('en-LK');
  const processDescriptions = [
    'Agree on the pages, features, price and timeline.',
    'Review the design, then test the site and its integrations.',
    'Approve the build, launch it and receive your production files.',
  ];
  const activeAnimations = new Set();

  function trackAnim(anim) {
    if (!anim) return null;
    activeAnimations.add(anim);
    anim.finished.then(
      () => activeAnimations.delete(anim),
      () => activeAnimations.delete(anim),
    );
    return anim;
  }

  function animate(element, keyframes, options = 240) {
    if (!motion.matches || !element) return null;
    const timing = typeof options === 'number'
      ? { duration: options, easing: ease }
      : { easing: ease, ...options };
    return trackAnim(element.animate(keyframes, timing));
  }

  function supportsTopLayerExit() {
    if (window.__zyrixMotion?.supportsTopLayerExit) {
      return window.__zyrixMotion.supportsTopLayerExit();
    }
    return (
      typeof CSS !== 'undefined' &&
      CSS.supports('overlay', 'auto') &&
      CSS.supports('transition-behavior', 'allow-discrete')
    );
  }

  function closeTopLayer(element) {
    if (window.__zyrixMotion?.closeTopLayer) {
      window.__zyrixMotion.closeTopLayer(element);
      return;
    }
    if (!element) return;
    const isDialog = element instanceof HTMLDialogElement;
    const isOpen = isDialog ? element.open : element.matches(':popover-open, .\\:popover-open');
    if (!isOpen) return;

    if (!motion.matches || supportsTopLayerExit()) {
      element.removeAttribute('data-closing');
      if (isDialog) element.close();
      else {
        try {
          element.hidePopover();
        } catch {}
      }
      return;
    }

    if (element.hasAttribute('data-closing')) return;
    element.setAttribute('data-closing', '');
    void element.offsetWidth;
    const closingAnims = element.getAnimations({ subtree: true });
    Promise.allSettled(closingAnims.map((anim) => anim.finished)).then(() => {
      if (!element.hasAttribute('data-closing')) return;
      element.removeAttribute('data-closing');
      if (isDialog) {
        if (element.open) element.close();
      } else if (element.matches(':popover-open, .\\:popover-open')) {
        try {
          element.hidePopover();
        } catch {}
      }
    });
  }

  function rubberband(overshoot, dimension, constant = 0.55) {
    return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot));
  }

  function splitWords(element, className) {
    const original = element.textContent.replace(/\s+/g, ' ').trim();
    const visual = document.createElement('span');
    visual.className = className;
    visual.setAttribute('aria-hidden', 'true');
    visual.append(...original.split(/( )/).map((word, index) => {
      if (word === ' ') return document.createTextNode(word);
      const token = document.createElement('span');
      token.textContent = word;
      token.style.setProperty('--word-delay', Math.min(200, (index / 2) * 28) + 'ms');
      return token;
    }));
    element.replaceChildren(Object.assign(document.createElement('span'), {
      className: 'visually-hidden',
      textContent: original,
    }), visual);
    return visual;
  }

  function setUpType() {
    const line = document.querySelector('[data-split]');
    if (line) {
      let splitObserver = null;
      const splitLine = () => {
        if (!motion.matches || line.dataset.splitDone) return;
        line.dataset.splitDone = 'true';
        splitObserver?.disconnect();
        splitObserver = null;
        const original = line.textContent;
        line.setAttribute('aria-hidden', 'true');
        line.before(Object.assign(document.createElement('span'), {
          className: 'visually-hidden',
          textContent: original,
        }));
        line.replaceChildren(...original.split(/(\s+)/).map((word, index) => {
          if (!word.trim()) return document.createTextNode(word);
          const token = document.createElement('span');
          token.textContent = word;
          token.style.setProperty('--word-delay', Math.min(180, (index / 2) * 28) + 'ms');
          return token;
        }));
      };
      const checkSplit = () => {
        if (!motion.matches || line.dataset.splitDone) return;
        const rect = line.getBoundingClientRect();
        if (rect.bottom > 0 && rect.top < innerHeight) {
          splitLine();
        } else if (!splitObserver) {
          splitObserver = new IntersectionObserver((entries) => {
            if (!entries.some((entry) => entry.isIntersecting)) return;
            splitLine();
          }, { threshold: 0.1 });
          splitObserver.observe(line);
        }
      };
      const hasNonHeroHash = Boolean(location.hash && location.hash !== '#top' && document.querySelector(location.hash));
      if (hasNonHeroHash && scrollY < 20) requestAnimationFrame(checkSplit);
      else checkSplit();
      motion.addEventListener('change', checkSplit);
    }

    const paragraph = document.querySelector('[data-scroll-reveal]');
    if (paragraph) {
      let words = null;
      const setupScrollReveal = () => {
        if (!motion.matches || words) return;
        words = splitWords(paragraph, 'revealed-words');
        const reveal = new IntersectionObserver(([entry]) => {
          if (!entry.isIntersecting) return;
          if (motion.matches) words.classList.add('reveal-words');
          reveal.disconnect();
        }, { threshold: 0.5 });
        reveal.observe(paragraph);
      };
      setupScrollReveal();
      motion.addEventListener('change', setupScrollReveal);
    }

    const amount = document.querySelector('[data-count]');
    if (amount) {
      let counted = false;
      const setupCount = () => {
        if (!motion.matches || counted) return;
        const value = Number(amount.dataset.count);
        const observer = new IntersectionObserver(([entry]) => {
          if (!entry.isIntersecting || counted) return;
          counted = true;
          observer.disconnect();
          const visual = document.createElement('span');
          visual.setAttribute('aria-hidden', 'true');
          amount.classList.add('visually-hidden');
          amount.after(visual);
          const start = performance.now();
          function tick(now) {
            const progress = !motion.matches ? 1 : Math.min((now - start) / 460, 1);
            visual.textContent = format.format(Math.round(value * (1 - (1 - progress) ** 3)));
            if (progress < 1) requestAnimationFrame(tick);
          }
          tick(start);
        }, { threshold: 0.5 });
        observer.observe(amount);
      };
      setupCount();
      motion.addEventListener('change', setupCount);
    }
  }

  function setUpNavigation() {
    const links = [...document.querySelectorAll('.desktop-nav > li:not(.nav-popover-cta) > a')];
    const sections = links.map((link) => document.querySelector(link.hash));
    const active = new Set();
    const setCurrent = (targetSection) => {
      links.forEach((link, index) => {
        if (targetSection && targetSection === sections[index]) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    };
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) active.add(entry.target);
        else active.delete(entry.target);
      }
      setCurrent(sections.find((item) => active.has(item)));
    }, { rootMargin: '-25% 0px -60% 0px' });
    sections.forEach((section) => {
      if (section) observer.observe(section);
    });
    links.forEach((link, index) => {
      link.addEventListener('click', () => setCurrent(sections[index]));
    });
  }

  function setUpProcess() {
    const process = document.querySelector('.studio-process');
    if (!process) return;
    const choices = [...process.querySelectorAll('button')];
    const panel = process.querySelector('.process-note');
    const status = process.querySelector('.process-status');
    let panelAnim = null;

    process.hidden = false;
    process.addEventListener('click', (event) => {
      const choice = event.target.closest('button');
      if (!choice || choice.getAttribute('aria-pressed') === 'true') return;
      const prevIndex = choices.findIndex((button) => button.getAttribute('aria-pressed') === 'true');
      const index = Number(choice.dataset.process);
      const direction = index > prevIndex ? 1 : -1;
      for (const button of choices) button.setAttribute('aria-pressed', String(button === choice));
      status.dataset.stage = String(index);
      panel.textContent = processDescriptions[index];
      panelAnim?.cancel();
      panelAnim = animate(panel, [
        { opacity: 0.46, transform: `translateY(${direction * 7}px)` },
        { opacity: 1, transform: 'translateY(0)' },
      ], { duration: 245, easing: spring });
    });
  }

  function setUpPricing() {
    const picker = document.querySelector('.plan-picker');
    if (!picker) return;
    const choices = [...picker.querySelectorAll('input')];
    const output = picker.querySelector('output');
    const link = picker.querySelector('.package-link');
    let current;
    let outputAnim = null;

    function choose(choice) {
      if (!choice) return;
      const index = choices.indexOf(choice);
      const plan = document.getElementById(choice.value);
      if (!plan) return;
      const direction = current && index < choices.indexOf(current) ? -1 : 1;
      const changed = Boolean(current && current !== choice);
      current = choice;
      document.querySelector('.plan[data-selected]')?.removeAttribute('data-selected');
      plan.setAttribute('data-selected', '');
      picker.style.setProperty('--package-index', index);
      output.textContent = plan.querySelector('.amount').textContent.trim() + ' · ' +
        plan.querySelector('.delivery strong').textContent;
      link.hash = choice.value;
      if (changed) {
        outputAnim?.cancel();
        outputAnim = animate(output, [
          { opacity: 0.42, transform: `translateY(${direction * 7}px)` },
          { opacity: 1, transform: 'translateY(0)' },
        ], { duration: 250, easing: spring });
      }
    }

    picker.hidden = false;
    picker.addEventListener('change', (event) => choose(event.target));
    function chooseFromHash() {
      const choice = choices.find((item) => '#' + item.value === location.hash);
      if (!choice) return;
      choice.checked = true;
      choose(choice);
    }
    addEventListener('hashchange', chooseFromHash);
    choose(choices.find((choice) => choice.checked));
    chooseFromHash();
  }

  function setUpFaq() {
    const items = [...document.querySelectorAll('.questions details')];
    if (!items.length) return;
    const states = new WeakMap();
    items.forEach((details) => {
      states.set(details, {
        anim: null,
        closing: false,
        originalName: details.getAttribute('name'),
      });
    });

    function readLiveMetrics(answer, state, fallbackOpen) {
      if (state.anim) {
        const rect = answer.getBoundingClientRect();
        const cs = getComputedStyle(answer);
        const matrix = cs.transform !== 'none' ? new DOMMatrix(cs.transform) : null;
        return {
          height: rect.height,
          padBottom: cs.paddingBottom,
          opacity: Number.parseFloat(cs.opacity) || 0,
          y: matrix ? matrix.m42 : 0,
        };
      }
      if (fallbackOpen) {
        const cs = getComputedStyle(answer);
        return {
          height: answer.getBoundingClientRect().height,
          padBottom: cs.paddingBottom,
          opacity: 1,
          y: 0,
        };
      }
      return { height: 0, padBottom: '0px', opacity: 0, y: -7 };
    }

    function closeDetails(details) {
      const state = states.get(details);
      const answer = details.querySelector('p');
      if (!state || !answer || (!details.open && !state.anim)) return;

      if (!motion.matches) {
        state.anim?.cancel();
        state.anim = null;
        state.closing = false;
        details.removeAttribute('data-closing');
        details.open = false;
        answer.style.removeProperty('overflow');
        if (state.originalName && !details.hasAttribute('name')) {
          details.setAttribute('name', state.originalName);
        }
        return;
      }

      const from = readLiveMetrics(answer, state, details.open);
      state.anim?.cancel();
      state.anim = null;

      if (details.hasAttribute('name')) {
        state.originalName = details.getAttribute('name');
        details.removeAttribute('name');
      }

      state.closing = true;
      details.setAttribute('data-closing', '');
      answer.style.overflow = 'hidden';

      const anim = animate(
        answer,
        [
          {
            height: `${from.height}px`,
            paddingBottom: from.padBottom,
            opacity: from.opacity,
            transform: `translateY(${from.y}px)`,
          },
          {
            height: '0px',
            paddingBottom: '0px',
            opacity: 0,
            transform: 'translateY(-7px)',
          },
        ],
        185,
      );
      state.anim = anim;
      if (!anim) {
        state.closing = false;
        details.removeAttribute('data-closing');
        details.open = false;
        answer.style.removeProperty('overflow');
        if (state.originalName) details.setAttribute('name', state.originalName);
        return;
      }

      anim.finished.then(
        () => {
          if (state.anim !== anim) return;
          state.anim = null;
          state.closing = false;
          details.removeAttribute('data-closing');
          details.open = false;
          answer.style.removeProperty('overflow');
          if (state.originalName && !details.hasAttribute('name')) {
            details.setAttribute('name', state.originalName);
          }
        },
        () => {
          if (state.anim === anim) state.anim = null;
        },
      );
    }

    function openDetails(details) {
      const state = states.get(details);
      const answer = details.querySelector('p');
      if (!state || !answer) return;

      for (const other of items) {
        if (other === details) continue;
        const otherState = states.get(other);
        if (other.open || otherState?.anim) {
          closeDetails(other);
        }
      }

      const from = readLiveMetrics(answer, state, false);
      state.anim?.cancel();
      state.anim = null;
      state.closing = false;
      details.removeAttribute('data-closing');
      answer.style.removeProperty('overflow');

      if (state.originalName && !details.hasAttribute('name')) {
        details.setAttribute('name', state.originalName);
      }
      details.open = true;

      if (!motion.matches) return;

      const cs = getComputedStyle(answer);
      const targetHeight = answer.getBoundingClientRect().height;
      const targetPadBottom = cs.paddingBottom;
      answer.style.overflow = 'hidden';

      const anim = animate(
        answer,
        [
          {
            height: `${from.height}px`,
            paddingBottom: from.padBottom,
            opacity: from.opacity,
            transform: `translateY(${from.y}px)`,
          },
          {
            height: `${targetHeight}px`,
            paddingBottom: targetPadBottom,
            opacity: 1,
            transform: 'translateY(0)',
          },
        ],
        { duration: 255, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' },
      );
      state.anim = anim;
      if (!anim) {
        answer.style.removeProperty('overflow');
        return;
      }

      anim.finished.then(
        () => {
          if (state.anim !== anim) return;
          state.anim = null;
          answer.style.removeProperty('overflow');
        },
        () => {
          if (state.anim === anim) {
            state.anim = null;
            answer.style.removeProperty('overflow');
          }
        },
      );
    }

    for (const details of items) {
      const summary = details.querySelector('summary');
      if (!summary) continue;
      summary.addEventListener('click', (event) => {
        if (!motion.matches) return;
        event.preventDefault();
        const state = states.get(details);
        if (details.open && !state.closing) closeDetails(details);
        else openDetails(details);
      });
    }

    motion.addEventListener('change', () => {
      if (motion.matches) return;
      for (const details of items) {
        const state = states.get(details);
        const answer = details.querySelector('p');
        state.anim?.cancel();
        state.anim = null;
        if (state.closing) {
          details.open = false;
          details.removeAttribute('data-closing');
        }
        state.closing = false;
        answer?.style.removeProperty('overflow');
        if (state.originalName && !details.hasAttribute('name')) {
          details.setAttribute('name', state.originalName);
        }
      }
    });
  }

  function setUpConcepts() {
    const dialog = document.querySelector('.concept-dialog');
    if (!dialog) return;
    const images = [...document.querySelectorAll('.concept-list img')];
    const stage = dialog.querySelector('.concept-stage');
    const title = dialog.querySelector('h2');
    const position = dialog.querySelector('.concept-position');
    const titles = ['Oakridge Furniture', 'Vertex Technology', 'Moss & Leaf', 'Rivermark Architecture'];
    const controls = dialog.querySelector('.concept-controls');
    let current = 0;
    let opener;
    let cool;
    let stageAnim = null;
    let posAnim = null;
    let swipeSnapAnim = null;

    function closeDialog() {
      closeTopLayer(dialog);
    }

    function show(index, direction = 0, withMotion = true) {
      current = (index + images.length) % images.length;
      title.textContent = titles[current];
      position.textContent = (current + 1) + ' / ' + images.length;
      posAnim?.cancel();
      const image = images[current].cloneNode();
      image.loading = 'eager';
      image.draggable = false;
      stageAnim?.cancel();
      swipeSnapAnim?.cancel();
      stage.replaceChildren(image);
      if (!withMotion) return;

      posAnim = animate(position, [
        { opacity: 0.4, transform: 'translateY(5px)' },
        { opacity: 1, transform: 'translateY(0)' },
      ], 180);

      const enterX = direction * 28;
      stageAnim = animate(image, [
        { opacity: direction ? 0.45 : 0.6, transform: `translateX(${enterX}px) scale(0.97)` },
        { opacity: 1, transform: 'translateX(0) scale(1)' },
      ], { duration: direction ? 300 : 220, easing: direction ? spring : ease });

      if (fullMotion() && direction) playPixelTransition(stage);
    }

    images.forEach((image, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'concept-open';
      button.setAttribute('aria-label', 'View ' + titles[index]);
      image.replaceWith(button);
      button.append(image);
      const caption = document.createElement('span');
      caption.className = 'concept-caption';
      caption.setAttribute('aria-hidden', 'true');
      caption.textContent = titles[index];
      button.append(caption);
      const decrypt = () => playLetterEffect(caption, titles[index], 'decrypt');
      button.addEventListener('pointerenter', decrypt);
      button.addEventListener('focus', decrypt);
      button.addEventListener('click', () => {
        opener = button;
        dialog.removeAttribute('data-closing');
        show(index);
        dialog.showModal();
      });
    });

    dialog.querySelector('[data-concept-close]').addEventListener('click', closeDialog);
    dialog.addEventListener('cancel', (event) => {
      if (motion.matches && !supportsTopLayerExit()) {
        event.preventDefault();
        closeDialog();
      }
    });
    dialog.addEventListener('close', () => {
      dialog.removeAttribute('data-closing');
      opener?.focus({ preventScroll: true });
    });

    for (const button of controls.querySelectorAll('button')) {
      button.addEventListener('pointerenter', () => {
        clearTimeout(cool);
        cool = setTimeout(() => controls.setAttribute('data-warm', ''), 280);
      });
      button.addEventListener('pointerleave', () => {
        clearTimeout(cool);
        cool = setTimeout(() => controls.removeAttribute('data-warm'), 360);
      });
    }

    dialog.addEventListener('click', (event) => {
      const control = event.target.closest('[data-concept-move]');
      if (control) {
        const direction = Number(control.dataset.conceptMove);
        show(current + direction, direction);
      } else if (event.target === dialog) {
        closeDialog();
      }
    });

    dialog.addEventListener('keydown', (event) => {
      const direction = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
      if (!direction) return;
      event.preventDefault();
      show(current + direction, direction, false);
    });

    let swipe = null;
    stage.addEventListener('dragstart', (event) => event.preventDefault());
    stage.addEventListener('pointerdown', (event) => {
      if (swipe || (event.pointerType === 'mouse' && event.button !== 0)) return;
      swipeSnapAnim?.cancel();
      swipe = {
        id: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        startTime: performance.now(),
        locked: null,
        lastX: event.clientX,
        lastTime: performance.now(),
      };
    });

    stage.addEventListener('pointermove', (event) => {
      if (!swipe || event.pointerId !== swipe.id) return;
      const dx = event.clientX - swipe.startX;
      const dy = event.clientY - swipe.startY;
      if (!swipe.locked) {
        if (Math.hypot(dx, dy) < 10) return;
        if (Math.abs(dx) > Math.abs(dy) * 1.1) {
          swipe.locked = 'x';
          try {
            stage.setPointerCapture(swipe.id);
          } catch {}
        } else {
          swipe.locked = 'y';
          return;
        }
      }
      if (swipe.locked !== 'x') return;
      swipe.lastX = event.clientX;
      swipe.lastTime = performance.now();
      const img = stage.querySelector('img');
      if (img && motion.matches) {
        img.style.transform = `translateX(${dx * 0.42}px)`;
      }
    });

    function endSwipe(event) {
      if (!swipe || event.pointerId !== swipe.id) return;
      const state = swipe;
      swipe = null;
      if (state.locked !== 'x') return;
      const dx = event.clientX - state.startX;
      const elapsed = Math.max(1, performance.now() - state.startTime);
      const velocity = Math.abs(dx) / elapsed;
      const img = stage.querySelector('img');

      if (event.type === 'pointerup' && (Math.abs(dx) >= 38 || velocity > 0.11)) {
        const dir = dx < 0 ? 1 : -1;
        show(current + dir, dir);
        return;
      }

      if (img) {
        const currentTransform = img.style.transform || 'translateX(0px)';
        img.style.removeProperty('transform');
        swipeSnapAnim = animate(img, [
          { transform: currentTransform },
          { transform: 'translateX(0px)' },
        ], 190);
      }
    }

    stage.addEventListener('pointerup', endSwipe);
    stage.addEventListener('pointercancel', endSwipe);
  }

  function playPixelTransition(stage) {
    stage.querySelectorAll('.concept-pixels').forEach((el) => el.remove());
    const cover = document.createElement('span');
    cover.className = 'concept-pixels';
    cover.setAttribute('aria-hidden', 'true');
    for (let index = 0; index < 24; index++) {
      const pixel = document.createElement('i');
      pixel.style.setProperty('--pixel-delay', ((index * 13) % 24) * 4 + 'ms');
      cover.append(pixel);
    }
    stage.append(cover);
    setTimeout(() => cover.remove(), 320);
  }

  function setUpSparks() {
    for (const button of document.querySelectorAll('.hero-actions .button, .contact-actions .button')) {
      button.addEventListener('pointerdown', (event) => {
        if (!fullMotion() || event.button !== 0) return;
        const bounds = button.getBoundingClientRect();
        const sparks = document.createElement('span');
        sparks.className = 'button-sparks';
        sparks.setAttribute('aria-hidden', 'true');
        sparks.style.left = event.clientX - bounds.left + 'px';
        sparks.style.top = event.clientY - bounds.top + 'px';
        for (let index = 0; index < 7; index++) {
          const spark = document.createElement('i');
          spark.style.setProperty('--spark-angle', index * 360 / 7 + 'deg');
          sparks.append(spark);
        }
        button.append(sparks);
        setTimeout(() => sparks.remove(), 340);
      });
    }
  }

  function setUpRibbonVelocity() {
    const ribbon = document.querySelector('.text-loop');
    if (!ribbon) return;
    const track = ribbon.querySelector('.text-loop-track');
    let previousY = scrollY;
    let lastTime = 0;
    let settle;
    let frame = 0;
    addEventListener('scroll', () => {
      if (!fullMotion() || !ribbon.hasAttribute('data-visible') || ribbon.hasAttribute('data-paused') || frame) return;
      frame = requestAnimationFrame((now) => {
        frame = 0;
        const animation = track.getAnimations().find((item) => item.animationName === 'text-loop');
        if (!animation) return;
        const velocity = Math.abs(scrollY - previousY) / Math.max(16, now - lastTime);
        animation.updatePlaybackRate(1 + Math.min(1.4, velocity * 0.48));
        previousY = scrollY;
        lastTime = now;
        clearTimeout(settle);
        settle = setTimeout(() => animation.updatePlaybackRate(1), 140);
      });
    }, { passive: true });
  }

  function setUpBrief() {
    const brief = document.querySelector('.project-brief');
    if (!brief) return;
    const briefSummary = brief.querySelector('summary');
    const form = brief.querySelector('form');
    const entry = form.querySelector('.brief-step');
    const review = form.querySelector('.brief-review');
    const summary = form.querySelector('.brief-summary');
    const send = form.querySelector('.brief-send');
    const copy = form.querySelector('[data-brief-copy]');
    const pkg = form.elements.namedItem('package');
    const business = form.elements.namedItem('business');
    const goal = form.elements.namedItem('goal');
    const progress = [...form.querySelectorAll('.brief-progress li')];
    const notice = document.querySelector('.studio-notice');
    const status = notice.querySelector('[role="status"]');

    let briefDisclosureAnim = null;
    let briefClosing = false;
    let stepAnim = null;
    let formHeightAnim = null;

    let noticeAnim = null;
    let noticeDrag = null;
    let noticeClosing = false;

    function clearNoticeInline() {
      notice.style.removeProperty('transform');
      notice.style.removeProperty('opacity');
    }

    function showNotice(message) {
      noticeAnim?.cancel();
      noticeAnim = null;
      noticeClosing = false;
      noticeDrag = null;
      clearNoticeInline();
      notice.hidden = false;
      status.textContent = message;
      noticeAnim = animate(notice, [
        { opacity: 0, transform: 'translate3d(0, 14px, 0) scale(0.96)' },
        { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' },
      ], 240);
    }

    function dismissNotice(vx = 0, vy = 0, currentX = 0, currentY = 0, currentOpacity = 1) {
      noticeAnim?.cancel();
      noticeAnim = null;
      if (!motion.matches || notice.hidden) {
        noticeClosing = false;
        notice.hidden = true;
        status.textContent = '';
        clearNoticeInline();
        return;
      }

      noticeClosing = true;
      const sideways = Math.abs(vx) > Math.abs(vy) && (currentX > 12 || vx > 0.08);
      const targetX = sideways ? Math.max(currentX + 96, 130) : currentX;
      const targetY = sideways ? currentY : Math.max(currentY + 36, 48);
      const speed = Math.max(Math.abs(vx), Math.abs(vy));
      const duration = Math.round(Math.max(135, Math.min(210, 210 - speed * 65)));

      clearNoticeInline();
      noticeAnim = animate(notice, [
        { opacity: currentOpacity, transform: `translate3d(${currentX}px, ${currentY}px, 0)` },
        { opacity: 0, transform: `translate3d(${targetX}px, ${targetY}px, 0)` },
      ], duration);

      if (!noticeAnim) {
        noticeClosing = false;
        notice.hidden = true;
        status.textContent = '';
        return;
      }

      noticeAnim.finished.then(
        () => {
          if (!noticeClosing) return;
          noticeClosing = false;
          noticeAnim = null;
          notice.hidden = true;
          status.textContent = '';
          clearNoticeInline();
        },
        () => {
          noticeClosing = false;
        },
      );
    }

    notice.querySelector('button').addEventListener('click', () => dismissNotice());

    notice.addEventListener('pointerdown', (event) => {
      if (event.target.closest('button') || noticeDrag) return;
      if (event.pointerType === 'mouse' && event.button !== 0) return;

      const cs = getComputedStyle(notice);
      const matrix = cs.transform !== 'none' ? new DOMMatrix(cs.transform) : null;
      const offsetX = matrix ? matrix.m41 : 0;
      const offsetY = matrix ? matrix.m42 : 0;
      noticeAnim?.cancel();
      noticeAnim = null;
      noticeClosing = false;

      const now = performance.now();
      noticeDrag = {
        id: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        offsetX,
        offsetY,
        dx: offsetX,
        dy: offsetY,
        opacity: Number.parseFloat(cs.opacity) || 1,
        history: [{ x: event.clientX, y: event.clientY, t: now }],
      };
      try {
        notice.setPointerCapture(event.pointerId);
      } catch {}
    });

    notice.addEventListener('pointermove', (event) => {
      if (!noticeDrag || event.pointerId !== noticeDrag.id) return;
      const rawDx = event.clientX - noticeDrag.startX + noticeDrag.offsetX;
      const rawDy = event.clientY - noticeDrag.startY + noticeDrag.offsetY;

      const dx = rawDx < 0 ? -rubberband(-rawDx, 120, 0.55) : rawDx;
      const dy = rawDy < 0 ? -rubberband(-rawDy, 80, 0.55) : rawDy;
      const dismissProgress = Math.max(0, Math.max(dx, dy) / 130);
      const opacity = Math.max(0.25, 1 - dismissProgress * 0.75);

      noticeDrag.dx = dx;
      noticeDrag.dy = dy;
      noticeDrag.opacity = opacity;
      noticeDrag.history.push({ x: event.clientX, y: event.clientY, t: performance.now() });
      if (noticeDrag.history.length > 5) noticeDrag.history.shift();

      notice.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
      notice.style.opacity = String(opacity);
    });

    function endNoticeDrag(event) {
      if (!noticeDrag || event.pointerId !== noticeDrag.id) return;
      const drag = noticeDrag;
      noticeDrag = null;

      const last = drag.history[drag.history.length - 1];
      const ref = drag.history.find((pt) => last.t - pt.t <= 120) || drag.history[0];
      const dt = Math.max(1, last.t - ref.t);
      const vx = (last.x - ref.x) / dt;
      const vy = (last.y - ref.y) / dt;
      const movedForward = drag.dx > 8 || drag.dy > 8;
      const flickSpeed = Math.max(vx, vy);

      if (
        event.type === 'pointerup' &&
        (drag.dy >= 34 || drag.dx >= 54 || (movedForward && flickSpeed > 0.11))
      ) {
        dismissNotice(vx, vy, drag.dx, drag.dy, drag.opacity);
        return;
      }

      clearNoticeInline();
      noticeAnim = animate(notice, [
        { opacity: drag.opacity, transform: `translate3d(${drag.dx}px, ${drag.dy}px, 0)` },
        { opacity: 1, transform: 'translate3d(0, 0, 0)' },
      ], 230);
    }

    notice.addEventListener('pointerup', endNoticeDrag);
    notice.addEventListener('pointercancel', endNoticeDrag);

    function openBrief(shouldOpen = true) {
      if (!motion.matches) {
        briefDisclosureAnim?.cancel();
        briefDisclosureAnim = null;
        briefClosing = false;
        brief.open = shouldOpen;
        form.style.removeProperty('overflow');
        return;
      }

      const cs = getComputedStyle(form);
      const fromRect = form.getBoundingClientRect();
      const matrix = cs.transform !== 'none' ? new DOMMatrix(cs.transform) : null;
      const fromState = briefDisclosureAnim
        ? {
            height: fromRect.height,
            padTop: cs.paddingTop,
            padBottom: cs.paddingBottom,
            opacity: Number.parseFloat(cs.opacity) || 0,
            y: matrix ? matrix.m42 : 0,
          }
        : shouldOpen
          ? { height: 0, padTop: '0px', padBottom: '0px', opacity: 0, y: -4 }
          : {
              height: fromRect.height,
              padTop: cs.paddingTop,
              padBottom: cs.paddingBottom,
              opacity: 1,
              y: 0,
            };

      briefDisclosureAnim?.cancel();
      briefDisclosureAnim = null;

      if (shouldOpen) {
        briefClosing = false;
        form.style.removeProperty('overflow');
        brief.open = true;
        const targetCs = getComputedStyle(form);
        const targetHeight = form.getBoundingClientRect().height;
        const targetPadTop = targetCs.paddingTop;
        const targetPadBottom = targetCs.paddingBottom;
        form.style.overflow = 'hidden';

        const anim = animate(form, [
          {
            height: `${fromState.height}px`,
            paddingTop: fromState.padTop,
            paddingBottom: fromState.padBottom,
            opacity: fromState.opacity,
            transform: `translateY(${fromState.y}px)`,
          },
          {
            height: `${targetHeight}px`,
            paddingTop: targetPadTop,
            paddingBottom: targetPadBottom,
            opacity: 1,
            transform: 'translateY(0)',
          },
        ], 220);
        briefDisclosureAnim = anim;
        anim?.finished.then(
          () => {
            if (briefDisclosureAnim !== anim) return;
            briefDisclosureAnim = null;
            form.style.removeProperty('overflow');
          },
          () => {
            if (briefDisclosureAnim === anim) {
              briefDisclosureAnim = null;
              form.style.removeProperty('overflow');
            }
          },
        );
      } else {
        briefClosing = true;
        form.style.overflow = 'hidden';
        const anim = animate(form, [
          {
            height: `${fromState.height}px`,
            paddingTop: fromState.padTop,
            paddingBottom: fromState.padBottom,
            opacity: fromState.opacity,
            transform: `translateY(${fromState.y}px)`,
          },
          {
            height: '0px',
            paddingTop: '0px',
            paddingBottom: '0px',
            opacity: 0,
            transform: 'translateY(-4px)',
          },
        ], 190);
        briefDisclosureAnim = anim;
        anim?.finished.then(
          () => {
            if (briefDisclosureAnim !== anim) return;
            briefDisclosureAnim = null;
            briefClosing = false;
            brief.open = false;
            form.style.removeProperty('overflow');
          },
          () => {
            if (briefDisclosureAnim === anim) {
              briefDisclosureAnim = null;
              briefClosing = false;
              form.style.removeProperty('overflow');
            }
          },
        );
      }
    }

    briefSummary.addEventListener('click', (event) => {
      if (!motion.matches) return;
      event.preventDefault();
      openBrief(!(brief.open && !briefClosing));
    });

    function step(isReview) {
      stepAnim?.cancel();
      formHeightAnim?.cancel();
      const prevHeight = form.getBoundingClientRect().height;

      entry.hidden = isReview;
      review.hidden = !isReview;
      progress[0].toggleAttribute('data-done', isReview);
      progress[Number(!isReview)].removeAttribute('aria-current');
      progress[Number(isReview)].setAttribute('aria-current', 'step');

      const panel = isReview ? review : entry;
      if (motion.matches && brief.open && !briefClosing) {
        const nextHeight = form.getBoundingClientRect().height;
        if (Math.abs(nextHeight - prevHeight) > 1) {
          form.style.overflow = 'hidden';
          const hAnim = animate(form, [
            { height: `${prevHeight}px` },
            { height: `${nextHeight}px` },
          ], 240);
          formHeightAnim = hAnim;
          hAnim?.finished.then(
            () => {
              if (formHeightAnim === hAnim) {
                formHeightAnim = null;
                form.style.removeProperty('overflow');
              }
            },
            () => {
              if (formHeightAnim === hAnim) {
                formHeightAnim = null;
                form.style.removeProperty('overflow');
              }
            },
          );
        }
        // Forward (Step 1 -> Review): slides left-in (enters from right +18px)
        // Back (Review -> Step 1): slides right-in (enters from left -18px)
        const enterX = isReview ? 15 : -15;
        stepAnim = animate(panel, [
          { opacity: 0.4, transform: `translateX(${enterX}px)` },
          { opacity: 1, transform: 'translateX(0)' },
        ], { duration: 290, easing: spring });
      }

      (isReview ? summary : business).focus();
    }

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      for (const field of [business, goal]) {
        if (field.value.trim()) continue;
        field.setCustomValidity('Please enter a value.');
        field.reportValidity();
        return;
      }
      const existing = form.elements.namedItem('existing').checked;
      const message = [
        'Hi Zyrix, I’d like a free project plan.',
        '',
        'Business: ' + business.value.trim(),
        'Package: ' + (pkg.value || 'Help me choose'),
        'Existing website: ' + (existing ? 'Yes' : 'No'),
        '',
        goal.value.trim(),
      ].join('\n');
      summary.textContent = message;
      send.href = 'https://wa.me/94720551707?text=' + encodeURIComponent(message);
      step(true);
    });
    for (const field of [business, goal]) {
      field.addEventListener('input', () => field.setCustomValidity(''));
    }
    form.querySelector('[data-brief-back]').addEventListener('click', () => step(false));
    copy.addEventListener('click', async () => {
      let message = 'Brief copied.';
      try {
        await navigator.clipboard.writeText(summary.textContent);
      } catch {
        message = 'Clipboard unavailable. Select and copy the brief above.';
      }
      showNotice(message);
    });

    for (const plan of document.querySelectorAll('.plan')) {
      const link = document.createElement('a');
      const name = plan.querySelector('h3').textContent;
      link.className = 'plan-brief-link';
      link.href = '#contact';
      link.textContent = 'Ask about ' + name;
      link.addEventListener('click', () => {
        if (!brief.open || briefClosing) openBrief(true);
        if (!review.hidden) step(false);
        pkg.value = name;
        dismissNotice();
        requestAnimationFrame(() => pkg.focus({ preventScroll: true }));
      });
      plan.append(link);
    }
    brief.hidden = false;

    motion.addEventListener('change', () => {
      if (motion.matches) return;
      briefDisclosureAnim?.cancel();
      briefDisclosureAnim = null;
      if (briefClosing) brief.open = false;
      briefClosing = false;
      form.style.removeProperty('overflow');
      stepAnim?.cancel();
      formHeightAnim?.cancel();
      noticeAnim?.cancel();
      if (noticeClosing) {
        notice.hidden = true;
        status.textContent = '';
      }
      noticeClosing = false;
      clearNoticeInline();
    });
  }

  function setUpCardLight() {
    const cards = document.querySelectorAll('.plan');
    for (const card of cards) {
      card.addEventListener('pointermove', (event) => {
        if (!fullMotion() || event.pointerType === 'touch') return;
        const bounds = card.getBoundingClientRect();
        card.style.setProperty('--spot-x', (event.clientX - bounds.left) + 'px');
        card.style.setProperty('--spot-y', (event.clientY - bounds.top) + 'px');
      }, { passive: true });
    }

    const observed = document.querySelectorAll('.studio-scene, .capabilities, .promises, .pricing, .design-gallery, .terms, .founder, .contact');
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        if (motion.matches) entry.target.setAttribute('data-arrived', '');
      }
    }, { threshold: 0.12 });
    observed.forEach((section) => observer.observe(section));
  }

  const letterFrames = new WeakMap();
  function playLetterEffect(element, original, effect) {
    cancelAnimationFrame(letterFrames.get(element));
    const start = performance.now();
    const glyphs = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    function frame(now) {
      const progress = Math.min(1, (now - start) / 440);
      if (!fullMotion() || progress >= 1 || document.hidden) {
        element.textContent = original;
        return;
      }
      const fixed = Math.floor(progress * original.length);
      const phase = Math.floor((now - start) / 55);
      if (effect === 'type') {
        element.textContent = original.slice(0, fixed) + '▍';
      } else if (effect === 'shuffle') {
        const tail = original.slice(fixed);
        const offset = (phase + 1) % tail.length;
        element.textContent = original.slice(0, fixed) + tail.slice(offset) + tail.slice(0, offset);
      } else {
        element.textContent = Array.from(original, (char, i) => i < fixed || char === ' ' ? char : glyphs[(phase * 7 + i * 13) % glyphs.length]).join('');
      }
      letterFrames.set(element, requestAnimationFrame(frame));
    }
    frame(start);
  }

  function setUpStudioDetails() {
    const profileTitle = document.querySelector('.profile-info p');
    if (profileTitle) {
      const effects = new Map([[profileTitle, 'type']]);
      const observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          observer.unobserve(entry.target);
          if (!fullMotion()) continue;
          const element = entry.target;
          const original = element.textContent;
          const visual = document.createElement('span');
          visual.setAttribute('aria-hidden', 'true');
          const accessible = document.createElement('span');
          accessible.className = 'visually-hidden';
          accessible.textContent = original;
          element.replaceChildren(accessible, visual);
          playLetterEffect(visual, original, effects.get(element));
        }
      });
      effects.forEach((_, element) => observer.observe(element));
    }

    const stage = document.querySelector('.concept-stage');
    if (stage) {
      stage.addEventListener('pointermove', (event) => {
        if (!fullMotion() || event.pointerType === 'touch') return;
        const bounds = stage.getBoundingClientRect();
        stage.style.setProperty('--inspection-x', event.clientX - bounds.left + 'px');
        stage.style.setProperty('--inspection-y', event.clientY - bounds.top + 'px');
      }, { passive: true });
    }
  }

  motion.addEventListener('change', () => {
    if (motion.matches) return;
    for (const anim of [...activeAnimations]) {
      anim.cancel();
    }
    activeAnimations.clear();
  });

  setUpStudioDetails();
  setUpType();
  setUpNavigation();
  setUpProcess();
  setUpPricing();
  setUpFaq();
  setUpConcepts();
  setUpBrief();
  setUpCardLight();
  setUpSparks();
  setUpRibbonVelocity();
})();
