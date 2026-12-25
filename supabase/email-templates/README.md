# Sign-in emails

The emails Supabase Auth sends for Terminal Learning. This folder is the source: the dashboard holds a copy.

| File | Supabase template | Subject |
|---|---|---|
| `confirmation.html` | Confirm sign up | `Confirme ton adresse · Confirm your address` |
| `recovery.html` | Reset password | `Choisis un nouveau mot de passe · Choose a new password` |

French first, then English, in one message: Supabase keeps one template per email, and an account has no language.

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
- Once SMTP is on, raise the hourly limit in Authentication → Rate Limits: a class of 25 signs up within minutes. The free Resend plan stops at 100 emails a day.
- In Resend, leave click and open tracking off: tracking rewrites the link and records who opened it.
