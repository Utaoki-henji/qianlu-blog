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
  intro: Record<Lang, string>;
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
      zh: '开发者 · 摄影创作者',
      en: 'Developer · Photographer'
    },
    intro: {
      zh: '我拍人像和夜景，也把游戏里遇到的画质与帧率问题写成操作指南。',
      en: 'I shoot portraits and night scenes and write practical guides to graphics settings and frame rates.'
    },
    bio: {
      zh: [
        '我是纤璐，全网同名「纤璐不会玩摄影」——用镜头收藏温度、用代码整理灵感的创作者与开发者。平时拍照，也写代码。',
        '在搭配师的世界里做轻量计算机科普：把无限暖暖的画质、帧率、闪退这些问题，拆成一步步能照着做的设置，发在 B 站、小红书等平台。',
        '拍完照，我用自己开发的喵星图（MeowStarMap）整理原片、查看拍摄地点和镜头参数。想从连拍里挑一张时，我会用瞬选灵眸（FlashGaze）辅助选片。暖暖诊所（Nikki Doctor）则帮搭配师排查闪退和卡顿。'
      ],
      en: [
        "I'm QianLu, known everywhere as “纤璐不会玩摄影” — a creator and developer who collects warmth through a lens and organizes inspiration with code. I take photos, and I write code.",
        "I make bite-sized computer explainers for the styling community: turning Infinity Nikki's graphics, frame rates, and crashes into step-by-step settings anyone can follow, published on Bilibili, Xiaohongshu, and more.",
        'I built MeowStarMap to organize my original game photos and look up where I took them and which camera settings I used. FlashGaze helps me pick the best shot from a burst. Nikki Doctor helps players investigate crashes and freezes.'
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
    intro: {
      zh: '我让选片、足迹地图和时光绘卷这些插件能在同一个相册里工作。',
      en: 'I help tools like FlashGaze, Footprint Map and Time Scroll work together in one photo album.'
    },
    bio: {
      zh: [
        '我是本兮味的紫诏，兮饭一枚；弘建通前架构师，曾负责过多个线上项目的大规模重构。国家美术学院、厦门某大宗商品贸易公司客串 AI 讲师，CSDN 摆烂博主。',
        '我设计了喵星图 3.0 的插件架构，让选片工具、足迹地图和时光绘卷都能接入相册。我和纤璐不会玩摄影共同维护喵星图生态，也是一名无限暖暖玩家、星际战甲玩家、永劫无间玩家。'
      ],
      en: [
        "I'm 本兮味的紫诏, a 兮饭 (fan of Benxi); former architect at 弘建通 (Hongjiantong), where I led large-scale refactors of multiple production projects. I've also been a guest AI lecturer at 国家美术学院 (National Academy of Fine Arts) and a major commodities trading company in Xiamen, and I'm a self-described slacking blogger on CSDN.",
        'I designed the plugin architecture for MeowStarMap 3.0 so tools like FlashGaze, Footprint Map and Time Scroll can work with the album. I maintain the MeowStarMap ecosystem with 纤璐不会玩摄影. I also play Infinity Nikki, Warframe and Naraka: Bladepoint.'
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
