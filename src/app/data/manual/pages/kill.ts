import type { UnixManual } from '../types';

export default {
  kind: 'unix',
  name: 'kill',
  title: ['envoie un signal à un processus, le plus souvent pour l\'arrêter', 'sends a signal to a process, most often to stop it'],
  brief: [
    '`kill` demande à un programme de s\'arrêter, grâce à son numéro (PID), que `ps` affiche. Sans option, le programme peut encore enregistrer son travail avant de se fermer. `-9` le coupe net : à garder pour celui qui ne répond plus.',
    '`kill` asks a program to stop. You name it by its number (PID), which `ps` shows. Without an option, the program can still save its work before it closes. `-9` cuts it off: keep it for one that no longer answers.',
  ],
  examples: [
    ['kill 812', 'demande au processus 812 de s\'arrêter', 'asks process 812 to stop'],
    ['kill -9 812', 'le coupe net, s\'il ne répond plus', 'cuts it off, if it no longer answers'],
    ['kill -l', 'la liste des signaux', 'the list of signals'],
  ],
  usage: { linux: ['kill [-s sigspec | -n signum | -sigspec] pid | jobspec ...', 'kill -l [sigspec]'], macos: ['kill [-s signal_name] pid ...', 'kill -l [exit_status]', 'kill -signal_name pid ...', 'kill -signal_number pid ...'] },
  options: [
    ['-s sigspec', '-s signal_name', 'Le signal, par son nom : `-s TERM`.', 'The signal, by its name: `-s TERM`.'],
    ['-n signum', '', 'Le signal, par son numéro : `-n 15`.', 'The signal, by its number: `-n 15`.'],
    ['-l [sigspec]', '-l [exit_status]', 'Liste les signaux. Avec un numéro, donne le nom du signal.', 'Lists the signals. With a number, gives the name of the signal.'],
    ['-L [sigspec]', '', 'Comme `-l`.', 'Like `-l`.'],
    ['-sigspec', '', 'Le signal collé au tiret, par son numéro ou par son nom : `-9`, `-KILL`.', 'The signal stuck to the dash, by its number or by its name: `-9`, `-KILL`.'],
    ['', '-signal_name', 'Le signal collé au tiret : `-TERM`.', 'The signal stuck to the dash: `-TERM`.'],
    ['', '-signal_number', 'Le numéro collé au tiret : `-9`.', 'The number stuck to the dash: `-9`.'],
  ],
  notes: [
    {
      title: ['LES SIGNAUX UTILES', 'THE USEFUL SIGNALS'],
      text: [
        ['`TERM` (15) : s\'arrêter proprement ; c\'est celui de `kill` sans option. `INT` (2) : comme Ctrl+C. `HUP` (1) : le terminal se ferme ; beaucoup de serveurs relisent alors leurs réglages.', '`TERM` (15): stop cleanly; it is the one `kill` sends without an option. `INT` (2): like Ctrl+C. `HUP` (1): the terminal closes; many servers then read their settings again.'],
        ['`KILL` (9) : arrêt immédiat, que le programme ne peut pas refuser. `STOP` met en pause, `CONT` fait repartir.', '`KILL` (9): immediate stop, which the program cannot refuse. `STOP` pauses, `CONT` starts again.'],
        ['`-0` n\'envoie rien : cela vérifie seulement que le processus existe.', '`-0` sends nothing: it only checks that the process exists.'],
      ],
    },
    {
      title: ['ATTENTION', 'WATCH OUT'],
      text: [
        ['Vérifiez le numéro avec `ps` juste avant : une fois libre, il peut être donné à un autre programme. Pour un processus d\'un autre compte, il faut `sudo`.', 'Check the number with `ps` just before: once free, it can be given to another program. For a process of another account, you need `sudo`.'],
      ],
    },
  ],
  status: [['0', 'le signal est parti', 'the signal was sent'], ['1', 'un processus n\'existe pas, ou il n\'est pas à vous', 'a process does not exist, or is not yours']],
  see: ['ps', 'killall', 'pkill', 'top'],
  source: {
    linux: { version: 'GNU bash 5.2', url: 'https://www.gnu.org/software/bash/manual/html_node/Job-Control-Builtins.html' },
    macos: { version: 'shell_cmds-329', url: 'https://github.com/apple-oss-distributions/shell_cmds/blob/shell_cmds-329/kill/kill.1' },
  },
  plays: { linux: '-s -n -l -L -sigspec', macos: '-s -l -signal_name -signal_number' },
} satisfies UnixManual;
