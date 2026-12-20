/**
 * Lines the exam terminal prints when a task becomes met or comes undone
 * (request @thierry 20/12/2026: a small reward that keeps the learner going).
 * Display only: they never enter the transcript the server replays.
 */
import type { OutputLine } from '../commands/types';
import type { ExamCopy } from '@/app/i18n/exams';

export function progressFeedback(
  order: readonly string[],
  before: readonly string[],
  after: readonly string[],
  copy: ExamCopy['progress'],
): OutputLine[] {
  const total = order.length;
  const lines: OutputLine[] = [];
  for (const id of order) {
    if (before.includes(id) && !after.includes(id)) {
      lines.push({ type: 'info', text: copy.undone(order.indexOf(id) + 1) });
    }
  }
  const gained = order.filter((id) => after.includes(id) && !before.includes(id));
  gained.forEach((id, i) => {
    const doneSoFar = before.length + i + 1;
    const cheer = copy.cheers[(doneSoFar - 1) % copy.cheers.length];
    const left = total - after.length;
    if (after.length < total) lines.push({ type: 'success', text: copy.taskDone(order.indexOf(id) + 1, left, cheer) });
  });
  const half = Math.ceil(total / 2);
  if (after.length === total && before.length < total) {
    lines.push({ type: 'success', text: copy.allDone(total) });
  } else if (gained.length > 0 && before.length < half && after.length >= half) {
    lines.push({ type: 'success', text: copy.halfway });
  }
  return lines;
}
