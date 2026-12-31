import { playFrames, stopPanel } from '../../../lib/panel';
import { duration } from './motion';

/** 保留已经可见的像素，新的 picture 成功解码后由 React 移除整个临时层。 */
export function keepPreview(layer: HTMLElement, opener: HTMLElement | null) {
  const preview = layer.closest('dialog')?.querySelector('[data-photo-preview] picture');
  if (preview) {
    layer.append(preview);
    return;
  }
  // 网格原图必须留在原位供退场定位。只复制一次低分辨率画面，不读取像素或重新请求。
  const image = opener?.querySelector('img');
  if (!image?.complete || !image.naturalWidth || !image.naturalHeight) return;
  const ratio = Math.min(1, 1024 / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));
  const context = canvas.getContext('2d');
  if (!context) return;
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  canvas.className = 'viewer-layer';
  canvas.setAttribute('aria-hidden', 'true');
  layer.append(canvas);
  return canvas;
}

// object-fit: contain 的实际像素范围和缩略图的 cover 裁切不同。
// 以照片为中心做等比缩放，用裁切还原缩略图的取景范围。
function thumbnailPose(frame: HTMLElement, source: string | HTMLElement) {
  const thumbnail = typeof source === 'string' ? document.querySelector<HTMLElement>(
    '[data-photo-id="' + CSS.escape(source) + '"] [data-slot="photo-frame"]'
  ) : source;
  const image = thumbnail?.querySelector('img');
  if (!thumbnail || !image?.naturalWidth || thumbnail.closest('[inert]')) return;
  const thumb = thumbnail.getBoundingClientRect();
  if (!thumb.width || !thumb.height || thumb.bottom <= 0 || thumb.top >= innerHeight ||
      thumb.right <= 0 || thumb.left >= innerWidth) return;
  const box = frame.getBoundingClientRect();
  if (!box.width || !box.height) return;
  const fit = Math.min(box.width / image.naturalWidth, box.height / image.naturalHeight);
  // 悬停时原图会在裁切框内放大。起始像素以实际图层为准，裁切仍以外框为准。
  const pixels = image.getBoundingClientRect();
  const scale = Math.max(pixels.width / image.naturalWidth, pixels.height / image.naturalHeight) / fit;
  if (!scale) return;
  const x = thumb.left - box.left + (thumb.width - box.width) / 2;
  const y = thumb.top - box.top + (thumb.height - box.height) / 2;
  const insetX = Math.max(0, (box.width - thumb.width / scale) / 2);
  const insetY = Math.max(0, (box.height - thumb.height / scale) / 2);
  const edge = thumbnail.closest('button, [data-screenshot]') ?? thumbnail;
  const radius = parseFloat(getComputedStyle(edge).borderTopLeftRadius) || 0;
  return {
    thumbnail,
    pose: {
      opacity: 1,
      transform: 'translate(' + x + 'px,' + y + 'px) scale(' + scale + ')',
      clipPath: 'inset(' + insetY + 'px ' + insetX + 'px round ' + radius / scale + 'px)',
    },
  };
}

const releaseSource = new WeakMap<HTMLElement, () => void>();

export function stopPhotoMotion(panel: HTMLElement) {
  releaseSource.get(panel)?.();
  for (const child of panel.children) stopPanel(child as HTMLElement);
  panel.removeAttribute('data-moving');
}

export function movePhoto(panel: HTMLElement, source: string | HTMLElement | null, open: boolean, done?: () => void) {
  const frame = panel.querySelector<HTMLElement>('.viewer-image, [data-zoom-frame]')!;
  const interrupted = panel.hasAttribute('data-moving');
  const style = getComputedStyle(frame);
  const current = { opacity: style.opacity, transform: style.transform, clipPath: style.clipPath };
  const rest = { opacity: 1, transform: 'none', clipPath: 'inset(0px round ' + style.borderRadius + ')' };
  stopPanel(frame);
  releaseSource.get(panel)?.();
  const target = source ? thumbnailPose(frame, source) : undefined;
  const away = target?.pose ?? { opacity: 0, transform: 'scale(.985)', clipPath: rest.clipPath };
  const ms = open ? (target ? duration.travel : duration.base) : (target ? duration.base : duration.exit);
  // 同一张图只显示一个副本。旋转设备后旧坐标失效，直接提交最终布局。
  const finish = () => {
    stopPhotoMotion(panel);
    done?.();
  };
  if (target) {
    target.thumbnail.dataset.photoSource = '';
    window.addEventListener('resize', finish, { once: true });
    releaseSource.set(panel, () => {
      window.removeEventListener('resize', finish);
      delete target.thumbnail.dataset.photoSource;
      releaseSource.delete(panel);
    });
  }
  panel.setAttribute('data-moving', '');
  for (const control of panel.children) {
    if (control === frame) continue;
    // 工具栏和关闭按钮从首帧即可命中。只让外框稍晚于照片显现。
    const opacity = interrupted ? getComputedStyle(control).opacity : Number(!open);
    const frames: Keyframe[] = open && target && !interrupted
      ? [{ opacity: 0 }, { opacity: 0, offset: .23 }, { opacity: 1 }]
      : [{ opacity }, { opacity: Number(open) }];
    playFrames(control as HTMLElement, frames,
      open ? duration.base : duration.exit, 'ui');
  }
  playFrames(frame, [interrupted ? current : (open ? away : rest), open ? rest : away],
    ms, open ? 'enter' : 'swap', finish);
}
