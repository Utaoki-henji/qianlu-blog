function isGlowEnabled(): boolean {
  if (typeof window.matchMedia !== 'function') return true;
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function clearGlow(this: HTMLElement, event: AnimationEvent) {
  if (event.target !== this || event.animationName !== 'press-glow') return;
  this.removeAttribute('data-glow');
  this.removeEventListener('animationend', clearGlow);
  this.removeEventListener('animationcancel', clearGlow);
}

/** 连按时从新的落点重播；结束或切换减少动效后清除标记。 */
function armGlow(element: HTMLElement): void {
  if (element.hasAttribute('data-glow')) {
    const current = element.getAnimations?.({ subtree: true }).find(
      animation => 'animationName' in animation && animation.animationName === 'press-glow'
    );
    if (current) {
      current.currentTime = 0;
      return;
    }
  }
  element.addEventListener('animationend', clearGlow);
  element.addEventListener('animationcancel', clearGlow);
  element.setAttribute('data-glow', '');
}

// Delegate once so hydrated islands, portalled dialogs and injected copy/retry
// buttons share the same keyboard state without one listener per element.
export function bindPressFeedback() {
  let pressed: HTMLElement | null = null;
  const release = () => {
    if (pressed) delete pressed.dataset.kbPress;
    pressed = null;
  };
  const onPointerDown = (event: PointerEvent) => {
    if (event.button !== 0 || !event.isPrimary || !(event.target instanceof Element)) return;
    const element = event.target.closest<HTMLElement>('.press-glow');
    if (!element || element.closest(':disabled, [aria-disabled="true"], [inert]') || !isGlowEnabled()) return;
    const rect = element.getBoundingClientRect();
    element.style.setProperty('--glow-x', (event.clientX - rect.left) + 'px');
    element.style.setProperty('--glow-y', (event.clientY - rect.top) + 'px');
    armGlow(element);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.isComposing || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const target = event.target;
    if (!(target instanceof HTMLElement) || !target.matches('button:enabled, summary, a[href]')) return;
    if (target.closest('[aria-disabled="true"], [inert]') || (event.key === ' ' && target.matches('a'))) return;
    release();
    pressed = target;
    target.dataset.kbPress = 'true';
    const glow = target.matches('.press-glow') ? target : target.querySelector<HTMLElement>(':scope > .press-glow');
    if (glow && isGlowEnabled()) {
      glow.style.removeProperty('--glow-x');
      glow.style.removeProperty('--glow-y');
      armGlow(glow);
    }
  };
  const onKeyUp = (event: KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') release();
  };
  document.addEventListener('pointerdown', onPointerDown, { passive: true });
  document.addEventListener('keydown', onKeyDown);
  document.addEventListener('keyup', onKeyUp);
  document.addEventListener('focusout', release);
  window.addEventListener('blur', release);
  window.addEventListener('pagehide', release);
  document.addEventListener('visibilitychange', () => { if (document.hidden) release(); });
}

/** Astro 和各 React 岛使用同一套按压反馈。 */
export const PRESS_CLASS = 'press-glow press:bg-ink/10';

/**
 * 键盘聚焦可视态共享类：与 ui/button 内建的聚焦环同一规范
 * （ring-ring 语义令牌 + 底色偏移），供裸 <button> / <a> 补齐，
 * 保证 Tab 遍历全站都有统一的聚焦指示。
 */
export const FOCUS_RING_CLASS =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-cream';
