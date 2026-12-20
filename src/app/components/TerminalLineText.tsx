import type { OutputPart } from '../data/commands/types';
import type { SelectedEnvironment } from '../context/EnvironmentContext';

/**
 * The colours a real terminal gives a name: GNU `ls --color` (Ubuntu's default
 * alias) shows folders in bold blue and executables in bold green; PowerShell 7
 * puts a folder's name on a blue background ($PSStyle.FileInfo.Directory,
 * `ESC[44;1m`). Bold keeps folders apart for a reader who does not see the blue.
 */
const PART_CLASS: Record<'unix' | 'windows', Record<NonNullable<OutputPart['style']>, string>> = {
  unix: {
    directory: 'font-bold text-[#58a6ff]',
    executable: 'font-bold text-[#3fb950]',
  },
  windows: {
    directory: 'font-bold bg-[#1f6feb] text-white',
    executable: 'font-bold text-[#3fb950]',
  },
};

interface TerminalLineTextProps {
  text: string;
  parts?: OutputPart[];
  environment: SelectedEnvironment;
}

/** A line of output, its coloured pieces in their colour. Falls back to plain text if the pieces no longer match it. */
export function TerminalLineText({ text, parts, environment }: TerminalLineTextProps) {
  if (!parts || parts.map((p) => p.text).join('') !== text) return <>{text}</>;
  const classes = PART_CLASS[environment === 'windows' ? 'windows' : 'unix'];
  return (
    <>
      {parts.map((part, i) =>
        part.style ? (
          <span key={i} className={classes[part.style]} data-kind={part.style}>{part.text}</span>
        ) : (
          part.text
        ),
      )}
    </>
  );
}
