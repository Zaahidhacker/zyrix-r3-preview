import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = new URL('.', import.meta.url);
const license = await readFile(
  new URL('node_modules/three/LICENSE', root),
  'utf8',
);

await build({
  entryPoints: [fileURLToPath(new URL('hero-flight.js', root))],
  outfile: fileURLToPath(new URL('public/assets/hero-flight.js', root)),
  bundle: true,
  format: 'iife',
  target: 'es2020',
  minify: true,
  banner: { js: `/*! Three.js\n${license.trim()}\n*/` },
});

await build({
  entryPoints: [fileURLToPath(new URL('zyrix-waves.js', root))],
  outfile: fileURLToPath(new URL('public/assets/zyrix-waves.js', root)),
  bundle: true,
  format: 'iife',
  target: 'es2020',
  minify: true,
  legalComments: 'inline',
});
