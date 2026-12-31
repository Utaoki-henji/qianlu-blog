import { useIsPresent } from 'framer-motion';
import { observePlaceholder } from '../../lib/placeholder';
import PhotoPicture from './PhotoPicture';
import { useImageLoaded } from './hooks/use-image-loaded';
import type { Photo } from '../../lib/photoTypes';

interface GalleryCardProps {
  photo: Photo;
  label: string;
  alt: string;
  onOpen: (button: HTMLButtonElement) => void;
  /** 图片加载失败时回调，由父级把该卡片移出网格 */
  onError: () => void;
}

export default function GalleryCard({ photo, label, alt, onOpen, onError }: GalleryCardProps) {
  const present = useIsPresent();
  const { ref, loaded, onLoad } = useImageLoaded(onError);

  const variant = photo.sizes['2k'];
  const height =
    photo.width > 0 && photo.height > 0
      ? Math.round((variant.pixelWidth * photo.height) / photo.width)
      : undefined;

  // 参数校验：元数据缺宽高（或非法）时按 4/5 竖幅回退，保证占位高度有效、不产生 NaN
  const aspectRatio =
    photo.width !== null && photo.height !== null && photo.width > 0 && photo.height > 0
      ? `${photo.width} / ${photo.height}`
      : '4 / 5';

  return (
    <button
      type="button"
      inert={!present}
      onClick={event => onOpen(event.currentTarget)}
      className="card-lift rounded-card border-hairline bg-cream focus-visible:ring-ring focus-visible:ring-offset-cream mb-6 block w-full cursor-pointer break-inside-avoid overflow-hidden border focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none sm:mb-8"
      aria-label={label}
    >
      <span data-slot="photo-frame" className="relative block w-full" style={{ aspectRatio }}>
        {/* 加载完成前按真实宽高比显示骨架，避免空白等待与布局抖动；button 内只允许 phrasing 内容，故用 span 而非 Skeleton(div) */}
        {!loaded ? (
          <span
            ref={observePlaceholder}
            data-slot="skeleton"
            aria-hidden="true"
            className="bg-ink/10 absolute inset-0 animate-pulse rounded-none"
          />
        ) : null}
        <span data-slot="photo-fade" className="absolute inset-0 block" data-ready={loaded}>
          <PhotoPicture
            variant={variant}
            alt={alt}
            width={variant.pixelWidth}
            height={height}
            loading="lazy"
            decoding="async"
            ref={ref}
            onLoad={onLoad}
            className="h-full w-full object-cover"
            onError={onError}
          />
        </span>
      </span>
    </button>
  );
}
