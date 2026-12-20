import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { TerminalPreview } from '../app/components/landing/TerminalPreview';
import { EnvironmentProvider } from '../app/context/EnvironmentContext';

// ── Helpers ───────────────────────────────────────────────────────────────────

function renderPreview(reducedMotion = false) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn((query: string) => ({
      matches: query.includes('reduce') ? reducedMotion : false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  });

  return render(
    <MemoryRouter>
      <EnvironmentProvider>
        <TerminalPreview />
      </EnvironmentProvider>
    </MemoryRouter>,
  );
}

// ── Critical regression: no page scroll ──────────────────────────────────────

describe('TerminalPreview — scroll regression', () => {
  let originalScrollIntoView: typeof Element.prototype.scrollIntoView;

  beforeEach(() => {
    originalScrollIntoView = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = vi.fn();
  });

  afterEach(() => {
    Element.prototype.scrollIntoView = originalScrollIntoView;
    vi.restoreAllMocks();
  });

  it('never calls scrollIntoView (would scroll the whole page)', () => {
    renderPreview();
    expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled();
  });
});

// ── Reduced motion ────────────────────────────────────────────────────────────

describe('TerminalPreview — prefers-reduced-motion', () => {
  it('renders the terminal window', () => {
    const { container } = renderPreview(true);
    expect(container.querySelector('[data-testid="terminal-preview"]')).not.toBeNull();
  });

  it('shows static lines immediately when reduced motion is active', () => {
    const { getAllByText } = renderPreview(true);
    // Linux default env — SEQUENCES.linux contains 'pwd'
    expect(getAllByText('pwd').length).toBeGreaterThanOrEqual(1);
  });
});

// ── Text alignment ────────────────────────────────────────────────────────────

describe('TerminalPreview — layout', () => {
  it('content area has text-left class', () => {
    const { container } = renderPreview(true);
    const content = container.querySelector('.text-left');
    expect(content).not.toBeNull();
  });
});

// ── Title bar env-awareness ───────────────────────────────────────────────────

describe('TerminalPreview — env-aware title bar', () => {
  it('shows "terminal — bash" by default (linux)', () => {
    // localStorage defaults to linux
    localStorage.removeItem('tl-environment');
    const { getByText } = renderPreview(true);
    expect(getByText('terminal — bash')).toBeTruthy();
  });

  it('shows "Windows PowerShell" when env is windows', () => {
    localStorage.setItem('tl-environment', 'windows');
    const { getByText } = renderPreview(true);
    expect(getByText('Windows PowerShell')).toBeTruthy();
    localStorage.removeItem('tl-environment');
  });

  it('shows "terminal — zsh" when env is macos', () => {
    localStorage.setItem('tl-environment', 'macos');
    const { getByText } = renderPreview(true);
    expect(getByText('terminal — zsh')).toBeTruthy();
    localStorage.removeItem('tl-environment');
  });
});

// ── What a real shell shows ──────────────────────────────────────────────────

describe('TerminalPreview — prompts and blank lines as in a real shell', () => {
  afterEach(() => localStorage.removeItem('tl-environment'));

  it('the prompt follows cd: home first, then the projects folder', () => {
    localStorage.removeItem('tl-environment');
    const { container } = renderPreview(true);
    const prompts = [...container.querySelectorAll('.text-blue-400')].map((el) => el.textContent);
    expect(prompts[0]).toBe('~');
    expect(prompts[prompts.length - 1]).toBe('~/projects');
  });

  it('PowerShell: the prompt shows the folder, and the blank lines around Get-Location stay visible', () => {
    localStorage.setItem('tl-environment', 'windows');
    const { container, getByText } = renderPreview(true);
    const content = container.querySelector('.text-left')!;
    expect(content.textContent).toContain('PS C:\\Users\\user\\projects> ');
    // PowerShell frames the Path table with blank lines: they render as a non-breaking space, not as nothing.
    const blanks = [...content.querySelectorAll('.whitespace-pre-wrap')].filter((el) => el.textContent === '\u00a0');
    expect(blanks.length).toBe(2);
    expect(getByText('Path')).toBeTruthy();
  });
});

// ── Switching systems while a command is being typed ─────────────────────────

describe('TerminalPreview — switching systems mid-command', () => {
  afterEach(() => {
    vi.useRealTimers();
    localStorage.clear();
  });

  it('never leaves a PowerShell command under the bash prompt', async () => {
    const { act } = await import('@testing-library/react');
    const { useEnvironment } = await import('../app/context/EnvironmentContext');
    vi.useFakeTimers();
    let setEnv: (e: 'linux' | 'windows') => void = () => {};
    function Switcher() {
      setEnv = useEnvironment().setEnvironment;
      return null;
    }
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
    });
    const { getByTestId } = render(
      <MemoryRouter>
        <EnvironmentProvider>
          <Switcher />
          <TerminalPreview />
        </EnvironmentProvider>
      </MemoryRouter>,
    );
    const terminal = getByTestId('terminal-preview');
    act(() => setEnv('windows'));
    // Half-way through « Get-Location ».
    await act(async () => { await vi.advanceTimersByTimeAsync(80 + 6 * 55); });
    expect(terminal.textContent).toContain('Get-L');
    act(() => setEnv('linux'));
    // Right after the switch, then at every step of the restart: no Windows command left.
    for (let t = 0; t < 12; t++) {
      expect(terminal.textContent).toContain('user@terminal');
      expect(terminal.textContent).not.toMatch(/Get-|Set-Location|PS C:/);
      await act(async () => { await vi.advanceTimersByTimeAsync(40); });
    }
  });
});
