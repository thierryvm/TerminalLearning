/** A day as the page writes it, for example « 25 décembre 2026 ». */
export function formatDay(iso: string, dateLocale: string): string {
  const day = new Date(iso);
  return Number.isNaN(day.getTime())
    ? iso.slice(0, 10)
    : day.toLocaleDateString(dateLocale, { day: 'numeric', month: 'long', year: 'numeric' });
}

/** A day and its time, for example « 25 décembre 2026 à 16:05 ». */
export function formatMoment(iso: string, dateLocale: string): string {
  const moment = new Date(iso);
  return Number.isNaN(moment.getTime()) ? iso : moment.toLocaleString(dateLocale, { dateStyle: 'long', timeStyle: 'short' });
}
