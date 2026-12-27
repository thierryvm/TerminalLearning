// Starts the machine once and saves it awake, so the learner never waits for a
// real start: node machine/state.mjs <folder of the image>. Used by build.sh.
import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { V86 } from 'v86';
import { DISK_BAKE } from '../src/lib/machine/outages.ts';
import { createAnswerReader, encodeRequest } from '../src/lib/machine/player/serial.ts';

const image = path.resolve(process.argv[2]);
const { memoryMb } = JSON.parse(readFileSync(new URL('../src/lib/machine/image.json', import.meta.url), 'utf8'));
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
setTimeout(() => {
  console.error('The machine did not start in 5 minutes.');
  process.exit(1);
}, 300_000).unref();

const machine = new V86({
  wasm_path: path.join(path.dirname(createRequire(import.meta.url).resolve('v86')), 'v86.wasm'),
  bios: { url: path.join(image, 'seabios.bin') },
  vga_bios: { url: path.join(image, 'vgabios.bin') },
  memory_size: memoryMb * 1024 * 1024,
  vga_memory_size: 2 * 1024 * 1024,
  screen_dummy: true,
  disable_speaker: true,
  uart1: true,
  autostart: true,
  bzimage_initrd_from_filesystem: true,
  cmdline: 'rw init=/bin/systemd root=host9p console=ttyS0 spectre_v2=off pti=off init_on_free=on tsc=reliable mitigations=off random.trust_cpu=on systemd.hostname=atelier loglevel=1 nowatchdog',
  filesystem: { basefs: path.join(image, 'fs.json'), baseurl: `${path.join(image, 'flat')}/` },
});

let screen = '';
const prompt = new Promise((resolve) => {
  machine.add_listener('serial0-output-byte', (byte) => {
    screen += String.fromCharCode(byte);
    if (/eleve@\S+:~\$ $/.test(screen)) resolve();
  });
});
let answered = () => {};
machine.add_listener('serial1-output-byte', createAnswerReader((_id, text) => answered(text)));
const ask = (script) => new Promise((resolve) => {
  answered = resolve;
  machine.serial_send_bytes(1, encodeRequest('build', script));
});

await prompt;
const running = await ask('systemctl is-system-running --wait');
if (running !== 'running') throw new Error(`A service failed: ${await ask('systemctl --failed --no-pager')}`);

// Docker leaves these to the container that runs.
await ask(`echo atelier > /etc/hostname; hostname atelier
printf '127.0.0.1 localhost atelier\\n::1 localhost\\n' > /etc/hosts
chmod 755 /; systemctl restart nginx`);
// What the outages use is read once now: later it comes from memory, not from the network.
await ask(`nginx -t; systemctl status nginx --no-pager; systemctl --failed --no-pager; systemctl list-units --no-pager
curl -s localhost; journalctl -u nginx --no-pager | tail; df -h; du -sh /srv; find /srv; ls -la /srv; stat /srv
cat /etc/nginx/sites-enabled/*; nano --version; less --version; chmod --version; chown --version; stty -a; perl -e 1
date -d yesterday; ps aux; ss -tl; mountpoint /; sed -n 1p /etc/hosts; grep -c x /etc/hosts; systemctl start sauvegarde
man -P cat -L fr chmod
rm -f /sauvegardes/*`);
await ask(DISK_BAKE);
await ask(`systemctl reset-failed; journalctl --rotate; journalctl --vacuum-time=1s
: > /var/log/nginx/access.log; : > /var/log/nginx/error.log`);
// A new shell, with the final name of the machine, on a clean screen.
machine.serial0_send('sudo true; exec bash\n');
await wait(2500);
machine.serial0_send('clear; history -c\n');
await wait(4000);

const state = path.join(image, 'state.bin');
writeFileSync(state, new Uint8Array(await machine.save_state()));
execFileSync('zstd', ['-19', '-T0', '-q', '-f', state]);
rmSync(state);
console.log('Machine saved awake: state.bin.zst');
process.exit(0);
