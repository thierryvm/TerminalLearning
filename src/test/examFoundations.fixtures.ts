/**
 * A model answer to the Fondations épreuve, per environment. These are the
 * commands that GNU bash 5 and PowerShell 7.7.1 ran on the same scenario
 * (20/12/2026) and that produced the deliverables the grader expects.
 */
import type { FoundationsScenario } from '@/app/data/exams/fondations';

export function foundationsSolution(s: FoundationsScenario, env: 'linux' | 'macos' | 'windows'): string[] {
  if (env === 'windows') {
    return [
      `cd ~/${s.site}`,
      'mkdir livraison',
      'Get-ChildItem docs',
      `Copy-Item docs/${s.docsDir}/consignes.txt livraison/`,
      `Move-Item ${s.draft} vieux/`,
      `Remove-Item ${s.tmp}`,
      '(Select-String ERREUR journal.log).Count > livraison/erreurs.txt',
      'Get-Content journal.log -TotalCount 3 > livraison/debut.txt',
      '$env:CHANTIER_VERSION > livraison/version.txt',
    ];
  }
  return [
    `cd ~/${s.site}`,
    'mkdir livraison',
    'ls docs',
    `cp docs/${s.docsDir}/consignes.txt livraison/`,
    `mv ${s.draft} vieux/`,
    `rm ${s.tmp}`,
    'grep ERREUR journal.log | wc -l > livraison/erreurs.txt',
    'head -n 3 journal.log > livraison/debut.txt',
    'echo $CHANTIER_VERSION > livraison/version.txt',
  ];
}
