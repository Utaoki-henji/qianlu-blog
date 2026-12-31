let observer: IntersectionObserver | undefined;

/** Shared by static image frames and React ref callbacks. React 19 invokes
 * the returned cleanup when a pending thumbnail is filtered out or decoded. */
export function observePlaceholder(node: HTMLElement | null) {
  if (!node || typeof IntersectionObserver === 'undefined') return;
  observer ??= new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      target.toggleAttribute('data-near', isIntersecting);
    }
  }, { rootMargin: '120px' });
  observer.observe(node);
  return () => observer?.unobserve(node);
}
