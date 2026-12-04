/* ============================================================
   站点交互逻辑
   ============================================================ */
(function () {
  'use strict';

  var booted = false;
  function boot() {
    if (booted) return;
    booted = true;

  var posts = window.POSTS || [];

  /* ---------- 通用功能 ---------- */

  var themeToggle = document.getElementById('theme-toggle');
  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      var next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('theme', next);
    });
  }

  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  var searchJump = document.getElementById('search-jump');
  if (searchJump) {
    searchJump.addEventListener('click', function () {
      if (window.openSearch) { window.openSearch(); return; }
      var input = document.getElementById('search-input');
      if (!input) { window.location.href = 'index.html'; return; }
      var target = document.getElementById('posts');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setTimeout(function () { input.focus(); }, 450);
    });
  }

  var progressBar = document.getElementById('progress-bar');
  if (progressBar && document.querySelector('.article-body')) {
    function updateProgress() {
      var scrollable = document.documentElement.scrollHeight - window.innerHeight;
      var ratio = scrollable > 0 ? Math.min(window.scrollY / scrollable, 1) : 0;
      progressBar.style.width = (ratio * 100) + '%';
    }
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress);
    updateProgress();
  }

  /* ---------- 工具函数 ---------- */

  function formatDate(iso) { return iso.replace(/-/g, '.'); }

  function plainText(html) {
    var div = document.createElement('div');
    div.innerHTML = html;
    return div.textContent || '';
  }

  function readingMinutes(post) {
    return Math.max(1, Math.round(plainText(post.content).replace(/\s/g, '').length / 400));
  }

  function wordCount(post) {
    return plainText(post.content).replace(/\s/g, '').length;
  }

  function postUrl(post) { return 'post.html?slug=' + encodeURIComponent(post.slug); }

  /* 把图片路径中的空格/中文逐段编码，保证 file:// 与 http 下都能加载 */
  function imgSrc(url) {
    return String(url || '').split('/').map(function (seg) { return encodeURIComponent(seg); }).join('/');
  }

  /* ---------- 首页：精选拼贴 ---------- */

  var featureCard = document.getElementById('feature-card');
  if (featureCard) {
    if (posts.length) {
      var lead = posts[0];
      featureCard.href = postUrl(lead);
      featureCard.innerHTML =
        '<span class="eyebrow">最新文章 / Latest</span>' +
        '<h2>' + lead.title + '</h2>' +
        '<p>' + lead.excerpt + '</p>' +
        '<span class="read-more">阅读全文 →</span>';
    } else {
      featureCard.remove();
    }
  }

  var collage = document.getElementById('collage');
  if (collage) {
    var cards = posts.slice(1, 5);
    var types = ['a', 'b', 'c', 'd'];
    var photos = [null, 'assets/images/writer.jpg', null, 'assets/images/harvest.jpg'];
    var binary = '010011<br>101101<br>001010<br>110100<br>010111';

    cards.forEach(function (post, i) {
      var link = document.createElement('a');
      link.className = 'collage-card ' + types[i] + (photos[i] ? ' photo' : '');
      link.href = postUrl(post);

      if (photos[i]) {
        link.innerHTML =
          '<img src="' + photos[i] + '" alt="黑白摄影">' +
          '<div class="photo-caption">' +
            '<h3>' + post.title + '</h3>' +
            '<span class="card-date">' + formatDate(post.date) + ' · ' + readingMinutes(post) + ' 分钟阅读</span>' +
          '</div>';
      } else if (types[i] === 'c') {
        link.innerHTML =
          '<div class="binary">' + binary + '</div>' +
          '<span class="accent accent-red"></span>' +
          '<div class="card-inner">' +
            '<div><span class="card-date">' + formatDate(post.date) + '</span>' +
            '<h3>' + post.title + '</h3><p>' + post.excerpt + '</p></div>' +
            '<span class="eyebrow">Read →</span>' +
          '</div>';
      } else {
        link.innerHTML =
          '<div class="card-inner">' +
            '<div><span class="eyebrow">' + (post.tags[0] || 'Note') + '</span>' +
            '<h3>' + post.title + '</h3><p>' + post.excerpt + '</p></div>' +
            '<span class="card-date">' + formatDate(post.date) + ' · ' + readingMinutes(post) + ' 分钟阅读</span>' +
          '</div>';
      }
      collage.appendChild(link);
    });

    var aboutCard = document.createElement('a');
    aboutCard.className = 'collage-card e';
    aboutCard.href = 'about.html';
    aboutCard.innerHTML =
      '<div class="binary">' + binary + '</div>' +
      '<span class="accent accent-blue"></span>' +
      '<div class="card-inner">' +
        '<div><span class="eyebrow">About</span>' +
        '<h3>关于我，以及这个站点</h3>' +
        '<p>一个关于设计、代码与日常观察的小站。写下那些值得停下来想一想的事情。</p></div>' +
        '<span class="eyebrow">了解更多 →</span>' +
      '</div>';
    collage.appendChild(aboutCard);
  }

  /* ---------- 首页：文章归档 ---------- */

  var postList = document.getElementById('post-list');
  if (postList) {
    var sorted = posts.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var tagParam = new URLSearchParams(window.location.search).get('tag');
    var activeTag = tagParam || '全部';
    var query = '';

    var allTags = [];
    posts.forEach(function (post) {
      post.tags.forEach(function (tag) {
        if (allTags.indexOf(tag) === -1) allTags.push(tag);
      });
    });

    var filtersEl = document.getElementById('filters');
    ['全部'].concat(allTags).forEach(function (tag) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'filter-chip' + (tag === activeTag ? ' active' : '');
      btn.textContent = tag;
      btn.addEventListener('click', function () {
        activeTag = tag;
        Array.prototype.forEach.call(filtersEl.children, function (child) {
          child.classList.toggle('active', child.textContent === tag);
        });
        render();
      });
      filtersEl.appendChild(btn);
    });

    var searchInput = document.getElementById('search-input');
    var searchTimer;
    searchInput.addEventListener('input', function () {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(function () {
        query = searchInput.value.trim().toLowerCase();
        render();
      }, 120);
    });

    function render() {
      var visible = sorted.filter(function (post) {
        var tagMatch = activeTag === '全部' || post.tags.indexOf(activeTag) !== -1;
        var haystack = (post.title + ' ' + post.excerpt + ' ' + post.tags.join(' ') + ' ' +
          (post.categories || []).join(' ') + ' ' + plainText(post.content)).toLowerCase();
        return tagMatch && (!query || haystack.indexOf(query) !== -1);
      });

      document.getElementById('post-count').textContent = '共 ' + visible.length + ' 篇';
      postList.innerHTML = '';

      if (!visible.length) {
        var empty = document.createElement('li');
        empty.className = 'empty-state';
        empty.textContent = posts.length ? '没有找到相关文章，换个关键词试试。' : '还没有文章，稍后再来看看。';
        postList.appendChild(empty);
        return;
      }

      visible.forEach(function (post) {
        var li = document.createElement('li');
        li.className = 'post-item';
        var tagsHtml = post.tags.map(function (tag) {
          return '<span class="post-tag">#' + tag + '</span>';
        }).join('');

        li.innerHTML =
          '<a class="post-link" href="' + postUrl(post) + '">' +
            '<span class="post-meta">' + formatDate(post.date) + '</span>' +
            '<span><span class="post-title">' + post.title + '</span>' +
            '<span class="post-excerpt">' + post.excerpt + '</span></span>' +
            '<span class="post-tags">' + tagsHtml + '</span>' +
          '</a>';
        postList.appendChild(li);
      });
    }

    render();
  }

  /* ---------- 文章页 ---------- */

  var articleRoot = document.getElementById('article-root');
  if (articleRoot) {
    var slug = new URLSearchParams(window.location.search).get('slug');
    var index = posts.findIndex(function (p) { return p.slug === slug; });
    var post = index !== -1 ? posts[index] : null;

    if (!post) {
      articleRoot.innerHTML =
        '<section class="article-top"><div class="article-head"><div class="article-head-main">' +
          '<a class="back-link" href="index.html">← 返回文章列表</a>' +
          '<span class="eyebrow">404</span>' +
          '<h1 class="article-title">这篇文章走丢了</h1>' +
          '<p style="color:var(--ink-soft)">也许链接已经失效，不如回到首页看看其他文章。</p>' +
        '</div></div></section>';
      document.title = '文章未找到 · Gin';
    } else {
      document.title = post.title + ' · Gin';
      var metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc) metaDesc.setAttribute('content', post.excerpt);

      var newer = index > 0 ? posts[index - 1] : null;
      var older = index < posts.length - 1 ? posts[index + 1] : null;

      function navItem(target, label, cls) {
        if (!target) {
          return '<div class="post-nav-item ' + cls + ' disabled">' +
            '<span class="post-nav-label">' + label + '</span>' +
            '<span class="post-nav-title">没有了</span></div>';
        }
        return '<a class="post-nav-item ' + cls + '" href="' + postUrl(target) + '">' +
          '<span class="post-nav-label">' + label + '</span>' +
          '<span class="post-nav-title">' + target.title + '</span></a>';
      }

      var tagsHtml = post.tags.map(function (tag) {
        return '<span class="post-tag">#' + tag + '</span>';
      }).join('');

      var coverHtml = post.cover
        ? '<figure class="article-cover"><img src="' + imgSrc(post.cover) + '" alt="' + post.title + '"></figure>'
        : '';

      articleRoot.innerHTML =
        '<section class="article-top fade-in">' +
          coverHtml +
          '<div class="article-head">' +
            '<div class="article-head-main">' +
              '<a class="back-link" href="index.html">← 返回文章列表</a>' +
              '<span class="eyebrow">' + (post.tags[0] || 'Note') + ' / Essay</span>' +
              '<h1 class="article-title">' + post.title + '</h1>' +
              '<div class="article-meta">' +
                '<span>' + formatDate(post.date) + '</span><span>·</span>' +
                '<span>' + readingMinutes(post) + ' 分钟阅读</span><span>·</span>' +
                '<span>' + wordCount(post) + ' 字</span>' +
              '</div>' +
            '</div>' +
            '<div class="article-head-side">' +
              '<div class="binary">010011<br>101101<br>001010<br>110100<br>010111<br>101001</div>' +
              '<span class="accent accent-pink"></span>' +
            '</div>' +
          '</div>' +
          '<div class="article-card"><div class="article-body">' + post.content + '</div></div>' +
          '<div class="article-bottom">' +
            '<div class="article-tags"><span class="eyebrow">Tags</span>' + tagsHtml + '</div>' +
            '<nav class="post-nav">' +
              navItem(newer, '← 上一篇', 'prev') +
              navItem(older, '下一篇 →', 'next') +
            '</nav>' +
          '</div>' +
        '</section>';
    }
  }

  }

  /* 文章相关页面等数据就绪后再渲染；其他页面立即启动，超时兜底避免空白页 */
  var needsPosts = !!(document.getElementById('article-root') ||
    document.getElementById('post-list') ||
    document.getElementById('feature-card') ||
    document.getElementById('collage'));
  if (!needsPosts || window.POSTS_READY) boot();
  else {
    document.addEventListener('posts-ready', boot, { once: true });
    setTimeout(boot, 3000);
  }
})();
