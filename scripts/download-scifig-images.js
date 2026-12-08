const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const META_FILE = path.join(ROOT, 'data', 'scifig-meta.json');
const OUT_DIR = path.join(ROOT, 'images', 'scifig');
const CONCURRENCY = 16;

function safeFileName(id) {
  return id.replace(/[\\/:*?"<>|]/g, '_') + '.webp';
}

async function downloadOne(item, retries = 3) {
  const filename = safeFileName(item.id);
  const dest = path.join(OUT_DIR, filename);
  if (fs.existsSync(dest) && fs.statSync(dest).size > 512) {
    return { status: 'skip', bytes: fs.statSync(dest).size };
  }
  const urls = [
    `https://r2.scifig.org/gallery/large/${encodeURIComponent(item.id)}.webp`,
    `https://r2.scifig.org/gallery/thumb/${encodeURIComponent(item.id)}.webp`,
  ];
  for (const url of urls) {
    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        const res = await fetch(url, {
          headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
          signal: AbortSignal.timeout(20000),
        });
        if (res.status === 404) break;
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const buf = Buffer.from(await res.arrayBuffer());
        if (buf.length < 256) throw new Error('Too small');
        const tmp = dest + '.tmp';
        fs.writeFileSync(tmp, buf);
        fs.renameSync(tmp, dest);
        return { status: 'ok', bytes: buf.length, variant: url.includes('/large/') ? 'large' : 'thumb' };
      } catch (err) {
        if (attempt < retries) await new Promise((r) => setTimeout(r, 500 * attempt));
      }
    }
  }
  return { status: 'fail', bytes: 0, id: item.id };
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const meta = JSON.parse(fs.readFileSync(META_FILE, 'utf8'));
  const queue = [...meta.items];
  const total = queue.length;
  console.log(`Starting download of ${total} SciFig figures (concurrency=${CONCURRENCY})...`);

  let done = 0, ok = 0, skip = 0, fail = 0, totalBytes = 0;
  const failedIds = [];
  const t0 = Date.now();

  async function worker() {
    while (queue.length) {
      const item = queue.shift();
      const res = await downloadOne(item);
      done++;
      totalBytes += res.bytes;
      if (res.status === 'ok') ok++;
      else if (res.status === 'skip') skip++;
      else { fail++; failedIds.push(item.id); }

      if (done % 100 === 0 || done === total) {
        const elapsed = Math.max(0.1, (Date.now() - t0) / 1000);
        const mb = (totalBytes / 1048576).toFixed(1);
        const pct = ((done / total) * 100).toFixed(1);
        console.log(`[Progress] ${done}/${total} (${pct}%) | ok=${ok} skip=${skip} fail=${fail} | ${mb} MB | ${(totalBytes / 1048576 / elapsed).toFixed(2)} MB/s`);
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
  console.log(`Finished! ok=${ok}, skip=${skip}, fail=${fail}, total=${(totalBytes / 1048576).toFixed(1)} MB`);
  if (failedIds.length) {
    console.warn('Failed IDs:', failedIds.slice(0, 30));
    fs.writeFileSync(path.join(ROOT, 'data', 'scifig-failed.json'), JSON.stringify(failedIds, null, 2));
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
