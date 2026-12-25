/**
 * The outages of "La machine" (docs/strategy/2026-12-25-machine-linux.md).
 *
 * Both scripts run as root in the learner's virtual machine, sent by the page:
 * the image holds none of them, so nothing in it gives the answer away. A check prints one word: `ok`, or the reason
 * it is not repaired yet. It judges the state of the machine, never the
 * commands typed, so every honest repair passes.
 */
export const OUTAGES = {
  config: {
    setup: `
conf=/etc/nginx/sites-enabled/intranet.conf
sed -i 's#root /srv/intranet;#root /srv/intranet#' "$conf"
systemctl restart --no-block nginx`,
    check: `
systemctl is-active -q nginx || { echo stopped; exit; }
curl -s --max-time 20 localhost | grep -q Intranet && echo ok || echo no-page`,
  },
  rights: {
    setup: `
chown -R root:root /srv/intranet
chmod 700 /srv/intranet
curl -s -o /dev/null localhost`,
    check: `
systemctl is-active -q nginx || { echo stopped; exit; }
grep -qE '^ *user +root' /etc/nginx/nginx.conf && { echo as-root; exit; }
curl -s --max-time 20 localhost | grep -q Intranet || { echo no-page; exit; }
[ -n "$(find /srv/intranet -perm -o+w)" ] && { echo too-open; exit; }
echo ok`,
  },
  // Its disk is already mounted and full in the image (DISK_BAKE): only the dates and the failure are left.
  disk: {
    setup: `
midnight=$((EPOCHSECONDS - EPOCHSECONDS % 86400))
times=
for day in 1 2 3; do
  at=$((midnight - day * 86400 + 7200))
  printf -v name 'intranet-%(%F)T.tar.gz' $at
  times+=" $day.tar.gz $name $at"
done
cd /sauvegardes
perl -e 'while (@ARGV) { my ($from, $to, $at) = splice @ARGV, 0, 3; rename $from, $to; utime $at, $at, $to }' \
  $times .transfert/export-test.tmp .transfert/export-test.tmp $((midnight - 22680))
systemctl start --no-block sauvegarde >/dev/null 2>&1 &`,
    check: `
cd /sauvegardes 2>/dev/null || { echo no-disk; exit; }
valid=0 old=0
for file in $(find . -maxdepth 1 -name 'intranet-*.tar.gz' -mmin +720); do tar -tzf "$file" >/dev/null 2>&1 && old=$((old + 1)); done
for file in $(find . -maxdepth 1 -name 'intranet-*.tar.gz'); do tar -tzf "$file" >/dev/null 2>&1 && valid=$((valid + 1)); done
[ "$old" -lt 3 ] && { echo lost-backup; exit; }
[ "$(df --output=pcent . | tail -1 | tr -dc 0-9)" -ge 90 ] && { echo full; exit; }
systemctl is-failed -q sauvegarde && { echo failed; exit; }
[ "$valid" -gt "$old" ] && echo ok || echo no-backup`,
  },
} as const;

/** Run once, when the image is saved (machine/state.mjs): slow on a small computer. */
export const DISK_BAKE = `
mount -t tmpfs -o size=8m,mode=755 sauvegardes /sauvegardes
cd /sauvegardes
for day in 3 2 1; do tar -czf "$day.tar.gz" -C /srv intranet; done
mkdir .transfert
fallocate -l 7900k .transfert/export-test.tmp
head -c 1m /dev/zero >> .transfert/export-test.tmp 2>/dev/null`;

export type OutageId = keyof typeof OUTAGES;
export const OUTAGE_IDS = Object.keys(OUTAGES) as OutageId[];
