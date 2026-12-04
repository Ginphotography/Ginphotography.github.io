/* 运行时发现文章：post/ 目录列表 → assets/js/posts.json → posts.js
   把 .md 放进 post/ 后刷新页面即可，无需手动编译。 */
(function () {
  'use strict';

  var bust = '?t=' + Date.now();

  function fetchText(url) {
    return fetch(url, { cache: 'no-store' }).then(function (r) {
      return r.ok ? r.text() : null;
    }).catch(function () { return null; });
  }

  function strip(html) {
    return String(html || '').replace(/<[^>]+>/g, ' ').replace(/&[a-zA-Z#0-9]+;/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }

  function toList(v) {
    if (!v) return [];
    return (Array.isArray(v) ? v : String(v).split(/[,，、]/)).map(function (s) {
      return String(s).replace(/^["']|["']$/g, '').trim();
    }).filter(Boolean);
  }

  function normalize(post) {
    var p = post || {};
    return {
      slug: String(p.slug || 'section'),
      title: String(p.title || '未命名'),
      date: String(p.date || ''),
      tags: toList(p.tags),
      categories: toList(p.categories),
      excerpt: String(p.excerpt || ''),
      cover: String(p.cover || ''),
      content: String(p.content || ''),
      source: p.source || ''
    };
  }

  function sortPosts(posts) {
    return posts.sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
  }

  function fromRaw(raw, name) {
    var res = window.MD.render(raw);
    var meta = res.meta || {};
    var base = name.replace(/\.md$/i, '');
    var dm = /^(\d{4}-\d{2}-\d{2})[-_ ]*/.exec(base);
    var fallbackName = dm ? base.slice(dm[0].length) : base;
    var h1 = /^#\s+(.+)$/m.exec(raw);
    var text = strip(res.html);
    return normalize({
      slug: window.MD.slugify(String(meta.slug || fallbackName)),
      title: String(meta.title || (h1 ? h1[1].trim() : fallbackName)),
      date: String(meta.date || (dm ? dm[1] : '')),
      tags: meta.tags || meta.tag,
      categories: meta.categories || meta.category,
      excerpt: String(meta.excerpt || meta.description || (text.length > 80 ? text.slice(0, 80) + '…' : text)),
      cover: String(meta.cover || ''),
      content: String(res.html).trim(),
      source: 'post/' + name
    });
  }

  function namesFromListing(html) {
    var names = [];
    var re = /<a[^>]+href=["']([^"']+)["'][^>]*>/gi;
    var m;
    while ((m = re.exec(html))) {
      var href = m[1].split('?')[0].split('#')[0];
      try { href = decodeURIComponent(href); } catch (e) { /* 忽略非法编码 */ }
      if (!/\.md$/i.test(href)) continue;
      var name = href.split('/').pop();
      if (!name || /^[_.]/.test(name) || /^readme\.md$/i.test(name)) continue;
      if (names.indexOf(name) === -1) names.push(name);
    }
    return names;
  }

  function fromDirectory() {
    return fetchText('post/' + bust).then(function (html) {
      if (!html) return null;
      var names = namesFromListing(html);
      if (!names.length) return null;
      return Promise.all(names.map(function (name) {
        return fetchText('post/' + encodeURIComponent(name) + bust).then(function (raw) {
          return raw == null ? null : fromRaw(raw, name);
        });
      })).then(function (posts) {
        posts = posts.filter(Boolean);
        return posts.length ? sortPosts(posts) : null;
      });
    }).catch(function () { return null; });
  }

  function fromJson() {
    return fetchText('assets/js/posts.json' + bust).then(function (text) {
      if (!text) return null;
      try {
        var data = JSON.parse(text);
        return Array.isArray(data) ? sortPosts(data.map(normalize)) : null;
      } catch (e) { return null; }
    });
  }

  function finish(posts) {
    window.POSTS = posts || [];
    window.POSTS_READY = true;
    document.dispatchEvent(new CustomEvent('posts-ready'));
  }

  var fallback = Array.isArray(window.POSTS) ? window.POSTS.map(normalize) : [];
  fromDirectory().then(function (posts) {
    if (posts) return finish(posts);
    return fromJson().then(function (json) { finish(json || fallback); });
  }).catch(function () { finish(fallback); });
})();
