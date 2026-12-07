"use client";

import React from "react";

interface BrandLogoProps {
  compact?: boolean;
  showPersianSub?: boolean;
  persianLabel?: string;
  className?: string;
}

export function BrandLogo({
  compact = false,
  showPersianSub = true,
  persianLabel = "کیف هستی",
  className = "",
}: BrandLogoProps) {
  return (
    <span className={`inline-flex items-center gap-3 select-none ${className}`} dir="ltr">
      {/* Geometric HB Atelier Crest adopting active CSS palette */}
      <svg
        width={compact ? 30 : 36}
        height={compact ? 30 : 36}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0 text-[var(--hasti-gold)]"
      >
        <rect x="3" y="3" width="42" height="42" stroke="currentColor" strokeWidth="1.25" />
        <rect
          x="6.5"
          y="6.5"
          width="35"
          height="35"
          stroke="var(--hasti-champagne)"
          strokeWidth="0.65"
          strokeOpacity="0.65"
        />
        <path
          d="M18 16.5C18 13.2 20.7 11 24 11C27.3 11 30 13.2 30 16.5"
          stroke="var(--hasti-champagne)"
          strokeWidth="1.2"
        />
        <path
          d="M14.5 18V33M23.5 18V33M14.5 25.5H23.5"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="square"
        />
        <path
          d="M27.5 18H31.8C33.8 18 35 19.2 35 21.1C35 22.8 33.9 24.3 32.1 24.8C34.2 25.2 35.6 26.8 35.6 28.9C35.6 31.3 34 33 31.6 33H27.5V18Z"
          stroke="currentColor"
          strokeWidth="1.35"
        />
        <path d="M27.5 24.9H32" stroke="var(--hasti-champagne)" strokeWidth="1.1" />
      </svg>

      {!compact && (
        <span className="flex flex-col leading-none text-left">
          <span className="font-serif-luxury text-[19px] md:text-[21px] tracking-[0.26em] font-medium text-[var(--hasti-fg)] whitespace-nowrap">
            HASTI <span className="text-[var(--hasti-gold)]">BAGS</span>
          </span>
          {showPersianSub && (
            <span className="font-fa text-[10px] tracking-[0.08em] text-[var(--hasti-fg-muted)] mt-1 text-center">
              {persianLabel}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
