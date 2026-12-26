export interface SearchIndexItem {
  lang: string;
  title: string;
  description: string;
  category: string;
  tags: string[];
  url: string;
  bodyText: string;
}

export interface SearchIndexPost {
  slug: string;
  lang: string;
  title: string;
  description: string;
  category: string;
  tags: readonly string[];
  body?: string;
}

export interface SearchWeights {
  title: number;
  tags: number;
  category: number;
  description: number;
  bodyText: number;
}

export interface SnippetSegment {
  text: string;
  highlight: boolean;
}

export interface SearchResult extends SearchIndexItem {
  score: number;
  matchedTokens: string[];
  snippet: SnippetSegment[];
}

export interface SearchOptions {
  weights?: Partial<SearchWeights>;
  snippetLength?: number;
  limit?: number;
}

export interface BuildSearchIndexOptions {
  defaultLang?: string;
  bodyMaxLength?: number;
}

export const DEFAULT_SEARCH_WEIGHTS: SearchWeights = {
  title: 12,
  tags: 8,
  category: 6,
  description: 4,
  bodyText: 1
};

export const SEARCH_BODY_TEXT_MAX_LENGTH = 3000;
export const SEARCH_SNIPPET_MAX_LENGTH = 150;

/** Markdown → 纯文本：去代码块/注释/标签/图片/链接 URL 与常见行内标记，压缩空白 */
export function markdownToPlainText(markdown: string): string {
  if (!markdown) return '';
  let text = markdown.replace(/\r\n?/g, '\n');
  text = text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/~~~[\s\S]*?~~~/g, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ');
  text = text
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/!\[[^\]]*\]\[[^\]]*\]/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\[[^\]]*\]/g, '$1');
  text = text
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/^\s{0,3}>\s?/gm, '')
    .replace(/^\s{0,3}(?:[-*+]|\d+\.)\s+(?:\[[ xX]\]\s+)?/gm, '')
    .replace(/^\s*([-*_]\s*){3,}$/gm, ' ')
    .replace(/^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/gm, ' ')
    .replace(/\|/g, ' ');
  text = text
    .replace(/`([^`]*)`/g, '$1')
    .replace(/(\*\*|__)(.*?)\1/g, '$2')
    .replace(/(\*|_)(.*?)\1/g, '$2')
    .replace(/~~(.*?)~~/g, '$1');
  return text.replace(/\s+/g, ' ').trim();
}

/** 由公开文章视图构建客户端搜索索引；URL 按站点默认语言规则本地化 */
export function buildSearchIndex(
  posts: readonly SearchIndexPost[],
  options: BuildSearchIndexOptions = {}
): SearchIndexItem[] {
  const defaultLang = options.defaultLang ?? 'zh';
  const maxBodyLength = Math.max(0, options.bodyMaxLength ?? SEARCH_BODY_TEXT_MAX_LENGTH);
  return posts.map((post) => {
    const path = `/posts/${post.slug}/`;
    const url = post.lang === defaultLang ? path : `/${post.lang}${path}`;
    const plain = markdownToPlainText(post.body ?? '');
    return {
      lang: post.lang,
      title: post.title,
      description: post.description,
      category: post.category,
      tags: [...post.tags],
      url,
      bodyText: plain.length > maxBodyLength ? plain.slice(0, maxBodyLength).trimEnd() : plain
    };
  });
}

/** 查询解析：按空白分词、转小写、去重；中文连续串保持为一个 token */
export function tokenizeQuery(query: string): string[] {
  const tokens = query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  return Array.from(new Set(tokens));
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** 将文本按命中词切分为高亮/非高亮片段（大小写不敏感） */
export function highlightSegments(text: string, tokens: readonly string[]): SnippetSegment[] {
  if (!text) return [];
  const terms = Array.from(
    new Set(tokens.map((token) => token.trim().toLowerCase()).filter(Boolean))
  ).sort((a, b) => b.length - a.length);
  if (terms.length === 0) return [{ text, highlight: false }];
  const pattern = new RegExp(terms.map(escapeRegExp).join('|'), 'gi');
  const segments: SnippetSegment[] = [];
  let lastIndex = 0;
  for (const match of text.matchAll(pattern)) {
    const index = match.index ?? 0;
    if (index > lastIndex) {
      segments.push({ text: text.slice(lastIndex, index), highlight: false });
    }
    segments.push({ text: match[0], highlight: true });
    lastIndex = index + match[0].length;
  }
  if (lastIndex < text.length) {
    segments.push({ text: text.slice(lastIndex), highlight: false });
  }
  return segments;
}

/** 截取首个命中位置附近的摘要片段，并为命中词生成高亮片段 */
export function buildHighlightedSnippet(
  source: string,
  tokens: readonly string[],
  maxLength = SEARCH_SNIPPET_MAX_LENGTH
): SnippetSegment[] {
  const text = source.replace(/\s+/g, ' ').trim();
  if (!text) return [];
  const terms = Array.from(new Set(tokens.map((token) => token.toLowerCase()).filter(Boolean)));
  const lower = text.toLowerCase();
  let firstIndex = -1;
  for (const term of terms) {
    const index = lower.indexOf(term);
    if (index >= 0 && (firstIndex === -1 || index < firstIndex)) firstIndex = index;
  }
  let snippet = text;
  if (text.length > maxLength) {
    const start =
      firstIndex >= 0 && firstIndex > maxLength - 40 ? Math.max(0, firstIndex - 40) : 0;
    const end = Math.min(text.length, start + maxLength);
    const body = text.slice(start, end).trim();
    snippet = `${start > 0 ? '…' : ''}${body}${end < text.length ? '…' : ''}`;
  }
  return highlightSegments(snippet, terms);
}

/** 加权搜索：空格分词 AND、大小写不敏感、中文子串匹配；按得分降序返回 */
export function searchPosts(
  items: readonly SearchIndexItem[],
  query: string,
  options: SearchOptions = {}
): SearchResult[] {
  const tokens = tokenizeQuery(query);
  if (tokens.length === 0) return [];
  const weights: SearchWeights = { ...DEFAULT_SEARCH_WEIGHTS, ...(options.weights ?? {}) };
  const snippetLength = options.snippetLength ?? SEARCH_SNIPPET_MAX_LENGTH;
  const results: SearchResult[] = [];

  for (const item of items) {
    const fields = {
      title: item.title.toLowerCase(),
      description: item.description.toLowerCase(),
      category: item.category.toLowerCase(),
      tags: item.tags.join(' ').toLowerCase(),
      bodyText: item.bodyText.toLowerCase()
    };
    let score = 0;
    let matchedAll = true;
    for (const token of tokens) {
      let tokenScore = 0;
      if (fields.title.includes(token)) tokenScore += weights.title;
      if (fields.tags.includes(token)) tokenScore += weights.tags;
      if (fields.category.includes(token)) tokenScore += weights.category;
      if (fields.description.includes(token)) tokenScore += weights.description;
      if (fields.bodyText.includes(token)) tokenScore += weights.bodyText;
      if (tokenScore === 0) {
        matchedAll = false;
        break;
      }
      score += tokenScore;
    }
    if (!matchedAll) continue;

    const descriptionHit = tokens.some((token) => fields.description.includes(token));
    const bodyHit = tokens.some((token) => fields.bodyText.includes(token));
    const snippetSource = descriptionHit
      ? item.description
      : bodyHit
        ? item.bodyText
        : item.description || item.bodyText;
    results.push({
      ...item,
      tags: [...item.tags],
      score,
      matchedTokens: [...tokens],
      snippet: buildHighlightedSnippet(snippetSource, tokens, snippetLength)
    });
  }

  results.sort((a, b) => b.score - a.score);
  if (typeof options.limit === 'number') {
    return results.slice(0, Math.max(0, options.limit));
  }
  return results;
}
