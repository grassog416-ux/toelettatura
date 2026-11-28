import { PawPrint } from 'lucide-react';
import { isSafeImageSrc } from '../lib/formatters';

interface BrandLogoProps {
  name: string;
  logoUrl?: string;
  size?: 'sm' | 'md';
  /** "inverted" is the two-tone version for dark backgrounds */
  variant?: 'default' | 'inverted';
}

export function BrandLogo({ name, logoUrl, size = 'md', variant = 'default' }: BrandLogoProps) {
  const hasLogo = Boolean(logoUrl && isSafeImageSrc(logoUrl));
  const inverted = variant === 'inverted';
  const [firstWord, ...otherWords] = name.split(' ');

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      {hasLogo ? (
        <img
          src={logoUrl}
          alt=""
          referrerPolicy="no-referrer"
          className={`${size === 'sm' ? 'w-7 h-7' : 'w-9 h-9'} rounded-lg object-cover`}
        />
      ) : inverted ? (
        <PawPrint className="w-9 h-9 text-white fill-white" aria-hidden="true" />
      ) : (
        <span
          className={`inline-flex items-center justify-center rounded-lg bg-teal-700 text-white shrink-0 ${
            size === 'sm' ? 'w-7 h-7' : 'w-8 h-8'
          }`}
        >
          <PawPrint className="w-4 h-4" aria-hidden="true" />
        </span>
      )}
      <span className="flex flex-col leading-none">
        <span
          className={`font-display font-extrabold tracking-tight ${
            size === 'sm' ? 'text-lg' : 'text-xl'
          } ${inverted ? 'text-white' : 'text-slate-900'}`}
        >
          {firstWord}
          {otherWords.length > 0 && (
            <span className={inverted ? 'text-leaf' : undefined}> {otherWords.join(' ')}</span>
          )}
        </span>
        {inverted && (
          <span className="mt-1.5 text-[9px] font-semibold uppercase tracking-[0.22em] text-white/70">
            Toelettatura · Pet care
          </span>
        )}
      </span>
    </span>
  );
}
