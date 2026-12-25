import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import funding from '~/.github/FUNDING.yml?raw';
import { looseImages } from '../../scripts/prerender-entry';
import { SupportSection } from '../app/components/landing/SupportSection';
import { LANDING_COPY } from '../app/i18n/landing';
import type { Locale } from '../app/i18n/locale';

afterEach(cleanup);

describe.each<Locale>(['fr', 'en'])('SupportSection (%s)', (locale) => {
  const copy = LANDING_COPY[locale].support;

  it('links to both support pages, in a new tab without a referrer', () => {
    render(<SupportSection copy={copy} />);
    const region = screen.getByRole('region', { name: copy.title });
    for (const [title, href] of [
      [copy.kofi.title, 'https://ko-fi.com/thierryvm'],
      [copy.sponsors.title, 'https://github.com/sponsors/thierryvm'],
    ]) {
      const link = within(region).getByRole('link', { name: new RegExp(title) });
      expect(link).toHaveAttribute('href', href);
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    }
  });

  it('offers ways to help without money', () => {
    render(<SupportSection copy={copy} />);
    expect(screen.getByRole('link', { name: copy.star })).toHaveAttribute('href', 'https://github.com/thierryvm/TerminalLearning');
    expect(screen.getByRole('link', { name: copy.bug })).toHaveAttribute('href', 'https://github.com/thierryvm/TerminalLearning/issues');
    // Drawn at build time: the link must be one of the images the build writes.
    expect(screen.getByRole('link', { name: copy.imageLink })).toHaveAttribute('href', copy.image);
    expect(looseImages().map(({ path }) => path)).toContain(copy.image);
  });

  it('loads nothing from the support services', () => {
    const { container } = render(<SupportSection copy={copy} />);
    expect(container.querySelectorAll('iframe, script, img')).toHaveLength(0);
  });
});

it('the Sponsor button of GitHub points to the same two accounts', () => {
  expect(funding).toMatch(/^github: \[thierryvm\]$/m);
  expect(funding).toMatch(/^ko_fi: thierryvm$/m);
});

it('the cup takes the colour of the chosen system', () => {
  const css = readFileSync(resolve(__dirname, '../styles/theme.css'), 'utf8');
  expect(css).toMatch(/\.tl-support-coffee \{ --tl-accent: [^}]*var\(--env-glow\)/);
});
