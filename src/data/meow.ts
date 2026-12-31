import type { Tool } from './tools';
import type { Lang } from '../i18n/ui';
import { meowChanges } from './toolChanges.ts';

const repo = 'https://github.com/QianQianLuLu1/MeowStarMap';
const website = 'https://meow.qianqianlulu.cn';
export const market = 'https://plugin.qianqianlulu.cn/';
export const assets = '/projects/meowstarmap/';
export const tour = [
  {
    shot: 'import',
    zh: { title: '自动发现与增量扫描', description: '自动查找游戏相册、截图和录屏。在「设置 → 导入」选择或粘贴其他文件夹的路径。登记目录不会移动原件。' },
    en: { title: 'Folder discovery and incremental scans', description: 'The app finds game albums, screenshots and clips. Choose a folder or paste its path under Settings → Import. Originals stay in place.' }
  },
  {
    shot: 'gallery',
    zh: { title: '四种画廊与录屏播放', description: '启动直达画廊。瀑布流保留原片比例，网格方便选片，列表展示文件信息，时间线按创建日期分组。切换视图或三档缩略图大小时，保留浏览位置。' },
    en: { title: 'Four gallery views and video playback', description: 'Start in the gallery. Masonry keeps original proportions, Grid helps you pick shots, List shows file details and Timeline groups by creation date. Keep your place across views and three thumbnail sizes.' }
  },
  {
    shot: 'selection',
    zh: { title: '筛选与批量整理', description: '限定来源、账号、相册、场景或套装，再叠加分类、收藏与最低星级。勾选后可批量回收，或调用支持所选数量和类型的插件。' },
    en: { title: 'Filters and batch actions', description: 'Filter by source, account, album, scene or outfit, then narrow by category, favorites and stars. Move your selection to trash or run a plugin that supports those files.' }
  },
  {
    shot: 'camera',
    zh: { title: '离线读取原片参数', description: '在游戏相册 GamePlayPhotos 打开原片，点右上角「详情」。试着切换这张合影的参数。' },
    en: { title: 'Offline photo metadata', description: 'Open an original from GamePlayPhotos and select Details at the top right. Explore the settings used for this portrait.' }
  },
  {
    shot: 'plugins',
    zh: { title: '插件管理与更新', description: '从「设置 → 插件管理」安装 ZIP，核对来源、签名和权限。先装好插件市场，就能在客户端搜索、安装和更新其他工具。' },
    en: { title: 'Plugin installation and updates', description: 'Select a ZIP in Settings → Plugins. Review its source, signature and permissions. Add Plugin Market to find, install and update tools from the app.' }
  }
] as const;

export const meowTool: Tool = {
  slug: 'meowstarmap',
  name: '喵星图',
  englishName: 'MeowStarMap',
  alias: '暖暖相册 / NikkiGallery',
  repoUrl: repo,
  website,
  guideSlugs: ['meowstarmap-3-0'],
  cover: '/projects/nikki-cover.webp',
  coverAlt: {
    zh: '喵星图 3.0 瀑布流画廊，按原片比例浏览《无限暖暖》照片和录屏',
    en: 'MeowStarMap 3.0 gallery showing Infinity Nikki photos and recordings at their original proportions'
  },
  language: 'TypeScript',
  license: 'MIT',
  changes: meowChanges,
  platforms: 'Windows 10 (1803+) / 11 x64',
  updatedAt: '2026-12-30',
  keywords: ['无限暖暖', '喵星图', 'MeowStarMap', 'NikkiGallery', '暖暖相册', '相册管理', '桌面软件', 'Electron', '本地优先', '离线解码', '拍摄参数', '足迹地图', '影像编辑器', '时光绘卷', '插件系统', '插件市场'],
  content: {
    zh: {
      tagline: '《无限暖暖》的本地相册',
      summary: '按套装找回《无限暖暖》原片，离线查看机位和光圈。试试喵星图 3.0 的选片、足迹地图与年报。',
      description: '用喵星图 3.0 在 Windows 上整理《无限暖暖》照片和录屏。试用四种画廊、筛选和原片参数卡，了解 14 款选装工具、2.x 迁移与正式版和预览版的区别。',
      overview: [
        '想回花愿镇再拍一次？按套装找出那张合影，打开原片就能查到当时的地点、游戏时间和镜头参数。照片和录屏都留在你的电脑上。',
        '图库索引和缩略图保存在电脑上。客户端会用随机设备标识统计日活，安装器会记录安装、卸载和失败诊断。失败报告含安装目录、错误摘要和日志末行，路径可能含 Windows 用户名。'
      ],
      features: tour.map(step => step.zh),
      quickStart: [
        { label: '下载 Windows 安装包', language: 'text', code: '在正式版 Assets 中选择 MeowStarMap-Installer-3.0.0.exe。支持 Windows 10 1803 及以上和 Windows 11，限 x64，客户端界面为中文。' },
        { label: '选择安装位置', language: 'text', code: '按向导选择目录和快捷方式。若从 2.x 升级，请先备份旧图库。安装版首次启动会查找并合并旧资料。' },
        { label: '核对第一批照片', language: 'text', code: '打开画廊核对账号和相册。缺少素材时，在「设置 → 导入」补充目录并扫描。' }
      ],
      links: [
        { label: '喵星图官网', href: website },
        { label: '插件市场', href: market },
        { label: '全部发行版本', href: repo + '/releases' },
        { label: '插件开发指南', href: repo + '/blob/main/docs/PLUGIN-DEVELOPMENT.md' }
      ]
    },
    en: {
      tagline: 'A local album for Infinity Nikki',
      summary: 'Find an Infinity Nikki shot by outfit, read camera settings offline and try photo selection, maps and yearbooks in MeowStarMap 3.0.',
      description: 'Organize Infinity Nikki photos and clips on Windows. Try four gallery views, filters and camera settings. Compare releases, browse 14 optional tools and migrate from 2.x.',
      overview: [
        'Back in Florawish for another portrait? Find the original by outfit and check the location, in-game time and lens settings offline. Your photos and clips stay on your PC.',
        'The index and thumbnails stay on your PC. The app counts daily use with a random device ID. The installer reports installations, removals and failures. Failure reports include the install path, which may contain your Windows username, an error summary and the last log line.'
      ],
      features: tour.map(step => step.en),
      quickStart: [
        { label: 'Download the installer', language: 'text', code: 'Choose MeowStarMap-Installer-3.0.0.exe under Assets. The app runs on Windows 10 (1803+) and 11 x64. Its interface is in Chinese.' },
        { label: 'Choose a folder', language: 'text', code: 'Choose an installation folder and shortcuts. Back up your 2.x library before upgrading. The installed app looks for and merges old records on first launch.' },
        { label: 'Check your photos', language: 'text', code: 'Check the accounts and albums in the gallery. If anything is missing, add a folder in Settings → Import and scan it.' }
      ],
      links: [
        { label: 'MeowStarMap website', href: website },
        { label: 'Plugin Market', href: market },
        { label: 'All releases', href: repo + '/releases' },
        { label: 'Plugin development guide', href: repo + '/blob/main/docs/PLUGIN-DEVELOPMENT.md' }
      ]
    }
  }
};

// The independent guide uses a 3.0.1 preview build with a demonstration library.
export const screens = {
  gallery: { zh: '瀑布流', en: 'Masonry' },
  grid: { zh: '网格', en: 'Grid' },
  list: { zh: '列表', en: 'List' },
  timeline: { zh: '时间线', en: 'Timeline' },
  import: { zh: '登记文件夹', en: 'Add folders' },
  home: { zh: '首页收藏轮播', en: 'Favorites on Home' },
  scan: { zh: '增量扫描与全量重扫', en: 'Incremental and full scans' },
  profiles: { zh: '按账号设置昵称', en: 'Game profiles and nicknames' },
  catalog: { zh: '管理分类层级和颜色', en: 'Category hierarchy and colors' },
  history: { zh: '撤销重命名或移动', en: 'Rename and move history' },
  hidden: { zh: '因移除导入源而隐藏的照片', en: 'Photos hidden after unlinking a folder' },
  video: { zh: '录屏播放与进度控制', en: 'Video playback and seeking' },
  sync: { zh: '同步与设备连接', en: 'Sync and connected devices' },
  general: { zh: '通用设置和导出规则', en: 'General settings and export rules' },
  about: { zh: '关于与检查更新', en: 'About and update check' },
  selection: { zh: '批量选择照片', en: 'Select multiple photos' },
  camera: { zh: '查看拍摄参数', en: 'Photo metadata' },
  plugins: { zh: '管理插件', en: 'Manage plugins' },
  'appearance-natural': { zh: '日间外观设置', en: 'Light theme settings' },
  night: { zh: '夜间外观设置', en: 'Dark theme settings' },
  'install-options': { zh: '选择安装位置', en: 'Choose the install location' },
  'install-progress': { zh: '安装进度', en: 'Installation progress' },
  'install-failure': { zh: '安装失败与回滚日志', en: 'Installation failure and rollback log' },
  'uninstall-warning': { zh: '卸载时清除用户数据的警告', en: 'Warning before removing user data' }
} satisfies Record<string, Record<Lang, string>>;

export type Screen = keyof typeof screens;
export const layouts = ['gallery', 'grid', 'list', 'timeline'] as const;
