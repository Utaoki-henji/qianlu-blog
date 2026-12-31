import { useState } from 'react';
import { Aperture, Frame, Palette, Sun } from 'lucide-react';

import PhotoPicture from './PhotoPicture';
import AnimatedNumber from './animated-number';
import { Card, CardContent } from './ui/card';
import { Skeleton } from './ui/skeleton';
import { useImageLoaded } from './hooks/use-image-loaded';
import { duration, motionSeconds } from './lib/motion';
import type { Photo } from '../../lib/photoTypes';
import type { Lang } from '../../i18n/ui';
import { JOURNEY_STAGES, type JourneyStage } from '../../data/journey';

const STAGE_ICONS: Record<JourneyStage['id'], typeof Aperture> = {
  gear: Aperture,
  composition: Frame,
  light: Sun,
  style: Palette,
};

/** 阶段配图 + 骨架屏：加载前按 4/3 脉冲占位，加载后 淡入（与 GalleryCard 同一模式） */
function StagePhoto({ photo, alt }: { photo: Photo; alt: string }) {
  const [failed, setFailed] = useState(false);
  const onError = () => setFailed(true);
  const { ref, loaded, onLoad } = useImageLoaded(onError);
  if (failed) return null;

  return (
    <div className="bg-ink/5 relative aspect-[4/3] w-full overflow-hidden">
      {!loaded && <Skeleton className="absolute inset-0 rounded-none" />}
      <span data-slot="photo-fade" data-journey-photo="" className="absolute inset-0 block" data-ready={loaded}>
        <PhotoPicture
          variant={photo.sizes['2k']}
          loading="lazy"
          decoding="async"
          alt={alt}
          ref={ref}
          onLoad={onLoad}
          onError={onError}
          className="h-full w-full object-cover"
        />
      </span>
    </div>
  );
}

export default function Journey({ lang, photos }: { lang: Lang; photos: Photo[] }) {
  return (
    <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
      {JOURNEY_STAGES.map((stage) => {
        const Icon = STAGE_ICONS[stage.id];
        // 阶段配图：作品集中的内容图，仅展示在卡片内部，不作背景
        const photo = photos.find((item) => item.id === stage.photoId);

        return (
          <div data-enter-card="" key={stage.id}>
            <Card className="bg-surface-muted h-full overflow-hidden shadow-none">
              {photo && <StagePhoto photo={photo} alt={stage.text[lang].photoAlt} />}
              {/* 顶距与侧距/底距同为 p-6，四边 padding 一致 */}
              <CardContent className="pt-6">
                <div className="mb-4 flex items-center justify-between">
                  <div data-journey-art={stage.id} className="bg-pine/10 rounded-full p-3">
                    <Icon className="text-pine size-6" />
                  </div>
                  <span aria-hidden="true" className="text-clay/25 text-3xl font-bold">
                    {/* 展示型计数：进视口后 00→序号，减速停住 */}
                    <AnimatedNumber
                      value={stage.order}
                      duration={motionSeconds(duration.image)}
                      format={(n) => String(Math.round(n)).padStart(2, '0')}
                    />
                  </span>
                </div>
                <h3 className="text-ink mb-2 text-xl font-semibold">{stage.text[lang].title}</h3>
                <p className="text-ink/70 text-sm leading-relaxed">
                  {stage.text[lang].description}
                </p>
              </CardContent>
            </Card>
          </div>
        );
      })}
    </div>
  );
}
