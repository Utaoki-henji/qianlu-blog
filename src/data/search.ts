import type { Lang } from '../i18n/ui';

export interface SearchCopy {
  trigger: string;
  triggerAria: string;
  shortcutHint: string;
  dialogTitle: string;
  inputLabel: string;
  placeholder: string;
  close: string;
  idleHint: string;
  loading: string;
  loadError: string;
  retry: string;
  noResults: string;
  resultsCount: string;
  resultListLabel: string;
  hintNavigate: string;
  hintOpen: string;
  hintClose: string;
  languageNames: Record<string, string>;
}

export const SEARCH_COPY: Record<Lang, SearchCopy> = {
  zh: {
    trigger: '搜索',
    triggerAria: '搜索文章（Ctrl K / ⌘K）',
    shortcutHint: 'Ctrl K',
    dialogTitle: '站内搜索',
    inputLabel: '搜索文章',
    placeholder: '搜索文章标题、摘要、标签或正文…',
    close: '关闭搜索',
    idleHint: '输入关键词搜索文章，可用空格分隔多个关键词',
    loading: '正在加载搜索索引…',
    loadError: '搜索索引加载失败，请稍后重试',
    retry: '重试',
    noResults: '没有找到匹配的文章',
    resultsCount: '找到 {count} 篇相关文章',
    resultListLabel: '搜索结果',
    hintNavigate: '选择',
    hintOpen: '打开',
    hintClose: '关闭',
    languageNames: { zh: '中文', en: '英文' }
  },
  en: {
    trigger: 'Search',
    triggerAria: 'Search posts (Ctrl K / ⌘K)',
    shortcutHint: 'Ctrl K',
    dialogTitle: 'Site search',
    inputLabel: 'Search posts',
    placeholder: 'Search titles, summaries, tags or content…',
    close: 'Close search',
    idleHint: 'Type keywords to search posts; separate multiple keywords with spaces',
    loading: 'Loading search index…',
    loadError: 'Failed to load search index. Please try again later.',
    retry: 'Retry',
    noResults: 'No matching posts found.',
    resultsCount: '{count} matching posts',
    resultListLabel: 'Search results',
    hintNavigate: 'select',
    hintOpen: 'open',
    hintClose: 'close',
    languageNames: { zh: 'Chinese', en: 'English' }
  }
};
