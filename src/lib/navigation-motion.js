// BaseLayout 在 head 内联这段代码。流式 SSR 的 pagereveal 可能早于模块脚本。
(() => {
  const root = document.documentElement;
  const home = /^\/(?:en\/)?$/;
  // 首屏可能仍在等待 React。读者开始操作时，直接把取景框和按钮落到可操作的位置。
  if (home.test(location.pathname) && root.hasAttribute('data-intro')) {
    const events = new AbortController();
    const settle = () => {
      events.abort();
      delete root.dataset.intro;
    };
    for (const type of ['pointerdown', 'wheel', 'keydown', 'focusin', 'pagehide']) {
      window.addEventListener(type, settle, { passive: true, capture: true, signal: events.signal });
    }
  }

  if (!('onpagereveal' in window)) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const previews = '[data-preview-path], [data-preview-link]';
  const storageKey = 'qianlu.openers';
  let chosen;
  let anchorLink = false;
  let release;

  // 一个详情可能同时出现在正文、侧栏和搜索中。不保存标题、查询词或滚动坐标。
  function recent() {
    try {
      const entries = JSON.parse(sessionStorage.getItem(storageKey) || '[]');
      if (Array.isArray(entries)) return entries;
    } catch {}
    return [];
  }

  function remember(key, item) {
    if (!key) return;
    const entries = recent().filter(entry => entry?.key !== key);
    if (item) entries.unshift({ key, ...item });
    try { sessionStorage.setItem(storageKey, JSON.stringify(entries.slice(0, 8))); } catch {}
  }

  function route(activation, entering) {
    // 部分 WebKit 支持跨页快照，但没有历史条目标识。普通页面只淡入淡出，
    // 同时避开有锚点的跳转，避免浏览器在快照期间重新定位长文。
    if (!window.navigation) {
      if (location.hash || (!entering && anchorLink)) return;
      return { fade: true };
    }
    const other = entering ? activation?.from : activation?.entry;
    if (!other?.url || activation.navigationType === 'reload') return;
    const url = new URL(other.url);
    if (url.origin !== location.origin) return;
    const traversing = activation.navigationType === 'traverse';
    const back = traversing && activation.from.index > activation.entry.index;
    // 回退时也按最初的打开方向判断。入口可以停在 #tools 等位置，目的锚点仍由浏览器定位。
    const detail = entering !== back;
    const source = detail ? url : location;
    const target = detail ? location : url;
    if (target.hash) {
      const photo = home.test(source.pathname) && /\/gallery\/$/.test(target.pathname) &&
        new URLSearchParams(target.hash.slice(1)).get('photo');
      if (!photo) return;
      return { url, back, detail, photo };
    }
    const key = detail ? other.key : navigation.currentEntry?.key;
    const path = target.pathname;
    const saved = key && (entering || traversing) && recent().find(entry => entry?.key === key && entry.path === path);
    return { url, back, traversing, detail, key, path, saved, fromAnchor: !!source.hash };
  }

  // 只有真实共享入口才短暂等待正文。首访、换栏目、换语言和锚点均不阻塞。
  const initial = !reduce.matches && route(window.navigation?.activation, true);
  if (initial?.photo || (initial?.saved && !(initial.traversing && initial.saved.search))) {
    const expect = document.createElement('link');
    expect.rel = 'expect';
    expect.href = '#site-footer';
    expect.setAttribute('blocking', 'render');
    document.head.append(expect);
    const clear = () => {
      clearTimeout(timer);
      observer?.disconnect();
      expect.remove();
    };
    // 回退要等列表里的实际入口。向前打开详情只需要标题和可选的封面节点。
    const observer = initial.detail && !initial.photo ? new MutationObserver(() => {
      const header = document.querySelector('[data-detail]');
      if (header?.querySelector('[data-preview-title]')?.textContent.trim() &&
          (!initial.saved.cover || header.querySelector('[data-preview-cover]'))) clear();
    }) : null;
    observer?.observe(root, { childList: true, subtree: true });
    const timer = setTimeout(clear, 150);
    window.addEventListener('pagereveal', clear, { once: true });
  }

  document.addEventListener('click', event => {
    chosen = undefined;
    anchorLink = false;
    if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest?.('a[href]:not([download])');
    if (link && !link.target && link.origin === location.origin) {
      chosen = link.closest(previews);
      anchorLink = !!link.hash;
      if (anchorLink && root.hasAttribute('data-route-motion')) document.activeViewTransition?.skipTransition();
    }
  }, true);

  function visible(element, clip) {
    if (!element || element.closest('[hidden], [inert], [data-closing]')) return false;
    const rect = element.getBoundingClientRect();
    const bounds = clip?.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0 && rect.bottom > (bounds?.top ?? 0) &&
      rect.top < (bounds?.bottom ?? innerHeight) && rect.right > 0 && rect.left < innerWidth;
  }

  function pairPhoto({ url, detail, photo }) {
    if (!detail) {
      const link = Array.from(document.querySelectorAll('[data-home-photo]')).find(link => link.href === url.href);
      return link?.querySelector('img');
    }
    // 翻页先更新地址，新图未解码时上一张仍在显示，不能把它配给新地址。
    const images = document.querySelectorAll('.photo-dialog[open] :is([data-photo-preview] img, .viewer-preview img, .viewer-slide[aria-hidden="false"] img[data-ready="true"])');
    const image = images[images.length - 1];
    return image?.closest('[data-slide-id]')?.dataset.slideId === photo ? image : undefined;
  }

  function pairItem({ detail, key, path, traversing, saved }, entering) {
    const opening = !entering && !traversing;
    // 搜索弹窗在 pagehide 关闭。回退时不把它错配给页面下方的同名文章。
    if (!opening && (!saved || (saved.search && traversing))) return;
    const candidates = detail ? [] : Array.from(document.querySelectorAll(previews)).filter(card =>
      new URL(card.dataset.previewPath || card.href, location.href).pathname === path);
    const target = detail ? document.querySelector('[data-detail]') :
      opening ? candidates.find(card => card === chosen) : candidates[saved.index];
    const dialog = document.querySelector('dialog[open]');
    const results = target?.closest('#search-dialog[open] #search-results');
    if ((dialog && !results) || !visible(target?.querySelector('[data-preview-title]'), results)) {
      if (opening) remember(key, null);
      return;
    }
    const cover = target.querySelector('[data-preview-cover]');
    const image = cover?.matches('img') ? cover : cover?.querySelector('img');
    // 源图必须已经可见。目标图加载中时，保留旧封面快照，让新图在原位接替。
    const pairedCover = !!((opening || saved.cover) && image && visible(cover) &&
      !cover.hasAttribute('data-image-error') && (image.complete ? image.naturalWidth : entering));
    // 列表、通栏文章和工具详情的圆角不同。用离开时的实际取景衔接到新布局。
    const radius = pairedCover ? getComputedStyle(cover).borderRadius : undefined;
    if (opening) remember(key, { path, index: candidates.indexOf(target), cover: pairedCover, search: !!results, radius });
    else if (!entering && saved.cover) remember(key, { ...saved, radius });
    if (entering && radius && saved.radius) {
      root.style.setProperty('--cover-start', saved.radius);
      root.style.setProperty('--cover-end', radius);
    }
    target.dataset.paired = /\/tools\//.test(path) ? 'tool' : '';
    if (pairedCover) target.dataset.pairedCover = image.complete ? 'ready' : 'pending';
    return target;
  }

  // 快照只在转场的时间预算内保留。解码完成或请求失败时提前交接，慢网下自然退到原有占位。
  function holdCover(item) {
    const image = item.querySelector('img[data-preview-cover], [data-preview-cover] img');
    const events = new AbortController();
    const start = performance.now();
    const releaseCover = () => {
      if (events.signal.aborted) return;
      root.style.setProperty('--cover-wait', Math.round(performance.now() - start) + 'ms');
    };
    const decode = () => image.decode().then(releaseCover, releaseCover);
    if (image.complete) decode();
    else {
      image.addEventListener('load', decode, { once: true, signal: events.signal });
      image.addEventListener('error', releaseCover, { once: true, signal: events.signal });
    }
    return () => {
      events.abort();
      root.style.removeProperty('--cover-wait');
    };
  }

  function pair(transition, activation, entering) {
    release?.();
    if (!transition) return;
    // 快速回退、普通锚点及减少动效都会跳过快照，此时 ready 会被拒绝。
    void transition.ready.catch(() => {});
    const info = route(activation, entering);
    if (reduce.matches || !info || root.hasAttribute('data-theme-changing')) return transition.skipTransition();
    const photo = info.photo && pairPhoto(info);
    if (info.photo && !visible(photo)) return transition.skipTransition();
    if (photo) photo.dataset.pairedPhoto = '';
    const item = photo || info.fade ? null : pairItem(info, entering);
    if (info.fromAnchor && !item) return transition.skipTransition();
    const clearCover = entering && item?.dataset.pairedCover === 'pending' ? holdCover(item) : null;
    if (entering) {
      delete root.dataset.intro;
      const fade = info.fade || info.back || location.pathname.startsWith('/en/') !== info.url.pathname.startsWith('/en/');
      root.dataset.routeMotion = photo ? 'photo' : item ? (info.back ? 'return' : 'detail') :
        fade ? 'fade' : 'section';
    }
    const skip = () => transition.skipTransition();
    const clear = () => {
      if (release !== clear) return;
      release = undefined;
      reduce.removeEventListener('change', skip);
      clearCover?.();
      delete root.dataset.routeMotion;
      if (photo) delete photo.dataset.pairedPhoto;
      if (item) {
        root.style.removeProperty('--cover-start');
        root.style.removeProperty('--cover-end');
        delete item.dataset.paired;
        delete item.dataset.pairedCover;
      }
    };
    release = clear;
    reduce.addEventListener('change', skip, { once: true });
    transition.finished.then(clear, clear);
  }

  window.addEventListener('pageswap', event => pair(event.viewTransition, event.activation, false));
  window.addEventListener('pagereveal', event => {
    anchorLink = false;
    pair(event.viewTransition, window.navigation?.activation, true);
  });
})();
