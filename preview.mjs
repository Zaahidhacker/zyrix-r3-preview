import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';

const port = Number(process.env.ZYRIX_PORT || 4173);
const mimeTypes = {
  html: 'text/html; charset=utf-8',
  css: 'text/css; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  svg: 'image/svg+xml',
  webp: 'image/webp',
  png: 'image/png',
  ttf: 'font/ttf',
  woff2: 'font/woff2',
};

createServer(async (request, response) => {
  const pathname = new URL(request.url, 'http://localhost').pathname;
  const filename = pathname === '/' ? 'index.html' : pathname.slice(1);
  const isSiteFile =
    /^(index\.html|r3\.css|r3\.js|public\/assets\/(?:(?:fonts|motion|vendor)\/)?[\w.-]+)$/.test(
      filename,
    );
  const mimeType = mimeTypes[filename.split('.').at(-1)];
  if (!isSiteFile || !mimeType) {
    response.writeHead(404).end();
    return;
  }

  const file = new URL(filename, import.meta.url);
  const metadata = await stat(file).catch(() => null);
  if (!metadata?.isFile()) {
    response.writeHead(404).end();
    return;
  }
  response.writeHead(200, {
    'Content-Type': mimeType,
    'Content-Length': metadata.size,
  });
  if (request.method === 'HEAD') response.end();
  else createReadStream(file).pipe(response);
}).listen(port, '127.0.0.1', () => {
  console.log(`Zyrix preview · http://127.0.0.1:${port}`);
});
