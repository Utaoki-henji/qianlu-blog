import type { Lang } from '../i18n/ui';

export interface ToolFeature {
  title: string;
  description: string;
}

export interface ToolSnippet {
  label: string;
  language: string;
  code: string;
}

export interface ToolLink {
  label: string;
  href: string;
}

export interface ToolContent {
  tagline: string;
  summary: string;
  description: string;
  overview: string[];
  features: ToolFeature[];
  quickStart: ToolSnippet[];
  links: ToolLink[];
}

export interface Tool {
  slug: string;
  name: string;
  englishName: string;
  alias?: string;
  repoUrl: string;
  releasesUrl?: string;
  cover: string;
  language: string;
  license: string;
  version: string;
  platforms: string;
  keywords: string[];
  /** 最近更新时间（YYYY-MM-DD），用于 sitemap lastmod */
  updatedAt?: string;
  content: Record<Lang, ToolContent>;
}

export const TOOLS: readonly Tool[] = [
  {
    slug: 'meowstarmap',
    name: '喵星图',
    englishName: 'MeowStarMap',
    alias: '暖暖相册 / NikkiGallery',
    repoUrl: 'https://github.com/QianQianLuLu1/MeowStarMap',
    releasesUrl: 'https://github.com/QianQianLuLu1/MeowStarMap/releases',
    cover: '/projects/nikki-cover.webp',
    language: 'TypeScript',
    license: 'MIT',
    version: '3.0.1',
    platforms: 'Windows 10 / 11',
    updatedAt: '2026-12-16',
    keywords: ['无限暖暖', '相册管理', '桌面软件', 'Electron', '本地优先', '插件系统'],
    content: {
      zh: {
        tagline: '面向《无限暖暖》打造的专属轻量化专业桌面媒体管理工具',
        summary:
          '喵星图（MeowStarMap，前身 NikkiGallery「暖暖图库」）是一款为《无限暖暖》玩家打造的 Windows 桌面相册管理软件：自动扫描游戏截图与录屏，提供浏览、编辑、分类、整理与同步等一站式能力，所有数据都只留在本地。',
        description:
          '喵星图（MeowStarMap）是面向《无限暖暖》玩家的本地桌面相册管理工具，支持游戏截图自动扫描、多视图图库、图片编辑与视频处理、分类整理、重复检测与局域网同步，数据全部存储在本机。',
        overview: [
          '喵星图（MeowStarMap，前身 NikkiGallery「暖暖图库」）是一款 Windows 桌面端相册管理软件，为《无限暖暖》玩家而设计：自动扫描游戏截图与录屏文件，提供专业的图片浏览、编辑、分类管理与搜索能力，一站式覆盖相册生活的全流程。',
          '所有数据都存储在本地，不上传任何云端——相册里的每一张搭配作品，都只属于你自己。'
        ],
        features: [
          {
            title: '智能扫描',
            description:
              '自动定位游戏目录（Steam / Epic 注册表 + 全盘签名扫描），增量扫描、多盘符并发；智能区分游戏截图、启动器缓存与云相册三类来源。'
          },
          {
            title: '多视图图库',
            description:
              '网格、列表、瀑布流、时间线、活动时间轴 5 种浏览模式，全屏查看与幻灯片播放，Ctrl / Shift 多选批量操作。'
          },
          {
            title: '专业图片编辑',
            description:
              '14 项基础调整 + HSL 八色独立调色 + RGB 多通道曲线 + 色调分离 + 滤镜预设，完整撤销 / 重做与批量应用。'
          },
          {
            title: '视频处理',
            description: '缩略图提取、视频裁剪、0.25x–4x 调速、格式转换、Apple Live Photo 导出。'
          },
          {
            title: '智能整理',
            description:
              '系统分类 + 三级自定义分类树（拖拽排序 / 颜色标签），标签管理，5 种智能分组维度（相册类型 / 场景 / 时段 / 套装 / 类型）。'
          },
          {
            title: '重复检测',
            description: 'SHA256 精确比对 + 感知哈希（pHash）双重检测，4 维智能评分推荐保留项。'
          },
          {
            title: '分享与备份',
            description:
              '微信 / QQ / vivo 剪贴板分享 + WiFi 局域网传输（PIN 鉴权）；自动定时备份 + 手动备份，5 份 LRU 轮转保留。'
          },
          {
            title: '插件扩展',
            description:
              '3.0 引入全新插件架构：插件市场、离线解码、照片与视频工坊、足迹地图、年度报告、跨网分享与设备同步均以插件形式接入。'
          }
        ],
        quickStart: [
          {
            label: '下载安装包',
            language: 'text',
            code: '前往 GitHub Releases 下载最新版 MeowStarMap-Setup-*.exe 安装包，双击安装即可。'
          }
        ],
        links: [
          { label: 'GitHub 仓库', href: 'https://github.com/QianQianLuLu1/MeowStarMap' },
          { label: '下载最新版', href: 'https://github.com/QianQianLuLu1/MeowStarMap/releases' },
          {
            label: '开发文档',
            href: 'https://github.com/QianQianLuLu1/MeowStarMap/blob/main/docs/DEVELOPMENT.md'
          }
        ]
      },
      en: {
        tagline: 'A dedicated, lightweight, professional desktop media manager built for Infinity Nikki',
        summary:
          'MeowStarMap (formerly NikkiGallery) is a Windows desktop album manager for Infinity Nikki players: it scans game screenshots and recordings automatically and covers browsing, editing, organizing and local-network sync — with every byte of data kept on your own machine.',
        description:
          'MeowStarMap is a local desktop album manager for Infinity Nikki players, with automatic screenshot scanning, multiple gallery views, photo editing, video tools, smart organizing, duplicate detection and LAN sync. All data stays on your device.',
        overview: [
          'MeowStarMap (formerly NikkiGallery) is a Windows desktop album management app designed for Infinity Nikki players: it automatically scans in-game screenshots and recordings and offers professional browsing, editing, categorizing and search capabilities across the whole photo-library workflow.',
          'All data is stored locally and never uploaded to any cloud — every styling shot in your album belongs to you alone.'
        ],
        features: [
          {
            title: 'Smart scanning',
            description:
              'Finds the game directory automatically (Steam / Epic registry + full-disk signature scan), with incremental multi-drive scanning and smart separation of game screenshots, launcher cache and cloud album sources.'
          },
          {
            title: 'Multiple gallery views',
            description:
              'Grid, list, masonry, timeline and activity timeline — five browsing modes with fullscreen viewing, slideshow playback and Ctrl / Shift multi-select batch operations.'
          },
          {
            title: 'Professional editing',
            description:
              '14 basic adjustments + 8-color HSL grading + RGB curves + split toning + filter presets, with full undo / redo and batch apply.'
          },
          {
            title: 'Video tools',
            description: 'Thumbnail extraction, trimming, 0.25x–4x speed control, format conversion and Apple Live Photo export.'
          },
          {
            title: 'Smart organizing',
            description:
              'Built-in categories + a three-level custom category tree (drag to sort / color labels), tag management and 5 smart grouping dimensions.'
          },
          {
            title: 'Duplicate detection',
            description: 'SHA256 exact matching plus perceptual hash (pHash), with a 4-dimension score recommending what to keep.'
          },
          {
            title: 'Sharing & backup',
            description:
              'Clipboard sharing for WeChat / QQ / vivo + WiFi LAN transfer with PIN auth; scheduled and manual backups with 5-copy LRU rotation.'
          },
          {
            title: 'Plugin architecture',
            description:
              'Version 3.0 introduces a plugin architecture: plugin market, offline decoder, photo & video studio, footprint map, annual report, cross-WAN sharing and device sync all ship as plugins.'
          }
        ],
        quickStart: [
          {
            label: 'Download the installer',
            language: 'text',
            code: 'Download the latest MeowStarMap-Setup-*.exe from GitHub Releases and run it.'
          }
        ],
        links: [
          { label: 'GitHub repository', href: 'https://github.com/QianQianLuLu1/MeowStarMap' },
          { label: 'Download latest release', href: 'https://github.com/QianQianLuLu1/MeowStarMap/releases' },
          {
            label: 'Development docs',
            href: 'https://github.com/QianQianLuLu1/MeowStarMap/blob/main/docs/DEVELOPMENT.md'
          }
        ]
      }
    }
  },
  {
    slug: 'flashgaze',
    name: '瞬选灵眸',
    englishName: 'FlashGaze',
    repoUrl: 'https://github.com/QianQianLuLu1/FlashGaze',
    cover: '/projects/flashgaze-cover.webp',
    language: 'Python',
    license: 'MIT',
    version: '0.1.2',
    updatedAt: '2026-11-06',
    platforms: 'Windows / macOS / Linux · Python 3.10+',
    keywords: ['图像评分', 'AI 选片', 'CLI', '计算机视觉', '视觉大模型', 'MCP'],
    content: {
      zh: {
        tagline: 'AI 辅助的本地图像评分 CLI — CV 客观指标打底，视觉大模型按需补偿',
        summary:
          '瞬选灵眸（FlashGaze）把「从几百张照片里挑出最好的几十张」自动化：CV 引擎在本机客观测量清晰度与曝光度，可选的视觉大模型层判断模糊或偏暗是艺术手法还是技术失误，最终输出一份排好序、带理由的结构化报告。',
        description:
          '瞬选灵眸（FlashGaze）是一款 AI 辅助的本地图像评分 CLI：以计算机视觉客观指标打底，视觉大模型按需补偿，输出可解释的结构化报告，支持离线零成本模式、Gradio 图形界面与 MCP Server。',
        overview: [
          '从几百张照片里挑出最好的几十张，费时又主观。FlashGaze（瞬选灵眸）把这件事自动化：CV 引擎在本机客观测量清晰度与曝光度，可选的视觉大模型层判断模糊或偏暗究竟是艺术手法（背景虚化、逆光剪影、暗调氛围）还是技术失误，最终输出一份排好序、带理由的结构化报告，可以直接接入任何工作流。',
          '它以命令行为主形态：stdout 输出干净 JSON、stderr 输出日志、标准返回码，天生适合被 AI Agent 经 subprocess 稳定调用；同时也提供基于 Gradio 的浏览器图形界面与内置 MCP Server——摄影师、开发者和 AI 助手，都能找到顺手的使用方式。',
          '加上 --no-vlm 即完全离线运行：无需 API Key、不发送任何数据，同一张图片连续跑 10 次分数完全一致（10/10 可复现已验证）。'
        ],
        features: [
          {
            title: '混合评分引擎',
            description:
              'CV 客观分（拉普拉斯方差 + 直方图曝光）打底并主导分数，VLM 场景补偿封顶 ±10 分——审美有话语权，但不翻盘。'
          },
          {
            title: '评分可解释',
            description: '每次 VLM 补偿附带 ≤20 字中文理由与提供商标识，写进 JSON / CSV 输出，每 1 分都追溯得到。'
          },
          {
            title: '场景化评分',
            description: '--scene 在 auto / portrait / landscape / still_life 四类场景间切换差异化提示词，让补偿贴合题材。'
          },
          {
            title: '多 VLM 服务商',
            description:
              '默认通义千问 Qwen-VL，零新增依赖；GPT-4o、Claude 3、Ollama 经 LiteLLM 统一接入，无厂商专属适配代码。'
          },
          {
            title: 'Agent 友好',
            description: 'stdout 纯 JSON、stderr 日志、标准返回码，subprocess 拿到输出即可 json.loads，批处理稳定不惊扰调用方。'
          },
          {
            title: '零成本离线',
            description: '--no-vlm 模式完全不联网、无需 API Key，适合批量初筛与隐私敏感场景。'
          },
          {
            title: '优雅降级',
            description: '坏图返回 score=0 并附 error 字段，VLM 失败自动回退纯 CV，任何单点故障都不中断批处理。'
          },
          {
            title: '内置 MCP Server',
            description: '安装 [mcp] extra 后，AI 工具加一段配置即可直接调用评分、筛选、导出与工作空间清理。'
          }
        ],
        quickStart: [
          {
            label: '克隆仓库并本地安装（要求 Python 3.10+）',
            language: 'bash',
            code: 'git clone https://github.com/QianQianLuLu1/FlashGaze.git\ncd FlashGaze\npip install -e .'
          },
          {
            label: '离线零成本模式给目录打分',
            language: 'bash',
            code: 'flashgaze score ./photos --no-vlm --output report.json'
          }
        ],
        links: [
          { label: 'GitHub 仓库', href: 'https://github.com/QianQianLuLu1/FlashGaze' },
          { label: 'FlashGaze README', href: 'https://github.com/QianQianLuLu1/FlashGaze#readme' }
        ]
      },
      en: {
        tagline: 'AI-assisted local image scoring CLI — CV metrics at the core, vision-LLM compensation on demand',
        summary:
          'FlashGaze automates picking the best dozens out of hundreds of photos: a CV engine measures sharpness and exposure locally, an optional vision-LLM layer decides whether blur or darkness is artistic intent or a mistake, and the result is a ranked, explainable structured report.',
        description:
          'FlashGaze is an AI-assisted local image scoring CLI: objective computer-vision metrics at the core, optional vision-LLM compensation, explainable structured reports, a zero-cost offline mode, a Gradio web UI and a built-in MCP server.',
        overview: [
          "Picking the best dozens of photos out of hundreds is slow and subjective. FlashGaze automates it: a CV engine objectively measures sharpness and exposure on your machine, while an optional vision-LLM layer judges whether blur or darkness is an artistic choice (bokeh, backlit silhouette, moody tone) or a technical mistake — then outputs a ranked, reasoned, structured report ready for any workflow.",
          'It is command-line first: clean JSON on stdout, logs on stderr, standard exit codes — made to be called reliably by AI agents via subprocess. It also ships a Gradio browser UI and a built-in MCP server, so photographers, developers and AI assistants each get a comfortable way in.',
          'With --no-vlm it runs fully offline: no API key, no data sent anywhere, and the same image scores identically across 10 consecutive runs (reproducibility verified 10/10).'
        ],
        features: [
          {
            title: 'Hybrid scoring engine',
            description:
              'CV objective scores (Laplacian variance + histogram exposure) lead; VLM scene compensation is capped at ±10 points — taste has a voice, but cannot overturn the verdict.'
          },
          {
            title: 'Explainable scores',
            description:
              'Every VLM compensation carries a ≤20-character reason and a provider tag in the JSON / CSV output, so every point can be traced.'
          },
          {
            title: 'Scene-aware scoring',
            description:
              '--scene switches prompts across auto / portrait / landscape / still_life so compensation fits the subject.'
          },
          {
            title: 'Multiple VLM providers',
            description:
              'Qwen-VL by default with zero extra dependencies; GPT-4o, Claude 3 and Ollama plug in through LiteLLM with no vendor-specific adapter code.'
          },
          {
            title: 'Agent friendly',
            description:
              'Pure JSON on stdout, logs on stderr, standard exit codes — call it via subprocess and json.loads the output; batch runs stay predictable.'
          },
          {
            title: 'Zero-cost offline',
            description:
              '--no-vlm needs no network and no API key — ideal for quick culling and privacy-sensitive shoots.'
          },
          {
            title: 'Graceful degradation',
            description:
              'Broken images return score=0 with an error field; VLM failures fall back to pure CV; no single failure stops a batch.'
          },
          {
            title: 'Built-in MCP server',
            description:
              'Install the [mcp] extra and AI tools can call scoring, filtering, exporting and workspace cleanup after a short config.'
          }
        ],
        quickStart: [
          {
            label: 'Clone and install locally (Python 3.10+)',
            language: 'bash',
            code: 'git clone https://github.com/QianQianLuLu1/FlashGaze.git\ncd FlashGaze\npip install -e .'
          },
          {
            label: 'Score a directory offline with zero cost',
            language: 'bash',
            code: 'flashgaze score ./photos --no-vlm --output report.json'
          }
        ],
        links: [
          { label: 'GitHub repository', href: 'https://github.com/QianQianLuLu1/FlashGaze' },
          { label: 'FlashGaze README', href: 'https://github.com/QianQianLuLu1/FlashGaze#readme' }
        ]
      }
    }
  }
] as const;

export function getTool(slug: string): Tool | undefined {
  return TOOLS.find((tool) => tool.slug === slug);
}
