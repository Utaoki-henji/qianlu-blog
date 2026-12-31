import { moveSelection, resizePanel, playFrames, stopPanel } from '../../lib/panel';
import { duration, motionDistance } from '../portfolio/lib/motion';
import { keepPreview } from '../portfolio/lib/photo-motion';

// 同一处只保留一张已显示的画面。连续改选时可把仍在等待的画布直接移到下一格。
function imageHandoff() {
  let pending: { canvas: HTMLCanvasElement; events: AbortController; waiting: boolean } | undefined;
  const clear = () => {
    if (!pending) return;
    pending.events.abort();
    stopPanel(pending.canvas);
    pending.canvas.remove();
    pending = undefined;
  };
  const swap = (from: HTMLElement | null, to: HTMLElement) => {
    // 下一张可能已触发 load 但尚未完成解码。此时只有画布上的像素是真正显示过的。
    const held = pending;
    clear();
    // 只选本组的主图，跳过内嵌折叠项和插件示例里的其他截图。
    const selector = ':scope > [data-screenshot], :scope > .ms-split > [data-screenshot], ' +
      ':scope[data-time] > [data-ms-photo], :scope[data-place] > div > [data-ms-photo]';
    const source = from?.querySelector<HTMLElement>(selector);
    const layer = to.querySelector<HTMLElement>(selector);
    const image = layer?.querySelector('img');
    if (!image || !layer || !source) return false;
    const canvas = held?.waiting ? held.canvas : keepPreview(layer, source) ?? held?.canvas;
    if (!canvas) return false;
    if (canvas === held?.canvas) layer.append(canvas);
    else if (source.classList.contains('portrait')) canvas.dataset.portrait = '';
    const events = new AbortController();
    pending = { canvas, events, waiting: true };
    const reveal = async () => {
      try { await image.decode(); } catch { /* 已加载的图像仍可由浏览器绘制 */ }
      if (events.signal.aborted || !pending) return;
      pending.waiting = false;
      playFrames(canvas, [{ opacity: 1 }, { opacity: 0 }], duration.base, 'ui', clear);
    };
    // 刚解除隐藏的懒加载图片可能还未选择 srcset，此时直接 decode() 会失败。
    if (image.complete) {
      if (image.naturalWidth) void reveal();
      else clear();
    } else {
      const options = { once: true, signal: events.signal };
      image.addEventListener('load', reveal, options);
      image.addEventListener('error', clear, options);
    }
    return true;
  };
  return { swap, clear };
}

const groups = '.ms-picker, .ms-appearance fieldset, .ms-reference, [data-export-example], [data-ms-selector]';
const heights = new WeakMap<HTMLElement, number>();
const sizes = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(entries => {
  for (const { target } of entries) {
    if (target instanceof HTMLElement) heights.set(target, target.offsetHeight);
  }
}) : null;

function panelFor(input: HTMLInputElement) {
  const id = input.getAttribute('aria-controls') || input.getAttribute('aria-describedby');
  return id ? document.getElementById(id) : null;
}

const controls = new Map<HTMLElement, { reset: () => void; restore: () => void; settle: () => void }>();
function resetNested(panel: HTMLElement | null) {
  if (!panel) return;
  for (const group of panel.querySelectorAll<HTMLElement>(groups)) controls.get(group)?.reset();
}

// 原生单选负责键盘和无脚本显示。只衔接与当前一组选项直接关联的内容。
for (const group of document.querySelectorAll<HTMLElement>(groups)) {
  const picker = group.matches('.ms-picker');
  const kind = group.dataset.msSelector;
  const example = group.matches('[data-export-example]');
  const checked = () => Array.from(group.querySelectorAll<HTMLInputElement>('input[type="radio"]:checked'))
    .find(item => item.closest(groups) === group);
  const initial = checked();
  if (!initial) continue;
  let active = initial;
  const output = picker ? group : kind ? panelFor(active)?.parentElement : group.querySelector<HTMLElement>('[aria-live]');
  const marker = picker || (kind && kind !== 'pin') || group.matches('.ms-appearance fieldset')
    ? document.createElement('i') : null;
  if (marker) {
    marker.className = 'ms-selection';
    marker.setAttribute('aria-hidden', 'true');
    active.closest('label')!.append(marker);
    group.dataset.tracked = '';
  }
  if (output) {
    heights.set(output, output.offsetHeight);
    sizes?.observe(output);
  }
  const preview = imageHandoff();
  let entering: HTMLElement | null = null;
  const settle = () => {
    if (marker) stopPanel(marker);
    if (output) stopPanel(output);
    if (entering) stopPanel(entering);
    entering = null;
  };
  const reset = () => {
    preview.clear();
    settle();
  };
  const restore = () => {
    active = checked() ?? active;
    if (marker && !marker.parentElement?.contains(active)) active.closest('label')!.append(marker);
  };
  controls.set(group, { reset, restore, settle });
  group.addEventListener('change', event => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement) || input.closest(groups) !== group) return;
    if (input.name !== active.name && !example) return;
    const previous = active;
    if (input.type === 'radio') active = input;
    if (active !== previous) resetNested(panelFor(previous));
    const label = active.closest('label')!;
    const demo = group.closest('.ms-appearance');
    const instant = demo?.querySelector(':is([value="off"], [value="reduced"]):checked');
    if (marker) {
      if (instant) { stopPanel(marker); label.append(marker); }
      else moveSelection(marker, label, 'x');
    }
    if (!output) return;
    if (entering) stopPanel(entering);
    const height = heights.get(output);
    if (instant || !height) {
      stopPanel(output);
      heights.set(output, output.offsetHeight);
    } else {
      heights.set(output, resizePanel(output, undefined, height));
    }
    const selected = panelFor(active) ?? (example ? output.querySelector<HTMLElement>('.' + active.value) : null);
    if (!selected || instant) return;
    const handoff = preview.swap(panelFor(previous), selected);
    entering = handoff
      ? selected.querySelector<HTMLElement>(':scope > .ms-split > div, :scope > p, :scope[data-place] > span')
      : selected.querySelector<HTMLElement>(':scope > [data-stage-case] > .result') ?? selected;
    if (!entering) return;
    const oldLabel = previous.closest('label')!;
    const sameRow = Math.abs(label.offsetTop - oldLabel.offsetTop) <= 4;
    const direction = sameRow ? Math.sign(label.offsetLeft - oldLabel.offsetLeft) : 0;
    const shift = direction && (picker || kind)
      ? 'translateX(' + direction * motionDistance(picker ? 7 : 5) + 'px)'
      : 'translateY(' + motionDistance(3) + 'px)';
    playFrames(entering, [{ opacity: .66, transform: shift }, { opacity: 1, transform: 'none' }],
      picker || kind ? duration.base : duration.fast, 'enter');
  });
}

// 关闭插件、隐藏外层或离开页面时，移除尚未解码的临时像素和未完成的面板动画。
document.addEventListener('toggle', event => {
  const element = event.target;
  if (element instanceof HTMLDetailsElement && !element.open) resetNested(element);
}, true);
// 尺寸变化后不再沿旧坐标移动，但慢图解码前仍保留已显示的画面。
window.addEventListener('resize', () => { for (const entry of controls.values()) entry.settle(); });
window.addEventListener('pagehide', () => { for (const entry of controls.values()) entry.reset(); });
window.addEventListener('pageshow', () => { for (const entry of controls.values()) entry.restore(); });
