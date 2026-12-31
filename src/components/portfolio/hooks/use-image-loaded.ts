import { useCallback, useRef, useState, type SyntheticEvent } from 'react';

/** 兼容缓存命中、早于水合的失败和慢速解码。图片层按照片 ID 挂载。 */
export function useImageLoaded(onError?: () => void) {
  const [loaded, setLoaded] = useState(false);
  const decoding = useRef<HTMLImageElement | null>(null);

  const ref = useCallback((node: HTMLImageElement | null) => {
    if (!node?.complete || decoding.current === node) return;
    if (node.naturalWidth) {
      // 缓存或 SSR 已有的像素无需重新隐藏。
      setLoaded(true);
    } else if (node.currentSrc) onError?.();
  }, [onError]);

  const onLoad = useCallback(async (event: SyntheticEvent<HTMLImageElement>) => {
    const image = event.currentTarget;
    decoding.current = image;
    try {
      await image.decode?.();
    } catch {
      // 部分浏览器会在切换 source 时拒绝 decode，即使图片已正常显示。
    }
    if (image.isConnected && image.complete && image.naturalWidth) setLoaded(true);
  }, []);

  return { ref, loaded, onLoad };
}
