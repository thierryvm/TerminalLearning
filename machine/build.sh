#!/bin/bash
# Builds the image of the virtual machine, by hand: Docker, Python 3, zstd and
# Node 22.18 or later. Result: public/vm/<version>/ for this computer, and the
# archive to publish in machine/out/. See machine/README.md.
set -euo pipefail
cd "$(dirname "$0")/.."

version=$(node -p "require('./src/lib/machine/image.json').version")
out=machine/out
site=public/vm/$version
tools=$out/v86
# The commit of v86 0.5.504: its BIOS files and the two scripts that cut a disk into files.
commit=77214eb3ef647e0558ad79258270e17490cd8c98

mkdir -p "$out"
[ -d "$tools" ] || git clone -q https://github.com/copy/v86 "$tools"
git -C "$tools" checkout -q "$commit"

rm -rf "$out/image" && mkdir -p "$out/image/flat"
docker build --platform linux/386 -q -t tl-machine machine/image
box=$(docker create tl-machine)
docker export "$box" -o "$out/disk.tar"
docker rm "$box" >/dev/null
python3 "$tools/tools/fs2json.py" --zstd --exclude /.dockerenv --out "$out/image/fs.json" "$out/disk.tar" >/dev/null 2>&1 &
python3 "$tools/tools/copy-to-sha256.py" --zstd "$out/disk.tar" "$out/image/flat" >/dev/null 2>&1
wait
cp "$tools"/bios/{seabios,vgabios}.bin "$out/image/"
docker run --rm tl-machine dpkg-query -W -f '${source:Package} ${source:Version}\n' | sort -u > "$out/sources.txt"
docker run --rm tl-machine cat /usr/share/common-licenses/LGPL-3 /usr/share/common-licenses/GPL-3 > "$out/image/SEABIOS-LICENSE.txt"
cp machine/NOTICE.txt "$out/image/" && cat "$out/sources.txt" >> "$out/image/NOTICE.txt"

node machine/state.mjs "$out/image"
node machine/check-outages.mjs "$out/image"
rm -rf "$site" && mkdir -p "$site" && cp -r "$out/image/." "$site/"
tar -cf "$out/machine-$version.tar" -C "$out/image" .
sha256sum "$out/machine-$version.tar"

# The source code of what is published, for the GPL and the LGPL: same release, never served by the site.
if [ "${SOURCES:-no}" = yes ]; then
  mkdir -p "$out/sources" # Before the container, which writes as root.
  docker run --rm -v "$PWD/$out:/out" debian:bookworm-slim bash -euc '
    sed -i "s/^Types: deb$/Types: deb-src/" /etc/apt/sources.list.d/debian.sources
    apt-get update -q && cd /out/sources
    kernel=$(sed -n "s/^linux-signed-i386 \([0-9.]*\)+\(.*\)$/linux=\1-\2/p" /out/sources.txt)
    apt-get source --download-only -q $kernel $(sed "s/ /=/" /out/sources.txt)'
  curl -fsSL -o "$out/sources/seabios-1.16.2.tar.gz" https://github.com/coreboot/seabios/archive/refs/tags/rel-1.16.2.tar.gz
  tar -cf "$out/machine-$version-sources.tar" -C "$out" sources
fi
