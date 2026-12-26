export const LANGS = ['zh', 'en'] as const;
export type Lang = (typeof LANGS)[number];
export const DEFAULT_LANG: Lang = 'zh';

export const HTML_LANG: Record<Lang, string> = { zh: 'zh-CN', en: 'en' };
export const OG_LOCALE: Record<Lang, string> = { zh: 'zh_CN', en: 'en_US' };

export const ui = {
  zh: {
    siteName: '纤璐不会玩摄影',
    siteDescription:
      '纤璐不会玩摄影 —— 摄影作品、计算机科普与开源工具。在搭配师的世界里，消解「暖暖玩家」与「不懂计算机」之间的刻板等号。',
    nav: {
      home: '首页',
      posts: '文章',
      gallery: '作品集',
      tools: '开源工具',
      about: '关于',
      guestbook: '留言'
    },
    langSwitch: 'English',
    langSwitchAria: '切换到英文',
    themeToDark: '切换到暗色模式',
    themeToLight: '切换到浅色模式',
    menu: '菜单',
    hero: {
      badge: '全网同名',
      tagline1: '在搭配师的世界里，顺手把计算机调教明白',
      tagline2: '消解「暖暖玩家」与「不懂计算机」之间的刻板等号',
      ctaPosts: '阅读最新文章',
      ctaGallery: '查看摄影作品',
      ctaTools: '浏览开源工具',
      scrollHint: '向下滚动'
    },
    views: {
      label: '{count} 次阅读'
    },
    comments: {
      title: '留言',
      lead: '说点什么吧，提交后经审核才会展示。',
      empty: '还没有留言，来抢个沙发。',
      loading: '留言加载中…',
      loadFailed: '留言暂时加载不出来，请稍后再试。',
      nickname: '昵称',
      nicknamePlaceholder: '怎么称呼你',
      website: '个人站点（可选）',
      websitePlaceholder: 'https://',
      content: '留言内容',
      contentPlaceholder: '想说的话…',
      submit: '提交留言',
      submitting: '提交中…',
      pending: '留言已提交，审核通过后会展示在这里。',
      invalid: '请填写昵称和留言内容。',
      websiteInvalid: '个人站点链接须以 http:// 或 https:// 开头。',
      failed: '提交失败，请稍后再试。',
      countLabel: '共 {count} 条留言'
    },
    guestbook: {
      title: '留言板',
      description: '给纤璐不会玩摄影留言：想说的话、建议或只是路过打个招呼。',
      lead: '路过留个脚印吧，审核通过后会展示在这块留言板上。'
    },
    home: {
      latestPosts: '最新文章',
      viewAllPosts: '查看全部文章',
      toolsTitle: '开源工具',
      toolsLead: '把「暖暖玩家」和「不懂计算机」之间的等号，一点点擦掉',
      galleryTitle: '作品集',
      galleryMore: '进入作品集',
      galleryLead: '20 张照片，记录光、街区与那些还没想好标题的瞬间',
      aboutTitle: '关于我',
      aboutMore: '了解更多'
    },
    posts: {
      title: '文章',
      description: '纤璐不会玩摄影的博客文章：摄影、计算机科普与开源工具开发记录。',
      empty: '还没有文章，敬请期待。',
      readMore: '阅读全文',
      backToList: '返回文章列表',
      publishedOn: '发布于',
      updatedOn: '更新于',
      readingTime: '约 {minutes} 分钟读完',
      toc: '本页目录',
      prev: '上一篇',
      next: '下一篇',
      tags: '标签',
      category: '分类',
      allTags: '全部标签',
      allCategories: '全部分类',
      articlesIn: '共 {count} 篇',
      timelineKicker: 'THE TIMELINE',
      timelineTitle: '时光里的记录',
      timelineCount: '本页 {count} 篇',
      timelineFoot: '继续记录，让时间长出新的枝叶。'
    },
    gallery: {
      title: '作品集',
      description: '纤璐不会玩摄影的摄影作品集：人像、夜景与城市街区的光影记录。',
      lead: '20 张照片，记录光、街区与那些还没想好标题的瞬间',
      cardAria: '查看作品 {title}',
      modalTitle: '作品 {title}',
      modalDesc: '第 {current} 张，共 {total} 张。可使用左右方向键切换。',
      prev: '上一张',
      next: '下一张',
      close: '关闭',
      alt: '摄影作品 {title}'
    },
    tools: {
      title: '开源工具',
      description: '纤璐不会玩摄影的开源工具：喵星图（MeowStarMap）与瞬选灵眸（FlashGaze）。',
      lead: '把「暖暖玩家」和「不懂计算机」之间的等号，一点点擦掉',
      viewDetail: '查看详情',
      repo: 'GitHub 仓库',
      download: '下载',
      version: '当前版本',
      language: '语言',
      license: '许可证',
      platforms: '平台',
      features: '核心特性',
      overview: '项目简介',
      quickStart: '快速开始',
      links: '相关链接',
      backToList: '返回开源工具'
    },
    about: {
      title: '关于',
      description: '关于纤璐不会玩摄影：独立创作者，拍照也写代码，做无限暖暖的计算机科普与开源工具。',
      lead: '消解「暖暖玩家」与「不懂计算机」之间的刻板等号',
      whoTitle: '我是谁',
      bio1: '我是纤璐，全网同名「纤璐不会玩摄影」——一个用镜头收藏温度、用代码整理灵感的独立创作者。平时拍照，也写代码。',
      bio2: '在搭配师的世界里做轻量计算机科普：把无限暖暖的画质、帧率、闪退这些事，拆成一步步能照着做的设置，发在 B 站、小红书等平台。',
      bio3: '后来干脆把经验做成了开源工具：喵星图（MeowStarMap，前身 NikkiGallery）替玩家把散落的游戏截图与录像管成一本本地相册，瞬选灵眸（FlashGaze）用 AI 在本机批量给照片打分——与其每次都从头教一遍，不如让它们自己跑起来。',
      doingTitle: '在做的事',
      interests: ['人像摄影', '夜景', '无限暖暖', 'PC 画质与帧率优化', '开源工具', '计算机科普'],
      journeyTitle: '摄影之路',
      journeyLead: '从摸清手里的设备，到拍出认得出是自己拍的片子',
      socialTitle: '全网同名：纤璐不会玩摄影',
      socialSub: '在下面这些地方也能找到我'
    },
    social: {
      douyin: '抖音',
      bilibili: '哔哩哔哩',
      xiaohongshu: '小红书',
      qq: 'QQ',
      github: 'GitHub'
    },
    sidebar: {
      aboutTitle: '关于本站',
      aboutText:
        '这里记录摄影作品、计算机科普与开源工具。用镜头收藏温度，用代码整理灵感。',
      tagsTitle: '标签',
      categoriesTitle: '分类',
      toolsTitle: '开源工具',
      linksTitle: '友情链接',
      linksMore: '更多'
    },
    footer: {
      copyright: '© {year} 纤璐不会玩摄影 · 以 MIT 协议开源',
      rss: 'RSS 订阅',
      sitemap: '站点地图',
      builtWith: '基于 Astro 构建'
    },
    notFound: {
      title: '页面不存在',
      description: '你访问的页面可能已被移动或删除。',
      backHome: '返回首页'
    }
  },
  en: {
    siteName: '纤璐不会玩摄影',
    siteDescription:
      'Photography, computer-science explainers and open-source tools by 纤璐不会玩摄影 — breaking the stereotype that styling-game players can\'t understand computers.',
    nav: {
      home: 'Home',
      posts: 'Posts',
      gallery: 'Gallery',
      tools: 'Open Source',
      about: 'About',
      guestbook: 'Guestbook'
    },
    langSwitch: '简体中文',
    langSwitchAria: 'Switch to Chinese',
    themeToDark: 'Switch to dark mode',
    themeToLight: 'Switch to light mode',
    menu: 'Menu',
    hero: {
      badge: 'Same name everywhere',
      tagline1: "In a stylist's world, getting computers to behave along the way",
      tagline2: 'Breaking the stereotype that equates Infinity Nikki players with being bad at computers',
      ctaPosts: 'Read the latest posts',
      ctaGallery: 'View my photography',
      ctaTools: 'Browse open-source tools',
      scrollHint: 'Scroll down'
    },
    views: {
      label: '{count} views'
    },
    comments: {
      title: 'Comments',
      lead: 'Say something — comments show up after review.',
      empty: 'No comments yet. Be the first.',
      loading: 'Loading comments…',
      loadFailed: 'Comments are unavailable right now. Please try again later.',
      nickname: 'Nickname',
      nicknamePlaceholder: 'What should I call you',
      website: 'Website (optional)',
      websitePlaceholder: 'https://',
      content: 'Comment',
      contentPlaceholder: 'Write your thoughts…',
      submit: 'Post comment',
      submitting: 'Posting…',
      pending: 'Your comment was submitted and will appear after review.',
      invalid: 'Please fill in your nickname and comment.',
      websiteInvalid: 'Website must start with http:// or https://.',
      failed: 'Failed to submit. Please try again later.',
      countLabel: '{count} comments'
    },
    guestbook: {
      title: 'Guestbook',
      description: 'Leave a message for 纤璐不会玩摄影: thoughts, suggestions, or just say hi.',
      lead: 'Drop a note — it will show up here once approved.'
    },
    home: {
      latestPosts: 'Latest Posts',
      viewAllPosts: 'View all posts',
      toolsTitle: 'Open-Source Tools',
      toolsLead: 'Erasing, bit by bit, the equals sign between “Infinity Nikki players” and “bad at computers”',
      galleryTitle: 'Gallery',
      galleryMore: 'Enter the gallery',
      galleryLead: '20 photos of light, city blocks, and moments still waiting for a title',
      aboutTitle: 'About Me',
      aboutMore: 'Learn more'
    },
    posts: {
      title: 'Posts',
      description: 'Blog posts by 纤璐不会玩摄影: photography, computer-science explainers and open-source tooling.',
      empty: 'No posts yet. Stay tuned.',
      readMore: 'Read more',
      backToList: 'Back to posts',
      publishedOn: 'Published',
      updatedOn: 'Updated',
      readingTime: '{minutes} min read',
      toc: 'On this page',
      prev: 'Previous',
      next: 'Next',
      tags: 'Tags',
      category: 'Category',
      allTags: 'All tags',
      allCategories: 'All categories',
      articlesIn: '{count} posts',
      timelineKicker: 'THE TIMELINE',
      timelineTitle: 'Notes through time',
      timelineCount: '{count} posts',
      timelineFoot: 'Still writing — letting time grow new branches.'
    },
    gallery: {
      title: 'Gallery',
      description: 'Photography by 纤璐不会玩摄影: portraits, night scenes and city light.',
      lead: '20 photos of light, city blocks, and moments still waiting for a title',
      cardAria: 'View photo {title}',
      modalTitle: 'Photo {title}',
      modalDesc: 'Photo {current} of {total}. Use the left and right arrow keys to navigate.',
      prev: 'Previous photo',
      next: 'Next photo',
      close: 'Close',
      alt: 'Photograph {title}'
    },
    tools: {
      title: 'Open-Source Tools',
      description: 'Open-source tools by 纤璐不会玩摄影: MeowStarMap (喵星图) and FlashGaze (瞬选灵眸).',
      lead: 'Erasing, bit by bit, the equals sign between “Infinity Nikki players” and “bad at computers”',
      viewDetail: 'View details',
      repo: 'GitHub repository',
      download: 'Download',
      version: 'Version',
      language: 'Language',
      license: 'License',
      platforms: 'Platforms',
      features: 'Key Features',
      overview: 'Overview',
      quickStart: 'Quick Start',
      links: 'Links',
      backToList: 'Back to tools'
    },
    about: {
      title: 'About',
      description: 'About 纤璐不会玩摄影: independent creator who takes photos, writes code, and makes Infinity Nikki computer explainers and open-source tools.',
      lead: 'Breaking the stereotype that equates Infinity Nikki players with being bad at computers',
      whoTitle: 'Who I am',
      bio1: "I'm QianLu, known everywhere as “纤璐不会玩摄影” — an independent creator who collects warmth through a lens and organizes inspiration with code. I take photos, and I write code.",
      bio2: "I make bite-sized computer explainers for the styling community: turning Infinity Nikki's graphics, frame rates, and crashes into step-by-step settings anyone can follow, published on Bilibili, Xiaohongshu, and more.",
      bio3: "Eventually I turned that experience into open-source tools: MeowStarMap keeps players' scattered screenshots and recordings as one local album, and FlashGaze uses AI to batch-score photos on your own machine — instead of teaching it all from scratch every time, I let the tools run themselves.",
      doingTitle: "What I'm working on",
      interests: ['Portrait photography', 'Night scenes', 'Infinity Nikki', 'PC graphics & frame-rate tuning', 'Open-source tools', 'Computer science explainers'],
      journeyTitle: 'The Photography Journey',
      journeyLead: 'From figuring out the gear in my hands to shots you can tell are mine',
      socialTitle: 'Same name everywhere: 纤璐不会玩摄影',
      socialSub: 'You can also find me here'
    },
    social: {
      douyin: 'Douyin',
      bilibili: 'Bilibili',
      xiaohongshu: 'Xiaohongshu',
      qq: 'QQ',
      github: 'GitHub'
    },
    sidebar: {
      aboutTitle: 'About',
      aboutText:
        'Photography, computer-science explainers and open-source tools. Collecting warmth through a lens, organizing inspiration with code.',
      tagsTitle: 'Tags',
      categoriesTitle: 'Categories',
      toolsTitle: 'Tools',
      linksTitle: 'Friends',
      linksMore: 'More'
    },
    footer: {
      copyright: '© {year} 纤璐不会玩摄影 · Open source under the MIT License',
      rss: 'RSS Feed',
      sitemap: 'Sitemap',
      builtWith: 'Built with Astro'
    },
    notFound: {
      title: 'Page not found',
      description: 'The page you are looking for may have been moved or deleted.',
      backHome: 'Back to home'
    }
  }
} as const;
