/**
 * Counting the sign-ups that follow the page of the Instagram tips (/reels):
 * one more in a counter by week (migration 065), never who.
 *
 * Coming from there is remembered in memory, for as long as the site stays open in this tab.
 * Google and GitHub leave the site: the page to come back to then carries
 * `?from=reels`, which also reopens the terminal of the tip (data/reelTips.ts).
 */
import type { User } from '@supabase/supabase-js';
import { isAnalyticsOff } from '@/app/lib/analyticsOptOut';
import { isLiveSite } from './failures/report';

const MARK = '?from=reels';
let cameFromReels = false;

export function rememberReels(): void {
  cameFromReels = true;
}

/** The next learner of this tab did not come from there. */
export function forgetReels(): void {
  cameFromReels = false;
}

/** The query of the page to come back to after signing in. */
export function returnSearch(search: string): string {
  return search || (cameFromReels && !isAnalyticsOff() ? MARK : '');
}

function count(): void {
  cameFromReels = false;
  if (!isLiveSite() || isAnalyticsOff()) return;
  void import('@/lib/supabase')
    .then(({ supabase }) => supabase?.rpc('count_sign_up', { p_source: 'reels' }))
    .catch(() => {});
}

/** After the sign-up form. An address that already has an account comes back without an identity. */
export function countEmailSignUp(user: User | null | undefined): void {
  if (cameFromReels && user?.identities?.length) count();
}

const FIRST_SIGN_IN_MS = 60_000;

/** Back from Google or GitHub, which create the account at the first sign-in. */
export function countProviderSignUp(user: User, backTo: string | null): void {
  if (!backTo?.endsWith(MARK) || user.app_metadata?.provider === 'email') return;
  const age = Date.parse(user.last_sign_in_at ?? '') - Date.parse(user.created_at);
  if (age < FIRST_SIGN_IN_MS) count();
}
