#!/usr/bin/env node
/* post/*.md -> assets/js/posts.js + assets/js/posts.json
   也可作为模块被本地服务器调用：node tools/md2html.cjs [--watch] [--html] */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const POSTS_DIR = path.join(ROOT, 'post');
const IMAGE_DIR = path.join(ROOT, 'image');
const OUT_JS = path.join(ROOT, 'assets', 'js', 'posts.js');
const OUT_JSON = path.join(ROOT, 'assets', 'js', 'posts.json');
const DIST = path.join(ROOT, 'dist');
const MD = require(path.join(ROOT, 'assets', 'js', 'markdown.js'));
const Pages = require('./page2html.cjs');

const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&[a-zA-Z#0-9]+;/g, ' ').replace(/\s+/g, ' ').trim();
const list = v => !v ? [] : (Array.isArray(v) ? v : String(v).split(/[,，、]/)).map(s => String(s).trim()).filter(Boolean);

function fromMd(file) {
  const full = path.join(POSTS_DIR, file);
  const raw = fs.readFileSync(full, 'utf8');
  const res = MD.render(raw);
  const meta = res.meta || {};
  const base = file.replace(/\.md$/i, '');
  const dm = /^(\d{4}-\d{2}-\d{2})[-_ ]*/.exec(base);
  const name = dm ? base.slice(dm[0].length) : base;
  const h1 = /^#\s+(.+)$/m.exec(raw);
  const title = String(meta.title || (h1 ? h1[1].trim() : name));
  const text = strip(res.html);
  const excerpt = String(meta.excerpt || meta.description || (text.length > 80 ? text.slice(0, 80) + '…' : text));
  const date = String(meta.date || (dm ? dm[1] : fs.statSync(full).mtime.toISOString().slice(0, 10))).replace(/\//g, '-');
  return {
    slug: MD.slugify(String(meta.slug || name)),
    title,
    date,
    tags: list(meta.tags || meta.tag),
    categories: list(meta.categories || meta.category),
    excerpt,
    cover: String(meta.cover || ''),
    content: String(res.html).trim(),
    source: 'post/' + file
  };
}

/* 收集 post/ 下所有 .md；目录即唯一文章来源 */
function collectPosts() {
  const files = fs.existsSync(POSTS_DIR)
    ? fs.readdirSync(POSTS_DIR).filter(f => /\.md$/i.test(f) && !/^[_.]/.test(f) && !/^readme\.md$/i.test(f)).sort()
    : [];
  return files.map(fromMd).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

function clean(post) {
  const o = {
    slug: post.slug,
    title: post.title,
    date: post.date,
    tags: post.tags || [],
    categories: post.categories || [],
    excerpt: post.excerpt,
    content: post.content
  };
  if (post.source) o.source = post.source;
  if (post.cover) o.cover = post.cover;
  return o;
}

function postsJs(posts) {
  const body = posts.map(p => '  ' + JSON.stringify(clean(p), null, 2).replace(/\n/g, '\n  ')).join(',\n\n');
  return '/* ⚠ 本文件由 tools/md2html.cjs 自动生成，请勿手改。\n' +
    '   写文章：把 .md 放进 post/，然后运行 npm run md */\n' +
    'window.POSTS = [\n\n' + body + '\n\n];\n';
}

function postsJson(posts) {
  return JSON.stringify(posts.map(clean), null, 2) + '\n';
}

function standalone(p, css) {
  return '<!DOCTYPE html>\n<html lang="zh-CN">\n<head>\n<meta charset="UTF-8">\n<meta name="viewport" content="width=device-width, initial-scale=1.0">\n' +
    '<title>' + MD.escape(p.title) + ' · Gin</title>\n<style>\n' + css + '\n</style>\n</head>\n<body class="md-standalone">\n' +
    '<article class="md-standalone-inner">\n<h1 class="article-title">' + MD.escape(p.title) + '</h1>\n' +
    '<div class="article-meta"><span>' + MD.escape(p.date) + '</span>' +
    ((p.tags || []).length ? '<span>·</span><span>' + MD.escape(p.tags.join(' / ')) + '</span>' : '') +
    '</div>\n<div class="article-body">\n' + p.content + '\n</div>\n</article>\n</body>\n</html>\n';
}

function build(options) {
  const opts = options || {};
  const posts = collectPosts();
  fs.mkdirSync(path.dirname(OUT_JS), { recursive: true });
  fs.writeFileSync(OUT_JS, postsJs(posts), 'utf8');
  fs.writeFileSync(OUT_JSON, postsJson(posts), 'utf8');
  if (opts.html) {
    fs.mkdirSync(DIST, { recursive: true });
    const css = ['assets/css/style.css', 'assets/css/markdown.css']
      .map(f => path.join(ROOT, f)).filter(fs.existsSync).map(f => fs.readFileSync(f, 'utf8')).join('\n');
    posts.forEach(p => fs.writeFileSync(path.join(DIST, p.slug + '.html'), standalone(p, css), 'utf8'));
    if (fs.existsSync(IMAGE_DIR)) fs.cpSync(IMAGE_DIR, path.join(DIST, 'image'), { recursive: true });
    console.log('✔ 已导出 ' + posts.length + ' 个独立 HTML 到 dist/（图片目录 image/ 已复制）');
  }
  console.log('✔ 编译 ' + posts.length + ' 篇 markdown → assets/js/posts.js + posts.json');
  Pages.build();
  return posts;
}

module.exports = { ROOT, POSTS_DIR, IMAGE_DIR, OUT_JS, OUT_JSON, collectPosts, postsJs, postsJson, standalone, build };

if (require.main === module) {
  const argv = process.argv.slice(2);
  const WATCH = argv.includes('--watch');
  const EMIT = argv.includes('--html');
  if (WATCH) {
    build({ html: EMIT });
    console.log('👀 正在监听 post/ 与 page/ …… Ctrl+C 退出');
    fs.mkdirSync(POSTS_DIR, { recursive: true });
    fs.mkdirSync(Pages.PAGES_DIR, { recursive: true });
    let t;
    const rebuild = () => {
      clearTimeout(t);
      t = setTimeout(() => { try { build({ html: EMIT }); } catch (e) { console.error('✖ ' + e.message); } }, 150);
    };
    fs.watch(POSTS_DIR, rebuild);
    fs.watch(Pages.PAGES_DIR, rebuild);
  } else {
    build({ html: EMIT });
  }
}
