#requires -Version 7
<#
  Mise en service de Moodle (LTI 1.3, ADR-011), sur le PC de Thierry. Gratuit : Supabase et
  Vercel restent dans leurs offres actuelles.

  1. Applique en prod, dans l'ordre, les migrations 046, 050, 052, 053, 055, 056 et 057
     (Supabase Management API, jeton DevContext). Une migration déjà présente est sautée.
  2. Fait générer le secret des tickets PAR LA BASE (Vault « lti_ticket_hmac »).
  3. Génère la clé de l'outil (RSA 2048, PKCS#8) en mémoire sur ce PC.
  4. Pose dans Vercel (Production) : LTI_SECRET (= le secret Vault), LTI_TOOL_PRIVATE_KEY,
     LTI_ENABLED=true, VITE_LTI_ENABLED=true.
  Aucun secret n'est affiché, écrit sur le disque ni mis dans le presse-papiers.

  Lancement, dans le dossier du dépôt, après `work perso -NoCd` :
    git fetch origin main
    git show origin/main:scripts/ops/enable-lti.ps1 | Set-Content -Encoding utf8 $env:TEMP\tl-lti.ps1
    pwsh -ExecutionPolicy Bypass -File $env:TEMP\tl-lti.ps1

  Rejouable : les migrations déjà là sont sautées et le secret Vault existant est repris tel quel.
  -Rotate crée un nouveau secret : les liaisons Moodle échouent alors jusqu'au redéploiement.
  La clé de l'outil est toujours nouvelle (Moodle relit la clé publique par son URL).
  Retour en arrière : mettre LTI_ENABLED et VITE_LTI_ENABLED à false et redéployer.
#>
param([switch]$Rotate)
$ErrorActionPreference = 'Stop'
# Un profil qui ferait échouer toute commande native arrêterait « vercel env rm » d'une variable absente.
$PSNativeCommandUseErrorActionPreference = $false
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new()
$project = 'jdnukbpkjyyyjpuwgxhv'

if (-not $env:SUPABASE_ACCESS_TOKEN) { throw "SUPABASE_ACCESS_TOKEN absent : lance d'abord « work perso -NoCd » dans cette fenêtre." }
if (-not (Get-Command vercel -ErrorAction SilentlyContinue)) { throw 'La commande vercel est introuvable.' }
# Projet Vercel visé explicitement (identifiants publics, pas des secrets).
$env:VERCEL_ORG_ID = 'team_1OqGNo4IePhrMgU0nfCnuqyK'
$env:VERCEL_PROJECT_ID = 'prj_mfBbwmor5DhN57SEasB1RtYAFE5m'
# Garde-fou DevContext : autorisé pour CE processus seulement (disparaît à la fin du script).
$env:DEVCTX_ALLOW_VERCEL = '1'

$uri = "https://api.supabase.com/v1/projects/$project/database/query"
$headers = @{ Authorization = "Bearer $($env:SUPABASE_ACCESS_TOKEN)" }
function Invoke-Sql([string]$sql) {
  $body = @{ query = $sql } | ConvertTo-Json -Compress
  Invoke-RestMethod -Method Post -Uri $uri -Headers $headers -ContentType 'application/json; charset=utf-8' `
    -Body ([System.Text.Encoding]::UTF8.GetBytes($body))
}
function Test-Sql([string]$sql) { (Invoke-Sql "select ($sql) as ok")[0].ok -eq $true }

# ── 1. Migrations, dans l'ordre ───────────────────────────────────────────────
# Chaque migration part en une seule requête : Postgres l'exécute d'un bloc (tout ou rien).
$migrations = [ordered]@{
  '046_lti_platforms.sql'           = "to_regclass('public.lti_platforms') is not null"
  '050_lti_account_links.sql'       = "to_regclass('public.lti_account_links') is not null"
  '052_lti_link_repair.sql'         = "to_regclass('public.lti_link_takeovers') is not null"
  '053_lti_course_classes.sql'      = "exists (select 1 from pg_proc where proname = 'link_lti_course' and pronamespace = 'public'::regnamespace)"
  '055_lti_ags_targets.sql'         = "to_regclass('public.lti_ags_targets') is not null"
  '056_lti_grade_targets.sql'       = "exists (select 1 from pg_proc where proname = 'my_lti_grade_targets' and pronamespace = 'public'::regnamespace)"
  '057_lti_registry_hardening.sql'  = "exists (select 1 from pg_constraint where conname = 'lti_platforms_urls_same_host')"
}
# 055 à 057 comptent sur 054 (droits par défaut fermés) : la vérifier d'abord.
$grants054 = @"
not exists (select 1 from pg_default_acl d join pg_namespace n on n.oid = d.defaclnamespace,
  aclexplode(d.defaclacl) a
  where n.nspname = 'public' and d.defaclobjtype = 'r' and d.defaclrole = 'postgres'::regrole
    and a.grantee in ('anon'::regrole, 'authenticated'::regrole))
"@
if (-not (Test-Sql $grants054)) { throw 'La migration 054 (droits par défaut fermés) ne semble pas appliquée. Arrêt, préviens Claude.' }
git fetch -q origin main
$i = 0
foreach ($name in $migrations.Keys) {
  $i++
  $marker = $migrations[$name]
  if (Test-Sql $marker) { Write-Host "1/4 ($i/7) $name déjà présente, sautée." -ForegroundColor DarkGray; continue }
  $sql = (git show "origin/main:supabase/migrations/$name") -join "`n"
  if (-not $sql) { throw "Migration $name introuvable sur origin/main." }
  Invoke-Sql $sql | Out-Null
  if (-not (Test-Sql $marker)) { throw "Migration $name appliquée mais introuvable ensuite. Arrêt, préviens Claude." }
  Write-Host "1/4 ($i/7) $name appliquée et vérifiée." -ForegroundColor Green
}

# ── 2. Secret des tickets, généré dans Vault (jamais affiché) ─────────────────
$have = Test-Sql "exists (select 1 from vault.secrets where name = 'lti_ticket_hmac')"
if ($Rotate -or -not $have) {
Invoke-Sql @"
delete from vault.secrets where name = 'lti_ticket_hmac';
select vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'lti_ticket_hmac', 'ADR-011 LTI tickets (= LTI_SECRET)');
"@ | Out-Null
}
$secret = (Invoke-Sql "select decrypted_secret as s from vault.decrypted_secrets where name = 'lti_ticket_hmac'")[0].s
if (-not $secret -or $secret -notmatch '^[0-9a-f]{64}$') { throw 'Secret Vault absent ou inattendu.' }
Write-Host '2/4 Secret des tickets prêt dans Supabase Vault (non affiché).' -ForegroundColor Green

# ── 3. Clé de l'outil, en mémoire ─────────────────────────────────────────────
$rsa = [System.Security.Cryptography.RSA]::Create(2048)
# Sur une seule ligne, « \n » littéraux : le serveur les remet en retours à la ligne (readToolKey).
$key = ($rsa.ExportPkcs8PrivateKeyPem() -replace "`r?`n", '\n')
$rsa.Dispose()
if ($key -notmatch '^-----BEGIN PRIVATE KEY-----\\n') { throw 'Clé générée inattendue.' }
Write-Host '3/4 Clé RSA 2048 de l''outil générée (non affichée).' -ForegroundColor Green

# ── 4. Variables Vercel (Production) ─────────────────────────────────────────
function Set-VercelEnv([string]$name, [string]$value, [switch]$Sensitive) {
  vercel env rm $name production --yes 2>&1 | Out-Null   # absente : pas grave
  # « --value=… » : la valeur de la clé commence par des tirets, qu'un « --value … » séparé
  # pourrait lire comme une option ; par un tuyau PowerShell, Vercel reçoit une valeur vide.
  if ($Sensitive) { vercel env add $name production "--value=$value" --sensitive --yes 2>&1 | Out-Null }
  else { vercel env add $name production "--value=$value" --yes 2>&1 | Out-Null }
  if ($LASTEXITCODE -ne 0) { throw "vercel env add $name a échoué (code $LASTEXITCODE). Rien n'a été affiché ; relance le script (il reprend où il faut) ou préviens Claude." }
}
Set-VercelEnv 'LTI_SECRET' $secret -Sensitive
Set-VercelEnv 'LTI_TOOL_PRIVATE_KEY' $key -Sensitive
$secret = $null; $key = $null
Set-VercelEnv 'LTI_ENABLED' 'true'
Set-VercelEnv 'VITE_LTI_ENABLED' 'true'
Write-Host '4/4 Variables posées dans Vercel (Production).' -ForegroundColor Green
Write-Host 'Terminé. Claude redéploie la prod et vérifie.' -ForegroundColor Cyan
