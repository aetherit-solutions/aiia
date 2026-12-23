import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const sleep = ms => new Promise(r => setTimeout(r, ms));

export async function getJSON(url, tries = 6) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(60000) });
      if (r.ok) return await r.json();
      throw new Error(`HTTP ${r.status}`);
    } catch (e) {
      if (i >= tries) throw new Error(`${url}: ${e.message}`);
      await sleep(1000 * 2 ** i);
    }
  }
}

export function* readLines(file) {
  const fd = fs.openSync(file, 'r');
  const buf = Buffer.alloc(1 << 22);
  let rest = Buffer.alloc(0), n;
  while ((n = fs.readSync(fd, buf, 0, buf.length, null)) > 0) {
    const chunk = Buffer.concat([rest, buf.subarray(0, n)]);
    let a = 0, b;
    while ((b = chunk.indexOf(10, a)) !== -1) {
      if (b > a) yield JSON.parse(chunk.toString('utf8', a, b));
      a = b + 1;
    }
    rest = Buffer.from(chunk.subarray(a));
  }
  if (rest.length) yield JSON.parse(rest.toString('utf8'));
  fs.closeSync(fd);
}
