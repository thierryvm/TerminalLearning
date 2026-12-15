#requires -Version 7
<#
  Recopie le secret de la réussite vérifiée (Supabase Vault « verify_lesson_hmac »)
  dans la variable Vercel VERIFY_LESSON_SECRET (Production), SANS presse-papiers.

  Pourquoi : la 1re mise en service passait par le presse-papiers ; copier la commande
  Vercel l'a écrasé, et Vercel a reçu autre chose que le secret (le serveur répondait 403).
  Ici le secret va de Vault à Vercel en mémoire : jamais affiché, jamais dans le presse-papiers.

  Lancement, dans n'importe quel dossier, après `work perso -NoCd` :
    git fetch origin claude/project-thread-cca19a
    git show origin/claude/project-thread-cca19a:scripts/ops/sync-verify-secret.ps1 | Set-Content -Encoding utf8 $env:TEMP\tl-sync.ps1
    pwsh -ExecutionPolicy Bypass -File $env:TEMP\tl-sync.ps1

  Ne régénère PAS le secret : il recopie celui que la base possède déjà.
#>
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new()
$project = 'jdnukbpkjyyyjpuwgxhv'

if (-not $env:SUPABASE_ACCESS_TOKEN) {
  throw "SUPABASE_ACCESS_TOKEN absent : lance d'abord « work perso -NoCd » dans cette fenêtre."
}
if (-not (Get-Command vercel -ErrorAction SilentlyContinue)) { throw 'La commande vercel est introuvable.' }
# Projet Vercel visé explicitement (identifiants publics, pas des secrets) : pas besoin de `vercel link`.
$env:VERCEL_ORG_ID = 'team_1OqGNo4IePhrMgU0nfCnuqyK'
$env:VERCEL_PROJECT_ID = 'prj_mfBbwmor5DhN57SEasB1RtYAFE5m'

# ── 1. Lire le secret dans Vault (non affiché) ───────────────────────────────
$uri = "https://api.supabase.com/v1/projects/$project/database/query"
$headers = @{ Authorization = "Bearer $($env:SUPABASE_ACCESS_TOKEN)" }
$body = @{ query = "select decrypted_secret as s from vault.decrypted_secrets where name = 'verify_lesson_hmac'" } | ConvertTo-Json -Compress
$rows = Invoke-RestMethod -Method Post -Uri $uri -Headers $headers -ContentType 'application/json; charset=utf-8' -Body ([System.Text.Encoding]::UTF8.GetBytes($body))
$secret = $rows[0].s
if (-not $secret -or $secret -notmatch '^[0-9a-f]{64}$') { throw 'Secret Vault absent ou inattendu (64 caractères hexadécimaux attendus).' }
Write-Host '1/2 Secret lu dans Supabase Vault (non affiché).' -ForegroundColor Green

# ── 2. Remplacer la variable Vercel (Production) ─────────────────────────────
vercel env rm VERIFY_LESSON_SECRET production --yes 2>&1 | Out-Null   # absente : pas grave
# --value et non l'entrée standard : par un tuyau PowerShell, Vercel a reçu une valeur vide
# (l'API répondait 503). La valeur n'apparaît que dans la ligne de commande locale, le temps de l'appel.
vercel env add VERIFY_LESSON_SECRET production --value $secret --sensitive --yes 2>&1 | Out-Null
$ok = $LASTEXITCODE -eq 0
$secret = $null
if (-not $ok) { throw "vercel env add a échoué (code $LASTEXITCODE). Rien n'a été affiché ; relance ou préviens Claude." }
Write-Host '2/2 VERIFY_LESSON_SECRET remplacée dans Vercel (Production).' -ForegroundColor Green
Write-Host 'Terminé. Dis à Claude « fait » : il redéploie la prod, puis tu relances le test.' -ForegroundColor Cyan
