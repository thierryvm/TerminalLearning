/**
 * Takes out of the frame what its policy (vercel.json) does not cover, before
 * v86 and xterm start. Were one of them to give way, the code of an attacker
 * could not join a server through WebRTC, which would see the learner's IP
 * address, nor fill the clipboard on a key press. A frame opened from this one
 * has its own WebRTC, but another origin: out of reach. e2e/machine.spec.ts.
 */
// Vercel gives this page without its policy at an address such as /%76m/…: with the origin of the site, it stays empty.
if (self.origin !== 'null') throw new Error('The machine only runs in its sandbox');

for (const name of Object.getOwnPropertyNames(window)) {
  if (/RTC|WebTransport/.test(name)) Reflect.deleteProperty(window, name);
}
Reflect.deleteProperty(Document.prototype, 'execCommand');
