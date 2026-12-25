/**
 * The refusals of the school functions (migration 060). Each one starts with a
 * fixed token; anything else (network, timeout) is REFUSED.
 */
export const SCHOOL_ERROR_CODES = [
  'PERMISSION_DENIED',
  'INVALID_NAME',
  'DUPLICATE_NAME',
  'SCHOOL_NOT_FOUND',
  'NOT_FOUND',
  'INVALID_STATE',
  'OTHER_INSTITUTION',
  'IN_USE',
  'INVALID_CODE',
] as const;

export type SchoolError = (typeof SCHOOL_ERROR_CODES)[number] | 'REFUSED';

export function schoolError(error: { message?: string } | null | undefined): SchoolError {
  const message = error?.message ?? '';
  return SCHOOL_ERROR_CODES.find((code) => message.startsWith(`${code}:`)) ?? 'REFUSED';
}
