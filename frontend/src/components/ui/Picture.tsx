import { PICTURES, type PictureName } from '@/lib/pictures';

type PictureProps = {
  name: PictureName;
  /** How wide the picture is shown, as an HTML `sizes` value. */
  sizes: string;
  className?: string;
  /** For the first picture on the page. Everything else loads lazily. */
  priority?: boolean;
};

export function Picture({ name, sizes, className = '', priority = false }: PictureProps) {
  const { file, width, height, alt } = PICTURES[name];
  const base = `/images/optimized/${file}`;

  return (
    <img
      src={`${base}.jpg`}
      srcSet={`${base}-small.jpg 960w, ${base}.jpg ${width}w`}
      sizes={sizes}
      width={width}
      height={height}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      decoding="async"
      className={`size-full object-cover ${className}`}
    />
  );
}
