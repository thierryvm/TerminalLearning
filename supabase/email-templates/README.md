# Sign-in emails

The emails Supabase Auth sends for Terminal Learning. This folder is the source: the dashboard holds a copy.

| File | Supabase template | Subject |
|---|---|---|
| `confirmation.html` | Confirm sign up | `Confirme ton adresse · Confirm your address` |
| `recovery.html` | Reset password | `Choisis un nouveau mot de passe · Choose a new password` |

French first, then English, in one message: Supabase keeps one template per email, and an account has no language.

## The link

`https://terminallearning.dev/auth/callback#signup=<token>` or `#recovery=<token>`, read by `src/lib/auth/emailLink.ts`. Not Supabase's own `{{ .ConfirmationURL }}`, for three reasons:

- with PKCE, that one stops working five minutes after the request, and outside the browser that asked;
- school mailboxes open links to check them, which would use it up. Ours waits for a press on a button;
- whoever opens a new account elsewhere than where it was created chooses its password. Someone who signed up with another person's address is then shut out.

## Change a text

1. Edit the file here. `src/test/emailTemplates.test.ts` checks it.
2. After the merge, paste it into Supabase → Authentication → Emails → Templates, and check the preview.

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
- Authentication → URL Configuration: exact addresses only, never a wildcard. A sign-in code sent to an address we do not own gives the account away.
- In Resend, leave click and open tracking off: tracking rewrites the link and records who opened it.
