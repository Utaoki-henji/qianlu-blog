import type { Lang } from '../i18n/ui';
import { ui } from '../i18n/ui';

export function formatDate(date: Date, lang: Lang): string {
  if (lang === 'en') {
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
  }
  return `${date.getUTCFullYear()} 年 ${date.getUTCMonth() + 1} 月 ${date.getUTCDate()} 日`;
}

export function isoDate(date: Date): string {
  return date.toISOString();
}

/** 中文按字数 / 400，英文按词数 / 200 估算阅读分钟数 */
export function readingMinutes(body: string | undefined, lang: Lang): number {
  const text = (body ?? '').replace(/```[\s\S]*?```/g, ' ').replace(/[#>*`\-_\[\]()|]/g, ' ');
  const minutes =
    lang === 'zh'
      ? text.replace(/\s+/g, '').length / 400
      : text.trim().split(/\s+/).filter(Boolean).length / 200;
  return Math.max(1, Math.round(minutes));
}

export function postLabel(lang: Lang, key: keyof typeof ui.zh.posts, vars?: Record<string, string | number>): string {
  const template = String(ui[lang].posts[key]);
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
}
