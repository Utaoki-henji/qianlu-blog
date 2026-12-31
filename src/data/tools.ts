import type { Lang } from '../i18n/ui';
import { displayVersion, doctorChanges, flashChanges, type Changelog } from './toolChanges.ts';
import { meowTool } from './meow.ts';

export interface ToolFeature {
  title: string;
  description: string;
}

export interface ToolSnippet {
  label: string;
  language: string;
  code: string;
  /** 独立运行的示例，与在助手中安装 Skill 的步骤分开。 */
  standalone?: boolean;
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
  slug: 'meowstarmap' | 'flashgaze' | 'nikki-doctor';
  name: string;
  englishName: string;
  alias?: string;
  repoUrl: string;
  website?: string;
  guideSlugs?: readonly string[];
  cover: string;
  coverAlt?: Record<Lang, string>;
  language: string;
  license: string;
  changes: Changelog;
  platforms: string;
  keywords: string[];
  /** 最近更新时间（YYYY-MM-DD），用于 sitemap lastmod */
  updatedAt?: string;
  content: Record<Lang, ToolContent>;
}

const flashRepo = 'https://github.com/QianQianLuLu1/FlashGaze';
const flashVersion = displayVersion(flashChanges).version;
const flashTag = `skill-v${flashVersion}`;
const flashZip = `flashgaze-${flashVersion}.zip`;
const flashDocs = `${flashRepo}/blob/${flashTag}`;
const flashCheck = 'python -I scripts/fg.py --check';
const flashGazeInstall = `git clone --branch ${flashTag} --depth 1 ${flashRepo}.git\ncd FlashGaze\npython -m pip install -e .`;
const flashGazeScore = 'flashgaze score ./photos --no-vlm --json --output report.json';

const doctorRepo = 'https://github.com/QianQianLuLu1/infinity-nikki-doctor';
const doctorVersion = displayVersion(doctorChanges).version;
const doctorZip = `infinity-nikki-doctor-${doctorVersion}`;
const doctorDocs = `${doctorRepo}/blob/v${doctorVersion}`;
const doctorCheck = 'python -X utf8 -B .\\scripts\\run_diagnosis.py --symptom app_hang';

export const TOOLS: readonly Tool[] = [
  meowTool,
  {
    slug: 'flashgaze',
    name: '瞬选灵眸',
    englishName: 'FlashGaze',
    repoUrl: flashRepo,
    guideSlugs: ['flashgaze-scoring-cli'],
    cover: '/projects/flashgaze-cover.webp',
    coverAlt: {
      zh: '瞬选灵眸对比三张照片的评分示例',
      en: 'FlashGaze comparing sample scores for three photos'
    },
    language: 'Python',
    license: 'MIT',
    changes: flashChanges,
    updatedAt: '2026-12-30',
    platforms: 'Windows / macOS / Linux · Python 3.10+',
    keywords: ['选片', '连拍', '图像评分', '照片去重', '九宫格', 'AI Skill', 'CLI', '视觉大模型', 'MCP'],
    content: {
      zh: {
        tagline: '让 AI 助手挑连拍、找照片，排一张九宫格。',
        summary: '告诉助手你想留下哪些照片。瞬选灵眸在本机给相似照片分组，你可以逐张比较、换片，再导出选中的照片。',
        description: '安装瞬选灵眸 FlashGaze Skill，用现有助手筛选连拍、按画面找图、预览九宫格。也可以独立安装 CLI，在本机生成评分报告。',
        overview: [
          '同一秒拍下的两张照片，差别可能只是一点反光。挑头像时，先把两张裁成一样大的方图，再决定留哪张。'
        ],
        features: [
          { title: '筛选连拍', description: '先在本机按清晰度和曝光初筛。遇到逆光或剪影，放大看一眼再决定。' },
          { title: '按画面找照片', description: '试试「找出湖边能看见太阳的照片」。让助手逐张核实，把拿不准的单独列出。' },
          { title: '预览后再导出', description: '先看九宫格的裁切效果，再换片或导出。排除只改名单，清理原图需要单独确认。' },
          { title: '谁能看到预览图', description: 'Skill 沿用助手的视觉模型，无需额外密钥。云端助手可能接收预览图，私密照片请使用本地视觉模型或下方离线命令。' }
        ],
        quickStart: [
          { label: '安装技能包', language: 'text', code: `下载 ${flashZip}，解压后把整个 flashgaze 文件夹放进助手的技能目录。助手需能读取本地文件、执行命令并看图。` },
          { label: '在 flashgaze 目录自检，缺依赖时运行 python -I scripts/install.py 后重试', language: 'bash', code: flashCheck },
          { label: '给助手一个选片任务', language: 'text', code: '请从旅行相册里挑九张，每天至少一张，每组连拍只留一张。先让我看排版，等我确认再导出。' },
          { label: '从仓库安装独立程序（Python 3.10+）', language: 'bash', code: flashGazeInstall, standalone: true },
          { label: '离线评分，在照片目录中查看 report.json', language: 'bash', code: flashGazeScore, standalone: true }
        ],
        links: [
          { label: '选片与复选指南', href: `${flashDocs}/使用指南.md` },
          { label: '独立程序、网页与 MCP', href: `${flashDocs}/docs/standalone.md` }
        ]
      },
      en: {
        tagline: 'Pick the best frame in a burst, find a scene or lay out a grid with your AI assistant.',
        summary: 'Tell your assistant what to keep. FlashGaze groups similar frames locally so you can compare shots, swap picks and export your favorites.',
        description: 'Install the FlashGaze Skill to review bursts, find photos by scene and preview a grid. Install the standalone CLI separately to score a folder locally.',
        overview: [
          'Two frames taken a moment apart can differ by a single glint of light. For a profile picture, compare the same square crop before picking a favorite.'
        ],
        features: [
          { title: 'Compare a burst', description: 'Local scoring checks sharpness and exposure. Zoom in on backlit portraits and silhouettes before making your pick.' },
          { title: 'Search by scene', description: 'Ask for photos with the sun visible over the lake. Have your assistant check each match and set uncertain ones aside.' },
          { title: 'Preview the grid', description: 'Check the crops and swap photos before export. Excluding a shot only changes the list. Removing originals requires separate approval.' },
          { title: 'Check who sees previews', description: 'The Skill uses your assistant’s vision model without an extra key. A cloud assistant may receive previews. For private photos, use local vision or the offline command below.' }
        ],
        quickStart: [
          { label: 'Install the Skill', language: 'text', code: `Download ${flashZip}. Extract the entire flashgaze folder into the skills directory of an assistant that can read local files, run commands and view images.` },
          { label: 'Check inside flashgaze. For missing dependencies, run python -I scripts/install.py and retry', language: 'bash', code: flashCheck },
          { label: 'Give your assistant a brief', language: 'text', code: 'Pick nine photos from my trip, at least one per day and only one per burst. Show me the grid and wait for my approval before exporting.' },
          { label: 'Install the standalone program from source with Python 3.10+', language: 'bash', code: flashGazeInstall, standalone: true },
          { label: 'Score offline and save report.json in the photo folder', language: 'bash', code: flashGazeScore, standalone: true }
        ],
        links: [
          { label: 'Using the Skill with your assistant', href: `${flashDocs}/README.md#ai-agent-skill` },
          { label: 'Standalone CLI, web interface and MCP', href: `${flashDocs}/README.md#installation` }
        ]
      }
    }
  },
  {
    slug: 'nikki-doctor',
    name: '暖暖诊所',
    englishName: 'Nikki Doctor',
    repoUrl: doctorRepo,
    guideSlugs: ['nikki-pc-troubleshooting', 'nikki-graphics-settings', 'nikki-shader-cache'],
    cover: '/projects/nikki-doctor-cover.webp',
    language: 'Python',
    license: 'MIT',
    changes: doctorChanges,
    updatedAt: '2026-12-30',
    platforms: 'Windows · Python 3.10+',
    keywords: ['无限暖暖', '暖暖诊所', '闪退', '无响应', '掉帧', '丢包', '画质', '着色器缓存', 'AI Skill'],
    content: {
      zh: {
        tagline: '《无限暖暖》Windows 玩家的非官方 AI 排障助手',
        summary: '传送时顿了一下，是掉帧还是网络延迟？暖暖诊所按时间对照日志和读数，也能为拍照与跑图分别保存画质建议。',
        description: '安装暖暖诊所 Nikki Doctor，排查《无限暖暖》闪退、卡顿和掉线，比较画质方案与复测结果，查看离线向导和模拟报告。',
        overview: [
          '先说清游戏在哪一步卡住了。暖暖诊所会对照游戏日志和 Windows 事件，把有记录的线索和仍需确认的情况分开。'
        ],
        features: [
          { title: '核对故障时间', description: '记不清时间时，从近期记录里选一次故障。分享报告前请遮住账号、用户名和本机路径。' },
          { title: '拍照和跑图各存一套', description: '保存两套画质建议，逐项比较阴影、反射等设置，再到游戏里手动调整。' },
          { title: '先看修复范围', description: '诊断默认只读。联网检查、Windows 修复和缓存变更都要另行批准。清理缓存前会备份并校验。' },
          { title: '对照复测结果', description: '选取旧摘要，比较同一场景里的改动和结果。遇到蓝屏、整机重启或严重硬件告警，请停止复测并联系设备支持。' }
        ],
        quickStart: [
          { label: '选择一个安装包', language: 'text', code: `通常选 ${doctorZip}.zip。平台要求顶层版本号和双语信息时选 ${doctorZip}-marketplace.zip。两包功能相同。` },
          { label: '在游戏电脑上启用', language: 'text', code: '将 ZIP 导入支持本地技能的助手，启用后新建对话。本机检查需要 Python 3.10+、Windows PowerShell 和 CIM。也可直接打开包内的 assets/guide.html，离线整理问题，无需 Python。' },
          { label: '先做只读检查', language: 'text', code: '昨晚八点左右，我在花愿镇换装时窗口无响应，音乐还在播放。请只读核对当时的记录，先别改设置。' },
          { label: '在解压后的 infinity-nikki-doctor 目录检查窗口无响应', language: 'PowerShell', code: doctorCheck, standalone: true }
        ],
        links: [
          { label: `v${doctorVersion} 安装与使用说明`, href: `${doctorDocs}/README.md` },
          { label: '59 份模拟诊断报告', href: `${doctorDocs}/evidence/quality-review/README.md` }
        ]
      },
      en: {
        tagline: 'An unofficial AI troubleshooting skill for Infinity Nikki on Windows.',
        summary: 'Frame drop or network lag? Compare readings over time and save separate graphics profiles for photography and exploration.',
        description: 'Install Nikki Doctor to investigate Infinity Nikki crashes, stutters and disconnects. Compare graphics profiles and retests, use the offline guide or read sample reports.',
        overview: [
          'Describe where the game stopped. Nikki Doctor matches game logs with Windows events and separates recorded evidence from questions that still need an answer.'
        ],
        features: [
          { title: 'Find an incident', description: 'If you forgot the time, pick an incident from recent records. Hide account names, usernames and local paths before sharing a report.' },
          { title: 'Save two graphics profiles', description: 'Compare shadows, reflections and other recommendations for photography and exploration. Apply changes in the game yourself.' },
          { title: 'Preview each repair', description: 'Checks are read-only by default. Network tests, Windows repairs and cache changes require separate approval. Cleanup starts with a verified backup.' },
          { title: 'Review a retest', description: 'Compare your result with a saved summary from the same scene. If the PC blue-screens, restarts unexpectedly or reports a serious hardware fault, stop testing and contact device support.' }
        ],
        quickStart: [
          { label: 'Choose one ZIP', language: 'text', code: `Use ${doctorZip}.zip for most assistants. Choose ${doctorZip}-marketplace.zip if your platform requires a top-level version and bilingual metadata. Both offer the same checks.` },
          { label: 'Enable it on your gaming PC', language: 'text', code: 'Import the ZIP into an assistant that runs local skills. Enable it and start a new chat. Local checks need Python 3.10+, Windows PowerShell and CIM. To describe a problem offline without Python, open assets/guide.html in the package.' },
          { label: 'Start with a read-only check', language: 'text', code: 'Around 8 pm yesterday the window stopped responding while I changed outfits in Florawish. The music kept playing. Please check the records from that time without changing any settings.' },
          { label: 'Check a hang from the extracted infinity-nikki-doctor folder', language: 'PowerShell', code: doctorCheck + ' --lang en', standalone: true }
        ],
        links: [
          { label: `v${doctorVersion} installation and usage`, href: `${doctorDocs}/README.en.md` },
          { label: '59 simulated diagnostic reports', href: `${doctorDocs}/evidence/quality-review/README.md` }
        ]
      }
    }
  }
] as const;

export function getTool(slug: string): Tool | undefined {
  return TOOLS.find((tool) => tool.slug === slug);
}
