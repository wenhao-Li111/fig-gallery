const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');
const OUT_FILE = path.join(DATA_DIR, 'scifig-meta.json');

async function fetchPage(page, retries = 3) {
  const url = `https://scifig.org/api/gallery?page=${page}&limit=48`;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      if (json.code !== 0 || !json.data) throw new Error('Unexpected payload');
      return json.data;
    } catch (err) {
      if (attempt === retries) throw new Error(`Page ${page} failed: ${err.message}`);
      await new Promise((r) => setTimeout(r, 700 * attempt));
    }
  }
}

async function main() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  console.log('[1/3] Fetching page 1 to get total count...');
  const first = await fetchPage(1);
  const total = first.total;
  const pageSize = first.pageSize || 48;
  const totalPages = Math.ceil(total / pageSize);
  console.log(`  Total items: ${total}, pageSize: ${pageSize}, totalPages: ${totalPages}`);

  const byId = new Map();
  for (const it of first.items) byId.set(it.id, it);

  console.log('[2/3] Fetching remaining pages (concurrency=4)...');
  const pages = Array.from({ length: totalPages - 1 }, (_, i) => i + 2);
  let done = 1;
  async function worker() {
    while (pages.length) {
      const p = pages.shift();
      const d = await fetchPage(p);
      for (const it of d.items) byId.set(it.id, it);
      done++;
      if (done % 10 === 0 || done === totalPages) {
        console.log(`  Progress: ${done}/${totalPages} pages (${byId.size} unique items)`);
      }
    }
  }
  await Promise.all([worker(), worker(), worker(), worker()]);

  const items = [...byId.values()];
  console.log(`[3/3] Saving ${items.length} items to ${OUT_FILE}...`);
  fs.writeFileSync(OUT_FILE, JSON.stringify({ fetchedAt: new Date().toISOString(), total, count: items.length, items }, null, 2), 'utf8');

  const countBy = (fn) => {
    const m = {};
    for (const it of items) {
      const vals = fn(it);
      for (const v of (Array.isArray(vals) ? vals : [vals])) {
        const k = v || '(none)';
        m[k] = (m[k] || 0) + 1;
      }
    }
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  };
  console.log('Venues:', countBy((x) => `${x.venue}-${x.year}`));
  console.log('Patterns:', countBy((x) => x.pattern));
  console.log('Topics:', countBy((x) => (x.topics && x.topics.length ? x.topics : ['(none)'])));
  console.log('Tiers:', countBy((x) => x.tier));
}

main().catch((e) => { console.error(e); process.exit(1); });
