/**
 * generate-sitemap.mjs
 *
 * Generates public/sitemap.xml with the current build date as lastmod.
 * Run via: node scripts/generate-sitemap.mjs
 * Hooked into `prebuild` so Vercel always deploys a fresh sitemap.
 *
 * Single source of truth for sitemap URLs — edit SITEMAP_URLS below
 * when adding/removing routes. This avoids duplication between sitemap.xml
 * and other places (JSON-LD, router) that reference the same lesson URLs.
 */

import { writeFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const today = new Date().toISOString().slice(0, 10);
const BASE = 'https://terminallearning.dev';

/**
 * URL config — single source of truth for sitemap entries.
 * Each entry: { path, changefreq, priority, isLandingPage? }
 */
const SITEMAP_URLS = [
  // Static pages
  { path: '/',              changefreq: 'weekly',  priority: '1.0', isLanding: true },
  { path: '/en',            changefreq: 'monthly', priority: '0.8' },
  { path: '/app',           changefreq: 'weekly',  priority: '0.9' },
  { path: '/app/reference', changefreq: 'monthly', priority: '0.7' },
  { path: '/parcours',      changefreq: 'monthly', priority: '0.8' },
  { path: '/en/parcours',   changefreq: 'monthly', priority: '0.7' },
  { path: '/et-apres',      changefreq: 'monthly', priority: '0.7' },
  { path: '/en/et-apres',   changefreq: 'monthly', priority: '0.6' },
  { path: '/guide-enseignant', changefreq: 'monthly', priority: '0.7' },
  { path: '/en/guide-enseignant', changefreq: 'monthly', priority: '0.6' },
  { path: '/reels',         changefreq: 'monthly', priority: '0.5' },
  { path: '/en/reels',      changefreq: 'monthly', priority: '0.5' },
  { path: '/changelog',     changefreq: 'weekly',  priority: '0.6' },
  { path: '/en/changelog',  changefreq: 'weekly',  priority: '0.6' },
  { path: '/story',         changefreq: 'weekly',  priority: '0.6' },
  { path: '/en/story',      changefreq: 'weekly',  priority: '0.6' },
  { path: '/bd',            changefreq: 'monthly', priority: '0.7' },
  { path: '/en/bd',         changefreq: 'monthly', priority: '0.7' },
  { path: '/privacy',       changefreq: 'yearly',  priority: '0.3' },
  { path: '/en/privacy',    changefreq: 'yearly',  priority: '0.3' },
  { path: '/mentions-legales', changefreq: 'yearly', priority: '0.3' },
  { path: '/en/mentions-legales', changefreq: 'yearly', priority: '0.3' },
  { path: '/conditions', changefreq: 'yearly', priority: '0.3' },
  { path: '/en/conditions', changefreq: 'yearly', priority: '0.3' },

  // Module: Navigation
  { path: '/app/learn/navigation/orientation', changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/navigation/pwd',         changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/navigation/ls',          changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/navigation/ls-la',       changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/navigation/command-anatomy', changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/navigation/cd',          changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/navigation/mission-navigation',                                                      changefreq: 'monthly', priority: '0.8' },

  // Module: Fichiers & Dossiers
  { path: '/app/learn/fichiers/mkdir', changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/fichiers/touch', changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/fichiers/cp',    changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/fichiers/mv',    changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/fichiers/rm',    changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/fichiers/arborescence', changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/fichiers/espace-disque', changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/fichiers/tar', changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/fichiers/zip', changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/fichiers/find', changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/fichiers/mission-fichiers', changefreq: 'monthly', priority: '0.8' },

  // Module: Lecture de fichiers
  { path: '/app/learn/lecture/cat',      changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/lecture/less',                       changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/lecture/head-tail', changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/lecture/grep',     changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/lecture/wc',       changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/lecture/sort',       changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/lecture/uniq',       changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/lecture/cut',       changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/lecture/diff',       changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/lecture/mission-lecture',       changefreq: 'monthly', priority: '0.8' },

  // Module: Permissions
  { path: '/app/learn/permissions/comprendre-permissions', changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/permissions/chmod',                  changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/permissions/droits-dossiers',        changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/permissions/chown',                  changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/permissions/sudo',                   changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/permissions/suid-sgid-sticky',       changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/permissions/security-permissions',   changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/permissions/mission-permissions',                                                      changefreq: 'monthly', priority: '0.8' },

  // Module: Processus
  { path: '/app/learn/processus/ps',         changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/processus/kill',       changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/processus/top',        changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/processus/background', changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/processus/mission-processus',                                                      changefreq: 'monthly', priority: '0.8' },

  // Module: Redirection & Pipes
  { path: '/app/learn/redirection/redirection-sortie', changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/redirection/pipes',               changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/redirection/stderr',              changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/redirection/tee',                 changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/redirection/mission-redirection',                                                      changefreq: 'monthly', priority: '0.8' },

  // Module: Vérifier avant de lancer
  { path: '/app/learn/verifier/effacer-large', changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/verifier/ecraser', changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/verifier/commande-a-coller', changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/verifier/ia-dev-capacites', changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/verifier/ia-dev-limites', changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/verifier/ia-dev-valider', changefreq: 'monthly', priority: '0.8' },

  // Module: Variables & Scripts
  { path: '/app/learn/variables/env-vars',      changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/variables/path-variable', changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/variables/shell-config',  changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/variables/shell-history', changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/variables/dotenv',        changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/variables/scripts',       changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/variables/cron',          changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/variables/mission-variables',                                                      changefreq: 'monthly', priority: '0.8' },

  // Module: Scripts & automatisation
  { path: '/app/learn/scripts/conditions',              changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/scripts/boucles',                 changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/scripts/arguments',               changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/scripts/renommer',                changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/scripts/lire-une-liste',          changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/scripts/mission-scripts',         changefreq: 'monthly', priority: '0.8' },

  // Module: Données & calculs
  { path: '/app/learn/donnees/remplacer',               changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/donnees/colonnes',                changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/donnees/calculer',                changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/donnees/mission-donnees',         changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/donnees/python',                  changefreq: 'monthly', priority: '0.8' },

  // Module: Personnaliser son terminal
  { path: '/app/learn/personnaliser/raccourcis',         changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/personnaliser/invite',             changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/personnaliser/themes',             changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/personnaliser/theme-perso',        changefreq: 'monthly', priority: '0.8' },

  // Module: Réseau & SSH
  { path: '/app/learn/reseau/ping', changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/reseau/curl', changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/reseau/wget', changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/reseau/dns',  changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/reseau/ssh',  changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/reseau/scp',  changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/reseau/mission-mise-en-ligne',                                                      changefreq: 'monthly', priority: '0.8' },

  // Module: Dépanner un poste
  { path: '/app/learn/depannage/fiche-du-poste',  changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/depannage/panne-reseau',    changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/depannage/services',        changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/depannage/mission-poste',   changefreq: 'monthly', priority: '0.8' },

  // Module: Administrer un système
  { path: '/app/learn/administrer/paquets',           changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/administrer/comptes',           changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/administrer/groupes',           changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/administrer/editeur-nano',      changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/administrer/editeur-vim',       changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/administrer/mission-systeme',   changefreq: 'monthly', priority: '0.8' },

  // Module: Git Fondamentaux
  { path: '/app/learn/git/git-init',             changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/git/git-config',           changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/git/git-add-commit',       changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/git/git-status-log',       changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/git/git-diff-gitignore',   changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/git/git-undo',             changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/git/git-branch',           changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/git/git-merge',            changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/git/git-stash',            changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/git/git-history',          changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/git/mission-git',                                                      changefreq: 'monthly', priority: '0.8' },

  // Module: GitHub & Collaboration
  { path: '/app/learn/github-collaboration/git-remote',       changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/github-collaboration/git-push-pull',    changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/github-collaboration/git-fetch-clone',  changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/github-collaboration/cloner-projet',     changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/github-collaboration/envoi-refuse',      changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/github-collaboration/pull-requests',    changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/github-collaboration/relire-pull-request', changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/github-collaboration/merge-strategies', changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/github-collaboration/conflicts',        changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/github-collaboration/github-actions',   changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/github-collaboration/mission-github',                                                      changefreq: 'monthly', priority: '0.8' },

  // Module: L'IA comme outil dev
  { path: '/app/learn/ia-dev/ia-dev-intro',           changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/ia-dev/ia-dev-prompts-basics',  changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/ia-dev/ia-dev-prompts-avances', changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/ia-dev/ia-dev-debug',           changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/ia-dev/ia-dev-securite',        changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/ia-dev/ia-dev-claude-cli',      changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/ia-dev/ia-dev-metiers',         changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/ia-dev/ia-dev-posture',         changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/ia-dev/ia-dev-workflow',        changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/securite-offensive/methode-pentest',          changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/securite-offensive/reconnaissance',           changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/securite-offensive/chasse-aux-secrets',       changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/securite-offensive/encoder-hacher-chiffrer',  changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/securite-offensive/elevation-privileges',     changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/securite-offensive/web-ligne-de-commande',    changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/securite-offensive/durcir-une-machine',       changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/securite-offensive/rapport-pentest',          changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/securite-offensive/mission-atelier-soir',     changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/journaux/lire-un-journal',                    changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/journaux/connexions',                         changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/journaux/force-brute',                        changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/journaux/journal-web',                        changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/journaux/mission-enquete',                    changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/journaux/mission-atelier-matin',              changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/securite-reseau/adresses-reseau',               changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/securite-reseau/ports-exposes',                 changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/securite-reseau/dns-domaines-trompeurs',        changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/securite-reseau/empreinte-serveur',             changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/securite-reseau/pare-feu',                      changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/securite-reseau/mission-reseau',                changefreq: 'monthly', priority: '0.8' },
  { path: '/app/learn/securite-reseau/pc-pirate',                     changefreq: 'monthly', priority: '0.8' },
];

function renderUrl({ path, changefreq, priority, isLanding }) {
  const loc = `${BASE}${path}`;
  const imageBlock = isLanding
    ? `
    <image:image>
      <image:loc>${BASE}/og-image-v3.png</image:loc>
      <image:title>Terminal Learning — Apprends le terminal pas à pas</image:title>
      <image:caption>Maîtrise le terminal pas à pas, avec un terminal qui répond à pwd et ls</image:caption>
    </image:image>`
    : '';
  return `  <url>
    <loc>${loc}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>${imageBlock}
  </url>`;
}

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset
  xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
  xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"
>
${SITEMAP_URLS.map(renderUrl).join('\n\n')}
</urlset>
`;

const sitemapPath = resolve(root, 'public', 'sitemap.xml');
writeFileSync(sitemapPath, xml, 'utf-8');
console.log(`sitemap.xml generated (${SITEMAP_URLS.length} URLs, lastmod ${today}) ✅`);
