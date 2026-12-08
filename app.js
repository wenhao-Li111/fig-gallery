(() => {
  const DATA = window.GALLERY_DATA;
  if (!DATA) {
    document.body.innerHTML = '<p style="padding:24px">数据文件 data.js 加载失败，请运行 node scripts/build-data.js</p>';
    return;
  }

  const STORAGE_FAV = 'afg_favorites_v1';
  const STORAGE_THEME = 'afg_theme_v1';
  const SHARE_MODE = Boolean(window.GALLERY_SHARE_MODE);
  const CDN_JSDELIVR = 'https://cdn.jsdelivr.net/gh/291618472/awesome-framework-gallery@main/';
  const CDN_FASTLY = 'https://fastly.jsdelivr.net/gh/291618472/awesome-framework-gallery@main/';
  const $ = (id) => document.getElementById(id);

  const ICONS = {
    img: '<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>',
    dl: '<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    paper: '<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>',
    code: '<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>',
    globe: '<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
    video: '<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 3 19 12 5 21 5 3"/></svg>',
    folder: '<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>',
  };

  const PAGE_SIZE = 48;

  function isSciFigUrl(url) {
    return /r2\.scifig\.org/i.test(url || '');
  }

  function toJsDelivr(rawUrl) {
    const m = String(rawUrl || '').match(/^https:\/\/raw\.githubusercontent\.com\/([^/]+)\/([^/]+)\/main\/(.+)$/);
    return m ? `https://cdn.jsdelivr.net/gh/${m[1]}/${m[2]}@main/${m[3]}` : '';
  }

  function getImageChain(imgObj, preferThumb = false) {
    const local = imgObj.localPath;
    const raw = imgObj.rawUrl;
    const thumb = imgObj.thumbUrl || raw;
    if (isSciFigUrl(raw)) {
      return SHARE_MODE
        ? (preferThumb ? [thumb, raw] : [raw, thumb])
        : [local, preferThumb ? thumb : raw, raw];
    }
    const remotePrimary = preferThumb ? thumb : raw;
    const jsd = toJsDelivr(remotePrimary) || toJsDelivr(raw);
    const list = SHARE_MODE ? [remotePrimary, raw, jsd] : [local, remotePrimary, raw, jsd];
    return [...new Set(list.filter(Boolean))];
  }

  window.__afgFallback = (el) => {
    const chain = (el.dataset.chain || '').split('|').filter(Boolean);
    const step = Number(el.dataset.step || 0) + 1;
    if (step < chain.length) {
      el.dataset.step = String(step);
      el.src = chain[step];
    }
  };

  const state = {
    category: 'ALL',
    source: 'all',
    pattern: '',
    search: '',
    venue: '',
    codeOnly: false,
    mode: 'papers',
    cols: 4,
    favorites: new Set(JSON.parse(localStorage.getItem(STORAGE_FAV) || '[]')),
    filtered: [],
    renderedCount: 0,
    modal: {
      open: false,
      index: -1,
      imgIndex: 0,
      scale: 1,
      tx: 0,
      ty: 0,
      dragging: false,
      startX: 0,
      startY: 0,
    },
  };

  const catMap = new Map(DATA.categories.map((c) => [c.id, c]));
  const patternMap = new Map((DATA.patterns || []).map((p) => [p.id, p.label]));
  const paperMap = new Map(DATA.papers.map((p) => [p.id, p]));
  let toastTimer = null;
  let searchTimer = null;

  function showToast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 2600);
  }

  function escHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatSize(kb) {
    if (!kb) return '';
    return kb >= 1024 ? `${(kb / 1024).toFixed(2)} MB` : `${kb} KB`;
  }

  function saveFavorites() {
    localStorage.setItem(STORAGE_FAV, JSON.stringify([...state.favorites]));
    $('countFav').textContent = state.favorites.size;
  }

  function toggleFavorite(paperId) {
    if (state.favorites.has(paperId)) {
      state.favorites.delete(paperId);
      showToast('已取消收藏');
    } else {
      state.favorites.add(paperId);
      showToast('已加入收藏夹 ⭐');
    }
    saveFavorites();
    renderGallery();
    if (state.modal.open) updateModalFavBtn();
  }

  function initTheme() {
    const saved = localStorage.getItem(STORAGE_THEME) || 'light';
    document.documentElement.setAttribute('data-theme', saved);
    $('themeToggleBtn').textContent = saved === 'dark' ? '☀️' : '🌙';
  }

  function renderIconHtml(cat) {
    if (cat.icon) {
      const chain = getImageChain({ localPath: cat.icon, rawUrl: 'https://raw.githubusercontent.com/291618472/awesome-framework-gallery/main/' + cat.icon });
      return `<img src="${escHtml(chain[0])}" data-chain="${escHtml(chain.join('|'))}" data-step="0" alt="" onerror="window.__afgFallback(this)" />`;
    }
    return ICONS.folder;
  }

  function buildSidebar() {
    $('countAll').textContent = DATA.meta.totalPapers;
    $('countFav').textContent = state.favorites.size;
    const toolTotal = DATA.tools.reduce((s, g) => s + g.items.length, 0);
    $('countTools').textContent = toolTotal;
    $('sidebarStats').textContent = `${DATA.meta.totalPapers} 篇论文 · ${DATA.meta.totalFigures} 张主图`;

    $('sourceFilter').innerHTML = [
      `<option value="all">全部来源 (${DATA.meta.totalPapers})</option>`,
      `<option value="afg">Awesome Gallery (${DATA.meta.totalAfg || 0})</option>`,
      `<option value="scifig">SciFig 顶会 (${DATA.meta.totalSciFig || 0})</option>`,
      `<option value="topconf">Top-Conf CVPR/AAAI (${DATA.meta.totalTopConf || 0})</option>`,
      `<option value="sysfigure">SysFigure 系统画廊 (${DATA.meta.totalSysFig || 0})</option>`,
      `<option value="charts">实验图表库 (${DATA.meta.totalCharts || 0})</option>`,
      `<option value="oral-spotlight">Oral / Spotlight (${DATA.meta.totalOralSpotlight || 0})</option>`,
    ].join('');

    $('patternFilter').innerHTML = `<option value="">全部图示类型</option>` +
      (DATA.patterns || []).map((p) => `<option value="${escHtml(p.id)}">${escHtml(p.label)} (${p.count})</option>`).join('');

    const renderNavItems = (list) => list.map((cat) => `
      <button class="nav-item" data-cat="${escHtml(cat.id)}">
        <span class="nav-icon">${renderIconHtml(cat)}</span>
        <span class="nav-label">${escHtml(cat.label)}</span>
        <span class="nav-count">${cat.paperCount}</span>
      </button>
    `).join('');

    const domainCats = DATA.categories.filter((c) => c.group !== 'chart');
    const chartCats = DATA.categories.filter((c) => c.group === 'chart');
    $('categoryNav').innerHTML = renderNavItems(domainCats);
    $('chartNav').innerHTML = renderNavItems(chartCats);

    const strip = $('categoryStrip');
    strip.innerHTML = [
      `<button class="strip-pill active" data-cat="ALL">全部 <span class="pill-num">${DATA.meta.totalPapers}</span></button>`,
      ...DATA.categories.map((cat) => `
        <button class="strip-pill" data-cat="${escHtml(cat.id)}">
          ${escHtml(cat.label)} <span class="pill-num">${cat.paperCount}</span>
        </button>
      `),
    ].join('');
  }

  function updateVenueOptions() {
    const select = $('venueFilter');
    const prev = state.venue;
    const basePapers = DATA.papers.filter((p) => {
      if (state.category === 'FAVORITES') return state.favorites.has(p.id);
      if (state.category === 'ALL' || state.category === 'TOOLS') return true;
      return (p.categories || [p.category]).includes(state.category);
    });
    const counts = new Map();
    for (const p of basePapers) {
      if (p.venueFamily) counts.set(p.venueFamily, (counts.get(p.venueFamily) || 0) + 1);
    }
    const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    select.innerHTML = `<option value="">全部会议/期刊 (${basePapers.length})</option>` +
      sorted.map(([v, n]) => `<option value="${escHtml(v)}">${escHtml(v)} (${n})</option>`).join('');
    if (counts.has(prev)) select.value = prev;
    else { state.venue = ''; select.value = ''; }
  }

  function syncHash(paperId) {
    const params = new URLSearchParams();
    params.set('cat', state.category);
    if (paperId) params.set('paper', paperId);
    const next = '#' + params.toString();
    if (location.hash !== next) history.replaceState(null, '', next);
  }

  function setCategory(cat, pushScroll = true) {
    state.category = cat;
    document.querySelectorAll('.nav-item[data-cat]').forEach((el) => {
      el.classList.toggle('active', el.dataset.cat === cat);
    });
    document.querySelectorAll('.strip-pill[data-cat]').forEach((el) => {
      el.classList.toggle('active', el.dataset.cat === cat);
    });
    updateVenueOptions();
    renderView();
    syncHash(null);
    closeMobileSidebar();
    if (pushScroll) window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function getFilteredItems() {
    const q = state.search.trim().toLowerCase();
    const matchedPapers = DATA.papers.filter((p) => {
      const cats = p.categories || [p.category];
      if (state.category === 'FAVORITES' && !state.favorites.has(p.id)) return false;
      if (state.category !== 'ALL' && state.category !== 'FAVORITES' && !cats.includes(state.category)) return false;
      const srcs = p.sources || [p.source];
      if (state.source === 'oral-spotlight') {
        if (p.tier !== 'oral' && p.tier !== 'spotlight') return false;
      } else if (state.source !== 'all' && !srcs.includes(state.source)) {
        return false;
      }
      if (state.pattern && p.pattern !== state.pattern) return false;
      if (state.venue && p.venueFamily !== state.venue) return false;
      if (state.codeOnly && (!p.links?.code || p.links.codeNotYet)) return false;
      if (q) {
        const imgNotes = (p.images || []).map((im) => `${im.notesZh || ''} ${(im.moves || []).join(' ')} ${(im.tags || []).join(' ')}`).join(' ');
        const hay = `${p.title} ${p.venue} ${p.authors || ''} ${p.abstract || ''} ${cats.join(' ')} ${p.pattern || ''} ${imgNotes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (state.mode === 'figures') {
      const figs = [];
      for (const p of matchedPapers) {
        p.images.forEach((img, idx) => figs.push({ paper: p, imgIndex: idx, img }));
      }
      return figs;
    }
    return matchedPapers.map((p) => ({ paper: p, imgIndex: 0, img: p.images[0] }));
  }

  function renderView() {
    const isTools = state.category === 'TOOLS';
    $('toolsSection').classList.toggle('hidden', !isTools);
    $('galleryGrid').classList.toggle('hidden', isTools);
    $('categoryStrip').classList.toggle('hidden', isTools);
    $('loadMoreBar').classList.add('hidden');
    $('emptyState').classList.add('hidden');

    if (isTools) {
      $('pageTitle').textContent = '配色与图标工具';
      const total = DATA.tools.reduce((s, g) => s + g.items.length, 0);
      $('pageMeta').textContent = `精选 ${total} 个科研绘图配色与矢量图标站点`;
      renderTools();
      return;
    }
    renderGallery();
  }

  function renderTools() {
    $('toolsSection').innerHTML = DATA.tools.map((grp) => `
      <div>
        <h2 class="tool-group-title">${escHtml(grp.group)}</h2>
        <div class="tools-grid">
          ${grp.items.map((item) => `
            <a class="tool-card" href="${escHtml(item.url)}" target="_blank" rel="noopener">
              <div class="tool-card-head">
                <span>${escHtml(item.name)}</span>
                <span aria-hidden="true">↗</span>
              </div>
              <div class="tool-card-url">${escHtml(item.url.replace(/^https?:\/\//, ''))}</div>
            </a>
          `).join('')}
        </div>
      </div>
    `).join('');
  }

  function updateLoadMoreBar() {
    const total = state.filtered.length;
    const shown = state.renderedCount;
    const bar = $('loadMoreBar');
    if (total === 0 || state.category === 'TOOLS') {
      bar.classList.add('hidden');
      return;
    }
    bar.classList.remove('hidden');
    if (shown < total) {
      $('loadMoreText').textContent = `已加载 ${shown} / ${total}`;
      $('loadMoreBtn').classList.remove('hidden');
    } else {
      $('loadMoreText').textContent = `已全部加载共 ${total} 项`;
      $('loadMoreBtn').classList.add('hidden');
    }
  }

  function appendNextBatch() {
    if (state.renderedCount >= state.filtered.length) return;
    const start = state.renderedCount;
    const end = Math.min(start + PAGE_SIZE, state.filtered.length);
    const html = state.filtered.slice(start, end).map((entry, i) => renderCardHtml(entry, start + i)).join('');
    $('galleryGrid').insertAdjacentHTML('beforeend', html);
    state.renderedCount = end;
    updateLoadMoreBar();
  }

  function renderGallery() {
    if (state.category === 'TOOLS') return;
    const items = getFilteredItems();
    state.filtered = items;
    state.renderedCount = 0;

    const catObj = catMap.get(state.category);
    if (state.category === 'ALL') $('pageTitle').textContent = '全部框架图';
    else if (state.category === 'FAVORITES') $('pageTitle').textContent = '我的收藏';
    else $('pageTitle').textContent = catObj ? catObj.label : state.category;

    const unit = state.mode === 'figures' ? '张图' : '篇论文';
    $('pageMeta').textContent = `当前显示 ${items.length} ${unit} · 每排 ${state.cols} 张`;

    const grid = $('galleryGrid');
    grid.className = `gallery-grid cols-${state.cols}`;
    grid.innerHTML = '';

    if (items.length === 0) {
      $('loadMoreBar').classList.add('hidden');
      $('emptyState').classList.remove('hidden');
      if (state.category === 'FAVORITES' && state.favorites.size === 0) {
        $('emptyTitle').textContent = '收藏夹还是空的';
        $('emptyDesc').textContent = '浏览框架图时点击卡片右上角的星标 ☆，即可将喜欢的参考图收入这里。';
      } else {
        $('emptyTitle').textContent = '没有找到匹配的框架图';
        $('emptyDesc').textContent = '试试换个关键词，或重置来源、图示类型与会议筛选条件。';
      }
      return;
    }
    $('emptyState').classList.add('hidden');
    appendNextBatch();
  }

  function renderCardHtml(entry, idx) {
    const { paper, img, imgIndex } = entry;
    const isFav = state.favorites.has(paper.id);
    const showCatBadge = state.category === 'ALL' || state.category === 'FAVORITES';
    const catLabel = catMap.get(paper.category)?.label || paper.category;
    const tierBadge = paper.tier
      ? `<span class="badge badge-tier">${escHtml(paper.tier === 'oral' ? 'Oral' : 'Spotlight')}</span>`
      : '';
    const multiBadge = paper.images.length > 1
      ? `<span class="multi-pill">${state.mode === 'figures' ? `图 ${imgIndex + 1}/${paper.images.length}` : `${paper.images.length} 图`}</span>`
      : '';

    const codeBtn = paper.links.code
      ? (paper.links.codeNotYet
          ? `<a class="card-btn muted" href="${escHtml(paper.links.code)}" target="_blank" rel="noopener" title="代码暂未发布">${ICONS.code} 暂未开源</a>`
          : `<a class="card-btn" href="${escHtml(paper.links.code)}" target="_blank" rel="noopener" title="查看开源代码">${ICONS.code} 代码</a>`)
      : '';
    const paperBtn = paper.links.paper
      ? `<a class="card-btn" href="${escHtml(paper.links.paper)}" target="_blank" rel="noopener" title="阅读论文原文">${ICONS.paper} 文章</a>`
      : '';
    const chain = getImageChain(img, true);

    return `
      <article class="card" data-idx="${idx}">
        <div class="card-stage" data-action="open" data-idx="${idx}">
          <img
            src="${escHtml(chain[0])}"
            data-chain="${escHtml(chain.join('|'))}"
            data-step="0"
            alt="${escHtml(paper.title)}"
            loading="lazy"
            decoding="async"
            onerror="window.__afgFallback(this)"
          />
          <div class="card-badges-tl">
            ${showCatBadge ? `<span class="badge badge-cat">${escHtml(catLabel)}</span>` : ''}
            ${paper.venue ? `<span class="badge badge-venue">${escHtml(paper.venue)}</span>` : ''}
            ${tierBadge}
          </div>
          <div class="card-badges-tr">
            ${multiBadge}
            <button class="fav-btn ${isFav ? 'is-fav' : ''}" data-action="fav" data-paper-id="${escHtml(paper.id)}" title="${isFav ? '取消收藏' : '收藏此图'}">${isFav ? '★' : '☆'}</button>
          </div>
          <span class="card-hover-hint">点击查看大图</span>
        </div>
        <div class="card-body">
          <h3 class="card-title" data-action="open" data-idx="${idx}" title="${escHtml(paper.title)}">${escHtml(paper.title)}</h3>
          <div class="card-actions">
            <button class="card-btn primary" data-action="open" data-idx="${idx}" title="查看高清原图或保存 PNG">${ICONS.img} 原图</button>
            ${paperBtn}
            ${codeBtn}
          </div>
        </div>
      </article>
    `;
  }

  function downloadAsPng(imgObj, paperTitle) {
    const safeBase = (imgObj.filename.replace(/\.[^.]+$/, '') || paperTitle.slice(0, 40)).replace(/[\\/:*?"<>|]/g, '_');
    const primaryUrl = getImageChain(imgObj, false)[0];
    const triggerDownload = (href, filename) => {
      const a = document.createElement('a');
      a.href = href;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
    };

    if (imgObj.ext === 'PNG' && !SHARE_MODE) {
      triggerDownload(primaryUrl, `${safeBase}.png`);
      showToast(`正在下载 ${safeBase}.png`);
      return;
    }

    const imgEl = $('modalImage');
    try {
      const canvas = document.createElement('canvas');
      canvas.width = imgEl.naturalWidth || imgObj.width;
      canvas.height = imgEl.naturalHeight || imgObj.height;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(imgEl, 0, 0);
      canvas.toBlob((blob) => {
        if (!blob) {
          window.open(primaryUrl, '_blank', 'noopener');
          showToast('已在新标签打开原图');
          return;
        }
        const url = URL.createObjectURL(blob);
        triggerDownload(url, `${safeBase}.png`);
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        showToast(`已保存 ${safeBase}.png`);
      }, 'image/png');
    } catch (_) {
      if (SHARE_MODE || /^https?:/i.test(primaryUrl)) {
        window.open(primaryUrl, '_blank', 'noopener');
        showToast('已在新标签打开高清原图，右键图片即可另存为');
      } else {
        triggerDownload(primaryUrl, imgObj.filename);
        showToast('已直接下载原图文件');
      }
    }
  }

  function applyTransform() {
    const { scale, tx, ty } = state.modal;
    $('modalImage').style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
    $('zoomLabel').textContent = Math.abs(scale - 1) < 0.02 ? '适应' : `${Math.round(scale * 100)}%`;
  }

  function resetZoom() {
    state.modal.scale = 1;
    state.modal.tx = 0;
    state.modal.ty = 0;
    applyTransform();
  }

  function setZoom(nextScale) {
    state.modal.scale = Math.max(0.5, Math.min(6, nextScale));
    if (state.modal.scale <= 1) {
      state.modal.tx = 0;
      state.modal.ty = 0;
    }
    applyTransform();
  }

  function updateModalFavBtn() {
    const entry = state.filtered[state.modal.index];
    if (!entry) return;
    const isFav = state.favorites.has(entry.paper.id);
    const btn = $('modalFavBtn');
    btn.textContent = isFav ? '★ 已收藏' : '☆ 收藏';
    btn.classList.toggle('btn-primary', isFav);
    btn.classList.toggle('btn-ghost', !isFav);
  }

  function renderModal() {
    const entry = state.filtered[state.modal.index];
    if (!entry) return;
    const { paper } = entry;
    const imgObj = paper.images[state.modal.imgIndex] || paper.images[0];
    const catLabel = catMap.get(paper.category)?.label || paper.category;
    const patLabel = patternMap.get(paper.pattern) || '';
    const tierBadge = paper.tier
      ? `<span class="badge badge-tier">${escHtml(paper.tier === 'oral' ? 'Oral' : 'Spotlight')}</span>`
      : '';

    $('modalBadges').innerHTML = `
      <span class="badge badge-cat">${escHtml(catLabel)}</span>
      ${paper.venue ? `<span class="badge badge-venue">${escHtml(paper.venue)}</span>` : ''}
      ${tierBadge}
      ${patLabel ? `<span class="badge badge-pattern">${escHtml(patLabel)}</span>` : ''}
      ${paper.license ? `<span class="badge badge-ext">${escHtml(paper.license)}</span>` : ''}
      <span class="badge badge-ext">${state.modal.index + 1} / ${state.filtered.length}</span>
    `;
    updateModalFavBtn();

    const chain = getImageChain(imgObj, false);
    const imgEl = $('modalImage');
    if (SHARE_MODE && !isSciFigUrl(chain[0])) imgEl.crossOrigin = 'anonymous';
    else imgEl.removeAttribute('crossorigin');
    imgEl.dataset.chain = chain.join('|');
    imgEl.dataset.step = '0';
    imgEl.onerror = () => window.__afgFallback(imgEl);
    imgEl.src = chain[0];
    imgEl.alt = paper.title;
    resetZoom();

    const dimText = imgObj.width && imgObj.height ? `${imgObj.width} × ${imgObj.height}` : '';
    const sizeText = formatSize(imgObj.sizeKB);
    $('viewerImgMeta').textContent = [dimText, imgObj.ext, sizeText].filter(Boolean).join(' · ');

    const thumbsEl = $('viewerThumbs');
    if (paper.images.length > 1) {
      thumbsEl.classList.remove('hidden');
      thumbsEl.innerHTML = paper.images.map((im, i) => {
        const tc = getImageChain(im, true);
        return `
          <button class="thumb-item ${i === state.modal.imgIndex ? 'active' : ''}" data-thumb="${i}">
            <img src="${escHtml(tc[0])}" data-chain="${escHtml(tc.join('|'))}" data-step="0" onerror="window.__afgFallback(this)" alt="" />
            <span>${escHtml(im.figLabel || `图 ${i + 1}`)}</span>
          </button>
        `;
      }).join('');
    } else {
      thumbsEl.classList.add('hidden');
      thumbsEl.innerHTML = '';
    }

    $('modalTitle').textContent = paper.title;
    $('modalAuthors').textContent = paper.authors || '';
    $('modalAuthorsWrap').classList.toggle('hidden', !paper.authors);
    $('modalAbstract').textContent = paper.abstract || '';
    $('modalAbstractWrap').classList.toggle('hidden', !paper.abstract);

    const pal = paper.palette || [];
    $('modalPaletteWrap').classList.toggle('hidden', pal.length === 0);
    $('modalPalette').innerHTML = pal.map((hex) => `
      <button class="palette-chip" type="button" data-copy-color="${escHtml(hex)}" title="点击复制 ${escHtml(hex)}">
        <span class="palette-dot" style="background:${escHtml(hex)}"></span>
        <span>${escHtml(hex.toUpperCase())}</span>
      </button>
    `).join('');

    const hasNotes = Boolean(imgObj.notesZh || (imgObj.moves && imgObj.moves.length) || (imgObj.tags && imgObj.tags.length) || imgObj.caption);
    $('modalDesignNotesWrap').classList.toggle('hidden', !hasNotes);
    if (hasNotes) {
      $('modalDesignNotes').innerHTML = [
        imgObj.tags?.length ? `<div class="design-tags">${imgObj.tags.map((t) => `<span class="tag-pill">${escHtml(t)}</span>`).join('')}</div>` : '',
        imgObj.notesZh ? `<p class="design-note-text">${escHtml(imgObj.notesZh)}</p>` : '',
        imgObj.moves?.length ? `<ul class="design-moves">${imgObj.moves.map((mv) => `<li>${escHtml(mv)}</li>`).join('')}</ul>` : '',
        imgObj.caption ? `<p class="design-caption">${escHtml(imgObj.caption)}</p>` : '',
      ].filter(Boolean).join('');
    }

    renderModalActions(paper, imgObj, chain[0]);

    $('modalPrevBtn').disabled = state.modal.index <= 0;
    $('modalNextBtn').disabled = state.modal.index >= state.filtered.length - 1;
    syncHash(paper.id);
  }

  function renderModalActions(paper, imgObj, openImgUrl) {
    const actions = [];
    actions.push(`<a class="btn btn-primary" href="${escHtml(openImgUrl)}" target="_blank" rel="noopener">${ICONS.img} 查看原图</a>`);
    actions.push(`<button class="btn btn-tonal" id="downloadPngBtn" type="button">${ICONS.dl} 保存为 PNG</button>`);

    if (paper.links.paper) {
      actions.push(`<a class="btn" href="${escHtml(paper.links.paper)}" target="_blank" rel="noopener">${ICONS.paper} 阅读文章</a>`);
    } else {
      actions.push(`<span class="btn btn-disabled">${ICONS.paper} 暂无文章</span>`);
    }

    if (paper.links.code && !paper.links.codeNotYet) {
      actions.push(`<a class="btn" href="${escHtml(paper.links.code)}" target="_blank" rel="noopener">${ICONS.code} 查看代码</a>`);
    } else if (paper.links.code && paper.links.codeNotYet) {
      actions.push(`<a class="btn" href="${escHtml(paper.links.code)}" target="_blank" rel="noopener">${ICONS.code} 代码 (暂未开源)</a>`);
    } else {
      actions.push(`<span class="btn btn-disabled">${ICONS.code} 暂无代码</span>`);
    }

    if (paper.links.project) {
      actions.push(`<a class="btn" href="${escHtml(paper.links.project)}" target="_blank" rel="noopener">${ICONS.globe} 项目主页</a>`);
    }
    if (paper.links.video) {
      actions.push(`<a class="btn" href="${escHtml(paper.links.video)}" target="_blank" rel="noopener">${ICONS.video} 演示视频</a>`);
    }

    $('modalActions').innerHTML = actions.join('');
    $('downloadPngBtn').onclick = () => downloadAsPng(imgObj, paper.title);
  }

  function openModal(filteredIdx) {
    if (filteredIdx < 0 || filteredIdx >= state.filtered.length) return;
    state.modal.open = true;
    state.modal.index = filteredIdx;
    state.modal.imgIndex = state.filtered[filteredIdx].imgIndex || 0;
    $('detailModal').classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    renderModal();
  }

  function closeModal() {
    state.modal.open = false;
    $('detailModal').classList.add('hidden');
    document.body.style.overflow = '';
    syncHash(null);
  }

  function stepModal(delta) {
    const next = state.modal.index + delta;
    if (next >= 0 && next < state.filtered.length) {
      state.modal.index = next;
      state.modal.imgIndex = state.filtered[next].imgIndex || 0;
      renderModal();
    }
  }

  function openMobileSidebar() {
    $('sidebar').classList.add('open');
    $('sidebarBackdrop').classList.add('open');
  }

  function closeMobileSidebar() {
    $('sidebar').classList.remove('open');
    $('sidebarBackdrop').classList.remove('open');
  }

  function bindEvents() {
    document.addEventListener('click', (e) => {
      const catBtn = e.target.closest('[data-cat]');
      if (catBtn) {
        setCategory(catBtn.dataset.cat);
        return;
      }
      const favBtn = e.target.closest('[data-action="fav"]');
      if (favBtn) {
        e.stopPropagation();
        toggleFavorite(favBtn.dataset.paperId);
        return;
      }
      const openTarget = e.target.closest('[data-action="open"]');
      if (openTarget) {
        openModal(Number(openTarget.dataset.idx));
        return;
      }
      const thumbBtn = e.target.closest('[data-thumb]');
      if (thumbBtn) {
        state.modal.imgIndex = Number(thumbBtn.dataset.thumb);
        renderModal();
        return;
      }
      const colorBtn = e.target.closest('[data-copy-color]');
      if (colorBtn) {
        const hex = colorBtn.dataset.copyColor;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(hex).then(() => showToast(`已复制色值 ${hex}`)).catch(() => showToast(hex));
        } else {
          showToast(`色值：${hex}`);
        }
      }
    });

    $('brandHome').addEventListener('click', (e) => {
      e.preventDefault();
      setCategory('ALL');
    });

    $('searchInput').addEventListener('input', (e) => {
      state.search = e.target.value;
      $('clearSearchBtn').classList.toggle('hidden', !state.search);
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => {
        if (state.category === 'TOOLS') setCategory('ALL', false);
        else renderGallery();
      }, 120);
    });

    $('clearSearchBtn').addEventListener('click', () => {
      state.search = '';
      $('searchInput').value = '';
      $('clearSearchBtn').classList.add('hidden');
      renderGallery();
      $('searchInput').focus();
    });

    $('sourceFilter').addEventListener('change', (e) => {
      state.source = e.target.value;
      renderGallery();
    });

    $('patternFilter').addEventListener('change', (e) => {
      state.pattern = e.target.value;
      renderGallery();
    });

    $('venueFilter').addEventListener('change', (e) => {
      state.venue = e.target.value;
      renderGallery();
    });

    $('loadMoreBtn').addEventListener('click', appendNextBatch);
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        if (entries.some((en) => en.isIntersecting) && state.category !== 'TOOLS') {
          appendNextBatch();
        }
      }, { rootMargin: '600px' });
      io.observe($('scrollSentinel'));
    }

    $('codeOnlyBtn').addEventListener('click', () => {
      state.codeOnly = !state.codeOnly;
      $('codeOnlyBtn').setAttribute('aria-pressed', String(state.codeOnly));
      renderGallery();
    });

    $('modeSegment').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-mode]');
      if (!btn) return;
      state.mode = btn.dataset.mode;
      $('modeSegment').querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
      renderGallery();
    });

    $('colsSegment').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cols]');
      if (!btn) return;
      state.cols = Number(btn.dataset.cols);
      $('colsSegment').querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
      renderGallery();
    });

    $('resetFiltersBtn').addEventListener('click', () => {
      state.search = '';
      state.source = 'all';
      state.pattern = '';
      state.venue = '';
      state.codeOnly = false;
      $('searchInput').value = '';
      $('clearSearchBtn').classList.add('hidden');
      $('sourceFilter').value = 'all';
      $('patternFilter').value = '';
      $('venueFilter').value = '';
      $('codeOnlyBtn').setAttribute('aria-pressed', 'false');
      if (state.category === 'FAVORITES') setCategory('ALL');
      else renderGallery();
    });

    $('themeToggleBtn').addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem(STORAGE_THEME, next);
      $('themeToggleBtn').textContent = next === 'dark' ? '☀️' : '🌙';
    });

    $('openSidebarBtn').addEventListener('click', openMobileSidebar);
    $('closeSidebarBtn').addEventListener('click', closeMobileSidebar);
    $('sidebarBackdrop').addEventListener('click', closeMobileSidebar);

    $('modalCloseBtn').addEventListener('click', closeModal);
    $('detailModal').addEventListener('click', (e) => {
      if (e.target === $('detailModal')) closeModal();
    });
    $('modalPrevBtn').addEventListener('click', () => stepModal(-1));
    $('modalNextBtn').addEventListener('click', () => stepModal(1));
    $('modalFavBtn').addEventListener('click', () => {
      const entry = state.filtered[state.modal.index];
      if (entry) toggleFavorite(entry.paper.id);
    });

    $('zoomInBtn').addEventListener('click', () => setZoom(state.modal.scale * 1.28));
    $('zoomOutBtn').addEventListener('click', () => setZoom(state.modal.scale / 1.28));
    $('zoomResetBtn').addEventListener('click', resetZoom);
    $('zoomActualBtn').addEventListener('click', () => {
      const img = $('modalImage');
      if (!img.naturalWidth || !img.clientWidth) return;
      const ratio = img.naturalWidth / img.clientWidth;
      setZoom(Math.max(1, Math.min(6, ratio)));
    });

    const stage = $('viewerStage');
    stage.addEventListener('wheel', (e) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.16 : 1 / 1.16;
      setZoom(state.modal.scale * factor);
    }, { passive: false });

    stage.addEventListener('dblclick', () => {
      if (state.modal.scale > 1.05) resetZoom();
      else setZoom(2.2);
    });

    stage.addEventListener('pointerdown', (e) => {
      if (state.modal.scale <= 1.02) return;
      state.modal.dragging = true;
      state.modal.startX = e.clientX - state.modal.tx;
      state.modal.startY = e.clientY - state.modal.ty;
      stage.classList.add('is-dragging');
      stage.setPointerCapture(e.pointerId);
    });
    stage.addEventListener('pointermove', (e) => {
      if (!state.modal.dragging) return;
      state.modal.tx = e.clientX - state.modal.startX;
      state.modal.ty = e.clientY - state.modal.startY;
      applyTransform();
    });
    const endDrag = () => {
      state.modal.dragging = false;
      stage.classList.remove('is-dragging');
    };
    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);

    document.addEventListener('keydown', (e) => {
      if (state.modal.open) {
        if (e.key === 'Escape') closeModal();
        else if (e.key === 'ArrowLeft') stepModal(-1);
        else if (e.key === 'ArrowRight') stepModal(1);
        else if (e.key === '+' || e.key === '=') setZoom(state.modal.scale * 1.25);
        else if (e.key === '-') setZoom(state.modal.scale / 1.25);
        else if (e.key === '0') resetZoom();
        return;
      }
      if (e.key === '/' && document.activeElement !== $('searchInput')) {
        e.preventDefault();
        $('searchInput').focus();
      }
    });

    window.addEventListener('scroll', () => {
      $('backToTopBtn').classList.toggle('hidden', window.scrollY < 420);
    }, { passive: true });
    $('backToTopBtn').addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  }

  function initFromHash() {
    const raw = location.hash.replace(/^#/, '');
    const params = new URLSearchParams(raw);
    const cat = params.get('cat');
    const paperId = params.get('paper');
    const validCat = cat && (cat === 'ALL' || cat === 'FAVORITES' || cat === 'TOOLS' || catMap.has(cat));
    setCategory(validCat ? cat : 'ALL', false);

    if (paperId && paperMap.has(paperId)) {
      const idx = state.filtered.findIndex((item) => item.paper.id === paperId);
      if (idx >= 0) openModal(idx);
    }
  }

  initTheme();
  buildSidebar();
  bindEvents();
  initFromHash();
})();
