/**
 * StudentEvaluationCell — the teacher's evaluation of one student, in the
 * students table of TeacherClassPage (phase 3, brique 3 bis, migration 043).
 *
 * Shows the level and the comment; « Évaluer » opens a small form: three
 * level buttons (aria-pressed, one pressed at a time) and an optional comment. The database checks
 * everything (teacher of the open class, enrolled student, comment length and
 * characters) and stamps the author and the date.
 */
import { useId, useState } from 'react';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Textarea } from '../ui/textarea';
import type { TeacherCopy } from '@/app/i18n/teacher';
import {
  EVALUATION_BADGE,
  EVALUATION_COMMENT_MAX,
  EVALUATION_LEVELS,
  type ClassEvaluation,
  type EvaluationLevel,
} from '@/lib/teacher/evaluations';

interface Props {
  studentName: string;
  evaluation: ClassEvaluation | undefined;
  archived: boolean;
  /** False until the class's evaluations are read: editing is held back. */
  ready: boolean;
  busy: boolean;
  copy: TeacherCopy['evaluation'];
  dateLocale: string;
  onSave: (level: EvaluationLevel, comment: string) => Promise<boolean>;
  onClear: () => Promise<boolean>;
}

export function StudentEvaluationCell({ studentName, evaluation, archived, ready, busy, copy, dateLocale, onSave, onClear }: Props) {
  const [editing, setEditing] = useState(false);
  const [level, setLevel] = useState<EvaluationLevel>(evaluation?.level ?? 'in_progress');
  const [comment, setComment] = useState(evaluation?.comment ?? '');
  const [failed, setFailed] = useState(false);
  const commentId = useId();
  const hintId = useId();

  const open = () => {
    setLevel(evaluation?.level ?? 'in_progress');
    setComment(evaluation?.comment ?? '');
    setFailed(false);
    setEditing(true);
  };

  if (editing && !archived) {
    return (
      <form
        className="flex flex-col gap-2 min-w-64"
        onSubmit={async (e) => {
          e.preventDefault();
          const ok = await onSave(level, comment);
          setFailed(!ok);
          if (ok) setEditing(false);
        }}
      >
        <fieldset className="flex flex-wrap gap-1.5" disabled={busy}>
          <legend className="sr-only">{copy.legend(studentName)}</legend>
          {EVALUATION_LEVELS.map((l) => (
            <Button
              key={l}
              type="button"
              aria-pressed={level === l}
              variant={level === l ? 'emerald-soft' : 'ghost-gh'}
              className="min-h-11 px-3 text-xs"
              onClick={() => setLevel(l)}
            >
              {copy.levels[l]}
            </Button>
          ))}
        </fieldset>
        <label htmlFor={commentId} className="text-xs text-[var(--github-text-secondary)]">
          {copy.commentLabel}
        </label>
        <Textarea
          id={commentId}
          aria-describedby={hintId}
          maxLength={EVALUATION_COMMENT_MAX}
          value={comment}
          disabled={busy}
          onChange={(e) => setComment(e.target.value)}
          className="min-h-16 text-xs"
        />
        <p id={hintId} className="text-xs text-[var(--github-text-secondary)]">
          {copy.commentHint(EVALUATION_COMMENT_MAX)} {Array.from(comment).length}/{EVALUATION_COMMENT_MAX}
        </p>
        {failed && (
          <p role="alert" className="text-xs text-[var(--github-red)]">
            {copy.failed}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" variant="emerald" className="min-h-11" disabled={busy}>
            {copy.save}
          </Button>
          {evaluation && (
            <Button
              type="button"
              variant="ghost-gh"
              className="min-h-11"
              disabled={busy}
              onClick={async () => {
                const ok = await onClear();
                setFailed(!ok);
                if (ok) setEditing(false);
              }}
            >
              {copy.clear}
            </Button>
          )}
          <Button type="button" variant="ghost-gh" className="min-h-11" disabled={busy} onClick={() => setEditing(false)}>
            {copy.cancel}
          </Button>
        </div>
      </form>
    );
  }

  return (
    <div className="flex flex-col items-start gap-1 min-w-40">
      {evaluation ? (
        <>
          <Badge variant={EVALUATION_BADGE[evaluation.level]} className="px-2 py-0.5">
            {copy.levels[evaluation.level]}
          </Badge>
          {evaluation.comment && (
            <p className="text-xs text-[var(--github-text-primary)] whitespace-pre-line break-words max-w-64">{evaluation.comment}</p>
          )}
          <span className="text-xs text-[var(--github-text-secondary)]">
            {copy.updated(new Date(evaluation.updated_at).toLocaleDateString(dateLocale))}
          </span>
        </>
      ) : (
        <span className="text-xs text-[var(--github-text-secondary)]">{copy.none}</span>
      )}
      {archived ? (
        evaluation && <span className="text-xs text-[var(--github-text-secondary)]">{copy.closedNote}</span>
      ) : (
        <Button type="button" variant="ghost-gh" className="min-h-11 px-3 text-xs" aria-label={copy.editAria(studentName)} disabled={!ready} onClick={open}>
          {evaluation ? copy.edit : copy.evaluate}
        </Button>
      )}
    </div>
  );
}
