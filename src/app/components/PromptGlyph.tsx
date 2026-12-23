/**
 * The shapes and icons of a Nerd Font that a prompt theme uses, drawn here so
 * the learner has no font to install. Everything else stays text.
 */
import { ArrowRight, Check, Clock, Cog, Download, FileText, Folder, FolderGit2, GitBranch, Heart, Image as Picture, Music, SquareCheck, SquarePen, X, type LucideIcon } from 'lucide-react';

/** Separators between two segments: as high as the line, one colour. */
const SHAPES: Record<string, string> = {
  '\ue0b0': 'M0 0 L10 10 L0 20 Z',
  '\ue0b4': 'M0 0 A10 10 0 0 1 0 20 Z',
  '\ue0b6': 'M10 0 A10 10 0 0 0 10 20 Z',
};

const ICONS: Record<string, LucideIcon> = {
  '\ue0a0': GitBranch, '\uf418': GitBranch, '\ue5fb': FolderGit2, '\uea83': Folder, '\ueba2': Cog, '\ue23a': Heart, '\uf00c': Check, '\uf00d': X,
  '\uf044': SquarePen, '\uf046': SquareCheck, '\uf43a': Clock, '\uf432': ArrowRight, '\u{f0219}': FileText, '\uf019': Download, '\uf001': Music,
  '\u{f075a}': Music, '\uf03e': Picture,
};
/** An icon that stands for a word: said by screen readers, and copied with the line. */
const WORDS: Record<string, string> = {
  '\u{f0219}': 'Documents', '\uf019': 'Downloads', '\uf001': 'Music', '\u{f075a}': 'Music', '\uf03e': 'Pictures', '\uf00c': '✓', '\uf00d': '✗',
};
/** Three friends holding hands: the sign of Ubuntu. */
const UBUNTU = '\u{f0548}';

const KNOWN = [...Object.keys(SHAPES), ...Object.keys(ICONS), UBUNTU];
const SPLIT = new RegExp(`(${KNOWN.join('|')})`, 'u');

export const hasGlyph = (text: string): boolean => SPLIT.test(text);

function Glyph({ char }: { char: string }) {
  const shape = SHAPES[char];
  if (shape) {
    return (
      <svg aria-hidden="true" viewBox="0 0 10 20" preserveAspectRatio="none" className="inline-block h-[1.4em] w-[0.7em] -mx-px align-top" data-glyph="shape">
        <path d={shape} fill="currentColor" />
      </svg>
    );
  }
  const Icon = ICONS[char];
  if (Icon) {
    const icon = <Icon aria-hidden="true" className="inline-block size-[1em] align-[-0.125em]" data-glyph="icon" />;
    return WORDS[char] ? <span className="relative">{icon}<span className="sr-only">{WORDS[char]}</span></span> : icon;
  }
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="inline-block size-[1em] align-[-0.125em]" data-glyph="icon">
      <circle cx="12" cy="12" r="6" />
      <circle cx="3" cy="12" r="1.5" /><circle cx="16.5" cy="4.2" r="1.5" /><circle cx="16.5" cy="19.8" r="1.5" />
    </svg>
  );
}

/** Text with its shapes and icons drawn. Screen readers get the text, and the words the icons replace. */
export function GlyphText({ text }: { text: string }) {
  return <>{text.split(SPLIT).map((part, i) => (part && KNOWN.includes(part) ? <Glyph key={i} char={part} /> : part))}</>;
}
