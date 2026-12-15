import { useEffect, useMemo, useState, useCallback } from 'react';

import { useParams, Link, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/lib/logger';

import { Pitcher, Outing, getDaysRestNeeded, calculateRestStatus } from '@/types/pitcher';
import { calculatePitcherStats } from '@/lib/pitcher-data';
import { StatusBadge } from '@/components/StatusBadge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { PitchCountChart } from '@/components/PitchCountChart';
import { StrikeLocationViewer } from '@/components/StrikeLocationViewer';
import { VideoPlayer } from '@/components/VideoPlayer';
import { AccountabilityDialog } from '@/components/AccountabilityDialog';
import { usePitchLocations } from '@/hooks/use-pitch-locations';
import { BadgeGrid } from '@/components/BadgeGrid';
import { SeasonTrendsChart } from '@/components/SeasonTrendsChart';
import { evaluateBadges } from '@/types/badges';
import { useAchievementWindow } from '@/hooks/use-achievement-window';
import { PitchLocation } from '@/types/pitch-location';
import { useWorkouts } from '@/hooks/use-workouts';
import { usePageMeta } from '@/hooks/use-page-meta';
import { PitchTypeConfig, DEFAULT_PITCH_TYPES } from '@/types/pitch-location';
import { ProgressReportCard } from '@/components/ProgressReportCard';
import { generateReport } from '@/lib/generate-report';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { TrendingUp, Target, Crosshair, Gauge, Calendar, Video, Shield, ArrowLeft, ArrowRight, Play, MessageSquare, ClipboardCheck, Share2, Copy, Check, Download, Star, Users, Camera, Trophy, FileText, Sparkles } from 'lucide-react';
import { ThemeToggle } from '@/components/ThemeToggle';
import { normalizeMetricsSnapshot } from '@/hooks/use-report-card';
import { buildMetricsOverview } from '@/lib/report-card-metrics';
import hawksLogo from '@/assets/hawks-logo.png';
import { useDesignSystem } from '@/contexts/DesignSystemContext';
import { LiveAbsSummary } from '@/components/LiveAbsSummary';
import { currentSeasonRange, seasonLabel } from '@/lib/season';
import { LiveAbsDashboard } from '@/components/LiveAbsDashboard';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { WorkoutGallery } from '@/components/WorkoutGallery';
import { WhatsNewDialog } from '@/components/WhatsNewDialog';

interface PublishedReportCard {
  id: string;
  periodStart: string;
  periodEnd: string;
  summary: string;
  strengths: string;
  areas: string;
  tryoutFocus: string;
  positionPrimary: string | null;
  positionSupport1: string | null;
  positionSupport2: string | null;
  metricsOverview: string | null;
}

export default function PlayerDashboard() {
  const { playerId } = useParams<{ playerId: string }>();
  const navigate = useNavigate();
  const [pitcher, setPitcher] = useState<Pitcher | null>(null);
  const [outings, setOutings] = useState<Outing[]>([]);
  const [pitchTypes, setPitchTypes] = useState<PitchTypeConfig>(DEFAULT_PITCH_TYPES);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedVideoOuting, setSelectedVideoOuting] = useState<Outing | null>(null);
  const [showAccountability, setShowAccountability] = useState(false);
  const { fetchPublicPitchLocationsForPitcher } = usePitchLocations();
  const { setSystem, setAccentColor } = useDesignSystem();
  const [teamLogoUrl, setTeamLogoUrl] = useState<string | null>(null);
  const [allPitchLocations, setAllPitchLocations] = useState<PitchLocation[]>([]);
  const { filterByWindow: localFilterByWindow } = useAchievementWindow();
  const [publishedReportCard, setPublishedReportCard] = useState<PublishedReportCard | null>(null);
  const [teamAchievementStart, setTeamAchievementStart] = useState<Date | undefined>();
  const [teamAchievementEnd, setTeamAchievementEnd] = useState<Date | undefined>();
  const [teamLeaderboardStart, setTeamLeaderboardStart] = useState<Date | undefined>();
  const [teamLeaderboardEnd, setTeamLeaderboardEnd] = useState<Date | undefined>();

  // Use team achievement dates if available, otherwise fall back to localStorage
  const filterByWindow = useCallback(<T extends { date?: string; createdAt?: string }>(
    items: T[],
    dateField: 'date' | 'createdAt' = 'date'
  ): T[] => {
    const start = teamAchievementStart;
    if (!start) return localFilterByWindow(items, dateField);
    const startTime = start.getTime();
    return items.filter((item) => {
      const val = dateField === 'date' ? item.date : item.createdAt;
      if (!val) return true;
      return new Date(val).getTime() >= startTime;
    });
  }, [teamAchievementStart, localFilterByWindow]);
  const [linkCopied, setLinkCopied] = useState(false);
  const [teamId, setTeamId] = useState<string | null>(null);
  const [ownerId, setOwnerId] = useState<string | null>(null);
  const [isCoach, setIsCoach] = useState(false);

  // Only show enhanced view (report card) when ?advanced=1 is in the URL
  const searchParams = new URLSearchParams(window.location.search);
  const advancedEnabled = searchParams.get('advanced') === '1';
  const [showEnhancedView, setShowEnhancedView] = useState(false);

  const {
    assignments,
    completions, 
    isLoading: workoutsLoading,
    selectedWeekStart,
    setSelectedWeekStart,
    toggleCompletion,
    updateCompletionNotes,
    uploadCompletionPhoto,
    updateCompletionPhoto,
  } = useWorkouts(playerId);

  // All-time completions for Effort/Consistency grades (useWorkouts only loads selected week)
  const [allCompletions, setAllCompletions] = useState<{ assignmentId: string; weekStart: string; dayOfWeek: number }[]>([]);
  useEffect(() => {
    if (!playerId) return;
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase.rpc('get_public_pitcher_workout_completions', { p_pitcher_id: playerId });
      if (cancelled || error || !data) return;
      setAllCompletions(data.map((r: any) => ({ assignmentId: r.assignment_id, weekStart: r.week_start, dayOfWeek: r.day_of_week })));
    })();
    return () => { cancelled = true; };
  }, [playerId, completions.length]);

  // Coach-published report card for THIS player only — fetched through a
  // scoped security-definer RPC so nobody can enumerate every published card.
  useEffect(() => {
    if (!playerId) return;
    let cancelled = false;
    (async () => {
      const { data: rows, error } = await (supabase.rpc as any)('get_published_report_card', {
        p_pitcher_id: playerId,
      });
      if (cancelled) return;
      if (error) {
        logger.warn('Published report card failed to load:', error);
        return;
      }
      const data = Array.isArray(rows) ? rows[0] : rows;

      if (data) {
        setPublishedReportCard({
          id: data.id,
          periodStart: data.period_start,
          periodEnd: data.period_end,
          summary: data.narrative_summary ?? '',
          strengths: data.narrative_strengths ?? '',
          areas: data.narrative_areas ?? '',
          tryoutFocus: data.tryout_focus ?? '',
          positionPrimary: data.position_primary ?? null,
          positionSupport1: data.position_support_1 ?? null,
          positionSupport2: data.position_support_2 ?? null,
          metricsOverview: buildMetricsOverview(normalizeMetricsSnapshot(data.core_metrics_snapshot)),
        });
      } else {
        setPublishedReportCard(null);
      }
    })();
    return () => { cancelled = true; };
  }, [playerId]);

  const effortAssignments = useMemo(
    () => assignments.map((a) => ({
      id: a.id,
      frequency: a.frequency,
      createdAt: a.createdAt,
      expiresAt: a.expiresAt,
    })),
    [assignments]
  );

  const withTimeout = <T,>(promise: Promise<T>, ms = 8000): Promise<T> => {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('timeout')), ms);
      promise
        .then((value) => {
          clearTimeout(timer);
          resolve(value);
        })
        .catch((err) => {
          clearTimeout(timer);
          reject(err);
        });
    });
  };

  useEffect(() => {
    let cancelled = false;

    async function fetchPlayerData() {
      if (!playerId) {
        setError('Player ID not provided');
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        setError(null);

        // Fetch pitcher by ID
        const { data: pitcherRows, error: pitcherError } = await (supabase.rpc as any)('get_public_pitcher', { p_pitcher_id: playerId });

        if (pitcherError) throw pitcherError;
        const pitcherData = pitcherRows?.[0];

        if (!pitcherData) {
          setError('Player not found');
          setIsLoading(false);
          return;
        }

        if (!cancelled) {
          // Determine if the current viewer is a coach (signed-in team member or owner)
          supabase.auth.getUser().then(async ({ data: { user } }) => {
            if (cancelled || !user) return;
            if (pitcherData.team_id) {
              const { data: membership } = await supabase
                .from('team_members')
                .select('id')
                .eq('team_id', pitcherData.team_id)
                .eq('user_id', user.id)
                .maybeSingle();
              if (!cancelled && membership) setIsCoach(true);
            } else if (pitcherData.user_id && pitcherData.user_id === user.id) {
              if (!cancelled) setIsCoach(true);
            }
          });

          if (pitcherData.team_id) {
            setTeamId(pitcherData.team_id);
            (supabase.rpc as any)('get_public_team_info', { p_team_id: pitcherData.team_id })
              .then(({ data: teamRows }) => {
                const teamData = teamRows?.[0];
                if (!cancelled && teamData) {
                  if (teamData.achievement_from) setTeamAchievementStart(new Date(teamData.achievement_from + 'T00:00:00'));
                  if (teamData.achievement_to) setTeamAchievementEnd(new Date(teamData.achievement_to + 'T00:00:00'));
                  if (teamData.leaderboard_from) setTeamLeaderboardStart(new Date(teamData.leaderboard_from + 'T00:00:00'));
                  if (teamData.leaderboard_to) setTeamLeaderboardEnd(new Date(teamData.leaderboard_to + 'T00:00:00'));
                  setTeamLogoUrl(teamData.logo_url ?? null);
                  setSystem(teamData.design_system || 'athlete');
                  setAccentColor(teamData.brand_color ?? null);
                }
              });
          } else if (pitcherData.user_id) {
            setOwnerId(pitcherData.user_id);
            supabase
              .from('dashboard_settings' as any)
              .select('leaderboard_from, leaderboard_to, achievement_from, achievement_to')
              .eq('user_id', pitcherData.user_id)
              .maybeSingle()
              .then(({ data: settingsData }) => {
                if (!cancelled && settingsData) {
                  if ((settingsData as any).achievement_from) setTeamAchievementStart(new Date((settingsData as any).achievement_from + 'T00:00:00'));
                  if ((settingsData as any).achievement_to) setTeamAchievementEnd(new Date((settingsData as any).achievement_to + 'T00:00:00'));
                  if ((settingsData as any).leaderboard_from) setTeamLeaderboardStart(new Date((settingsData as any).leaderboard_from + 'T00:00:00'));
                  if ((settingsData as any).leaderboard_to) setTeamLeaderboardEnd(new Date((settingsData as any).leaderboard_to + 'T00:00:00'));
                }
              });
          }
        }

        // Fetch outings for this pitcher
        const { data: outingsDataRaw, error: outingsError } = await (supabase.rpc as any)('get_public_pitcher_outings', { p_pitcher_id: playerId });

        if (outingsError) throw outingsError;

        const outingsData = [...(outingsDataRaw || [])].sort(
          (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
        );

        // Map outings
        const mappedOutings: Outing[] = (outingsData || []).map((row) => ({
          id: row.id,
          timestamp: row.created_at,
          date: row.date,
          pitcherName: row.pitcher_name,
          pitcherId: row.pitcher_uuid ?? undefined,
          eventType: row.event_type as Outing['eventType'],
          pitchCount: row.pitch_count,
          strikes: row.strikes,
          maxVelo: row.max_velocity ?? 0,
          notes: row.notes ?? '',
          videoUrl: row.video_url ?? undefined,
          focus: row.focus ?? undefined,
          coachNotes: row.coach_notes ?? undefined,
          videoUrl1: row.video_url_1 ?? undefined,
          videoUrl2: row.video_url_2 ?? undefined,
          video1PitchType: row.video_1_pitch_type ?? undefined,
          video1Velocity: row.video_1_velocity ?? undefined,
          video2PitchType: row.video_2_pitch_type ?? undefined,
          video2Velocity: row.video_2_velocity ?? undefined,
        }));

        setOutings(mappedOutings);

        // Create pitcher object
        const basePitcher: Pitcher = {
          id: pitcherData.id,
          name: pitcherData.name,
          sevenDayPulse: 0,
          strikePercentage: 0,
          maxVelo: 0,
          lastOuting: '',
          lastPitchCount: 0,
          restStatus: { type: 'no-data' },
          notes: '',
          outings: [],
        };

        // Calculate stats
        const calculatedPitcher = calculatePitcherStats(basePitcher, mappedOutings);
        if (!cancelled) {
          setPitcher(calculatedPitcher);
        }

        // Pitch types already came back on the pitcher row itself — no second fetch needed.
        if (pitcherData.pitch_types && typeof pitcherData.pitch_types === 'object') {
          setPitchTypes(pitcherData.pitch_types as PitchTypeConfig);
        }

        void withTimeout(fetchPublicPitchLocationsForPitcher(playerId), 8000)
          .then((locs) => {
            if (!cancelled) setAllPitchLocations(locs);
          })
          .catch((err) => {
            console.warn('Pitch locations failed to load:', err);
          });
      } catch (err) {
        console.error('Error fetching player data:', err);
        setError('Failed to load player data');
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    fetchPlayerData();
    return () => {
      cancelled = true;
    };
  }, [playerId, fetchPublicPitchLocationsForPitcher, setSystem, setAccentColor]);

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '-';

    // dateStr is a Postgres DATE (YYYY-MM-DD). Using `new Date(dateStr)` treats it as UTC
    // and can render as the previous day in negative timezones.
    const parts = dateStr.split('-').map(Number);
    const date = parts.length === 3 && parts.every((n) => Number.isFinite(n))
      ? new Date(parts[0], parts[1] - 1, parts[2])
      : new Date(dateStr);

    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  // Dynamic page meta for sharing
  usePageMeta({
    title: pitcher ? `${pitcher.name} | Player Dashboard` : 'Player Dashboard | Arm Stats',
    description: pitcher 
      ? `View ${pitcher.name}'s pitching stats, arm care status, and performance history.`
      : 'Player pitching stats and arm care tracking.',
    ogTitle: pitcher ? `${pitcher.name} - Player Dashboard` : 'Player Dashboard',
    ogDescription: pitcher 
      ? `${pitcher.name}'s pitching stats: ${pitcher.sevenDayPulse} pitches (7-day), ${pitcher.strikePercentage.toFixed(0)}% strikes${pitcher.maxVelo ? `, ${pitcher.maxVelo} mph max velo` : ''}.`
      : 'Player pitching stats and arm care tracking.',
    ogType: 'profile',
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-muted-foreground">Loading...</div>
      </div>
    );
  }

  if (error || !pitcher) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4">
        <p className="text-destructive">{error || 'Player not found'}</p>
        <Link to="/" className="text-primary hover:underline flex items-center gap-2">
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>
      </div>
    );
  }

  const daysRestNeeded = pitcher.lastPitchCount > 0 ? getDaysRestNeeded(pitcher.lastPitchCount) : 0;

  return (
    <div className="min-h-screen bg-background overflow-x-hidden">
      <WhatsNewDialog publicMode scopeKey={playerId} />
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-lg border-b border-border/50">
        <div className="max-w-4xl mx-auto px-4 py-2 space-y-2">
          {/* Row 1: Name + Status */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <img src={teamLogoUrl ?? hawksLogo} alt="Team" className="w-9 h-9 object-contain shrink-0" />
              <h1 className="font-display text-lg font-bold text-foreground truncate">{pitcher.name}</h1>
            </div>
            <StatusBadge status={pitcher.restStatus} compact />
          </div>
          {/* Row 2: Action buttons */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {(teamId || ownerId) && (
              <Link to={teamId ? `/team/${teamId}` : `/dashboard/${ownerId}`}>
                <Button variant="outline" size="sm" className="h-7 text-xs px-2">
                  <Users className="w-3.5 h-3.5 mr-1" />
                  All Pitchers
                </Button>
              </Link>
            )}
            {assignments.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowAccountability(true)}
                className="h-7 text-xs px-2"
              >
                <ClipboardCheck className="w-3.5 h-3.5 mr-1" />
                Accountability
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                const badgeResults = evaluateBadges(filterByWindow(pitcher.outings, 'date'), filterByWindow(allPitchLocations, 'createdAt'), pitchTypes);
                generateReport({
                  pitcherName: pitcher.name,
                  outings: pitcher.outings,
                  badges: badgeResults,
                  sevenDayPulse: pitcher.sevenDayPulse,
                  maxVelo: pitcher.maxVelo,
                  strikePercentage: pitcher.strikePercentage,
                  lastOuting: pitcher.lastOuting,
                  workoutAssignments: effortAssignments,
                  workoutCompletions: allCompletions,
                });
              }}
              className="h-7 w-7 p-0"
              title="Download Report"
            >
              <Download className="w-3.5 h-3.5" />
            </Button>
            <ThemeToggle />
          </div>
          {/* Last updated indicator */}
          {(() => {
            const timestamps: number[] = [];
            outings.forEach((o) => {
              if (o.timestamp) {
                const t = new Date(o.timestamp).getTime();
                if (Number.isFinite(t)) timestamps.push(t);
              }
            });
            completions.forEach((c: any) => {
              if (c?.created_at) {
                const t = new Date(c.created_at).getTime();
                if (Number.isFinite(t)) timestamps.push(t);
              }
            });
            if (timestamps.length === 0) return null;
            const latest = new Date(Math.max(...timestamps));
            const now = Date.now();
            const diffMs = now - latest.getTime();
            const mins = Math.floor(diffMs / 60000);
            const hours = Math.floor(mins / 60);
            const days = Math.floor(hours / 24);
            let rel: string;
            if (mins < 1) rel = 'just now';
            else if (mins < 60) rel = `${mins} min${mins !== 1 ? 's' : ''} ago`;
            else if (hours < 24) rel = `${hours} hour${hours !== 1 ? 's' : ''} ago`;
            else if (days < 7) rel = `${days} day${days !== 1 ? 's' : ''} ago`;
            else rel = latest.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
            return (
              <p className="text-[10px] text-muted-foreground/70 italic">
                Last updated {rel}
              </p>
            );
          })()}
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6 space-y-6">
        {/* Arm Care Status Card - Hidden on mobile */}
        {(pitcher.lastPitchCount > 0 || pitcher.coachNotes) && (
          <Card className="glass-card border-primary/30 bg-primary/5 hidden md:block">
            <CardContent className="p-4">
              <div className="flex flex-col md:flex-row md:items-start gap-4">
                {/* Arm Care Section */}
                {pitcher.lastPitchCount > 0 && (
                  <div className="flex items-start gap-3 flex-1">
                    <div className="p-2 rounded-lg bg-primary/10">
                      <Shield className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <h4 className="font-display font-semibold text-foreground">Arm Care Status</h4>
                      <p className="text-sm text-muted-foreground mt-1">
                        Last outing: <span className="text-foreground font-medium">{pitcher.lastPitchCount} pitches</span>
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Rest required: <span className="text-foreground font-medium">{daysRestNeeded} day{daysRestNeeded !== 1 ? 's' : ''}</span>
                      </p>
                    </div>
                  </div>
                )}

                {/* Coach Notes Section */}
                {pitcher.coachNotes && (
                  <div className="flex items-start gap-3 flex-1">
                    <div className="p-2 rounded-lg bg-purple-500/10">
                      <MessageSquare className="w-5 h-5 text-purple-500" />
                    </div>
                    <div>
                      <h4 className="font-display font-semibold text-purple-500">Coach's Notes</h4>
                      <p className="text-sm text-foreground mt-1">{pitcher.coachNotes}</p>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Stats Grid */}
        {(() => {
          const totalPitches = outings.reduce((sum, o) => sum + o.pitchCount, 0);

          const strikePercentFor = (eventType: Outing['eventType']) => {
            const typeOutings = outings.filter((o) => o.eventType === eventType && o.strikes !== null);
            const pitches = typeOutings.reduce((sum, o) => sum + o.pitchCount, 0);
            const strikes = typeOutings.reduce((sum, o) => sum + (o.strikes ?? 0), 0);
            return pitches > 0 ? (strikes / pitches) * 100 : null;
          };
          const gameStrikePercent = strikePercentFor('Game');
          const bullpenStrikePercent = strikePercentFor('Bullpen');

          return (
            <div className="flex gap-3 overflow-x-auto pb-2 -mx-4 px-4 md:mx-0 md:px-0 md:grid md:grid-cols-6 snap-x snap-mandatory">
              {[
                { label: '7-Day Pulse', value: String(pitcher.sevenDayPulse), icon: TrendingUp, iconClass: 'text-primary', bgClass: 'bg-primary/10' },
                { label: 'Total Pitches', value: String(totalPitches), icon: TrendingUp, iconClass: 'text-primary', bgClass: 'bg-primary/10' },
                { label: 'Game Strike %', value: gameStrikePercent !== null ? `${gameStrikePercent.toFixed(1)}%` : '—', icon: Target, iconClass: 'text-accent', bgClass: 'bg-accent/10' },
                { label: 'Bullpen Strike %', value: bullpenStrikePercent !== null ? `${bullpenStrikePercent.toFixed(1)}%` : '—', icon: Crosshair, iconClass: 'text-warning', bgClass: 'bg-warning/10' },
                { label: 'Max Velo', value: pitcher.maxVelo ? String(pitcher.maxVelo) : '-', icon: Gauge, iconClass: 'text-status-danger', bgClass: 'bg-status-danger/10' },
                { label: 'Last Outing', value: formatDate(pitcher.lastOuting), icon: Calendar, iconClass: 'text-muted-foreground', bgClass: 'bg-muted', small: true },
              ].map((stat) => (
                <Card key={stat.label} className="stat-card min-w-[140px] flex-shrink-0 snap-start md:min-w-0 md:flex-shrink">
                  <CardContent className="p-4 flex flex-col items-center text-center gap-2">
                    <div className={`p-2 rounded-lg ${stat.bgClass}`}>
                      <stat.icon className={`w-5 h-5 ${stat.iconClass}`} />
                    </div>
                    <p className="text-xs text-muted-foreground">{stat.label}</p>
                    <p className={`font-bold text-foreground ${stat.small ? 'text-sm' : 'text-2xl'}`}>{stat.value}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          );
        })()}

        {/* Season Stats - Games Only (prominent, parent-facing) */}
        {(() => {
          const { start: seasonStart, end: seasonEnd } = currentSeasonRange();
          const startTs = seasonStart.getTime();
          const endTs = seasonEnd.getTime();
          const inSeason = (dateStr: string) => {
            const t = new Date(dateStr).getTime();
            return t >= startTs && t <= endTs;
          };
          const seasonOutings = outings.filter((o) => inSeason(o.date));
          const seasonGameOutings = seasonOutings.filter((o) => o.eventType === 'Game');
          if (seasonGameOutings.length === 0) return null;

          const totalPitches = seasonGameOutings.reduce((sum, o) => sum + o.pitchCount, 0);
          const withStrikes = seasonGameOutings.filter((o) => o.strikes !== null);
          const pitchesWithStrikes = withStrikes.reduce((sum, o) => sum + o.pitchCount, 0);
          const strikes = withStrikes.reduce((sum, o) => sum + (o.strikes ?? 0), 0);
          const strikePercent = pitchesWithStrikes > 0 ? (strikes / pitchesWithStrikes) * 100 : null;
          const maxVelo = Math.max(0, ...seasonGameOutings.map((o) => o.maxVelo || 0));

          return (
            <Card className="glass-card border-primary/30 bg-primary/5">
              <CardContent className="p-4 space-y-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-foreground flex items-center gap-2">
                    <Trophy className="w-5 h-5 text-primary" />
                    Season Stats
                    <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-primary/15 text-primary">
                      Games Only
                    </span>
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {seasonGameOutings.length} game{seasonGameOutings.length !== 1 ? 's' : ''} logged this season
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { label: 'Games', value: String(seasonGameOutings.length), icon: Calendar, iconClass: 'text-primary', bgClass: 'bg-primary/10' },
                    { label: 'Pitches', value: String(totalPitches), icon: TrendingUp, iconClass: 'text-primary', bgClass: 'bg-primary/10' },
                    { label: 'Strike %', value: strikePercent !== null ? `${strikePercent.toFixed(1)}%` : '-', icon: Target, iconClass: 'text-accent', bgClass: 'bg-accent/10' },
                    { label: 'Max Velo', value: maxVelo > 0 ? String(maxVelo) : '-', icon: Gauge, iconClass: 'text-status-danger', bgClass: 'bg-status-danger/10' },
                  ].map((stat) => (
                    <Card key={stat.label} className="stat-card">
                      <CardContent className="p-4 flex flex-col items-center text-center gap-2">
                        <div className={`p-2 rounded-lg ${stat.bgClass}`}>
                          <stat.icon className={`w-5 h-5 ${stat.iconClass}`} />
                        </div>
                        <p className="text-xs text-muted-foreground">{stat.label}</p>
                        <p className="font-bold text-foreground text-2xl">{stat.value}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                {/* Practice vs game exposure — season split by outing type */}
                {(() => {
                  const byType = new Map<Outing['eventType'], { count: number; pitches: number }>();
                  for (const o of seasonOutings) {
                    const e = byType.get(o.eventType) ?? { count: 0, pitches: 0 };
                    e.count += 1;
                    e.pitches += o.pitchCount;
                    byType.set(o.eventType, e);
                  }
                  const types: Outing['eventType'][] = ['Game', 'Bullpen', 'Live ABs', 'External'];
                  return (
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-1.5">
                        Season exposure — {seasonLabel()}
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {types.map((t) => {
                          const s = byType.get(t);
                          return (
                            <div
                              key={t}
                              className="rounded-lg border border-border/60 bg-background/60 px-2.5 py-1.5"
                            >
                              <p className="text-[11px] text-muted-foreground">{t}</p>
                              <p className="text-xs font-semibold text-foreground">
                                {s ? `${s.count} · ${s.pitches} pitches` : '—'}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                <SeasonTrendsChart
                  title="Season Progression"
                  subtitle="Game outings only"
                  outings={seasonGameOutings}
                />
              </CardContent>
            </Card>
          );
        })()}

        {/* Coach Report Card — only rendered when the coach has explicitly
            published one for this exact player. Nothing here is ever fetched
            or shown for any other pitcher_id. */}
        {publishedReportCard && (
          <Card className="glass-card border-accent/30 overflow-hidden">
            {/* Echoes the printed report card's brand band, so this reads as
                the same official document rather than a generic app card. */}
            <div
              className="h-1.5"
              style={{ background: 'linear-gradient(90deg, #ef4444 0%, #f59e0b 33%, #84cc16 66%, #10b981 100%)' }}
              aria-hidden
            />
            <CardContent className="p-5 space-y-5">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-accent/15 flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5 text-accent" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-lg font-bold text-foreground">Coach Report Card</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {formatDate(publishedReportCard.periodStart)} – {formatDate(publishedReportCard.periodEnd)}
                  </p>
                </div>
              </div>

              {(publishedReportCard.positionPrimary || publishedReportCard.positionSupport1 || publishedReportCard.positionSupport2) && (
                <div className="flex flex-wrap gap-1.5">
                  {[publishedReportCard.positionPrimary, publishedReportCard.positionSupport1, publishedReportCard.positionSupport2]
                    .filter((pos): pos is string => !!pos)
                    .map((pos, idx) => (
                      <span
                        key={`${pos}-${idx}`}
                        className={`text-xs font-medium px-2 py-0.5 rounded-full ${idx === 0 ? 'bg-accent/20 text-accent' : 'bg-secondary text-muted-foreground'}`}
                      >
                        {pos}
                      </span>
                    ))}
                </div>
              )}

              {publishedReportCard.metricsOverview && (
                <div className="rounded-lg border border-accent/20 bg-accent/5 p-3.5 flex gap-2.5">
                  <Sparkles className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-accent">This Period at a Glance</p>
                    <p className="text-sm text-foreground mt-1 leading-relaxed">{publishedReportCard.metricsOverview}</p>
                  </div>
                </div>
              )}

              <div className="divide-y divide-border/30">
                {publishedReportCard.summary && (
                  <div className="py-3.5 first:pt-0 last:pb-0">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Summary</p>
                    <p className="text-sm text-foreground mt-1.5 leading-relaxed">{publishedReportCard.summary}</p>
                  </div>
                )}
                {publishedReportCard.strengths && (
                  <div className="py-3.5 first:pt-0 last:pb-0">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Strengths</p>
                    <p className="text-sm text-foreground mt-1.5 leading-relaxed">{publishedReportCard.strengths}</p>
                  </div>
                )}
                {publishedReportCard.areas && (
                  <div className="py-3.5 first:pt-0 last:pb-0">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Areas to Work On</p>
                    <p className="text-sm text-foreground mt-1.5 leading-relaxed">{publishedReportCard.areas}</p>
                  </div>
                )}
                {publishedReportCard.tryoutFocus && (
                  <div className="py-3.5 first:pt-0 last:pb-0">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Focus for Fall Tryouts</p>
                    <p className="text-sm text-foreground mt-1.5 leading-relaxed">{publishedReportCard.tryoutFocus}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Enhanced View Toggle - only visible with ?advanced=1 URL param */}
        {advancedEnabled && (
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Star className="w-4 h-4 text-yellow-500" />
            <Label htmlFor="enhanced-view" className="text-sm font-medium cursor-pointer">
              Enhanced View
            </Label>
          </div>
          <Switch
            id="enhanced-view"
            checked={showEnhancedView}
            onCheckedChange={setShowEnhancedView}
          />
        </div>
        )}

        {/* Enhanced View: Report Card + Progress Timeline */}
        {showEnhancedView && (() => {
          const badgeResults = evaluateBadges(filterByWindow(pitcher.outings, 'date'), filterByWindow(allPitchLocations, 'createdAt'), pitchTypes);
          const seasonOutings = pitcher.outings
            .filter((o) => new Date(o.date).getFullYear() === new Date().getFullYear())
            .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

          return (
            <div className="space-y-4">
              <ProgressReportCard
                outings={pitcher.outings}
                badges={badgeResults}
                pitcherName={pitcher.name}
                workoutAssignments={effortAssignments}
                workoutCompletions={allCompletions}
              />

              {/* Progress Timeline */}
              {seasonOutings.length >= 2 && (
                <Card className="glass-card">
                  <CardHeader className="pb-3">
                    <CardTitle className="font-display text-lg flex items-center gap-2">
                      <TrendingUp className="w-5 h-5 text-primary" />
                      Progress Timeline
                    </CardTitle>
                    <p className="text-xs text-muted-foreground">
                      Outing-by-outing performance this season
                    </p>
                  </CardHeader>
                  <CardContent>
                    <div className="relative">
                      {/* Timeline line */}
                      <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-border" />

                      <div className="space-y-4">
                        {seasonOutings.map((outing, idx) => {
                          const strikePct = outing.strikes !== null && outing.pitchCount > 0
                            ? ((outing.strikes / outing.pitchCount) * 100)
                            : null;
                          const prevOuting = idx > 0 ? seasonOutings[idx - 1] : null;
                          const prevStrikePct = prevOuting && prevOuting.strikes !== null && prevOuting.pitchCount > 0
                            ? ((prevOuting.strikes / prevOuting.pitchCount) * 100)
                            : null;
                          const strikeDiff = strikePct !== null && prevStrikePct !== null
                            ? strikePct - prevStrikePct
                            : null;

                          const dotColor = strikePct !== null
                            ? strikePct >= 60 ? 'bg-[hsl(142,70%,45%)]'
                              : strikePct >= 45 ? 'bg-[hsl(38,92%,50%)]'
                              : 'bg-[hsl(0,72%,55%)]'
                            : 'bg-muted-foreground';

                          return (
                            <div key={outing.id} className="relative flex items-start gap-4 pl-1">
                              <div className={`relative z-10 w-7 h-7 rounded-full ${dotColor} flex items-center justify-center shrink-0`}>
                                <span className="text-[10px] font-bold text-white">{idx + 1}</span>
                              </div>
                              <div className="flex-1 min-w-0 pb-1">
                                <div className="flex items-baseline justify-between gap-2">
                                  <p className="text-sm font-semibold text-foreground truncate">
                                    {formatDate(outing.date)}
                                  </p>
                                  <span className="text-xs text-muted-foreground shrink-0">{outing.eventType}</span>
                                </div>
                                <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                                  <span>{outing.pitchCount} pitches</span>
                                  {strikePct !== null && (
                                    <span className="font-medium text-foreground">
                                      {strikePct.toFixed(0)}% strikes
                                    </span>
                                  )}
                                  {outing.maxVelo > 0 && <span>{outing.maxVelo} mph</span>}
                                  {strikeDiff !== null && Math.abs(strikeDiff) >= 1 && (
                                    <span className={strikeDiff > 0 ? 'text-[hsl(142,70%,45%)]' : 'text-[hsl(0,72%,55%)]'}>
                                      {strikeDiff > 0 ? '+' : ''}{strikeDiff.toFixed(0)}%
                                    </span>
                                  )}
                                </div>
                                {outing.focus && (
                                  <p className="text-xs text-primary mt-1 truncate">Focus: {outing.focus}</p>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          );
        })()}

        {/* Focus/Notes & Latest Video Section - Side by Side */}
        {(() => {
          const sortedOutings = [...outings].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
          const outingWithVideo = sortedOutings.find(o => o.videoUrl1 || o.videoUrl2 || o.videoUrl);
          
          const latestVideoUrl = outingWithVideo?.videoUrl1 || outingWithVideo?.videoUrl2 || outingWithVideo?.videoUrl;
          const latestPitchType = outingWithVideo?.videoUrl1
            ? outingWithVideo?.video1PitchType
            : outingWithVideo?.videoUrl2
              ? outingWithVideo?.video2PitchType
              : undefined;
          const latestVelocity = outingWithVideo?.videoUrl1
            ? outingWithVideo?.video1Velocity
            : outingWithVideo?.videoUrl2
              ? outingWithVideo?.video2Velocity
              : undefined;

          const hasVideo = !!latestVideoUrl;
          const hasFocus = !!pitcher.focus;
          const hasNotes = !!pitcher.notes;

          // If we have video OR focus/notes, show the section
          if (hasVideo || hasFocus || hasNotes) {
            // If video exists: 2-column layout with stacked focus/notes on left, video on right
            if (hasVideo) {
              return (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                  {/* Stacked Focus & Notes on left */}
                  {(hasFocus || hasNotes) && (
                    <div className="flex flex-col gap-4">
                      {hasFocus && (
                        <Card className="glass-card border-accent/30 bg-accent/5">
                          <CardContent className="p-4">
                            <p className="text-sm font-medium text-accent">Current Focus</p>
                            <p className="text-foreground mt-1">{pitcher.focus}</p>
                          </CardContent>
                        </Card>
                      )}
                      {hasNotes && (
                        <Card className="glass-card">
                          <CardContent className="p-4">
                            <p className="text-sm font-medium text-muted-foreground">Latest Notes</p>
                            <p className="text-foreground mt-1">{pitcher.notes}</p>
                          </CardContent>
                        </Card>
                      )}
                    </div>
                  )}

                  {/* Latest Video on right */}
                  <Card className="glass-card">
                    <CardHeader className="pb-2">
                      <CardTitle className="font-display text-lg flex items-center gap-2">
                        <Play className="w-5 h-5 text-primary" />
                        Latest Video
                      </CardTitle>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(outingWithVideo!.date)} - {outingWithVideo!.eventType}
                      </p>
                    </CardHeader>
                    <CardContent>
                      <VideoPlayer
                        url={latestVideoUrl!}
                        pitchType={latestPitchType}
                        velocity={latestVelocity}
                        pitchTypes={pitchTypes}
                      />
                    </CardContent>
                  </Card>
                </div>
              );
            }

            // No video: Focus and Notes side by side
            return (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                {hasFocus && (
                  <Card className="glass-card border-accent/30 bg-accent/5">
                    <CardContent className="p-4">
                      <p className="text-sm font-medium text-accent">Current Focus</p>
                      <p className="text-foreground mt-1">{pitcher.focus}</p>
                    </CardContent>
                  </Card>
                )}
                {hasNotes && (
                  <Card className="glass-card">
                    <CardContent className="p-4">
                      <p className="text-sm font-medium text-muted-foreground">Latest Notes</p>
                      <p className="text-foreground mt-1">{pitcher.notes}</p>
                    </CardContent>
                  </Card>
                )}
              </div>
            );
          }

          return null;
        })()}

        {/* Season Trends Chart */}
        <SeasonTrendsChart outings={pitcher.outings} />

        {/* Season Pitch Count Chart */}
        <PitchCountChart outings={pitcher.outings} />

        {/* Strike Location Viewer */}
        <StrikeLocationViewer
          pitcherId={pitcher.id}
          outings={pitcher.outings}
          pitchTypes={pitchTypes}
        />

        {/* Achievements */}
        <BadgeGrid badges={evaluateBadges(filterByWindow(pitcher.outings, 'date'), filterByWindow(allPitchLocations, 'createdAt'), pitchTypes)} />

        {/* Outing History - Read Only */}
        <Card className="glass-card">
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-lg">Outing History</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <Tabs defaultValue="all">
              <TabsList className="w-full mb-4">
                <TabsTrigger value="all" className="flex-1">All Outings</TabsTrigger>
                <TabsTrigger value="live-abs" className="flex-1">Live ABs</TabsTrigger>
              </TabsList>

              <TabsContent value="all">
                {pitcher.outings.length === 0 ? (
                  <p className="text-muted-foreground text-center py-8">No outings recorded yet.</p>
                ) : (
                  <div className="space-y-3">
                    {pitcher.outings
                      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                      .map((outing) => (
                        <div
                          key={outing.id}
                          className="p-4 rounded-lg bg-secondary/50 border border-border/30"
                        >
                          <div className="flex items-start justify-between mb-2">
                            <div>
                              <p className="font-semibold text-foreground">{formatDate(outing.date)}</p>
                              <p className="text-sm text-accent">{outing.eventType}</p>
                            </div>
                            {/* Video indicators */}
                            <div className="flex items-center gap-2">
                              {(outing.videoUrl1 || outing.videoUrl2 || outing.videoUrl) && (
                                <button
                                  onClick={() => setSelectedVideoOuting(outing)}
                                  className="flex items-center justify-center gap-1.5 h-10 px-3 rounded-lg text-sm text-primary hover:text-primary/80 hover:bg-primary/10 active:scale-95 transition-all"
                                  style={{ WebkitTapHighlightColor: 'transparent' }}
                                >
                                  <Video className="w-4 h-4" />
                                  <span className="text-xs font-medium">
                                    {outing.videoUrl1 && outing.videoUrl2 ? '2 videos' : '1 video'}
                                  </span>
                                </button>
                              )}
                            </div>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-4 text-sm">
                            <div>
                              <span className="text-muted-foreground">Pitches: </span>
                              <span className="font-medium text-foreground">{outing.pitchCount}</span>
                              <span className="text-xs text-muted-foreground ml-1">
                                ({getDaysRestNeeded(outing.pitchCount)}d rest)
                              </span>
                            </div>
                            <div>
                              <span className="text-muted-foreground">Strikes: </span>
                              {outing.strikes !== null ? (
                                <>
                                  <span className="font-medium text-foreground">{outing.strikes}</span>
                                  <span className="text-xs text-muted-foreground ml-1">
                                    ({outing.pitchCount > 0 ? ((outing.strikes / outing.pitchCount) * 100).toFixed(0) : 0}%)
                                  </span>
                                </>
                              ) : (
                                <span className="text-muted-foreground italic">N/A</span>
                              )}
                            </div>
                            <div>
                              <span className="text-muted-foreground">Velo: </span>
                              <span className="font-medium text-foreground">{outing.maxVelo || '-'}</span>
                            </div>
                          </div>
                          {outing.focus && (
                            <p className="mt-2 text-sm text-primary border-t border-border/30 pt-2">
                              <span className="font-medium">Focus:</span> {outing.focus}
                            </p>
                          )}
                          {outing.eventType === 'Live ABs'
                            ? <LiveAbsSummary notes={outing.notes} />
                            : outing.notes && (
                                <p className="mt-2 text-sm text-muted-foreground border-t border-border/30 pt-2">
                                  {outing.notes}
                                </p>
                              )
                          }
                          {outing.coachNotes && (
                            <div className="mt-2 text-sm border-t border-border/30 pt-2 flex items-start gap-2">
                              <MessageSquare className="w-4 h-4 text-purple-500 shrink-0 mt-0.5" />
                              <div>
                                <span className="font-medium text-purple-500">Coach's Notes:</span>
                                <p className="text-foreground mt-0.5">{outing.coachNotes}</p>
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="live-abs">
                <LiveAbsDashboard outings={pitcher.outings} pitchLocations={allPitchLocations} formatDate={formatDate} />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Workout Photo Gallery */}
        {playerId && (
          <Card className="glass-card border-primary/20">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-base">
                <Camera className="w-4 h-4 text-primary" />
                Workout Gallery
              </CardTitle>
              <Button
                variant="ghost"
                size="sm"
                className="text-xs text-primary gap-1"
                onClick={() => navigate(`/team/${teamId}/wall`)}
              >
                View Team Wall <ArrowRight className="w-3 h-3" />
              </Button>
            </CardHeader>
            <CardContent className="pt-0">
              <WorkoutGallery pitcherId={playerId} disableLightbox />
            </CardContent>
          </Card>
        )}

        {/* Share & Footer */}
        <Card className="glass-card border-primary/20">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-foreground">Share this dashboard</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Send this link to family and coaches
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    navigator.clipboard.writeText(window.location.href);
                    setLinkCopied(true);
                    setTimeout(() => setLinkCopied(false), 2000);
                  }}
                >
                  {linkCopied ? (
                    <Check className="w-4 h-4 mr-1.5 text-[hsl(142,70%,45%)]" />
                  ) : (
                    <Copy className="w-4 h-4 mr-1.5" />
                  )}
                  {linkCopied ? 'Copied!' : 'Copy Link'}
                </Button>
                {'share' in navigator && (
                  <Button
                    size="sm"
                    onClick={() => {
                      navigator.share?.({
                        title: `${pitcher.name} - Pitching Dashboard`,
                        text: `Check out ${pitcher.name}'s pitching stats and arm care dashboard!`,
                        url: window.location.href,
                      }).catch(() => {});
                    }}
                  >
                    <Share2 className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
        <div className="text-center text-xs text-muted-foreground pt-2 pb-8">
          <p>Powered by Diamond Doc Dash</p>
        </div>
      </main>

      {/* Video Dialog */}
      <Dialog open={!!selectedVideoOuting} onOpenChange={() => setSelectedVideoOuting(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Video className="w-5 h-5 text-primary" />
              Session Videos
            </DialogTitle>
            {selectedVideoOuting && (
              <p className="text-sm text-muted-foreground">
                {formatDate(selectedVideoOuting.date)} - {selectedVideoOuting.eventType}
              </p>
            )}
          </DialogHeader>
          
          {selectedVideoOuting && (
            <div className="space-y-4">
              {selectedVideoOuting.videoUrl1 && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-2">Video 1</p>
                  <VideoPlayer
                    url={selectedVideoOuting.videoUrl1}
                    pitchType={selectedVideoOuting.video1PitchType}
                    velocity={selectedVideoOuting.video1Velocity}
                    pitchTypes={pitchTypes}
                  />
                </div>
              )}
              {selectedVideoOuting.videoUrl2 && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-2">Video 2</p>
                  <VideoPlayer
                    url={selectedVideoOuting.videoUrl2}
                    pitchType={selectedVideoOuting.video2PitchType}
                    velocity={selectedVideoOuting.video2Velocity}
                    pitchTypes={pitchTypes}
                  />
                </div>
              )}

              {selectedVideoOuting.videoUrl && !selectedVideoOuting.videoUrl1 && !selectedVideoOuting.videoUrl2 && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-2">Video</p>
                  <VideoPlayer
                    url={selectedVideoOuting.videoUrl}
                    pitchTypes={pitchTypes}
                  />
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
      {/* Accountability Dialog */}
      <AccountabilityDialog
        open={showAccountability}
        onOpenChange={setShowAccountability}
        assignments={assignments}
        completions={completions}
        pitcherId={playerId || ''}
        onToggleDay={(assignmentId, dayOfWeek) => 
          toggleCompletion(assignmentId, playerId || '', dayOfWeek)
        }
        onUpdateNotes={updateCompletionNotes}
        onUploadPhoto={uploadCompletionPhoto}
        onUpdatePhoto={updateCompletionPhoto}
        achievementStart={teamAchievementStart}
        achievementEnd={teamAchievementEnd}
        selectedWeekStart={isCoach ? selectedWeekStart : undefined}
        onWeekChange={isCoach ? setSelectedWeekStart : undefined}
      />
    </div>
  );
}
