#!/usr/bin/env node
/* content/<页面>/*.md -> assets/js/content.js（+ content.json）
   每个页面一个文件夹，往文件夹里放 .md 就会自动出现在对应页面上。

   约定：
   - 文件夹名 = 页面名：index / archives / tags / categories / about /
     links / guestbook / websites / post / md（与根目录同名 .html 对应）
   - 支持 front matter：title / eyebrow / order / class / draft
   - 以 _ 或 . 开头的文件、readme.md 会被忽略，可用来放说明
   - 可被本地 server 每次请求实时调用，也可由 npm run md 生成静态产物 */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const CONTENT_DIR = path.join(ROOT, 'content');
const OUT_JS = path.join(ROOT, 'assets', 'js', 'content.js');
const OUT_JSON = path.join(ROOT, 'assets', 'js', 'content.json');

/* 页面标识 -> 展示名，顺序仅用于输出稳定性 */
const PAGES = [
  'index', 'archives', 'tags', 'categories', 'about',
  'links', 'guestbook', 'websites', 'post', 'md'
];

const MD = require(path.join(ROOT, 'assets', 'js', 'markdown.js'));

function isMd(f) {
  return /\.md$/i.test(f) && !/^[_.]/.test(f) && !/^readme\.md$/i.test(f);
}

function fromMd(page, file) {
  const full = path.join(CONTENT_DIR, page, file);
  const raw = fs.readFileSync(full, 'utf8');
  const res = MD.render(raw);
  const meta = res.meta || {};
  const base = file.replace(/\.md$/i, '');
  const h1 = /^#\s+(.+)$/m.exec(raw);

  return {
    page: page,
    file: 'content/' + page + '/' + file,
    title: String(meta.title || (h1 ? h1[1].trim() : base)),
    eyebrow: String(meta.eyebrow || ''),
    order: Number(meta.order || 0),
    cls: String(meta.class || ''),
    header: String(meta.header || '').toLowerCase() !== 'false',
    draft: String(meta.draft || '').toLowerCase() === 'true',
    html: String(res.html).trim()
  };
}

/* 扫描 content/ 下每个页面文件夹 */
function collect() {
  const map = {};
  PAGES.forEach(function (page) {
    const dir = path.join(CONTENT_DIR, page);
    if (!fs.existsSync(dir)) return;
    const blocks = fs.readdirSync(dir)
      .filter(isMd)
      .map(function (f) { return fromMd(page, f); })
      .filter(function (b) { return !b.draft && b.html; })
      .sort(function (a, b) {
        return a.order - b.order || (a.file < b.file ? -1 : a.file > b.file ? 1 : 0);
      });
    if (blocks.length) map[page] = blocks;
  });
  return map;
}

function strip(s) {
  return String(s).replace(/"/g, '&quot;').replace(/\n/g, ' ');
}

function contentJs(map) {
  const body = Object.keys(map).map(function (page) {
    return '  ' + JSON.stringify(page) + ': ' + JSON.stringify(map[page], null, 2).replace(/\n/g, '\n  ');
  }).join(',\n');
  return '/* ⚠ 本文件由 tools/content.cjs 自动生成，请勿手改。\n' +
    '   自定义页面：把 .md 放进 content/<页面名>/，然后运行 npm run md */\n' +
    'window.PAGE_CONTENT = {\n' + body + '\n};\n';
}

function contentJson(map) {
  return JSON.stringify(map, null, 2) + '\n';
}

function build() {
  const map = collect();
  fs.mkdirSync(path.dirname(OUT_JS), { recursive: true });
  fs.writeFileSync(OUT_JS, contentJs(map), 'utf8');
  fs.writeFileSync(OUT_JSON, contentJson(map), 'utf8');
  const count = Object.keys(map).reduce(function (n, p) { return n + map[p].length; }, 0);
  console.log('✔ 编译 ' + count + ' 个内容片段 → assets/js/content.js + content.json');
  return map;
}

/* 监听时用：同时盯住 content/ 本身与每个子文件夹 */
function watch(cb) {
  if (!fs.existsSync(CONTENT_DIR)) return function () {};
  const watchers = [];
  function add(dir) {
    try { watchers.push(fs.watch(dir, cb)); } catch (e) { /* 忽略 */ }
  }
  add(CONTENT_DIR);
  fs.readdirSync(CONTENT_DIR).forEach(function (name) {
    const sub = path.join(CONTENT_DIR, name);
    try { if (fs.statSync(sub).isDirectory()) add(sub); } catch (e) { /* 忽略 */ }
  });
  return function () { watchers.forEach(function (w) { try { w.close(); } catch (e) {} }); };
}

module.exports = {
  ROOT, CONTENT_DIR, OUT_JS, OUT_JSON, PAGES,
  isMd, fromMd, collect, contentJs, contentJson, build, watch
};

if (require.main === module) {
  try { build(); } catch (e) { console.error('✖ ' + e.message); process.exitCode = 1; }
}
