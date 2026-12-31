import type { ui, Lang } from '../i18n/ui';
import { formatDate } from './format.ts';
import {
  PHOTO_CATEGORIES, type Photo, type PhotoCategory, type PhotoDetails, type PhotoVariant, type ShootingInfo
} from './photoTypes.ts';

const text = (value: unknown) => typeof value === 'string' ? value.trim() || undefined : undefined;
const positive = (value: unknown) =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : undefined;

function shutter(value: unknown) {
  const seconds = text(value);
  if (!seconds) return undefined;
  if (/^[1-9]\d*\/[1-9]\d*$/.test(seconds)) return seconds;
  return /^\d+(?:\.\d+)?$/.test(seconds) && positive(Number(seconds)) ? seconds : undefined;
}

function date(value: unknown) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const day = new Date(value);
  return Number.isFinite(day.valueOf()) && day.toISOString().startsWith(value) ? value : undefined;
}

function categories(values: unknown): PhotoCategory[] {
  if (!Array.isArray(values)) return [];
  return [...new Set(values.filter((key): key is PhotoCategory => PHOTO_CATEGORIES.includes(key)))];
}

function imageUrl(value: unknown): string | undefined {
  const url = text(value);
  if (!url) return;
  try {
    const { protocol } = new URL(url, 'https://example.invalid/');
    if (protocol === 'http:' || protocol === 'https:') return url;
  } catch {
    // 忽略损坏的图片地址，避免影响整页的分享封面和结构化数据。
  }
}

function variant(value: PhotoVariant | undefined, width: number): PhotoVariant | undefined {
  const src = imageUrl(value?.src);
  if (!value || !src) return;
  const sources = Array.isArray(value.sources) ? value.sources.flatMap(source => {
    const type = text(source?.type);
    const url = imageUrl(source?.url);
    return type && url ? [{ type, url }] : [];
  }) : [];
  return { src, sources, pixelWidth: positive(value.pixelWidth) ?? width };
}

/** 后台与补充表逐字段合并。显式选择可公开的字段，原始 EXIF、定位等不传到客户端。 */
export function preparePhoto(photo: Photo | null, local?: PhotoDetails): Photo | undefined {
  if (!photo || typeof photo.id !== 'string' || !photo.id.trim()) return;
  const id = photo.id;
  const width = positive(photo.width) ?? 0;
  const height = positive(photo.height) ?? 0;
  const preview = variant(photo.sizes?.['2k'], width);
  if (!preview) return;
  const result: Photo = {
    id, title: text(photo.title) ?? id, width, height,
    sortOrder: Number.isFinite(photo.sortOrder) ? photo.sortOrder : 0,
    sizes: { '2k': preview, '4k': variant(photo.sizes['4k'], width) ?? preview }
  };
  const remote = categories(photo.categories);
  const selected = remote.length ? remote : categories(local?.categories);
  if (selected.length) result.categories = selected;

  const fields = { camera: text, lens: text, focalLengthMm: positive, aperture: positive,
    shutter, iso: (v: unknown) => Number.isInteger(v) ? positive(v) : undefined, takenAt: date };
  const shooting: ShootingInfo = {};
  for (const key of Object.keys(fields) as (keyof ShootingInfo)[]) {
    const parse = fields[key];
    const value = parse(photo.shooting?.[key]) ?? parse(local?.shooting?.[key]);
    if (value !== undefined) Object.assign(shooting, { [key]: value });
  }
  if (Object.keys(shooting).length) result.shooting = shooting;
  return result;
}

export function photoFilters(photos: Photo[]): [PhotoCategory, number][] {
  const counts = new Map<PhotoCategory, number>();
  for (const photo of photos) {
    for (const key of photo.categories ?? []) counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return PHOTO_CATEGORIES.flatMap(key => counts.has(key) ? [[key, counts.get(key)!]] : []);
}

export function filterPhotos(photos: Photo[], category: PhotoCategory | 'all'): Photo[] {
  return category === 'all' ? photos : photos.filter(photo => photo.categories?.includes(category));
}

export type GalleryLabels = (typeof ui)[Lang]['gallery'];

export function photoCountLead(labels: GalleryLabels, count: number): string {
  return count === 1 && 'singleLead' in labels ? labels.singleLead : labels.countLead;
}

export function shootingRows(
  info: ShootingInfo | undefined, lang: Lang, names: GalleryLabels['shooting']
): [string, string][] {
  if (!info) return [];
  const rows: [string, string][] = [];
  if (info.camera) rows.push([names.camera, info.camera]);
  if (info.lens) rows.push([names.lens, info.lens]);
  if (info.focalLengthMm) rows.push([names.focalLengthMm, info.focalLengthMm + ' mm']);
  if (info.aperture) rows.push([names.aperture, 'f/' + info.aperture]);
  if (info.shutter) rows.push([names.shutter, info.shutter + ' s']);
  if (info.iso) rows.push([names.iso, 'ISO ' + info.iso]);
  if (info.takenAt) rows.push([names.takenAt, formatDate(new Date(info.takenAt), lang)]);
  return rows;
}
