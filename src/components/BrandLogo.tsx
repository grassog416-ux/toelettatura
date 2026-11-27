import { PawPrint } from 'lucide-react';
import { isSafeImageSrc } from '../lib/formatters';

interface BrandLogoProps {
  name: string;
  logoUrl?: string;
  size?: 'sm' | 'md';
}

export function BrandLogo({ name, logoUrl, size = 'md' }: BrandLogoProps) {
  const hasLogo = Boolean(logoUrl && isSafeImageSrc(logoUrl));

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      {hasLogo ? (
        <img
          src={logoUrl}
          alt={name}
          referrerPolicy="no-referrer"
          className={`${size === 'sm' ? 'w-7 h-7' : 'w-8 h-8'} rounded-lg object-cover border border-slate-200`}
        />
      ) : (
        <span
          className={`inline-flex items-center justify-center rounded-lg bg-teal-700 text-white shrink-0 ${
            size === 'sm' ? 'w-7 h-7' : 'w-8 h-8'
          }`}
        >
          <PawPrint className={size === 'sm' ? 'w-4 h-4' : 'w-4 h-4'} aria-hidden="true" />
        </span>
      )}
      <span
        className={`font-display font-extrabold tracking-tight text-slate-900 ${
          size === 'sm' ? 'text-lg' : 'text-xl'
        }`}
      >
        {name}
      </span>
    </span>
  );
}
