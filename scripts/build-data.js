const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const README_PATH = path.join(ROOT, 'README.md');
const DATA_DIR = path.join(ROOT, 'data');
const IMAGES_DIR = path.join(ROOT, 'images');
const OUTPUT_PATH = path.join(ROOT, 'data.js');

const RAW_AFG = 'https://raw.githubusercontent.com/291618472/awesome-framework-gallery/main/';
const RAW_TOPCONF = 'https://raw.githubusercontent.com/qwdwqfwq/topconf-paper-figure-gallery/main/';
const RAW_SYSFIG = 'https://raw.githubusercontent.com/cookiesheep/sysfigure-atlas/main/';
const RAW_CHARTS = 'https://raw.githubusercontent.com/yilingqinghan/paper-chart-gallery/main/';

const CATEGORY_DEFS = [
  { id: 'Survey', label: '综述论文', group: 'domain', icon: null },
  { id: 'Systems', label: '计算机系统', group: 'domain', icon: null },
  { id: 'LLM', label: 'LLM', group: 'domain', icon: null },
  { id: 'Multimodal', label: 'Multimodal', group: 'domain', icon: null },
  { id: 'Diffusion', label: 'Diffusion', group: 'domain', icon: 'images/icon/diffusion.png' },
  { id: 'Agent', label: 'Agent', group: 'domain', icon: 'images/icon/Agent.png' },
  { id: '3DGS', label: '3DGS', group: 'domain', icon: 'images/icon/GS.png' },
  { id: 'NeRF', label: 'NeRF', group: 'domain', icon: 'images/icon/NeRF.png' },
  { id: '3D-Vision', label: '3D Vision', group: 'domain', icon: null },
  { id: 'PointCloud', label: 'PointCloud', group: 'domain', icon: null },
  { id: 'Remote-Sensing', label: 'Remote Sensing', group: 'domain', icon: null },
  { id: 'Robotics', label: 'Robotics', group: 'domain', icon: null },
  { id: 'RL', label: 'RL', group: 'domain', icon: null },
  { id: 'Efficient-ML', label: 'Efficient ML', group: 'domain', icon: null },
  { id: 'AI-Safety', label: 'AI Safety', group: 'domain', icon: null },
  { id: 'RAG', label: 'RAG', group: 'domain', icon: null },
  { id: 'Graph-Learning', label: 'Graph Learning', group: 'domain', icon: null },
  { id: 'Dataset', label: 'Dataset & Bench', group: 'domain', icon: null },
  { id: 'Vision', label: 'Computer Vision', group: 'domain', icon: null },
  { id: 'ML-Theory', label: 'ML Theory', group: 'domain', icon: null },
  { id: 'Others', label: 'Others', group: 'domain', icon: null },
  { id: 'Chart-Arch', label: '论文架构图', group: 'chart', icon: null },
  { id: 'Chart-Flow', label: '时序 · 泳道 · 图论', group: 'chart', icon: null },
  { id: 'Chart-TableCode', label: '表格与代码图', group: 'chart', icon: null },
  { id: 'Chart-BarLine', label: '柱状 · 折线 · 面积', group: 'chart', icon: null },
  { id: 'Chart-Matrix', label: '矩阵与热力图', group: 'chart', icon: null },
  { id: 'Chart-Stats', label: '散点 · 雷达 · 分布', group: 'chart', icon: null },
];

const CHART_CAT_MAP = {
  '05-ArchDiagram-论文架构图': ['Chart-Arch', '论文架构图', 'architecture'],
  '19-Sequence-时序图': ['Chart-Flow', '时序图', 'pipeline'],
  '18-Swimlane-泳道图': ['Chart-Flow', '泳道图', 'pipeline'],
  '10-GraphTheory-图论相关': ['Chart-Flow', '图论相关', 'conceptual'],
  '11-ChordDiagram-弦图': ['Chart-Flow', '弦图', 'results'],
  '17-Venn-韦恩图': ['Chart-Flow', '韦恩图', 'conceptual'],
  '21-Flame-火焰图': ['Chart-Flow', '火焰图', 'results'],
  '01-Table-表格': ['Chart-TableCode', '表格排版', 'results'],
  '03-Code-代码组合图': ['Chart-TableCode', '代码组合图', 'conceptual'],
  '15-BarChart-柱状图': ['Chart-BarLine', '柱状图', 'results'],
  '04-StackedBarChart-堆叠柱状图': ['Chart-BarLine', '堆叠柱状图', 'results'],
  '14-LineChart-折线图': ['Chart-BarLine', '折线图', 'results'],
  '07-AreaChart-面积图': ['Chart-BarLine', '面积图', 'results'],
  '02-PieChart-饼图': ['Chart-BarLine', '饼图', 'results'],
  '20-Matrix-矩阵相关': ['Chart-Matrix', '矩阵图', 'results'],
  '08-Heatmap-热力图': ['Chart-Matrix', '热力图', 'results'],
  '09-ScatterPlot-散点图': ['Chart-Stats', '散点图', 'results'],
  '06-RadarChart-雷达图': ['Chart-Stats', '雷达图', 'comparison'],
  '12-BoxPlot-箱线图': ['Chart-Stats', '箱线图', 'results'],
  '13-ViolinPlot-小提琴图': ['Chart-Stats', '小提琴图', 'results'],
  '16-Combination-组合图': ['Chart-Stats', '多图组合', 'results'],
};

const AFG_H2_SET = new Set(['LLM', 'Diffusion', '3DGS', 'NeRF', 'Remote-Sensing', 'PointCloud', 'Dataset', 'Robotics', 'Agent', 'Others']);
const SCIFIG_TOPIC_MAP = {
  'large-language-models': 'LLM', 'multimodal-models': 'Multimodal', 'diffusion-models': 'Diffusion',
  'video-generation': 'Diffusion', 'llm-agents': 'Agent', '3d-vision': '3D-Vision', 'robotics': 'Robotics',
  'reinforcement-learning': 'RL', 'efficient-ml': 'Efficient-ML', 'ai-safety-alignment': 'AI-Safety',
  'retrieval-augmented-generation': 'RAG', 'graph-learning': 'Graph-Learning', 'benchmarks-datasets': 'Dataset',
};
const PATTERN_LABELS = {
  framework: '框架图', architecture: '架构图', pipeline: '流程图', taxonomy: '分类综述图',
  conceptual: '概念示意图', teaser: 'Teaser 主图', results: '实验结果图', comparison: '对比示意图',
};

const BIO_MED_RE = /\b(medical|biomedical|clinical|pathology|radiology|cancer|tumor|tumour|carcinoma|protein|peptide|drug\s+discovery|molecular|molecule|genome|genomic|dna|rna|mrna|single[\s-]cell|histology|histopatholog|mri|ct\s+scan|x[\s-]ray|ultrasound|ecg|ekg|eeg|fmri|surgical|surgery|endoscop|ophthalmolog|retinal|dermatolog|skin\s+disease|lesion|organ\s+seg|patient|hospital|diagnosis|diagnostic|disease|epidemic|virus|covid|antibody|enzyme|metabolism|neuroscience|cortex|neuron|brain\s+disorder|brain\s+network|alzheimer|parkinson|chest\s+x|mammogram|cell\s+type|pharma|therapeutic|docking|ligand|cryo[\s-]em|microscopy)\b/i;
const SURVEY_TITLE_RE = /(\bsurvey\b|\bliterature\s+review\b|\bsystematic\s+review\b|\bscoping\s+review\b|\bcomprehensive\s+(review|survey|study|overview|evaluation)\b|\boverview\s+of\b|\btutorial\b|\bprogress\s+and\s+challenges\b|\bstate[\s-]of[\s-]the[\s-]art\b|\btaxonomy\b|\bposition\s*:|\broadmap\b|\bso[ck]:|\breview\s+of\b|\bempirical\s+study\b|\bsystematic\s+study\b|\bin[\s-]depth\s+study\b|\barchitecture,\s+technologies\s+and\s+applications\b)/i;
const SURVEY_ABS_RE = /\b(this survey|we survey|comprehensive survey|this review|a survey of|a comprehensive review)\b/i;
const SURVEY_EXCLUDE_RE = /\b(peer\s+reviews?|social\s+survey|survey\s+simulation|survey\s+data|customer\s+review|movie\s+review|product\s+review|code\s+review|survey\s+response|opinion\s+survey)\b/i;

const SUB_RULES = [
  ['3DGS', /\b(3d\s*gaussian|gaussian\s+splatting|3dgs|4dgs)\b/i],
  ['NeRF', /\b(nerf|neural\s+radiance\s+field)\b/i],
  ['PointCloud', /\b(point\s*clouds?|lidar)\b/i],
];
const DOMAIN_RULES = [
  ['Systems', /\b(osdi|sosp|nsdi|mlsys|asplos|eurosys|sigcomm|serving|scheduler|scheduling|distributed\s+training|parallelism|allreduce|rdma|cuda|gpu\s+cluster|compiler|kernel\s+fusion|memory\s+management|storage\s+system|file\s+system|cache\s+management|networking|datacenter|cloud\s+system|garbage\s+collection|operating\s+system)\b/i],
  ['Remote-Sensing', /\b(remote\s+sensing|satellite|geospatial|hyperspectral|earth\s+observation|geo-spatial|aerial\s+imag)/i],
  ['Robotics', /\b(robot|embodied|manipulation|locomotion|autonomous\s+driving|self-driving|navigation|dexterous|vla)\b/i],
  ['Agent', /\b(agents?|multi-agent|gui\s+agent|web\s+agent|tool[\s-]use|tool[\s-]calling|function[\s-]calling|agentic)\b/i],
  ['RAG', /\b(rag|retrieval[\s-]augmented|knowledge\s+editing|factual\s+recall)\b/i],
  ['Diffusion', /\b(diffusion|flow\s+matching|score[\s-]based|text-to-image|text-to-video|video\s+generation|image\s+generation|image\s+editing|image\s+synthesis|autoregressive\s+visual|generative\s+model|rectified\s+flow|motion\s+transfer)\b/i],
  ['3D-Vision', /\b(3d\s+|4d\s+|mesh|voxel|occupancy|pose\s+estimation|novel\s+view|monocular\s+depth|depth\s+estimation|stereo|slam|reconstruction|avatar|human\s+motion|explorable\s+world)\b/i],
  ['Multimodal', /\b(multimodal|multi-modal|vision[\s-]language|vlm|lvlm|mllm|audio[\s-]visual|video\s+understanding|video\s+llm|image[\s-]text|omni|visual\s+question|vqa|chart|document\s+understanding)\b/i],
  ['LLM', /(llm|\blarge\s+language|\blanguage\s+model|\bchain[\s-]of[\s-]thought|\breasoning|\bprompt|\bin-context|\btransformers?|\btoken|\bcode\s+generation|\bcode\s+editing|\bsoftware\s+engineering|\bcoder|\btranslation|\bnlp|\bdialogue|\binstruction\s+tuning|\bpre-training|\bfine-tuning|\bspeech\s+language|\bmultilingual|\bcross-lingual|\bsummarization|\bquestion\s+answering)/i],
  ['RL', /\b(reinforcement\s+learning|rlhf|dpo|ppo|grpo|reward\s+model|policy\s+optimization|q-learning|bandit|markov|mdp|offline\s+rl|world\s+model|game\s+theory|decision[\s-]making)\b/i],
  ['Efficient-ML', /\b(quantiz|pruning|lora|low-rank|distill|compress|kv\s+cache|spars|accelerat|mixture[\s-]of[\s-]experts|moe|speculative\s+decoding|token\s+merging|efficient|early\s+exit|long[\s-]context|flash\s*attention|kernels?|spiking\s+neural)\b/i],
  ['AI-Safety', /\b(safety|alignment|jailbreak|hallucinat|watermark|unlearning|privacy|differential\s+privacy|adversarial|backdoor|poison|fairness|bias|trustworth|out-of-distribution|ood|robust|guardrail|misinformation|deepfake|forgery|red[\s-]team|membership\s+inference|copyright|attack|defense|interpretability|mechanistic|explainab)\b/i],
  ['Graph-Learning', /\b(graph|gnn|knowledge\s+graph|hypergraph|network\s+embedding)\b/i],
  ['Dataset', /\b(benchmark|dataset|corpus|evaluation\s+suite|leaderboard|arena|eval)\b/i],
  ['Vision', /\b(images?|visual|vision|videos?|segment\w*|object\s+detection|tracking|restoration|super-resolution|denoising|anomaly\s+detection|recognition|re-identification|classification|ocr|face|portrait|camera|optical|gaze|action\s+recognition)\b/i],
  ['ML-Theory', /\b(optimiz|bayesian|causal|time[\s-]series|forecast|tabular|federated|continual\s+learning|meta-learning|self-supervised|contrastive|domain\s+adaptation|domain\s+generalization|few-shot|zero-shot|active\s+learning|conformal|uncertainty|calibration|pde|physics|scientific|neural\s+operator|simulation|dynamical|audio|speech|music|singing|voice|acoustic|distribution|sampling|flow\s+network|gflownet|representation|manifold|spectral|clustering|matrix|tensor|rnn|state\s+space|mamba|linear\s+attention|kernel|loss|regulariz|generalization|scaling\s+law|memorization)\b/i],
];

const normTitle = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const titleWords = (s) => new Set(normTitle(s).split(' ').filter((w) => w.length > 2));
const jaccard = (a, b) => { let n = 0; for (const x of a) if (b.has(x)) n++; return n / (a.size + b.size - n || 1); };
const isSurvey = (t, a) => !SURVEY_EXCLUDE_RE.test(t || '') && (SURVEY_TITLE_RE.test(t || '') || SURVEY_ABS_RE.test(a || ''));
const encPath = (rel) => rel.split('/').map(encodeURIComponent).join('/');

function walkFiles(dir, base = dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walkFiles(full, base));
    else out.push(path.relative(base, full).replace(/\\/g, '/'));
  }
  return out;
}

function getImageDimensions(filePath) {
  try {
    const buf = fs.readFileSync(filePath);
    if (buf.length > 24 && buf[0] === 0x89 && buf[1] === 0x50) return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
    if (buf.length > 4 && buf[0] === 0xff && buf[1] === 0xd8) {
      let i = 2;
      while (i + 9 < buf.length) {
        if (buf[i] !== 0xff) { i++; continue; }
        const m = buf[i + 1];
        if (m === 0xc0 || m === 0xc1 || m === 0xc2) return { width: buf.readUInt16BE(i + 7), height: buf.readUInt16BE(i + 5) };
        const len = buf.readUInt16BE(i + 2);
        if (len < 2) break;
        i += 2 + len;
      }
    }
    if (buf.length > 30 && buf.slice(0, 4).toString('ascii') === 'RIFF' && buf.slice(8, 12).toString('ascii') === 'WEBP') {
      const c = buf.slice(12, 16).toString('ascii');
      if (c === 'VP8 ') return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
      if (c === 'VP8X') return { width: 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16)), height: 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16)) };
    }
  } catch (_) {}
  return { width: 0, height: 0 };
}

function formatConfVenue(venue, year) {
  const map = { iclr: 'ICLR', icml: 'ICML', neurips: 'NeurIPS', acl: 'ACL', cvpr: 'CVPR', aaai: 'AAAI', eccv: 'ECCV', iccv: 'ICCV', osdi: 'OSDI', sosp: 'SOSP', nsdi: 'NSDI', mlsys: 'MLSys', sc: 'SC', fast: 'FAST', asplos: 'ASPLOS', eurosys: 'EuroSys', sigcomm: 'SIGCOMM', isca: 'ISCA', 'usenix atc': 'USENIX ATC' };
  const fam = map[(venue || '').toLowerCase()] || String(venue || '').trim();
  const shortY = year ? `'${String(year).slice(-2)}` : '';
  return { venue: fam ? `${fam}${shortY}` : '', venueFamily: fam };
}

function parseAfgVenue(titleText) {
  const m = titleText.match(/^\[([^\]]+)\]\s*(.*)$/);
  if (!m) return { venue: '', venueFamily: '', cleanTitle: titleText.trim() };
  const rawVenue = m[1].replace(/\s+/g, ' ').replace(/\s*'\s*/g, "'").trim();
  const cleanTitle = m[2].trim();
  const fm = rawVenue.match(/^([A-Za-z][A-Za-z0-9\s\-&._]*?)(?:'\d{2,4}|\s+\d{4}|$)/);
  let fam = fm ? fm[1].replace(/_/g, ' ').trim() : rawVenue;
  if (/^CVPR/i.test(fam)) fam = 'CVPR'; else if (/^ECCV/i.test(fam)) fam = 'ECCV';
  else if (/^ICCV/i.test(fam)) fam = 'ICCV'; else if (/^(Neur?IPS|NeurlPS|NIPS)/i.test(fam)) fam = 'NeurIPS';
  else if (/^SIGGRAPH/i.test(fam)) fam = 'SIGGRAPH'; else if (/^ICLR/i.test(fam)) fam = 'ICLR';
  else if (/^TPAMI/i.test(fam)) fam = 'TPAMI'; else if (/^TIP/i.test(fam)) fam = 'TIP';
  else if (/^TGRS/i.test(fam)) fam = 'TGRS'; else if (/^IJCV/i.test(fam)) fam = 'IJCV';
  else if (/^JAG/i.test(fam)) fam = 'JAG'; else if (/^RSE/i.test(fam)) fam = 'RSE';
  return { venue: rawVenue, venueFamily: fam, cleanTitle };
}

function classifyTopics(title, topics, venue) {
  const cats = new Set();
  for (const t of (topics || [])) if (SCIFIG_TOPIC_MAP[t]) cats.add(SCIFIG_TOPIC_MAP[t]);
  for (const [cid, re] of SUB_RULES) if (re.test(title)) cats.add(cid);
  if (isSurvey(title, '')) cats.add('Survey');
  const nonSurvey = () => [...cats].filter((c) => c !== 'Survey').length;
  if (nonSurvey() === 0) {
    for (const [cid, re] of DOMAIN_RULES) {
      if (re.test(title)) { cats.add(cid); if (nonSurvey() >= 2) break; }
    }
  }
  if (nonSurvey() === 0 && /^(acl|emnlp|naacl)$/i.test(venue || '')) cats.add('LLM');
  if (nonSurvey() === 0 && /^(cvpr|iccv|eccv)$/i.test(venue || '')) cats.add('Vision');
  if (cats.size === 0) cats.add('Others');
  return [...cats];
}

function parseAfgBody(bodyText, fileLookup) {
  const authorMatch = bodyText.match(/\*\*Auth[a-z]*\s*:?\*\*\s*:?\s*([^\n]+)/i);
  const authors = authorMatch ? authorMatch[1].replace(/\*\*/g, '').trim() : '';
  const absMatch = bodyText.match(/<details[^>]*>[\s\S]*?<summary[^>]*>[\s\S]*?<\/summary>([\s\S]*?)<\/details>/i);
  const abstract = absMatch ? absMatch[1].replace(/\s+/g, ' ').trim() : '';
  const links = {};
  const clean = bodyText.replace(/!\[[^\]]*\]\([^)]*\)/g, '');
  for (const m of clean.matchAll(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g)) {
    const lbl = m[1].toLowerCase(), url = m[2].trim();
    if (lbl.includes('paper')) links.paper = url;
    else if (lbl.includes('project')) links.project = url;
    else if (lbl.includes('video')) links.video = url;
    else if (lbl.includes('code')) { links.code = url; if (lbl.includes('not yet')) links.codeNotYet = true; }
  }
  const images = [];
  for (const m of bodyText.matchAll(/!\[([^\]]*)\]\(([^)]+)\)/g)) {
    let dec = m[2].trim();
    try { dec = decodeURIComponent(dec); } catch (_) {}
    dec = dec.replace(/^\.\//, '');
    const rel = fileLookup.get(dec.toLowerCase()) || dec;
    const full = path.join(ROOT, rel);
    const exists = fs.existsSync(full);
    const stat = exists ? fs.statSync(full) : null;
    const dims = exists ? getImageDimensions(full) : { width: 0, height: 0 };
    const enc = encPath(rel);
    images.push({
      localPath: enc, rawUrl: RAW_AFG + enc, filename: path.basename(rel),
      ext: path.extname(rel).replace('.', '').toUpperCase() || 'IMG',
      sizeKB: stat ? Math.round(stat.size / 1024) : 0, width: dims.width, height: dims.height, exists,
    });
  }
  return { authors, abstract, links, images };
}

function findMatch(title, normIndex, existingList) {
  const key = normTitle(title);
  if (normIndex.has(key)) return { match: normIndex.get(key), key, words: titleWords(title) };
  const words = titleWords(title);
  for (const a of existingList) {
    if (jaccard(a._words, words) >= 0.72 || (a._norm.length > 22 && (key.includes(a._norm) || a._norm.includes(key)))) {
      return { match: a, key, words };
    }
  }
  return { match: null, key, words };
}

function loadAfgAndTools(fileLookup, papers, normIndex, stats) {
  const lines = fs.readFileSync(README_PATH, 'utf8').split(/\r?\n/);
  let curH2 = '', curH3 = null, curToolGroup = null;
  const rawAfg = [], tools = [];
  for (const line of lines) {
    if (/^##\s+/.test(line)) { curH2 = line.replace(/^##\s+/, '').trim(); curH3 = null; curToolGroup = null; }
    else if (/^###\s+/.test(line)) {
      const h = line.replace(/^###\s+/, '').trim();
      if (curH2 === 'Tools') { curToolGroup = { group: h, items: [] }; tools.push(curToolGroup); }
      else if (AFG_H2_SET.has(curH2)) { curH3 = { cat: curH2, heading: h, lines: [] }; rawAfg.push(curH3); }
    } else if (curH2 === 'Tools' && curToolGroup) {
      const m = line.match(/^\*\s+\[([^\]]+)\]\((https?:\/\/[^)]+)\)/);
      if (m) curToolGroup.items.push({ name: m[1].trim(), url: m[2].trim() });
    } else if (curH3) curH3.lines.push(line);
  }
  for (const rp of rawAfg) {
    const { venue, venueFamily, cleanTitle } = parseAfgVenue(rp.heading.replace(/^\d+\.\s*/, '').trim());
    const parsed = parseAfgBody(rp.lines.join('\n'), fileLookup);
    const key = normTitle(cleanTitle);
    if (normIndex.has(key)) { stats.dedup++; continue; }
    const cats = [rp.cat];
    if (isSurvey(cleanTitle, parsed.abstract) && !cats.includes('Survey')) cats.push('Survey');
    for (const im of parsed.images) if (!im.exists) stats.missing++;
    const p = {
      id: `afg-${papers.length + 1}`, source: 'afg', sources: ['afg'], category: rp.cat, categories: cats,
      title: cleanTitle, venue, venueFamily, pattern: 'framework', authors: parsed.authors,
      abstract: parsed.abstract, links: parsed.links,
      images: parsed.images.map(({ exists, ...r }) => r), _norm: key, _words: titleWords(cleanTitle),
    };
    papers.push(p); normIndex.set(key, p);
  }
  return tools;
}

function loadSciFig(papers, normIndex, stats) {
  const file = path.join(DATA_DIR, 'scifig-meta.json');
  if (!fs.existsSync(file)) return;
  const sf = JSON.parse(fs.readFileSync(file, 'utf8'));
  const afgSnap = [...papers];
  for (const it of sf.items) {
    const { match, key, words } = findMatch(it.title, normIndex, afgSnap);
    const safe = it.id.replace(/[\\/:*?"<>|]/g, '_') + '.webp';
    const full = path.join(ROOT, 'images', 'scifig', safe);
    const exists = fs.existsSync(full);
    if (!exists) stats.missing++;
    const encId = encodeURIComponent(it.id);
    const img = {
      localPath: `images/scifig/${encodeURIComponent(safe)}`,
      rawUrl: `https://r2.scifig.org/gallery/large/${encId}.webp`,
      thumbUrl: `https://r2.scifig.org/gallery/thumb/${encId}.webp`,
      filename: safe, ext: 'WEBP',
      sizeKB: exists ? Math.round(fs.statSync(full).size / 1024) : 0, width: it.w || 0, height: it.h || 0,
    };
    const { venue, venueFamily } = formatConfVenue(it.venue, it.year);
    const cats = classifyTopics(it.title, it.topics, it.venue);
    if (match) {
      stats.dedup++;
      if (!match.sources.includes('scifig')) match.sources.push('scifig');
      if (!match.venue && venue) { match.venue = venue; match.venueFamily = venueFamily; }
      if (it.tier && !match.tier) match.tier = it.tier;
      if (it.pattern) match.pattern = it.pattern;
      if (it.palette?.length) match.palette = it.palette;
      if (it.license) match.license = it.license;
      if (!match.links.paper && it.paper) match.links.paper = it.paper;
      cats.forEach((c) => { if (!match.categories.includes(c)) match.categories.push(c); });
      match.images.push(img);
      continue;
    }
    const p = {
      id: `sf-${it.id}`, source: 'scifig', sources: ['scifig'], category: cats[0], categories: cats,
      title: it.title, venue, venueFamily, pattern: it.pattern || 'teaser',
      authors: Array.isArray(it.authors) ? it.authors.join(', ') : (it.authors || ''),
      links: it.paper ? { paper: it.paper } : {}, images: [img], _norm: key, _words: words,
    };
    if (it.tier) p.tier = it.tier;
    if (it.palette?.length) p.palette = it.palette;
    if (it.license) p.license = it.license;
    papers.push(p); normIndex.set(key, p);
  }
}

function loadTopConf(papers, normIndex, stats) {
  const file = path.join(DATA_DIR, 'topconf-meta.json');
  if (!fs.existsSync(file)) return;
  const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
  const items = Array.isArray(raw) ? raw : (raw.figures || raw.items || []);
  const existingSnap = [...papers];
  for (const it of items) {
    if (BIO_MED_RE.test(it.title || '')) { stats.bioSkip++; continue; }
    const { match, key, words } = findMatch(it.title, normIndex, existingSnap);
    if (match) {
      stats.dedup++;
      if (!match.sources.includes('topconf')) match.sources.push('topconf');
      if (!match.links.paper && (it.pdf_source || it.paper)) match.links.paper = it.paper || it.pdf_source;
      continue;
    }
    const imgRel = String(it.image || '').replace(/^\.\//, '');
    const ext = path.extname(imgRel) || '.jpg';
    const safe = `${it.id.replace(/[\\/:*?"<>|]/g, '_')}${ext}`;
    const full = path.join(ROOT, 'images', 'topconf', safe);
    if (!fs.existsSync(full)) { stats.missing++; continue; }
    const { venue, venueFamily } = formatConfVenue(it.venue, it.year);
    const cats = classifyTopics(it.title, [], it.venue);
    const p = {
      id: `tc-${it.id}`, source: 'topconf', sources: ['topconf'], category: cats[0], categories: cats,
      title: it.title, venue, venueFamily, pattern: it.pattern || 'teaser',
      authors: Array.isArray(it.authors) ? it.authors.join(', ') : (it.authors || ''),
      links: (it.paper || it.pdf_source) ? { paper: it.paper || it.pdf_source } : {},
      images: [{
        localPath: `images/topconf/${encodeURIComponent(safe)}`,
        rawUrl: RAW_TOPCONF + encPath(imgRel),
        filename: safe, ext: ext.replace('.', '').toUpperCase() || 'JPG',
        sizeKB: Math.round(fs.statSync(full).size / 1024), width: it.w || 0, height: it.h || 0,
      }],
      _norm: key, _words: words,
    };
    if (it.tier) p.tier = it.tier;
    papers.push(p); normIndex.set(key, p); existingSnap.push(p);
  }
}

function loadSysFigure(papers, normIndex, stats) {
  const file = path.join(DATA_DIR, 'sysfigure-meta.json');
  if (!fs.existsSync(file)) return;
  const idx = JSON.parse(fs.readFileSync(file, 'utf8'));
  const byPaper = new Map();
  for (const fig of (idx.figures || [])) {
    const pid = fig.paper_id || fig.title;
    if (!byPaper.has(pid)) byPaper.set(pid, { meta: fig, figs: [] });
    byPaper.get(pid).figs.push(fig);
  }
  for (const [pid, grp] of byPaper.entries()) {
    const m = grp.meta;
    const { venue, venueFamily } = formatConfVenue(m.venue, m.year);
    const images = [];
    for (const f of grp.figs) {
      const fName = path.basename(f.image || f.thumb || '');
      const full = path.join(ROOT, 'images', 'sysfigure', fName);
      if (!fs.existsSync(full)) { stats.missing++; continue; }
      const dims = getImageDimensions(full);
      const im = {
        localPath: `images/sysfigure/${encodeURIComponent(fName)}`,
        rawUrl: RAW_SYSFIG + encPath(f.image || f.thumb || ''),
        thumbUrl: f.thumb ? RAW_SYSFIG + encPath(f.thumb) : undefined,
        filename: fName,
        ext: path.extname(fName).replace('.', '').toUpperCase() || 'PNG',
        sizeKB: Math.round(fs.statSync(full).size / 1024),
        width: dims.width, height: dims.height,
      };
      if (f.figure_number) im.figLabel = `Fig.${f.figure_number}`;
      if (f.notes_zh) im.notesZh = f.notes_zh;
      if (f.transferable_moves?.length) im.moves = f.transferable_moves;
      if (f.visual_tags?.length) im.tags = f.visual_tags;
      if (f.caption_short || f.caption) im.caption = (f.caption_short || f.caption).slice(0, 320);
      images.push(im);
    }
    if (!images.length) continue;
    const key = normTitle(m.title);
    const existing = normIndex.get(key);
    const cats = ['Systems'];
    for (const c of classifyTopics(m.title, [], m.venue)) {
      if (c !== 'Others' && !cats.includes(c)) cats.push(c);
    }
    if (existing) {
      stats.dedup++;
      if (!existing.sources.includes('sysfigure')) existing.sources.push('sysfigure');
      cats.forEach((c) => { if (!existing.categories.includes(c)) existing.categories.push(c); });
      existing.images.push(...images);
      continue;
    }
    const p = {
      id: `sys-${pid.replace(/[^a-zA-Z0-9_-]+/g, '').slice(0, 48)}`,
      source: 'sysfigure', sources: ['sysfigure'], category: 'Systems', categories: cats,
      title: m.title, venue, venueFamily, pattern: 'architecture',
      authors: Array.isArray(m.authors) ? m.authors.join(', ') : (m.authors || ''),
      links: (m.landing_url || m.pdf_url) ? { paper: m.landing_url || m.pdf_url } : {},
      images, _norm: key, _words: titleWords(m.title),
    };
    papers.push(p); normIndex.set(key, p);
  }
}

function loadCharts(papers, stats) {
  const file = path.join(DATA_DIR, 'charts-meta.json');
  if (!fs.existsSync(file)) return;
  const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
  const seenFile = new Set();
  for (const it of raw) {
    const k = (it.safeFile || it.file || '').toLowerCase();
    if (!k || seenFile.has(k)) { stats.dedup++; continue; }
    seenFile.add(k);
    const rel = it.safeFile || it.file;
    const full = path.join(ROOT, 'images', 'charts', ...rel.split('/'));
    if (!fs.existsSync(full)) { stats.missing++; continue; }
    const [catId, subLabel, pattern] = CHART_CAT_MAP[it.category] || ['Chart-Stats', it.category, 'results'];
    const base = path.basename(rel, path.extname(rel));
    const vm = base.match(/^([A-Za-z][A-Za-z0-9]*)(\d{4})[-_ ]?(.*)$/);
    const { venue, venueFamily } = vm ? formatConfVenue(vm[1], vm[2]) : { venue: '', venueFamily: '' };
    const cleanName = vm && vm[3] ? `${vm[1]} ${vm[2]} · ${vm[3]}` : base;
    papers.push({
      id: `ch-${seenFile.size}`, source: 'charts', sources: ['charts'],
      category: catId, categories: [catId],
      title: `[${subLabel}] ${cleanName}`, venue, venueFamily, pattern,
      authors: '', links: {},
      images: [{
        localPath: `images/charts/${encPath(rel)}`,
        rawUrl: RAW_CHARTS + encPath(it.file),
        filename: path.basename(rel), ext: 'WEBP',
        sizeKB: Math.round(fs.statSync(full).size / 1024),
        width: it.width || 0, height: it.height || 0,
        tags: [subLabel],
      }],
    });
  }
}

function main() {
  console.log('[1/6] Indexing local images...');
  const allImgs = walkFiles(IMAGES_DIR).map((p) => 'images/' + p);
  const fileLookup = new Map(allImgs.map((p) => [p.toLowerCase(), p]));
  console.log(`  Indexed ${allImgs.length} image files.`);

  const papers = [];
  const normIndex = new Map();
  const stats = { dedup: 0, bioSkip: 0, missing: 0 };

  console.log('[2/6] Loading Awesome-Framework-Gallery...');
  const tools = loadAfgAndTools(fileLookup, papers, normIndex, stats);
  console.log('[3/6] Merging SciFig...');
  loadSciFig(papers, normIndex, stats);
  console.log('[4/6] Merging Top-Conf (net-new pure engineering)...');
  loadTopConf(papers, normIndex, stats);
  console.log('[5/6] Merging SysFigure Atlas (Systems + Chinese design notes)...');
  loadSysFigure(papers, normIndex, stats);
  console.log('[6/6] Loading Paper Chart Gallery (deduplicated 21 chart types)...');
  loadCharts(papers, stats);

  const cleanPapers = papers.map(({ _norm, _words, ...rest }, idx) => ({ ...rest, num: idx + 1 }));
  const categories = CATEGORY_DEFS.map((def) => {
    const matched = cleanPapers.filter((p) => p.categories.includes(def.id));
    return { ...def, paperCount: matched.length, figureCount: matched.reduce((s, p) => s + p.images.length, 0) };
  }).filter((c) => c.paperCount > 0);

  const patterns = Object.entries(PATTERN_LABELS).map(([id, label]) => ({
    id, label, count: cleanPapers.filter((p) => p.pattern === id).length,
  })).filter((x) => x.count > 0);

  const countSrc = (s) => cleanPapers.filter((p) => (p.sources || [p.source]).includes(s)).length;
  const data = {
    meta: {
      totalPapers: cleanPapers.length,
      totalFigures: cleanPapers.reduce((a, p) => a + p.images.length, 0),
      totalCode: cleanPapers.filter((p) => p.links?.code && !p.links.codeNotYet).length,
      totalAfg: countSrc('afg'),
      totalSciFig: countSrc('scifig'),
      totalTopConf: countSrc('topconf'),
      totalSysFig: countSrc('sysfigure'),
      totalCharts: countSrc('charts'),
      totalOralSpotlight: cleanPapers.filter((p) => p.tier === 'oral' || p.tier === 'spotlight').length,
      dedupRemoved: stats.dedup,
      bioMedFiltered: stats.bioSkip,
      generatedAt: new Date().toISOString(),
    },
    categories, patterns, tools, papers: cleanPapers,
  };

  fs.writeFileSync(OUTPUT_PATH, `window.GALLERY_DATA = ${JSON.stringify(data)};\n`, 'utf8');
  const kb = (fs.statSync(OUTPUT_PATH).size / 1024).toFixed(1);
  console.log(`\nDone! ${data.meta.totalPapers} unique items, ${data.meta.totalFigures} figures (dedup=${stats.dedup}, bioSkip=${stats.bioSkip}, missing=${stats.missing}), data.js=${kb} KB`);
  console.log(`Sources: AFG=${data.meta.totalAfg}, SciFig=${data.meta.totalSciFig}, TopConf=${data.meta.totalTopConf}, SysFig=${data.meta.totalSysFig}, Charts=${data.meta.totalCharts}`);
  categories.forEach((c) => console.log(`  [${c.group.padEnd(6)}] ${c.id.padEnd(16)} (${c.label.padEnd(12)}) items=${c.paperCount}, figs=${c.figureCount}`));
}

main();
