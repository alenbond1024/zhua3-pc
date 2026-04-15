import { Image } from 'antd';
import type { CSSProperties } from 'react';

export interface PreviewableImageProps {
  src?: string | null;
  alt?: string;
  width?: number;
  height?: number;
  style?: CSSProperties;
  fallback?: string;
}

/**
 * 列表/详情缩略图，点击使用 antd Image 遮罩预览（与 contracts/admin-ui-image-preview 一致）。
 */
export function PreviewableImage({
  src,
  alt = '',
  width = 48,
  height = 48,
  style,
  fallback,
}: PreviewableImageProps) {
  const s = src != null && String(src).trim() !== '' ? String(src).trim() : '';
  if (!s) {
    return <span style={{ color: 'rgba(0,0,0,0.35)' }}>{fallback ?? '—'}</span>;
  }
  return (
    <Image
      src={s}
      alt={alt}
      width={width}
      height={height}
      style={{ objectFit: 'cover', borderRadius: 4, ...style }}
      preview={{ mask: '预览' }}
    />
  );
}
