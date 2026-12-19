'use client';
import { useState } from 'react';
import { initials } from '@/lib/utils';

/** Photo with an initials fallback (replaces the inline onerror handlers). */
export default function Avatar({
  src, name, className, fallbackClassName,
}: { src?: string; name: string; className: string; fallbackClassName: string }) {
  const [failed, setFailed] = useState(false);
  if (src && !failed) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={name} className={className} onError={() => setFailed(true)} crossOrigin="anonymous" />;
  }
  return <div className={fallbackClassName}>{initials(name)}</div>;
}
