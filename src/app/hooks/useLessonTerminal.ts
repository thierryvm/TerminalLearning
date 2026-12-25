import { useCallback, useState } from 'react';
import type { EnvId } from '../data/curriculum';
import { forgetLessonWork, readLessonWork, type LessonWork } from '../lib/lessonWork';

interface Session {
  env: EnvId;
  account: string | undefined;
  owner: string | null;
  /**
   * One number per terminal mount: « Réinitialiser », every environment change and
   * another account name before the first command open a new session. Never reused,
   * so nothing done in a discarded terminal can come back by accident.
   */
  session: number;
  /** What was left here earlier in this tab: the terminal, the steps and the help take off from it. */
  saved: LessonWork | null;
  /** A line that was being typed there. */
  draft: string;
}

interface Learner {
  env: EnvId;
  /** The name shown in the terminal. */
  account: string | undefined;
  /** The signed-in user, null for a guest. */
  owner: string | null;
  /** Can this work be taken up again? A finished exercise cannot, once its lesson is to be done again. */
  isUsable: (work: LessonWork) => boolean;
}

/** Which terminal a lesson shows: a fresh one, or the one the learner left (lib/lessonWork.ts). */
export function useLessonTerminal(lesson: string, { env, account, owner, isUsable }: Learner) {
  const openSession = (session: number): Session => {
    const work = readLessonWork(lesson, env, owner);
    // A terminal where no command ran is a new one, with the line being typed.
    const saved = work && work.commands.length > 0 && isUsable(work) ? work : null;
    return { env, owner, session, saved, draft: work?.draft ?? '', account: saved ? saved.state.account : account };
  };
  const [terminal, setTerminal] = useState<Session>(() => openSession(0));
  // The last session a command was typed in. A new name (nickname saved in another
  // tab, late sign-in) waits for the next session rather than erase work in progress.
  const [typedIn, setTypedIn] = useState(-1);
  const working = typedIn === terminal.session || terminal.saved !== null;

  // Signing in keeps the work in progress; signing out, or another account, never sees it.
  const left = terminal.owner !== null && terminal.owner !== owner;
  if (terminal.env !== env || left || (!working && (terminal.account !== account || terminal.owner !== owner))) {
    setTerminal(openSession(terminal.session + 1));
  } else if (terminal.owner !== owner) {
    setTerminal({ ...terminal, owner });
  }

  const { session } = terminal;
  const typed = useCallback(() => setTypedIn(session), [session]);
  const startOver = () => {
    forgetLessonWork(lesson, env);
    setTerminal({ env, account, owner, session: session + 1, saved: null, draft: '' });
  };
  return { ...terminal, working, typed, startOver };
}
