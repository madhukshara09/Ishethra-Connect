import { useState } from 'react';
import { Leaf } from 'lucide-react';

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  tone?: 'forest' | 'terracotta' | 'slate';
}

const TONE_CLASSES: Record<'forest' | 'terracotta' | 'slate', string> = {
  forest: 'from-[#1C1917] via-[#292524] to-[#3F3A36] text-[#F4ECDC]',
  terracotta: 'from-[#C85600] via-[#E56700] to-[#FF7300] text-white',
  slate: 'from-[#292524] via-[#3A3531] to-[#524B45] text-[#F4ECDC]',
};

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackTitle,
  tone = 'forest',
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`relative overflow-hidden bg-gradient-to-br ${TONE_CLASSES[tone]} flex flex-col justify-between p-5 ${className}`}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 200 120"
          className="absolute right-0 bottom-0 w-44 h-28 opacity-15 pointer-events-none"
          fill="none"
        >
          <circle cx="155" cy="95" r="70" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="155" cy="95" r="46" stroke="currentColor" strokeWidth="1" />
          <path d="M120 110C138 78 168 62 195 58" stroke="currentColor" strokeWidth="1.5" />
        </svg>
        <div className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center">
          <Leaf className="w-4 h-4 text-[#D3D405]" />
        </div>
        <p className="text-base font-bold tracking-tight leading-snug max-w-[26ch] relative z-10 text-white/95">
          {fallbackTitle || alt}
        </p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
