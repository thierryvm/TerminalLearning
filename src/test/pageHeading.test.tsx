import { render, screen } from '@testing-library/react';
import { School } from 'lucide-react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';

import { ACCENT, PageHeading, TileHeading } from '@/app/components/PageHeading';
import { TICKET_STATUS_ACCENT, TICKET_STATUS_ORDER } from '@/lib/support/ticketDisplay';

describe('headings of the app pages', () => {
  it('gives a page one h1, its badge and its action, with a decorative icon', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/app/teacher']}>
        <PageHeading icon={School} title="Mes classes" intro="Intro" badge={<span>Badge</span>} action={<button>Créer</button>} />
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Mes classes' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Retour' })).toHaveAttribute('href', '/app');
    expect(screen.getByText('Badge')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Créer' })).toBeInTheDocument();
    expect(container.querySelector('.tl-icon-tile')).toHaveAttribute('aria-hidden', 'true');
  });

  it('labels a section with an h2 and keeps the count out of its name', () => {
    const { container } = render(<TileHeading id="s" icon={School} accent="sky" title="Signalements" aside={<span>(2)</span>} />);
    expect(screen.getByRole('heading', { level: 2, name: 'Signalements' })).toHaveAttribute('id', 's');
    expect(container.querySelector<HTMLElement>('.tl-icon-tile')?.style.getPropertyValue('--tl-accent')).toBe(ACCENT.sky);
  });

  it('has a colour for every status of a report', () => {
    for (const status of TICKET_STATUS_ORDER) expect(ACCENT[TICKET_STATUS_ACCENT[status]]).toMatch(/^#/);
  });
});
