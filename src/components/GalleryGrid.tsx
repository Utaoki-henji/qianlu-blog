import { useCallback, useEffect, useState } from 'react';

export interface PhotoVariant {
  avif: string;
  webp: string;
  pixelWidth: number;
  bytes: { avif: number; webp: number };
}

export interface Photo {
  id: string;
  title: string;
  width: number | null;
  height: number | null;
  sizes: { '4k': PhotoVariant; '2k': PhotoVariant };
}

interface Labels {
  cardAria: string;
  modalTitle: string;
  modalDesc: string;
  prev: string;
  next: string;
  close: string;
  alt: string;
}

interface Props {
  photos: Photo[];
  labels: Labels;
}

function format(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(vars[key] ?? ''));
}

export default function GalleryGrid({ photos, labels }: Props) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [failedIds, setFailedIds] = useState<string[]>([]);

  const visiblePhotos = photos.filter((photo) => !failedIds.includes(photo.id));
  const activePhoto = activeIndex !== null ? visiblePhotos[activeIndex] : undefined;

  const close = useCallback(() => setActiveIndex(null), []);
  const step = useCallback(
    (delta: number) =>
      setActiveIndex((current) => {
        if (current === null || visiblePhotos.length === 0) return current;
        return (current + delta + visiblePhotos.length) % visiblePhotos.length;
      }),
    [visiblePhotos.length]
  );

  useEffect(() => {
    if (!activePhoto) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
      else if (event.key === 'ArrowLeft') step(-1);
      else if (event.key === 'ArrowRight') step(1);
    };
    window.addEventListener('keydown', onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [activePhoto, close, step]);

  return (
    <>
      <div className="columns-1 gap-4 sm:columns-2 lg:columns-3 xl:columns-4">
        {visiblePhotos.map((photo, index) => (
          <button
            key={photo.id}
            type="button"
            onClick={() => setActiveIndex(index)}
            aria-label={format(labels.cardAria, { title: photo.title })}
            className="group relative mb-4 block w-full cursor-zoom-in break-inside-avoid overflow-hidden rounded-xl border border-line bg-surface-muted text-left shadow-[var(--shadow-card)]"
          >
            <picture>
              <source type="image/avif" srcSet={photo.sizes['2k'].avif} />
              <source type="image/webp" srcSet={photo.sizes['2k'].webp} />
              <img
                src={photo.sizes['2k'].webp}
                alt={format(labels.alt, { title: photo.title })}
                width={photo.sizes['2k'].pixelWidth}
                height={
                  photo.width && photo.height
                    ? Math.round((photo.sizes['2k'].pixelWidth * photo.height) / photo.width)
                    : undefined
                }
                loading="lazy"
                decoding="async"
                onError={() =>
                  setFailedIds((current) => (current.includes(photo.id) ? current : [...current, photo.id]))
                }
                className="block h-auto w-full transition duration-500 group-hover:scale-[1.03]"
              />
            </picture>
            <span className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-black/55 to-transparent p-3 text-xs font-medium text-white opacity-0 transition group-hover:opacity-100">
              <span># {photo.title}</span>
              <span aria-hidden="true">↗</span>
            </span>
          </button>
        ))}
      </div>

      {activePhoto && activeIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={format(labels.modalTitle, { title: activePhoto.title })}
          className="fixed inset-0 z-50 flex flex-col bg-black/88 p-4 backdrop-blur-sm sm:p-6"
          onClick={close}
        >
          <div className="flex items-center justify-between gap-4 text-white">
            <div>
              <p className="text-sm font-semibold"># {activePhoto.title}</p>
              <p className="mt-0.5 text-xs text-white/65">
                {format(labels.modalDesc, { current: activeIndex + 1, total: visiblePhotos.length })}
              </p>
            </div>
            <button
              type="button"
              onClick={close}
              aria-label={labels.close}
              className="grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
              </svg>
            </button>
          </div>

          <div className="relative flex min-h-0 flex-1 items-center justify-center py-4" onClick={(event) => event.stopPropagation()}>
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label={labels.prev}
              className="absolute left-0 z-10 grid h-11 w-11 place-items-center rounded-full bg-black/45 text-white transition hover:bg-black/70"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>

            <picture key={activePhoto.id}>
              <source type="image/avif" srcSet={activePhoto.sizes['4k'].avif} />
              <source type="image/webp" srcSet={activePhoto.sizes['4k'].webp} />
              <img
                src={activePhoto.sizes['4k'].webp}
                alt={format(labels.alt, { title: activePhoto.title })}
                className="max-h-[78vh] max-w-[88vw] rounded-lg object-contain shadow-2xl"
              />
            </picture>

            <button
              type="button"
              onClick={() => step(1)}
              aria-label={labels.next}
              className="absolute right-0 z-10 grid h-11 w-11 place-items-center rounded-full bg-black/45 text-white transition hover:bg-black/70"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M9 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </>
  );
}
