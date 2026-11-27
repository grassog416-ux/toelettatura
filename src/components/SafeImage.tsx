import { useState } from 'react';
import { PawPrint } from 'lucide-react';
import { isSafeImageSrc } from '../lib/formatters';

interface SafeImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  loading?: 'lazy' | 'eager';
  fallbackLabel?: string;
}

export function SafeImage({
  src,
  alt,
  className = '',
  loading = 'lazy',
  fallbackLabel,
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);
  const validSrc = src && isSafeImageSrc(src) ? src : '';

  if (!validSrc || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-teal-50 via-slate-50 to-orange-50 text-teal-800 p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <PawPrint className="w-8 h-8 text-teal-600/70 mb-2" aria-hidden="true" />
        <span className="text-xs font-medium text-slate-600 max-w-[18ch] leading-snug">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={validSrc}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
