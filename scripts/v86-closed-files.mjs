/** v86 0.5.504 cannot restore a machine with closed files (lib/9p.js, set_state): one line. */
export function fixClosedFiles(source) {
  const fixed = source.replace('.map(function(b){return{inodeid:b[0]', '.map(function(b){b=b||[-1,0,0,""];return{inodeid:b[0]');
  if (fixed === source) throw new Error('v86 changed: check the fix of set_state (scripts/v86-closed-files.mjs)');
  return fixed;
}
