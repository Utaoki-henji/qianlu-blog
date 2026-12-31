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
      '纤璐不会玩摄影与本兮味的紫诏共同维护的中英双语博客。探索喵星图、瞬选灵眸和暖暖诊所，浏览摄影作品，查阅《无限暖暖》PC 画质与排障指南。',
    brandTagline: '开源项目 · 摄影 · 计算机科普',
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
      tagline1: '用镜头收藏温度，用代码整理灵感。',
      tagline2: '我们做了三款开源工具，\n帮你整理游戏原片、挑选连拍和排查卡顿。',
      ctaProjects: '看开源项目',
      ctaGallery: '查看摄影作品',
      ctaPosts: '读最新文章',
      scrollHint: '向下滚动',
      pauseBackground: '暂停背景动画',
      resumeBackground: '继续背景动画'
    },
    views: {
      label: '{count} 次阅读'
    },
    comments: {
      title: '留言',
      lead: '说点什么吧，提交后经审核才会展示。',
      empty: '还没有留言，来抢个沙发。',
      loading: '留言加载中…',
      retry: '重新加载留言',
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
      siteTagline: '中英双语博客，分享开源摄影工具、摄影作品和《无限暖暖》PC 实用指南。',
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
      pageTitleSuffix: '开源项目、摄影作品与计算机科普',
      latestPosts: '最新文章',
      viewAllPosts: '查看全部文章',
      toolsTitle: '开源项目',
      allTools: '全部工具',
      source: '源码',
      siteSource: '本站源码',
      moreProjects: '更多 GitHub 项目',
      journeyTitle: '摄影之路',
      journeyLead: '从摸清手里的设备，到拍出认得出是自己拍的片子',
      galleryTitle: '作品集',
      galleryMore: '进入作品集',
      galleryLead: '记录光、街区与那些还没想好标题的瞬间',
      aboutTitle: '关于我们',
      aboutLead: '我们一起开发喵星图，也在这里用中英文分享摄影和开发手记。',
      aboutMore: '了解我们'
    },
    posts: {
      title: '文章',
      guides: '计算机科普',
      related: '相关阅读',
      description: '纤璐不会玩摄影的博客文章：摄影、计算机科普与开源工具开发记录。',
      empty: '还没有文章，敬请期待。',
      readMore: '阅读全文',
      backToList: '返回文章列表',
      publishedOn: '发布于',
      updatedOn: '更新于',
      readingTime: '约 {minutes} 分钟读完',
      wordCount: '{count} 字',
      characterCount: '{count} 字',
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
      countLead: '张照片，记录光、街区与那些还没想好标题的瞬间',
      lead: '记录光、街区与那些还没想好标题的瞬间',
      empty: '还没有照片，敬请期待。',
      readPhotography: '读摄影文章',
      viewJourney: '看看摄影之路',
      filter: '按作品分类筛选',
      all: '全部',
      categories: {
        portrait: '人像', landscape: '风景', street: '街拍', night: '夜景', game: '游戏摄影', other: '其他'
      },
      shootingTitle: '拍摄信息',
      shooting: {
        camera: '相机', lens: '镜头', focalLengthMm: '焦距', aperture: '光圈',
        shutter: '快门', iso: '感光度', takenAt: '拍摄日期'
      },
      loadFailed: '这张照片暂时无法加载',
      unavailable: '照片暂时无法加载，请稍后再试。',
      results: '当前显示 {count} 张照片',
      cardAria: '查看作品 {title}',
      modalTitle: '作品 {title}',
      modalDesc: '第 {current} 张，共 {total} 张。可使用左右方向键切换。',
      modalSingle: '仅有一张照片。',
      prev: '上一张',
      next: '下一张',
      close: '关闭',
      alt: '摄影作品 {title}'
    },
    tools: {
      title: '开源工具',
      description: '纤璐不会玩摄影的开源工具包括喵星图、瞬选灵眸和暖暖诊所。查看使用指南、项目源码和版本更新。',
      lead: '用喵星图整理游戏原片，用瞬选灵眸挑照片，用暖暖诊所排查闪退和卡顿。',
      viewDetail: '查看详情',
      openSource: '已开源',
      repo: 'GitHub 仓库',
      download: '下载正式版',
      changelog: '更新日志',
      source: '查看原始记录',
      status: { stable: '正式版', beta: '测试版', history: '历史记录', development: '开发中' },
      guides: '玩家指南',
      sampleCover: '暖暖诊所画质设置报告，使用模拟数据',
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
      description: '纤璐不会玩摄影与本兮味的紫诏两位开发者共同维护这个双语博客。认识喵星图、瞬选灵眸与暖暖诊所背后的开发者，看看他们的摄影作品和技术文章。',
      lead: '我们都玩《无限暖暖》，一起开发喵星图，也一起维护这个双语博客。',
      guide: {
        title: '探索本站',
        photography: '摄影',
        story: '读我的摄影手记',
        stages: '看我的拍摄练习'
      },
      whoTitle: '我们是谁',
      doingTitle: '在做的事',
      interests: ['人像摄影', '夜景', '无限暖暖', 'PC 画质与帧率优化', '开源工具', '计算机科普'],
      socialTitle: '全网同名：纤璐不会玩摄影',
      socialSub: '在下面这些地方也能找到我',
      projectsTitle: '项目与生态',
      projects: {
        meowstarmap: {
          name: '喵星图官网',
          desc: '按套装找回《无限暖暖》原片，查看机位和光圈。'
        },
        flashgaze: {
          name: '瞬选灵眸仓库',
          desc: '从连拍中挑出好照片，预览九宫格再导出。'
        },
        'nikki-doctor': {
          name: '暖暖诊所',
          desc: '对照日志排查闪退，比较拍照和跑图的画质方案。'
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
      more: '标签、友链与站点信息',
      collapsed: '博主与站点信息',
      tagline: '用镜头收藏温度，用代码整理灵感',
      aboutText:
        '我们开发开源工具，分享摄影作品，也写《无限暖暖》PC 画质和排障指南。',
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
    notFound: {
      title: '页面不存在',
      description: '你访问的页面可能已被移动或删除。',
      backHome: '返回首页'
    }
  },
  en: {
    siteName: '纤璐不会玩摄影',
    siteDescription:
      'Explore MeowStarMap, FlashGaze and Nikki Doctor, browse photos and read Infinity Nikki PC guides on this bilingual blog by 纤璐不会玩摄影 and 本兮味的紫诏.',
    brandTagline: 'Open source · Photography · PC guides',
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
      tagline1: 'Warmth through a lens, inspiration through code.',
      tagline2: 'Our open-source tools help you organize albums, pick your best shots and troubleshoot Infinity Nikki on PC.',
      ctaProjects: 'Explore open-source projects',
      ctaGallery: 'View my photography',
      ctaPosts: 'Read the latest posts',
      scrollHint: 'Scroll down',
      pauseBackground: 'Pause background animation',
      resumeBackground: 'Resume background animation'
    },
    views: {
      label: '{count} views'
    },
    comments: {
      title: 'Comments',
      lead: 'Say something — comments show up after review.',
      empty: 'No comments yet. Be the first.',
      loading: 'Loading comments…',
      retry: 'Reload comments',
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
      siteTagline: 'A bilingual blog featuring open-source photo tools, photography and practical Infinity Nikki PC guides.',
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
      pageTitleSuffix: 'Open-source projects, photography & PC guides',
      latestPosts: 'Latest Posts',
      viewAllPosts: 'View all posts',
      toolsTitle: 'Open-source projects',
      allTools: 'All tools',
      source: 'Source',
      siteSource: 'Website source',
      moreProjects: 'More projects on GitHub',
      journeyTitle: 'The Photography Journey',
      journeyLead: 'From figuring out the gear in my hands to shots you can tell are mine',
      galleryTitle: 'Gallery',
      galleryMore: 'Enter the gallery',
      galleryLead: 'Light, city blocks, and moments still waiting for a title',
      aboutTitle: 'About us',
      aboutLead: 'We build MeowStarMap together and share our photography and development notes in Chinese and English.',
      aboutMore: 'Meet us'
    },
    posts: {
      title: 'Posts',
      guides: 'Computer Guides',
      related: 'Related posts',
      description: 'Blog posts by 纤璐不会玩摄影: photography, computer-science explainers and open-source tooling.',
      empty: 'No posts yet. Stay tuned.',
      readMore: 'Read more',
      backToList: 'Back to posts',
      publishedOn: 'Published',
      updatedOn: 'Updated',
      readingTime: '{minutes} min read',
      wordCount: '{count} words',
      characterCount: '{count} characters',
      readingTimeShort: '{minutes} min read',
      toc: 'On this page',
      prev: 'Previous',
      next: 'Next',
      tags: 'Tags',
      category: 'Category',
      allTags: 'All tags',
      allCategories: 'All categories',
      articlesIn: '{count} posts',
      singlePost: '1 post',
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
      countLead: 'photos of light, city blocks, and moments still waiting for a title',
      singleLead: 'photo in the gallery',
      lead: 'Light, city blocks, and moments still waiting for a title',
      empty: 'No photos yet. Stay tuned.',
      readPhotography: 'Read about photography',
      viewJourney: 'Explore my photography journey',
      filter: 'Filter photos by category',
      all: 'All',
      categories: {
        portrait: 'Portraits', landscape: 'Landscapes', street: 'Street', night: 'Night', game: 'In-game', other: 'Other'
      },
      shootingTitle: 'Photo details',
      shooting: {
        camera: 'Camera', lens: 'Lens', focalLengthMm: 'Focal length', aperture: 'Aperture',
        shutter: 'Shutter speed', iso: 'ISO', takenAt: 'Date taken'
      },
      loadFailed: 'This photo could not be loaded.',
      unavailable: 'Photos are temporarily unavailable. Please try again later.',
      results: 'Photos shown: {count}',
      cardAria: 'View photo {title}',
      modalTitle: 'Photo {title}',
      modalDesc: 'Photo {current} of {total}. Use the left and right arrow keys to navigate.',
      modalSingle: 'Only one photo.',
      prev: 'Previous photo',
      next: 'Next photo',
      close: 'Close',
      alt: 'Photograph {title}'
    },
    tools: {
      title: 'Open-Source Tools',
      description: 'Explore MeowStarMap, FlashGaze, and Nikki Doctor. Find setup guides, project repositories, and release notes.',
      lead: 'Organize game photos with MeowStarMap, pick your best shots with FlashGaze and troubleshoot crashes with Nikki Doctor.',
      viewDetail: 'View details',
      openSource: 'Open source',
      repo: 'GitHub repository',
      download: 'Download stable',
      changelog: 'Changelog',
      source: 'View on GitHub',
      status: { stable: 'Stable', beta: 'Beta', history: 'Version history', development: 'In development' },
      guides: 'Player guides',
      sampleCover: 'Nikki Doctor graphics report using simulated data',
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
      description: 'Meet 纤璐不会玩摄影 and 本兮味的紫诏, the two developers behind this bilingual blog. Explore photography, PC guides, MeowStarMap, FlashGaze and Nikki Doctor.',
      lead: 'We both play Infinity Nikki. Together we build MeowStarMap and maintain this bilingual blog.',
      guide: {
        title: 'Explore the site',
        photography: 'Photography',
        story: 'Read my notes',
        stages: 'How I learned'
      },
      whoTitle: 'Who we are',
      doingTitle: "What we're working on",
      interests: ['Portrait photography', 'Night scenes', 'Infinity Nikki', 'PC graphics & frame-rate tuning', 'Open-source tools', 'Computer science explainers'],
      socialTitle: 'Same name everywhere: 纤璐不会玩摄影',
      socialSub: 'You can also find me here',
      projectsTitle: 'Projects & Ecosystem',
      projects: {
        meowstarmap: {
          name: 'MeowStarMap Website',
          desc: 'Find an Infinity Nikki photo by outfit and revisit its location and camera settings.'
        },
        flashgaze: {
          name: 'FlashGaze Repository',
          desc: 'Pick the best photos from a burst and preview a grid before exporting.'
        },
        'nikki-doctor': {
          name: 'Nikki Doctor',
          desc: 'Trace crashes and stutters in your logs and compare graphics profiles.'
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
      more: 'Tags, friends and site info',
      collapsed: 'Author and site info',
      tagline: 'Warmth through a lens, inspiration through code',
      aboutText:
        'We build open-source tools, share our photography and write Infinity Nikki PC guides.',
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
    notFound: {
      title: 'Page not found',
      description: 'The page you are looking for may have been moved or deleted.',
      backHome: 'Back to home'
    }
  }
} as const;
