/** The browser and the system of a computer, as short as the journal of failures needs them. */

// The first that matches wins: Edge and Opera also say Chrome, and Chrome also says Safari.
const BROWSERS: readonly [string, RegExp][] = [
  ['Edge', /\bEdg(?:e|A|iOS)?\/(\d+)/],
  ['Opera', /\bOPR\/(\d+)/],
  ['Samsung', /\bSamsungBrowser\/(\d+)/],
  ['Firefox', /\b(?:Firefox|FxiOS)\/(\d+)/],
  ['Chrome', /\b(?:Chrome|CriOS)\/(\d+)/],
  ['Safari', /\bVersion\/(\d+).*Safari\//],
];

export function browserOf(ua: string): string {
  for (const [name, rx] of BROWSERS) {
    const version = rx.exec(ua)?.[1];
    if (version) return `${name} ${version.slice(0, 4)}`;
  }
  return 'other';
}

export type Os = 'Windows' | 'macOS' | 'Linux' | 'Android' | 'iOS' | 'other';

/** An iPad says it is a Mac: only its screen gives it away. */
export function osOf(ua: string, touchPoints: number): Os {
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touchPoints > 1)) return 'iOS';
  if (/Android/.test(ua)) return 'Android';
  if (/Windows/.test(ua)) return 'Windows';
  if (/Macintosh/.test(ua)) return 'macOS';
  return /Linux|CrOS/.test(ua) ? 'Linux' : 'other';
}
