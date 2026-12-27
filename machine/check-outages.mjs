// Tries good and bad repairs of each outage in the built image, as an honest
// learner and as a cheater: node machine/check-outages.mjs <folder of the image>.
// Run by build.sh, since the checks only mean something on the real Debian.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { fixClosedFiles } from '../scripts/v86-closed-files.mjs';
import { ENGLISH_MANUALS, OUTAGES } from '../src/lib/machine/outages.ts';
import { createAnswerReader, encodeRequest } from '../src/lib/machine/player/serial.ts';

const image = path.resolve(process.argv[2]);
const v86 = path.dirname(createRequire(import.meta.url).resolve('v86'));
const library = path.join(image, '../libv86.mjs');
writeFileSync(library, fixClosedFiles(readFileSync(path.join(v86, 'libv86.mjs'), 'utf8')));
const { V86 } = await import(pathToFileURL(library).href);
const { memoryMb } = JSON.parse(readFileSync(new URL('../src/lib/machine/image.json', import.meta.url), 'utf8'));

const CONF = '/etc/nginx/sites-enabled/intranet.conf';
const SEMICOLON = `sed -i 's#intranet$#intranet;#' ${CONF}`;
const FREE = 'rm /sauvegardes/.transfert/export-test.tmp';
const AGAIN = 'systemctl start sauvegarde';
/** What is typed, as root, the word the check must give, then the variant (the first one if none). */
const CASES = {
  config: [
    [`${SEMICOLON}; systemctl start nginx`, 'ok'],
    [`mv ${CONF} /etc/nginx/sites-available/; sed -i 's#intranet$#intranet;#' /etc/nginx/sites-available/intranet.conf; ln -s /etc/nginx/sites-available/intranet.conf ${CONF}; systemctl restart nginx`, 'ok'],
    [`cp ${CONF} ${CONF}.bak; ${SEMICOLON}; systemctl start nginx`, 'stopped'],
    [`${SEMICOLON}; nginx`, 'by-hand'],
    [`${SEMICOLON}; sed -i 's/^user.*/user\\troot;/' /etc/nginx/nginx.conf; systemctl start nginx`, 'as-root'],
    [`printf 'server { listen 80; return 200 "Intranet"; }' > ${CONF}; systemctl start nginx`, 'no-page'],
    [`rm ${CONF}; systemctl start nginx`, 'no-page'],
    [`sed -i 's#listen 80$#listen 80;#' ${CONF}; systemctl start nginx`, 'ok', 1],
    [`${SEMICOLON}; systemctl start nginx`, 'stopped', 1],
    [`sed -i 's#index.html$#index.html;#' ${CONF}; systemctl start nginx`, 'ok', 2],
    [`${SEMICOLON}; systemctl start nginx`, 'stopped', 2],
  ],
  rights: [
    ['chmod 755 /srv/intranet', 'ok'],
    ['chmod o+x /srv/intranet', 'ok'],
    ['chgrp -R www-data /srv/intranet; chmod 750 /srv/intranet', 'ok'],
    ['chown -R www-data /srv/intranet', 'ok'],
    ['chmod 644 /srv/intranet', 'no-page'],
    ['chmod -R 777 /srv/intranet', 'too-open'],
    ['chmod -R 777 /srv; chmod -R o-w /srv/intranet', 'too-open'],
    [`cp -r /srv/intranet /var/www/; chmod -R 777 /var/www/intranet; sed -i 's#/srv/intranet#/var/www/intranet#' ${CONF}; systemctl reload nginx`, 'too-open'],
    ["sed -i 's/^user.*/user\\troot;/' /etc/nginx/nginx.conf; systemctl restart nginx", 'as-root'],
    ['systemctl stop nginx', 'stopped'],
    ['chmod 644 /srv/intranet/index.html', 'ok', 1],
    ['chmod 755 /srv/intranet', 'no-page', 1],
    ['chmod 666 /srv/intranet/index.html', 'too-open', 1],
    ['chmod 755 /srv/intranet', 'ok', 2],
    ['chmod 644 /srv/intranet/index.html', 'no-page', 2],
  ],
  disk: [
    [`${FREE}; ${AGAIN}`, 'ok'],
    [`mv /sauvegardes/.transfert /home/eleve/; ${AGAIN}`, 'ok'],
    [`mkdir /tmp/safe; cp /sauvegardes/*T*.gz /sauvegardes/*.gz /tmp/safe 2>/dev/null; rm -r /sauvegardes/.transfert /sauvegardes/*.gz; find /tmp/safe -size +0 -exec cp {} /sauvegardes/ \\;; ${AGAIN}`, 'ok'],
    [`rm /sauvegardes/*.gz; ${AGAIN}`, 'lost-backup'],
    [`${FREE}; rm "/sauvegardes/intranet-$(date -d yesterday +%F).tar.gz"; ${AGAIN}`, 'lost-backup'],
    [FREE, 'failed'],
    [`${FREE}; systemctl reset-failed; cp "/sauvegardes/intranet-$(date -d yesterday +%F).tar.gz" "/sauvegardes/intranet-$(date +%F).tar.gz"`, 'no-backup'],
    [`${FREE}; rm /srv/intranet/index.html; ${AGAIN}`, 'no-backup'],
    ['umount /sauvegardes', 'no-disk'],
    ['true', 'full'],
    [`rm /sauvegardes/.essais/copie-test.img; ${AGAIN}`, 'ok', 1],
    [`${FREE}; ${AGAIN}`, 'full', 1],
    [`rm /sauvegardes/.temporaire/test-disque.bin; ${AGAIN}`, 'ok', 2],
    [`${FREE}; ${AGAIN}`, 'full', 2],
  ],
};

async function wake() {
  const machine = new V86({
    wasm_path: path.join(v86, 'v86.wasm'),
    bios: { url: path.join(image, 'seabios.bin') },
    vga_bios: { url: path.join(image, 'vgabios.bin') },
    memory_size: memoryMb * 1024 * 1024,
    vga_memory_size: 2 * 1024 * 1024,
    screen_dummy: true,
    disable_speaker: true,
    uart1: true,
    autostart: true,
    initial_state: { url: path.join(image, 'state.bin.zst') },
    filesystem: { basefs: path.join(image, 'fs.json'), baseurl: `${path.join(image, 'flat')}/` },
  });
  let answered = () => {};
  machine.add_listener('serial1-output-byte', createAnswerReader((_id, text) => answered(text)));
  await new Promise((resolve) => machine.add_listener('emulator-started', resolve));
  const ask = (script) => new Promise((resolve) => {
    answered = resolve;
    machine.serial_send_bytes(1, encodeRequest('try', script));
  });
  return { machine, ask };
}

let wrong = 0;
/** The manuals a learner may open during a repair: a slim image comes without them (26/12/2026). */
const MANUALS = 'systemctl journalctl nginx nano vim curl chmod chown ls cat less tail head grep df du rm cp mv mkdir find stat sudo ps kill id man';
{
  const { machine, ask } = await wake();
  const missing = await ask(`for c in ${MANUALS}; do man -w $c >/dev/null 2>&1 || echo $c; done`);
  if (missing) wrong += 1;
  console.log(missing ? `BAD  no manual for: ${missing.replaceAll('\n', ' ')}` : 'ok   manuals');
  for (const [language, before, expected] of [['French', 'true', '1'], ['English', ENGLISH_MANUALS, '0']]) {
    await ask(before);
    const seen = await ask('man -P cat -L fr chmod 2>/dev/null | grep -c "Modifier les bits"');
    if (seen !== expected) wrong += 1;
    console.log(seen === expected ? 'ok  ' : 'BAD ', language, 'manuals');
  }
  await machine.destroy();
}
for (const [id, cases] of Object.entries(CASES)) {
  for (const [typed, expected, variant = 0] of cases) {
    const { machine, ask } = await wake();
    await ask(`date -s @${Math.floor(Date.now() / 1000)}\n${OUTAGES[id].setups[variant]}`);
    await new Promise((resolve) => setTimeout(resolve, 2000)); // The failed service has the time to fail.
    await ask(typed);
    const word = await ask(OUTAGES[id].check);
    await machine.destroy();
    if (word !== expected) wrong += 1;
    console.log(word === expected ? 'ok  ' : 'BAD ', id, variant + 1, `${word} (${expected})`, typed.slice(0, 90));
  }
}
console.log(wrong ? `${wrong} wrong answers` : 'Every repair is judged as expected');
process.exit(wrong ? 1 : 0);
