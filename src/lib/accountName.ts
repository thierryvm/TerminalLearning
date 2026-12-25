import type { User } from '@supabase/supabase-js';

/**
 * Where the name a person writes themself is kept in user_metadata. Google and
 * GitHub rewrite `full_name` at every sign-in; the database copies this key to
 * the profile that teachers read (migration 062).
 */
const CHOSEN_NAME_KEY = 'chosen_name';

type WithMetadata = Pick<User, 'user_metadata'> | null | undefined;

/** The name of the account: the one chosen here, else the provider's, else empty. */
export function accountName(user: WithMetadata): string {
  const meta = user?.user_metadata ?? {};
  for (const value of [meta[CHOSEN_NAME_KEY], meta.full_name, meta.user_name] as unknown[]) {
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return '';
}

/** What supabase.auth.updateUser() must receive to change that name. */
export function chosenName(name: string) {
  return { data: { [CHOSEN_NAME_KEY]: name } };
}
