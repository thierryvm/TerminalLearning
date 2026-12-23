import { describe, expect, it } from 'vitest';
import { createInitialState, processCommand } from '@/app/data/terminalEngine';

/**
 * Services, against PowerShell 7.6.11 on a real Windows 11 (23 December 2026).
 * Only the names on display differ: that Windows was in French.
 */
function run(...lines: string[]) {
  let state = createInitialState('windows');
  let shown: string[] = [];
  let failed = false;
  for (const line of lines) {
    const out = processCommand(state, line, 'windows');
    state = out.newState;
    shown = out.lines.map((l) => l.text.trimEnd());
    failed = out.lines.some((l) => l.type === 'error');
  }
  return { text: shown.join('\n').trim(), failed };
}
const HEAD = 'Status   Name               DisplayName\n------   ----               -----------\n';

describe('Windows services', () => {
  it.each([
    ['Get-Service Spooler', `${HEAD}Running  Spooler            Print Spooler`],
    ['Get-Service Spooler,Themes,wuauserv', `${HEAD}Running  Spooler            Print Spooler\nRunning  Themes             Themes\nStopped  wuauserv           Windows Update`],
    ['Get-Service Spooler | Select-Object Name,Status,StartType', 'Name     Status StartType\n----     ------ ---------\nSpooler Running Automatic'],
    ['(Get-Service Spooler).Status', 'Running'],
    ['Start-Service Spooler -WhatIf', 'What if: Performing the operation "Start-Service" on target "Print Spooler (Spooler)".'],
    ['Stop-Service Spooler -WhatIf', 'What if: Performing the operation "Stop-Service" on target "Print Spooler (Spooler)".'],
    ['Restart-Service Spooler -WhatIf', 'What if: Performing the operation "Restart-Service" on target "Print Spooler (Spooler)".'],
    ['Set-Service Spooler -StartupType Automatic -WhatIf', 'What if: Performing the operation "Set-Service" on target "Print Spooler (Spooler)".'],
  ])('%s', (line, expected) => expect(run(line)).toEqual({ text: expected, failed: false }));

  it.each(['Get-Service', 'Start-Service'])('%s says when a service does not exist', (cmdlet) => {
    expect(run(`${cmdlet} nexistepas`)).toEqual({ text: `${cmdlet}: Cannot find any service with service name 'nexistepas'.`, failed: true });
  });

  it('stops, starts and sets a service, in several ways', () => {
    const status = '(Get-Service Spooler).Status';
    expect(run('Stop-Service Spooler', status).text).toBe('Stopped');
    expect(run('Stop-Service Spooler', 'Get-Service Spooler | Start-Service', status).text).toBe('Running');
    expect(run('spsv spooler', "Get-Service | Where-Object { $_.Status -eq 'Stopped' -and $_.StartType -eq 'Automatic' } | Start-Service", status).text).toBe('Running');
    expect(run('Stop-Service Spooler -WhatIf', status).text).toBe('Running');
    expect(run('Set-Service Spooler -Status Stopped -StartupType Disabled', status).text).toBe('Stopped');
    expect(run('Set-Service Spooler -Status Stopped -StartupType Disabled', 'Start-Service Spooler').failed).toBe(true);
  });

  it('sorts by the state, stopped first, as the number behind it does', () => {
    expect(run('Get-Service Spooler,wuauserv | Sort-Object Status').text).toBe(`${HEAD}Stopped  wuauserv           Windows Update\nRunning  Spooler            Print Spooler`);
  });

  it('does not exist outside PowerShell', () => {
    expect(processCommand(createInitialState('linux'), 'Get-Service', 'linux').lines[0].text).toMatch(/commande introuvable|not found/);
  });
});
