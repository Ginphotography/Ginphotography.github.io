/* ============================================================
   i18n.js —— 全站中英切换
   · 内置词典：界面/导航/提示等固定文案，离线即时切换
   · 在线补充：文章正文等未收录文案，调用公共翻译接口并缓存
   · 右下角悬浮按钮，状态保存到 localStorage
   ============================================================ */
(function () {
  'use strict';

  var STORAGE_LANG = 'gin-i18n-lang';
  var STORAGE_CACHE = 'gin-i18n-cache';
  var CACHE_MAX = 1200; // 缓存条目上限

  /* 中文 → 英文 词典（界面文案为主，按「整句优先、逐词兜底」匹配） */
  var DICT = {
    /* 导航 / 页脚 */
    '文章': 'Posts', '归档': 'Archive', '标签': 'Tags',
    '分类': 'Categories', '分类页': 'Categories', '标签页': 'Tags', '书架': 'Books', '播客': 'Podcasts', '关于': 'About', '友情链接': 'Links', '留言板': 'Guestbook',
    '网站收藏': 'Websites', '首页': 'Home', '友链': 'Links', '留言': 'Guestbook',
    '网站': 'Websites', '我的产品': 'My Products', '产品': 'Products', '关于我': 'About Me',
    '保持好奇，保持简单': 'Stay curious, stay simple',
    'GIN · 保持好奇，保持简单': 'GIN · Stay curious, stay simple',
    '写下一点思考': 'A little thought, written down',
    '未来无人知晓': 'The Future Is Unknown',
    '大家好，我是 Gin，一名自媒体小博主与博客作者。未来无人知晓，欢迎来我的社交平台逛逛，我想和你一起，探寻科技与人文交汇的伟大圣殿。': "Hi, I'm Gin — a small content creator and blogger. The future is unknown. Feel free to drop by my social channels, and let's explore the great sanctuary where technology meets the humanities.",
    '创作者': 'Creator', 'Codegin\'s Blog': "Codegin's Blog",

    /* 首页 */
    '最新文章 / Latest': 'Latest Posts', '阅读全文 →': 'Read more →',
    '黑白摄影': 'Black & white photography', '分钟阅读': 'min read',
    '关于我，以及这个站点': 'About me, and this site',
    '一个关于设计、代码与日常观察的小站。写下那些值得停下来想一想的事情。':
      'A small site about design, code, and everyday observations. Writing down the things worth pausing to think about.',
    '了解更多 →': 'Learn more →', '全部': 'All', '共 ': 'Total ',
    ' 篇': ' posts', '没有找到相关文章，换个关键词试试。': 'No matching posts. Try another keyword.',
    '还没有文章，稍后再来看看。': 'No posts yet. Check back soon.',

    /* 文章页 */
    '← 返回文章列表': '← Back to posts', '这篇文章走丢了': 'This post is lost',
    '也许链接已经失效，不如回到首页看看其他文章。': 'The link may have expired. Why not head back home for other posts?',
    '文章未找到 · Gin': 'Post not found · Gin', '没有了': 'None',
    '← 上一篇': '← Previous', '下一篇 →': 'Next →', ' 字': ' words',

    /* 归档 / 标签 / 分类 */
    '文章归档': 'Post Archive', '未知': 'Unknown', ' 篇文章': ' posts',
    ' 月': ' / Month', '还没有标签。': 'No tags yet.',
    '点击标签可在首页筛选对应文章。': 'Click a tag to filter posts on the home page.',
    '未分类': 'Uncategorized', ' 篇': ' posts', '还没有分类。': 'No categories yet.',

    /* 友链 / 网站 / 公告 */
    '友情链接': 'Links', '我的个人社交平台': 'My Social Platforms',
    '欢迎各位来我的社交平台看看呀': 'Feel free to visit my social platforms',
    '中国最好的视频平台': 'The best video platform in China',
    '代码托管平台': 'Code hosting platform', '该网站的照片来源者': 'Source of the photos on this site',
    '代码仓库': 'Code repository', '博客原站': 'Original blog', '视频与日常': 'Videos & daily life',
    '我做的一些产品。 一些工具、一些好玩的尝试。': 'A few things I built. Some tools, some fun experiments.',
    '我们': 'Us', '个人团队产品': 'Team Products', '即将上线，敬请期待。': 'Coming soon.',
    '团队总站': 'Team Portal',
    '我与我的团队做的一些产品与项目。': 'Products and projects built by me and my team.',
    '还没有个人产品。': 'No personal products yet.',
    '股票行情网站': 'Stock market quotes', '游戏网站': 'Games', '还没有产品。': 'No products yet.',
    '公告': 'Notice', '欢迎关注我的微信公众号': 'Follow my WeChat Official Account',
    '个人社交链接': 'Social Links', '在这些地方也能找到我。': 'You can find me here too.',
    '微信公众号': 'WeChat Official Account', '清醒的活在当下': 'Soberly Living in the Present',

    /* 留言板 */
    '有什么想问的？': 'Anything to ask?', '有什么想看的？': 'Anything to see?',
    '有什么想吐槽？': 'Anything to complain about?',
    '还有什么想跟我讨论的吗？': 'Anything else to discuss?',
    '打开信笺': 'Open the letter', '点击信封展开信笺': 'Click the envelope to open',
    '欢迎来我邮箱 ': 'Reach me at ', ' 告诉我': ' to say hello',
    '写下留言': 'Leave a message', '昵称': 'Name', '怎么称呼你': 'What should I call you',
    '留言': 'Message', '想说点什么……': 'Say something…', '投递留言 →': 'Send message →',
    '留言墙 ': 'Message wall ', '还没有留言，来写第一条吧。': 'No messages yet. Write the first one.',
    '请填写昵称和留言内容': 'Please fill in your name and message',
    '留言已投递 ✓': 'Message sent ✓',

    /* 搜索 / 目录 / 分享 / 代码 */
    '搜索文章': 'Search posts', 'Search / 搜索': 'Search', '关闭': 'Close',
    '搜索标题、标签或正文…': 'Search titles, tags, or content…',
    '↑ ↓ 选择 · Enter 打开': '↑ ↓ select · Enter open', 'Esc 关闭': 'Esc close',
    '输入关键词开始搜索，或浏览最近的文章。': 'Type a keyword to search, or browse recent posts.',
    '找到 ': 'Found ', ' 篇相关内容': ' related posts',
    '没有找到符合的文章，换个关键词试试。': 'No matching posts. Try another keyword.',
    '复制': 'Copy', '已复制 ✓': 'Copied ✓', '文章目录': 'Table of contents', '目录': 'Contents',
    'Share / 分享': 'Share', '复制链接': 'Copy link', '微博': 'Weibo',
    '最新文章': 'Latest posts', '站点信息': 'Site info',

    /* 赞助弹窗 */
    '赞助': 'Sponsor', 'Support / 赞助': 'Support', '赞助支持': 'Support this site',
    '如果这篇文章对你有帮助，可以请我喝杯咖啡。': 'If this post helped you, you can buy me a coffee.',
    '感谢每一份支持，你的鼓励是我继续写作的动力。':
      'Thank you for every bit of support — your encouragement keeps me writing.',
    '微信': 'WeChat', '支付宝': 'Alipay',
    '微信支付': 'WeChat Pay',
    '打开微信扫一扫，扫描下方赞赏码': 'Scan the QR code below with WeChat',
    '打开支付宝扫一扫，扫描下方收款码': 'Scan the QR code below with Alipay',
    '微信赞赏码': 'WeChat QR code', '支付宝赞赏码': 'Alipay QR code',

    /* 转换台 */
    '把 .md 文件变成网页': 'Turn .md files into web pages',
    '把文件拖进本页任意位置，或直接粘贴文本。预览与站内文章样式一致，可一键导出独立 HTML。':
      'Drop a file anywhere on this page, or paste text. Preview matches the site style; export standalone HTML in one click.',
    '选择文件': 'Choose file', '示例': 'Sample', '清空': 'Clear',
    '预览': 'Preview', ' 字': ' chars', '下载独立 HTML': 'Download HTML',
    '复制 HTML 片段': 'Copy HTML', '复制 Markdown': 'Copy Markdown',

    /* 关于页 */
    'About the author': 'About the author',
    '记录技术、阅读与生活，相信简单的事情自有力量。':
      'Notes on technology, reading, and life — believing simple things have their own power.',
    '你好': 'Hello',
    '我是 Gin，这个博客记录我的技术笔记、读书笔记，以及一些生活里的想法。':
      'I am Gin. This blog records my technical notes, reading notes, and some thoughts about life.',
    '这个博客始于一个简单的念头：为散落的思考找一个安静的落脚处。没有固定更新计划，想到什么就写什么。如果某一篇恰好对你有用，那便再好不过。':
      'This blog began with a simple idea: a quiet place for scattered thoughts. There is no fixed schedule — I just write what comes to mind. If any post happens to help you, all the better.',
    '关于这个站点': 'About this site',
    '这里没有广告、追踪脚本和复杂的插件。页面是纯粹的 HTML、CSS 与一点点 JavaScript，力求在任何设备上都能快速地打开。你看到的大片留白，是刻意留下的呼吸空间。':
      'No ads, no tracking scripts, no complex plugins. Just plain HTML, CSS, and a little JavaScript, built to load fast on any device. The generous white space is intentional — room to breathe.',

    /* 其他 */
    '视频': 'Videos', '前往 B 站 ↗': 'Watch on Bilibili ↗', '在 B 站打开观看': 'Open on Bilibili',
    '平台': 'Platform',
    '我发布在 B 站的视频，点击播放器可直接观看，也可以一键跳转至 B 站原页面。':
      'Videos I published on Bilibili — watch right here or jump straight to Bilibili.',
    '调整字号': 'Font size', '缩小字号': 'Decrease font size',
    '放大字号': 'Increase font size', '重置': 'Reset',
    '配图': 'Illustration', '黑白人物摄影': 'Black & white portrait',
    'Gin 首页': 'Gin home', '切换主题': 'Toggle theme', '搜索': 'Search',
    /* 全部文章标签与分类（0ms 本地精准翻译） */
    '读书笔记': 'Reading Notes', '书评': 'Book Review', '生命意义': 'Meaning of Life',
    '心理学': 'Psychology', '秩序与混乱': 'Order & Chaos', '生物学': 'Biology',
    '无人知晓': 'Unknown', '专注': 'Focus', '冥想': 'Meditation',
    '自我提升': 'Self-Improvement', '辅助学习': 'Study Aid', '方向': 'Direction',
    '群体': 'Crowds', '社会心理学': 'Social Psychology', '经济学': 'Economics',
    '金钱': 'Money', '投资理财': 'Investing & Finance', '生活': 'Life',
    '电脑': 'Computers', '生活复盘': 'Life Review', '计划': 'Plans',
    '微信公众号': 'WeChat Official Account', '代码': 'Code', '练手程序': 'Practice Project',
    '游戏': 'Games', 'MacOS开发': 'macOS Dev', '教程': 'Tutorial',
    '哲学': 'Philosophy', '复盘': 'Review', '杂七杂八': 'Misc',
    '电子产品': 'Gadgets', '计算机技术': 'Computer Science',
    '播客': 'Podcast', '学习方法': 'Learning Methods', '博客': 'Blogging',
    '数码体验': 'Tech Review', '效率工具': 'Productivity', 'C语言': 'C Language',
    '编程': 'Programming', 'Mac': 'Mac',
    '阅读与思考': 'Reading & Reflection', '生活与复盘': 'Life & Review',
    '经济与理财': 'Economics & Finance', '编程与技术': 'Programming & Tech',
    'AI 与学习': 'AI & Learning', '数码与效率': 'Tech & Productivity',

    /* 全部文章标题（0ms 本地精准翻译） */
    '鱼不存在': "Why Fish Don't Exist",
    '身心合一的奇迹力量': 'The Inner Game of Tennis',
    '在AI时代我们真正该干什么': 'What We Should Really Do in the AI Era',
    '乌合之众': 'The Crowd',
    '鱼、美元和经济的故事': 'How an Economy Grows and Why It Crashes',
    'Macbook air m4使用一年感受': 'One Year with the MacBook Air M4',
    '回顾这些天': 'Reflecting on These Days',
    '新的计划': 'New Plans',
    '读金钱心理学有感': 'Reflections on The Psychology of Money',
    '扫雷游戏': 'Minesweeper in C',
    'VScode调试教程': 'VS Code Debugging Guide',

    /* 全部文章摘要（0ms 本地精准翻译） */
    '大家好，我是 Gin。在听了由无人知晓的孟岩创作的《鱼不存在》这期播客之后，我也去买了一本。最近我阅读了这本书，读完之后我感觉有一种我无法用言语描述的东西存在我…':
      "Hi, I'm Gin. After listening to Meng Yan's podcast episode on Why Fish Don't Exist, I bought the book and just finished reading it—leaving me with a feeling that's hard to put into words…",
    '大家好，我是 Gin。 我最近阅读了《身心合一的奇迹力量》这本书，它的英文名是《The Inner Game of Tennis》是由美国运动心理学家提摩西·加…':
      "Hi, I'm Gin. I recently finished The Inner Game of Tennis by sports psychologist Timothy Gallwey…",
    'DeepSeek R1 发布那年，我开始使用 AI，当时的 AI 智商很低，几乎做不了什么事情，问它一点简单的问题它也不会做，所以我根本不用 AI 解决问题。 …':
      "I started using AI the year DeepSeek R1 came out. Back then, AI struggled with simple questions and could barely get anything done, so I never relied on it to solve real problems…",
    '大家好，我是Gin，《乌合之众》这本书其实我已经看完很久了，只是这篇书评一直耽搁到了现在。这是我看的第一本介绍心理学的书籍，由于这是我第一次进入心理学这个领域，…':
      "Hi, I'm Gin. I finished reading The Crowd a long time ago, though this review took a while. It was my very first psychology book…",
    '大家好，我是Gin，很高兴你可以点进并收看我的文章，我最近阅读了一本书《小岛经济学》，我认为这本书讲述的是一个简单的经济体从繁荣到衰败的过程。我对经济学的了解其…':
      "Hi, I'm Gin. Thanks for stopping by! I recently read How an Economy Grows and Why It Crashes, which tells the story of a simple economy rising and falling…",
    '大家好，我是Gin，我的MacBook电脑是去年暑假买的，今年暑假已经临近结束，这台电脑已经使用了一年了，今天我就来谈谈我这一年的使用感受。其实我还有很多功能都…':
      "Hi, I'm Gin. I bought my MacBook Air M4 last summer, and after a full year of daily use, here are my honest thoughts and takeaways…",
    '大家好，我是Gin。 临近开学，我的生活似乎逐渐变得浮躁，我也逐渐提不起精神。我原本想要一直做下去的事情似乎变得没有任何意义，我已经连续玩了好多天了。 我不知道…':
      "Hi, I'm Gin. With school starting soon, I've felt restless and unfocused—struggling to stick to the habits I cared about…",
    '大家好，我是Gin，欢迎大家来看我的博客文章。 已经好久没有更新博客了，这个项目算是已经荒废了好几个月了（虽然只有两篇文章），最近我正在重新筹备这个项目，在今后…':
      "Hi, I'm Gin. It's been months since my last post, and I'm finally reviving this blog with a new plan for regular writing…",
    '我是Gin，我最近看完了一本书《金钱心里学》，我不知道这本书对我今后的生活有什么影响，因为很多理念我其实早就已经知道了，并且一直都在使用了，比如说存钱——或许我…':
      "I'm Gin. I recently finished The Psychology of Money. Many of its ideas—like saving consistently—were already familiar to me, yet it still sharpened how I think about freedom and time…",
    '游戏介绍 大家好，我是Gin。今天我来给大家看一个好玩的C语言小游戏，主要是运用了 二维数组 、 循环 、 if else语句 等等来实现的，虽然这个游戏比较基…':
      "Hi, I'm Gin. Today I'm walking through a fun Minesweeper game built in C using 2D arrays, loops, and conditional statements…",
    '大家好，我是Gin。Vscode的调试问题想必困扰了很多人，其实原理很简单，今天我就来做一个C语言调试的详细教程。希望看了我的教程之后可以帮助到大家。 Clan…':
      "Hi, I'm Gin. Debugging C in VS Code trips up a lot of beginners, so here is a clear, step-by-step guide covering both Clang and GCC…",
    '在这里写下一句你的个人简介 / slogan': 'Write your one-line intro / slogan here',
    '在这里写下你的自我介绍：你是谁、做什么、为什么写这个博客。':
      'Write your self-introduction here: who you are, what you do, and why you write this blog.',
    '想写更多段落就继续写，不需要就删掉这一段。': 'Add more paragraphs as needed, or delete this one.',
    '在这里写这个站点的定位、内容方向，或任何你想让读者知道的事。':
      'Write about this site: its purpose, focus, or anything you want readers to know.',

    /* 外部链接跳转确认页 */
    'External Link / 外部链接': 'External Link',
    '即将离开本站': 'Leaving This Site',
    '即将离开本站 · Gin': 'Leaving This Site · Gin',
    '你正在前往外部网站，请确认目标地址是否安全。本站不对外部网页的内容负责。':
      'You are heading to an external website. Please confirm the destination address is safe. This site is not responsible for external content.',
    '将在 ': 'Redirecting in ',
    ' 秒后自动跳转': 's automatically',
    '正在跳转…': 'Redirecting…',
    '立即跳转': 'Continue Now',
    '取消并返回首页': 'Cancel & Return Home'
  };

  /* 短词兜底（整句未命中时逐词替换，避免误伤长句里的常见词） */
  var WORDS = {
    '记录': 'Notes on', '技术': 'technology', '阅读': 'reading', '生活': 'life',
    '博客': 'blog', '想法': 'thoughts', '简单': 'simple', '思考': 'thinking',
    '文章': 'posts', '设计': 'design', '代码': 'code', '日常': 'everyday',
    '观察': 'observations', '值得': 'worth', '停下来': 'pausing',
    '站': 'site', '页面': 'page', '图片': 'image', '文件': 'file', '关键词': 'keyword'
  };

  var isZh = function (s) { return /[\u3400-\u9fff]/.test(String(s || '')); };
  var escapeHtml = function (s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  };

  /* ---------- 持久化 ---------- */
  function getLang() {
    try { return localStorage.getItem(STORAGE_LANG) || 'zh'; } catch (e) { return 'zh'; }
  }
  function setLang(v) { try { localStorage.setItem(STORAGE_LANG, v); } catch (e) {} }
  function loadCache() {
    try { return JSON.parse(localStorage.getItem(STORAGE_CACHE) || '{}') || {}; } catch (e) { return {}; }
  }
  function saveCache(obj) {
    try {
      var keys = Object.keys(obj);
      if (keys.length > CACHE_MAX) {
        var trimmed = {};
        keys.slice(-CACHE_MAX).forEach(function (k) { trimmed[k] = obj[k]; });
        obj = trimmed;
      }
      localStorage.setItem(STORAGE_CACHE, JSON.stringify(obj));
    } catch (e) {}
  }
  var cache = loadCache();
  var pending = {}; // text -> callbacks
  var failedKeys = {};
  var queue = [];
  var activeRequests = 0;
  var MAX_CONCURRENT = 3;

  function pumpQueue() {
    while (activeRequests < MAX_CONCURRENT && queue.length) {
      var task = queue.shift();
      runOnlineRequest(task.key, task.finish);
    }
  }

  /* 词典翻译：整句 → 逐词兜底 */
  function dictTranslate(text) {
    var t = String(text || '').trim();
    if (!t) return '';
    if (window.I18N_EN_CONTENT && window.I18N_EN_CONTENT[t]) return window.I18N_EN_CONTENT[t];
    if (DICT[t]) return DICT[t];
    if (t.charAt(0) === '#' && DICT[t.slice(1).trim()]) return '#' + DICT[t.slice(1).trim()];
    /* 混合标点/数字的短语：尝试按标点拆段后逐段查词典 */
    var parts = t.split(/([，。！？；、：,.\n]+)/);
    var allKnown = parts.every(function (p) { return !isZh(p) || DICT[p.trim()] || !/[一-龥]/.test(p); });
    if (allKnown && parts.some(function (p) { return DICT[p.trim()]; })) {
      return parts.map(function (p) {
        var key = p.trim();
        return DICT[key] || p;
      }).join('');
    }
    /* 逐词兜底：仅在中文占比不高（含代码/数字混合）时启用 */
    var zhCount = (t.match(/[一-龥]/g) || []).length;
    if (zhCount > 0 && zhCount / t.length < 0.5) {
      var out = t;
      Object.keys(WORDS).forEach(function (w) {
        out = out.split(w).join(WORDS[w]);
      });
      if (out !== t) return out;
    }
    return null;
  }

  /* 在线翻译（并发限流队列 + 缓存与去重，避免一次性打爆接口） */
  function runOnlineRequest(key, finish) {
    activeRequests++;
    var url = 'https://api.mymemory.translated.net/get?q=' + encodeURIComponent(key.slice(0, 480)) +
      '&langpair=zh-CN|en-US';
    var released = false;
    function done(value) {
      if (released) return;
      released = true;
      activeRequests = Math.max(0, activeRequests - 1);
      finish(value);
      pumpQueue();
    }
    try {
      fetch(url, { mode: 'cors' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) {
          var v = j && j.responseData && j.responseData.translatedText;
          if (v && !/MYMEMORY WARNING|INVALID/i.test(v)) done(v);
          else done(null);
        })
        .catch(function () { done(null); });
    } catch (e) { done(null); }
    setTimeout(function () { done(null); }, 4500);
  }

  function onlineTranslate(text, cb) {
    var key = String(text).trim();
    if (!key || failedKeys[key]) return cb(null);
    if (cache[key]) return cb(cache[key]);
    if (pending[key]) { pending[key].push(cb); return; }
    pending[key] = [cb];
    function finish(value) {
      var cbs = pending[key] || [];
      delete pending[key];
      if (value) { cache[key] = value; saveCache(cache); }
      else failedKeys[key] = true;
      cbs.forEach(function (f) { f(value || null); });
    }
    queue.push({ key: key, finish: finish });
    pumpQueue();
  }

  /* ---------- DOM 文本处理 ---------- */
  var SKIP_TAGS = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1, CODE: 1, PRE: 1, KBD: 1, SAMP: 1 };
  var translatedNodes = []; // { node, original }

  function textNodes(root) {
    var out = [], walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null, false);
    var n;
    while ((n = walker.nextNode())) {
      if (!n.nodeValue || !n.nodeValue.trim()) continue;
      var p = n.parentElement;
      if (!p || SKIP_TAGS[p.tagName]) continue;
      if (p.closest && p.closest('[data-no-i18n]')) continue;
      out.push(n);
    }
    return out;
  }

  function record(node) {
    var found = null;
    for (var i = 0; i < translatedNodes.length; i++) {
      if (translatedNodes[i].node === node) { found = translatedNodes[i]; break; }
    }
    if (!found) {
      found = { node: node, original: node.nodeValue };
      translatedNodes.push(found);
    }
    return found;
  }

  function applyNode(node, forceOnline) {
    var rec = record(node);
    var text = rec.original.trim();
    if (!isZh(text)) return;
    var dict = dictTranslate(text);
    if (dict !== null) { node.nodeValue = rec.original.replace(text, dict); return; }
    if (forceOnline) {
      onlineTranslate(text, function (en) {
        if (en && document.body.contains(node)) node.nodeValue = rec.original.replace(text, en);
      });
    }
  }

  function restoreAll() {
    translatedNodes.forEach(function (r) {
      try { r.node.nodeValue = r.original; } catch (e) {}
    });
    translatedNodes = [];
    document.querySelectorAll('[data-i18n-attr]').forEach(function (el) {
      var attrs = (el.getAttribute('data-i18n-attr') || '').split(',');
      attrs.forEach(function (a) {
        var orig = el.getAttribute('data-i18n-' + a);
        if (orig !== null) el.setAttribute(a, orig);
      });
      el.removeAttribute('data-i18n-attr');
    });
    document.title = (document.title || '').replace(/ · Gin$/, '') === (window.I18N_ORIGINAL_TITLE || '')
      ? document.title : (window.I18N_ORIGINAL_TITLE || document.title);
  }

  function handleAttrs(root) {
    var els = [].slice.call(root.querySelectorAll ? root.querySelectorAll('*') : []);
    if (root.matches && root.nodeType === 1) els.unshift(root);
    els.forEach(function (el) {
      var list = ['placeholder', 'title', 'aria-label', 'alt'];
      var changed = [];
      list.forEach(function (a) {
        var v = el.getAttribute(a);
        if (!v || !isZh(v)) return;
        var en = dictTranslate(v);
        if (en === null) return;
        if (el.getAttribute('data-i18n-' + a) === null) el.setAttribute('data-i18n-' + a, v);
        el.setAttribute(a, en);
        changed.push(a);
      });
      if (changed.length) el.setAttribute('data-i18n-attr', changed.join(','));
    });
  }

  function translateScope(root, forceOnline) {
    textNodes(root).forEach(function (node) { applyNode(node, forceOnline); });
    handleAttrs(root);
  }

  /* ---------- 主流程 ---------- */
  var currentLang = 'zh';
  var observer = null;
  var applying = false;

  function switchTo(lang) {
    if (lang === currentLang) return;
    currentLang = lang;
    setLang(lang);
    document.documentElement.setAttribute('lang', lang === 'en' ? 'en' : 'zh-CN');
    if (lang === 'zh') {
      if (observer) { observer.disconnect(); observer = null; }
      restoreAll();
      updateButton();
      return;
    }

    window.I18N_ORIGINAL_TITLE = document.title;
    applying = true;
    translateScope(document.body, true);
    var dt = dictTranslate(document.title);
    if (dt) document.title = dt + (/\s·\sGin$/.test(document.title) ? '' : ' · Gin');
    applying = false;
    updateButton();

    /* 监听动态渲染（文章列表、搜索结果等） */
    if (!observer) {
      observer = new MutationObserver(function (mutations) {
        if (applying || currentLang !== 'en') return;
        var targets = [];
        mutations.forEach(function (m) {
          if (m.type === 'childList') {
            [].slice.call(m.addedNodes).forEach(function (n) {
              if (n.nodeType === 1) targets.push(n);
            });
          }
        });
        if (!targets.length) return;
        applying = true;
        targets.forEach(function (n) { translateScope(n, true); });
        applying = false;
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }
  }

  /* ---------- 右下角按钮 ---------- */
  var btn = null;
  function updateButton() {
    if (!btn) return;
    if (currentLang === 'en') {
      btn.innerHTML = '<span class="lang-icon">中</span><span class="lang-text">中文</span>';
      btn.setAttribute('aria-label', 'Switch to Chinese');
      btn.title = 'Switch to Chinese';
    } else {
      btn.innerHTML = '<span class="lang-icon">EN</span><span class="lang-text">EN</span>';
      btn.setAttribute('aria-label', 'Switch to English');
      btn.title = 'Switch to English';
    }
  }

  function initButton() {
    if (document.getElementById('lang-toggle')) return;
    btn = document.createElement('button');
    btn.id = 'lang-toggle';
    btn.className = 'lang-toggle';
    btn.type = 'button';
    btn.addEventListener('click', function () {
      switchTo(currentLang === 'zh' ? 'en' : 'zh');
    });
    var tools = document.querySelector('.header-tools');
    if (tools) tools.insertBefore(btn, tools.firstChild);
    else document.body.appendChild(btn);
    updateButton();
  }

  function init() {
    initButton();
    var saved = getLang();
    if (saved === 'en') {
      /* 等页面脚本渲染完再切换，避免动态内容遗漏 */
      var attempts = 0;
      (function trySwitch() {
        attempts++;
        currentLang = 'zh';
        switchTo('en');
        if (attempts < 4) {
          setTimeout(function () {
            if (currentLang === 'en') { translateScope(document.body, true); }
          }, 500 * attempts);
        }
      })();
    }
    /* 暴露接口，便于其他脚本在数据渲染后调用 */
    window.I18N = {
      refresh: function () { if (currentLang === 'en') translateScope(document.body, true); },
      switchTo: switchTo,
      lang: function () { return currentLang; }
    };
    document.dispatchEvent(new CustomEvent('i18n-ready'));
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
