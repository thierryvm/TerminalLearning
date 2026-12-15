import type { SelectedEnvironment } from '../../context/EnvironmentContext';

/**
 * The light of the landing takes the colour of the chosen system (the 500 shade of
 * ENV_META's colour). Exposed as the CSS variable `--env-glow`.
 */
export const ENV_GLOW: Record<SelectedEnvironment, string> = {
  linux: '#f59e0b',
  macos: '#8b5cf6',
  windows: '#0ea5e9',
};
