import type { Lang } from '../i18n/ui';

type Label = Record<Lang, string>;
export type Plugin = {
  id: string;
  name: Label;
  use: Label;
  detail: Label;
} & (
  | { market: string; signed?: string }
  | { signed: string; market?: never }
  | { reference: string; market?: never; signed?: never }
);

type Group = {
  id: 'pick' | 'create' | 'recap' | 'share' | 'system';
  title: Label;
  plugins: Plugin[];
};

// Versions identify plugin packages, independently of the desktop release.
// Market checked on 2026-12-30. The independent guide lists signed builds as of 2026-12-28.
// The older market entry for nikki.decoder cannot replace the built-in decoder.
export const editorSource = 'https://github.com/QianQianLuLu1/MeowStarMap/tree/7dc5b7357fb0e6bc9ce96703cc6e2800b81abee9/meow-star-map/plugins/meow-editor';
export const pluginGroups: Group[] = [
  {
    id: 'pick', title: { zh: '选片整理', en: 'Select' },
    plugins: [
      {
        id: 'flashgaze', name: { zh: 'FlashGaze', en: 'FlashGaze' }, market: '1.3.0', signed: '1.4.0',
        use: { zh: '离线评分，挑出连拍里清晰的一张', en: 'Score a burst offline to find the sharpest frame.' },
        detail: {
          zh: '市场版按清晰度和曝光评分，也可计入构图与色彩，给未标星照片打星。独立包能调整预设权重、查看分布、并排手选和断点续选。单张和批量各留 10 次记录，可撤销上次批量标星。',
          en: 'The market build scores sharpness and exposure, with optional composition, color and star ratings. The signed ZIP adds custom weights, score distributions, side-by-side picks and resume. It keeps ten single and ten batch results. You can undo the last batch of stars.'
        }
      },
      {
        id: 'dedup', name: { zh: '相册查重', en: 'Album Dedupe' }, market: '1.1.1', signed: '1.1.1',
        use: { zh: '比对副本、相似照片和视频', en: 'Compare duplicates, lookalikes and similar clips.' },
        detail: {
          zh: '按文件内容、完整像素或画面相似度检查选中项、目录或全库，也能找空文件和大文件。以图查全库会保留参考图。另开视频比对可查匹配帧和时序。核对清单后 5 分钟内确认，回收后可撤销或还原。',
          en: 'Compare files, pixels or visual similarity in a selection, folder or the entire library. Find empty or large files. Searching from one image always keeps that original. Enable video matching to compare frames and timing. Confirm within five minutes and undo or restore from album trash.'
        }
      }
    ]
  },
  {
    id: 'create', title: { zh: '影像创作', en: 'Create' },
    plugins: [
      {
        id: 'tools', name: { zh: '大喵相机工坊', en: 'Momo Camera Studio' }, market: '1.0.3',
        use: { zh: '拼图、九宫格、水印和视频模板', en: 'Make collages, watermarks and video templates.' },
        detail: {
          zh: '选 1–9 张图试推荐模板，逐张缩放、旋转或镜像。长图和九宫格可叠加最多 5 条图文水印、地点和镜头信息卡，能导入字体、批量出图。录屏可循环预览，逐帧合成带原声的 MP4，首次合成需下载 FFmpeg。',
          en: 'Start with a suggested template for 1–9 shots. Zoom, rotate or mirror each one. Add up to five text or image watermarks, location and lens cards, import fonts and export in batches. Loop a clip and render an MP4 with its original audio. The first render downloads FFmpeg.'
        }
      },
      {
        id: 'editor', name: { zh: '影像编辑器', en: 'Image & Video Editor' }, signed: '1.4.0',
        use: { zh: '修图、离线抠图和多轨混剪', en: 'Retouch, cut out subjects offline and edit multiple tracks.' },
        detail: {
          zh: '需支持 200 MB 插件包的客户端，3.0.0 正式版无法安装。独立包自带 FFmpeg 和离线模型。可自定义面板与快捷键。静态副本不带原始 EXIF 和游戏参数。升级前手动保存并备份，停用旧版、覆盖安装后再启用。换机另存原片和配乐。',
          en: 'Requires the 200 MB package limit, unavailable in stable 3.0.0. Includes FFmpeg, offline models, custom panels and shortcuts. Still copies omit EXIF and game data. Save and back up projects, disable the old version, update in place and enable it again. Keep originals and music separately.'
        }
      }
    ]
  },
  {
    id: 'recap', title: { zh: '足迹回顾', en: 'Revisit' },
    plugins: [
      {
        id: 'footprints', name: { zh: '足迹地图', en: 'Footprint Map' }, market: '1.0.2',
        use: { zh: '点开地图上的拍摄地点，重看原片', en: 'Open the original from its location on the map.' },
        detail: {
          zh: '离线底图覆盖奇迹大陆、西西亚等区域。首次提取原片坐标时可看进度，之后用缓存或重扫。切换区域，缩放或跳转到地点，从原图详情进入照片工坊。缺少匹配底图的照片单独统计。',
          en: 'Watch location scans, reuse cached results or rescan. On the offline maps, switch regions, zoom or jump to a place. Open Photo Studio from the original when installed. Photos without a matching map are counted separately.'
        }
      },
      {
        id: 'yearbook', name: { zh: '时光绘卷', en: 'Time Scroll' }, market: '1.0.6',
        use: { zh: '查看月报，生成《奇迹周刊》年度封面', en: 'Read a monthly report or make an annual magazine cover.' },
        detail: {
          zh: '对照照片与录屏数量、活跃天数、连续打卡、夜景和高峰日期。按已有信息统计城市和套装排行，结合拍摄时段与收藏习惯生成年度摄影档案、关键词和 PNG 封面。',
          en: 'Compare photos and clips, active days, streaks, night shots and peak dates. Rank cities and outfits where data is available. Turn these patterns and favorites into a yearly profile, keywords and a PNG cover.'
        }
      }
    ]
  },
  {
    id: 'share', title: { zh: '同步分享', en: 'Share' },
    plugins: [
      {
        id: 'assistant', name: { zh: '大喵相机助手', en: 'Momo Camera Assistant' }, market: '1.1.1', signed: '1.1.3',
        use: { zh: '连接手机相册，整理穿搭灵感', en: 'Connect a phone and organize outfit ideas.' },
        detail: {
          zh: '选择游戏相册或「旋转吧大喵」输出目录，局域网扫码配对，最多保留 32 台设备。同步照片和录屏，手机看不到已入库的图时可刷新索引。电脑端可预览重命名、移动、回收和恢复结果，60 秒内确认。独立包增加连接引导和排障。',
          en: 'Choose the game album or 旋转吧大喵 output folder and pair on the same network. Keep up to 32 devices. Refresh the index for missing photos or clips. Preview renames, moves, removals and restores on PC and confirm within 60 seconds. The signed ZIP adds pairing help and diagnostics.'
        }
      },
      {
        id: 'sync', name: { zh: 'NikkiSync', en: 'NikkiSync' },
        reference: 'https://github.com/QianQianLuLu1/MeowStarMap/tree/main/meow-star-map/plugins/nikkisync-plugin',
        use: { zh: '在局域网内只读浏览图库', en: 'Browse a read-only library on your local network.' },
        detail: {
          zh: '同步页随客户端提供。只读服务需自行构建并安装 NikkiSync 参考插件。可切换地址，核对端口和证书指纹。设备能查询增量变化，导出普通 JPEG 原图时可保留 EXIF、方向和原始压缩数据。',
          en: 'The Sync page is built in. Build and install the NikkiSync example ZIP for read-only access. Change addresses, check the port and verify the certificate fingerprint. Devices can query changes. Original JPEG exports can retain EXIF, orientation and compressed image data.'
        }
      },
      {
        id: 'cross-share', name: { zh: '跨网分享', en: 'Cross-network Sharing' }, market: '1.0.0',
        use: { zh: '用口令配对，向异地设备直传原片', en: 'Pair with a code and send originals directly.' },
        detail: {
          zh: '可向不同网络中的设备发送照片和录屏。双方获准并能建立点对点连接时，媒体直接在设备间传输。上传用量达到确认条件时，客户端会提示。',
          en: 'Send photos and clips across networks. Media travels directly between devices when both networks and permissions allow it. The app asks for confirmation when projected uploads reach the threshold.'
        }
      },
      {
        id: 'cube', name: { zh: '暖立方', en: 'NikkiCube' }, market: '1.0.0',
        use: { zh: '连接网页相册，生成参数图', en: 'Connect a web album and create parameter cards.' },
        detail: {
          zh: '在市场搜索「暖立方-无限暖暖工具集」，按引导授权网页连接。可在网页管理照片，读取原片参数并生成分享图。公开前请核对可见照片、账号和地点信息。',
          en: 'Find 暖立方-无限暖暖工具集 in the market and authorize the website. Manage photos, read settings from originals and create shareable images in your browser. Check visible photos, account details and locations before sharing.'
        }
      }
    ]
  },
  {
    id: 'system', title: { zh: '系统工具', en: 'Tools' },
    plugins: [
      {
        id: 'cleaner', name: { zh: 'C 盘清理', en: 'C Drive Cleaner' }, market: '1.1.2', signed: '1.1.2',
        use: { zh: '分析大目录、缓存与磁盘占用变化', en: 'Inspect large folders, caches and changes in disk use.' },
        detail: {
          zh: '13 个模块可清理大文件、社交软件缓存，管理旧驱动和右键菜单。另有备份和可选的 AI 助手。磁盘清理与图库回收站分开，先确认路径并备份。部分操作需要管理员权限。',
          en: 'The 13 modules cover large files, messaging app caches, old drivers and context menus. Backup and an optional AI assistant are available. Disk cleanup runs separately from album trash. Verify paths and back up first. Some actions require administrator access.'
        }
      },
      {
        id: 'doctor', name: { zh: '宿主检查', en: 'Host Doctor' }, market: '3.0.5',
        use: { zh: '在设置里查看运行诊断和处理入口', en: 'Check app health and suggested actions in Settings.' },
        detail: {
          zh: '在市场搜索「故障诊断插件」。3.0.5 将入口从侧栏移到「设置 → 宿主检查」，修正可信域名授权显示。按正常、警告和异常查看结果，复制报告或点「前往解决」。日志和崩溃转储由内置诊断管理。',
          en: 'Find 故障诊断插件 in the market. Version 3.0.5 moves Host Doctor to Settings and fixes the trusted domain status. Review passes, warnings and errors, copy the report or follow a suggested fix. Built-in diagnostics handle logs and crash dumps.'
        }
      },
      {
        id: 'market', name: { zh: '插件市场', en: 'Plugin Market' }, market: '3.0.1',
        use: { zh: '按名称、用途或作者查找和更新插件', en: 'Search by name, purpose or author and update plugins.' },
        detail: {
          zh: '先从网页获取市场插件，在插件管理中安装。之后可按名称、简介或作者搜索，查看可安装、已安装和可更新的插件。市场与作者提供的更新包都交由客户端核验。安装前检查兼容版本、包大小、权限和更新说明。',
          en: 'Install the market plugin from the website first. Search by name, description or author and check which tools are available, installed or ready to update. The app verifies market and author packages. Review compatibility, size, permissions and release notes.'
        }
      },
      {
        id: 'updates', name: { zh: '自定义更新源', en: 'Custom Update Source' }, market: '3.0.0',
        use: { zh: '为客户端指定其他更新地址', en: 'Select another feed for desktop updates.' },
        detail: {
          zh: '在「设置 → 关于」填写指向 latest.yml 或等价 JSON 的公开 HTTPS 地址。客户端记住选择，负责比对版本、确认下载和校验安装包。插件本身的更新仍在插件管理或市场中进行。',
          en: 'In Settings → About, enter a public HTTPS URL for latest.yml or equivalent JSON. The client remembers the feed, compares versions, asks before downloading and verifies the installer. Update plugins separately in Plugin Manager or the market.'
        }
      }
    ]
  }
];
