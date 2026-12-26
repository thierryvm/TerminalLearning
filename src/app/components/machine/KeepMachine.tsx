/** Drawn while a machine holds unfinished work: asks before the learner loses it. */
import { useEffect } from 'react';
import { useBlocker } from 'react-router';

/** Each language of the application has its own layout, and a public page has none: the machine ends there. */
const layoutOf = (path: string) => /^(\/en)?\/app(?=\/|$)/.exec(path)?.[0];

export function KeepMachine({ question }: { question: string }) {
  const blocker = useBlocker(({ currentLocation, nextLocation }) => layoutOf(currentLocation.pathname) !== layoutOf(nextLocation.pathname));
  useEffect(() => {
    if (blocker.state !== 'blocked') return;
    if (window.confirm(question)) blocker.proceed();
    else blocker.reset();
  }, [blocker, question]);
  // A reload or a closed tab: the browser asks, in its own words.
  useEffect(() => {
    const ask = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', ask);
    return () => window.removeEventListener('beforeunload', ask);
  }, []);
  return null;
}
