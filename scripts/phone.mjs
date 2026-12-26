// A read-only, static preview. No account SDK, database or user data is served.
import { build } from 'esbuild';
import express from 'express';
import { existsSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = fileURLToPath(new URL('../', import.meta.url));
const catalog = JSON.parse(readFileSync(path.join(root, 'src/story/collectibles.json'), 'utf8'));
const local = Object.keys(catalog.files).every(
  (k) => catalog.samples.includes(k) || existsSync(path.join(root, 'public/assets/decor/live', k + '.png'))
);
const app = express();
const bundle = await build({
  absWorkingDir: root,
  entryPoints: ['src/phone/entry.tsx'],
  bundle: true,
  jsx: 'automatic',
  format: 'iife',
  write: false,
  outdir: 'dist-phone',
  minify: true,
  external: ['/assets/*'],
  define: { 'process.env.NODE_ENV': '"production"', __LOCAL_DECOR__: String(local) },
});
for (const output of bundle.outputFiles) {
  const bytes = output.contents,
    compressed = gzipSync(bytes);
  app.get('/' + path.basename(output.path), (req, res) => {
    res.type(path.extname(output.path)).set('Cache-Control', 'no-cache').vary('Accept-Encoding');
    if (req.acceptsEncodings('gzip')) res.set('Content-Encoding', 'gzip').send(compressed);
    else res.send(Buffer.from(bytes));
  });
}
app.disable('x-powered-by');
app.use(
  '/assets',
  express.static(path.join(root, 'public/assets'), {
    index: false,
    redirect: false,
    maxAge: '7d',
    fallthrough: false,
  })
);
app.get('*', (req, res) => {
  res
    .set('Cache-Control', 'no-store')
    .set('Referrer-Policy', 'no-referrer')
    .set(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://raw.githubusercontent.com; media-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'none'"
    )
    .type('html')
    .send(
      `<!doctype html><html lang="ms"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Rip · Pratonton</title><link rel="icon" href="data:,"><link rel="stylesheet" href="/entry.css"></head><body><div id="root"></div><script defer src="/entry.js"></script></body></html>`
    );
});
app.use((_err, _req, res, _next) => res.status(404).end());
const port = Number(process.env.PORT || 3000);
app.listen(port, '0.0.0.0', () =>
  console.log(
    'Rip preview listening on port',
    port,
    local ? 'with local decorations' : 'with remote decorations'
  )
);
