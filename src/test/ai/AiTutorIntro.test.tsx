/**
 * Opening the AI tutor as a beginner: it says the tutor is optional, offers a
 * way out, and explains how to get a key in three steps, in both languages.
 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, it, expect, vi } from 'vitest';
import { AiConsentModal } from '@/app/components/ai/AiConsentModal';
import { AiKeySteps } from '@/app/components/ai/AiTutorIntro';
import { AI_TUTOR_INTRO_COPY } from '@/app/i18n/aiTutorIntro';
import { LocaleProvider } from '@/app/i18n/locale';

describe('AI tutor first screen', () => {
  it('says the tutor is optional and lets the learner leave', async () => {
    const onDismiss = vi.fn();
    render(
      <MemoryRouter>
        <AiConsentModal onAccept={vi.fn()} onDismiss={onDismiss} showKeySteps />
      </MemoryRouter>,
    );
    expect(screen.getByText('Le tuteur IA est un bonus facultatif.')).toBeTruthy();
    expect(screen.getByText(/Comment ça marche, en 3 étapes/)).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Pas maintenant' }));
    expect(onDismiss).toHaveBeenCalledOnce();
  });

  it('hides the way out when nothing can be closed (settings page)', () => {
    render(
      <MemoryRouter>
        <AiConsentModal onAccept={vi.fn()} />
      </MemoryRouter>,
    );
    expect(screen.queryByRole('button', { name: 'Pas maintenant' })).toBeNull();
    // The steps describe OpenRouter: hidden when another provider is picked.
    expect(screen.queryByText(/Comment ça marche, en 3 étapes/)).toBeNull();
  });

  it('lists the three steps with a link to create a key, in English too', () => {
    render(
      <LocaleProvider locale="en">
        <AiKeySteps open />
      </LocaleProvider>,
    );
    expect(screen.getByText(/How it works, in 3 steps/)).toBeTruthy();
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    const link = screen.getByRole('link', { name: 'openrouter.ai/keys' });
    expect(link.getAttribute('href')).toBe('https://openrouter.ai/keys');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('has the same shape in French and English', () => {
    const { fr, en } = AI_TUTOR_INTRO_COPY;
    expect(en.steps).toHaveLength(fr.steps.length);
    fr.steps.forEach((step, i) => expect(Boolean(en.steps[i].link)).toBe(Boolean(step.link)));
  });
});
