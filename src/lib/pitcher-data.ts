import { Pitcher, Outing, calculateRestStatus, parseLocalDateAtNoon } from '@/types/pitcher';
import { calculateArmFlags } from '@/lib/arm-intelligence';

export const initialPitchers: Pitcher[] = [
  { id: '1', name: 'Owen Parkinson', sevenDayPulse: 0, strikePercentage: 0, maxVelo: 0, lastOuting: '', lastPitchCount: 0, restStatus: { type: 'no-data' }, notes: '', outings: [] },
  { id: '2', name: 'Will Sorochan', sevenDayPulse: 0, strikePercentage: 0, maxVelo: 0, lastOuting: '', lastPitchCount: 0, restStatus: { type: 'no-data' }, notes: '', outings: [] },
  { id: '3', name: 'Ari Van Pelt', sevenDayPulse: 0, strikePercentage: 0, maxVelo: 0, lastOuting: '', lastPitchCount: 0, restStatus: { type: 'no-data' }, notes: '', outings: [] },
  { id: '4', name: 'Colin Perry', sevenDayPulse: 0, strikePercentage: 0, maxVelo: 0, lastOuting: '', lastPitchCount: 0, restStatus: { type: 'no-data' }, notes: '', outings: [] },
  { id: '5', name: 'Eli Aitchison', sevenDayPulse: 0, strikePercentage: 0, maxVelo: 0, lastOuting: '', lastPitchCount: 0, restStatus: { type: 'no-data' }, notes: '', outings: [] },
  { id: '6', name: 'Jackson Dabusinskas', sevenDayPulse: 0, strikePercentage: 0, maxVelo: 0, lastOuting: '', lastPitchCount: 0, restStatus: { type: 'no-data' }, notes: '', outings: [] },
  { id: '7', name: 'Luca DiMauro', sevenDayPulse: 0, strikePercentage: 0, maxVelo: 0, lastOuting: '', lastPitchCount: 0, restStatus: { type: 'no-data' }, notes: '', outings: [] },
  { id: '8', name: 'Mason Gomes', sevenDayPulse: 0, strikePercentage: 0, maxVelo: 0, lastOuting: '', lastPitchCount: 0, restStatus: { type: 'no-data' }, notes: '', outings: [] },
  { id: '9', name: 'Michael Castaldi', sevenDayPulse: 0, strikePercentage: 0, maxVelo: 0, lastOuting: '', lastPitchCount: 0, restStatus: { type: 'no-data' }, notes: '', outings: [] },
  { id: '10', name: 'Nico Aitchison', sevenDayPulse: 0, strikePercentage: 0, maxVelo: 0, lastOuting: '', lastPitchCount: 0, restStatus: { type: 'no-data' }, notes: '', outings: [] },
  { id: '11', name: 'Nicolas Srenk', sevenDayPulse: 0, strikePercentage: 0, maxVelo: 0, lastOuting: '', lastPitchCount: 0, restStatus: { type: 'no-data' }, notes: '', outings: [] },
  { id: '12', name: 'Sebastien Poulin', sevenDayPulse: 0, strikePercentage: 0, maxVelo: 0, lastOuting: '', lastPitchCount: 0, restStatus: { type: 'no-data' }, notes: '', outings: [] },
  { id: '13', name: 'Will Smith', sevenDayPulse: 0, strikePercentage: 0, maxVelo: 0, lastOuting: '', lastPitchCount: 0, restStatus: { type: 'no-data' }, notes: '', outings: [] },
];

export function calculatePitcherStats(
  pitcher: Pitcher,
  allOutings: Outing[],
  opts?: { seasonStart?: Date },
): Pitcher {
  // Prefer the real FK match; fall back to name matching only for outings
  // that don't have a resolved pitcherId (pre-Phase-2 rows, or an
  // ambiguous same-name lookup the DB trigger declined to guess at).
  const pitcherOutings = allOutings.filter(o =>
    o.pitcherId ? o.pitcherId === pitcher.id : o.pitcherName === pitcher.name
  );

  // Season-scoped subset for aggregate stats (strike %, max velo fallback).
  // History fields — outings list, last outing, notes, rest status — always
  // use the full history so returning players keep their record visible.
  const statOutings = opts?.seasonStart
    ? pitcherOutings.filter(o => new Date(o.date) >= opts.seasonStart!)
    : pitcherOutings;
  
  if (pitcherOutings.length === 0) {
    return {
      ...pitcher,
      sevenDayPulse: 0,
      strikePercentage: 0,
      maxVelo: 0,
      lastOuting: '',
      lastPitchCount: 0,
      restStatus: { type: 'no-data' },
      notes: '',
      outings: [],
      focus: undefined,
    };
  }

  // Calculate 7-day pulse (total pitches in last 7 days)
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const recentOutings = pitcherOutings.filter(o => new Date(o.date) >= sevenDaysAgo);
  const sevenDayPulse = recentOutings.reduce((sum, o) => sum + o.pitchCount, 0);

  // Calculate previous 7-day window for trend comparison
  const fourteenDaysAgo = new Date();
  fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);
  const previousOutings = pitcherOutings.filter(o => {
    const d = new Date(o.date);
    return d >= fourteenDaysAgo && d < sevenDaysAgo;
  });
  const previousPulse = previousOutings.reduce((sum, o) => sum + o.pitchCount, 0);

  // Strike percentage spans every outing this season where strikes were
  // tracked — not just the last 7 days. Coaches kept asking for the
  // season-long number on the player card and in the share/PDF surfaces
  // that pull from this same field.
  const allWithStrikes = statOutings.filter(o => o.strikes !== null);
  const allPitchesWithStrikes = allWithStrikes.reduce((sum, o) => sum + o.pitchCount, 0);
  const allStrikes = allWithStrikes.reduce((sum, o) => sum + (o.strikes ?? 0), 0);
  const strikePercentage = allPitchesWithStrikes > 0 ? (allStrikes / allPitchesWithStrikes) * 100 : 0;

  // Previous = season-up-to-7-days-ago, so the trend arrow tells coaches
  // whether the last week's outings nudged the season number up or down.
  const beforeRecentWithStrikes = statOutings.filter(o => o.strikes !== null && new Date(o.date) < sevenDaysAgo);
  const beforeRecentPitches = beforeRecentWithStrikes.reduce((sum, o) => sum + o.pitchCount, 0);
  const beforeRecentStrikes = beforeRecentWithStrikes.reduce((sum, o) => sum + (o.strikes ?? 0), 0);
  const previousStrikePercentage = beforeRecentPitches > 0 ? (beforeRecentStrikes / beforeRecentPitches) * 100 : 0;

  // Get max velo from 7-day window (fall back to all-time if no recent data)
  const recentMaxVelo = recentOutings.length > 0 ? Math.max(...recentOutings.map(o => o.maxVelo || 0)) : 0;
  const maxVelo = recentMaxVelo > 0 ? recentMaxVelo : Math.max(...statOutings.map(o => o.maxVelo || 0), 0);

  // Previous 7-day max velo
  const previousMaxVelo = previousOutings.length > 0 ? Math.max(...previousOutings.map(o => o.maxVelo || 0)) : 0;

  // Get most recent outing
  const sortedOutings = [...pitcherOutings].sort((a, b) => {
    const dateDiff = parseLocalDateAtNoon(b.date).getTime() - parseLocalDateAtNoon(a.date).getTime();
    if (dateDiff !== 0) return dateDiff;
    return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
  });
  const lastOutingData = sortedOutings[0];
  const lastOuting = lastOutingData?.date || '';
  const lastPitchCount = lastOuting
    ? pitcherOutings
        .filter((o) => o.date === lastOuting)
        .reduce((sum, o) => sum + o.pitchCount, 0)
    : 0;
  // notes/focus/coachNotes must reflect the actual most recent outing, not
  // whichever past outing happens to have something written in that field —
  // these are coach-inputted per outing, so if the coach didn't write a note
  // on their latest outing, the field should show blank, not silently fall
  // back to an older outing's note (e.g. a tournament from weeks ago).
  // Live ABs outings are excluded because their `notes` field holds
  // structured AB-tracking data, not freeform coach text.
  const mostRecentRelevantOuting = sortedOutings.find(o => o.eventType !== 'Live ABs');
  const notes = mostRecentRelevantOuting?.notes || '';
  const mostRecentFocus = mostRecentRelevantOuting?.focus;
  const mostRecentCoachNotes = mostRecentRelevantOuting?.coachNotes;

  // Calculate rest status based on arm care rules
  const restStatus = calculateRestStatus(lastOuting, lastPitchCount);

  // Helper for trend direction
  const getTrend = (current: number, previous: number) => {
    if (previous === 0 && current === 0) return { direction: 'stable' as const, diff: 0 };
    if (previous === 0) return { direction: 'up' as const, diff: current };
    const diff = current - previous;
    if (Math.abs(diff) < 0.01) return { direction: 'stable' as const, diff: 0 };
    return { direction: diff > 0 ? 'up' as const : 'down' as const, diff: Math.abs(diff) };
  };

  return {
    ...pitcher,
    sevenDayPulse,
    strikePercentage: parseFloat(strikePercentage.toFixed(2)),
    maxVelo,
    lastOuting,
    lastPitchCount,
    restStatus,
    notes,
    outings: pitcherOutings,
    armFlags: calculateArmFlags(pitcherOutings, opts?.seasonStart),
    focus: mostRecentFocus,
    coachNotes: mostRecentCoachNotes,
    trends: {
      pulse: getTrend(sevenDayPulse, previousPulse),
      strike: getTrend(strikePercentage, previousStrikePercentage),
      velo: getTrend(maxVelo, previousMaxVelo),
    },
  };
}
