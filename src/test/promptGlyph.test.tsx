/** The icons of a theme on screen: drawn for the eye, said and copied as words. */
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PromptText } from '@/app/components/PromptText';
import { ansiPieces } from '@/app/data/commands/promptStyle';
import { drawTheme } from '@/app/data/commands/promptThemes';

const draw = (dir: string, ok = true) =>
  render(<PromptText prompt={ansiPieces(drawTheme('starship', 'gruvbox-rainbow', { user: 'user', hostname: 'vm', dir, ok, time: '10:00' }))} systemColor="" />).container;

describe('icons of a prompt', () => {
  it('replaces every private character by a drawing', () => {
    const box = draw('~/projets');
    expect(box.textContent).not.toMatch(/[\ue000-\uf8ff\u{f0000}-\u{fffff}]/u);
    expect(box.querySelectorAll('svg').length).toBeGreaterThan(5);
    box.querySelectorAll('svg').forEach((svg) => expect(svg.getAttribute('aria-hidden')).toBe('true'));
  });
  it('keeps the name of a folder shown as an icon', () => {
    expect(draw('~/Documents').textContent).toContain('Documents');
  });
});
