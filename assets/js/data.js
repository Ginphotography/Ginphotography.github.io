/* ============================================================
   站点数据 —— 对应原 Hexo 博客的 _data / 主题配置
   编辑这里即可更新友链、社交链接与网站收藏
   ============================================================ */
(function () {
  'use strict';

  window.SITE_DATA = {
    site: {
      title: "Codegin's Blog",
      author: 'Gin',
      subtitle: '写下一点思考',
      description: '创作者',
      email: '3888955404@qq.com'
    },

    /* Hexo 主题侧栏的社交图标（关于页圆形链接使用） */
    socials: [
      { name: 'GitHub', url: 'https://github.com/Ginphotography', image: 'image/links/github.webp' },
      { name: 'Bilibili', url: 'https://space.bilibili.com/1764717602', image: 'image/links/bilibili.webp' },
      { name: '小红书', url: 'https://www.xiaohongshu.com/user/profile/6affd133000000000500c005', image: 'image/links/xiaohongshu.svg' },
      { name: '抖音', url: 'https://www.douyin.com/user/MS4wLjABAAAAUERn2gBwxWqTswJUHw9j5UYXxPyVI2FXuqIQ3uw3E3sJ6zgYSdrowwBH6gW6rnoQ?from_tab_name=main', image: 'image/links/douyin.svg' },
      { name: '微博', url: 'https://weibo.com/u/8425545686', image: 'image/links/weibo.svg' },
      { name: 'YouTube', url: 'https://www.youtube.com/@GinElon-u4f', image: 'image/links/youtube.svg' },
      { name: 'X', url: 'https://x.com/Codegin0406', image: 'image/links/x.svg' },
      { name: '邮箱', url: 'mailto:3888955404@qq.com', image: 'image/links/gmail.svg' }
    ],

    /* 对应 Hexo source/_data/link.yml */
    links: [
      {
        title: '友情链接',
        desc: '',
        items: [
          { name: 'MC李大爷', url: 'https://mcldy.github.io', avatar: 'image/links/ldl.webp', desc: 'friend' },
          { name: 'Duck', url: 'https://publicstudio.dpdns.org/', avatar: 'image/links/duck.webp', desc: 'friend' },
          { name: 'Linksphotography', url: 'https://space.bilibili.com/3816626', avatar: 'image/links/hellolinks.webp', desc: '该网站的照片来源者' }
        ]
      },
      {
        title: '我的个人社交平台',
        desc: '欢迎各位来我的社交平台看看呀',
        items: [
          { name: 'Bilibili', url: 'https://space.bilibili.com/1764717602', avatar: 'image/links/bilibili.webp', desc: '中国最好的视频平台' },
          { name: 'Github', url: 'https://github.com/Ginphotography', avatar: 'image/links/github.webp', desc: '代码托管平台' }
        ]
      }
    ],

    /* 对应 Hexo 的 website 页面 */
    websites: [
      { name: 'Ginphotography', url: 'https://github.com/Ginphotography', desc: '代码仓库', tag: 'GitHub' },
      { name: 'Codegin', url: 'http://www.codegin.top', desc: '博客原站', tag: 'Blog' },
      { name: 'Bilibili', url: 'https://space.bilibili.com/1764717602', desc: '视频与日常', tag: 'Video' }
    ],

    /* 对应 Butterfly 主题的公告卡片 */
    notice: {
      title: '公告',
      text: '欢迎关注我的微信公众号',
      name: '清醒的活在当下',
      qr: 'image/links/wechat-qr.webp'
    },

    /* 赞助方式：收款码见 image/donate/，更换图片即可更新赞赏入口 */
    donate: {
      title: '赞助支持',
      desc: '如果这篇文章对你有帮助，可以请我喝杯咖啡。',
      note: '感谢每一份支持，你的鼓励是我继续写作的动力。',
      methods: [
        {
          id: 'wechat', name: '微信', icon: '微',
          title: '微信支付', hint: '打开微信扫一扫，扫描下方赞赏码',
          qr: 'image/donate/wechat.webp'
        },
        {
          id: 'alipay', name: '支付宝', icon: '支',
          title: '支付宝', hint: '打开支付宝扫一扫，扫描下方收款码',
          qr: 'image/donate/alipay.webp'
        }
      ]
    }
  };
})();
