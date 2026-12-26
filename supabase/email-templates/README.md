# Sign-in emails

The emails Supabase Auth sends for Terminal Learning. This folder is the source: the dashboard holds a copy.

| File | Supabase template | Subject |
|---|---|---|
| `confirmation.html` | Confirm sign up | `Confirme ton adresse · Confirm your address` |
| `recovery.html` | Reset password | `Choisis un nouveau mot de passe · Choose a new password` |
| `password_changed.html` | Security → Password changed | `Ton mot de passe est enregistré · Your password is saved` |
| `account_changed.html` | Security → every other alert | `La connexion à ton compte a changé · How you sign in has changed` |

The password alert also leaves after a sign-up, when the first password is saved: it must never sound like an attack.

French first, then English, in one message: Supabase keeps one template per email, and an account has no language.

## The link

`https://terminallearning.dev/auth/callback#signup=<token>` or `#recovery=<token>`, read by `src/lib/auth/emailLink.ts`. Not Supabase's own `{{ .ConfirmationURL }}`, for three reasons:

- with PKCE, that one stops working five minutes after the request, and outside the browser that asked;
- school mailboxes open links to check them, which would use it up. Ours waits for a press on a button;
- ours asks for the password first, and confirms the account with it (`NewPassword.tsx`). With Supabase's link, someone who signed up with another person's address could get in as soon as that person confirmed.

Migration 064 closes the last gap: confirming the address erases the password given at sign-up, in the same database statement. If the page is closed before the new one is saved, nobody can sign in with a password, and "Mot de passe oublié ?" gives the owner a new one. The same goes for an account confirmed by hand from the dashboard after a sign-up on the site. Order for a first installation: the site, then the templates, then the migration.

## Change a text

1. Edit the file here. `src/test/emailTemplates.test.ts` checks it.
2. Wait until production serves the merged version: an older site does not know a new link.
3. Paste the file into Supabase → Authentication → Emails → Templates, and check the preview.
4. Create a real account and ask for a new password, with a real mailbox.

The other templates (magic link, email change, invitation, reauthentication) are not used by the site. Magic links are turned off (Sign In / Providers → Email), but anyone signed in can ask for an email change. Keep them short, in both languages, without `{{ .ConfirmationURL }}`, `{{ .Token }}` or `{{ .TokenHash }}`. Migration 064 refuses the change of address even if a link gets out.

Never use `{{ .Data }}`: it holds what the person typed when signing up, so anyone could write their own message into an email sent in our name.

## Sending

Supabase → Authentication → Emails → SMTP Settings. Its built-in sender is meant for tests and allows two emails an hour, so Resend sends them.

| Field | Value |
|---|---|
| Sender email | `compte@terminallearning.dev` |
| Sender name | `Terminal Learning` |
| Host | `smtp.resend.com` |
| Port | `465` |
| Username | `resend` |
| Password | A Resend API key of its own: **Sending access**, limited to `terminallearning.dev`. Never written anywhere else. |

- The site's reports use another key (`RESEND_API_KEY` in Vercel), so either one can be revoked alone.
- Every key of the Resend account must be **Sending access**, and the account itself protected by two-factor sign-in: whoever can read the emails sent can open any account.
- Hourly limit, in Authentication → Rate Limits: 50, for a class of 25 that signs up within minutes. The free Resend plan stops at 100 emails a day, reports included: a robot could use them up. If it happens, turn on CAPTCHA in Supabase (needs `captchaToken` in the forms, the CSP and `/privacy`).
- Authentication → Multi-Factor: enrolment off while the site does not offer it. Someone who got into an account could otherwise lock its owner out with a second factor.
- Authentication → Rate Limits, verifications: a school shares one IP address, so at least 50 per 5 minutes.
- Authentication → Sign In / Providers → Email: OTP expiration 1800 seconds (30 minutes). On a shared computer, a link opened and not used stays in the browser's history until it expires.
- Same page: minimum password length 16, no required characters. Length protects better than a mix, and four random words are easy to remember. The site says the same number (`MIN_PASSWORD_LENGTH` in `src/lib/auth/authMessages.ts`) and refuses long but obvious ones (`aaaa…`). To lower the number or drop a requirement, change Supabase first, then the site; to ask for more, the site first. Otherwise the site advises a password that the server refuses.
- Same page: manual linking off, secure email change on.
- Authentication → URL Configuration: exact addresses only, never a wildcard. A sign-in code sent to an address we do not own gives the account away.
- In Resend, leave click and open tracking off: tracking rewrites the link and records who opened it.
