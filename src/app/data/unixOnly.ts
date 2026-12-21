/** Unix commands Windows does not have, and what to type in PowerShell instead. */
export const UNIX_ONLY: ReadonlyMap<string, string> = new Map([
  ['grep', 'Select-String "notes" documents\\notes.txt'],
  ['head', 'Get-Content documents\\notes.txt -TotalCount 10'],
  ['tail', 'Get-Content documents\\notes.txt -Tail 10'],
  ['wc', 'Get-Content documents\\notes.txt | Measure-Object -Line'],
  ['touch', 'New-Item memo.txt'],
  ['chmod', 'icacls documents\\notes.txt'],
  ['env', 'Get-ChildItem Env:'],
  ['printenv', 'Get-ChildItem Env:'],
  ['export', '$env:EDITOR = "code"'],
  ['source', '. .\\script.ps1'],
  ['top', 'Get-Process'],
  ['htop', 'Get-Process'],
  ['jobs', 'Get-Job'],
  ['crontab', 'Get-ScheduledTask'],
]);
