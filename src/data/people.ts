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
    name: '本兮味的紫诏',
    avatar: 'https://github.com/Utaoki-henji.png?size=200',
    role: {
      zh: '开发者 · 喵星图 3.0 插件化架构设计者',
      en: 'Developer · MeowStarMap 3.0 Plugin Architecture Designer'
    },
    bio: {
      zh: [
        '我是本兮味的紫诏，兮饭一枚；弘建通前架构师，曾负责过多个线上项目的大规模重构。国家美术学院、厦门某大宗商品贸易公司客串 AI 讲师，CSDN 摆烂博主。',
        '喵星图 3.0 插件化架构设计者，与纤璐不会玩摄影共同维护喵星图生态；也是一名无限暖暖玩家、星际战甲玩家、永劫无间玩家。'
      ],
      en: [
        "I'm 本兮味的紫诏, a 兮饭 (fan of Benxi); former architect at 弘建通 (Hongjiantong), where I led large-scale refactors of multiple production projects. I've also been a guest AI lecturer at 国家美术学院 (National Academy of Fine Arts) and a major commodities trading company in Xiamen, and I'm a self-described slacking blogger on CSDN.",
        'I designed the plugin architecture for MeowStarMap 3.0 and co-maintain the MeowStarMap ecosystem with 纤璐不会玩摄影; off the clock, I play Infinity Nikki, Warframe, and Naraka: Bladepoint.'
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
