// usage: node render.mjs <outdir> <frames: "a-b" or "1,2,3"> [step] [quality]
import { chromium } from 'playwright';
import http from 'http';
import fs from 'fs';
import path from 'path';

const [,, outdir, spec, step = '1', qual = '0.96'] = process.argv;
if (!outdir || !spec) {
  console.error('Usage: node render.mjs <outdir> <frames: "a-b" or "1,2,3"> [step] [quality]');
  process.exit(1);
}
fs.mkdirSync(outdir, { recursive: true });

let frames = [];
for (const part of spec.split(',')) {
  if (part.includes('-')) {
    const [a, b] = part.split('-').map(Number);
    for (let f = a; f <= b; f += +step) frames.push(f);
  } else {
    frames.push(+part);
  }
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm',
};

const root = process.env.WEB || path.resolve('web');
const srv = http.createServer((q, s) => {
  const p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) {
    s.writeHead(404);
    return s.end('Not found');
  }
  const ext = path.extname(p).toLowerCase();
  s.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(s);
}).listen(0);
await new Promise((r) => srv.on('listening', r));

const b = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const pg = await b.newPage({ viewport: { width: 1080, height: 1920 } });
pg.on('console', (m) => console.log('PAGE', m.text()));
pg.on('pageerror', (e) => console.log('ERR', e.message));

await pg.goto(`http://localhost:${srv.address().port}/index.html${process.env.HASH || ''}`);
await pg.waitForFunction(() => window.ready || window.err, null, { timeout: 180000 });
const pageErr = await pg.evaluate(() => window.err);
if (pageErr) {
  console.error('page error:', pageErr);
  await b.close();
  srv.close();
  process.exit(1);
}

const t0 = Date.now();
for (const f of frames) {
  if (process.env.RESUME && fs.existsSync(path.join(outdir, `f${String(f).padStart(4, '0')}.jpg`))) continue;
  const d = await pg.evaluate(
    ([frameIdx, q]) => {
      if (window.location.hash === '#nd') window.DEBUG_ND = 1;
      if (window.location.hash === '#e') window.DEBUG_E = 1;
      window.renderFrame(frameIdx);
      return document.getElementById('c').toDataURL('image/jpeg', q);
    },
    [f, +qual]
  );
  fs.writeFileSync(path.join(outdir, `f${String(f).padStart(4, '0')}.jpg`), Buffer.from(d.split(',')[1], 'base64'));
}
console.log(`done ${frames.length} frames, ${((Date.now() - t0) / Math.max(1, frames.length) / 1000).toFixed(2)} s/frame`);
await b.close();
srv.close();
