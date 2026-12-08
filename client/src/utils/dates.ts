// Dates from the server like "2026-12-08" have no time. `new Date("2026-12-08")`
// reads them as midnight UTC, which is the evening before anywhere in the
// Americas, so trips and memories showed a day early. Read them as local days.
export function localDay(value: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(value);
}
