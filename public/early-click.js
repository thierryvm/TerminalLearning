// The served page shows its buttons before the application can answer them.
// This remembers the last one pressed; src/app/lib/earlyClick.ts presses it again.
function tlEarlyClick(event) {
  tlEarlyClick.button = event.target instanceof Element ? event.target.closest('button') : null;
  tlEarlyClick.at = event.timeStamp;
  tlEarlyClick.y = window.scrollY;
}
document.addEventListener('click', tlEarlyClick, true);
