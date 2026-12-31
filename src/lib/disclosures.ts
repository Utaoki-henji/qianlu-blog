import { movePanel, stopPanel } from './panel';

/** 保留原生 details 和 summary，首次操作时才给可变内容加裁切层。 */
export function bindDisclosures() {
  const groups = new Map<string, () => void>();
  for (const entry of document.querySelectorAll<HTMLDetailsElement>('main details')) {
    const summary = entry.querySelector<HTMLElement>(':scope > summary');
    if (!summary) continue;
    const name = entry.getAttribute('name');
    let body = entry.querySelector<HTMLElement>(':scope > .changelog-content, :scope > .disclosure-content');
    const collapse = () => { if (entry.open && !body?.inert) change(false); };
    // 页内查找、锚点和原生互斥组也能直接改变 open，不能把上次的 ARIA 值当作开关。
    const syncNative = () => {
      // 关闭动画期间暂时保留 open。忽略前一次展开延迟送达的 toggle。
      if (entry.open && body?.inert) return;
      if (!entry.open && body) {
        stopPanel(body);
        body.inert = false;
        if (name && !entry.hasAttribute('name')) entry.setAttribute('name', name);
      }
      summary.ariaExpanded = String(entry.open);
      if (!name) return;
      if (entry.open) groups.set(name, collapse);
      else if (groups.get(name) === collapse) groups.delete(name);
    };
    const change = (open: boolean) => {
      if (!body) {
        body = document.createElement('div');
        body.className = 'disclosure-content';
        while (summary.nextSibling) body.append(summary.nextSibling);
        entry.append(body);
      }
      if (name) {
        if (open) {
          const active = groups.get(name);
          if (active !== collapse) active?.();
          groups.set(name, collapse);
        } else {
          // 同组另一个展开时，浏览器会立即合拢旧项。退出期间暂时脱组，保留旧画面。
          entry.removeAttribute('name');
          if (groups.get(name) === collapse) groups.delete(name);
        }
      }
      summary.ariaExpanded = String(open);
      if (!open && body.contains(document.activeElement)) summary.focus({ preventScroll: true });
      if (open) entry.open = true;
      body.inert = !open;
      movePanel(body, open, {
        fold: true, from: 'translateY(calc(-3px * var(--motion-distance)))',
        done: () => {
          if (!open) entry.open = false;
          body!.inert = false;
          if (name && !entry.hasAttribute('name')) entry.setAttribute('name', name);
        },
      });
    };
    syncNative();
    entry.addEventListener('toggle', syncNative);
    summary.addEventListener('click', event => {
      if (event.defaultPrevented || (event.target as Element).closest('a, button, input')) return;
      event.preventDefault();
      change(!entry.open || !!body?.inert);
    });
  }
}
