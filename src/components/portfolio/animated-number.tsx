import { useEffect, useRef, useState, type RefObject } from 'react';
import { animate } from 'framer-motion';

import { useMotionTier } from './hooks/use-motion-tier';
import { curve, duration as timing, motionSeconds } from './lib/motion';

/** 屏外计数首次进入时补间，已展示的数字和减少动效模式直接读终值。 */
export interface AnimatedNumberProps {
  /** 目标值（整数展示；小数由 format 决定取舍） */
  value: number;
  /** 滚动时长（秒），默认使用长入场时长 */
  duration?: number;
  /** 起始值，默认 0 */
  from?: number;
  /** 显示格式化，默认四舍五入取整 */
  format?: (n: number) => string;
  className?: string;
}

const DEFAULT_FORMAT = (n: number) => String(Math.round(n));

/** 已经由 SSR 展示的数字不再清零。仅未看过的屏外计数在首次进入时启动。 */
function useInViewOnce(ref: RefObject<HTMLElement | null>) {
  const [state, setState] = useState<'waiting' | 'visible' | 'settled'>('waiting');
  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === 'undefined' || location.hash ||
        performance.getEntriesByType('navigation').some(entry => (entry as PerformanceNavigationTiming).type === 'back_forward') ||
        element.getBoundingClientRect().top < innerHeight) {
      setState('settled');
      return;
    }
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      setState(document.hidden || document.documentElement.hasAttribute('data-seeking') ? 'settled' : 'visible');
    }, { rootMargin: '0px 0px 24px' });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return state;
}

/** 入参校验：非法时返回 false，组件退化为直接渲染原始值 */
function isValidParams(value: number, from: number, duration: number): boolean {
  return (
    Number.isFinite(value) && Number.isFinite(from) && Number.isFinite(duration) && duration > 0
  );
}

export function AnimatedNumber({
  value,
  duration = motionSeconds(timing.slow),
  from = 0,
  format = DEFAULT_FORMAT,
  className,
}: AnimatedNumberProps) {
  const tier = useMotionTier();
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInViewOnce(ref);
  const valid = isValidParams(value, from, duration);

  function textFor(amount: number) {
    if (!valid) return String(value);
    try { return format(amount); } catch { return DEFAULT_FORMAT(amount); }
  }

  // 只在显示文本改变时渲染，个位数的阶段序号不需要逐帧更新 React。
  const [display, setDisplay] = useState(() => textFor(value));
  // 动画进行中的实时显示值（ref 保证 value 变化时从半程位置续滚而非跳回起点）
  const liveRef = useRef(from);

  useEffect(() => {
    if (!valid) {
      console.warn('[AnimatedNumber] 非法入参，直接渲染原值', { value, from, duration });
      return;
    }
    // SSR 先展示终值，元素进入视口后再启动动画。
    if (inView === 'waiting') return;
    if (inView === 'settled' || tier !== 'full' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      liveRef.current = value;
      setDisplay(textFor(value));
      return;
    }

    const controls = animate(liveRef.current, value, {
      duration,
      ease: curve.ui,
      onUpdate: (latest) => {
        liveRef.current = latest;
        setDisplay(textFor(latest));
      },
      onComplete: () => setDisplay(textFor(value)),
    });
    return () => controls.stop();
  }, [valid, tier, inView, value, duration, from, format]);

  return (
    <span ref={ref} data-animated-number className={className}>
      {valid && inView === 'visible' && tier === 'full' ? display : textFor(value)}
    </span>
  );
}

export default AnimatedNumber;
