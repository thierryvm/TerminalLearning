import { Terminal, Apple, Grid2x2 } from 'lucide-react';
import type { SelectedEnvironment } from '../context/EnvironmentContext';

/**
 * Icon of an environment (Linux, macOS, Windows).
 * Drawn icons, not font glyphs: the Apple logo character only exists in Apple's
 * fonts, so on Windows or Android the macOS button showed no icon at all.
 */
export function EnvIcon({ envId, size = 14, className }: { envId: SelectedEnvironment; size?: number; className?: string }) {
  const props = { size, className, 'aria-hidden': true } as const;
  if (envId === 'linux') return <Terminal {...props} />;
  if (envId === 'macos') return <Apple {...props} />;
  return <Grid2x2 {...props} />;
}
