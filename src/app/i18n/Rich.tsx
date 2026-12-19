import { Fragment } from 'react';

/**
 * A dictionary text with its emphasis: what stands between two `**` is
 * rendered in <strong>, the rest as plain text. Lets a sentence keep its bold
 * words in every language without cutting it into pieces.
 */
export function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split('**').map((piece, i) =>
        i % 2 === 1 ? <strong key={i}>{piece}</strong> : <Fragment key={i}>{piece}</Fragment>,
      )}
    </>
  );
}
