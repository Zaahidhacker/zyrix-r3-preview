import { Mesh, Program, Renderer, Triangle } from 'ogl';

const vertex = `
  attribute vec2 position;
  void main() {
    gl_Position = vec4(position, 0.0, 1.0);
  }
`;

const fragment = `
  precision mediump float;
  uniform vec2 resolution;
  uniform vec2 pointer;
  uniform float time;
  uniform float pixelRatio;

  void main() {
    vec2 uv = gl_FragCoord.xy / resolution;
    vec2 cell = gl_FragCoord.xy / (9.0 * pixelRatio);
    vec2 center = (floor(cell) + 0.5) * 9.0 * pixelRatio / resolution;
    vec2 p = center * vec2(1.35, 1.0);
    float angle = 0.3491;
    p = mat2(cos(angle), -sin(angle), sin(angle), cos(angle)) * p;
    float fold = sin(p.x * 11.0 + sin(p.y * 7.0 + time * 0.35) * 1.4 - time * 0.35);
    float silk = 0.5 + 0.5 * sin(p.y * 19.0 + fold * 2.5 + time * 0.42);
    vec2 mouse = (center - pointer) * resolution / pixelRatio;
    float touch = exp(-dot(mouse, mouse) / 8400.0);
    float radius = 0.11 + silk * 0.078 + touch * 0.068;
    float dotMask = 1.0 - smoothstep(radius - 0.025, radius + 0.051, length(fract(cell) - 0.5));
    float edge = 1.0 - smoothstep(0.0, 0.73, length((uv - vec2(0.31, 0.49)) * vec2(1.02, 1.42)));
    float ember = smoothstep(0.26, 0.88, fold * 0.42 + silk * 0.58);
    vec3 cool = vec3(0.49, 0.45, 0.55);
    vec3 hot = vec3(1.0, 0.32, 0.17);
    gl_FragColor = vec4(mix(cool, hot, ember), dotMask * edge * (0.32 + silk * 0.35 + touch * 0.17));
  }
`;

const surface = document.querySelector('.hero-waves');
const preference = matchMedia('(prefers-reduced-motion: reduce)');
const pointerInput = matchMedia('(pointer: fine) and (hover: hover)');
const wideMotion = matchMedia('(min-width: 731px)');
let draw;
let stop = () => {};
let visible = false;

function createWaves() {
  const canvas = document.createElement('canvas');
  const attributes = { alpha: true, antialias: false, depth: false, powerPreference: 'low-power' };
  const gl2 = canvas.getContext('webgl2', attributes);
  if (!gl2 && !canvas.getContext('webgl', attributes)) return null;
  const renderer = new Renderer({
    ...attributes,
    canvas,
    webgl: gl2 ? 2 : 1,
    dpr: Math.min(devicePixelRatio || 1, 1.25),
  });
  const { gl } = renderer;
  gl.clearColor(0, 0, 0, 0);
  const uniforms = {
    resolution: { value: [1, 1] },
    pointer: { value: [-1, -1] },
    time: { value: 0 },
    pixelRatio: { value: renderer.dpr },
  };
  const program = new Program(gl, { vertex, fragment, uniforms, transparent: true, depthTest: false, depthWrite: false });
  const mesh = new Mesh(gl, { geometry: new Triangle(gl), program });
  const resize = () => {
    renderer.setSize(Math.max(1, surface.clientWidth), Math.max(1, surface.clientHeight));
    uniforms.resolution.value = [gl.drawingBufferWidth, gl.drawingBufferHeight];
  };
  resize();
  const sizeObserver = new ResizeObserver(resize);
  sizeObserver.observe(surface);
  const hero = surface.closest('.hero');
  const move = (event) => {
    if (!pointerInput.matches) return;
    const bounds = surface.getBoundingClientRect();
    uniforms.pointer.value = [
      (event.clientX - bounds.left) / bounds.width,
      1 - (event.clientY - bounds.top) / bounds.height,
    ];
  };
  const leave = () => { uniforms.pointer.value = [-1, -1]; };
  hero.addEventListener('pointermove', move, { passive: true });
  hero.addEventListener('pointerleave', leave);
  gl.canvas.addEventListener('webglcontextlost', () => {
    stop();
    draw = null;
    delete surface.dataset.live;
    sizeObserver.disconnect();
    hero.removeEventListener('pointermove', move);
    hero.removeEventListener('pointerleave', leave);
    gl.canvas.remove();
  }, { once: true });
  return {
    canvas,
    paint(elapsed) {
      uniforms.time.value += elapsed;
      renderer.render({ scene: mesh });
    },
  };
}

function sync() {
  stop();
  if (
    !visible ||
    preference.matches ||
    !wideMotion.matches ||
    navigator.connection?.saveData === true ||
    document.hidden
  ) {
    delete surface.dataset.live;
    draw?.canvas.remove();
    return;
  }
  if (draw === null) return;
  if (!draw) {
    try { draw = createWaves(); }
    catch { draw = null; }
  }
  if (!draw) return;
  if (!draw.canvas.isConnected) surface.append(draw.canvas);
  surface.dataset.live = '';
  let frame;
  let last = 0;
  function paint(now) {
    // Thirty frames per second is sufficient for the slow silk field.
    if (!last || now - last >= 32) {
      draw.paint(last ? Math.min((now - last) / 1000, 0.08) : 0);
      last = now;
    }
    frame = requestAnimationFrame(paint);
  }
  frame = requestAnimationFrame(paint);
  stop = () => cancelAnimationFrame(frame);
}

if (surface) {
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  observer.observe(surface);
  document.addEventListener('visibilitychange', sync);
  preference.addEventListener('change', sync);
  wideMotion.addEventListener('change', sync);
  navigator.connection?.addEventListener?.('change', sync);
}
