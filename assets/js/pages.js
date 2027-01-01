/* ============================================================
   功能页面逻辑 —— 归档 / 标签 / 分类 / 友链 / 留言板 / 网站
   视觉沿用原站拼贴风，仅承载 Hexo 博客具备的功能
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
  function plainText(html) {
    var d = document.createElement('div');
    d.innerHTML = String(html || '');
    return d.textContent || '';
  }
  function readingMinutes(p) {
    return Math.max(1, Math.round(plainText(p.content).replace(/\s/g, '').length / 400));
  }
  function setStats() {
    var posts = window.POSTS || [];
    var tags = {}, cats = {};
    posts.forEach(function (p) {
      (p.tags || []).forEach(function (t) { tags[t] = (tags[t] || 0) + 1; });
      (p.categories || []).forEach(function (c) { cats[c] = (cats[c] || 0) + 1; });
    });
    [['stat-posts', posts.length], ['stat-tags', Object.keys(tags).length], ['stat-cats', Object.keys(cats).length]]
      .forEach(function (pair) {
        var el = document.getElementById(pair[0]);
        if (el) el.textContent = pair[1];
      });
  }

  var BINARY = '010011<br>101101<br>001010<br>110100<br>010111<br>101001';

  /* ---------- 归档 ---------- */
  function renderArchives() {
    var root = document.getElementById('page-root');
    if (!root) return;
    var posts = window.POSTS || [];
    var groups = {};
    posts.forEach(function (p) {
      var parts = String(p.date || '').split('-');
      var y = parts[0] || '未知';
      var m = parts[1] || '00';
      groups[y] = groups[y] || {};
      groups[y][m] = groups[y][m] || [];
      groups[y][m].push(p);
    });

    var years = Object.keys(groups).sort().reverse();
    if (!years.length) {
      root.innerHTML = '<div class="page-empty">还没有文章，稍后再来看看。</div>';
      return;
    }

    var html = '';
    years.forEach(function (y) {
      var months = Object.keys(groups[y]).sort().reverse();
      var total = months.reduce(function (n, m) { return n + groups[y][m].length; }, 0);
      html += '<section class="archive-year">' +
        '<div class="archive-year-head">' +
          '<span class="archive-year-num">' + esc(y) + '</span>' +
          '<span class="archive-year-meta">' + total + ' 篇文章</span>' +
        '</div>';
      months.forEach(function (m) {
        html += '<div class="archive-month">' +
          '<span class="archive-month-label">' + m + ' 月</span>' +
          '<ul class="archive-list">';
        groups[y][m].forEach(function (p) {
          html += '<li><a href="' + postUrl(p) + '">' +
            '<span class="archive-list-date">' + fmt(p.date) + '</span>' +
            '<span class="archive-list-title">' + esc(p.title) + '</span>' +
            '<span class="archive-list-arrow">↗</span>' +
          '</a></li>';
        });
        html += '</ul></div>';
      });
      html += '</section>';
    });
    root.innerHTML = html;
  }

  /* ---------- 标签 ---------- */
  function renderTags() {
    var root = document.getElementById('page-root');
    if (!root) return;
    var posts = window.POSTS || [];
    var counts = {};
    posts.forEach(function (p) {
      (p.tags || []).forEach(function (t) { counts[t] = (counts[t] || 0) + 1; });
    });
    var names = Object.keys(counts).sort(function (a, b) {
      return counts[b] - counts[a] || a.localeCompare(b, 'zh-CN');
    });
    if (!names.length) {
      root.innerHTML = '<div class="page-empty">还没有标签。</div>';
      return;
    }
    var max = Math.max.apply(null, names.map(function (n) { return counts[n]; }));
    var html = '<div class="tag-cloud">';
    names.forEach(function (name, i) {
      var scale = 1 + (counts[name] / max) * 0.35;
      html += '<a class="tag-cloud-item ' + (i % 4 === 0 ? 'featured' : '') + '" ' +
        'href="index.html?tag=' + encodeURIComponent(name) + '" ' +
        'style="font-size:' + scale.toFixed(2) + 'em">' +
        '<span class="tag-hash">#</span>' + esc(name) +
        '<sup>' + counts[name] + '</sup></a>';
    });
    html += '</div>';
    html += '<p class="page-hint">点击标签可在首页筛选对应文章。</p>';
    root.innerHTML = html;
  }

  /* ---------- 分类 ---------- */
  function renderCategories() {
    var root = document.getElementById('page-root');
    if (!root) return;
    var posts = window.POSTS || [];
    var groups = {};
    posts.forEach(function (p) {
      var cats = (p.categories || []).length ? p.categories : ['未分类'];
      cats.forEach(function (c) {
        groups[c] = groups[c] || [];
        groups[c].push(p);
      });
    });
    var names = Object.keys(groups).sort(function (a, b) {
      return groups[b].length - groups[a].length || a.localeCompare(b, 'zh-CN');
    });
    if (!names.length) {
      root.innerHTML = '<div class="page-empty">还没有分类。</div>';
      return;
    }
    var types = ['a', 'b', 'c', 'd', 'e'];
    var html = '<div class="category-grid">';
    names.forEach(function (name, i) {
      var list = groups[name];
      html += '<article class="category-card ' + types[i % types.length] + '">' +
        '<div class="card-inner">' +
          '<div>' +
            '<span class="eyebrow">Category / ' + list.length + ' 篇</span>' +
            '<h3>' + esc(name) + '</h3>' +
            '<ul class="category-posts">';
      list.forEach(function (p) {
        html += '<li><a href="' + postUrl(p) + '">' + esc(p.title) + '</a>' +
          '<span>' + fmt(p.date) + '</span></li>';
      });
      html += '</ul></div>' +
          '<span class="binary">' + BINARY + '</span>' +
          '<span class="accent ' + (i % 2 ? 'accent-pink' : 'accent-blue') + '"></span>' +
        '</div>' +
      '</article>';
    });
    html += '</div>';
    root.innerHTML = html;
  }

  /* ---------- 友链 ---------- */
  function renderLinks() {
    var root = document.getElementById('page-root');
    if (!root) return;
    var groups = D.links || [];
    if (!groups.length) {
      root.innerHTML = '<div class="page-empty">还没有友情链接。</div>';
      return;
    }
    var html = '';
    groups.forEach(function (g, gi) {
      html += '<section class="link-group">' +
        '<div class="link-group-head">' +
          '<span class="eyebrow">Links / 0' + (gi + 1) + '</span>' +
          '<h2>' + esc(g.title) + '</h2>' +
          (g.desc ? '<p>' + esc(g.desc) + '</p>' : '') +
        '</div>' +
        '<div class="link-grid">';
      (g.items || []).forEach(function (item) {
        html += '<a class="link-card" href="' + esc(item.url) + '" target="_blank" rel="noopener">' +
          '<span class="link-avatar">' +
            (item.avatar ? '<img src="' + esc(item.avatar) + '" alt="' + esc(item.name) + '">' :
              '<span>' + esc(String(item.name).charAt(0)) + '</span>') +
          '</span>' +
          '<span class="link-info">' +
            '<strong>' + esc(item.name) + '</strong>' +
            '<span>' + esc(item.desc || item.url) + '</span>' +
          '</span>' +
          '<span class="link-arrow">↗</span>' +
        '</a>';
      });
      html += '</div></section>';
    });
    root.innerHTML = html;
  }

  /* ---------- 我们（我的产品 / 个人团队产品） ---------- */
  function renderWebsites() {
    var root = document.getElementById('page-root');
    if (!root) return;
    var groups = [
      { eyebrow: 'Personal', title: '我的产品', items: D.websites || [], empty: '还没有个人产品。' },
      { eyebrow: 'Team', title: '个人团队产品', items: D.teamWebsites || [], empty: '即将上线，敬请期待。' }
    ];
    var html = '';
    groups.forEach(function (g) {
      html += '<section class="link-group">' +
        '<div class="link-group-head">' +
          '<span class="eyebrow">' + esc(g.eyebrow) + '</span>' +
          '<h2>' + esc(g.title) + '</h2>' +
        '</div>';
      if (!g.items.length) {
        html += '<div class="page-empty" style="padding:36px 0;">' + esc(g.empty) + '</div>';
      } else {
        html += '<div class="site-grid">';
        g.items.forEach(function (item, i) {
          html += '<a class="site-card" href="' + esc(item.url) + '" target="_blank" rel="noopener">' +
            '<span class="site-index">' + String(i + 1).padStart(2, '0') + '</span>' +
            '<span class="site-tag">' + esc(item.tag || 'Site') + '</span>' +
            '<strong>' + esc(item.name) + '</strong>' +
            '<span class="site-desc">' + esc(item.desc || '') + '</span>' +
            '<span class="site-url">' + esc(String(item.url).replace(/^https?:\/\//, '').replace(/\/$/, '')) + '</span>' +
            '<span class="site-arrow">↗</span>' +
          '</a>';
        });
        html += '</div>';
      }
      html += '</section>';
    });
    root.innerHTML = html;
  }

  /* ---------- 留言板 ---------- */
  var GUEST_KEY = 'gin-guestbook';
  var GUEST_LINES = [
    '有什么想问的？',
    '有什么想看的？',
    '有什么想吐槽？',
    '还有什么想跟我讨论的吗？'
  ];

  function loadGuests() {
    try {
      var raw = localStorage.getItem(GUEST_KEY);
      var list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (e) { return []; }
  }
  function saveGuests(list) {
    try { localStorage.setItem(GUEST_KEY, JSON.stringify(list)); } catch (e) { /* 忽略 */ }
  }
  function fmtTime(ts) {
    var d = new Date(ts);
    if (isNaN(d.getTime())) return '';
    function p(n) { return String(n).padStart(2, '0'); }
    return d.getFullYear() + '.' + p(d.getMonth() + 1) + '.' + p(d.getDate()) +
      ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  function renderGuestbook() {
    var root = document.getElementById('page-root');
    if (!root) return;

    var html = '<div class="guest-layout">' +
      '<div class="guest-envelope-wrap">' +
        '<button class="guest-envelope" id="guest-envelope" type="button" aria-label="打开信笺">' +
          '<span class="env-back"></span>' +
          '<span class="env-letter">' +
            '<span class="env-letter-lines">' +
              GUEST_LINES.map(function (line) { return '<span>' + esc(line) + '</span>'; }).join('') +
            '</span>' +
          '</span>' +
          '<span class="env-front"></span>' +
          '<span class="env-seal">G</span>' +
        '</button>' +
        '<p class="guest-hint">点击信封展开信笺</p>' +
      '</div>' +
      '<div class="guest-main">' +
        '<form class="guest-form" id="guest-form">' +
          '<div class="guest-form-head"><span class="eyebrow">Leave a message</span><h2>写下留言</h2></div>' +
          '<label class="guest-field"><span>昵称</span>' +
            '<input id="guest-name" type="text" maxlength="24" placeholder="怎么称呼你" required></label>' +
          '<label class="guest-field"><span>留言</span>' +
            '<textarea id="guest-text" rows="4" maxlength="500" placeholder="想说点什么……" required></textarea></label>' +
          '<div class="guest-form-foot">' +
            '<span class="guest-msg" id="guest-msg"></span>' +
            '<button class="md-btn" type="submit">投递留言 →</button>' +
          '</div>' +
        '</form>' +
        '<div class="guest-list-head"><span class="eyebrow">Messages</span>' +
          '<h2>留言墙 <span id="guest-count">0</span></h2></div>' +
        '<div class="guest-list" id="guest-list"></div>' +
      '</div>' +
    '</div>';

    root.innerHTML = html;

    var listEl = document.getElementById('guest-list');
    var countEl = document.getElementById('guest-count');
    var msgEl = document.getElementById('guest-msg');

    function draw() {
      var list = loadGuests().slice().reverse();
      countEl.textContent = list.length;
      if (!list.length) {
        listEl.innerHTML = '<div class="page-empty">还没有留言，来写第一条吧。</div>';
        return;
      }
      listEl.innerHTML = list.map(function (m) {
        return '<article class="guest-item">' +
          '<div class="guest-item-head">' +
            '<span class="guest-avatar">' + esc(String(m.name || '?').charAt(0)) + '</span>' +
            '<span><strong>' + esc(m.name) + '</strong>' +
            '<time>' + fmtTime(m.time) + '</time></span>' +
          '</div>' +
          '<p>' + esc(m.text).replace(/\n/g, '<br>') + '</p>' +
        '</article>';
      }).join('');
    }
    draw();

    var envelope = document.getElementById('guest-envelope');
    if (envelope) {
      envelope.addEventListener('click', function () {
        envelope.classList.toggle('open');
      });
    }

    document.getElementById('guest-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var name = document.getElementById('guest-name').value.trim();
      var text = document.getElementById('guest-text').value.trim();
      if (!name || !text) {
        msgEl.textContent = '请填写昵称和留言内容';
        return;
      }
      var list = loadGuests();
      list.push({ name: name, text: text, time: Date.now() });
      saveGuests(list);
      document.getElementById('guest-text').value = '';
      msgEl.textContent = '留言已投递 ✓';
      draw();
      if (envelope) envelope.classList.add('open');
      setTimeout(function () { msgEl.textContent = ''; }, 2600);
    });
  }

  /* ---------- 启动 ---------- */
  function boot() {
    setStats();
    var page = document.body.getAttribute('data-page');
    if (page === 'archives') renderArchives();
    else if (page === 'tags') renderTags();
    else if (page === 'categories') renderCategories();
    else if (page === 'links') renderLinks();
    else if (page === 'guestbook') renderGuestbook();
    else if (page === 'websites') renderWebsites();
  }

  if (window.POSTS_READY) boot();
  else {
    document.addEventListener('posts-ready', boot, { once: true });
    setTimeout(boot, 3000);
  }
})();
