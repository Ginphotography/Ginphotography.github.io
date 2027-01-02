/* ============================================================
   功能增强 —— 搜索弹窗 / 文章目录 / 代码高亮与复制 / 分享 / 站点信息
   文章目录在桌面端常驻文章右侧，窄屏下折叠为右下角按钮
   ============================================================ */
(function () {
  'use strict';

  var D = window.SITE_DATA || {};

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function fmt(iso) { return String(iso || '').replace(/-/g, '.'); }
  function postUrl(p) { return 'post.html?slug=' + encodeURIComponent(p.slug); }
  function plain(html) {
    var d = document.createElement('div');
    d.innerHTML = String(html || '');
    return d.textContent || '';
  }
  function posts() { return window.POSTS || []; }

  /* ---------- 赞助按钮与弹窗（文章页、关于页共用） ---------- */
  var donateGridIcon = '<svg viewBox="0 0 16 16" aria-hidden="true">' +
    '<rect x="1.5" y="1.5" width="5" height="5" rx="1"/>' +
    '<rect x="9.5" y="1.5" width="5" height="5" rx="1"/>' +
    '<rect x="1.5" y="9.5" width="5" height="5" rx="1"/>' +
    '<rect x="9.5" y="9.5" width="5" height="5" rx="1"/>' +
    '</svg>';

  function donateButtonHtml() {
    return '<button class="donate-btn" type="button" data-donate>' +
      donateGridIcon + '<span>赞助</span></button>';
  }

  var donateOverlay = null;
  var donateMethods = [];
  var donateActive = 0;
  var donateScroll = '';

  function donateConfig() {
    return D.donate || { title: '赞助支持', desc: '', note: '', methods: [] };
  }

  function buildDonate() {
    if (donateOverlay) return;
    var cfg = donateConfig();
    donateMethods = cfg.methods || [];

    donateOverlay = document.createElement('div');
    donateOverlay.className = 'donate-overlay';
    donateOverlay.id = 'donate-overlay';
    donateOverlay.innerHTML =
      '<div class="donate-modal" role="dialog" aria-modal="true" aria-label="' + esc(cfg.title || '赞助支持') + '">' +
        '<div class="donate-modal-head">' +
          '<div>' +
            '<span class="eyebrow">Support / 赞助</span>' +
            '<h2>' + esc(cfg.title || '赞助支持') + '</h2>' +
          '</div>' +
          '<button class="donate-close" type="button" aria-label="关闭">×</button>' +
        '</div>' +
        (cfg.desc ? '<p class="donate-desc">' + esc(cfg.desc) + '</p>' : '') +
        '<div class="donate-tabs" role="tablist"></div>' +
        '<div class="donate-body"></div>' +
        (cfg.note ? '<p class="donate-note">' + esc(cfg.note) + '</p>' : '') +
      '</div>';
    document.body.appendChild(donateOverlay);

    var tabs = donateOverlay.querySelector('.donate-tabs');
    tabs.innerHTML = donateMethods.map(function (m, i) {
      return '<button class="donate-tab' + (i === 0 ? ' active' : '') + '" type="button" role="tab" data-i="' + i + '"' +
        (i === 0 ? ' aria-selected="true"' : '') + '>' +
        '<span class="donate-tab-icon" aria-hidden="true">' + esc(m.icon || String(m.name || '').charAt(0)) + '</span>' +
        '<span>' + esc(m.name) + '</span></button>';
    }).join('');

    tabs.addEventListener('click', function (e) {
      var tab = e.target.closest('.donate-tab');
      if (!tab) return;
      donateActive = Number(tab.getAttribute('data-i')) || 0;
      renderDonateMethod();
    });

    donateOverlay.querySelector('.donate-close').addEventListener('click', closeDonate);
    donateOverlay.addEventListener('click', function (e) {
      if (e.target === donateOverlay) closeDonate();
    });

    renderDonateMethod();
  }

  function renderDonateMethod() {
    if (!donateOverlay || !donateMethods.length) return;
    var m = donateMethods[donateActive] || donateMethods[0];

    var tabs = donateOverlay.querySelectorAll('.donate-tab');
    for (var i = 0; i < tabs.length; i++) {
      var on = i === donateActive;
      tabs[i].classList.toggle('active', on);
      if (on) tabs[i].setAttribute('aria-selected', 'true');
      else tabs[i].removeAttribute('aria-selected');
    }

    var body = donateOverlay.querySelector('.donate-body');
    body.innerHTML =
      '<div class="donate-method">' +
        (m.qr ? '<img class="donate-qr" src="' + esc(m.qr) + '" alt="' + esc(m.name) + '赞赏码" loading="lazy">' : '') +
        '<div class="donate-method-copy">' +
          '<strong>' + esc(m.title || m.name) + '</strong>' +
          (m.hint ? '<p>' + esc(m.hint) + '</p>' : '') +
          (m.tip ? '<p class="donate-tip">' + esc(m.tip) + '</p>' : '') +
        '</div>' +
      '</div>';
    if (window.I18N && window.I18N.refresh) window.I18N.refresh();
  }

  function openDonate() {
    buildDonate();
    if (!donateOverlay || !donateMethods.length) return;
    donateActive = 0;
    renderDonateMethod();
    donateOverlay.classList.add('open');
    donateScroll = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    var close = donateOverlay.querySelector('.donate-close');
    if (close) close.focus();
  }
  function closeDonate() {
    if (!donateOverlay) return;
    donateOverlay.classList.remove('open');
    document.body.style.overflow = donateScroll;
  }
  window.openDonate = openDonate;

  function initDonate() {
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-donate]');
      if (!btn) return;
      e.preventDefault();
      openDonate();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && donateOverlay && donateOverlay.classList.contains('open')) closeDonate();
    });
  }
  initDonate();

  /* ---------- 搜索弹窗 ---------- */
  var searchBuilt = false;
  var searchIndex = -1;
  var searchResults = [];

  function buildSearch() {
    if (searchBuilt) return;
    searchBuilt = true;
    var el = document.createElement('div');
    el.className = 'search-overlay';
    el.id = 'search-overlay';
    el.innerHTML =
      '<div class="search-modal" role="dialog" aria-modal="true" aria-label="搜索文章">' +
        '<div class="search-modal-head">' +
          '<span class="eyebrow">Search / 搜索</span>' +
          '<button class="search-modal-close" id="search-modal-close" type="button" aria-label="关闭">×</button>' +
        '</div>' +
        '<div class="search-modal-field">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>' +
          '<input id="search-modal-input" type="search" placeholder="搜索标题、标签或正文…" autocomplete="off">' +
        '</div>' +
        '<div class="search-modal-body" id="search-modal-body"></div>' +
        '<div class="search-modal-foot"><span>↑ ↓ 选择 · Enter 打开</span><span>Esc 关闭</span></div>' +
      '</div>';
    document.body.appendChild(el);

    var input = document.getElementById('search-modal-input');
    var body = document.getElementById('search-modal-body');

    function draw() {
      var q = input.value.trim().toLowerCase();
      if (!q) {
        searchResults = posts().slice(0, 8);
        body.innerHTML = '<div class="search-tip">输入关键词开始搜索，或浏览最近的文章。</div>' +
          renderResults();
        return;
      }
      searchResults = posts().filter(function (p) {
        var hay = (p.title + ' ' + p.excerpt + ' ' + (p.tags || []).join(' ') + ' ' +
          (p.categories || []).join(' ') + ' ' + plain(p.content)).toLowerCase();
        return hay.indexOf(q) !== -1;
      }).slice(0, 12);
      body.innerHTML = searchResults.length
        ? '<div class="search-tip">找到 ' + searchResults.length + ' 篇相关内容</div>' + renderResults()
        : '<div class="search-empty">没有找到符合的文章，换个关键词试试。</div>';
      searchIndex = -1;
    }

    function renderResults() {
      return '<div class="search-results">' + searchResults.map(function (p, i) {
        return '<a class="search-result' + (i === searchIndex ? ' active' : '') + '" ' +
          'href="' + postUrl(p) + '" data-i="' + i + '">' +
          '<span class="search-result-date">' + fmt(p.date) + '</span>' +
          '<span class="search-result-main"><strong>' + esc(p.title) + '</strong>' +
          '<span>' + esc(p.excerpt) + '</span></span>' +
          '<span class="search-result-arrow">↗</span>' +
        '</a>';
      }).join('') + '</div>';
    }

    function move(step) {
      var items = body.querySelectorAll('.search-result');
      if (!items.length) return;
      searchIndex = (searchIndex + step + items.length) % items.length;
      for (var i = 0; i < items.length; i++) items[i].classList.toggle('active', i === searchIndex);
      items[searchIndex].scrollIntoView({ block: 'nearest' });
    }

    input.addEventListener('input', draw);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
      else if (e.key === 'Enter') {
        var target = searchIndex >= 0 ? searchResults[searchIndex] : searchResults[0];
        if (target) window.location.href = postUrl(target);
      }
    });

    document.getElementById('search-modal-close').addEventListener('click', closeSearch);
    el.addEventListener('click', function (e) { if (e.target === el) closeSearch(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeSearch();
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        window.openSearch();
      }
    });

    draw();
  }

  function openSearch() {
    buildSearch();
    var el = document.getElementById('search-overlay');
    el.classList.add('open');
    var input = document.getElementById('search-modal-input');
    input.value = '';
    input.dispatchEvent(new Event('input'));
    setTimeout(function () { input.focus(); }, 40);
  }
  function closeSearch() {
    var el = document.getElementById('search-overlay');
    if (el) el.classList.remove('open');
  }
  window.openSearch = openSearch;

  /* ---------- 代码高亮与复制 ---------- */
  function initCodeBlocks(body) {
    var pres = body.querySelectorAll('pre.md-pre');
    for (var i = 0; i < pres.length; i++) {
      var pre = pres[i];
      var code = pre.querySelector('code');
      if (!code) continue;
      var lang = pre.getAttribute('data-lang');
      if (lang && !code.className) code.className = 'language-' + lang;

      if (!pre.querySelector('.code-copy')) {
        var btn = document.createElement('button');
        btn.className = 'code-copy';
        btn.type = 'button';
        btn.textContent = '复制';
        btn.addEventListener('click', function () {
          var text = this.parentNode.querySelector('code').textContent;
          var done = function () {
            var b = this; b.textContent = '已复制 ✓';
            setTimeout(function () { b.textContent = '复制'; }, 1800);
          }.bind(this);
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(done).catch(function () { fallbackCopy(text, done); });
          } else { fallbackCopy(text, done); }
        });
        pre.appendChild(btn);
      }
    }
    if (window.hljs) {
      try {
        body.querySelectorAll('pre code').forEach(function (block) {
          if (!block.classList.contains('hljs')) window.hljs.highlightElement(block);
        });
      } catch (e) { /* 高亮失败时保留纯文本 */ }
    }
  }
  function fallbackCopy(text, done) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { /* 忽略 */ }
    document.body.removeChild(ta);
  }

  /* ---------- 文章目录：桌面常驻右侧，窄屏折叠 ---------- */
  function initToc(body) {
    var heads = body.querySelectorAll('h2, h3, h4');
    var sidebar = document.getElementById('article-sidebar');
    if (!heads.length) {
      if (sidebar) sidebar.remove();
      var layout = body.closest('.article-layout');
      if (layout) layout.classList.add('no-toc');
      document.body.classList.add('no-toc-page');
      return;
    }

    document.body.classList.add('toc-page');

    var panel = document.createElement('nav');
    panel.className = 'toc-panel';
    panel.setAttribute('aria-label', '文章目录');
    panel.innerHTML =
      '<div class="toc-head">' +
        '<span class="toc-icon" aria-hidden="true"><i></i><i></i><i></i></span>' +
        '<strong class="toc-title">目录</strong>' +
        '<span class="toc-count">' + heads.length + '</span>' +
        '<button class="toc-close" type="button" aria-label="关闭">×</button>' +
      '</div>' +
      '<div class="toc-list"></div>';

    var links = [];
    var list = panel.querySelector('.toc-list');
    for (var i = 0; i < heads.length; i++) {
      var h = heads[i];
      var id = h.id || ('toc-' + i);
      if (!h.id) h.id = id;
      var a = document.createElement('a');
      a.className = 'toc-link level-' + h.tagName.toLowerCase();
      a.href = '#' + id;
      a.textContent = h.textContent.trim();
      list.appendChild(a);
      links.push(a);
    }

    if (sidebar) sidebar.appendChild(panel);
    else document.body.appendChild(panel);

    /* 当前章节高亮：取滚动位置上方最近的标题 */
    var ticking = false;
    function updateActive() {
      ticking = false;
      var offset = 150;
      var activeIndex = 0;
      for (var i = 0; i < heads.length; i++) {
        if (heads[i].getBoundingClientRect().top <= offset) activeIndex = i;
        else break;
      }
      for (var j = 0; j < links.length; j++) {
        links[j].classList.toggle('active', j === activeIndex);
        if (j === activeIndex) links[j].setAttribute('aria-current', 'location');
        else links[j].removeAttribute('aria-current');
      }
    }
    function onScroll() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateActive);
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    window.addEventListener('hashchange', updateActive);
    updateActive();

    /* 文章是动态渲染的，带 hash 打开时补做一次定位 */
    if (window.location.hash) {
      var hash = window.location.hash.slice(1);
      try { hash = decodeURIComponent(hash); } catch (e) { /* 保留原始 hash */ }
      for (var k = 0; k < heads.length; k++) {
        if (heads[k].id === hash) {
          setTimeout(function (target) {
            target.scrollIntoView();
            updateActive();
          }, 60, heads[k]);
          break;
        }
      }
    }

    /* 窄屏折叠按钮：桌面隐藏，目录卡片直接在侧栏中展示 */
    var toggle = document.createElement('button');
    toggle.className = 'toc-toggle';
    toggle.type = 'button';
    toggle.setAttribute('aria-label', '目录');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.innerHTML = '<span class="toc-icon" aria-hidden="true"><i></i><i></i><i></i></span>' +
      '<span>目录</span>';
    document.body.appendChild(toggle);

    function setOpen(open) {
      panel.classList.toggle('open', open);
      document.body.classList.toggle('toc-open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    toggle.addEventListener('click', function (e) {
      e.stopPropagation();
      setOpen(!panel.classList.contains('open'));
    });
    panel.querySelector('.toc-close').addEventListener('click', function () { setOpen(false); });
    panel.addEventListener('click', function (e) {
      var a = e.target.closest('a');
      if (a) setOpen(false);
    });
    document.addEventListener('click', function (e) {
      if (panel.classList.contains('open') && !panel.contains(e.target) && !toggle.contains(e.target)) {
        setOpen(false);
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setOpen(false);
    });
  }

  /* ---------- 赞助按钮 ---------- */
  function initShare(host) {
    var bottom = host.querySelector('.article-bottom');
    if (!bottom) return;

    /* 赞助按钮：位于标签之后，上一篇/下一篇之前 */
    var donateRow = document.createElement('div');
    donateRow.className = 'donate-row';
    donateRow.innerHTML = donateButtonHtml();
    bottom.insertBefore(donateRow, bottom.querySelector('.post-nav'));
  }

  /* ---------- 站点信息卡（对应 Butterfly 侧栏） ---------- */
  function initSiteCards(host) {
    var all = posts();
    var tags = {}, cats = {};
    all.forEach(function (p) {
      (p.tags || []).forEach(function (t) { tags[t] = (tags[t] || 0) + 1; });
      (p.categories || []).forEach(function (c) { cats[c] = (cats[c] || 0) + 1; });
    });

    var html = '<section class="site-cards wide">' +
      '<div class="site-card-block">' +
        '<span class="eyebrow">About the site</span>' +
        '<h3>' + esc(D.site && D.site.title || 'Gin') + '</h3>' +
        '<p>' + esc(D.site && D.site.description || '') + '</p>' +
        '<div class="site-card-stats">' +
          '<div><strong>' + all.length + '</strong><span>文章</span></div>' +
          '<div><strong>' + Object.keys(tags).length + '</strong><span>标签</span></div>' +
          '<div><strong>' + Object.keys(cats).length + '</strong><span>分类</span></div>' +
        '</div>' +
      '</div>' +
      '<div class="site-card-block">' +
        '<span class="eyebrow">Follow me</span>' +
        '<h3>社交链接</h3>' +
        '<div class="social-links">' +
          (D.socials || []).map(function (s) {
            return '<a href="' + esc(s.url) + '" target="_blank" rel="noopener" title="' + esc(s.name) + '" aria-label="' + esc(s.name) + '">' +
              (s.image
                ? '<img src="' + esc(s.image) + '" alt="" aria-hidden="true">'
                : '<span aria-hidden="true">' + esc(String(s.name || '').charAt(0)) + '</span>') +
              '</a>';
          }).join('') +
        '</div>' +
      '</div>' +
      '<div class="site-card-block">' +
        '<span class="eyebrow">Notice</span>' +
        '<h3>' + esc(D.notice && D.notice.title || '公告') + '</h3>' +
        '<p>' + esc(D.notice && D.notice.text || '') + '</p>' +
        (D.notice && D.notice.qr ? '<img class="notice-qr" src="' + esc(D.notice.qr) + '" alt="公告二维码">' : '') +
      '</div>' +
      '<div class="site-card-block">' +
        '<span class="eyebrow">Recent posts</span>' +
        '<h3>最新文章</h3>' +
        '<div class="recent-list">' +
          all.slice(0, 5).map(function (p) {
            return '<a href="' + postUrl(p) + '"><strong>' + esc(p.title) + '</strong>' +
              '<time>' + fmt(p.date) + '</time></a>';
          }).join('') +
        '</div>' +
      '</div>' +
    '</section>';

    host.insertAdjacentHTML('beforeend', html);
  }

  /* ---------- 关于页：社交链接 + 公众号（左右双栏） ---------- */
  function initAboutConnect() {
    var root = document.getElementById('about-connect');
    if (!root) return;

    var list = document.getElementById('about-social-list');
    if (list) {
      list.innerHTML = (D.socials || []).map(function (s) {
        return '<a class="connect-social-bubble" href="' + esc(s.url) + '" target="_blank" rel="noopener" title="' + esc(s.name) + '" aria-label="' + esc(s.name) + '">' +
          (s.image
            ? '<img src="' + esc(s.image) + '" alt="" aria-hidden="true">'
            : '<span aria-hidden="true">' + esc(String(s.name || '').charAt(0)) + '</span>') +
          '</a>';
      }).join('');
    }

    var qr = document.getElementById('about-wechat-qr');
    if (qr && D.notice && D.notice.qr) qr.src = D.notice.qr;

    var name = document.getElementById('about-wechat-name');
    if (name) name.textContent = (D.notice && D.notice.name) || '';

    var desc = document.getElementById('about-wechat-desc');
    if (desc) desc.textContent = (D.notice && D.notice.text) || '';
  }

  /* ---------- 顶部导航：下滑收起、上滑展开 ---------- */
  function initAutoHideHeader() {
    var header = document.querySelector('.site-header');
    if (!header) return;

    var lastY = Math.max(window.scrollY, 0);
    var ticking = false;
    var MIN_DELTA = 4;   // 忽略细微抖动
    var REVEAL_TOP = 90; // 接近页面顶部时始终显示

    function update() {
      var y = Math.max(window.scrollY, 0);
      var delta = y - lastY;
      if (y <= REVEAL_TOP || delta < -MIN_DELTA) {
        header.classList.remove('is-hidden');
      } else if (delta > MIN_DELTA) {
        header.classList.add('is-hidden');
      }
      lastY = y;
      ticking = false;
    }

    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      if (window.requestAnimationFrame) window.requestAnimationFrame(update);
      else setTimeout(update, 16);
    }, { passive: true });
  }
  initAutoHideHeader();

  /* ---------- 导航栏下拉菜单（「分类」与「书架」通用） ---------- */
  var navDropdownClosers = [];

  function createNavDropdown(opts) {
    var nav = document.querySelector('.nav-bar');
    if (!nav) return;

    (opts.removeHrefs || []).forEach(function (href) {
      var extra = nav.querySelector('a[href="' + href + '"]');
      if (extra) extra.remove();
    });

    var anchor = nav.querySelector('a[href="' + opts.anchorHref + '"]');
    if (!anchor) return;

    var page = document.body.getAttribute('data-page') || '';
    var isGroupActive = opts.activePages.indexOf(page) !== -1;

    var trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'nav-dropdown-trigger' + (isGroupActive ? ' active' : '');
    trigger.setAttribute('aria-haspopup', 'menu');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.innerHTML = '<span>' + opts.label + '</span><svg class="nav-caret" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5"/></svg>';
    anchor.parentNode.replaceChild(trigger, anchor);

    var menu = document.createElement('div');
    menu.className = 'nav-dropdown-menu';
    menu.setAttribute('role', 'menu');
    menu.innerHTML = opts.items.map(function (it) {
      var active = it.pages.indexOf(page) !== -1;
      return '<a class="nav-dropdown-item' + (active ? ' active' : '') + '" href="' + it.href + '" role="menuitem">' + it.label + '</a>';
    }).join('');
    document.body.appendChild(menu);

    function positionMenu() {
      var rect = trigger.getBoundingClientRect();
      var menuW = Math.max(menu.offsetWidth, 128);
      var left = rect.left + (rect.width - menuW) / 2;
      left = Math.max(12, Math.min(left, window.innerWidth - menuW - 12));
      menu.style.left = Math.round(left) + 'px';
      menu.style.top = Math.round(rect.bottom + 10) + 'px';
    }

    function setOpen(open) {
      if (open) {
        navDropdownClosers.forEach(function (closeFn) { closeFn(); });
        positionMenu();
        menu.classList.add('open');
        trigger.classList.add('is-open');
        trigger.setAttribute('aria-expanded', 'true');
        if (window.I18N && window.I18N.refresh) window.I18N.refresh();
      } else {
        menu.classList.remove('open');
        trigger.classList.remove('is-open');
        trigger.setAttribute('aria-expanded', 'false');
      }
    }
    navDropdownClosers.push(function () { setOpen(false); });

    trigger.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      setOpen(!menu.classList.contains('open'));
    });

    document.addEventListener('click', function (e) {
      if (!menu.classList.contains('open')) return;
      if (!menu.contains(e.target) && !trigger.contains(e.target)) setOpen(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('open')) setOpen(false);
    });
    window.addEventListener('scroll', function () {
      if (menu.classList.contains('open')) setOpen(false);
    }, { passive: true });
    window.addEventListener('resize', function () {
      if (menu.classList.contains('open')) positionMenu();
    });
  }

  createNavDropdown({
    anchorHref: 'categories.html',
    removeHrefs: ['tags.html'],
    label: '分类',
    activePages: ['categories', 'tags'],
    items: [
      { label: '分类页', href: 'categories.html', pages: ['categories'] },
      { label: '标签页', href: 'tags.html', pages: ['tags'] }
    ]
  });

  createNavDropdown({
    anchorHref: 'books.html',
    removeHrefs: ['podcasts.html'],
    label: '书架',
    activePages: ['books', 'no-review', 'podcasts'],
    items: [
      { label: '书架', href: 'books.html', pages: ['books', 'no-review'] },
      { label: '播客', href: 'podcasts.html', pages: ['podcasts'] }
    ]
  });

  /* ---------- 字号大小调整（位于中英文切换按钮左侧） ---------- */
  var FONT_SCALE_KEY = 'gin-font-scale';
  var FONT_SCALES = [0.8, 0.9, 1.0, 1.1, 1.2, 1.3];

  function getSavedFontScale() {
    try {
      var v = parseFloat(localStorage.getItem(FONT_SCALE_KEY));
      if (FONT_SCALES.indexOf(v) !== -1) return v;
    } catch (e) {}
    return 1.0;
  }

  function applyFontScale(scale) {
    document.documentElement.style.setProperty('--font-scale', String(scale));
    try { localStorage.setItem(FONT_SCALE_KEY, String(scale)); } catch (e) {}
  }

  function initFontSize() {
    if (document.getElementById('font-size-toggle')) return;
    var tools = document.querySelector('.header-tools');
    if (!tools) return;

    var current = getSavedFontScale();
    applyFontScale(current);

    var trigger = document.createElement('button');
    trigger.id = 'font-size-toggle';
    trigger.className = 'font-size-toggle';
    trigger.type = 'button';
    trigger.setAttribute('aria-label', '调整字号');
    trigger.setAttribute('title', '调整字号');
    trigger.setAttribute('aria-haspopup', 'menu');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.textContent = 'Aa';

    var menu = document.createElement('div');
    menu.className = 'font-size-menu';
    menu.setAttribute('role', 'dialog');
    menu.setAttribute('aria-label', '调整字号');
    menu.innerHTML =
      '<div class="font-size-controls">' +
        '<button type="button" class="font-size-step" data-dir="-1" aria-label="缩小字号">A-</button>' +
        '<span class="font-size-value">' + Math.round(current * 100) + '%</span>' +
        '<button type="button" class="font-size-step" data-dir="1" aria-label="放大字号">A+</button>' +
      '</div>' +
      '<button type="button" class="font-size-reset">重置</button>';
    document.body.appendChild(menu);

    var valEl = menu.querySelector('.font-size-value');
    var decBtn = menu.querySelector('[data-dir="-1"]');
    var incBtn = menu.querySelector('[data-dir="1"]');
    var resetBtn = menu.querySelector('.font-size-reset');

    function syncUI() {
      var idx = FONT_SCALES.indexOf(current);
      if (idx === -1) idx = 2;
      valEl.textContent = Math.round(current * 100) + '%';
      decBtn.disabled = idx <= 0;
      incBtn.disabled = idx >= FONT_SCALES.length - 1;
      resetBtn.disabled = current === 1.0;
    }
    syncUI();

    function positionMenu() {
      var rect = trigger.getBoundingClientRect();
      var menuW = Math.max(menu.offsetWidth, 164);
      var left = rect.right - menuW;
      left = Math.max(12, Math.min(left, window.innerWidth - menuW - 12));
      menu.style.left = Math.round(left) + 'px';
      menu.style.top = Math.round(rect.bottom + 10) + 'px';
    }

    function setOpen(open) {
      if (open) {
        navDropdownClosers.forEach(function (closeFn) { closeFn(); });
        positionMenu();
        menu.classList.add('open');
        trigger.classList.add('is-open');
        trigger.setAttribute('aria-expanded', 'true');
        if (window.I18N && window.I18N.refresh) window.I18N.refresh();
      } else {
        menu.classList.remove('open');
        trigger.classList.remove('is-open');
        trigger.setAttribute('aria-expanded', 'false');
      }
    }
    navDropdownClosers.push(function () { setOpen(false); });

    trigger.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      setOpen(!menu.classList.contains('open'));
    });

    menu.addEventListener('click', function (e) {
      var step = e.target.closest('.font-size-step');
      if (step) {
        var dir = Number(step.getAttribute('data-dir'));
        var idx = FONT_SCALES.indexOf(current);
        if (idx === -1) idx = 2;
        var nextIdx = Math.max(0, Math.min(FONT_SCALES.length - 1, idx + dir));
        current = FONT_SCALES[nextIdx];
        applyFontScale(current);
        syncUI();
        return;
      }
      if (e.target.closest('.font-size-reset')) {
        current = 1.0;
        applyFontScale(current);
        syncUI();
      }
    });

    document.addEventListener('click', function (e) {
      if (!menu.classList.contains('open')) return;
      if (!menu.contains(e.target) && !trigger.contains(e.target)) setOpen(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('open')) setOpen(false);
    });
    window.addEventListener('scroll', function () {
      if (menu.classList.contains('open')) setOpen(false);
    }, { passive: true });
    window.addEventListener('resize', function () {
      if (menu.classList.contains('open')) positionMenu();
    });

    function mount() {
      if (trigger.parentNode) return;
      var langBtn = document.getElementById('lang-toggle');
      if (langBtn && langBtn.parentNode === tools) {
        tools.insertBefore(trigger, langBtn);
      } else {
        tools.insertBefore(trigger, tools.firstChild);
      }
    }

    mount();
    if (!document.getElementById('lang-toggle')) {
      document.addEventListener('i18n-ready', function () {
        var langBtn = document.getElementById('lang-toggle');
        if (langBtn && langBtn.parentNode === tools && trigger.nextSibling !== langBtn) {
          tools.insertBefore(trigger, langBtn);
        }
      }, { once: true });
    }
  }
  initFontSize();

  /* ---------- 各子页面头部右侧装饰卡片升级（跳过已有图片的页面） ---------- */
  function initPageHeadSide() {
    var sides = document.querySelectorAll('.page-head-side:not(.page-head-media)');
    if (!sides.length) return;
    var page = document.body.getAttribute('data-page') || '';
    var configs = {
      archives: {
        label: 'TIMELINE',
        sub: new Date().getFullYear(),
        svg: '<circle cx="60" cy="60" r="44" stroke-opacity="0.16"/>' +
             '<circle cx="60" cy="60" r="30" stroke-opacity="0.28" stroke-dasharray="4 4"/>' +
             '<line x1="60" y1="16" x2="60" y2="104" stroke-opacity="0.2"/>' +
             '<circle cx="60" cy="40" r="3.5" fill="currentColor" stroke="none"/>' +
             '<circle cx="60" cy="62" r="3.5" fill="currentColor" fill-opacity="0.55" stroke="none"/>' +
             '<circle cx="60" cy="82" r="2.5" fill="currentColor" fill-opacity="0.35" stroke="none"/>'
      },
      categories: {
        label: 'TOPICS',
        sub: 'INDEX',
        svg: '<rect x="26" y="26" width="28" height="28" rx="7" stroke-opacity="0.32"/>' +
             '<rect x="66" y="26" width="28" height="28" rx="7" stroke-opacity="0.18"/>' +
             '<rect x="26" y="66" width="28" height="28" rx="7" stroke-opacity="0.18"/>' +
             '<rect x="66" y="66" width="28" height="28" rx="7" stroke-opacity="0.38" fill="currentColor" fill-opacity="0.06"/>'
      },
      tags: {
        label: 'TAGS',
        sub: 'CLOUD',
        svg: '<line x1="42" y1="24" x2="36" y2="96" stroke-opacity="0.3"/>' +
             '<line x1="84" y1="24" x2="78" y2="96" stroke-opacity="0.3"/>' +
             '<line x1="22" y1="45" x2="98" y2="45" stroke-opacity="0.22"/>' +
             '<line x1="22" y1="75" x2="98" y2="75" stroke-opacity="0.22"/>'
      },
      books: {
        label: 'READING',
        sub: 'SHELF',
        svg: '<rect x="26" y="34" width="14" height="58" rx="3" stroke-opacity="0.22"/>' +
             '<rect x="46" y="24" width="16" height="68" rx="3" stroke-opacity="0.38" fill="currentColor" fill-opacity="0.05"/>' +
             '<rect x="68" y="30" width="14" height="62" rx="3" stroke-opacity="0.26"/>' +
             '<line x1="18" y1="92" x2="102" y2="92" stroke-opacity="0.32"/>'
      },
      podcasts: {
        label: 'ON AIR',
        sub: 'AUDIO',
        svg: '<line x1="30" y1="52" x2="30" y2="68" stroke-width="3" stroke-linecap="round" stroke-opacity="0.25"/>' +
             '<line x1="45" y1="36" x2="45" y2="84" stroke-width="3" stroke-linecap="round" stroke-opacity="0.45"/>' +
             '<line x1="60" y1="24" x2="60" y2="96" stroke-width="3" stroke-linecap="round" stroke-opacity="0.65"/>' +
             '<line x1="75" y1="40" x2="75" y2="80" stroke-width="3" stroke-linecap="round" stroke-opacity="0.4"/>' +
             '<line x1="90" y1="50" x2="90" y2="70" stroke-width="3" stroke-linecap="round" stroke-opacity="0.25"/>'
      },
      links: {
        label: 'NETWORK',
        sub: 'SOCIAL',
        svg: '<circle cx="60" cy="60" r="40" stroke-opacity="0.16" stroke-dasharray="3 5"/>' +
             '<circle cx="60" cy="60" r="20" stroke-opacity="0.28"/>' +
             '<circle cx="60" cy="20" r="4" fill="currentColor" fill-opacity="0.6" stroke="none"/>' +
             '<circle cx="96" cy="70" r="4" fill="currentColor" fill-opacity="0.45" stroke="none"/>' +
             '<circle cx="28" cy="82" r="3.5" fill="currentColor" fill-opacity="0.35" stroke="none"/>'
      },
      guestbook: {
        label: 'SAY HI',
        sub: 'NOTES',
        svg: '<rect x="20" y="34" width="80" height="54" rx="10" stroke-opacity="0.3"/>' +
             '<path d="M22 40 60 66 98 40" stroke-opacity="0.38" stroke-linejoin="round"/>'
      }
    };
    var cfg = configs[page] || configs.archives;
    for (var i = 0; i < sides.length; i++) {
      var side = sides[i];
      side.classList.add('side-editorial-card');
      side.innerHTML =
        '<svg class="side-emblem-svg" viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true">' +
          cfg.svg +
        '</svg>' +
        '<div class="side-editorial-meta">' +
          '<span class="side-editorial-label">' + cfg.label + '</span>' +
          '<strong class="side-editorial-sub">' + cfg.sub + '</strong>' +
        '</div>';
    }
  }
  initPageHeadSide();


  /* ---------- 启动 ---------- */
  /* posts-ready 事件与超时兜底都可能触发 boot，必须去重，
     否则文章页的分享栏、站点信息卡、目录会被渲染两遍。 */
  var booted = false;
  function boot() {
    if (booted) return;
    booted = true;

    initAboutConnect();

    var host = document.getElementById('article-root');
    if (host) {
      var body = host.querySelector('.article-body');
      if (body) {
        initCodeBlocks(body);
        initToc(body);
        var slug = new URLSearchParams(window.location.search).get('slug');
        var post = posts().find(function (p) { return p.slug === slug; });
        if (post) {
          initShare(host, post);
        }
      }
    }
  }

  /* ---------- 外部链接拦截：统一进入跳转确认页 ---------- */
  function getRedirectBase() {
    var scripts = document.getElementsByTagName('script');
    for (var i = 0; i < scripts.length; i++) {
      var src = scripts[i].getAttribute('src') || '';
      if (src.indexOf('assets/js/enhance.js') !== -1) {
        return src.replace(/assets\/js\/enhance\.js(?:\?.*)?$/, '') + 'redirect.html';
      }
    }
    return 'redirect.html';
  }

  function isExternalHttpUrl(rawHref, baseHref) {
    var trimmed = String(rawHref || '').trim();
    if (!trimmed || trimmed.charAt(0) === '#') return null;
    if (/^(mailto:|tel:|javascript:|data:)/i.test(trimmed)) return null;
    var parsed;
    try {
      parsed = new URL(trimmed, baseHref || window.location.href);
    } catch (err) {
      return null;
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    if (parsed.origin === window.location.origin) return null;
    if (/\/redirect\.html$/i.test(parsed.pathname) && parsed.searchParams.has('url')) return null;
    return parsed.href;
  }

  function rewriteLink(link, redirectBase) {
    if (!link || link.nodeType !== 1) return;
    if (link.hasAttribute('data-no-redirect') || link.hasAttribute('download')) return;
    if (link.hasAttribute('data-external-url')) return;
    var extUrl = isExternalHttpUrl(link.getAttribute('href'), window.location.href);
    if (!extUrl) return;
    link.setAttribute('data-external-url', extUrl);
    link.setAttribute('href', redirectBase + '?url=' + encodeURIComponent(extUrl));
    link.removeAttribute('target');
  }

  function rewriteExternalLinks(root, redirectBase) {
    if (!root || !root.querySelectorAll) return;
    var links = root.querySelectorAll('a[href]');
    for (var i = 0; i < links.length; i++) {
      rewriteLink(links[i], redirectBase);
    }
  }

  function initExternalRedirect() {
    if (document.body.getAttribute('data-page') === 'redirect') return;
    var redirectBase = getRedirectBase();

    rewriteExternalLinks(document, redirectBase);

    if (window.MutationObserver) {
      var mo = new MutationObserver(function (mutations) {
        for (var i = 0; i < mutations.length; i++) {
          var added = mutations[i].addedNodes;
          for (var j = 0; j < added.length; j++) {
            var node = added[j];
            if (node.nodeType !== 1) continue;
            if (node.matches && node.matches('a[href]')) rewriteLink(node, redirectBase);
            rewriteExternalLinks(node, redirectBase);
          }
        }
      });
      mo.observe(document.body, { childList: true, subtree: true });
    }

    document.addEventListener('click', function (e) {
      if (e.defaultPrevented) return;
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

      var el = e.target && e.target.nodeType === 1 ? e.target : (e.target && e.target.parentElement);
      var link = el && el.closest ? el.closest('a[href]') : null;
      if (!link) return;
      if (link.hasAttribute('data-no-redirect') || link.hasAttribute('download')) return;

      var extUrl = link.getAttribute('data-external-url') || isExternalHttpUrl(link.getAttribute('href'), window.location.href);
      if (!extUrl) return;

      e.preventDefault();
      e.stopPropagation();
      window.location.href = redirectBase + '?url=' + encodeURIComponent(extUrl);
    }, true);
  }
  initExternalRedirect();

  /* 只有文章页需要等文章数据；关于页等非文章页立即渲染社交链接/二维码 */
  if (window.POSTS_READY || !document.getElementById('article-root')) boot();
  else {
    document.addEventListener('posts-ready', boot, { once: true });
    setTimeout(boot, 3000);
  }
})();
