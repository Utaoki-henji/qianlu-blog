import type { Lang } from '../i18n/ui';

export type ToolChange = {
  version: string;
  url: string;
  summary: Record<Lang, string>;
} & (
  | { status: 'development'; date?: never; progress?: {
      asOf: string;
      url: string;
      summary: Record<Lang, string>;
    } }
  | { status: 'stable' | 'beta' | 'history'; date: string }
);

export type Changelog = readonly [ToolChange, ...ToolChange[]];

// 源码进展排在最前，已发布版本按日期倒序。只有 stable 项指向可下载安装包的正式发行页。
export function displayVersion(changes: Changelog): ToolChange {
  return changes.find(entry => entry.status === 'stable') ?? changes[0];
}

const meow = 'https://github.com/QianQianLuLu1/MeowStarMap';
const flash = 'https://github.com/QianQianLuLu1/FlashGaze';
const flashLog = `${flash}/blob/403fa158af3ec46dc0080e5b03a91b2483837bbf/CHANGELOG.md`;
const doctor = 'https://github.com/QianQianLuLu1/infinity-nikki-doctor';

export const meowChanges: Changelog = [
  {
    version: '3.0.1', status: 'development',
    url: `${meow}/compare/MeowStarMap-3.0.0...15511c3555d920fd0e4ee76f1ef1d63b64fe1ee7`,
    summary: {
      zh: '12 月 20 日的源码调亮了柔和玻璃，减轻背景模糊，并提高插件容量。此版本尚无公开正式安装包。',
      en: 'The December 20 source brightens the Soft finish, reduces blur and allows larger plugins. No public release installer is available for this version.'
    },
    progress: {
      asOf: '2026-12-27',
      url: `${meow}/compare/15511c3555d920fd0e4ee76f1ef1d63b64fe1ee7...b5aacc4f280c2716db4bbcfcc6c481edc90083ea`,
      summary: {
        zh: '主分支在 3.0.1 预览之后加入启动检查，有更新才提示。解码器 1.2.0 新增打卡照、拼图与 DIY 原片识别，支持分享二维码、分享历史、ParamBox 清单和默认脱敏的 v2 参数归档。',
        en: 'After the 3.0.1 preview, main added a startup check that prompts only when an update is found. Decoder 1.2.0 recognizes check-in, collage and DIY photos, reads QR codes and share history, converts ParamBox manifests and redacts sensitive fields by default in v2 archives.'
      }
    }
  },
  {
    version: '3.0.0', status: 'stable', date: '2026-12-19',
    url: `${meow}/releases/tag/MeowStarMap-3.0.0`,
    summary: {
      zh: '启动直达画廊，详情新增拍摄参数卡。内置解码器 1.1.0 支持搭配码、家园码、配饰与参数归档。新增三档玻璃、点触光感和五组动效，统一应用图标，改进安装与卸载向导。插件新增网络探测、直连与身份签名，托盘中也能继续传输。',
      en: 'Start in the gallery and check camera settings in Details. Decoder 1.1.0 handles outfit and home codes, accessories and archives. The release adds three glass finishes, touch feedback, five motion groups, consistent icons and revised install and uninstall steps. Plugins gain network checks, direct transfers that continue in the tray and identity signing.'
    }
  },
  {
    version: '3.0.0-beta', status: 'beta', date: '2026-12-12',
    url: `${meow}/releases/tag/MeowStarMap-3.0.0-beta`,
    summary: {
      zh: '重写图库和插件平台。自动发现游戏目录，支持四种画廊视图、按账号筛选、批量整理和旧图库迁移。新的 Windows 安装向导支持覆盖升级。',
      en: 'The rebuilt gallery and plugin host support folder discovery, four views, account filters, batch organization and library migration. A new Windows wizard handles upgrades.'
    }
  },
  {
    version: '2.5.6', status: 'stable', date: '2026-11-04',
    url: `${meow}/releases/tag/MeowStarMap-Setup-2.5.6`,
    summary: {
      zh: '同步图库可以自选照片目录，图片和视频分开计数。改进全屏翻页和启动时的显卡兼容性。',
      en: 'Pick a folder for the sync gallery and see separate photo and video counts. Full-screen navigation and GPU compatibility at launch improved.'
    }
  }
];

export const flashChanges: Changelog = [
  {
    version: '0.3.0', status: 'stable', date: '2026-12-28',
    url: `${flash}/releases/tag/skill-v0.3.0`,
    summary: {
      zh: '通用 Skill 在本机筛选连拍、去重和导出。用现有助手看预览图，按画面内容找照片，或先试排一张九宫格。',
      en: 'The portable Skill groups bursts, filters duplicates and exports photos locally. Your assistant can review previews to find a scene or arrange a nine-photo grid.'
    }
  },
  {
    version: '0.1.2', status: 'history', date: '2026-12-25', url: flashLog,
    summary: {
      zh: '这次源码更新支持保存评分进度和断点续跑，新增环境预检、清理预览和按清单恢复文件的命令。',
      en: 'This source snapshot added resumable scoring jobs and commands to check the environment, preview cleanup and restore files from a manifest.'
    }
  },
  {
    version: '0.1.1', status: 'history', date: '2026-08-09', url: flashLog + '#011---2026-08-09',
    summary: {
      zh: '修复安装后找不到 BRISQUE 画质评估模型的问题，补充模型目录说明并改进 Linux 测试环境。',
      en: 'Fixed BRISQUE model lookup after installation, documented the model location, and improved Linux testing.'
    }
  },
  {
    version: '0.1.0', status: 'history', date: '2026-08-05', url: flashLog + '#010---2026-08-05',
    summary: {
      zh: '支持本地清晰度和曝光评分，可选视觉模型辅助判断。提供命令行、网页界面和 MCP 三种使用方式。',
      en: 'Score sharpness and exposure locally, with optional visual model feedback. Use the CLI, web interface, or MCP server.'
    }
  }
];

export const doctorChanges: Changelog = [
  {
    version: '0.11.0', status: 'stable', date: '2026-12-29',
    url: `${doctor}/releases/tag/v0.11.0`,
    summary: {
      zh: '按场景保存画质建议，对照同一时段的丢包、延迟和帧率。可预览并逐项批准 Windows 修复，用复测反馈对比旧摘要。',
      en: 'Save graphics profiles by scene and compare packet loss, latency and FPS over the same period. Preview Windows repairs one at a time and compare retest feedback with a saved summary.'
    }
  },
  {
    version: '0.9.0', status: 'stable', date: '2026-12-28',
    url: `${doctor}/releases/tag/v0.9.0`,
    summary: {
      zh: '新增双语离线向导。可从近期记录中选一次故障，检查笔记本供电和显卡选择，比较游戏更新前后的两份摘要。',
      en: 'A bilingual offline guide helps describe an incident. Pick a recent crash, check laptop power and GPU selection, or compare two summaries across a game update.'
    }
  },
  {
    version: '0.7.0', status: 'history', date: '2026-12-27',
    url: `${doctor}/blob/c9752a4a8c2c1a8026902589137452b0ce27e661/CHANGELOG.md`,
    summary: {
      zh: '这版源码加入按场景排查、可选的限时监测、逐帧记录导入和多轮复测对比。',
      en: 'This source snapshot added scene-specific checks, optional timed monitoring, frame data imports and comparisons across multiple retests.'
    }
  },
  {
    version: '0.6.1', status: 'stable', date: '2026-12-26',
    url: `${doctor}/releases/tag/v0.6.1`,
    summary: {
      zh: '首次公开发布。支持只读排查闪退和无响应、按设备推荐画质、预览与备份着色器缓存，以及对比两次测试的结果。',
      en: 'The first public release includes read-only crash and hang checks, graphics advice, shader cache previews and backups, and a comparison of two tests.'
    }
  }
];
