import type { Lang } from '../i18n/ui';
import { ui } from '../i18n/ui.ts';

interface LangFormatConfig {
  formatDate: (date: Date) => string;
  formatMonth: (date: Date) => string;
  readingUnit: (text: string) => number;
  readingDivisor: number;
}

/** 各语言的日期与阅读时长口径；新增语言时在这里补齐配置 */
const LANG_FORMATS: Record<Lang, LangFormatConfig> = {
  zh: {
    formatDate: (date) => `${date.getUTCFullYear()} 年 ${date.getUTCMonth() + 1} 月 ${date.getUTCDate()} 日`,
    formatMonth: (date) => `${date.getMonth() + 1} 月`,
    readingUnit: (text) => text.replace(/\s+/g, '').length,
    readingDivisor: 400
  },
  en: {
    formatDate: (date) =>
      date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' }),
    formatMonth: (date) => date.toLocaleString('en', { month: 'short' }),
    readingUnit: (text) => text.trim().split(/\s+/).filter(Boolean).length,
    readingDivisor: 200
  }
};

export function formatDate(date: Date, lang: Lang): string {
  return LANG_FORMATS[lang].formatDate(date);
}

export function formatMonth(date: Date, lang: Lang): string {
  return LANG_FORMATS[lang].formatMonth(date);
}

export function isoDate(date: Date): string {
  return date.toISOString();
}

function stripMarkdownForCount(body: string | undefined): string {
  return (body ?? '').replace(/```[\s\S]*?```/g, ' ').replace(/[#>*`\-_\[\]()|]/g, ' ');
}

/** 按语言统计正文字数：中文按非空白字符数，英文按空白分词后的词数 */
export function postWordCount(body: string | undefined, lang: Lang): number {
  return LANG_FORMATS[lang].readingUnit(stripMarkdownForCount(body));
}

/** 字数展示：不足 1000 显示原数，1000 以上缩写为 2.4k 形式 */
export function formatWordCount(count: number): string {
  if (!Number.isFinite(count) || count <= 0) return '0';
  const total = Math.round(count);
  if (total < 1000) return String(total);
  const thousands = total / 1000;
  const text = thousands >= 100 ? String(Math.round(thousands)) : thousands.toFixed(1);
  return `${text.replace(/\.0$/, '')}k`;
}

/** 按语言配置估算阅读分钟数（中文按字数 / 400，英文按词数 / 200） */
export function readingMinutes(body: string | undefined, lang: Lang): number {
  const { readingUnit, readingDivisor } = LANG_FORMATS[lang];
  return Math.max(1, Math.round(readingUnit(stripMarkdownForCount(body)) / readingDivisor));
}

export function postLabel(lang: Lang, key: keyof typeof ui.zh.posts, vars?: Record<string, string | number>): string {
  const template = String(ui[lang].posts[key]);
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
}

export function postCountLabel(lang: Lang, count: number, key: 'articlesIn' | 'timelineCount' = 'articlesIn'): string {
  const labels = ui[lang].posts;
  if (count === 1 && 'singlePost' in labels) return labels.singlePost;
  return postLabel(lang, key, { count });
}
