import { duration, easing, motionDistance, motionMs, travelTime } from '../components/portfolio/lib/motion';

const playing = new WeakMap<HTMLElement, () => void>();

// 仅在展开和重排期间观察内容。观察外框本身会因高度补间逐帧触发重测。
function watchContent(panel: HTMLElement, animation: Animation, end: Keyframe) {
  if (!end.height || end.height === '0px' || typeof ResizeObserver === 'undefined') return;
  const effect = animation.effect as KeyframeEffect;
  let target = parseFloat(String(end.height));
  let first = true;
  const observer = new ResizeObserver(() => {
    if (first) { first = false; return; }
    if (animation.playState !== 'running' || !panel.isConnected) return;
    const { height, opacity, transform } = getComputedStyle(panel);
    // 同一帧内暂时解除高度约束，读取换行或慢图加载后的自然高度。
    effect.target = null;
    const natural = getComputedStyle(panel).height;
    effect.target = panel;
    const next = parseFloat(natural);
    if (!Number.isFinite(next) || Math.abs(next - target) < 1) return;
    target = next;
    effect.setKeyframes([
      { ...end, height, opacity, transform },
      { ...end, height: natural },
    ]);
    effect.updateTiming({ duration: motionMs(travelTime(duration.fast, next - parseFloat(height), 240)) });
    animation.currentTime = 0;
  });
  for (const child of panel.children) observer.observe(child, { box: 'border-box' });
  return observer;
}

/** 每个元素只有一个有效的过渡。打断旧过渡不会运行它的收尾回调。 */
export function playFrames(panel: HTMLElement, frames: Keyframe[], ms: number, ease: Parameters<typeof easing>[0], done?: () => void) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  stopPanel(panel);
  if (reduce.matches || !panel.animate || ms <= 0) {
    done?.();
    return;
  }
  const animation = panel.animate(frames, { duration: motionMs(ms), easing: easing(ease), fill: 'both' });
  const content = watchContent(panel, animation, frames[frames.length - 1]!);
  const cancel = () => {
    content?.disconnect();
    reduce.removeEventListener('change', settle);
    animation.onfinish = animation.oncancel = null;
    playing.delete(panel);
    animation.cancel();
  };
  const settle = () => {
    if (playing.get(panel) !== cancel) return;
    cancel();
    done?.();
  };
  playing.set(panel, cancel);
  reduce.addEventListener('change', settle, { once: true });
  animation.onfinish = animation.oncancel = settle;
}

export function stopPanel(panel: HTMLElement) {
  playing.get(panel)?.();
}

export function movePanel(
  panel: HTMLElement,
  open: boolean,
  { from = 'translateY(' + motionDistance(-7) + 'px) scale(.985)', travel = false, fold = false, done }: {
    from?: string;
    travel?: boolean;
    fold?: boolean;
    done?: () => void;
  } = {}
) {
  let interrupted: Keyframe | undefined;
  if (playing.has(panel)) {
    const { opacity, transform, height } = getComputedStyle(panel);
    interrupted = { opacity, transform, ...(fold && { height, overflow: 'clip' }) };
    stopPanel(panel);
  }
  const rest = { opacity: 1, transform: 'none', ...(fold && { height: panel.offsetHeight + 'px', overflow: 'clip' }) };
  const away = { opacity: 0, transform: from, ...(fold && { height: '0px', overflow: 'clip' }) };
  const start = interrupted ?? (open ? away : rest);
  const ms = travel ? (open ? duration.travel : duration.base) : (open ? duration.base : duration.exit);
  const distance = Math.abs(Number(start.opacity) - Number(open));
  playFrames(panel, [start, open ? rest : away], ms * Math.sqrt(distance), open ? 'enter' : 'swap', done);
}

/** 原生单选在 change 之前就换了内容，可以传入上一帧测得的自然高度。 */
export function resizePanel(
  panel: HTMLElement, update?: () => void, previousHeight?: number,
  afterMeasure?: (endHeight: number) => void
) {
  const start = previousHeight != null && !playing.has(panel) ? previousHeight + 'px' : getComputedStyle(panel).height;
  stopPanel(panel);
  update?.();
  const end = getComputedStyle(panel).height;
  // 列表重排与面板高度共享同一批布局读取，在高度动画写入之前测量子元素。
  afterMeasure?.(parseFloat(end));
  const delta = Math.abs(parseFloat(start) - parseFloat(end));
  if (delta >= 1 && delta < window.innerHeight) {
    const mask = previousHeight ? { overflow: 'clip' } : {};
    const ms = previousHeight ? travelTime(duration.base, delta, 280) : duration.fast;
    playFrames(panel, [{ ...mask, height: start }, { ...mask, height: end }], ms, 'ui');
  }
  return parseFloat(end);
}

export type MotionPositions = Map<HTMLElement, { left: number; top: number }>;

/** 读取当前显示位置，包含上一次尚未结束的位移。 */
export function capturePositions(elements: Iterable<HTMLElement>): MotionPositions {
  const before: MotionPositions = new Map();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return before;
  for (const element of elements) {
    const { left, top, width, height } = element.getBoundingClientRect();
    if (width && height) before.set(element, { left, top });
  }
  return before;
}

/** FLIP 只移动新旧布局中都存在的项。增删项由调用处的过渡层处理。 */
export function moveRetained(
  before: MotionPositions,
  { axis = 'both', ms = duration.travel, bounds }: {
    axis?: 'both' | 'y'; ms?: number; bounds?: HTMLElement;
  } = {}
) {
  if (!before.size) return;
  for (const item of before.keys()) stopPanel(item);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const clip = bounds?.getBoundingClientRect();
  const top = Math.max(0, clip?.top ?? 0), left = Math.max(0, clip?.left ?? 0);
  const bottom = Math.min(innerHeight, clip?.bottom ?? innerHeight);
  const right = Math.min(innerWidth, clip?.right ?? innerWidth);
  const moves: { item: HTMLElement; dx: number; dy: number; fade: boolean }[] = [];
  for (const [item, start] of before) {
    if (!item.isConnected || item.closest('[inert]')) continue;
    const rect = item.getBoundingClientRect();
    if (!rect.width || !rect.height || rect.bottom <= top || rect.top >= bottom ||
        rect.right <= left || rect.left >= right) continue;
    const dx = axis === 'y' ? 0 : start.left - rect.left;
    const dy = start.top - rect.top;
    if (Math.abs(dx) + Math.abs(dy) > 1) {
      const fade = Math.abs(dy) > (bottom - top) / 2 || Math.abs(dx) > (right - left) / 2;
      moves.push({ item, dx, dy, fade });
    }
  }
  for (const { item, dx, dy, fade } of moves) {
    if (fade) {
      playFrames(item, [{ opacity: .35 }, { opacity: 1 }], Math.min(ms, duration.base), 'ui');
    } else {
      playFrames(item, [{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'none' }],
        travelTime(ms, Math.hypot(dx, dy), Math.min(320, (bottom - top) / 2)), 'enter');
    }
  }
  return moves;
}

/** 先把指示层移到新位置，再从上一帧的屏幕坐标衔接。跨行、长距离跳转不扫过无关项。 */
export function moveSelection(marker: HTMLElement, target: HTMLElement, axis: 'x' | 'y') {
  const from = marker.getBoundingClientRect();
  stopPanel(marker);
  target.append(marker);
  animateSelection(marker, from, axis);
}

/** 列表重排先放好新行并应用 FLIP，再以行的实际首帧为基准移动选中背景。 */
export function animateSelection(marker: HTMLElement, from: DOMRect, axis: 'x' | 'y', clip?: DOMRect, to = marker.getBoundingClientRect()) {
  if (!from.width || !from.height) return;
  if (!to.width || !to.height) return;
  const dx = from.x - to.x + (from.width - to.width) / 2;
  const dy = from.y - to.y + (from.height - to.height) / 2;
  const horizontal = axis === 'x';
  const distance = Math.abs(horizontal ? dx : dy);
  const sizeChange = Math.abs(horizontal ? from.width - to.width : from.height - to.height);
  const outside = clip && (from.bottom <= clip.top || from.top >= clip.bottom);
  if (horizontal ? Math.abs(dy) > 4 : outside || distance > (clip?.height ?? innerHeight) / 2) {
    playFrames(marker, [{ opacity: .4 }, { opacity: 1 }], duration.fast, 'ui');
    return;
  }
  if (distance + sizeChange < 1) return;
  const start = horizontal
    ? 'translateX(' + dx + 'px) scaleX(' + from.width / to.width + ')'
    : 'translateY(' + dy + 'px) scaleY(' + from.height / to.height + ')';
  playFrames(marker, [{ transform: start }, { transform: 'none' }],
    travelTime(horizontal ? duration.base : duration.fast, distance + sizeChange, 240), 'enter');
}
