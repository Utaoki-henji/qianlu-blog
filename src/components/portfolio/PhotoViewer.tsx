import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Info, X } from 'lucide-react';
import type { Lang } from '../../i18n/ui';
import type { Photo } from '../../lib/photoTypes';
import { shootingRows, type GalleryLabels } from '../../lib/photos';
import { Button } from './ui/button';
import { useMotionTier } from './hooks/use-motion-tier';
import { keepPreview, movePhoto, stopPhotoMotion } from './lib/photo-motion';
import PhotoSlide, { usePhotoSwipe, type SlideMove } from './PhotoSlide';

interface Props {
  photo: Photo;
  index: number;
  count: number;
  lang: Lang;
  labels: GalleryLabels;
  opener: HTMLButtonElement | null;
  onStep: (delta: number) => void;
  onClose: () => void;
}

export default function PhotoViewer({ photo, index, count, lang, labels: t, opener, onStep, onClose }: Props) {
  // Active photos are selected client-side after the gallery island is mounted.
  const dialog = document.getElementById('photo-dialog') as HTMLDialogElement;
  const closeButton = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const preview = useRef<HTMLDivElement>(null);
  const closing = useRef(false);
  const [move, setMove] = useState<SlideMove>({ direction: 0, speed: 0 });
  const [thumbnail, setThumbnail] = useState<Photo | null>(null);
  const [displayed, setDisplayed] = useState<Photo | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const fullMotion = useMotionTier() === 'full';
  // 首张大图尚未就绪时，保留缩略图所属的整张幻灯片，包括标题、参数和替代文本。
  const visible = displayed ?? thumbnail ?? photo;
  const waiting = visible.id !== photo.id;
  const frames = waiting ? [visible, photo] : [photo];
  const rows = shootingRows(visible.shooting, lang, t.shooting);
  const counter = count === 1 ? t.modalSingle
    : t.modalDesc.replace('{current}', String(index + 1)).replace('{total}', String(count));

  useLayoutEffect(() => {
    const content = panel.current!;
    if (preview.current) {
      keepPreview(preview.current, opener);
      if (preview.current.hasChildNodes()) setThumbnail(photo);
    }
    dialog.removeAttribute('data-closing');
    dialog.setAttribute('aria-describedby', 'photo-counter');
    if (dialog.open) {
      dialog.dispatchEvent(new Event('photo-ready'));
      closeButton.current?.focus({ preventScroll: true });
    } else {
      dialog.showModal();
      movePhoto(content, opener ? photo.id : null, true);
    }
    return () => {
      stopPhotoMotion(content);
      dialog.close();
      dialog.removeAttribute('aria-describedby');
      dialog.removeAttribute('data-closing');
      const target = opener?.isConnected && !opener.inert ? opener : document.querySelector<HTMLElement>('.gallery-page h1');
      target?.focus({ preventScroll: true });
    };
  }, []);

  useLayoutEffect(() => {
    // 切换到没有拍摄参数的照片时，不能让键盘焦点落在弹窗外。
    if (!rows.length) setDetailsOpen(false);
    dialog.setAttribute('aria-label', t.modalTitle.replace('{title}', visible.title));
    if (dialog.open && (!dialog.contains(document.activeElement) || document.activeElement === dialog)) {
      closeButton.current?.focus({ preventScroll: true });
    }
  }, [visible.id, count]);

  function close() {
    if (closing.current) return;
    closing.current = true;
    const visibleId = displayed || preview.current?.firstChild ? visible.id : null;
    movePhoto(panel.current!, visibleId, false, onClose);
    // 先读取正在播放的入场帧，再固定工具栏退场后的透明度。
    if (dialog.open) {
      dialog.setAttribute('data-closing', '');
      panel.current!.inert = true;
    }
  }

  function step(delta: number, speed = 0) {
    if (count < 2 || closing.current) return;
    setMove({ direction: delta, speed });
    onStep(delta);
  }

  const swipe = usePhotoSwipe(fullMotion, count > 1 ? step : undefined);

  const show = useCallback((frame: Photo) => {
    if (!closing.current) setDisplayed(frame);
  }, []);

  useLayoutEffect(() => {
    dialog.oncancel = event => { event.preventDefault(); close(); };
    dialog.onclick = event => { if (event.target === dialog) close(); };
    // WebKit 点击工具栏后可能将焦点交回 dialog 本身，方向键不会经过内部面板。
    dialog.onkeydown = event => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        step(event.key === 'ArrowLeft' ? -1 : 1);
      }
    };
    return () => { dialog.oncancel = dialog.onclick = dialog.onkeydown = null; };
  });

  return createPortal(
    <div ref={panel} data-slot="dialog-content" className="photo-viewer rounded-card isolate">
      <div aria-hidden="true" className="absolute inset-0 -z-10 rounded-card border-hairline shadow-e4 bg-cream" />
      <header className="flex min-w-0 items-center justify-between gap-3 ps-2">
        <span key={visible.id} className="viewer-title min-w-0 truncate font-semibold" title={visible.title}>{visible.title}</span>
        <button ref={closeButton} data-slot="dialog-close" type="button" aria-label={t.close} onClick={close}
          className="viewer-close grid size-11 shrink-0 place-items-center rounded-full text-ink-soft transition-colors hover:bg-ink/5 hover:text-ink">
          <X className="size-5" aria-hidden="true" />
        </button>
      </header>
      <div className="viewer-image rounded-card bg-ink/5 overflow-hidden" aria-busy={!displayed || waiting}>
        <div className="absolute inset-0" {...swipe.handlers}>
          <AnimatePresence initial={false} custom={move}>
            {frames.map(frame => (
              <PhotoSlide key={frame.id} photo={frame} move={move} drag={swipe.drag}
                alt={t.alt.replace('{title}', frame.title)} error={t.loadFailed}
                previewNotice={lang === 'zh' ? '大图加载失败，已保留预览。' : 'Full image unavailable. Showing the preview.'}
                previewRef={!displayed && frame.id === visible.id ? preview : undefined}
                current={frame.id === photo.id} visible={frame.id === visible.id} onReady={show}
                motionEnabled={fullMotion} />
            ))}
          </AnimatePresence>
        </div>
        {rows.length > 0 && (
          <div id="photo-details" tabIndex={0} role="region" aria-label={t.shootingTitle}
            inert={!detailsOpen} aria-hidden={!detailsOpen} className="viewer-details rounded-card">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              {rows.map(([name, value]) => (
                <div key={name}>
                  <dt className="text-xs text-muted">{name}</dt>
                  <dd className="mt-0.5 font-medium">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </div>
      <footer className="min-w-0">
        <div className="flex min-h-11 items-center gap-1.5 ps-2">
          <span id="photo-counter" className="sr-only" aria-live="polite">{counter}</span>
          <span aria-hidden="true" className="viewer-position me-auto shrink-0 text-sm font-medium text-ink-soft tabular-nums">
            <span key={photo.id} data-step={move.direction}>{index + 1}</span> / {count}
          </span>
          {rows.length > 0 && (
            <Button type="button" variant={detailsOpen ? 'secondary' : 'ghost'}
              className="h-11 min-w-11 px-2" aria-label={t.shootingTitle}
              aria-controls="photo-details" aria-expanded={detailsOpen}
              onClick={() => {
                if (!closing.current) setDetailsOpen(open => !open);
              }}>
              <Info aria-hidden="true" /><span className="hidden sm:inline">{t.shootingTitle}</span>
            </Button>
          )}
          {count > 1 && (
            <>
              <Button type="button" variant="outline" size="icon" className="size-11" onClick={() => step(-1)} aria-label={t.prev}>
                <ChevronLeft aria-hidden="true" />
              </Button>
              <Button type="button" variant="outline" size="icon" className="size-11" onClick={() => step(1)} aria-label={t.next}>
                <ChevronRight aria-hidden="true" />
              </Button>
            </>
          )}
        </div>
      </footer>
    </div>,
    dialog
  );
}
