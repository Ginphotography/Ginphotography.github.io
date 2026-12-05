/* ============================================================
   页面内容挂载器 —— 把 content/<页面名>/*.md 自动显示到对应页面
   数据源：window.PAGE_CONTENT（由 tools/content.cjs 生成）
   兼容：静态托管下可退化为读取 content.json / 目录列表实时发现
   ============================================================ */
(function () {
  'use strict';

  var bust = '?t=' + Date.now();

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /* 当前页面标识：优先 body[data-page]，否则取文件名 */
  function pageKey() {
    var key = document.body && document.body.getAttribute('data-page');
    if (key) return key;
    var file = (location.pathname || '').split('/').pop() || 'index.html';
    key = file.replace(/\.html?$/i, '') || 'index';
    return key === '' ? 'index' : key;
  }

  function stripDuplicateTitle(html, title) {
    if (!title) return html;
    var re = /^\s*<h1[^>]*>([\s\S]*?)<\/h1>/i;
    var m = re.exec(html);
    if (!m) return html;
    var text = m[1].replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').trim();
    return text === String(title).trim() ? html.slice(m[0].length) : html;
  }

  function blockHtml(b) {
    var head = '';
    if (b.header !== false && (b.eyebrow || b.title)) {
      head = '<header class="md-block-head">' +
        (b.eyebrow ? '<span class="eyebrow">' + esc(b.eyebrow) + '</span>' : '') +
        (b.title ? '<h2 class="md-block-title">' + esc(b.title) + '</h2>' : '') +
        '</header>';
    }
    return '<article class="md-block' + (b.cls ? ' ' + esc(b.cls) : '') + '"' +
      (b.file ? ' data-source="' + esc(b.file) + '"' : '') + '>' +
      head + '<div class="article-body">' + stripDuplicateTitle(b.html || '', b.title) + '</div></article>';
  }

  function mount(blocks) {
    var host = document.getElementById('md-content');
    if (!host) return;
    if (!blocks || !blocks.length) { host.innerHTML = ''; return; }
    host.innerHTML = blocks.map(blockHtml).join('');
  }

  function fetchText(url) {
    return fetch(url, { cache: 'no-store' }).then(function (r) {
      return r.ok ? r.text() : null;
    }).catch(function () { return null; });
  }

  function namesFromListing(html) {
    var names = [], re = /<a[^>]+href=["']([^"']+)["'][^>]*>/gi, m;
    while ((m = re.exec(html))) {
      var href = m[1].split('?')[0].split('#')[0];
      try { href = decodeURIComponent(href); } catch (e) { /* 忽略 */ }
      if (!/\.md$/i.test(href)) continue;
      var name = href.split('/').pop();
      if (!name || /^[_.]/.test(name) || /^readme\.md$/i.test(name)) continue;
      if (names.indexOf(name) === -1) names.push(name);
    }
    return names;
  }

  function normalize(b) {
    return {
      page: b.page || '', file: b.file || '', title: b.title || '',
      eyebrow: b.eyebrow || '', order: Number(b.order || 0),
      cls: b.cls || '', header: b.header !== false, html: b.html || ''
    };
  }

  function fromRaw(raw, name) {
    if (!window.MD) return null;
    var res = window.MD.render(raw);
    var meta = res.meta || {};
    if (String(meta.draft || '').toLowerCase() === 'true') return null;
    var base = name.replace(/\.md$/i, '');
    var h1 = /^#\s+(.+)$/m.exec(raw);
    return normalize({
      title: String(meta.title || (h1 ? h1[1].trim() : base)),
      eyebrow: String(meta.eyebrow || ''),
      order: Number(meta.order || 0),
      cls: String(meta.class || ''),
      header: String(meta.header || '').toLowerCase() !== 'false',
      html: String(res.html).trim(),
      file: 'content/' + name
    });
  }

  /* 静态托管且没有预生成数据时：尝试目录列表实时发现（需服务器开启目录浏览） */
  function discover(page) {
    return fetchText('content/' + encodeURIComponent(page) + '/' + bust).then(function (html) {
      if (!html) return null;
      var names = namesFromListing(html);
      if (!names.length) return null;
      return Promise.all(names.map(function (name) {
        return fetchText('content/' + encodeURIComponent(page) + '/' + encodeURIComponent(name) + bust)
          .then(function (raw) { return raw == null ? null : fromRaw(raw, name); });
      })).then(function (blocks) {
        blocks = blocks.filter(Boolean).sort(function (a, b) { return a.order - b.order; });
        return blocks.length ? blocks : null;
      });
    }).catch(function () { return null; });
  }

  function boot() {
    var host = document.getElementById('md-content');
    if (!host) return;
    var page = pageKey();
    var pre = (window.PAGE_CONTENT || {})[page];
    if (pre && pre.length) { mount(pre.map(normalize)); return; }

    fetchText('assets/js/content.json' + bust).then(function (text) {
      var fromJson = null;
      if (text) {
        try {
          var all = JSON.parse(text);
          if (all && all[page] && all[page].length) fromJson = all[page].map(normalize);
        } catch (e) { /* 忽略 */ }
      }
      if (fromJson) { mount(fromJson); return null; }
      return discover(page);
    }).then(function (live) {
      if (live) mount(live);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else { boot(); }
})();
