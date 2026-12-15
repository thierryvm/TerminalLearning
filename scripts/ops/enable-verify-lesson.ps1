#requires -Version 7
<#
  Mise en service de la réussite vérifiée (ADR-010, brique 2), sur le PC de Thierry.

  1. Applique la migration 041 en prod (Supabase Management API, jeton DevContext).
  2. Fait générer le secret PAR LA BASE (Vault), le relit sans jamais l'afficher.
  3. Le copie dans le presse-papiers, pour un collage exact dans Vercel
     (VERIFY_LESSON_SECRET, Production). Rien n'est affiché à l'écran.

  Lancement, dans le dossier du dépôt, après `work perso -NoCd` :
    git fetch origin main
    git show origin/main:scripts/ops/enable-verify-lesson.ps1 | Set-Content -Encoding utf8 $env:TEMP\tl-verify.ps1
    pwsh -ExecutionPolicy Bypass -File $env:TEMP\tl-verify.ps1

  Rejouable sans danger : la migration est idempotente ; un nouveau secret remplace l'ancien
  (il faut alors le recoller dans Vercel).
#>
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new()
$project = 'jdnukbpkjyyyjpuwgxhv'

if (-not $env:SUPABASE_ACCESS_TOKEN) {
  throw "SUPABASE_ACCESS_TOKEN absent : lance d'abord « work perso -NoCd » dans cette fenêtre."
}
$uri = "https://api.supabase.com/v1/projects/$project/database/query"
$headers = @{ Authorization = "Bearer $($env:SUPABASE_ACCESS_TOKEN)" }
function Invoke-Sql([string]$sql) {
  $body = @{ query = $sql } | ConvertTo-Json -Compress
  Invoke-RestMethod -Method Post -Uri $uri -Headers $headers -ContentType 'application/json; charset=utf-8' `
    -Body ([System.Text.Encoding]::UTF8.GetBytes($body))
}

# ── 1. Migration 041 ──────────────────────────────────────────────────────────
git fetch -q origin main
$migration = (git show origin/main:supabase/migrations/041_verified_lesson_pass.sql) -join "`n"
if ($migration -notmatch 'record_verified_pass') { throw 'Migration 041 introuvable sur origin/main.' }
Invoke-Sql $migration | Out-Null
$check = Invoke-Sql @"
select
  (select count(*)::int from information_schema.columns
    where table_schema = 'public' and table_name = 'progress' and column_name in ('verified_at', 'verified_env')) as cols,
  (select count(*)::int from pg_proc where proname = 'record_verified_pass') as fn,
  (select count(*)::int from pg_trigger where tgname = 'guard_progress_verified_trigger') as trg
"@
if ($check[0].cols -ne 2 -or $check[0].fn -ne 1 -or $check[0].trg -ne 1) { throw "Migration 041 incomplète : $($check | ConvertTo-Json -Compress)" }
Write-Host '1/3 Migration 041 appliquée et vérifiée.' -ForegroundColor Green

# ── 2. Secret généré dans Vault (jamais affiché) ─────────────────────────────
Invoke-Sql @"
delete from vault.secrets where name = 'verify_lesson_hmac';
select vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'verify_lesson_hmac', 'ADR-010 api/verify-lesson');
"@ | Out-Null
$secret = (Invoke-Sql "select decrypted_secret as s from vault.decrypted_secrets where name = 'verify_lesson_hmac'")[0].s
if (-not $secret -or $secret.Length -lt 32) { throw 'Le secret Vault est absent ou trop court.' }
Write-Host '2/3 Secret créé dans Supabase Vault (64 caractères, non affiché).' -ForegroundColor Green

# ── 3. Le même secret dans Vercel (collage exact, sans retour à la ligne) ───
Set-Clipboard -Value $secret
Write-Host '3/3 Secret copié dans ton presse-papiers. À coller dans Vercel :' -ForegroundColor Yellow
Write-Host '    vercel.com > terminal-learning > Settings > Environment Variables'
Write-Host '    Key = VERIFY_LESSON_SECRET   Value = Ctrl+V   Environments = Production   (Sensitive coché)   Save'
Write-Host '    Puis vide le presse-papiers :  Set-Clipboard -Value $null'
$secret = $null
Write-Host 'Terminé. Dis à Claude « c''est fait » : il redéploie la prod et teste.' -ForegroundColor Cyan
