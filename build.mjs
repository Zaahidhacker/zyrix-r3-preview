import { copyFile, cp, mkdir, readFile } from 'node:fs/promises';
import './build-gear.mjs';
const root = new URL('.', import.meta.url);
const output = new URL('dist/', root);
const html = await readFile(new URL('index.html', root), 'utf8');
const artwork = Array.from(html.matchAll(/(?:^|\s)(?:src|href|data-(?:waves|cursor|flight)-src|data-img)="(public\/assets\/[^"#?]+)"/g), ([, p]) => p);
const files = new Set(['index.html','r3.css','r3.js','public/assets/runway-titanium.webp','public/assets/wordmark-steel.webp',...artwork]);
await Promise.all(Array.from(files, async (path) => {
  const target = new URL(path, output);
  await mkdir(new URL('.', target), { recursive: true });
  await copyFile(new URL(path, root), target);
}));
await cp(new URL('public/assets/fonts/', root), new URL('public/assets/fonts/', output), { recursive: true });
console.log('Static site built in dist/');
