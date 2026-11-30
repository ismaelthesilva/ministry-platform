/**
 * Plan days and streaks. Plans have 365 days and no 29 February. Dates are read
 * in the device's time zone: "today" is the reader's today.
 */
const MONTH_START = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];

/** 1-365. On 29 February readers repeat the reading of 28 February. */
export function planDay(date: Date): number {
  const month = date.getMonth();
  const day = date.getDate();
  return MONTH_START[month] + (month === 1 && day === 29 ? 28 : day);
}

/** 0-11, the month a plan day falls in. */
export function planMonth(day: number): number {
  let month = 0;
  while (month < 11 && day > MONTH_START[month + 1]) month++;
  return month;
}

export const dayKey = (d: Date) =>
  `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

const daysAgo = (from: Date, n: number) =>
  new Date(from.getFullYear(), from.getMonth(), from.getDate() - n, 12);

/** The last seven calendar days, oldest first, and whether the reader read. */
export function lastSevenDays(completedAt: string[], today: Date) {
  const read = new Set(completedAt.map((iso) => dayKey(new Date(iso))));
  return Array.from({ length: 7 }, (_, i) => {
    const date = daysAgo(today, 6 - i);
    return { date, done: read.has(dayKey(date)) };
  });
}

/**
 * Consecutive days with at least one reading finished. Not having read yet today
 * doesn't break the streak; missing all of yesterday does.
 */
export function streak(completedAt: string[], today: Date): number {
  const read = new Set(completedAt.map((iso) => dayKey(new Date(iso))));
  let offset = read.has(dayKey(today)) ? 0 : 1;
  let count = 0;
  while (read.has(dayKey(daysAgo(today, offset)))) {
    count++;
    offset++;
  }
  return count;
}
