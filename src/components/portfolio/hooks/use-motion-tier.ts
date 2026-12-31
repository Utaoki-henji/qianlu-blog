import { useSyncExternalStore } from 'react';

export type MotionTier = 'full' | 'simple';

const preference = typeof window === 'undefined'
  ? undefined
  : window.matchMedia('(prefers-reduced-motion: reduce)');

function subscribe(notify: () => void) {
  preference?.addEventListener('change', notify);
  return () => preference?.removeEventListener('change', notify);
}

// Astro 水合首帧必须和服务端一致，随后由媒体查询驱动，CSS 在首帧就禁用位移。
export function useMotionTier(): MotionTier {
  const reduced = useSyncExternalStore(subscribe, () => preference?.matches ?? false, () => false);
  return reduced ? 'simple' : 'full';
}
