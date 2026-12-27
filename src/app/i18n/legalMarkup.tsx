/**
 * The pieces shared by the legal texts (privacy.tsx, legalNotice.tsx, terms.tsx),
 * so that the three pages, in both languages, produce the same elements.
 */
import type { ReactNode } from 'react';
import { Link } from 'react-router';

const LINK = 'text-emerald-400 hover:text-emerald-300 underline';

/** Emphasis in the page's primary colour. */
export const B = ({ children }: { children: ReactNode }) => <strong className="text-[var(--github-text-primary)]">{children}</strong>;

/** External link, opened in a new tab. */
export const A = ({ href, spaced, children }: { href: string; spaced?: boolean; children: ReactNode }) => (
  <a
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    className={spaced ? 'text-emerald-400 hover:text-emerald-300 ml-1 underline break-words [overflow-wrap:anywhere]' : LINK}
  >
    {children}
  </a>
);

/** Link to another page of the site, already in the language of the text. */
export const P = ({ to, children }: { to: string; children: ReactNode }) => <Link to={to} className={LINK}>{children}</Link>;

/** The contact address, as a mail link (same element in both languages). */
export const Mail = () => (
  <a href="mailto:thierryvm@hotmail.com" className={LINK}>
    thierryvm@hotmail.com
  </a>
);

/** One section of a legal page: paragraphs, then an optional list, then an optional last paragraph. */
export interface LegalSection {
  title: string;
  body: ReactNode[];
  list?: ReactNode[];
  end?: ReactNode;
}

export interface LegalCopy {
  title: string;
  updated: string;
  intro: ReactNode;
  sections: LegalSection[];
  seo: { title: string; description: string };
}
