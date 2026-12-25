import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BrandLogo } from '@/app/components/BrandLogo';

const PUBLIC = join(__dirname, '../../public');
const svg = (name: string) => readFileSync(join(PUBLIC, name), 'utf8');
const SYSTEM_COLORS = ['#fbbf24', '#c084fc', '#38bdf8'];

describe('brand logo', () => {
  it('draws the same prompt in the pages and in the browser tab', () => {
    const { container } = render(<BrandLogo />);
    const prompt = container.querySelector('path')?.getAttribute('d');
    expect(prompt).toBeTruthy();
    expect(svg('favicon.svg')).toContain(`d="${prompt}"`);
  });

  it('gives each logo of a page its own gradient', () => {
    const { container } = render(<><BrandLogo /><BrandLogo /></>);
    const ids = [...container.querySelectorAll('linearGradient')].map((g) => g.id);
    expect(new Set(ids).size).toBe(2);
    const frames = [...container.querySelectorAll('rect')].map((r) => r.getAttribute('stroke'));
    expect(frames).toEqual(ids.map((id) => `url(#${id})`));
  });

  it.each(['favicon.svg', 'logo.svg', 'icon-maskable.svg', 'apple-touch-icon-source.svg'])(
    '%s has the three system colors on an opaque tile',
    (name) => {
      for (const color of SYSTEM_COLORS) expect(svg(name)).toContain(color);
      expect(svg(name)).toContain('fill="#0d1117"');
      expect(svg(name)).not.toMatch(/opacity/);
      expect(svg(name)).not.toContain('#10b981');
    },
  );

  it('ships every icon of the manifest', () => {
    const { icons } = JSON.parse(svg('manifest.webmanifest')) as { icons: { src: string }[] };
    for (const { src } of icons) expect(existsSync(join(PUBLIC, src))).toBe(true);
  });
});
