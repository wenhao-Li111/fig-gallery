const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');
const TMP_DIR = path.join(ROOT, '.tmp_import');
const CONCURRENCY = 16;

const BIO_MED_RE = /\b(medical|biomedical|clinical|pathology|radiology|cancer|tumor|tumour|carcinoma|protein|peptide|drug\s+discovery|molecular|molecule|genome|genomic|dna|rna|mrna|single[\s-]cell|histology|histopatholog|mri|ct\s+scan|x[\s-]ray|ultrasound|ecg|ekg|eeg|fmri|surgical|surgery|endoscop|ophthalmolog|retinal|dermatolog|skin\s+disease|lesion|organ\s+seg|patient|hospital|diagnosis|diagnostic|disease|epidemic|virus|covid|antibody|enzyme|metabolism|neuroscience|cortex|neuron|brain\s+disorder|brain\s+network|alzheimer|parkinson|chest\s+x|mammogram|cell\s+type|pharma|therapeutic|docking|ligand|cryo[\s-]em|microscopy)\b/i;

function normTitle(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}
function titleWords(s) {
  return new Set(normTitle(s).split(' ').filter((w) => w.length > 2));
}
function jaccard(a, b) {
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  return inter / (a.size + b.size - inter || 1);
}

async function fetchJson(url, outFile) {
  console.log(`  Fetching ${url}...`);
  const res = await fetch(url, { headers: { 'User-Agent': 'antigravity-fetcher' }, signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const text = await res.text();
  fs.writeFileSync(outFile, text, 'utf8');
  return JSON.parse(text);
}

async function downloadPool(tasks, label) {
  const queue = [...tasks];
  const total = queue.length;
  let done = 0, ok = 0, skip = 0, fail = 0, bytes = 0;
  const failed = [];
  const t0 = Date.now();
  async function worker() {
    while (queue.length) {
      const t = queue.shift();
      if (fs.existsSync(t.dest) && fs.statSync(t.dest).size > 256) {
        done++; skip++; bytes += fs.statSync(t.dest).size;
      } else {
        let saved = false;
        for (const u of t.urls) {
          for (let a = 1; a <= 3; a++) {
            try {
              const res = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(20000) });
              if (res.status === 404) break;
              if (!res.ok) throw new Error(`HTTP ${res.status}`);
              const buf = Buffer.from(await res.arrayBuffer());
              if (buf.length < 200) throw new Error('Too small');
              fs.mkdirSync(path.dirname(t.dest), { recursive: true });
              fs.writeFileSync(t.dest + '.tmp', buf);
              fs.renameSync(t.dest + '.tmp', t.dest);
              bytes += buf.length; ok++; saved = true; break;
            } catch (_) {
              if (a < 3) await new Promise((r) => setTimeout(r, 400 * a));
            }
          }
          if (saved) break;
        }
        if (!saved) { fail++; failed.push(t.id); }
        done++;
      }
      if (done % 100 === 0 || done === total) {
        const sec = Math.max(0.1, (Date.now() - t0) / 1000);
        console.log(`  [${label}] ${done}/${total} (${((done / total) * 100).toFixed(1)}%) | ok=${ok} skip=${skip} fail=${fail} | ${(bytes / 1048576).toFixed(1)} MB (${(bytes / 1048576 / sec).toFixed(2)} MB/s)`);
      }
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
  return { ok, skip, fail, failed, mb: (bytes / 1048576).toFixed(1) };
}

function copyIfNeeded(src, dest) {
  if (!fs.existsSync(src)) return false;
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  if (!fs.existsSync(dest)) fs.copyFileSync(src, dest);
  return true;
}

function runGit(args, cwd) {
  execFileSync('git', args, { cwd, stdio: 'inherit', timeout: 300000 });
}

async function main() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(TMP_DIR, { recursive: true });

  // Load existing AFG + SciFig titles for exact + fuzzy deduplication
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'data.js'), 'utf8'), ctx);
  const existing = ctx.window.GALLERY_DATA.papers.map((p) => ({
    norm: normTitle(p.title),
    words: titleWords(p.title),
  }));
  const existingSet = new Set(existing.map((e) => e.norm));

  // === 1. Top-Conf Figure Gallery (net-new pure engineering only) ===
  console.log('\n[1/3] Processing Top-Conf Figure Gallery...');
  const tcJson = await fetchJson(
    'https://raw.githubusercontent.com/qwdwqfwq/topconf-paper-figure-gallery/main/data/figures.json',
    path.join(DATA_DIR, 'topconf-meta.json')
  );
  const tcItems = Array.isArray(tcJson) ? tcJson : (tcJson.figures || tcJson.items || []);
  const tcNetNew = [];
  let dupSkip = 0, bioSkip = 0;
  for (const it of tcItems) {
    const nt = normTitle(it.title);
    if (BIO_MED_RE.test(it.title || '')) { bioSkip++; continue; }
    if (existingSet.has(nt)) { dupSkip++; continue; }
    const w = titleWords(it.title);
    if (existing.some((e) => jaccard(e.words, w) >= 0.72)) { dupSkip++; continue; }
    existingSet.add(nt);
    existing.push({ norm: nt, words: w });
    tcNetNew.push(it);
  }
  console.log(`  Top-Conf total=${tcItems.length}, dedupSkipped=${dupSkip}, bioMedSkipped=${bioSkip}, NET NEW=${tcNetNew.length}`);
  const tcTasks = tcNetNew.map((it) => {
    const imgRel = String(it.image || '').replace(/^\.\//, '');
    const ext = path.extname(imgRel) || '.jpg';
    const safeName = `${it.id.replace(/[\\/:*?"<>|]/g, '_')}${ext}`;
    const encoded = imgRel.split('/').map(encodeURIComponent).join('/');
    return {
      id: it.id,
      dest: path.join(ROOT, 'images', 'topconf', safeName),
      urls: [
        `https://raw.githubusercontent.com/qwdwqfwq/topconf-paper-figure-gallery/main/${encoded}`,
        `https://cdn.jsdelivr.net/gh/qwdwqfwq/topconf-paper-figure-gallery@main/${encoded}`,
      ],
    };
  });
  const tcRes = await downloadPool(tcTasks, 'TopConf');
  console.log(`  Top-Conf done: ok=${tcRes.ok}, skip=${tcRes.skip}, fail=${tcRes.fail}, size=${tcRes.mb} MB`);

  // === 2. SysFigure Atlas (sparse clone for figures + index.json) ===
  console.log('\n[2/3] Cloning SysFigure Atlas (sparse: data/index.json + assets/figures)...');
  const sysDir = path.join(TMP_DIR, 'sysfigure');
  if (fs.existsSync(sysDir)) fs.rmSync(sysDir, { recursive: true, force: true });
  runGit(['clone', '--depth', '1', '--filter=blob:none', '--sparse', 'https://github.com/cookiesheep/sysfigure-atlas.git', sysDir], ROOT);
  runGit(['sparse-checkout', 'set', 'data', 'assets/figures', 'assets/thumbs'], sysDir);
  fs.copyFileSync(path.join(sysDir, 'data', 'index.json'), path.join(DATA_DIR, 'sysfigure-meta.json'));
  const sysIndex = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'sysfigure-meta.json'), 'utf8'));
  let sysCopied = 0, sysMissing = 0;
  for (const fig of sysIndex.figures) {
    const srcPrimary = path.join(sysDir, fig.image || '');
    const srcThumb = path.join(sysDir, fig.thumb || '');
    const chosen = fs.existsSync(srcPrimary) ? srcPrimary : (fs.existsSync(srcThumb) ? srcThumb : null);
    if (chosen) {
      const destName = path.basename(chosen);
      copyIfNeeded(chosen, path.join(ROOT, 'images', 'sysfigure', destName));
      sysCopied++;
    } else {
      sysMissing++;
    }
  }
  console.log(`  SysFigure copied=${sysCopied}, missing=${sysMissing}`);
  fs.rmSync(sysDir, { recursive: true, force: true });

  // === 3. Paper Chart Gallery (shallow clone) ===
  console.log('\n[3/3] Cloning Paper Chart Gallery (--depth 1)...');
  const chDir = path.join(TMP_DIR, 'charts');
  if (fs.existsSync(chDir)) fs.rmSync(chDir, { recursive: true, force: true });
  runGit(['clone', '--depth', '1', 'https://github.com/yilingqinghan/paper-chart-gallery.git', chDir], ROOT);
  fs.copyFileSync(path.join(chDir, 'images.json'), path.join(DATA_DIR, 'charts-meta.json'));
  const chList = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'charts-meta.json'), 'utf8'));
  let chCopied = 0, chMissing = 0;
  for (const item of chList) {
    const src = path.join(chDir, item.file);
    const dest = path.join(ROOT, 'images', 'charts', item.file);
    if (copyIfNeeded(src, dest)) chCopied++;
    else chMissing++;
  }
  console.log(`  Chart Gallery copied=${chCopied}, missing=${chMissing}`);
  fs.rmSync(TMP_DIR, { recursive: true, force: true });
  console.log('\nALL 3 ENGINEERING GALLERIES DOWNLOADED SUCCESSFULLY!');
}

main().catch((e) => { console.error(e); process.exit(1); });
