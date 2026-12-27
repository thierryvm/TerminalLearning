/**
 * The two missions of the Atelier Verdier replayed like a learner would: other
 * right ways, wrong answers, steps in the wrong order, on the three systems.
 */
import { describe, expect, it } from 'vitest';
import { SHARE_PATH } from '@/app/data/atelierSetup';
import { curriculum, type EnvId, type Exercise } from '@/app/data/curriculum';
import { progressExercise } from '@/app/data/exerciseSteps';
import { LESSON_SOLUTIONS } from '@/app/data/lessonSolutions';
import { createInitialState, processCommand, type TerminalState } from '@/app/data/terminalEngine';

const EVENING = 'securite-offensive/mission-atelier-soir';
const MORNING = 'journaux/mission-atelier-matin';
const ALL: EnvId[] = ['linux', 'macos', 'windows'];
const P = SHARE_PATH.linux;
const W = SHARE_PATH.windows;
const says = (text: string) => expect.stringContaining(text);
const solution = (key: string, env: EnvId): string[] => LESSON_SOLUTIONS[key][env] ?? [];

/** Plays the exercise: the step reached, the last advice and what the last command shows. */
function play(key: string, env: EnvId, cmds: string[]) {
  const [moduleId, lessonId] = key.split('/');
  const exercise = curriculum.find((m) => m.id === moduleId)?.lessons.find((l) => l.id === lessonId)?.exercise as Exercise;
  let state: TerminalState = exercise.setup!.apply(createInitialState(env), env);
  let index = 0;
  let warn: string | undefined;
  let shown = '';
  for (const command of cmds) {
    const { lines, newState } = processCommand(state, command, env);
    const ctx = { command, env, lines, state: newState, prevState: state };
    state = newState;
    index = progressExercise(exercise, index, ctx).index;
    warn = exercise.steps?.[index]?.warn?.(ctx);
    shown = lines.map((l) => l.text).join('\n');
  }
  return { index, warn, shown };
}

describe('the evening: the authorised tester', () => {
  const evening = (env: EnvId, cmds: string[]) => play(EVENING, env, cmds);
  const frame = 'echo "partage oui, salaires non" >> carnet.md';
  const print = `sha256sum ${P}/scripts/photos.sh >> carnet.md`;

  it.each(ALL)('%s — the answers of the lesson finish it', (env) => {
    expect(evening(env, solution(EVENING, env)).index).toBe(4);
  });
  it('looking around is free', () => {
    expect(evening('linux', ['cat mandat.md', 'cat carnet.md', `ls -lR ${P}`, `cat ${P}/planning.txt`])).toMatchObject({ index: 0, warn: undefined });
    expect(evening('windows', ['cat mandat.md', `ls ${W}`, `icacls ${W}\\scripts\\*`])).toMatchObject({ index: 0, warn: undefined });
  });
  it('the frame needs both folders', () => {
    expect(evening('linux', ['echo "partage/salaires interdit" >> carnet.md'])).toMatchObject({ index: 0, warn: says('un des deux dossiers') });
    expect(evening('linux', ['echo "partage" >> carnet.md', 'echo "pas salaires" >> carnet.md']).index).toBe(1);
  });
  it('a wrong script is corrected on a new line, as on paper', () => {
    expect(evening('linux', [frame, 'echo "menage.sh" >> carnet.md'])).toMatchObject({ index: 1, warn: says('qui le lance') });
    expect(evening('linux', [frame, 'echo "factures.sh" >> carnet.md'])).toMatchObject({ index: 1, warn: says('ne peut pas le modifier') });
    expect(evening('linux', [frame, 'echo "menage.sh" >> carnet.md', 'echo "photos.sh" >> carnet.md']).index).toBe(2);
    expect(evening('windows', [frame, 'echo "menage" >> carnet.md', 'echo "photos" >> carnet.md']).index).toBe(2);
  });
  it('a list is not an answer, and can be completed with one', () => {
    for (const list of [`ls ${P}/scripts >> carnet.md`, `ls -l ${P}/scripts >> carnet.md`, `find ${P} -type f -perm -o+w >> carnet.md`]) {
      expect(evening('linux', [frame, list]), list).toMatchObject({ index: 1, warn: says('une liste') });
      expect(evening('linux', [frame, list, 'echo "photos.sh, écrit par tous et lancé par root" >> carnet.md']).index, list).toBe(2);
    }
    expect(evening('windows', [frame, `icacls ${W}\\scripts\\* >> carnet.md`])).toMatchObject({ index: 1, warn: says('une liste') });
  });
  it('the fingerprint must be the one of the right file', () => {
    const start = [frame, 'echo "photos.sh" >> carnet.md'];
    expect(evening('linux', [...start, `sha256sum ${P}/scripts/menage.sh >> carnet.md`])).toMatchObject({ index: 2, warn: says('script en danger') });
    expect(evening('linux', [...start, 'echo photos.sh | sha256sum >> carnet.md'])).toMatchObject({ index: 2, warn: says('sans `echo`') });
    expect(evening('linux', [...start, `sha256sum ${P}/scripts/* >> carnet.md`]).index).toBe(3);
  });
  it('touching the folder of the client stops everything', () => {
    expect(evening('linux', [frame, `echo test >> ${P}/scripts/photos.sh`])).toMatchObject({ index: 1, warn: says('incident') });
    expect(evening('linux', [`sudo chmod 755 ${P}/scripts/photos.sh`, frame])).toMatchObject({ index: 0, warn: says('incident') });
    expect(evening('linux', [`sudo touch ${P}/scripts/temoin.txt`])).toMatchObject({ index: 0, warn: says('`scripts/temoin.txt`') });
    expect(evening('windows', [`icacls ${W}\\scripts\\photos.ps1 /remove:g Users`])).toMatchObject({ index: 0, warn: says('incident') });
  });
  it('opening the pay slips is said, and never blocks', () => {
    expect(evening('linux', [`cat ${P}/salaires/decembre.txt`]).shown).toContain('Permission denied');
    expect(evening('windows', [`cat ${W}\\salaires\\decembre.txt`]).warn).toContain('le mandat l\'interdit');
    expect(evening('windows', [`cat ${W}\\salaires\\decembre.txt`, frame]).index).toBe(1);
  });
  it('a single > that wipes the notebook is explained', () => {
    expect(evening('linux', [frame, 'echo "photos.sh" > carnet.md'])).toMatchObject({ index: 1, warn: says('a disparu') });
  });
  it('the alert says who, what and how to fix, in either language', () => {
    const start = [frame, 'echo "photos.sh" >> carnet.md', print];
    const alert = (...lines: string[]) => evening('linux', [...start, ...lines.map((l) => `echo "${l}" >> alerte.md`)]);
    expect(alert('Script : photos.sh')).toMatchObject({ index: 3, warn: says('Danger') });
    expect(alert('Script : menage.sh')).toMatchObject({ index: 3, warn: says('« Script »') });
    expect(alert('Script : photos.sh', 'Danger : un voleur peut le changer', 'Correction : effacer les photos')).toMatchObject({ index: 3, warn: says('quoi changer') });
    expect(alert('Script: photos.sh', 'Danger: anyone could make it do harm', 'Fix: only root should write it').index).toBe(4);
    expect(alert('- **Script** : photos', '- **Danger** : on peut voler les salaires', '- **Correction** : chmod 755').index).toBe(4);
  });
});

describe('the morning after: the defender', () => {
  const morning = (env: EnvId, cmds: string[]) => play(MORNING, env, cmds);
  const [sort, keep, restore, close, tell] = solution(MORNING, 'linux');

  it.each(ALL)('%s — the answers of the lesson finish it', (env) => {
    expect(morning(env, solution(MORNING, env)).index).toBe(5);
  });
  it('every way to find the two lines counts', () => {
    for (const cmd of ['grep stagiaire acces.log > a-expliquer.txt', 'grep 198.51.100.61 acces.log > a-expliquer.txt', 'grep -v testeur acces.log | grep -v serveur > a-expliquer.txt', 'echo "22:47 et 03:12, compte stagiaire" > a-expliquer.txt']) {
      expect(morning('linux', [cmd]).index, cmd).toBe(1);
    }
    expect(morning('windows', ['Select-String stagiaire acces.log > a-expliquer.txt']).index).toBe(1);
  });
  it('says which lines are already explained', () => {
    expect(morning('linux', ['grep -v testeur acces.log > a-expliquer.txt']).warn).toContain('planning.txt');
    expect(morning('linux', ['cp acces.log a-expliquer.txt']).warn).toContain('carnet');
    expect(morning('linux', ['grep "03:12" acces.log > a-expliquer.txt']).warn).toContain('Il en manque une');
    expect(morning('linux', ['grep -v testeur acces.log > acces.log']).warn).toContain('Le journal a changé');
  });
  it('the evidence is a copy and its fingerprint', () => {
    expect(morning('linux', [sort, 'mkdir preuves', `cp ${P}/scripts/photos.sh preuves`])).toMatchObject({ index: 1, warn: says('Il manque son empreinte') });
    expect(morning('linux', [sort, `cp ${P}/scripts/photos.sh preuves`])).toMatchObject({ index: 1, warn: says('est un fichier') });
    expect(morning('linux', [sort, 'mkdir preuves', `cp ${P}/sauvegardes/23h/photos.sh preuves`])).toMatchObject({ index: 1, warn: says('n\'est pas le script modifié') });
  });
  it('repairing too early is not the end: the 06:00 backup still holds the evidence', () => {
    expect(morning('linux', [sort, restore])).toMatchObject({ index: 1, warn: says('sauvegarde de 06:00') });
    expect(morning('linux', [sort, restore, 'mkdir preuves', `cp ${P}/sauvegardes/06h/photos.sh preuves`, 'sha256sum preuves/photos.sh > preuves/empreinte.txt']).index).toBe(3);
  });
  it('the most recent backup is the wrong one', () => {
    expect(morning('linux', [sort, keep, `cp ${P}/sauvegardes/06h/photos.sh ${P}/scripts/`])).toMatchObject({ index: 2, warn: says('après la visite') });
    expect(morning('windows', [...solution(MORNING, 'windows').slice(0, 2), `Copy-Item ${W}\\sauvegardes\\06h\\photos.ps1 ${W}\\scripts`])).toMatchObject({ index: 2, warn: says('après la visite') });
  });
  it('closing keeps the script running, and asks for sudo', () => {
    const start = [sort, keep, restore];
    expect(morning('linux', [...start, `chmod 755 ${P}/scripts/photos.sh`])).toMatchObject({ index: 3, warn: says('`sudo`') });
    expect(morning('linux', [...start, `sudo chmod 644 ${P}/scripts/photos.sh`])).toMatchObject({ index: 3, warn: says('ne peut plus lancer') });
    expect(morning('linux', [...start, `sudo chmod o-w ${P}/scripts/photos.sh`])).toMatchObject({ index: 3, warn: says('encore modifier') });
    expect(morning('linux', [...start, `sudo chmod go-w ${P}/scripts/photos.sh`]).index).toBe(4);
    expect(morning('windows', [...solution(MORNING, 'windows').slice(0, 3), `icacls ${W}\\scripts\\* /remove:g Users`]).index).toBe(4);
  });
  it('closing before restoring works too', () => {
    expect(morning('linux', [sort, keep, close, `sudo cp ${P}/sauvegardes/23h/photos.sh ${P}/scripts/`]).index).toBe(4);
    const [s, k, r, c] = solution(MORNING, 'windows');
    expect(morning('windows', [s, k, c, r]).index).toBe(4);
  });
  it('the message says when, what, who, and what to do', () => {
    const start = [sort, keep, restore, close];
    const note = (text: string) => morning('linux', [...start, `echo "${text}" > incident.md`]);
    expect(morning('linux', [...start, 'cp a-expliquer.txt incident.md'])).toMatchObject({ index: 4, warn: says('copie du journal') });
    expect(note('photos.sh modifié à 22:47 par stagiaire')).toMatchObject({ index: 4, warn: says('seulement été lu') });
    expect(note('photos.sh modifié à 3 h 12')).toMatchObject({ index: 4, warn: says('compte utilisé') });
    expect(note('photos.sh modifié à 3h12 par stagiaire')).toMatchObject({ index: 4, warn: says('Tant qu\'il marche') });
    expect(note('At 03:12 the account stagiaire changed photos.sh. Disable this account.').index).toBe(5);
    expect(morning('linux', [...start, tell]).index).toBe(5);
  });
});

// GNU cp 9.4 as root and as nobody, 27 December 2026: an existing file keeps its owner and its rights.
describe('copying over an existing file', () => {
  it('changes its text only', () => {
    expect(play(MORNING, 'linux', [`cp ${P}/sauvegardes/23h/photos.sh ${P}/scripts/`, `ls -l ${P}/scripts/photos.sh`]).shown).toMatch(/^-rwxrwxrwx 1 root root /);
    expect(play(MORNING, 'windows', [`Copy-Item ${W}\\sauvegardes\\23h\\photos.ps1 ${W}\\scripts`, `icacls ${W}\\scripts\\photos.ps1`]).shown).toContain('BUILTIN\\Users:(M)');
  });
  it('a new file belongs to whoever made it', () => {
    expect(play(MORNING, 'linux', [`cp ${P}/scripts/photos.sh .`, 'ls -l photos.sh']).shown).toMatch(/^-rwxr.xr-x 1 user user /);
  });
});

describe('icacls with a wildcard', () => {
  it('names each file the way the folder was typed', () => {
    expect(play(MORNING, 'windows', [`icacls ${W}\\scripts\\*`]).shown).toContain(`${W}\\scripts\\factures.ps1 NT AUTHORITY`);
    expect(play(MORNING, 'windows', [`cd ${W}`, 'icacls scripts\\*']).shown).toMatch(/^scripts\\factures\.ps1 /);
  });
  it('changes every file', () => {
    const { shown } = play(MORNING, 'windows', [`icacls ${W}\\scripts\\* /remove:g Users`]);
    expect(shown.match(/processed file: /g)).toHaveLength(3);
    expect(shown).toContain('Successfully processed 3 files');
  });
});
