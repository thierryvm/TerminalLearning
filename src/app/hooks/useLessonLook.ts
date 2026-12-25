import { useCallback, useMemo, useState } from 'react';
import type { TerminalLook } from '../data/commands/lookShape';
import type { TerminalEnv, TerminalState } from '../data/commands/types';
import { lookOf } from '../data/terminalEngine';
import { useKeptLook } from '../lib/terminalLook';

/** The lessons where a look is made: they start from the original terminal, which their exercises change. */
const WORKSHOP = 'personnaliser';

/** The look of a lesson's terminal: the one worn there, and the one the learner is making in the workshop (`left`: made before a visit to another page). */
export function useLessonLook(moduleId: string, env: TerminalEnv, session: number, left?: TerminalState) {
  const { look, on } = useKeptLook(env);
  const [made, setMade] = useState<{ session: number; look: TerminalLook | null }>({ session: -1, look: null });
  const workshop = moduleId === WORKSHOP;
  /** After each command. */
  const seeLook = useCallback(
    (state: TerminalState) => { if (workshop) setMade({ session, look: lookOf(state, env) }); },
    [workshop, session, env],
  );
  const leftLook = useMemo(() => (workshop && left ? lookOf(left, env) : null), [workshop, left, env]);
  return {
    seeLook,
    /** The prompt on screen, when it is the learner's and can live in the other lessons. */
    current: made.session === session ? made.look : leftLook,
    /** There is a look to put on or take off here. */
    offered: !workshop && look !== null,
    worn: !workshop && on ? look : null,
  };
}
