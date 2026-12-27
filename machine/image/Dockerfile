# The disk of the virtual machine: Debian 12 for 32-bit processors, the only
# kind v86 emulates. Built by machine/build.sh, see machine/README.md.
FROM i386/debian:bookworm-slim@sha256:87fa5756330f51ed9521e8016d565d35c46ed4c492985f2d76d38ffe490da7c5

# The slim image comes without its manuals, and refuses those of the packages to come.
RUN sed -i '\#^path-exclude /usr/share/man/#d' /etc/dpkg/dpkg.cfg.d/docker \
 && apt-get update -q && export DEBIAN_FRONTEND=noninteractive \
 && apt-get install -y -q --no-install-recommends --reinstall $(dpkg-query -W -f '${Package}\n') \
 && apt-get install -y -q --no-install-recommends manpages manpages-fr \
      linux-image-686 systemd-sysv dbus initramfs-tools iproute2 procps sudo nano vim-tiny less curl man-db nginx-light \
 && rm -rf /var/lib/apt/lists/*

# The learner's account: no password anywhere, the machine has no network and lives in one browser tab.
RUN useradd -m -s /bin/bash eleve && passwd -d eleve && passwd -d root \
 && usermod -aG sudo,adm,systemd-journal eleve \
 && echo 'eleve ALL=(ALL) NOPASSWD: ALL' > /etc/sudoers.d/eleve

# Manuals in French where Debian has them, in English for the others. The page takes the French ones away in English.
RUN echo 'MANOPT="-L fr"' >> /etc/environment

# The lessons teach vim; the small one starts in the old vi mode.
RUN ln -s vim.tiny /usr/bin/vim && printf 'set nocompatible backspace=indent,eol,start ruler\n' > /etc/vim/vimrc.tiny

# The root file system comes from the page (9p over virtio).
COPY boot-9p /etc/initramfs-tools/scripts/boot-9p
RUN printf '9p\n9pnet\n9pnet_virtio\nvirtio\nvirtio_ring\nvirtio_pci\n' >> /etc/initramfs-tools/modules \
 && chmod 755 /etc/initramfs-tools/scripts/boot-9p \
 && sed -i 's/^MODULES=.*/MODULES=list/' /etc/initramfs-tools/initramfs.conf \
 && echo BOOT=boot-9p >> /etc/initramfs-tools/initramfs.conf \
 && update-initramfs -u

# The terminal of the page is the first serial port, the page itself talks on the second.
COPY autologin.conf /etc/systemd/system/serial-getty@ttyS0.service.d/autologin.conf
COPY agent.sh /usr/local/sbin/atelier-agent
COPY sauvegarde /usr/local/bin/
COPY atelier-agent.service sauvegarde.service /etc/systemd/system/
COPY intranet.conf /etc/nginx/sites-enabled/intranet.conf
RUN chmod 755 /usr/local/sbin/atelier-agent /usr/local/bin/sauvegarde \
 && mkdir -p /sauvegardes /srv/intranet && echo '<h1>Intranet</h1>' > /srv/intranet/index.html \
 && rm -f /etc/nginx/sites-enabled/default \
 && systemctl mask apt-daily.timer apt-daily-upgrade.timer systemd-timesyncd e2scrub_all.timer fstrim.timer \
      man-db.timer getty@tty1.service systemd-udev-settle.service console-getty.service e2scrub_reap.service \
 && systemctl enable nginx serial-getty@ttyS0.service atelier-agent.service

# Lighter: kernel modules (the ones we need are in the initramfs), translations, documentation. Licences stay.
RUN rm -rf /usr/lib/modules /usr/share/locale /usr/share/info /usr/share/lintian /usr/share/bug \
      /var/cache/apt/*.bin /var/cache/debconf/*-old \
 && find /usr/share/doc -type f ! -name copyright -delete \
 && find /usr/share/man -mindepth 1 -maxdepth 1 ! -name 'man*' ! -name fr -exec rm -rf {} +
