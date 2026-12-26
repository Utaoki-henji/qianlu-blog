import type { Lang } from '../i18n/ui';

export interface PersonLink {
  kind: 'github' | 'website';
  href: string;
  label: Record<Lang, string>;
}

export interface Person {
  id: 'qianlu' | 'henji';
  name: string;
  /** GitHub 头像地址（加载失败时回退姓名首字） */
  avatar: string;
  role: Record<Lang, string>;
  bio: Record<Lang, string[]>;
  links: readonly PersonLink[];
}

/** 站点共同维护者资料（关于页双人卡片与 JSON-LD 共用） */
export const PEOPLE: readonly Person[] = [
  {
    id: 'qianlu',
    name: '纤璐不会玩摄影',
    avatar: 'https://github.com/QianQianLuLu1.png?size=200',
    role: {
      zh: '独立创作者 · 开发者',
      en: 'Independent Creator · Developer'
    },
    bio: {
      zh: [
        '我是纤璐，全网同名「纤璐不会玩摄影」——用镜头收藏温度、用代码整理灵感的独立创作者。平时拍照，也写代码。',
        '在搭配师的世界里做轻量计算机科普：把无限暖暖的画质、帧率、闪退这些问题，拆成一步步能照着做的设置，发在 B 站、小红书等平台。',
        '后来把经验做成了开源工具：喵星图（MeowStarMap，前身 NikkiGallery）把散落的游戏截图与录像管成一本本地相册，瞬选灵眸（FlashGaze）用 AI 在本机批量给照片打分。'
      ],
      en: [
        "I'm QianLu, known everywhere as “纤璐不会玩摄影” — an independent creator who collects warmth through a lens and organizes inspiration with code. I take photos, and I write code.",
        "I make bite-sized computer explainers for the styling community: turning Infinity Nikki's graphics, frame rates, and crashes into step-by-step settings anyone can follow, published on Bilibili, Xiaohongshu, and more.",
        "Eventually I turned that experience into open-source tools: MeowStarMap keeps players' scattered screenshots and recordings as one local album, and FlashGaze uses AI to batch-score photos on your own machine."
      ]
    },
    links: [
      {
        kind: 'github',
        href: 'https://github.com/QianQianLuLu1',
        label: { zh: 'GitHub', en: 'GitHub' }
      }
    ]
  },
  {
    id: 'henji',
    name: '痕迹',
    avatar: 'https://github.com/Utaoki-henji.png?size=200',
    role: {
      zh: '开发者 · 喵星图 3.0 架构师',
      en: 'Developer · MeowStarMap 3.0 Architect'
    },
    bio: {
      zh: [
        '我是痕迹，一名开发者，和纤璐一样写代码。我在喵星图 3.0 中担任架构师，与纤璐一起维护喵星图、瞬选灵眸等开源工具和这个站点。'
      ],
      en: [
        "I'm 痕迹 (Henji), a developer who writes code like QianLu. I serve as the architect of MeowStarMap 3.0, maintaining open-source tools such as MeowStarMap and FlashGaze — and this site — together with QianLu."
      ]
    },
    links: [
      {
        kind: 'github',
        href: 'https://github.com/Utaoki-henji',
        label: { zh: 'GitHub', en: 'GitHub' }
      },
      {
        kind: 'website',
        href: 'https://www.utaoki.online',
        label: { zh: '个人站', en: 'Website' }
      }
    ]
  }
];
