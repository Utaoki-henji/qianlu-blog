import type { Lang } from '../i18n/ui';

export interface JourneyStage {
  id: 'gear' | 'composition' | 'light' | 'style';
  order: number;
  photoId: string;
  text: Record<Lang, { title: string; description: string; photoAlt: string }>;
}

export const JOURNEY_STAGES: readonly JourneyStage[] = [
  {
    id: 'gear',
    order: 1,
    photoId: 'photo-09',
    text: {
      zh: {
        title: '设备',
        description: '从手机随手拍，到摸清相机里每一项参数。先熟悉手里的工具，再谈怎么创作。',
        photoAlt: '冷蓝调咖啡店里低头操作平板核对参数，身后是美人鱼墙绘'
      },
      en: {
        title: 'Gear',
        description:
          'From casual phone snaps to mastering every setting in the camera. Get to know your tools first, then talk about creating.',
        photoAlt:
          'Checking settings on a tablet in a cool-blue café, with a mermaid mural on the wall behind'
      }
    }
  },
  {
    id: 'composition',
    order: 2,
    photoId: 'photo-10',
    text: {
      zh: {
        title: '构图',
        description: '学会取舍比学会堆砌更重要。把画面里的杂音一点点拿掉，主体自己就站住了。',
        photoAlt: '仰拍粉紫色居民楼的一角与蓝天里的一朵云，大面积留白'
      },
      en: {
        title: 'Composition',
        description:
          'Learning what to leave out matters more than piling things in. Strip away the noise and the subject stands on its own.',
        photoAlt:
          'A low-angle corner of a pink-purple apartment block against blue sky with a single cloud, generous negative space'
      }
    }
  },
  {
    id: 'light',
    order: 3,
    photoId: 'photo-20',
    text: {
      zh: {
        title: '光影',
        description: '开始追着光走。清晨、黄昏、深夜的街灯，同一处场景在不同光线下判若两地。',
        photoAlt: '夜幕下的满月低悬在陆家嘴楼群前，江面映着成片红色灯火'
      },
      en: {
        title: 'Light',
        description:
          'Chasing the light. Dawn, dusk, midnight streetlamps — the same scene becomes a different place under different light.',
        photoAlt:
          'A full moon hanging low over the Lujiazui skyline at night, red lights reflected across the river'
      }
    }
  },
  {
    id: 'style',
    order: 4,
    photoId: 'photo-04',
    text: {
      zh: {
        title: '风格',
        description: '不再照搬别人的调色，慢慢能一眼认出自己的片子——这大概是风格开始的信号。',
        photoAlt: '夜色草场上的白色帐篷与暖色串灯，烟雾在压暗的天空下翻涌'
      },
      en: {
        title: 'Style',
        description:
          "No longer copying other people's grading — slowly recognizing my own shots at a glance. That's probably where style begins.",
        photoAlt: 'A white tent with warm string lights on a nighttime meadow, smoke rolling under a darkened sky'
      }
    }
  }
] as const;
