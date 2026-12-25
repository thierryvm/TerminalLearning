/** A day as the page writes it, for example « 25 décembre 2026 ». */
export function formatDay(iso: string, dateLocale: string): string {
  const day = new Date(iso);
  return Number.isNaN(day.getTime())
    ? iso.slice(0, 10)
    : day.toLocaleDateString(dateLocale, { day: 'numeric', month: 'long', year: 'numeric' });
}
