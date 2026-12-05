import React, { useEffect, useState } from 'react';
import {
  RAW_ISHETHRA_LOGO_SRC,
  getCachedTransparentLogo,
  getTransparentLogoDataUrl,
} from '../utils/transparentLogo';

export const ISHETHRA_LOGO_SRC = RAW_ISHETHRA_LOGO_SRC;

export function useTransparentLogo(): string {
  const [src, setSrc] = useState<string>(() => getCachedTransparentLogo());

  useEffect(() => {
    let active = true;
    void getTransparentLogoDataUrl().then((url) => {
      if (active) setSrc(url);
    });
    return () => {
      active = false;
    };
  }, []);

  return src;
}

interface BrandLogoBadgeProps {
  size?: 'xs' | 'sm' | 'lg';
  blendMultiply?: boolean;
}

export function BrandLogoBadge({
  size = 'sm',
  blendMultiply = true,
}: BrandLogoBadgeProps) {
  const logoSrc = useTransparentLogo();

  const sizeClass =
    size === 'lg'
      ? 'w-[78px] h-[78px]'
      : size === 'xs'
      ? 'w-9 h-9'
      : 'w-10 h-10';

  return (
    <div
      className={`${sizeClass} flex items-center justify-center shrink-0 select-none`}
    >
      <img
        src={logoSrc}
        alt="Ishethra International Residential School Logo"
        className={`w-full h-full object-contain drop-shadow-[0_6px_12px_rgba(28,25,23,0.14)] ${
          blendMultiply ? 'mix-blend-multiply' : ''
        }`}
        draggable={false}
      />
    </div>
  );
}

interface BrandWordmarkProps {
  size?: 'sm' | 'lg';
  darkSurface?: boolean;
}

export function BrandWordmark({
  size = 'sm',
  darkSurface = false,
}: BrandWordmarkProps) {
  const primaryTextClass = darkSurface ? 'text-[#F4ECDC]' : 'text-[#1C1917]';

  if (size === 'lg') {
    return (
      <span className="inline-flex items-baseline gap-1.5 leading-none whitespace-nowrap">
        <span
          className={`font-brand-ishethra font-bold tracking-wide ${primaryTextClass} text-[27px]`}
        >
          Ishethra
        </span>
        <span className="font-brand-connect font-medium text-[#FF7300] text-[24px] tracking-tight">
          Connect
        </span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-baseline gap-1 leading-none whitespace-nowrap">
      <span
        className={`font-brand-ishethra font-bold tracking-wide ${primaryTextClass} text-[16.5px]`}
      >
        Ishethra
      </span>
      <span className="font-brand-connect font-medium text-[#FF7300] text-[15.5px] tracking-tight">
        Connect
      </span>
    </span>
  );
}
