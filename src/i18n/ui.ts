export const LANGS = ['zh', 'en'] as const;
export type Lang = (typeof LANGS)[number];
export const DEFAULT_LANG: Lang = 'zh';

export const HTML_LANG: Record<Lang, string> = { zh: 'zh-CN', en: 'en' };
export const OG_LOCALE: Record<Lang, string> = { zh: 'zh_CN', en: 'en_US' };

/** 语言元数据：新增语言时在 LANGS、本配置与各语言 ui 字典中补齐 */
export const LANG_META: Record<Lang, { switchLabel: string; shortLabel: string }> = {
  zh: { switchLabel: '简体中文', shortLabel: '中文' },
  en: { switchLabel: 'English', shortLabel: 'English' }
};

export const ui = {
  zh: {
    siteName: '纤璐不会玩摄影',
    siteDescription:
      '纤璐不会玩摄影 —— 摄影作品、计算机科普与开源工具。在搭配师的世界里，消解「暖暖玩家」与「不懂计算机」之间的刻板等号。',
    brandTagline: '摄影 · 科普 · 开源工具',
    nav: {
      home: '首页',
      posts: '文章',
      gallery: '作品集',
      tools: '开源工具',
      about: '关于',
      guestbook: '留言'
    },
    langSwitchAria: '切换到{lang}',
    langNames: { zh: '中文', en: '英文' },
    themeToDark: '切换到暗色模式',
    themeToLight: '切换到浅色模式',
    menu: '菜单',
    hero: {
      badge: '全网同名',
      tagline1: '在搭配师的世界里，顺手把计算机调教明白',
      tagline2: '消解「暖暖玩家」与「不懂计算机」之间的刻板等号',
      ctaMeowStarMap: '喵星图官网',
      ctaFlashGaze: '瞬选灵眸仓库',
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
    links: {
      title: '友情链接',
      description: '纤璐不会玩摄影的友情链接与申请入口：请先挂上本站友链，再提交互换申请。',
      lead: '欢迎友链互换。请先在贵站挂上本站友链，再提交申请；提交时会自动检测贵站页面是否已包含本站友链。',
      siteCardTitle: '本站友链信息',
      labels: {
        name: '站点名称',
        url: '站点地址',
        tagline: '站点描述',
        avatar: '头像地址'
      },
      siteTagline: '纤璐不会玩摄影 —— 摄影作品、计算机科普与开源工具。',
      requirementTitle: '申请要求',
      requirement: '请先在贵站挂上本站友链，再提交申请；提交时会自动检测贵站页面是否已包含本站友链。',
      requirementDetail: '提交时会抓取贵站页面，确认其中已包含指向 {siteUrl} 的链接。',
      existingTitle: '友情链接',
      existingEmpty: '还没有友链，欢迎成为第一个互换友链的站点。',
      form: {
        title: '申请友链',
        lead: '填写贵站信息提交申请，审核通过后会展示在本页与主页侧栏。',
        name: '站点名称',
        namePlaceholder: '如：某某的博客',
        url: '站点地址',
        urlPlaceholder: 'https://example.com/',
        description: '站点描述（可选）',
        descriptionPlaceholder: '一句话介绍贵站',
        avatar: '头像地址（可选）',
        avatarPlaceholder: 'https://… 或 /avatar.png',
        submit: '提交申请',
        submitting: '提交中…',
        pending: '申请已提交，等待审核',
        invalid: '请填写站点名称和站点地址。',
        urlInvalid: '站点地址须以 http:// 或 https:// 开头。',
        avatarInvalid: '头像地址须以 http://、https:// 或 / 开头。',
        failed: '提交失败，请稍后再试。'
      }
    },
    home: {
      pageTitleSuffix: '摄影作品、计算机科普与开源工具',
      latestPosts: '最新文章',
      viewAllPosts: '查看全部文章',
      toolsTitle: '开源工具',
      toolsLead: '把「暖暖玩家」和「不懂计算机」之间的等号，一点点擦掉',
      galleryTitle: '作品集',
      galleryMore: '进入作品集',
      galleryLead: '记录光、街区与那些还没想好标题的瞬间',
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
      wordCount: '{count} 字',
      readingTimeShort: '{minutes} 分钟',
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
      timelineFoot: '继续记录，让时间长出新的枝叶。',
      tagPageDescription: '关于「{tag}」的文章列表 — {siteName}',
      categoryPageDescription: '「{category}」分类下的文章列表 — {siteName}',
      backToTop: '回到顶部',
      copyrightTitle: '版权声明',
      copyrightAuthor: '作者',
      copyrightPostTitle: '文章标题',
      copyrightLink: '原文链接',
      copyrightPublished: '发布日期',
      copyrightUpdated: '更新日期',
      copyrightLicense: '许可协议',
      copyrightLicenseNote: '本文采用 {license} 许可协议，转载请注明出处。',
      copyLink: '复制链接',
      linkCopied: '已复制链接',
      outdatedNotice: '本文最后更新于 {date}，已超过 {days} 天，内容可能已过时。'
    },
    gallery: {
      title: '作品集',
      description: '纤璐不会玩摄影的摄影作品集：人像、夜景与城市街区的光影记录。',
      lead: '记录光、街区与那些还没想好标题的瞬间',
      empty: '还没有照片，敬请期待。',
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
      backToList: '返回开源工具',
      coverAlt: '{name} 封面'
    },
    about: {
      title: '关于',
      description: '关于纤璐不会玩摄影与本兮味的紫诏：两位开发者共同维护的个人主页，记录摄影作品、计算机科普与喵星图、瞬选灵眸等开源工具。',
      lead: '两位开发者，一起记录光、代码与开源工具',
      whoTitle: '我们是谁',
      doingTitle: '在做的事',
      interests: ['人像摄影', '夜景', '无限暖暖', 'PC 画质与帧率优化', '开源工具', '计算机科普'],
      socialTitle: '全网同名：纤璐不会玩摄影',
      socialSub: '在下面这些地方也能找到我',
      projectsTitle: '项目与生态',
      projectsLead: '我们正在维护的开源项目与站点入口',
      projects: {
        meowstarmap: {
          name: '喵星图官网',
          desc: '无限暖暖相册管理工具 MeowStarMap 的官方网站'
        },
        flashgaze: {
          name: '瞬选灵眸仓库',
          desc: '本地图像评分 CLI FlashGaze 的 GitHub 仓库'
        }
      }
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
      tagline: '用镜头收藏温度，用代码整理灵感',
      aboutText:
        '这里记录摄影作品、计算机科普与开源工具。用镜头收藏温度，用代码整理灵感。',
      tagsTitle: '标签',
      categoriesTitle: '分类',
      toolsTitle: '开源工具',
      linksTitle: '友情链接',
      linksApply: '申请友链',
      siteInfoTitle: '站点信息',
      siteInfo: {
        runningDays: '已运行',
        daysUnit: '天',
        totalViews: '总访问',
        todayViews: '今日访问',
        viewsUnit: '次',
        posts: '文章',
        postsUnit: '篇'
      },
      statsPosts: '文章',
      statsTags: '标签',
      statsCategories: '分类'
    },
    rss: {
      feedTitle: '{siteName} · 博客',
      linkTitle: '{siteName} · RSS'
    },
    footer: {
      copyright: '© {year} 纤璐不会玩摄影 · 以 MIT 协议开源',
      links: '友情链接',
      rss: 'RSS 订阅',
      sitemap: '站点地图',
      builtWith: '基于 Astro 构建'
    },
    share: {
      label: '分享',
      openAria: '分享当前页面',
      title: '分享此页',
      close: '关闭',
      native: '系统分享',
      copy: '复制链接',
      copied: '已复制',
      copyFailed: '复制失败，请手动复制地址栏链接',
      wechat: '微信',
      wechatHint: '打开微信扫一扫，分享给好友或朋友圈',
      articleShare: '分享这篇文章',
      articleShareHint: '分享到其他平台',
      qrAria: '{title} 的二维码',
      platforms: {
        weibo: '微博',
        tieba: '贴吧',
        qq: 'QQ 好友',
        qzone: 'QQ 空间',
        facebook: 'Facebook',
        telegram: 'Telegram',
        x: 'X'
      }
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
    brandTagline: 'Photography · Explainers · Tools',
    nav: {
      home: 'Home',
      posts: 'Posts',
      gallery: 'Gallery',
      tools: 'Open Source',
      about: 'About',
      guestbook: 'Guestbook'
    },
    langSwitchAria: 'Switch to {lang}',
    langNames: { zh: 'Chinese', en: 'English' },
    themeToDark: 'Switch to dark mode',
    themeToLight: 'Switch to light mode',
    menu: 'Menu',
    hero: {
      badge: 'Same name everywhere',
      tagline1: "In a stylist's world, getting computers to behave along the way",
      tagline2: 'Breaking the stereotype that equates Infinity Nikki players with being bad at computers',
      ctaMeowStarMap: 'MeowStarMap Website',
      ctaFlashGaze: 'FlashGaze Repository',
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
    links: {
      title: 'Friends',
      description: 'Friends and link exchange for 纤璐不会玩摄影: add this site’s link first, then submit an exchange request.',
      lead: 'Link exchange welcome. Please add this site’s link to your website before applying; your page will be checked automatically for a link back to this site.',
      siteCardTitle: 'This Site’s Link Info',
      labels: {
        name: 'Site name',
        url: 'Site URL',
        tagline: 'Description',
        avatar: 'Avatar URL'
      },
      siteTagline: 'Photography, computer-science explainers and open-source tools.',
      requirementTitle: 'Before You Apply',
      requirement: 'Please add a link to this site on your website first. When you submit, your page will be checked automatically for a link back to this site.',
      requirementDetail: 'Your page must contain a link to {siteUrl} to be accepted.',
      existingTitle: 'Friends',
      existingEmpty: 'No links yet — be the first to exchange links.',
      form: {
        title: 'Apply for a Link Exchange',
        lead: 'Send your site information; once approved it will appear on this page and in the homepage sidebar.',
        name: 'Site name',
        namePlaceholder: 'e.g. My Blog',
        url: 'Site URL',
        urlPlaceholder: 'https://example.com/',
        description: 'Description (optional)',
        descriptionPlaceholder: 'A one-line intro to your site',
        avatar: 'Avatar URL (optional)',
        avatarPlaceholder: 'https://… or /avatar.png',
        submit: 'Submit',
        submitting: 'Submitting…',
        pending: 'Application submitted. Waiting for review.',
        invalid: 'Please fill in the site name and site URL.',
        urlInvalid: 'Site URL must start with http:// or https://.',
        avatarInvalid: 'Avatar URL must start with http://, https://, or /.',
        failed: 'Submission failed. Please try again later.'
      }
    },
    home: {
      pageTitleSuffix: 'Photography, explainers & open-source tools',
      latestPosts: 'Latest Posts',
      viewAllPosts: 'View all posts',
      toolsTitle: 'Open-Source Tools',
      toolsLead: 'Erasing, bit by bit, the equals sign between “Infinity Nikki players” and “bad at computers”',
      galleryTitle: 'Gallery',
      galleryMore: 'Enter the gallery',
      galleryLead: 'Light, city blocks, and moments still waiting for a title',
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
      wordCount: '{count} words',
      readingTimeShort: '{minutes} min read',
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
      timelineFoot: 'Still writing — letting time grow new branches.',
      tagPageDescription: 'Posts tagged “{tag}” — {siteName}',
      categoryPageDescription: 'Posts in “{category}” — {siteName}',
      backToTop: 'Back to top',
      copyrightTitle: 'Copyright',
      copyrightAuthor: 'Author',
      copyrightPostTitle: 'Article',
      copyrightLink: 'Original link',
      copyrightPublished: 'Published',
      copyrightUpdated: 'Updated',
      copyrightLicense: 'License',
      copyrightLicenseNote: 'This work is licensed under {license}. Please credit the original source when reposting.',
      copyLink: 'Copy link',
      linkCopied: 'Link copied',
      outdatedNotice:
        'This article was last updated on {date}. It has been more than {days} days, so some content may be out of date.'
    },
    gallery: {
      title: 'Gallery',
      description: 'Photography by 纤璐不会玩摄影: portraits, night scenes and city light.',
      lead: 'Light, city blocks, and moments still waiting for a title',
      empty: 'No photos yet. Stay tuned.',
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
      backToList: 'Back to tools',
      coverAlt: '{englishName} cover'
    },
    about: {
      title: 'About',
      description: 'About 纤璐不会玩摄影 and 本兮味的紫诏: two developers sharing this personal site, photography, computer-science explainers, and open-source tools including MeowStarMap and FlashGaze.',
      lead: 'Two developers — photography, code, and open-source tools',
      whoTitle: 'Who we are',
      doingTitle: "What we're working on",
      interests: ['Portrait photography', 'Night scenes', 'Infinity Nikki', 'PC graphics & frame-rate tuning', 'Open-source tools', 'Computer science explainers'],
      socialTitle: 'Same name everywhere: 纤璐不会玩摄影',
      socialSub: 'You can also find me here',
      projectsTitle: 'Projects & Ecosystem',
      projectsLead: 'Open-source projects and sites we maintain',
      projects: {
        meowstarmap: {
          name: 'MeowStarMap Website',
          desc: 'Official website of MeowStarMap, the Infinity Nikki album manager'
        },
        flashgaze: {
          name: 'FlashGaze Repository',
          desc: 'GitHub repository of FlashGaze, a local image-scoring CLI'
        }
      }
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
      tagline: 'Warmth through a lens, inspiration through code',
      aboutText:
        'Photography, computer-science explainers and open-source tools. Collecting warmth through a lens, organizing inspiration with code.',
      tagsTitle: 'Tags',
      categoriesTitle: 'Categories',
      toolsTitle: 'Tools',
      linksTitle: 'Friends',
      linksApply: 'Apply for a link',
      siteInfoTitle: 'Site Info',
      siteInfo: {
        runningDays: 'Running for',
        daysUnit: 'days',
        totalViews: 'Total views',
        todayViews: 'Today',
        viewsUnit: 'views',
        posts: 'Posts',
        postsUnit: 'posts'
      },
      statsPosts: 'Posts',
      statsTags: 'Tags',
      statsCategories: 'Categories'
    },
    rss: {
      feedTitle: '{siteName} · Blog',
      linkTitle: '{siteName} (EN) · RSS'
    },
    footer: {
      copyright: '© {year} 纤璐不会玩摄影 · Open source under the MIT License',
      links: 'Friends',
      rss: 'RSS Feed',
      sitemap: 'Sitemap',
      builtWith: 'Built with Astro'
    },
    share: {
      label: 'Share',
      openAria: 'Share this page',
      title: 'Share this page',
      close: 'Close',
      native: 'System share',
      copy: 'Copy link',
      copied: 'Copied',
      copyFailed: 'Copy failed — please copy the address manually',
      wechat: 'WeChat',
      wechatHint: 'Scan with WeChat to share with friends or Moments',
      articleShare: 'Share this article',
      articleShareHint: 'Share to other platforms',
      qrAria: 'QR code for {title}',
      platforms: {
        weibo: 'Weibo',
        tieba: 'Tieba',
        qq: 'QQ',
        qzone: 'Qzone',
        facebook: 'Facebook',
        telegram: 'Telegram',
        x: 'X'
      }
    },
    notFound: {
      title: 'Page not found',
      description: 'The page you are looking for may have been moved or deleted.',
      backHome: 'Back to home'
    }
  }
} as const;
