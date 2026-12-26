// Optional local mirror for deployments with no external image requests.
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile, rename } from 'node:fs/promises';
const { origin, files, samples } = JSON.parse(
  await readFile(new URL('../src/story/collectibles.json', import.meta.url))
);
const root = new URL('../public/assets/decor/', import.meta.url);
await mkdir(new URL('live/', root), { recursive: true });
const entries = Object.entries(files);
let failed = 0;
async function download([id, [path, hash]]) {
  const file = new URL((samples.includes(id) ? 'sample/' : 'live/') + id + '.png', root);
  function valid(data) {
    return (
      createHash('sha1')
        .update('blob ' + data.length + '\0')
        .update(data)
        .digest('hex') === hash
    );
  }
  try {
    if (valid(await readFile(file))) return;
  } catch (e) {
    if (e.code !== 'ENOENT') throw e;
  }
  if (process.argv.includes('--check')) throw new Error('missing or mismatched file');
  const url = origin + path.split('/').map(encodeURIComponent).join('/');
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(45000) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const data = Buffer.from(await r.arrayBuffer());
      if (!valid(data)) throw new Error('file does not match pinned Git object');
      await writeFile(new URL(file.href + '.part'), data);
      await rename(new URL(file.href + '.part'), file);
      return;
    } catch (e) {
      if (attempt === 3) throw e;
      await new Promise((resolve) => setTimeout(resolve, attempt * 1500));
    }
  }
}
async function worker() {
  while (entries.length) {
    const item = entries.pop();
    try {
      await download(item);
    } catch (e) {
      console.error(item[0], e.message);
      failed++;
    }
  }
}
await Promise.all(Array.from({ length: 4 }, worker));
console.log(Object.keys(files).length - failed, 'animated files verified,', failed, 'failed');
if (failed) process.exitCode = 1;
