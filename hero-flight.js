import * as THREE from 'three';
import {
  makeAssemblyScene,
  makeRunwayScene,
  makeZProfile,
} from './scroll-stages.js';

const flight = document.querySelector('.hero-flight');
const stage = flight.querySelector('.hero');
const poster = stage.querySelector('.hero-art');
const mount = stage.querySelector('.hero-gear');
const title = stage.querySelector('h1');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const mobile = matchMedia('(max-width: 730px)');
const wideMotion = matchMedia('(min-width: 731px)');
const canAnimate = () =>
  wideMotion.matches && !reducedMotion.matches && navigator.connection?.saveData !== true;
const { clamp, smoothstep } = THREE.MathUtils;

function brushedSteel() {
  const canvas = document.createElement('canvas');
  const size = 512;
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d');
  const pixels = context.createImageData(size, size);
  let seed = 121;

  function noise() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  for (let row = 0; row < size; row += 1) {
    const streak = 169 + noise() * 56;
    for (let column = 0; column < size; column += 1) {
      const offset = (row * size + column) * 4;
      const shade = streak + noise() * 18 + Math.sin(column / 31 + row) * 8;
      pixels.data.set([shade, shade, shade, 255], offset);
    }
  }

  context.putImageData(pixels, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(0.58, 0.58);
  return texture;
}

function gearShape(teeth, rootRadius, tipRadius, bore) {
  const profile = new THREE.Shape();
  const tooth = [
    [0, rootRadius],
    [0.18, rootRadius],
    [0.3, tipRadius],
    [0.67, tipRadius],
    [0.83, rootRadius],
  ];

  for (let index = 0; index < teeth; index += 1) {
    tooth.forEach(([fraction, radius], edge) => {
      const angle = ((index + fraction) * Math.PI * 2) / teeth;
      const x = radius * Math.cos(angle);
      const y = radius * Math.sin(angle);
      if (index === 0 && edge === 0) profile.moveTo(x, y);
      else profile.lineTo(x, y);
    });
  }

  profile.closePath();
  const opening = new THREE.Path();
  opening.absarc(0, 0, bore, 0, Math.PI * 2, true);
  profile.holes.push(opening);
  return profile;
}

function milledMesh(profile, depth, bevel, materials) {
  const geometry = new THREE.ExtrudeGeometry(profile, {
    depth,
    bevelSize: bevel,
    bevelThickness: bevel * 0.8,
    bevelSegments: 4,
    curveSegments: 64,
  });
  return new THREE.Mesh(geometry, materials);
}

function ring(radius, thickness, depth, material) {
  const mesh = new THREE.Mesh(
    new THREE.TorusGeometry(radius, thickness, 8, 96),
    material,
  );
  mesh.position.z = depth;
  return mesh;
}

function makeMechanism(surface) {
  const grain = surface.clone();
  grain.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.MeshPhysicalMaterial({
    color: 0x677688,
    map: grain,
    metalness: 0.89,
    roughness: 0.35,
    anisotropy: 0.68,
    bumpMap: surface,
    bumpScale: 0.039,
  });
  const edge = new THREE.MeshStandardMaterial({
    color: 0x828c9e,
    map: grain,
    metalness: 0.93,
    roughness: 0.29,
  });
  const emblem = new THREE.MeshPhysicalMaterial({
    color: 0xb0b5c1,
    map: grain,
    metalness: 0.92,
    roughness: 0.31,
    anisotropy: 0.8,
    anisotropyRotation: 0.52,
    bumpMap: surface,
    bumpScale: 0.027,
    clearcoat: 0.42,
    clearcoatRoughness: 0.21,
    iridescence: 0.15,
    iridescenceIOR: 1.32,
  });
  const black = new THREE.MeshStandardMaterial({
    color: 0x16191d,
    metalness: 0.75,
    roughness: 0.43,
  });
  const heated = new THREE.MeshStandardMaterial({
    color: 0x6f1a0a,
    metalness: 0.61,
    roughness: 0.3,
    emissive: 0xff3a0a,
    emissiveIntensity: 0.48,
  });
  const assembly = new THREE.Group();
  const crown = new THREE.Group();
  const teeth = milledMesh(gearShape(24, 1.45, 1.69, 1.09), 0.4, 0.047, [
    face,
    edge,
  ]);
  teeth.position.z = -0.22;
  crown.add(
    teeth,
    ring(1.16, 0.045, 0.2, edge),
    ring(1.27, 0.012, 0.202, black),
    ring(1.31, 0.008, 0.202, edge),
    ring(1.35, 0.009, 0.201, black),
  );
  const boltGeometry = new THREE.CylinderGeometry(0.028, 0.036, 0.025, 6);
  boltGeometry.rotateX(Math.PI / 2);
  for (let index = 0; index < 12; index += 1) {
    const angle = (index * Math.PI) / 6;
    const bolt = new THREE.Mesh(boltGeometry, index % 3 === 0 ? edge : black);
    bolt.position.set(1.4 * Math.cos(angle), 1.4 * Math.sin(angle), 0.198);
    bolt.rotation.z = angle;
    crown.add(bolt);
  }
  assembly.add(crown);

  const backing = new THREE.Mesh(
    new THREE.CylinderGeometry(1.19, 1.22, 0.19, 80),
    black,
  );
  backing.rotateX(Math.PI / 2);
  backing.position.z = -0.43;
  assembly.add(
    backing,
    ring(1.077, 0.027, -0.09, heated),
    ring(0.98, 0.055, -0.22, face),
  );

  const logo = milledMesh(makeZProfile(), 0.27, 0.048, [emblem, edge]);
  logo.position.z = -0.055;
  assembly.add(logo);

  const pinions = [
    [-1.78, 1.12, -0.49],
    [-1.65, -1.29, -0.6],
  ].map(([x, y, z]) => {
    const hub = new THREE.Group();
    hub.add(
      milledMesh(gearShape(11, 0.58, 0.76, 0.31), 0.31, 0.033, [face, edge]),
    );
    hub.add(ring(0.34, 0.044, 0.33, edge), ring(0.32, 0.026, 0.03, heated));
    const axle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.31, 0.33, 0.23, 48),
      black,
    );
    axle.rotation.x = Math.PI / 2;
    hub.add(axle, ring(0.21, 0.019, 0.118, edge));
    hub.position.set(x, y, z);
    assembly.add(hub);
    return hub;
  });

  return { assembly, crown, pinions };
}

function makeReflections(renderer) {
  const studio = new THREE.Scene();
  studio.background = new THREE.Color(0x15171c);
  const softboxes = [
    [[-3, 3.6, 2.8], 2.4, 5.8, 0xfff0e0, 4.6],
    [[1.8, 4, 3], 3.6, 0.62, 0xffffff, 3.65],
    [[4.8, -1.5, -0.65], 1.4, 4.3, 0xff4a12, 4.1],
    [[-0.8, -4.2, 0.8], 3.4, 1.3, 0xe8d9c8, 2.35],
    [[-4.6, -0.8, -1.2], 1.4, 3.1, 0xcbb9a6, 2.25],
  ];

  for (const [position, width, height, color, energy] of softboxes) {
    const panel = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(color).multiplyScalar(energy),
      }),
    );
    panel.position.set(...position);
    panel.lookAt(0, 0, 0);
    studio.add(panel);
  }

  const generator = new THREE.PMREMGenerator(renderer);
  const environment = generator.fromScene(studio, 0.055);
  studio.children.forEach((panel) => {
    panel.geometry.dispose();
    panel.material.dispose();
  });
  generator.dispose();
  return environment;
}

function makeHeroScene(scene, camera, surface) {
  camera.position.z = 8.4;
  scene.environmentIntensity = 1.03;
  const { assembly, crown, pinions } = makeMechanism(surface);
  const key = new THREE.DirectionalLight(0xfff1e2, 2.05);
  key.position.set(-3, 4, 5);
  const rim = new THREE.PointLight(0xff3c0d, 44, 12);
  rim.position.set(2.1, -0.9, 0.5);
  const ice = new THREE.PointLight(0xffd9bd, 20, 10);
  ice.position.set(-2.4, 0.75, 1.5);
  const violet = new THREE.DirectionalLight(0xd8c9b8, 0.9);
  violet.position.set(-4.4, -3, 2.2);
  scene.add(assembly, key, rim, ice, violet);

  const pose = new THREE.Vector3();
  const fov = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  let path;

  return {
    measure({ width, height, top, narrow }) {
      const heading = title.getBoundingClientRect();
      const crossing = (heading.top - top + heading.height * 0.45) / height;
      const diameter = narrow
        ? width * 0.62
        : Math.min(width * 0.43, height * 0.66);
      assembly.scale.setScalar(
        (2 * camera.position.z * fov * diameter) / (height * 3.38),
      );

      const poses = narrow
        ? [
            [1.18, 0.83, -0.5],
            [0.99, 0.71, -0.28],
            [0.83, 0.52, 0.52],
            [0.74, crossing + 0.015, 1.25],
            [0.77, crossing - 0.15, 1.45],
            [0.98, crossing - 0.34, 0.56],
            [1.58, -0.25, 0],
          ]
        : [
            [1.09, 0.81, -0.66],
            [0.91, 0.66, -0.35],
            [0.72, 0.51, 0.35],
            [0.575, crossing + 0.01, 1.22],
            [0.6, crossing - 0.16, 1.78],
            [0.93, crossing - 0.36, 0.5],
            [1.53, -0.24, 0],
          ];
      path = new THREE.CatmullRomCurve3(
        poses.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
      );
    },
    draw(progress, kick) {
      path.getPoint(progress, pose);
      const depth = pose.z - Math.abs(kick) * 0.22;
      const height = 2 * (camera.position.z - depth) * fov;
      assembly.position.set(
        (pose.x - 0.5) * height * camera.aspect,
        (0.5 - pose.y) * height,
        depth,
      );
      assembly.rotation.set(
        0.22 + 0.53 * Math.sin(progress * 3.1) + kick,
        -0.65 + 1.24 * progress - kick,
        -0.26 + 0.5 * progress + kick * 0.7,
      );
      crown.rotation.z = -progress * 8.9 - kick * 0.6;
      pinions.forEach((pinion, index) => {
        pinion.rotation.z = (-crown.rotation.z * 24) / 11 + index * 0.19;
      });
      rim.intensity = 34 + 20 * Math.sin(progress * Math.PI);
      ice.intensity = 13 + 18 * smoothstep(progress, 0.25, 0.63);
      poster.style.opacity = String(
        0.52 *
          (1 -
            smoothstep(progress, 0.035, 0.32) +
            0.22 * smoothstep(progress, 0.87, 1)),
      );
      return (
        smoothstep(progress, 0.018, 0.19) *
        (1 - smoothstep(progress, 0.81, 0.97))
      );
    },
  };
}

function startFlight() {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!context) return;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    context,
    alpha: true,
    antialias: true,
  });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  let reflections = makeReflections(renderer);
  const surface = brushedSteel();
  const middle = document.querySelector('[data-cinematic="assembly"]');
  const runway = document.querySelector('[data-cinematic="runway"]');
  const entries = [
    {
      root: flight,
      frame: stage,
      mount,
      poster,
      make: makeHeroScene,
      pinned: true,
      hero: true,
    },
    {
      root: middle,
      frame: middle,
      mount: middle.querySelector('.cinematic-canvas'),
      poster: middle.querySelector('.studio-assembly-still'),
      make: makeAssemblyScene,
    },
    {
      root: runway,
      frame: runway.querySelector('.runway-stage'),
      mount: runway.querySelector('.cinematic-canvas'),
      make: makeRunwayScene,
      pinned: true,
      runway: true,
    },
  ];

  let current;
  let scheduled = 0;
  let lastTime = 0;
  let progress = 0;
  let velocity = 0;
  let contextLost = false;
  let needsMeasure = true;

  function detach() {
    if (!current) return;
    current.mount.style.removeProperty('opacity');
    current.poster?.style.removeProperty('opacity');
    current.root.removeAttribute('data-rendering');
    current.frame.style.removeProperty('--runway-glow');
    canvas.remove();
    current = null;
  }

  function place(entry) {
    detach();
    current = entry;
    if (!current) return;
    if (!current.animation) {
      current.scene = new THREE.Scene();
      current.scene.environment = reflections.texture;
      current.camera = new THREE.PerspectiveCamera(37, 1, 0.1, 70);
      current.animation = current.make(current.scene, current.camera, surface, queue);
    }
    current.root.setAttribute('data-rendering', '');
    current.mount.append(canvas);
    needsMeasure = true;
  }

  function measure() {
    if (!current) return;
    const { width, height, top } = current.frame.getBoundingClientRect();
    if (!width || !height) return;
    const narrow = mobile.matches;
    current.camera.aspect = width / height;
    current.camera.updateProjectionMatrix();
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, narrow ? 1.35 : current.hero ? 1.85 : 1.55),
    );
    renderer.setSize(width, height, false);
    current.animation.measure({ width, height, top, narrow });
    needsMeasure = false;
  }

  function queue() {
    if (!scheduled && !contextLost && canAnimate() && !document.hidden)
      scheduled = requestAnimationFrame(paint);
  }

  function paint(time) {
    scheduled = 0;
    if (contextLost || !canAnimate() || document.hidden) return;

    const atPageEnd =
      scrollY + innerHeight >= document.documentElement.scrollHeight - 24;
    const candidates = entries.map((entry) => {
      const rect = entry.frame.getBoundingClientRect();
      const visible = Math.max(
        0,
        Math.min(rect.bottom, innerHeight) - Math.max(0, rect.top),
      );
      return {
        entry,
        rect,
        score:
          entry === current &&
          entry.runway &&
          !atPageEnd &&
          visible > innerHeight * 0.24
            ? 2
            : visible / Math.max(1, Math.min(rect.height, innerHeight)),
      };
    });
    const best = candidates.reduce((highest, item) =>
      item.score > highest.score ? item : highest,
    );
    if (!best.score) {
      detach();
      return;
    }

    const { entry, rect } = best;
    const target = entry.pinned
      ? clamp(
          -entry.root.getBoundingClientRect().top /
            Math.max(1, entry.root.offsetHeight - entry.frame.offsetHeight),
          0,
          1,
        )
      : clamp((innerHeight - rect.top) / (innerHeight + rect.height), 0, 1);

    if (entry !== current) {
      place(entry);
      progress = target;
      velocity = lastTime = 0;
    }
    if (needsMeasure) measure();

    // The damped spring follows reversals and stops when it reaches the scroll position.
    const elapsed = lastTime
      ? Math.min((time - lastTime) / 1000, 0.05)
      : 1 / 60;
    lastTime = time;
    const steps = Math.max(1, Math.ceil(elapsed * 120));
    const step = elapsed / steps;
    for (let iteration = 0; iteration < steps; iteration += 1) {
      velocity += (265 * (target - progress) - 22 * velocity) * step;
      progress += velocity * step;
    }

    const phase = clamp(progress, 0, 1);
    const opacity = current.animation.draw(
      phase,
      clamp(velocity * 0.12, -0.32, 0.32),
    );
    current.mount.style.opacity = String(opacity);
    if (current.poster && !current.hero)
      current.poster.style.opacity = String(1 - opacity);
    if (current.runway)
      current.frame.style.setProperty(
        '--runway-glow',
        smoothstep(phase, 0.79, 1) * 0.38,
      );
    if (opacity > 0) renderer.render(current.scene, current.camera);

    if (Math.abs(target - progress) > 0.00035 || Math.abs(velocity) > 0.002)
      queue();
    else lastTime = 0;
  }

  function configure() {
    const enabled = canAnimate() && !contextLost;
    flight.toggleAttribute('data-active', enabled);
    runway.toggleAttribute('data-ready', enabled);
    if (enabled) {
      needsMeasure = true;
      queue();
      return;
    }
    cancelAnimationFrame(scheduled);
    scheduled = lastTime = velocity = 0;
    detach();
  }

  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    contextLost = true;
    configure();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    reflections.dispose();
    reflections = makeReflections(renderer);
    for (const entry of entries) {
      if (entry.scene) entry.scene.environment = reflections.texture;
    }
    contextLost = false;
    configure();
  });
  addEventListener('scroll', queue, { passive: true });
  const observer = new ResizeObserver(() => {
    needsMeasure = true;
    queue();
  });
  for (const entry of entries) observer.observe(entry.frame);
  reducedMotion.addEventListener('change', configure);
  wideMotion.addEventListener('change', configure);
  navigator.connection?.addEventListener?.('change', configure);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) queue();
  });
  configure();
}

function initialize() {
  if (!canAnimate()) return;
  reducedMotion.removeEventListener('change', initialize);
  wideMotion.removeEventListener('change', initialize);
  navigator.connection?.removeEventListener?.('change', initialize);
  try {
    startFlight();
  } catch (error) {
    flight.removeAttribute('data-active');
    document.querySelector('.contact-runway')?.removeAttribute('data-ready');
    mount.replaceChildren();
    console.warn('The page is using its static artwork.', error);
  }
}

reducedMotion.addEventListener('change', initialize);
wideMotion.addEventListener('change', initialize);
navigator.connection?.addEventListener?.('change', initialize);
initialize();
