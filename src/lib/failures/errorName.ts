/** The names the journal accepts (migration 063). A new one needs a migration. */
export const ERROR_NAMES = [
  'Error', 'TypeError', 'RangeError', 'ReferenceError', 'SyntaxError', 'EvalError', 'AggregateError',
  'CompileError', 'LinkError', 'RuntimeError', 'PythonError', 'WorkerError',
  'SecurityError', 'NetworkError', 'AbortError', 'DataCloneError', 'NotSupportedError', 'QuotaExceededError',
] as const;

/** `RangeError`: the name alone, a message could quote the learner's program. `other` when it is not a known one. */
export function errorName(error: unknown): string {
  const name = (error as { name?: unknown } | null | undefined)?.name;
  if (name === undefined || name === '') return '';
  return ERROR_NAMES.find((known) => known === name) ?? 'other';
}
