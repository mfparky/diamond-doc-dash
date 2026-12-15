import { Outing, getDaysRestNeeded } from '@/types/pitcher';
import { DAILY_MAX } from '@/lib/tournament-pitch-rules';

/**
 * Arm-intelligence signals computed from outing history.
 *
 * - Workload ratio: pitches thrown in the last 7 days vs the player's
 *   chronic weekly average (last 28 days ÷ 4). Sports-medicine convention:
 *   a ratio above ~1.3 means the arm is spiking relative to what it has
 *   tolerated — the classic workload-injury warning sign.
 * - Deviation: the most recent season outing vs the player's season
 *   baseline for max velocity and strike %. Catches "something feels off"
 *   before it shows up in results.
 */

export interface ArmFlags {
  /** Acute (7d) ÷ chronic (28d weekly avg). Null when chronic load is too low to judge. */
  workloadRatio: number | null;
  workloadSpike: boolean;
  /** Last season outing maxVelo minus season average. Negative = velocity down. Null if insufficient data. */
  veloDelta: number | null;
  veloDrop: boolean;
  /** Last season outing strike% minus season average, in percentage points. Null if insufficient data. */
  strikeDelta: number | null;
  strikeDrop: boolean;
}

const ACUTE_DAYS = 7;
const CHRONIC_DAYS = 28;
/** Chronic weekly average below this = not enough throwing to judge a spike. */
const MIN_CHRONIC_WEEKLY = 15;
const WORKLOAD_SPIKE_THRESHOLD = 1.3;
const VELO_DROP_THRESHOLD = -3; // mph
const STRIKE_DROP_THRESHOLD = -10; // percentage points
const MIN_BASELINE_OUTINGS = 2;

function daysAgo(n: number): number {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function outingTime(o: Outing): number {
  return new Date(o.date).getTime();
}

export function calculateArmFlags(
  outings: Outing[],
  seasonStart?: Date,
): ArmFlags {
  const now = Date.now();
  const acuteCutoff = daysAgo(ACUTE_DAYS);
  const chronicCutoff = daysAgo(CHRONIC_DAYS);

  // Workload ratio uses all recent history — the chronic window is only
  // 28 days so season boundaries rarely matter here.
  const acute = outings
    .filter(o => outingTime(o) >= acuteCutoff)
    .reduce((s, o) => s + o.pitchCount, 0);
  const chronicTotal = outings
    .filter(o => outingTime(o) >= chronicCutoff)
    .reduce((s, o) => s + o.pitchCount, 0);
  const chronicWeeklyAvg = (chronicTotal / CHRONIC_DAYS) * 7;

  const workloadRatio =
    chronicWeeklyAvg >= MIN_CHRONIC_WEEKLY ? acute / chronicWeeklyAvg : null;
  const workloadSpike =
    workloadRatio !== null && workloadRatio >= WORKLOAD_SPIKE_THRESHOLD;

  // Deviation compares the latest season outing against the season baseline
  // built from all *prior* season outings.
  let veloDelta: number | null = null;
  let veloDrop = false;
  let strikeDelta: number | null = null;
  let strikeDrop = false;

  const seasonOutings = seasonStart
    ? outings
        .filter(o => outingTime(o) >= seasonStart.getTime())
        .sort((a, b) => outingTime(a) - outingTime(b))
    : [...outings].sort((a, b) => outingTime(a) - outingTime(b));

  if (seasonOutings.length > MIN_BASELINE_OUTINGS) {
    const last = seasonOutings[seasonOutings.length - 1];
    const prior = seasonOutings.slice(0, -1);

    const veloPrior = prior.filter(o => o.maxVelo > 0);
    if (last.maxVelo > 0 && veloPrior.length >= MIN_BASELINE_OUTINGS) {
      const avg = veloPrior.reduce((s, o) => s + o.maxVelo, 0) / veloPrior.length;
      veloDelta = last.maxVelo - avg;
      veloDrop = veloDelta <= VELO_DROP_THRESHOLD;
    }

    const strikePrior = prior.filter(o => o.strikes !== null && o.pitchCount > 0);
    const lastHasStrikes = last.strikes !== null && last.pitchCount > 0;
    if (lastHasStrikes && strikePrior.length >= MIN_BASELINE_OUTINGS) {
      const avgPct =
        strikePrior.reduce((s, o) => s + (o.strikes! / o.pitchCount) * 100, 0) /
        strikePrior.length;
      const lastPct = (last.strikes! / last.pitchCount) * 100;
      strikeDelta = lastPct - avgPct;
      strikeDrop = strikeDelta <= STRIKE_DROP_THRESHOLD;
    }
  }

  return { workloadRatio, workloadSpike, veloDelta, veloDrop, strikeDelta, strikeDrop };
}

export interface OutingWarning {
  level: 'warn' | 'error';
  message: string;
}

/**
 * Live warnings for the outing form, computed before the outing is saved.
 * `pitcher` may be undefined when logging without a roster match.
 */
export function getOutingWarnings(
  pitcher: { outings: Outing[]; maxWeeklyPitches?: number } | undefined,
  pitchCount: number,
  opts?: { includeRestNote?: boolean },
): OutingWarning[] {
  if (!pitchCount || pitchCount < 1) return [];
  const warnings: OutingWarning[] = [];

  if (pitchCount > DAILY_MAX) {
    warnings.push({
      level: 'error',
      message: `Over the ${DAILY_MAX}-pitch daily max`,
    });
  }

  const restDays = getDaysRestNeeded(pitchCount);
  if (restDays > 0 && opts?.includeRestNote !== false) {
    warnings.push({
      level: 'warn',
      message: `${pitchCount} pitches → ${restDays} day${restDays !== 1 ? 's' : ''} rest required`,
    });
  }

  if (pitcher) {
    const weekAgo = daysAgo(7);
    const weekPitches = pitcher.outings
      .filter(o => outingTime(o) >= weekAgo)
      .reduce((s, o) => s + o.pitchCount, 0);
    const max = pitcher.maxWeeklyPitches;
    if (max && max > 0) {
      const projected = weekPitches + pitchCount;
      if (projected > max) {
        warnings.push({
          level: 'error',
          message: `Would put them at ${projected}/${max} pitches this week`,
        });
      } else if (projected >= max * 0.9) {
        warnings.push({
          level: 'warn',
          message: `Approaching weekly limit (${projected}/${max})`,
        });
      }
    }
  }

  return warnings;
}
