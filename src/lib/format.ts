import type { Lang } from '../i18n/ui';
import { ui } from '../i18n/ui';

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

/** 按语言配置估算阅读分钟数（中文按字数 / 400，英文按词数 / 200） */
export function readingMinutes(body: string | undefined, lang: Lang): number {
  const text = (body ?? '').replace(/```[\s\S]*?```/g, ' ').replace(/[#>*`\-_\[\]()|]/g, ' ');
  const { readingUnit, readingDivisor } = LANG_FORMATS[lang];
  return Math.max(1, Math.round(readingUnit(text) / readingDivisor));
}

export function postLabel(lang: Lang, key: keyof typeof ui.zh.posts, vars?: Record<string, string | number>): string {
  const template = String(ui[lang].posts[key]);
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
}
