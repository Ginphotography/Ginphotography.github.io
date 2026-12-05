#!/usr/bin/env node
/* 本地预览服务器：请求时实时读取 post/ 与 content/ 下的 md，放进去就能在网站上看到 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { ROOT, collectPosts, postsJs, postsJson } = require('./md2html.cjs');
const Content = require('./content.cjs');

const PORT = Number(process.argv[2] || process.env.PORT || 8787);
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.cjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png',
  '.gif': 'image/gif', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon', '.pdf': 'application/pdf'
};
const HEADERS = { 'Cache-Control': 'no-store, must-revalidate' };

function safeResolve(pathname) {
  let decoded;
  try { decoded = decodeURIComponent(pathname); } catch (e) { return null; }
  if (decoded.split('/').some(seg => seg.startsWith('.') && seg !== '')) return null;
  const full = path.resolve(ROOT, '.' + decoded);
  if (full !== ROOT && !full.startsWith(ROOT + path.sep)) return null;
  return full;
}

function send(res, code, body, type) {
  res.writeHead(code, Object.assign({}, HEADERS, { 'Content-Type': type || 'text/plain; charset=utf-8' }));
  res.end(body);
}

function listDir(res, full, pathname) {
  let names;
  try { names = fs.readdirSync(full).filter(n => !n.startsWith('.')); }
  catch (e) { return send(res, 500, '无法读取目录'); }
  const base = pathname.endsWith('/') ? pathname : pathname + '/';
  const links = names.map(n => {
    const href = base + encodeURIComponent(n);
    const isDir = fs.statSync(path.join(full, n)).isDirectory();
    return '<li><a href="' + href + '">' + n.replace(/</g, '&lt;') + (isDir ? '/' : '') + '</a></li>';
  }).join('\n');
  send(res, 200, '<!DOCTYPE html>\n<html><head><meta charset="utf-8"><title>' +
    pathname.replace(/</g, '&lt;') + '</title></head><body><h1>Index of ' +
    pathname.replace(/</g, '&lt;') + '</h1><ul>' + links + '</ul></body></html>', MIME['.html']);
}

const server = http.createServer(function (req, res) {
  let pathname;
  try { pathname = new URL(req.url, 'http://localhost').pathname; }
  catch (e) { return send(res, 400, 'Bad request'); }

  /* 文章数据每次请求都重新扫描 post/，不需要手动跑 npm run md */
  if (pathname === '/assets/js/posts.js') {
    try { return send(res, 200, postsJs(collectPosts()), MIME['.js']); }
    catch (e) { return send(res, 500, '编译 markdown 失败：' + e.message); }
  }
  if (pathname === '/assets/js/posts.json') {
    try { return send(res, 200, postsJson(collectPosts()), MIME['.json']); }
    catch (e) { return send(res, 500, '编译 markdown 失败：' + e.message); }
  }

  /* 页面内容每次请求都重新扫描 content/<页面>/*.md，放进去刷新即可 */
  if (pathname === '/assets/js/content.js') {
    try { return send(res, 200, Content.contentJs(Content.collect()), MIME['.js']); }
    catch (e) { return send(res, 500, '编译页面内容失败：' + e.message); }
  }
  if (pathname === '/assets/js/content.json') {
    try { return send(res, 200, Content.contentJson(Content.collect()), MIME['.json']); }
    catch (e) { return send(res, 500, '编译页面内容失败：' + e.message); }
  }

  const full = safeResolve(pathname === '/' ? '/index.html' : pathname);
  if (!full) return send(res, 404, 'Not found');
  fs.stat(full, function (err, st) {
    if (err) return send(res, 404, 'Not found');
    if (st.isDirectory()) return listDir(res, full, pathname);
    const type = MIME[path.extname(full).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, Object.assign({}, HEADERS, { 'Content-Type': type }));
    fs.createReadStream(full).on('error', function () { res.destroy(); }).pipe(res);
  });
});

function start(port) {
  function onListen() {
    console.log('✔ 站点已启动：http://localhost:' + port);
    console.log('  文章：把 .md 放进 post/、图片放进 image/，刷新页面即可看到更新。');
    console.log('  页面：把 .md 放进 content/<页面名>/（如 content/about/），刷新即可显示在该页。');
    console.log('  可选页面：index / archives / tags / categories / about / links / guestbook / websites / post / md');
    console.log('  放入新文件后刷新浏览器即可；Ctrl+C 退出。');
  }
  function onError(e) {
    if (e.code === 'EADDRINUSE' && port < PORT + 10) {
      server.removeListener('listening', onListen);
      console.warn('⚠ 端口 ' + port + ' 已被占用，改试 ' + (port + 1));
      start(port + 1);
    } else {
      console.error('✖ 启动失败：' + e.message);
      process.exitCode = 1;
    }
  }
  server.once('error', onError);
  server.once('listening', onListen);
  server.listen(port);
}
start(PORT);
