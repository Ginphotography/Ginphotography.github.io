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

  /* ---------- 分享 ---------- */
  function initShare(host, post) {
    var bottom = host.querySelector('.article-bottom');
    if (!bottom) return;
    var url = window.location.href;
    var title = post.title + ' · ' + (D.site && D.site.author || 'Gin');
    var share = document.createElement('div');
    share.className = 'share-bar';
    share.innerHTML =
      '<span class="eyebrow">Share / 分享</span>' +
      '<div class="share-actions">' +
        '<button class="share-btn" data-share="copy" type="button">复制链接</button>' +
        '<a class="share-btn" target="_blank" rel="noopener" href="https://service.weibo.com/share/share.php?url=' +
          encodeURIComponent(url) + '&title=' + encodeURIComponent(title) + '">微博</a>' +
        '<a class="share-btn" target="_blank" rel="noopener" href="https://twitter.com/intent/tweet?url=' +
          encodeURIComponent(url) + '&text=' + encodeURIComponent(title) + '">X</a>' +
        '<a class="share-btn" href="mailto:?subject=' + encodeURIComponent(title) +
          '&body=' + encodeURIComponent(url) + '">邮件</a>' +
      '</div>';
    bottom.insertBefore(share, bottom.firstChild);

    /* 赞助按钮：位于分享栏、标签之后，上一篇/下一篇之前 */
    var donateRow = document.createElement('div');
    donateRow.className = 'donate-row';
    donateRow.innerHTML = donateButtonHtml();
    bottom.insertBefore(donateRow, bottom.querySelector('.post-nav'));

    share.querySelector('[data-share="copy"]').addEventListener('click', function () {
      var btn = this;
      var done = function () {
        btn.textContent = '已复制 ✓';
        setTimeout(function () { btn.textContent = '复制链接'; }, 1800);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(done).catch(function () { fallbackCopy(url, done); });
      } else { fallbackCopy(url, done); }
    });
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
          initSiteCards(host);
        }
      }
    }
  }

  /* 只有文章页需要等文章数据；关于页等非文章页立即渲染社交链接/二维码 */
  if (window.POSTS_READY || !document.getElementById('article-root')) boot();
  else {
    document.addEventListener('posts-ready', boot, { once: true });
    setTimeout(boot, 3000);
  }
})();
