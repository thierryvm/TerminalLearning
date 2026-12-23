import { useCallback, useState } from 'react';
import type { TerminalLook } from '../data/commands/lookShape';
import type { TerminalEnv, TerminalState } from '../data/commands/types';
import { lookOf } from '../data/terminalEngine';
import { useKeptLook } from '../lib/terminalLook';

/** The lessons where a look is made: they start from the original terminal, which their exercises change. */
const WORKSHOP = 'personnaliser';

/** The look of a lesson's terminal: the one worn there, and the one the learner is making in the workshop. */
export function useLessonLook(moduleId: string, env: TerminalEnv, session: number) {
  const { look, on } = useKeptLook(env);
  const [made, setMade] = useState<{ session: number; look: TerminalLook | null }>({ session, look: null });
  const workshop = moduleId === WORKSHOP;
  /** After each command. */
  const seeLook = useCallback(
    (state: TerminalState) => { if (workshop) setMade({ session, look: lookOf(state, env) }); },
    [workshop, session, env],
  );
  return {
    seeLook,
    /** The prompt on screen, when it is the learner's and can live in the other lessons. */
    current: made.session === session ? made.look : null,
    /** There is a look to put on or take off here. */
    offered: !workshop && look !== null,
    worn: !workshop && on ? look : null,
  };
}
