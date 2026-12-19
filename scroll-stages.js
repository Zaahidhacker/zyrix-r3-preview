import * as THREE from 'three';
const titaniumUrl = 'public/assets/runway-titanium.webp';
const steelUrl = 'public/assets/wordmark-steel.webp';

const { lerp, smoothstep } = THREE.MathUtils;

export function makeZProfile() {
  return trace(new THREE.Shape(), [
    [-0.72, 0.7],
    [0.7, 0.7],
    [0.7, 0.43],
    [-0.28, -0.41],
    [0.73, -0.41],
    [0.73, -0.69],
    [-0.73, -0.69],
    [-0.73, -0.43],
    [0.26, 0.42],
    [-0.72, 0.42],
  ]);
}

function trace(profile, corners) {
  corners.forEach(([x, y], index) => {
    if (index === 0) profile.moveTo(x, y);
    else profile.lineTo(x, y);
  });
  profile.closePath();
  return profile;
}

function photoTexture(url, refresh) {
  const texture = new THREE.TextureLoader().load(url, refresh);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function makeWordmark(surface, refresh) {
  const counter = trace(new THREE.Path(), [
    [-0.36, 0.43], [-0.36, 0.12], [0.16, 0.12], [0.3, 0.19],
    [0.3, 0.36], [0.17, 0.43],
  ]);
  const shapes = [
    makeZProfile(),
    trace(new THREE.Shape(), [[-0.74, 0.7], [-0.32, 0.7], [0, 0.22], [0.34, 0.7], [0.74, 0.7], [0.19, -0.12], [0.19, -0.69], [-0.19, -0.69], [-0.19, -0.12]]),
    trace(new THREE.Shape(), [[-0.72, 0.7], [0.24, 0.7], [0.57, 0.55], [0.68, 0.36], [0.68, 0.16], [0.53, -0.06], [0.35, -0.16], [0.76, -0.69], [0.27, -0.69], [-0.1, -0.18], [-0.36, -0.18], [-0.36, -0.69], [-0.72, -0.69]]),
    trace(new THREE.Shape(), [[-0.18, 0.7], [0.18, 0.7], [0.18, -0.69], [-0.18, -0.69]]),
    trace(new THREE.Shape(), [[-0.74, 0.7], [-0.31, 0.7], [0, 0.25], [0.32, 0.7], [0.74, 0.7], [0.22, 0], [0.75, -0.69], [0.31, -0.69], [0, -0.23], [-0.31, -0.69], [-0.74, -0.69], [-0.23, 0]]),
  ];
  shapes[2].holes.push(counter);
  const grain = photoTexture(steelUrl, refresh);
  const face = new THREE.MeshPhysicalMaterial({
    color: 0xd2cac1,
    map: grain,
    emissiveMap: grain,
    emissive: 0x6e655e,
    emissiveIntensity: 0.45,
    metalness: 0.78,
    roughness: 0.29,
    anisotropy: 0.88,
    anisotropyRotation: Math.PI * 0.5,
    clearcoat: 0.33,
    clearcoatRoughness: 0.27,
    bumpMap: surface,
    bumpScale: 0.022,
  });
  const wall = new THREE.MeshPhysicalMaterial({
    color: 0x655144,
    metalness: 0.9,
    roughness: 0.26,
    bumpMap: surface,
    bumpScale: 0.012,
  });
  const word = new THREE.Group();
  const centers = [-2.86, -1.18, 0.5, 1.68, 2.82];
  const letters = shapes.map((shape, index) => {
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: 0.35,
      bevelSize: 0.036,
      bevelThickness: 0.033,
      bevelSegments: 4,
    });
    const uv = geometry.attributes.uv;
    const positions = geometry.attributes.position;
    for (const group of geometry.groups) {
      if (group.materialIndex !== 0) continue;
      for (let vertex = group.start; vertex < group.start + group.count; vertex++) {
        uv.setXY(vertex, (positions.getX(vertex) + 0.8) / 1.6, (positions.getY(vertex) + 0.75) / 1.5);
      }
    }
    geometry.translate(0, 0, -0.175);
    const letter = new THREE.Mesh(geometry, [face, wall]);
    letter.position.x = centers[index];
    word.add(letter);
    return letter;
  });
  return { word, letters, centers };
}

function softShadows() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(32, 32, 2, 32, 32, 32);
  gradient.addColorStop(0, '#22160feb');
  gradient.addColorStop(0.5, '#22160f68');
  gradient.addColorStop(1, '#22160f00');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const geometry = new THREE.PlaneGeometry(1, 1);
  return () => {
    const shadow = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
      map, transparent: true, depthWrite: false, toneMapped: false,
    }));
    shadow.rotation.x = -Math.PI / 2;
    return shadow;
  };
}

function stamp(surface, depth = 0.3) {
  const face = new THREE.MeshPhysicalMaterial({
    color: 0xcac0b2,
    roughness: 0.28,
    metalness: 0.88,
    anisotropy: 0.65,
    bumpMap: surface,
    bumpScale: 0.023,
    clearcoat: 0.45,
    clearcoatRoughness: 0.22,
    iridescence: 0.13,
    iridescenceIOR: 1.32,
  });
  const wall = new THREE.MeshStandardMaterial({
    color: 0x4a4038,
    roughness: 0.28,
    metalness: 0.81,
  });
  const geometry = new THREE.ExtrudeGeometry(makeZProfile(), {
    depth,
    bevelSize: 0.05,
    bevelThickness: 0.045,
    bevelSegments: 4,
    steps: 1,
  });
  geometry.translate(0, 0, -depth / 2);
  return new THREE.Mesh(geometry, [face, wall]);
}

function theater(scene, intensity = 1) {
  scene.environmentIntensity = intensity;
  const silver = new THREE.DirectionalLight(0xfff1e2, 2.35);
  silver.position.set(-3, 6, 5);
  const cyan = new THREE.PointLight(0xffd9bd, 30, 18);
  cyan.position.set(-3.9, 1.4, 2.5);
  const amber = new THREE.PointLight(0xff501a, 58, 18);
  amber.position.set(3.6, -1.1, 1.65);
  scene.add(silver, cyan, amber);
  return { cyan, amber };
}

export function makeAssemblyScene(scene, camera, surface) {
  const layers = new THREE.Group();
  const colors = [0x9a938a, 0xb85c38, 0xd8d0c2];
  const segments = colors.map((color) => {
    const plate = stamp(surface, 0.14);
    plate.material[0].color.set(color);
    layers.add(plate);
    return plate;
  });
  const rail = new THREE.Mesh(
    new THREE.TorusGeometry(1.34, 0.014, 8, 144),
    new THREE.MeshStandardMaterial({
      color: 0x6b5a4c,
      emissive: 0x7a2a12,
      emissiveIntensity: 0.6,
      metalness: 0.52,
      roughness: 0.39,
    }),
  );
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(1.24, 1.4, 0.12, 96),
    new THREE.MeshStandardMaterial({
      color: 0x2e2b28,
      metalness: 0.76,
      roughness: 0.42,
      bumpMap: surface,
      bumpScale: 0.016,
    }),
  );
  base.rotation.x = Math.PI / 2;
  base.position.z = -0.39;
  scene.add(base, rail, layers);
  theater(scene, 1.08);

  return {
    measure({ narrow }) {
      camera.position.set(0, 0, narrow ? 6.2 : 5.9);
      camera.lookAt(0, 0, 0);
    },
    draw(progress, kick) {
      const spread = Math.sin(Math.PI * progress) ** 1.65;
      const roll = -0.3 + progress * 0.65;
      layers.rotation.set(
        0.26 - spread * 0.3,
        -0.74 + progress * 1.49 + kick * 0.35,
        roll,
      );
      segments.forEach((plate, index) => {
        const delta = index - 1;
        plate.position.set(
          delta * spread * 0.82,
          delta * spread * 0.17,
          delta * (0.16 + spread * 0.6),
        );
        plate.rotation.z = delta * spread * 0.24;
      });
      base.rotation.set(Math.PI / 2 + layers.rotation.x, layers.rotation.y, 0);
      rail.rotation.set(0.12 + progress * 0.5, -0.31 + progress * 0.66, roll);
      rail.scale.setScalar(1 + 0.23 * spread);
      return 1;
    },
  };
}

export function makeRunwayScene(scene, camera, surface, refresh) {
  const titanium = photoTexture(titaniumUrl, refresh);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(16.8, 1),
    new THREE.MeshBasicMaterial({
      map: titanium,
      color: 0xf7f1e9,
      toneMapped: false,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.57;

  const flank = new THREE.Mesh(
    new THREE.BoxGeometry(16.8, 0.3, 1),
    new THREE.MeshStandardMaterial({
      color: 0x252427,
      metalness: 0.84,
      roughness: 0.32,
      bumpMap: surface,
      bumpScale: 0.027,
    }),
  );
  flank.position.y = -0.727;

  const nose = new THREE.Mesh(
    new THREE.BoxGeometry(16.83, 0.031, 0.085),
    new THREE.MeshStandardMaterial({ color: 0xc5b5aa, metalness: 0.76, roughness: 0.25 }),
  );
  nose.position.y = -0.575;

  const { word, letters, centers } = makeWordmark(surface, refresh);
  const makeShadow = softShadows();
  const shadows = letters.map(makeShadow);
  const { amber, cyan } = theater(scene, 0.92);
  amber.color.setHex(0xff6a23);
  amber.position.set(2.8, 2.6, -12.2);
  cyan.color.setHex(0xffe6d2);
  cyan.position.set(-6, 3, -11);
  cyan.intensity = 27;

  const key = new THREE.DirectionalLight(0xfff4e6, 2.15);
  key.position.set(-2.7, 5, 4);
  scene.add(key, flank, floor, nose, word, ...shadows);
  let aspect = 1;
  let narrow = false;

  return {
    measure(size) {
      aspect = size.width / size.height;
      narrow = size.narrow;
      const deckWidth = Math.min(1.12, Math.max(0.21, aspect / 1.6));
      floor.scale.x = flank.scale.x = nose.scale.x = deckWidth;
    },
    draw(progress, kick) {
      const extend = smoothstep(progress, 0.015, 0.69);
      const front = 9;
      const back = lerp(-2.6, -24, extend);
      floor.position.z = flank.position.z = (front + back) / 2;
      floor.scale.y = flank.scale.z = front - back;
      nose.position.z = back;

      const arrival = smoothstep(progress, 0.36, 0.9);
      const letterScale = Math.min(1.05, Math.max(0.37, aspect * 1.02));
      word.visible = arrival > 0.003;
      word.scale.setScalar(letterScale);
      word.position.set(0, -0.56 + letterScale * 0.72, -16.3);
      word.rotation.y = lerp(-0.35, -0.13, arrival) + kick * 0.04;
      letters.forEach((letter, index) => {
        const rise = smoothstep(progress, 0.37 + index * 0.039, 0.66 + index * 0.039);
        letter.position.set(centers[index], lerp(-2.05, 0, rise), lerp(-0.7, 0, rise));
        letter.rotation.set(lerp(-0.98, 0, rise), lerp(-0.25, 0, rise), 0);
        const shadow = shadows[index];
        const localX = centers[index] * letterScale;
        shadow.position.set(
          localX * Math.cos(word.rotation.y) - 0.12,
          -0.566,
          -16.07 - localX * Math.sin(word.rotation.y),
        );
        shadow.scale.set(letterScale * 2.05, 1.75, 1);
        shadow.material.opacity = smoothstep(rise, 0.34, 1) * 0.94;
      });

      camera.position.set(
        lerp(narrow ? -0.36 : -0.85, 0.14, progress),
        lerp(narrow ? 3.45 : 3.25, narrow ? 1.38 : 1.62, progress),
        lerp(7.7, narrow ? -4.85 : -8.0, progress),
      );
      camera.lookAt(0, lerp(-1.05, 0.12, arrival), lerp(-3.8, -16.4, extend));
      return 1;
    },
  };
}

export function makeSealScene(scene, camera, surface, refresh) {
  const { word } = makeWordmark(surface, refresh);
  const shadow = softShadows()();
  const { amber, cyan } = theater(scene, 0.86);
  amber.color.setHex(0xff7f2d);
  amber.intensity = 66;
  cyan.color.setHex(0xffecd7);
  cyan.intensity = 18;
  const key = new THREE.DirectionalLight(0xfff0da, 1.4);
  key.position.set(-3, 5, 2);
  shadow.material.opacity = 0.58;
  scene.add(key, shadow, word);

  return {
    measure({ width, height, narrow }) {
      camera.position.set(0, 0.67, narrow ? 7.9 : 8.8);
      camera.lookAt(0, 0, 0);
      word.scale.setScalar(Math.min(narrow ? 1.07 : 1.22, width / height * 0.73));
      shadow.scale.set(8.5 * word.scale.x, 3.8 * word.scale.x, 1);
    },
    draw(progress, kick) {
      const reveal = smoothstep(progress, 0.03, 0.51);
      word.position.set(lerp(0.16, 0, reveal), lerp(-0.18, 0.04, reveal), 0.12 * reveal);
      word.rotation.set(lerp(-0.16, 0.06, reveal), lerp(-0.31, 0.22, reveal) - kick * 0.34, -0.025);
      shadow.position.set(word.position.x + 0.35, word.position.y - word.scale.y * 0.73, -0.35);
      return 1;
    },
  };
}
