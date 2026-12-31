import { duration, easing, motionDistance, motionMs } from '../components/portfolio/lib/motion';

/** 保留原生滚动和历史记录。最后一次主动点选的锚点滚动结束后才突出目标。 */
function observeDestinations(reduce: MediaQueryList, active: Map<Element, Animation>) {
  const root = document.documentElement;
  let timer: number;
  let marked: HTMLElement | undefined;
  let pending: AbortController | undefined;
  const reset = () => {
    clearTimeout(timer);
    pending?.abort();
    pending = undefined;
    delete root.dataset.seeking;
    marked?.removeAttribute('data-arrived');
    marked = undefined;
  };
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const link = event.target instanceof Element && event.target.closest<HTMLAnchorElement>('a[href^="#"]');
    if (!link || !link.hash || link.target || link.hasAttribute('download') || reduce.matches) return;
    let id: string;
    try { id = decodeURIComponent(link.hash.slice(1)); } catch { return; }
    const anchor = document.getElementById(id);
    if (!anchor) return;
    reset();
    root.dataset.seeking = '';
    for (const animation of active.values()) animation.cancel();
    pending = new AbortController();
    const options = { passive: true, signal: pending.signal };
    const arrive = () => {
      clearTimeout(timer);
      pending?.abort();
      pending = undefined;
      // 最后一批 IntersectionObserver 可能稍晚才交付，避免沿途图示抢先入场。
      timer = window.setTimeout(() => { delete root.dataset.seeking; }, duration.exit);
      if (!anchor.matches(':target') || document.hidden || reduce.matches) return;
      const heading = anchor.matches('.prose h2, .prose h3, .about-person-card') ? anchor
        : anchor.querySelector<HTMLElement>('h2[data-reveal], :scope > h2');
      if (!heading) return;
      const box = heading.getBoundingClientRect();
      if (!box.width || box.top >= innerHeight || box.bottom <= 0) return;
      marked = heading;
      heading.dataset.arrived = '';
    };
    // 同一位置再次激活不会触发 scroll，旧引擎也可能没有 scrollend。
    const settle = () => {
      clearTimeout(timer);
      timer = window.setTimeout(arrive, duration.press);
    };
    settle();
    document.addEventListener('scrollend', arrive, options);
    document.addEventListener('scroll', settle, options);
    for (const type of ['wheel', 'touchstart', 'keydown']) document.addEventListener(type, reset, options);
  });
  window.addEventListener('pagehide', reset);
  window.addEventListener('popstate', () => { if (!pending) reset(); });
  reduce.addEventListener('change', reset);
}

/** 只编排从视口下缘首次进入的内容。正常文档始终可见，快速跳转时直接定位。 */
export function observeEntrances() {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const active = new Map<Element, Animation>();
  observeDestinations(reduce, active);
  if (!root.matches('[data-intro], [data-fresh]') ||
      !('IntersectionObserver' in window) || !Element.prototype.animate) return;
  // 阅读列表始终静止。摄影之路只在图示层聚焦，阶段说明和其它正文跟随原生滚动。
  const targets = document.querySelectorAll('h2[data-reveal], [data-journey-art], [data-journey-photo]');
  if (!targets.length) return;
  const pending = new WeakSet<Element>();
  const observer = new IntersectionObserver(entries => {
    let delay = 0;
    for (const { target, isIntersecting, boundingClientRect } of entries) {
      if (!isIntersecting && boundingClientRect.top >= innerHeight) {
        pending.add(target);
        continue;
      }
      observer.unobserve(target);
      if (!pending.has(target) || !isIntersecting || reduce.matches || document.hidden || root.hasAttribute('data-seeking') ||
          boundingClientRect.top < innerHeight * .55 || target.matches(':focus-within')) continue;

      const photo = target.hasAttribute('data-journey-photo');
      const artwork = target.getAttribute('data-journey-art');
      // 图片在自身画框内由略大回到原取景。慢图继续交给解码后的淡入，避免重复入场。
      if (photo && !target.matches('[data-ready="true"]')) continue;
      const frames: Keyframe[] = photo
        ? [{ transform: 'scale(1.04)' }, { transform: 'none' }]
        : artwork
          ? [{ opacity: .7, transform: artwork === 'gear' ? 'scale(.9) rotate(-22deg)' : 'scale(.9)' },
             { opacity: 1, transform: 'none' }]
          : [{ opacity: .78, transform: 'translateY(' + motionDistance(7) + 'px)' },
             { opacity: 1, transform: 'none' }];
      const animation = target.animate(frames, {
        duration: motionMs(photo ? duration.slow : artwork ? duration.image : duration.travel),
        easing: easing('enter'), delay: artwork ? motionMs(delay) : 0, fill: 'backwards',
      });
      if (artwork) delay = Math.min(delay + duration.step, duration.press);
      active.set(target, animation);
      animation.onfinish = animation.oncancel = () => active.delete(target);
    }
  });
  targets.forEach(target => observer.observe(target));

  const onFocus = (event: FocusEvent) => {
    for (const [element, animation] of active) {
      if (element.contains(event.target as Node)) animation.cancel();
    }
  };
  const stop = () => {
    observer.disconnect();
    for (const animation of active.values()) animation.cancel();
    active.clear();
    document.removeEventListener('focusin', onFocus);
    reduce.removeEventListener('change', stop);
  };
  document.addEventListener('focusin', onFocus);
  reduce.addEventListener('change', stop);
  window.addEventListener('pagehide', stop, { once: true });
}
