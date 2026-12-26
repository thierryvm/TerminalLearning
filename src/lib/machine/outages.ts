/**
 * The outages of "La machine" (docs/strategy/2026-12-25-machine-linux.md).
 *
 * Both scripts run as root in the learner's virtual machine, sent by the page:
 * the image holds none of them, so nothing in it gives the answer away. A check prints one word: `ok`, or the reason
 * it is not repaired yet. It judges the state of the machine, never the
 * commands typed, so every honest repair passes.
 *
 * Each outage has three variants of the same difficulty, drawn at each start: the
 * same lessons find them all, and the answer of a friend does not. The solution
 * follows the variant (`solution` in i18n/machine.ts), the check is the same for all.
 */

/** nginx runs as a service, its workers do not hold all the powers, and it answers the original page. */
const SITE = `
page='<h1>Intranet</h1>'
answer=$(curl -s --max-time 20 localhost)
systemctl is-active -q nginx || { [ "$answer" = "$page" ] && echo by-hand || echo stopped; exit; }
[ "$answer" = "$page" ] && [ "$(cat /srv/intranet/index.html)" = "$page" ] || { echo no-page; exit; }
ps -C nginx -o user= | grep -qv root || { echo as-root; exit; }`;

/**
 * A machine that wakes up after a pause believes that its processor was stuck, and
 * the kernel wrote it in the middle of the learner's line (seen by Thierry, 26/12/2026).
 * The watch goes off, and the kernel keeps its messages for the journal.
 */
export const QUIET = `
echo 0 > /proc/sys/kernel/watchdog
echo 1 > /sys/module/rcupdate/parameters/rcu_cpu_stall_suppress
dmesg -n 1`;

/** The manuals open in French (MANOPT, in the image): without them, `man` shows the English ones. */
export const ENGLISH_MANUALS = `
[ -d /usr/share/man/fr ] && mv /usr/share/man/fr /usr/share/man/.fr`;

/** A setting of the site loses its semicolon. */
const FORGET = (setting: string) => `
conf=/etc/nginx/sites-enabled/intranet.conf
sed -i 's#${setting};#${setting}#' "$conf"
systemctl restart --no-block nginx`;

/** Someone « protected » the files of the site. */
const PROTECT = (rights: string) => `
chown -R root:root /srv/intranet
chmod ${rights}
curl -s -o /dev/null localhost`;

/** The dates of the backups, the place of the file that fills their disk, and the failure of the night. */
const FILL = (folder: string, file: string) => `
midnight=$((EPOCHSECONDS - EPOCHSECONDS % 86400))
times=
for day in 1 2 3; do
  at=$((midnight - day * 86400 + 7200))
  printf -v name 'intranet-%(%F)T.tar.gz' $at
  times+=" $day.tar.gz $name $at"
done
cd /sauvegardes
[ -d ${folder} ] || mv .transfert ${folder}
perl -e 'while (@ARGV) { my ($from, $to, $at) = splice @ARGV, 0, 3; rename $from, $to; utime $at, $at, $to }' \
  $times ${folder}/export-test.tmp ${folder}/${file} $((midnight - 22680))
systemctl start --no-block sauvegarde >/dev/null 2>&1 &`;

export const OUTAGES = {
  config: {
    setups: [FORGET('root /srv/intranet'), FORGET('listen 80'), FORGET('index index.html')],
    check: `${SITE}
echo ok`,
  },
  rights: {
    setups: [PROTECT('700 /srv/intranet'), PROTECT('600 /srv/intranet/index.html'), PROTECT('744 /srv/intranet')],
    // The folder nginx reads may have changed: it is judged as well.
    check: `${SITE}
served=$(nginx -T 2>/dev/null | sed -n 's/^ *root  *\\([^;]*\\);.*/\\1/p')
[ -n "$(find -L /srv $served -perm -o+w 2>/dev/null)" ] && { echo too-open; exit; }
echo ok`,
  },
  // Its disk is already mounted and full in the image (DISK_BAKE): only the dates and the failure are left.
  disk: {
    setups: [FILL('.transfert', 'export-test.tmp'), FILL('.essais', 'copie-test.img'), FILL('.temporaire', 'test-disque.bin')],    // Each older backup holds a note of its own day: it is known by its content, so a copy put back counts.
    check: `
mountpoint -q /sauvegardes || { echo no-disk; exit; }
cd /sauvegardes
old= today=
for file in intranet-*.tar.gz; do
  list=$(tar -tzf "$file" 2>/dev/null) || continue
  case $list in
    *note-[123].html*) old+=" \${list##*note-}" ;;
    *intranet/index.html*) today=yes ;;
  esac
done
for day in 1 2 3; do case $old in *" $day.html"*) ;; *) echo lost-backup; exit ;; esac; done
[ "$(df --output=pcent . | tail -1 | tr -dc 0-9)" -ge 90 ] && { echo full; exit; }
systemctl is-failed -q sauvegarde && { echo failed; exit; }
[ -n "$today" ] && echo ok || echo no-backup`,
  },
} as const;

/** Run once, when the image is saved (machine/state.mjs): slow on a small computer. */
export const DISK_BAKE = `
mount -t tmpfs -o size=8m,mode=755 sauvegardes /sauvegardes
cd /sauvegardes
for day in 3 2 1; do
  echo "<p>Note $day</p>" > /srv/intranet/note-$day.html
  tar -czf "$day.tar.gz" -C /srv intranet/index.html intranet/note-$day.html
  rm /srv/intranet/note-$day.html
done
mkdir .transfert
fallocate -l 7900k .transfert/export-test.tmp
head -c 1m /dev/zero >> .transfert/export-test.tmp 2>/dev/null`;

export type OutageId = keyof typeof OUTAGES;
export const OUTAGE_IDS = Object.keys(OUTAGES) as OutageId[];

/** The variant of a start: any of them, but never the one just seen. */
export function drawVariant(id: OutageId, seen?: number): number {
  const others = OUTAGES[id].setups.map((_, i) => i).filter((i) => i !== seen);
  return others[Math.floor(Math.random() * others.length)];
}
