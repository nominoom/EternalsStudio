'use client';

import React from 'react';

export function isVideoMediaUrl(url?: string | null): boolean {
  if (!url) return false;
  const lower = url.toLowerCase().trim();
  if (lower.startsWith('data:video/')) return true;
  const clean = lower.split('?')[0].split('#')[0];
  return (
    clean.endsWith('.mp4') ||
    clean.endsWith('.webm') ||
    clean.endsWith('.mov') ||
    clean.endsWith('.m4v') ||
    clean.endsWith('.ogg')
  );
}

export function isAnimatedMediaUrl(url?: string | null): boolean {
  if (!url) return false;
  if (isVideoMediaUrl(url)) return true;
  const lower = url.toLowerCase().trim();
  if (lower.startsWith('data:image/gif') || lower.startsWith('data:image/webp')) return true;
  const clean = lower.split('?')[0].split('#')[0];
  return clean.endsWith('.gif') || clean.endsWith('.apng');
}

interface MediaRendererProps {
  src?: string | null;
  alt: string;
  className?: string;
  fallback?: React.ReactNode;
  controls?: boolean;
  onClick?: () => void;
}

export default function MediaRenderer({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallback = null,
  controls = false,
  onClick,
}: MediaRendererProps) {
  if (!src) {
    return <>{fallback}</>;
  }

  if (isVideoMediaUrl(src)) {
    return (
      <video
        src={src}
        autoPlay
        loop
        muted
        playsInline
        controls={controls}
        onClick={onClick}
        aria-label={alt}
        className={className}
      />
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onClick={onClick}
      className={className}
    />
  );
}
