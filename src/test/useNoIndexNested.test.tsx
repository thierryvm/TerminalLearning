/**
 * Audit 20/12/2026 (SEO-03): one robots tag only, nested holders, and the
 * signed-out view (what a crawler sees on a private page) is noindex.
 */
import { render } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { useNoIndex } from '@/app/hooks/useNoIndex';

function Holder({ children }: { children?: React.ReactNode }) {
  useNoIndex();
  return <>{children}</>;
}

function Page({ inner }: { inner: boolean }) {
  return <Holder>{inner ? <Holder /> : null}</Holder>;
}

const robots = () => document.head.querySelectorAll('meta[name="robots"]');

beforeEach(() => {
  document.head.innerHTML = '<meta name="robots" content="index, follow" />';
});

describe('useNoIndex with several holders', () => {
  it('keeps a single tag and noindex while any holder is mounted', () => {
    const { unmount, rerender } = render(<Page inner />);
    expect(robots()).toHaveLength(1);
    expect(robots()[0]!.getAttribute('content')).toBe('noindex, nofollow');

    // The inner holder (signed-out view) goes away, the page stays private.
    rerender(<Page inner={false} />);
    expect(robots()[0]!.getAttribute('content')).toBe('noindex, nofollow');

    unmount();
    expect(robots()).toHaveLength(1);
    expect(robots()[0]!.getAttribute('content')).toBe('index, follow');
  });

  it('SignedOutState and the private pages call useNoIndex', async () => {
    const { readFileSync } = await import('node:fs');
    for (const f of [
      'auth/SignedOutState', 'auth/AuthCallback', 'AiSettings', 'ProfilePage', 'JoinClass',
      'AdminPanel', 'admin/AdminTicketsPage', 'InstitutionAdminPanel', 'TeacherDashboard', 'teacher/TeacherClassPage',
      'support/MySupportTickets', 'paths/ExamPage', 'certificates/CertificatePage', 'machine/MachinePage',
    ]) {
      const src = readFileSync(`src/app/components/${f}.tsx`, 'utf8');
      expect(src, f).toContain('useNoIndex()');
      expect(src, f).not.toMatch(/<meta name="robots"/);
    }
  });
});
