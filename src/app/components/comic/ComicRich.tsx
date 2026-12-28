import { Fragment } from 'react';

const TAGS = { b: 'b', i: 'i', code: 'code' } as const;

/** Turns « a <b>word</b> » into nodes. Anything but b, i and code stays plain text: no raw HTML. */
export function ComicRich({ text }: { text: string }) {
  return text.split(/(<(?:b|i|code)>.*?<\/(?:b|i|code)>)/).map((part, i) => {
    const match = /^<(b|i|code)>(.*)<\/\1>$/.exec(part);
    if (!match) return <Fragment key={i}>{part}</Fragment>;
    const Tag = TAGS[match[1] as keyof typeof TAGS];
    return <Tag key={i}><ComicRich text={match[2]} /></Tag>;
  });
}
