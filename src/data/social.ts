export interface SocialLink {
  id: 'douyin' | 'bilibili' | 'xiaohongshu' | 'qq' | 'github';
  handle: string;
  url: string;
}

export const SOCIAL_LINKS: readonly SocialLink[] = [
  { id: 'douyin', handle: '纤璐不会玩摄影', url: 'https://v.douyin.com/XkTzyJeCFIU/' },
  { id: 'bilibili', handle: '纤璐不会玩摄影', url: 'https://b23.tv/vxdnlqI' },
  { id: 'xiaohongshu', handle: 'QianLu635492596', url: 'https://xhslink.com/m/AxkdRvT3QsH' },
  { id: 'qq', handle: '635492596', url: 'https://qm.qq.com/q/j6m9nxRM30' },
  { id: 'github', handle: 'QianQianLuLu1', url: 'https://github.com/QianQianLuLu1' }
] as const;
