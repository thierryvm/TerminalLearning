import { useId } from 'react';

/**
 * The Terminal Learning logo: a dark tile, a white prompt, and a frame in the
 * colors of the three systems (amber Linux, purple macOS, blue Windows).
 * Same drawing as public/favicon.svg, thick enough to be read at 16 px.
 * Decorative: the name of the site is always written next to it.
 */
export function BrandLogo({ size = 24, className = 'shrink-0' }: { size?: number; className?: string }) {
  // One gradient per logo: a page can show several, and ids must stay unique.
  const gradient = useId();
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true" data-brand-logo="">
      <defs>
        <linearGradient id={gradient} gradientUnits="userSpaceOnUse" x1="3" y1="0" x2="29" y2="0">
          <stop stopColor="#fbbf24" />
          <stop offset=".5" stopColor="#c084fc" />
          <stop offset="1" stopColor="#38bdf8" />
        </linearGradient>
      </defs>
      <rect x="1.5" y="1.5" width="29" height="29" rx="5.5" fill="#0d1117" stroke={`url(#${gradient})`} strokeWidth="3" />
      <path d="M8.5 10 L15 16 L8.5 22 M18 22 H23" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
