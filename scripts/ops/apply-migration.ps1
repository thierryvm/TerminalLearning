#requires -Version 7
<#
  Applique UNE migration Supabase en prod, telle qu'elle est sur origin/main,
  par la Management API (jeton DevContext). Rien d'autre.

  Lancement, dans le dossier du dépôt, après `work perso -NoCd` :
    git fetch origin main
    git show origin/main:scripts/ops/apply-migration.ps1 | Set-Content -Encoding utf8 $env:TEMP\tl-migrate.ps1
    pwsh -ExecutionPolicy Bypass -File $env:TEMP\tl-migrate.ps1 042_class_progress_verified.sql

  Optionnel : -Check "<requête SQL>" qui doit renvoyer une ligne avec ok = true.
#>
param(
  [Parameter(Mandatory)][ValidatePattern('^\d{3}[a-z]?_[a-z0-9_]+\.sql$')][string]$Name,
  [string]$Check
)
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new()
$project = 'jdnukbpkjyyyjpuwgxhv'
if (-not $env:SUPABASE_ACCESS_TOKEN) { throw "SUPABASE_ACCESS_TOKEN absent : lance d'abord « work perso -NoCd » dans cette fenêtre." }
$uri = "https://api.supabase.com/v1/projects/$project/database/query"
$headers = @{ Authorization = "Bearer $($env:SUPABASE_ACCESS_TOKEN)" }
function Invoke-Sql([string]$sql) {
  $body = @{ query = $sql } | ConvertTo-Json -Compress
  Invoke-RestMethod -Method Post -Uri $uri -Headers $headers -ContentType 'application/json; charset=utf-8' `
    -Body ([System.Text.Encoding]::UTF8.GetBytes($body))
}

git fetch -q origin main
$sql = (git show "origin/main:supabase/migrations/$Name") -join "`n"
if (-not $sql) { throw "Migration $Name introuvable sur origin/main." }
Invoke-Sql $sql | Out-Null
Write-Host "1/2 Migration $Name appliquée." -ForegroundColor Green
if ($Check) {
  $r = Invoke-Sql $Check
  if ($r[0].ok -ne $true) { throw "Vérification échouée : $($r | ConvertTo-Json -Compress)" }
  Write-Host '2/2 Vérification OK.' -ForegroundColor Green
} else {
  Write-Host '2/2 (pas de vérification demandée)' -ForegroundColor DarkGray
}
Write-Host 'Terminé. Dis à Claude « fait ».' -ForegroundColor Cyan
