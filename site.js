if (!Object.hasOwn(HTMLElement.prototype, 'popover')) {
  import('https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js');
}

const masthead = document.querySelector('.masthead');
const navLayout = masthead.querySelector('.nav-layout');
const navPill = masthead.querySelector('.nav-pill');
const navCollapse = masthead.querySelector('.nav-collapse');
const navToggle = masthead.querySelector('.nav-toggle');
const primaryNav = document.getElementById('primary-nav');
const mobile = matchMedia('(max-width: 730px)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const wideMotion = matchMedia('(min-width: 901px) and (hover: hover) and (pointer: fine)');
const webglMotion = matchMedia('(min-width: 731px)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
const limitedHardware =
  navigator.connection?.saveData === true ||
  ((navigator.hardwareConcurrency ?? 8) <= 2 && (navigator.deviceMemory ?? 8) <= 2);
const useCinematics = () => !limitedHardware && !reducedMotion.matches;
const useWebGLEffects = () => webglMotion.matches && !limitedHardware && !reducedMotion.matches;
const canTrackPointer = () => finePointer.matches && !reducedMotion.matches;

function updateMotionTier() {
  document.documentElement.toggleAttribute('data-lite', !useCinematics());
}
updateMotionTier();
reducedMotion.addEventListener('change', updateMotionTier);

let desktopCollapsed = false;
let isWide;
let lastLayoutWidth = 0;
let expandedLinksWidth = 0;

function supportsTopLayerExit() {
  return (
    typeof CSS !== 'undefined' &&
    CSS.supports('overlay', 'auto') &&
    CSS.supports('transition-behavior', 'allow-discrete')
  );
}

const canTransitionDisplay = supportsTopLayerExit;

function closeTopLayer(element) {
  if (!element) return;
  const isDialog = element instanceof HTMLDialogElement;
  const isOpen = isDialog ? element.open : element.matches(':popover-open, .\\:popover-open');
  if (!isOpen) return;

  if (reducedMotion.matches || supportsTopLayerExit()) {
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

window.__zyrixMotion = {
  canTransitionDisplay,
  supportsTopLayerExit,
  closeTopLayer,
};

function isPopoverOpen() {
  return primaryNav.matches(':popover-open, .\\:popover-open');
}

function placePopoverOrigin() {
  const trigger = navToggle.getBoundingClientRect();
  const end = document.documentElement.clientWidth - (trigger.left + trigger.width / 2);
  primaryNav.style.setProperty('--nav-trigger-offset', `${end}px`);
}

function syncPopoverState() {
  if (isWide) return;
  const open = isPopoverOpen() && !primaryNav.hasAttribute('data-closing');
  navToggle.setAttribute('aria-expanded', String(open));
  navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Menu');
}

function setDesktopNav() {
  if (desktopCollapsed && primaryNav.contains(document.activeElement)) {
    navToggle.focus({ preventScroll: true });
  }
  navPill.toggleAttribute('data-collapsed', desktopCollapsed);
  primaryNav.inert = desktopCollapsed;
  navToggle.setAttribute('aria-expanded', String(!desktopCollapsed));
  navToggle.setAttribute('aria-label', desktopCollapsed ? 'Show navigation links' : 'Collapse navigation');
}

function measureExpandedNav() {
  // A probe keeps sizing independent of the live pill and its popover state.
  const probe = masthead.cloneNode(true);
  probe.classList.remove('is-wide');
  probe.classList.add('is-measuring');
  probe.inert = true;
  probe.setAttribute('aria-hidden', 'true');
  probe.querySelectorAll('[id], [popover], [popovertarget]').forEach((element) => {
    element.removeAttribute('id');
    element.removeAttribute('popover');
    element.removeAttribute('popovertarget');
  });
  masthead.after(probe);
  const layout = probe.querySelector('.nav-layout');
  const links = probe.querySelector('.desktop-nav');
  const width = Math.ceil(links.getBoundingClientRect().width);
  const markWidth = probe.querySelector('.wordmark').getBoundingClientRect().width;
  const pillWidth = probe.querySelector('.nav-pill').getBoundingClientRect().width;
  const gap = Number.parseFloat(getComputedStyle(layout).columnGap);
  probe.remove();
  return { width, minimum: Math.ceil(markWidth + pillWidth + 2 * gap) };
}

function syncNavLayout(force = false) {
  const available = navLayout.clientWidth;
  if (!force && available === lastLayoutWidth) return;
  lastLayoutWidth = available;
  const { width, minimum } = measureExpandedNav();
  const fits = !mobile.matches && minimum <= available;
  if (width !== expandedLinksWidth) {
    expandedLinksWidth = width;
    const updateWithoutSpring = isWide && fits && !navCollapse.getAnimations().some(
      (animation) => animation.transitionProperty === 'grid-template-columns',
    );
    if (updateWithoutSpring) navCollapse.style.transitionProperty = 'none';
    navPill.style.setProperty('--nav-links-width', `${width}px`);
    if (updateWithoutSpring) {
      // Keep font and viewport measurements out of the open/close animation.
      void navCollapse.offsetWidth;
      navCollapse.style.removeProperty('transition-property');
    }
  }

  if (isWide === fits) {
    if (!fits && isPopoverOpen()) placePopoverOrigin();
    return;
  }
  isWide = fits;
  masthead.classList.toggle('is-wide', isWide);

  if (isWide) {
    navToggle.removeAttribute('popovertarget');
    navToggle.removeAttribute('popovertargetaction');
    primaryNav.removeAttribute('popover');
    primaryNav.removeAttribute('data-closing');
    setDesktopNav();
  } else {
    if (primaryNav.contains(document.activeElement)) navToggle.focus({ preventScroll: true });
    navPill.removeAttribute('data-collapsed');
    primaryNav.inert = false;
    primaryNav.setAttribute('popover', 'auto');
    navToggle.setAttribute('popovertarget', 'primary-nav');
    navToggle.setAttribute('popovertargetaction', 'toggle');
    syncPopoverState();
  }
}

navToggle.addEventListener('click', (event) => {
  if (!isWide) {
    if (!isPopoverOpen() || supportsTopLayerExit() || reducedMotion.matches) return;
    event.preventDefault();
    if (primaryNav.hasAttribute('data-closing')) primaryNav.removeAttribute('data-closing');
    else closeTopLayer(primaryNav);
    syncPopoverState();
    return;
  }

  desktopCollapsed = !desktopCollapsed;
  setDesktopNav();
});

primaryNav.addEventListener('beforetoggle', (event) => {
  if (isWide) return;
  if (event.newState !== 'open') return;
  primaryNav.removeAttribute('data-closing');
  placePopoverOrigin();
});
primaryNav.addEventListener('toggle', syncPopoverState);
primaryNav.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => {
    if (isWide || !isPopoverOpen()) return;
    closeTopLayer(primaryNav);
    syncPopoverState();
    const target = link.hash && document.querySelector(link.hash);
    if (target) {
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
    }
  });
});

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || isWide || !isPopoverOpen()) return;
  if (reducedMotion.matches || supportsTopLayerExit()) return;
  event.preventDefault();
  closeTopLayer(primaryNav);
  syncPopoverState();
  navToggle.focus({ preventScroll: true });
});

new ResizeObserver(() => syncNavLayout()).observe(navLayout);
document.fonts?.ready?.then(() => syncNavLayout(true));
syncNavLayout(true);

const easeOut = 'cubic-bezier(0.23, 1, 0.32, 1)';
const motionTokens = getComputedStyle(document.documentElement);
const easing = motionTokens.getPropertyValue('--ease-out').trim() || easeOut;
const springEase = motionTokens.getPropertyValue('--ease-spring').trim() || easing;
const scenes = [...document.querySelectorAll('[data-scene]')].map((box) => ({
  box,
  artwork: box.querySelector('[data-plane]'),
  isHero: box.dataset.scene === 'hero',
  lastProgress: -1,
}));
const capabilityCards = [...document.querySelectorAll('.capability')];
const capabilityDelays = [0, 55, 95];
const capabilityStagger = new Map(
  capabilityCards.map((card, index) => [
    card,
    capabilityDelays[index] ?? Math.min(180, 95 + (index - 2) * 30),
  ]),
);
const pendingReveals = new Set([
  ...document.querySelectorAll('[data-reveal]'),
  ...capabilityCards,
]);
const animations = new Set();
let observer;
let frame = 0;

function animateEntrance(element, { distance, delay, duration, spring = false }) {
  trackAnimation(element.animate(
    [
      { opacity: spring ? 0.38 : 0.52, transform: `translateY(${distance}px) scale(${spring ? 0.975 : 1})` },
      { opacity: 1, transform: 'translateY(0)' },
    ],
    { delay, duration, easing: spring ? springEase : easing, fill: 'backwards' },
  ));
}

function trackAnimation(animation) {
  animations.add(animation);
  animation.finished.then(
    () => animations.delete(animation),
    () => animations.delete(animation),
  );
}

function playHeroArrival({ includeArt = true } = {}) {
  const intro = [];
  const add = (element, frames, duration, delay = 0, easingCurve = easeOut) => {
    if (!element) return;
    const animation = element.animate(frames, {
      duration,
      delay,
      easing: easingCurve,
      fill: 'backwards',
    });
    intro.push(animation);
    trackAnimation(animation);
  };

  // The headline leads, then the action and details arrive together.
  add(document.querySelector('.hero-copy > .label'), [
    { opacity: 0, transform: 'translateY(14px)' },
    { opacity: 1, transform: 'translateY(0)' },
  ], 440, 0);

  add(document.querySelector('.hero-copy > .hero-lead'), [
    { opacity: 0, transform: 'translateY(16px)' },
    { opacity: 1, transform: 'translateY(0)' },
  ], 460, 55);

  const actionDelays = [100, 135];
  document.querySelectorAll('.hero-actions > *').forEach((element, index) => {
    add(element, [
      { opacity: 0, transform: 'translateY(14px)' },
      { opacity: 1, transform: 'translateY(0)' },
    ], 450, actionDelays[index] ?? 135);
  });

  const factDelays = [135, 170, 205];
  document.querySelectorAll('.hero-facts > div').forEach((element, index) => {
    add(element, [
      { opacity: 0, transform: 'translateY(14px) scale(0.98)' },
      { opacity: 1, transform: 'translateY(0)' },
    ], 410, factDelays[index] ?? 205, springEase);
  });

  if (includeArt) {
    add(document.querySelector('.hero-art'), [
      { opacity: 0, transform: 'translateX(18px) scale(1.015)' },
      { opacity: 1, transform: 'translateX(0) scale(1)' },
    ], 620, 0);

    add(document.querySelector('.hero-waves'), [
      { opacity: 0 },
      { opacity: 0.85 },
    ], 580, 70);
  }

  add(document.querySelector('.nav-layout > .wordmark'), [
    { opacity: 0, transform: 'translateY(-14px)' },
    { opacity: 1, transform: 'translateY(0)' },
  ], 440, 30);

  add(navPill, [
    { opacity: 0, transform: 'translateY(-14px)' },
    { opacity: 1, transform: 'translateY(0)' },
  ], 460, 60);

  const navItems = document.querySelectorAll(
    '.nav-toggle, .desktop-nav > li:not(.nav-popover-cta) > a, .desktop-contact',
  );
  const navGaps = [28, 24, 20, 16, 14, 12];
  let navDelay = 85;
  let arrival = 0;
  navItems.forEach((element) => {
    if (!element.getClientRects().length) return;
    add(element, [
      { opacity: 0.45 },
      { opacity: 1 },
    ], 300, navDelay);
    navDelay += navGaps[arrival] ?? 12;
    arrival++;
  });

  document.querySelector('.stroke-headline')?.classList.add('draw');
  document.querySelector('.masthead')?.addEventListener('focusin', () => {
    intro.forEach((animation) => animation.finish());
  }, { once: true });
}

const revealParts = [
  ['.section-heading', ':scope > div > *, :scope > p'],
  ['.studio-scene-copy, .contact-copy, .gallery-copy, .founder-copy', ':scope > *'],
  ['.footer-layout', '.footer-company > *, nav > a, .footer-location'],
  ['details', 'summary'],
];
const revealChildOffsets = [0, 45, 80, 105];

function reveal(element, delay) {
  const rule = revealParts.find(([selector]) => element.matches(selector));
  const parts = rule ? [...element.querySelectorAll(rule[1])] : [element];
  const spring = element.matches('.capability, .promise, .plan, .profile-card');
  const compact = mobile.matches;
  parts.forEach((part, index) => {
    const offset = revealChildOffsets[index] ?? 105;
    animateEntrance(part, {
      distance: spring ? (compact ? 15 : 25) : (compact ? 8 : 13),
      delay: Math.min(compact ? 90 : 180, delay + offset),
      duration: spring ? 465 : 365,
      spring,
    });
  });
}

function paintScenes() {
  frame = 0;
  if (!useCinematics()) return;

  const height = innerHeight;
  const narrow = mobile.matches;
  const states = scenes.map((scene) => {
    const bounds = scene.box.getBoundingClientRect();
    if (scene.isHero && scene.box.closest('.hero-flight[data-active]'))
      return null;
    if (bounds.bottom <= 0 || bounds.top >= height) return null;

    const progress = scene.isHero
      ? scrollY / Math.max(270, bounds.height * 0.85)
      : (height - bounds.top) / (height + bounds.height);
    return Math.min(1, Math.max(0, progress));
  });

  scenes.forEach((scene, index) => {
    const progress = states[index];
    if (progress === null || progress === scene.lastProgress) return;

    scene.lastProgress = progress;
    const tilt = progress * progress * (3 - 2 * progress);
    const direction = scene.isHero ? -1 : 1;
    const lift = tilt * (narrow ? 10 : 26);
    const depth = tilt * (narrow ? 15 : 42);
    scene.artwork.style.transform =
      `translate3d(0, ${-lift}px, ${depth}px) rotateX(${3 * tilt}deg) ` +
      `rotateY(${direction * 10 * tilt}deg) rotateZ(${direction * tilt}deg)`;
  });
}

function queueScenes() {
  if (!frame) frame = requestAnimationFrame(paintScenes);
}

function configureMotion() {
  if (reducedMotion.matches) {
    observer?.disconnect();
    removeEventListener('scroll', queueScenes);
    removeEventListener('resize', queueScenes);
    cancelAnimationFrame(frame);
    frame = 0;
    for (const animation of animations) animation.cancel();
    for (const scene of scenes) {
      scene.lastProgress = -1;
      scene.artwork.style.removeProperty('transform');
    }
    return;
  }

  observer ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        pendingReveals.delete(entry.target);
        if (entry.target.contains(document.activeElement)) continue;
        const cssStagger =
          Number.parseFloat(
            getComputedStyle(entry.target).getPropertyValue('--stagger'),
          ) || 0;
        const delay = Math.min(210, capabilityStagger.get(entry.target) ?? cssStagger);
        reveal(entry.target, delay);
      }
    },
    { threshold: 0.18 },
  );

  for (const element of pendingReveals) observer.observe(element);
  if (!useCinematics()) {
    removeEventListener('scroll', queueScenes);
    removeEventListener('resize', queueScenes);
    for (const scene of scenes) {
      scene.lastProgress = -1;
      scene.artwork.style.removeProperty('transform');
    }
    return;
  }
  addEventListener('scroll', queueScenes, { passive: true });
  addEventListener('resize', queueScenes, { passive: true });
  queueScenes();
}

const heroSection = document.querySelector('.hero');
let heroArrivalPlayed = false;
let heroObserver = null;

function isHeroInViewport() {
  if (!heroSection) return false;
  const rect = heroSection.getBoundingClientRect();
  return rect.bottom > 80 && rect.top < innerHeight;
}

function observeHeroArrival() {
  if (heroObserver || !heroSection) return;
  heroObserver = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        tryPlayHeroArrival();
      }
    },
    { threshold: 0.1 },
  );
  heroObserver.observe(heroSection);
}

function tryPlayHeroArrival() {
  if (heroArrivalPlayed || reducedMotion.matches || !heroSection) return;
  if (!isHeroInViewport()) {
    observeHeroArrival();
    return;
  }
  heroArrivalPlayed = true;
  heroObserver?.disconnect();
  heroObserver = null;
  playHeroArrival({ includeArt: scrollY < 140 });
}

const hasNonHeroHash = location.hash !== '#top' && document.getElementById(location.hash.slice(1));
if (!reducedMotion.matches && heroSection) {
  if (hasNonHeroHash && scrollY < 20) {
    requestAnimationFrame(tryPlayHeroArrival);
  } else {
    tryPlayHeroArrival();
  }
}

configureMotion();
reducedMotion.addEventListener('change', () => {
  configureMotion();
  tryPlayHeroArrival();
});
wideMotion.addEventListener('change', configureMotion);

const flight = document.querySelector('[data-flight-src]');
const currentScript = document.currentScript || document.querySelector('script[data-waves-src]');
const { wavesSrc, cursorSrc } = currentScript?.dataset ?? {};
const loadedEffects = new Set();
let supportsAcceleratedWebGL;

function loadHeroFlight() {
  if (!useWebGLEffects() || !('WebGL2RenderingContext' in window)) return;
  if (supportsAcceleratedWebGL === undefined) {
    const context = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true });
    supportsAcceleratedWebGL = Boolean(context);
    context?.getExtension('WEBGL_lose_context')?.loseContext();
  }
  if (!supportsAcceleratedWebGL) return;
  for (const source of [flight?.dataset.flightSrc, wavesSrc, cursorSrc]) {
    if (!source || loadedEffects.has(source)) continue;
    const script = document.createElement('script');
    script.src = source;
    loadedEffects.add(source);
    document.head.append(script);
  }
}

requestAnimationFrame(loadHeroFlight);
reducedMotion.addEventListener('change', loadHeroFlight);
wideMotion.addEventListener('change', loadHeroFlight);
webglMotion.addEventListener('change', loadHeroFlight);

const buttons = [...document.querySelectorAll('.button')];
const profile = document.querySelector('.profile-card');
const magnetStates = new Map();
const activeMagnets = new Set();
let magnet = null;
let pointerSpringFrame = 0;
let lastSpringTime = 0;
let profileActive = false;

function createSpring(initial = 0, response = 0.22, epsilon = 0.01) {
  return { value: initial, velocity: 0, target: initial, response, epsilon };
}

function stepSpring(spring, dt) {
  const omega = (2 * Math.PI) / spring.response;
  const substeps = dt > 0.018 ? 2 : 1;
  const subDt = dt / substeps;
  for (let i = 0; i < substeps; i++) {
    const displacement = spring.value - spring.target;
    const accel = -omega * omega * displacement - 2 * omega * spring.velocity;
    spring.velocity += accel * subDt;
    spring.value += spring.velocity * subDt;
  }
  if (Math.abs(spring.target - spring.value) < spring.epsilon && Math.abs(spring.velocity) < spring.epsilon) {
    spring.value = spring.target;
    spring.velocity = 0;
    return true;
  }
  return false;
}

function getMagnetState(button) {
  let state = magnetStates.get(button);
  if (!state) {
    state = {
      mx: createSpring(0, 0.22, 0.01),
      my: createSpring(0, 0.22, 0.01),
      shine: createSpring(0, 0.22, 0.002),
      sx: createSpring(50, 0.2, 0.01),
      sy: createSpring(50, 0.2, 0.01),
    };
    magnetStates.set(button, state);
  }
  return state;
}

const profileSpring = {
  tiltX: createSpring(0, 0.24, 0.01),
  tiltY: createSpring(0, 0.24, 0.01),
  px: createSpring(50, 0.22, 0.01),
  py: createSpring(30, 0.22, 0.01),
};

function clearMagnetProperties(button) {
  for (const property of ['--shine', '--shine-x', '--shine-y', '--magnet-x', '--magnet-y']) {
    button.style.removeProperty(property);
  }
}

function clearProfileProperties() {
  if (!profile) return;
  for (const property of ['--tilt-x', '--tilt-y', '--profile-x', '--profile-y']) {
    profile.style.removeProperty(property);
  }
  profile.style.removeProperty('transition-property');
}

function tickPointerSprings(now) {
  pointerSpringFrame = 0;
  if (!canTrackPointer()) {
    resetPointerEffects();
    return;
  }
  const dt = lastSpringTime ? Math.min((now - lastSpringTime) / 1000, 0.032) : 0.016;
  lastSpringTime = now;

  for (const button of [...activeMagnets]) {
    const state = magnetStates.get(button);
    if (!state) {
      activeMagnets.delete(button);
      continue;
    }
    const settledMx = stepSpring(state.mx, dt);
    const settledMy = stepSpring(state.my, dt);
    const settledShine = stepSpring(state.shine, dt);
    const settledSx = stepSpring(state.sx, dt);
    const settledSy = stepSpring(state.sy, dt);

    button.style.setProperty('--magnet-x', state.mx.value.toFixed(3) + 'px');
    button.style.setProperty('--magnet-y', state.my.value.toFixed(3) + 'px');
    button.style.setProperty('--shine', state.shine.value.toFixed(4));
    button.style.setProperty('--shine-x', state.sx.value.toFixed(2) + '%');
    button.style.setProperty('--shine-y', state.sy.value.toFixed(2) + '%');

    if (settledMx && settledMy && settledShine && settledSx && settledSy) {
      if (state.mx.target === 0 && state.my.target === 0 && state.shine.target === 0) {
        clearMagnetProperties(button);
      }
      activeMagnets.delete(button);
    }
  }

  if (profileActive && profile) {
    const sX = stepSpring(profileSpring.tiltX, dt);
    const sY = stepSpring(profileSpring.tiltY, dt);
    const sPx = stepSpring(profileSpring.px, dt);
    const sPy = stepSpring(profileSpring.py, dt);

    profile.style.setProperty('--tilt-x', profileSpring.tiltX.value.toFixed(3) + 'deg');
    profile.style.setProperty('--tilt-y', profileSpring.tiltY.value.toFixed(3) + 'deg');
    profile.style.setProperty('--profile-x', profileSpring.px.value.toFixed(2) + '%');
    profile.style.setProperty('--profile-y', profileSpring.py.value.toFixed(2) + '%');

    if (sX && sY && sPx && sPy) {
      if (profileSpring.tiltX.target === 0 && profileSpring.tiltY.target === 0) {
        clearProfileProperties();
      }
      profileActive = false;
    }
  }

  if (activeMagnets.size || profileActive) {
    pointerSpringFrame = requestAnimationFrame(tickPointerSprings);
  } else {
    lastSpringTime = 0;
  }
}

function ensurePointerLoop() {
  if (!pointerSpringFrame && (activeMagnets.size || profileActive)) {
    lastSpringTime = 0;
    pointerSpringFrame = requestAnimationFrame(tickPointerSprings);
  }
}

function releaseMagnet() {
  if (!magnet) return;
  const state = getMagnetState(magnet);
  state.mx.target = 0;
  state.my.target = 0;
  state.shine.target = 0;
  activeMagnets.add(magnet);
  magnet = null;
  ensurePointerLoop();
}

document.addEventListener('pointermove', ({ clientX, clientY, pointerType }) => {
  if (!canTrackPointer() || pointerType === 'touch') return;
  const menuOpen = !isWide && isPopoverOpen();
  const visibleButtons = buttons.filter((button) => button.getClientRects().length && (!menuOpen || primaryNav.contains(button)));
  let candidate;
  let nearest = 75;
  for (const button of visibleButtons) {
    const box = button.getBoundingClientRect();
    const dx = clientX - (box.left + box.width / 2);
    const dy = clientY - (box.top + box.height / 2);
    const distance = Math.hypot(Math.max(0, Math.abs(dx) - box.width / 2), Math.max(0, Math.abs(dy) - box.height / 2));
    if (distance >= nearest) continue;
    nearest = distance;
    candidate = { button, dx, dy, box };
  }

  if (candidate?.button !== magnet) releaseMagnet();
  if (!candidate) return;
  const { button, dx, dy, box } = candidate;
  const reach = 1 - nearest / 75;
  const state = getMagnetState(button);
  if (magnet !== button && !activeMagnets.has(button)) {
    state.sx.value = 50 + (100 * dx) / box.width;
    state.sy.value = 50 + (100 * dy) / box.height;
  }
  magnet = button;
  state.shine.target = 0.56 * reach * reach;
  state.sx.target = 50 + (100 * dx) / box.width;
  state.sy.target = 50 + (100 * dy) / box.height;
  const limit = (value) => Math.max(-5, Math.min(5, 0.09 * value)) * reach;
  state.mx.target = limit(dx);
  state.my.target = limit(dy);
  activeMagnets.add(button);
  ensurePointerLoop();
}, { passive: true });

function resetPointerEffects() {
  cancelAnimationFrame(pointerSpringFrame);
  pointerSpringFrame = 0;
  lastSpringTime = 0;
  magnet = null;
  activeMagnets.clear();
  for (const [button, state] of magnetStates) {
    state.mx.value = state.mx.target = state.mx.velocity = 0;
    state.my.value = state.my.target = state.my.velocity = 0;
    state.shine.value = state.shine.target = state.shine.velocity = 0;
    clearMagnetProperties(button);
  }
  profileActive = false;
  profileSpring.tiltX.value = profileSpring.tiltX.target = profileSpring.tiltX.velocity = 0;
  profileSpring.tiltY.value = profileSpring.tiltY.target = profileSpring.tiltY.velocity = 0;
  profileSpring.px.value = profileSpring.px.target = 50;
  profileSpring.px.velocity = 0;
  profileSpring.py.value = profileSpring.py.target = 30;
  profileSpring.py.velocity = 0;
  clearProfileProperties();
}

document.documentElement.addEventListener('pointerleave', () => {
  if (!canTrackPointer()) {
    resetPointerEffects();
    return;
  }
  releaseMagnet();
  if (profileActive) {
    profileSpring.tiltX.target = 0;
    profileSpring.tiltY.target = 0;
    ensurePointerLoop();
  }
});
addEventListener('scroll', resetPointerEffects, { passive: true });
finePointer.addEventListener('change', resetPointerEffects);
wideMotion.addEventListener('change', resetPointerEffects);
reducedMotion.addEventListener('change', resetPointerEffects);

const starButton = document.querySelector('.star-border');
starButton.addEventListener('pointerdown', () => {
  if (reducedMotion.matches) return;
  starButton.animate(
    [{ boxShadow: '0 0 0 2px #ffdabf90' }, { boxShadow: '0 0 0 8px #ffdabf00' }],
    { duration: 320, easing },
  );
});

const headline = document.querySelector('.stroke-headline');
headline.addEventListener('pointerenter', () => {
  if (!canTrackPointer() || headline.classList.contains('draw')) return;
  headline.classList.add('draw');
});
headline.addEventListener('animationend', ({ animationName }) => {
  if (animationName === 'headline-fill') headline.classList.remove('draw');
});
reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) headline.classList.remove('draw');
});

const heroIconSlot = document.querySelector('.hero-icon-slot');
const heroIcons = [...heroIconSlot.children];
let heroIconIndex = 0;
let heroIconVisible = false;
let heroIconTimer;

function swapHeroIcon() {
  const outgoing = heroIcons[heroIconIndex];
  heroIconIndex = (heroIconIndex + 1) % heroIcons.length;
  const incoming = heroIcons[heroIconIndex];
  outgoing.removeAttribute('data-current');
  incoming.setAttribute('data-current', '');

  outgoing.animate([
    { opacity: 1, transform: 'none' },
    { opacity: 0, transform: 'translateY(-22%) rotate(-8deg) scale(.93)' },
  ], { duration: 170, easing });

  incoming.animate([
    { opacity: 0, transform: 'translateY(28%) rotate(9deg) scale(.91)', easing },
    { opacity: 1, transform: 'translateY(-10%) rotate(-6deg) scale(1.08)', offset: .5, easing },
    { opacity: 1, transform: 'translateY(3%) rotate(2deg) scale(.98)', offset: .78, easing },
    { opacity: 1, transform: 'none' },
  ], { duration: 460, delay: 85, fill: 'backwards' });
}

function syncHeroIcons() {
  clearInterval(heroIconTimer);
  if (!heroIconVisible || document.hidden || reducedMotion.matches) {
    heroIcons.forEach((tile) => tile.getAnimations().forEach((animation) => animation.cancel()));
    return;
  }
  heroIconTimer = setInterval(swapHeroIcon, 2700);
}

reducedMotion.addEventListener('change', syncHeroIcons);
document.addEventListener('visibilitychange', syncHeroIcons);

const gallery = document.querySelector('.gallery-view');
const galleryChoices = document.querySelector('.jelly-radio');
const cards = [...gallery.querySelectorAll('.concept-list li')];
let galleryVisible = false;
let galleryHover = false;
let galleryFrame = 0;
let galleryTime = 0;
let previousGalleryFrame = 0;
let galleryReflow = [];

for (const edge of document.querySelectorAll('.gradual-blur')) {
  const blurAt = (stage) => 24 * (16 ** stage - 1) / 15;
  for (let layer = 1; layer <= 8; layer++) {
    const slice = document.createElement('span');
    const start = (layer - 1) / 8;
    const end = layer / 8;
    const radius = Math.sqrt(blurAt(end) ** 2 - blurAt(start) ** 2);
    slice.style.setProperty('--blur-start', start * 100 + '%');
    slice.style.setProperty('--blur-end', end * 100 + '%');
    slice.style.setProperty('--blur-radius', radius.toFixed(2) + 'px');
    edge.append(slice);
  }
}

function positionCards() {
  const radius = Math.min(gallery.clientWidth * 0.25, 166);
  const climb = gallery.clientHeight * 0.25;
  cards.forEach((card, index) => {
    const angle = index * Math.PI / 2 + galleryTime * 0.72;
    const depth = Math.cos(angle);
    const x = radius * Math.sin(angle);
    const y = climb * Math.sin(angle + 0.83);
    const size = 0.84 + depth * 0.16;
    card.style.transform = `translate3d(${x}px, ${y}px, ${depth * 35}px) rotate(${-8 * Math.sin(angle)}deg) scale(${size})`;
    card.style.zIndex = String(Math.round((1 + depth) * 7));
  });
}

function syncGallery() {
  cancelAnimationFrame(galleryFrame);
  previousGalleryFrame = 0;
  const spiral = gallery.dataset.view === 'spiral';
  if (spiral) positionCards();
  if (!spiral || !galleryVisible || galleryHover || gallery.matches(':focus-within') ||
    document.hidden || galleryReflow.length || !useCinematics()) return;
  function orbit(now) {
    if (previousGalleryFrame) galleryTime += Math.min(now - previousGalleryFrame, 50) / 1000;
    previousGalleryFrame = now;
    positionCards();
    galleryFrame = requestAnimationFrame(orbit);
  }
  galleryFrame = requestAnimationFrame(orbit);
}

function setGalleryView(value, playMotion = false) {
  if (gallery.dataset.view === value) return;
  const reflow = playMotion && useCinematics();
  const before = reflow ? cards.map((card) => card.getBoundingClientRect()) : [];
  for (const animation of galleryReflow) animation.cancel();
  galleryReflow = [];
  gallery.dataset.view = value;
  if (value === 'grid') {
    for (const card of cards) {
      card.style.removeProperty('transform');
      card.style.removeProperty('z-index');
    }
  } else {
    positionCards();
  }

  if (reflow) {
    const after = cards.map((card) => card.getBoundingClientRect());
    const toSpiral = value === 'spiral';
    const transition = cards.map((card, index) => {
      const start = before[index];
      const end = after[index];
      const x = start.left + start.width / 2 - end.left - end.width / 2;
      const y = start.top + start.height / 2 - end.top - end.height / 2;
      const scale = Math.max(0.65, Math.min(1.5, start.width / Math.max(end.width, 1)));
      return card.animate([
        {
          translate: toSpiral ? `calc(-50% + ${x}px) calc(-50% + ${y}px)` : `${x}px ${y}px`,
          scale,
        },
        { translate: toSpiral ? '-50% -50%' : '0px 0px', scale: 1 },
      ], { duration: 440, easing: springEase });
    });
    galleryReflow = transition;
    Promise.allSettled(transition.map((animation) => animation.finished)).then(() => {
      if (galleryReflow !== transition) return;
      galleryReflow = [];
      syncGallery();
    });
  }

  syncGallery();
}

galleryChoices.hidden = false;
galleryChoices.addEventListener('change', (event) => setGalleryView(event.target.value, true));
gallery.addEventListener('focusin', syncGallery);
gallery.addEventListener('focusout', () => queueMicrotask(syncGallery));
gallery.addEventListener('pointerenter', ({ pointerType }) => {
  if (pointerType === 'touch') return;
  galleryHover = true;
  syncGallery();
});
gallery.addEventListener('pointerleave', () => {
  galleryHover = false;
  syncGallery();
});
function syncGalleryTier() {
  const spiral = galleryChoices.querySelector('[value="spiral"]');
  spiral.disabled = !useCinematics();
  galleryChoices.hidden = spiral.disabled;
  if (!spiral.disabled) return;
  for (const animation of galleryReflow) animation.cancel();
  galleryReflow = [];
  galleryChoices.querySelector('[value="grid"]').checked = true;
  setGalleryView('grid');
}
syncGalleryTier();
wideMotion.addEventListener('change', syncGalleryTier);
reducedMotion.addEventListener('change', syncGalleryTier);
const galleryResize = new ResizeObserver(syncGallery);
galleryResize.observe(gallery);
reducedMotion.addEventListener('change', syncGallery);
document.addEventListener('visibilitychange', syncGallery);

const loop = document.querySelector('.text-loop');
const loopToggle = loop.querySelector('.loop-toggle');
for (const segment of loop.querySelector('.text-loop-track').children) {
  const words = segment.textContent.match(/ZYRIX ✦/g);
  segment.replaceChildren(...words.map((word, index) => {
    const item = document.createElement('i');
    item.textContent = word;
    item.style.setProperty('--ribbon-rise', Math.sin(index * Math.PI / 4) * 0.14 + 'em');
    return item;
  }));
}
function syncLoopControl() {
  loopToggle.hidden = !useCinematics();
}
syncLoopControl();
reducedMotion.addEventListener('change', syncLoopControl);
wideMotion.addEventListener('change', syncLoopControl);
loopToggle.addEventListener('click', () => {
  const pause = loop.toggleAttribute('data-paused');
  loopToggle.textContent = pause ? '▶' : 'Ⅱ';
  loopToggle.setAttribute('aria-label', pause ? 'Play Zyrix ribbon' : 'Pause Zyrix ribbon');
});

const effectsObserver = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (entry.target === heroIconSlot) {
      heroIconVisible = entry.isIntersecting;
      syncHeroIcons();
    } else if (entry.target === gallery) {
      galleryVisible = entry.isIntersecting;
      syncGallery();
    } else {
      loop.toggleAttribute('data-visible', entry.isIntersecting);
    }
  }
});
effectsObserver.observe(heroIconSlot);
effectsObserver.observe(gallery);
effectsObserver.observe(loop);

if (profile) {
  profile.addEventListener('pointermove', (event) => {
    if (!canTrackPointer() || event.pointerType === 'touch') return;
    const box = profile.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const x = (event.clientX - box.left) / box.width;
    const y = (event.clientY - box.top) / box.height;
    if (!profileActive) {
      profileSpring.px.value = x * 100;
      profileSpring.py.value = y * 100;
    }
    profileSpring.px.target = x * 100;
    profileSpring.py.target = y * 100;
    profileSpring.tiltX.target = (0.5 - y) * 10;
    profileSpring.tiltY.target = (x - 0.5) * 10;
    profile.style.setProperty('transition-property', 'none');
    profileActive = true;
    ensurePointerLoop();
  }, { passive: true });
  profile.addEventListener('pointerleave', () => {
    if (!canTrackPointer()) {
      resetPointerEffects();
      return;
    }
    profileSpring.tiltX.target = 0;
    profileSpring.tiltY.target = 0;
    profileActive = true;
    ensurePointerLoop();
  });
}

function makeCarouselCurl(cards) {
  const namespace = 'http://www.w3.org/2000/svg';
  const canvas = document.createElement('canvas');
  const size = 80;
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) return [];
  const field = context.createImageData(size, size);
  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size; column++) {
      const x = 2 * column / (size - 1) - 1;
      const y = 2 * row / (size - 1) - 1;
      const offset = (row * size + column) * 4;
      field.data[offset] = 128 + 36 * x * y;
      field.data[offset + 1] = 128 + 105 * x * x * Math.cos(y * Math.PI * 0.5);
      field.data[offset + 2] = 128;
      field.data[offset + 3] = 255;
    }
  }
  context.putImageData(field, 0, 0);
  const texture = canvas.toDataURL();
  const defs = document.createElementNS(namespace, 'defs');
  document.querySelector('.symbols').append(defs);
  return cards.map((card, index) => {
    const filter = document.createElementNS(namespace, 'filter');
    filter.id = 'material-curl-' + index;
    filter.setAttribute('primitiveUnits', 'objectBoundingBox');
    filter.setAttribute('color-interpolation-filters', 'sRGB');
    const map = document.createElementNS(namespace, 'feImage');
    map.setAttribute('href', texture);
    map.setAttribute('x', '0');
    map.setAttribute('y', '0');
    map.setAttribute('width', '1');
    map.setAttribute('height', '1');
    map.setAttribute('preserveAspectRatio', 'none');
    map.setAttribute('result', 'curl');
    const warp = document.createElementNS(namespace, 'feDisplacementMap');
    warp.setAttribute('in', 'SourceGraphic');
    warp.setAttribute('in2', 'curl');
    warp.setAttribute('xChannelSelector', 'R');
    warp.setAttribute('yChannelSelector', 'G');
    warp.setAttribute('scale', '0');
    filter.append(map, warp);
    defs.append(filter);
    card.style.setProperty('--curl-filter', 'url(#' + filter.id + ')');
    return warp;
  });
}

function configureFlexCarousel() {
  const section = document.querySelector('.flex-gallery');
  const stage = section.querySelector('.flex-stage');
  const lens = section.querySelector('.flex-lens');
  const photographs = [...section.querySelectorAll('.flex-card')];
  const controls = section.querySelector('.flex-controls');
  const choices = [...controls.querySelectorAll('button')];
  let curls = [];
  const last = photographs.length - 1;
  let frame = 0;
  let currentIndex = -1;
  let span = 1;
  let spacing = 0;
  let previous = 0;

  const limit = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));

  function measure() {
    span = Math.max(1, section.offsetHeight - stage.offsetHeight);
    spacing = Math.min(lens.clientWidth * 0.36, 390);
    queue();
  }

  function paint() {
    frame = 0;
    const bounds = section.getBoundingClientRect();
    if (bounds.top >= innerHeight || bounds.bottom <= 0) return;

    const phase = limit(-bounds.top / span);
    const index = Math.round(phase * last);
    const entrance = 1 - limit(bounds.top / (innerHeight * 0.62));
    const curl = limit((phase - previous) * 65, -0.65, 0.65);
    previous = phase;

    for (const [i, card] of photographs.entries()) {
      const distance = i - phase * last;
      const side = Math.sign(distance);
      const bend = 1 - Math.exp(-Math.abs(distance) * 1.12);
      const turn = side * bend;
      const rise = (1 - entrance) * (75 + i * 20);
      const translate = turn * spacing * 1.19 + distance * spacing * 0.21;
      card.style.transform =
        `translate3d(${translate}px, ${rise + 47 * bend}px, ${-290 * bend}px) ` +
        `rotateY(${-turn * 62 + curl * bend * 6}deg) rotateZ(${turn * 13}deg) ` +
        `scale(${1.09 - bend * 0.23}, ${1.07 - bend * 0.11})`;
      card.style.opacity = String(limit((1 - bend * 0.43) * (0.36 + entrance * 0.64)));
      card.style.zIndex = String(10 - Math.round(bend * 9));
      curls[i]?.setAttribute('scale', (turn * 0.27).toFixed(3));
    }

    lens.style.setProperty('--lens-blur', String(phase < 0.9 ? 1 : 1 - (phase - 0.9) * 7.2));
    if (currentIndex !== index) {
      choices.forEach((button, i) => button.setAttribute('aria-pressed', String(index === i)));
      currentIndex = index;
    }
  }

  function queue() {
    if (!frame && !reducedMotion.matches) frame = requestAnimationFrame(paint);
  }

  function focusStudy(index, behavior) {
    const start = section.getBoundingClientRect().top + scrollY;
    scrollTo({ top: Math.round(start + span * index / last), behavior });
  }

  choices.forEach((button, index) => {
    button.addEventListener('click', (event) => focusStudy(index, event.detail ? 'smooth' : 'instant'));
  });
  controls.addEventListener('keydown', (event) => {
    const index = choices.indexOf(document.activeElement);
    const delta = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (index < 0 || !delta) return;
    event.preventDefault();
    const next = limit(index + delta, 0, last);
    choices[next].focus({ preventScroll: true });
    focusStudy(next, 'instant');
  });
  lens.addEventListener('click', (event) => {
    const card = event.target.closest('.flex-card');
    if (card && !reducedMotion.matches) focusStudy(photographs.indexOf(card), 'smooth');
  });

  function updatePreference() {
    const enabled = useCinematics();
    section.toggleAttribute('data-flex-ready', enabled);
    controls.hidden = !enabled;
    if (enabled) {
      if (!curls.length) curls = makeCarouselCurl(photographs);
      measure();
    }
    else {
      for (const card of photographs) {
        for (const property of ['transform', 'opacity', 'z-index']) card.style.removeProperty(property);
      }
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }

  addEventListener('scroll', queue, { passive: true });
  new ResizeObserver(measure).observe(stage);
  reducedMotion.addEventListener('change', updatePreference);
  wideMotion.addEventListener('change', updatePreference);
  updatePreference();
}

configureFlexCarousel();

function configurePageTravel() {
  const main = document.querySelector('main');
  const footer = document.querySelector('.footer');
  const sections = [...main.querySelectorAll(':scope > :is(.section, .studio-scene, .contact)'), footer];
  const tracks = [...main.querySelectorAll(':scope > :is(.hero-flight, .contact-runway, .flex-gallery)')];
  const spacing = sections.map(() => 0);
  let frame = 0;

  function layOutTravel() {
    frame = 0;
    const style = getComputedStyle(document.documentElement);
    const pageFactor = useCinematics() ? Number(style.getPropertyValue('--page-travel')) : 1;
    const sceneFactor = Number(style.getPropertyValue('--scene-travel'));
    const sceneExtra = tracks.reduce((sum, track) => {
      const trackStyle = getComputedStyle(track, '::after');
      if (!track.offsetHeight || trackStyle.display === 'none') return sum;
      const distance = parseFloat(trackStyle.height) || 0;
      return sum + distance * (1 - 1 / sceneFactor);
    }, 0);

    // Count the pinned tracks once. Spread the rest of the page's extra
    // scroll distance through the regular sections in proportion to their size.
    const ordinaryHeights = sections.map((section, index) => section.offsetHeight - spacing[index]);
    const ordinaryTotal = ordinaryHeights.reduce((total, height) => total + height, 0);
    const allocated = spacing.reduce((total, height) => total + height, 0);
    const originalDistance = main.offsetHeight + footer.offsetHeight - innerHeight - allocated - sceneExtra;
    const remaining = Math.max(0, Math.round(originalDistance * (pageFactor - 1) - sceneExtra));
    let edge = 0;
    ordinaryHeights.forEach((height, index) => {
      const previousEdge = Math.round(edge);
      edge += remaining * height / ordinaryTotal;
      const extra = Math.round(edge) - previousEdge;
      if (extra === spacing[index]) return;
      spacing[index] = extra;
      sections[index].style.setProperty('--section-travel', extra + 'px');
    });
  }

  function queueTravel() {
    if (!frame) frame = requestAnimationFrame(layOutTravel);
  }

  const resize = new ResizeObserver(queueTravel);
  for (const element of [main, ...sections, ...tracks]) resize.observe(element);
  addEventListener('resize', queueTravel, { passive: true });
  reducedMotion.addEventListener('change', queueTravel);
  webglMotion.addEventListener('change', queueTravel);
  layOutTravel();
}

configurePageTravel();
