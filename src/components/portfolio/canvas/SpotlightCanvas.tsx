import { useEffect, useRef } from 'react';

const RADIUS = 180;

/** 只画一枚光斑，移动时合成已绘制的图层，不重绘整屏。 */
export default function SpotlightCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const hero = canvas.closest<HTMLElement>('[data-hero]')!;
    const fine = matchMedia('(min-width: 768px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
    let bounds: DOMRect | undefined;
    let raf = 0;
    let x = 0, y = 0, targetX = 0, targetY = 0;
    let last = 0;
    let painted = false;
    let active = false;

    const paint = () => {
      const context = canvas.getContext('2d');
      if (!context) return;
      const style = getComputedStyle(document.documentElement);
      const token = (name: string) => style.getPropertyValue('--spotlight-' + name).trim();
      const radius = Math.round(RADIUS * Math.min(devicePixelRatio || 1, 2));
      canvas.width = canvas.height = 2 * radius;
      const gradient = context.createRadialGradient(radius, radius, 0, radius, radius, radius);
      gradient.addColorStop(0, 'rgb(' + token('core-rgb') + ' / ' + token('core-alpha') + ')');
      gradient.addColorStop(.5, 'rgb(' + token('mid-rgb') + ' / ' + token('mid-alpha') + ')');
      gradient.addColorStop(1, 'rgb(' + token('mid-rgb') + ' / 0)');
      context.fillStyle = gradient;
      context.fillRect(0, 0, radius * 2, radius * 2);
      painted = true;
    };

    const stop = () => {
      canvas.removeAttribute('data-lit');
      active = false;
      bounds = undefined;
      cancelAnimationFrame(raf);
      raf = last = 0;
    };
    const tick = (time: number) => {
      // 大幅移动快速追上，靠近目标再柔和收束。刷新率变化时保持相同的响应时间。
      const distance = Math.hypot(targetX - x, targetY - y);
      const inertia = 82 - Math.min(38, distance / 9);
      const factor = last ? 1 - Math.exp(-Math.max(0, time - last) / inertia) : 1;
      last = time;
      x += (targetX - x) * factor;
      y += (targetY - y) * factor;
      const moving = Math.abs(targetX - x) + Math.abs(targetY - y) > .25;
      if (!moving) { x = targetX; y = targetY; }
      canvas.style.transform = 'translate3d(' + (x - RADIUS) + 'px,' + (y - RADIUS) + 'px,0)';
      raf = moving ? requestAnimationFrame(tick) : 0;
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType === 'touch' || !fine.matches || hero.hasAttribute('data-paused')) return;
      if (!painted) paint();
      bounds ??= hero.getBoundingClientRect();
      targetX = event.clientX - bounds.left;
      targetY = event.clientY - bounds.top;
      if (!active) {
        active = true;
        // 首次进入先把不可见的光斑放到指针下，避免从上一次停住的位置闪入。
        x = targetX;
        y = targetY;
        canvas.style.transform = 'translate3d(' + (x - RADIUS) + 'px,' + (y - RADIUS) + 'px,0)';
        canvas.setAttribute('data-lit', '');
        return;
      }
      if (!raf) last = performance.now();
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const observer = new MutationObserver(changes => {
      if (hero.hasAttribute('data-paused')) stop();
      if (changes.some(change => change.attributeName === 'class')) {
        painted = false;
        if (active) paint();
      }
    });
    observer.observe(hero, { attributeFilter: ['data-paused'] });
    observer.observe(document.documentElement, { attributeFilter: ['class'] });
    const events = new AbortController();
    const options = { passive: true, signal: events.signal };
    hero.addEventListener('pointermove', move, options);
    hero.addEventListener('pointerleave', stop, options);
    hero.addEventListener('pointercancel', stop, options);
    window.addEventListener('blur', stop, options);
    window.addEventListener('pagehide', stop, options);
    window.addEventListener('scroll', stop, options);
    window.addEventListener('resize', stop, options);
    fine.addEventListener('change', stop, options);

    return () => {
      stop();
      observer.disconnect();
      events.abort();
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className="hero-spotlight" style={{ width: RADIUS * 2, height: RADIUS * 2 }} />;
}
