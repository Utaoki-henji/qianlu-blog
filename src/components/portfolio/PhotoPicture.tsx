import type { ComponentPropsWithRef } from 'react';
import type { PhotoVariant } from '../../lib/photoTypes';

interface Props extends ComponentPropsWithRef<'img'> {
  variant: PhotoVariant;
  alt: string;
}

/** 只渲染博客后台给出的格式与顺序。缩略图和灯箱各自选择原有尺寸。 */
export default function PhotoPicture({ variant, alt, ...props }: Props) {
  return (
    <picture>
      {variant.sources.map((source) => (
        <source key={source.type + '-' + source.url} type={source.type} srcSet={source.url} />
      ))}
      <img src={variant.src} alt={alt} {...props} />
    </picture>
  );
}
