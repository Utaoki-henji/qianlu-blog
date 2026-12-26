import type { PostSource, PostSourceResult } from './types';

/** 组合策略：主来源失败时回退到备用来源 */
export class FallbackPostSource implements PostSource {
  constructor(
    private readonly primary: PostSource,
    private readonly fallback: PostSource,
    private readonly onFallback?: (error: unknown) => void
  ) {}

  async load(): Promise<PostSourceResult> {
    try {
      return await this.primary.load();
    } catch (error) {
      this.onFallback?.(error);
      return this.fallback.load();
    }
  }
}
