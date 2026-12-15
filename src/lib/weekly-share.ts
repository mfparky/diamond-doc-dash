import { format, startOfWeek, endOfWeek, isWithinInterval } from 'date-fns';
import { Outing, Pitcher } from '@/types/pitcher';

export interface WeekRange {
  start: Date;
  end: Date;
  label: string;
}

/** Current calendar week, Monday–Sunday. */
export function currentWeekRange(now: Date = new Date()): WeekRange {
  const start = startOfWeek(now, { weekStartsOn: 1 });
  const end = endOfWeek(now, { weekStartsOn: 1 });
  return {
    start,
    end,
    label: `Week of ${format(start, 'MMM d')}`,
  };
}

const EVENT_LABELS: Record<Outing['eventType'], string> = {
  Game: 'game',
  Bullpen: 'bullpen',
  External: 'external',
  'Live ABs': 'live ABs',
};

function statusLine(pitcher: Pitcher): string {
  const rs = pitcher.restStatus;
  switch (rs.type) {
    case 'active':
      return 'Ready';
    case 'resting':
      return `Resting (day ${rs.daysCurrent} of ${rs.daysNeeded})`;
    case 'threw-today':
      return 'Threw today';
    default:
      return 'No data';
  }
}

function flagNotes(pitcher: Pitcher): string[] {
  const notes: string[] = [];
  const flags = pitcher.armFlags;
  if (!flags) return notes;
  if (flags.workloadSpike) notes.push('workload spike');
  if (flags.veloDrop && flags.veloDelta !== null) {
    notes.push(`velo ${Math.abs(Math.round(flags.veloDelta))}mph below avg`);
  }
  if (flags.strikeDrop && flags.strikeDelta !== null) {
    notes.push(`strike% ${Math.abs(Math.round(flags.strikeDelta))}pts below avg`);
  }
  return notes;
}

/**
 * Plain-text weekly arm-status update for parent group chats.
 * One line per roster arm: pitches this week, activity split, rest status, flags.
 */
export function generateWeeklyArmSummary(
  pitchers: Pitcher[],
  outings: Outing[],
  now: Date = new Date(),
): string {
  const { start, end, label } = currentWeekRange(now);
  const lines: string[] = [`Arm status — ${label}`, ''];

  const sorted = [...pitchers].sort((a, b) => a.name.localeCompare(b.name));
  for (const pitcher of sorted) {
    const weekOutings = outings.filter((o) => {
      if (o.pitcherName !== pitcher.name) return false;
      const d = new Date(o.date);
      return d >= start && d <= end;
    });
    const pitches = weekOutings.reduce((s, o) => s + o.pitchCount, 0);

    const parts: string[] = [];
    if (weekOutings.length > 0) {
      const split = weekOutings
        .reduce<Record<string, number>>((acc, o) => {
          const key = EVENT_LABELS[o.eventType] ?? o.eventType;
          acc[key] = (acc[key] ?? 0) + o.pitchCount;
          return acc;
        }, {});
      const splitText = Object.entries(split)
        .map(([k, v]) => `${v} ${k}`)
        .join(', ');
      parts.push(`${pitches} pitches (${splitText})`);
    } else {
      parts.push('no outings');
    }

    parts.push(statusLine(pitcher));
    const notes = flagNotes(pitcher);
    if (notes.length > 0) parts.push(`⚠ ${notes.join(', ')}`);

    lines.push(`${pitcher.name} — ${parts.join(' • ')}`);
  }

  lines.push('');
  lines.push('Powered by Diamond Doc Dash');
  return lines.join('\n');
}
