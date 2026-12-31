export interface PhotoSource {
  type: string;
  url: string;
}

export interface PhotoVariant {
  sources: PhotoSource[];
  src: string;
  pixelWidth: number;
}

export interface PhotoSizes {
  '4k': PhotoVariant;
  '2k': PhotoVariant;
}

export const PHOTO_CATEGORIES = ['portrait', 'landscape', 'street', 'night', 'game', 'other'] as const;
export type PhotoCategory = (typeof PHOTO_CATEGORIES)[number];

export interface ShootingInfo {
  camera?: string;
  lens?: string;
  focalLengthMm?: number;
  aperture?: number;
  /** 秒数，如 1/250 或 2.5 */
  shutter?: string;
  iso?: number;
  /** 当地拍摄日期 YYYY-MM-DD */
  takenAt?: string;
}

export interface PhotoDetails {
  categories?: PhotoCategory[];
  shooting?: ShootingInfo;
}

export interface Photo extends PhotoDetails {
  id: string;
  title: string;
  width: number;
  height: number;
  sortOrder: number;
  sizes: PhotoSizes;
}
