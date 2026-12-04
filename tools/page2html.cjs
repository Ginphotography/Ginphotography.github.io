#!/usr/bin/env node
/* page/*.md -> 根目录同名 .html（自动套用站点页面模板）
   由 md2html.cjs 调用，也可独立运行；本地 server 请求时实时生成 */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const PAGES_DIR = path.join(ROOT, 'page');
const MD = require(path.join(ROOT, 'assets', 'js', 'markdown.js'));

const NAV = [
  ['index.html', '文章'],
  ['archives.html', '归档'],
  ['tags.html', '标签'],
  ['categories.html', '分类'],
  ['about.html', '关于'],
  ['links.html', '友情链接'],
  ['guestbook.html', '留言板'],
  ['websites.html', '网站收藏']
];

function esc(s) { return MD.escape(s); }

/* 收集 page/ 下所有 .md；目录即唯一页面来源 */
function collectPages() {
  if (!fs.existsSync(PAGES_DIR)) return [];
  return fs.readdirSync(PAGES_DIR)
    .filter(f => /\.md$/i.test(f) && !/^[_.]/.test(f) && !/^readme\.md$/i.test(f))
    .sort();
}

function hasPage(file) {
  return fs.existsSync(path.join(PAGES_DIR, file));
}

function fromMd(file) {
  const full = path.join(PAGES_DIR, file);
  const raw = fs.readFileSync(full, 'utf8');
  const res = MD.render(raw);
  const meta = res.meta || {};
  const slug = file.replace(/\.md$/i, '');
  const photo = String(meta.photo === undefined ? 'assets/images/writer.webp' : meta.photo).trim();
  return {
    slug,
    title: String(meta.title || slug),
    description: String(meta.description || ''),
    eyebrow: String(meta.eyebrow || 'About this page'),
    subtitle: String(meta.subtitle || ''),
    photo,
    hero: String(meta.hero || '').toLowerCase() !== 'false',
    content: String(res.html).trim()
  };
}

function navHtml(activeSlug) {
  return NAV.map(function (item) {
    const href = item[0];
    const active = href === activeSlug + '.html' ? ' active' : '';
    return '      <a href="' + href + '"' + active + '>' + esc(item[1]) + '</a>';
  }).join('\n');
}

/* 生成完整 HTML（与站点风格一致） */
function pageHtml(p) {
  const solo = !p.hero || !p.photo || p.photo.toLowerCase() === 'none';
  const connectHtml = p.slug === 'about'
    ? '      <section class="about-connect" id="about-connect" aria-label="关注我">\n' +
      '        <div class="connect-panel connect-social">\n' +
      '          <span class="eyebrow">Find me online</span>\n' +
      '          <h2>个人社交链接</h2>\n' +
      '          <p>在这些地方也能找到我。</p>\n' +
      '          <div class="connect-social-list" id="about-social-list"></div>\n' +
      '        </div>\n' +
      '        <div class="connect-panel connect-wechat">\n' +
      '          <span class="eyebrow">WeChat Official Account</span>\n' +
      '          <h2>微信公众号</h2>\n' +
      '          <div class="connect-wechat-row">\n' +
      '            <img class="connect-qr" id="about-wechat-qr" alt="微信公众号二维码">\n' +
      '            <div class="connect-wechat-copy">\n' +
      '              <strong id="about-wechat-name"></strong>\n' +
      '              <p id="about-wechat-desc"></p>\n' +
      '            </div>\n' +
      '          </div>\n' +
      '          <div class="connect-donate">\n' +
      '            <button class="donate-btn" type="button" data-donate>\n' +
      '              <svg viewBox="0 0 16 16" aria-hidden="true">' +
      '<rect x="1.5" y="1.5" width="5" height="5" rx="1"/>' +
      '<rect x="9.5" y="1.5" width="5" height="5" rx="1"/>' +
      '<rect x="1.5" y="9.5" width="5" height="5" rx="1"/>' +
      '<rect x="9.5" y="9.5" width="5" height="5" rx="1"/>' +
      '</svg>\n' +
      '              <span>赞助</span>\n' +
      '            </button>\n' +
      '          </div>\n' +
      '        </div>\n' +
      '      </section>\n'
    : '';
  const heroHtml = p.hero
    ? '    <section class="about-top wide fade-in">\n' +
      '      <div class="about-hero' + (solo ? ' solo' : '') + '">\n' +
      '        <div class="about-intro' + (solo ? ' solo' : '') + '">\n' +
      '          <span class="eyebrow">' + esc(p.eyebrow) + '</span>\n' +
      '          <h1>' + esc(p.title) + '</h1>\n' +
      (p.subtitle ? '          <p>' + esc(p.subtitle) + '</p>\n' : '') +
      '        </div>\n' +
      (solo ? '' :
        '        <div class="about-photo">\n' +
        '          <img src="' + esc(p.photo) + '" alt="配图">\n' +
        '          <span class="accent accent-blue"></span>\n' +
        '        </div>\n') +
      '      </div>\n\n' +
      '      <article class="about-body">\n' + p.content + '\n      </article>\n\n' +
      connectHtml +
      '    </section>\n'
    : '    <section class="article-top wide fade-in">\n' +
      '      <article class="article-body">\n' + p.content + '\n      </article>\n' +
      '    </section>\n';

  return '<!DOCTYPE html>\n<html lang="zh-CN">\n<head>\n' +
    '  <meta charset="UTF-8">\n' +
    '  <meta name="viewport" content="width=device-width, initial-scale=1.0">\n' +
    '  <title>' + esc(p.title) + ' · Gin</title>\n' +
    '  <meta name="description" content="' + esc(p.description) + '">\n' +
    '  <meta name="theme-color" content="#f3f2ee">\n' +
    '  <link rel="icon" href="assets/images/hero-building.webp">\n' +
    '  <link rel="stylesheet" href="assets/css/style.css">\n' +
    '  <link rel="stylesheet" href="assets/css/markdown.css">\n' +
    '  <script>\n' +
    '    (function () {\n' +
    "      var saved = localStorage.getItem('theme');\n" +
    "      var theme = saved || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');\n" +
    "      document.documentElement.setAttribute('data-theme', theme);\n" +
    '    })();\n' +
    '  </script>\n' +
    '</head>\n<body>\n' +
    '  <div id="progress-bar"></div>\n\n' +
    '  <header class="site-header">\n' +
    '    <a class="brand" href="index.html" aria-label="Gin 首页">\n      <span>GIN</span>\n    </a>\n' +
    '    <nav class="nav-bar">\n' + navHtml(p.slug) + '\n    </nav>\n' +
    '    <div class="header-tools">\n' +
    '      <button class="icon-btn" id="theme-toggle" type="button" aria-label="切换主题" title="切换主题">\n' +
    '        <svg class="icon-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>\n' +
    '        <svg class="icon-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>\n' +
    '      </button>\n' +
    '      <button class="icon-btn" id="search-jump" type="button" aria-label="搜索文章" title="搜索文章">\n' +
    '        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>\n' +
    '      </button>\n' +
    '    </div>\n' +
    '  </header>\n\n' +
    '  <main>\n' + heroHtml + '  </main>\n\n' +
    '  <footer class="site-footer wide">\n' +
    '    <div class="footer-inner">\n' +
    '      <span>© <span id="year"></span> GIN · 保持好奇，保持简单</span>\n' +
    '      <span class="footer-links"><a href="index.html">首页</a><span class="footer-dot">·</span><a href="archives.html">归档</a><span class="footer-dot">·</span><a href="tags.html">标签</a><span class="footer-dot">·</span><a href="categories.html">分类</a><span class="footer-dot">·</span><a href="links.html">友链</a><span class="footer-dot">·</span><a href="guestbook.html">留言</a><span class="footer-dot">·</span><a href="websites.html">网站</a><span class="footer-dot">·</span><a href="about.html">关于</a></span>\n' +
    '    </div>\n' +
    '  </footer>\n\n' +
    '  <script src="assets/js/vendor/highlight.common.min.js"></script>\n' +
    '  <script src="assets/js/data.js"></script>\n' +
    '  <script src="assets/js/app.js"></script>\n' +
    '  <script src="assets/js/enhance.js"></script>\n' +
    '  <script src="assets/js/i18n.js"></script>\n' +
    '</body>\n</html>\n';
}

function build() {
  const files = collectPages();
  files.forEach(function (file) {
    const p = fromMd(file);
    fs.writeFileSync(path.join(ROOT, p.slug + '.html'), pageHtml(p), 'utf8');
  });
  if (files.length) console.log('✔ 编译 ' + files.length + ' 个页面 markdown → ' + files.map(f => f.replace(/\.md$/i, '.html')).join('、'));
  return files;
}

module.exports = { ROOT, PAGES_DIR, collectPages, hasPage, fromMd, pageHtml, build };

if (require.main === module) {
  try { build(); } catch (e) { console.error('✖ ' + e.message); process.exitCode = 1; }
}
