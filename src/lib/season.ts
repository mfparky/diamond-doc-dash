/**
 * Season boundaries: December 1 → November 30, matching the baseball/softball
 * season rather than the calendar year. `currentSeasonRange()` returns the
 * window containing today — e.g. on 2026-12-14 it returns
 * Dec 1 2026 → Nov 30 2027; on 2027-06-01 it returns the same window.
 */
export interface SeasonRange {
  start: Date;
  end: Date;
}

export function currentSeasonRange(now: Date = new Date()): SeasonRange {
  // December (month 11) or later belongs to the season starting that year;
  // Jan–Nov belongs to the season that started the previous December.
  const startYear = now.getMonth() >= 11 ? now.getFullYear() : now.getFullYear() - 1;
  return {
    start: new Date(startYear, 11, 1),
    end: new Date(startYear + 1, 10, 30),
  };
}

/** "2026–27" style label for the season containing `date`. */
export function seasonLabel(now: Date = new Date()): string {
  const { start } = currentSeasonRange(now);
  return `${start.getFullYear()}–${String((start.getFullYear() + 1) % 100).padStart(2, '0')}`;
}
