/* markdown.js —— 站点 Markdown 封装（依赖 vendor/marked.min.js） */
(function (root, factory) {
  var isNode = typeof module === 'object' && module.exports;
  var marked = isNode ? require('./vendor/marked.min.js') : root.marked;
  var api = factory(marked);
  if (isNode) { module.exports = api; } else { root.MD = api; }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (marked) {
  'use strict';
  if (marked && typeof marked.parse !== 'function' && typeof marked === 'function') marked = { parse: marked };
  var heads = [];
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function slugify(s) {
    var out = String(s || '').trim().toLowerCase().replace(/<[^>]+>/g, '')
      .replace(/[\s\u3000]+/g, '-').replace(/[^\w\u3400-\u9fff-]/g, '')
      .replace(/-{2,}/g, '-').replace(/^-+|-+$/g, '');
    return out || 'section';
  }
  function unquote(v) {
    v = String(v == null ? '' : v).trim();
    if (v.length > 1) {
      var q = v.charAt(0);
      if ((q === '"' || q === "'") && v.charAt(v.length - 1) === q) return v.slice(1, -1);
    }
    return v;
  }
  function parseFrontMatter(text) {
    var meta = {}, src = String(text == null ? '' : text).replace(/^\uFEFF/, '');
    var m = /^(?:---|\+\+\+)[ \t]*\r?\n([\s\S]*?)\r?\n(?:---|\+\+\+)[ \t]*(?:\r?\n|$)/.exec(src);
    if (!m) return { meta: meta, body: src };
    m[1].split(/\r?\n/).forEach(function (line) {
      if (!line.trim() || /^\s*#/.test(line)) return;
      var kv = /^([A-Za-z0-9_.-]+)\s*:\s*([\s\S]*)$/.exec(line);
      if (!kv) return;
      var key = kv[1].toLowerCase(), raw = kv[2].trim(), val;
      if (/^\[[\s\S]*\]$/.test(raw)) {
        val = raw.slice(1, -1).split(',').map(unquote).filter(Boolean);
      } else if (key === 'tags' || key === 'tag' || key === 'categories') {
        val = raw.split(/[,\uFF0C\u3001]/).map(unquote).filter(Boolean);
      } else {
        val = unquote(raw);
      }
      meta[key] = val;
    });
    return { meta: meta, body: src.slice(m[0].length) };
  }
  var ready = false;
  function setup() {
    if (ready || !marked || typeof marked.setOptions !== 'function') return;
    var r = new marked.Renderer();
    r.heading = function (text, level, raw) {
      var plain = String(raw == null ? text : raw).replace(/<[^>]+>/g, '');
      var id = slugify(plain);
      heads.push({ level: level, text: plain, id: id });
      return '<h' + level + ' id="' + id + '">' + text + '</h' + level + '>\n';
    };
    r.code = function (code, info) {
      var lang = String(info || '').trim().split(/\s+/)[0];
      return '<pre class="md-pre"' + (lang ? ' data-lang="' + esc(lang) + '"' : '') + '><code>' + esc(code) + '</code></pre>\n';
    };
    marked.setOptions({ gfm: true, breaks: false, renderer: r });
    ready = true;
  }
  function render(text, options) {
    var opts = options || {};
    var fm = opts.frontMatter === false ? { meta: {}, body: String(text == null ? '' : text) } : parseFrontMatter(text);
    setup();
    heads = [];
    var html = (marked && typeof marked.parse === 'function') ? marked.parse(fm.body) : '<p>' + esc(fm.body) + '</p>';
    return { html: html, meta: fm.meta, headings: heads.slice(), body: fm.body };
  }
  function plain(html) {
    return String(html || '').replace(/<[^>]+>/g, ' ').replace(/&[a-zA-Z#0-9]+;/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  return {
    render: render,
    toHtml: function (text, options) { return render(text, options).html; },
    parseFrontMatter: parseFrontMatter,
    slugify: slugify,
    escape: esc,
    plain: plain
  };
});
