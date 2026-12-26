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

export interface Photo {
  id: string;
  title: string;
  width: number;
  height: number;
  sortOrder: number;
  sizes: PhotoSizes;
}
