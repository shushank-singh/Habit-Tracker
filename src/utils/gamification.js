import { getCheckStatus } from './habitStatus';
import { MOOD_OPTIONS } from './themes';

/**
 * Compute per-habit streak & counts where 'freeze' (Streak Shield) protects
 * an active streak across rest days without breaking the chain.
 */
export function computeHabitStreakStats(habitIdx, checks, totalDays) {
  let completedDays = 0;
  let missedDays = 0;
  let frozenDays = 0;
  let bestStreak = 0;
  let runningStreak = 0;
  let lastDoneDay = 0;
  const dayStatuses = [];

  for (let day = 1; day <= totalDays; day++) {
    const status = getCheckStatus(checks?.[`${habitIdx}-${day}`]);
    dayStatuses.push({ day, status });

    if (status === 'done') {
      completedDays++;
      runningStreak++;
      lastDoneDay = day;
      if (runningStreak > bestStreak) {
        bestStreak = runningStreak;
      }
    } else if (status === 'freeze') {
      frozenDays++;
      // Shield bridges an active streak without resetting it
    } else {
      if (status === 'missed') missedDays++;
      runningStreak = 0;
    }
  }

  let currentStreak = 0;
  if (lastDoneDay > 0) {
    for (let day = lastDoneDay; day >= 1; day--) {
      const s = getCheckStatus(checks?.[`${habitIdx}-${day}`]);
      if (s === 'done') {
        currentStreak++;
      } else if (s === 'freeze') {
        // Bridge across shielded rest day
        continue;
      } else {
        break;
      }
    }
  }

  return {
    completedDays,
    missedDays,
    frozenDays,
    currentStreak,
    bestStreak,
    dayStatuses,
  };
}

/**
 * Evaluate milestone achievement badges for a monthly sheet.
 */
export function evaluateMilestoneBadges(state) {
  const totalDays = state?.monthType || 31;
  const namedHabits = (state?.dailyHabits || [])
    .map((h, idx) => (h.name?.trim() ? { ...h, idx } : null))
    .filter(Boolean);

  let totalDone = 0;
  let totalFrozen = 0;
  let topBestStreak = 0;

  namedHabits.forEach((h) => {
    const stats = computeHabitStreakStats(h.idx, state?.checks, totalDays);
    totalDone += stats.completedDays;
    totalFrozen += stats.frozenDays;
    if (stats.bestStreak > topBestStreak) {
      topBestStreak = stats.bestStreak;
    }
  });

  // Also count frozen cells on unnamed rows just in case
  if (totalFrozen === 0 && state?.checks) {
    totalFrozen = Object.values(state.checks).filter((v) => getCheckStatus(v) === 'freeze').length;
  }

  let perfectDays = 0;
  if (namedHabits.length > 0) {
    for (let day = 1; day <= totalDays; day++) {
      const allDoneOrShielded = namedHabits.every(
        (h) => getCheckStatus(state?.checks?.[`${h.idx}-${day}`]) === 'done'
      );
      if (allDoneOrShielded) perfectDays++;
    }
  }

  const totalPossible = namedHabits.length * totalDays;
  const overallRate = totalPossible > 0 ? Math.round((totalDone / totalPossible) * 100) : 0;

  const journalCount = Object.values(state?.dailyNotes || {}).filter((t) => t?.trim()).length;
  const moodCount = Object.keys(state?.moods || {}).length;

  return [
    {
      id: 'first_tick',
      icon: '🌱',
      title: 'First Step',
      desc: 'Log your first completed habit',
      unlocked: totalDone >= 1,
      progressText: totalDone >= 1 ? 'Unlocked' : '0/1 check',
      color: '#10b981',
    },
    {
      id: 'streak_7',
      icon: '🔥',
      title: 'Week Warrior',
      desc: 'Reach a 7-day habit streak',
      unlocked: topBestStreak >= 7,
      progressText: topBestStreak >= 7 ? `${topBestStreak}d streak` : `${topBestStreak}/7 days`,
      color: '#f59e0b',
    },
    {
      id: 'streak_14',
      icon: '⚡',
      title: 'Fortnight Force',
      desc: 'Sustain a 14-day habit streak',
      unlocked: topBestStreak >= 14,
      progressText: topBestStreak >= 14 ? `${topBestStreak}d streak` : `${topBestStreak}/14 days`,
      color: '#6366f1',
    },
    {
      id: 'streak_21',
      icon: '👑',
      title: '21-Day Mastery',
      desc: 'Lock in a 21-day habit streak',
      unlocked: topBestStreak >= 21,
      progressText: topBestStreak >= 21 ? `${topBestStreak}d streak` : `${topBestStreak}/21 days`,
      color: '#eab308',
    },
    {
      id: 'perfect_day',
      icon: '🌟',
      title: 'Perfect Day',
      desc: 'Complete 100% of active habits in a day',
      unlocked: perfectDays >= 1,
      progressText: perfectDays >= 1 ? `${perfectDays} perfect day${perfectDays > 1 ? 's' : ''}` : '0/1 day',
      color: '#1D9589',
    },
    {
      id: 'streak_shield',
      icon: '❄️',
      title: 'Shield Strategist',
      desc: 'Protect a streak using a Rest Shield',
      unlocked: totalFrozen >= 1,
      progressText: totalFrozen >= 1 ? `${totalFrozen} shield${totalFrozen > 1 ? 's' : ''} used` : 'Right-click / cycle to ❄️',
      color: '#0284c7',
    },
    {
      id: 'mindful_reflector',
      icon: '📝',
      title: 'Mindful Reflector',
      desc: 'Write 3+ daily journal notes or 5+ moods',
      unlocked: journalCount >= 3 || moodCount >= 5,
      progressText:
        journalCount >= 3 || moodCount >= 5
          ? `${journalCount} notes · ${moodCount} moods`
          : `${journalCount}/3 notes`,
      color: '#ec4899',
    },
    {
      id: 'monthly_legend',
      icon: '🏆',
      title: 'Monthly Legend',
      desc: '80%+ overall rate with 3+ habits',
      unlocked: namedHabits.length >= 3 && overallRate >= 80,
      progressText: `${overallRate}% / 80%`,
      color: '#d97706',
    },
  ];
}

/**
 * Compute detailed Week 1–5 summaries combining daily habit checks,
 * weekly goals, perfect days, and dominant mood per week.
 */
export function computeWeeklySummaries(state) {
  const totalDays = state?.monthType || 31;
  const namedDaily = (state?.dailyHabits || [])
    .map((h, idx) => (h.name?.trim() ? { ...h, idx } : null))
    .filter(Boolean);
  const namedWeekly = (state?.weeklyHabits || []).filter((w) => w.name?.trim());

  const ranges = [
    { weekIdx: 0, label: 'Week 1', short: 'W1', start: 1, end: 7 },
    { weekIdx: 1, label: 'Week 2', short: 'W2', start: 8, end: Math.min(14, totalDays) },
    { weekIdx: 2, label: 'Week 3', short: 'W3', start: 15, end: Math.min(21, totalDays) },
    { weekIdx: 3, label: 'Week 4', short: 'W4', start: 22, end: Math.min(28, totalDays) },
  ];
  if (totalDays > 28) {
    ranges.push({ weekIdx: 4, label: 'Week 5', short: 'W5', start: 29, end: totalDays });
  }

  return ranges.map((r) => {
    const spanDays = r.end - r.start + 1;
    let doneCount = 0;
    let missedCount = 0;
    let freezeCount = 0;
    let perfectDays = 0;
    const moodFreq = {};

    for (let d = r.start; d <= r.end; d++) {
      let dayDone = 0;
      namedDaily.forEach((h) => {
        const s = getCheckStatus(state?.checks?.[`${h.idx}-${d}`]);
        if (s === 'done') {
          doneCount++;
          dayDone++;
        } else if (s === 'missed') {
          missedCount++;
        } else if (s === 'freeze') {
          freezeCount++;
        }
      });

      if (namedDaily.length > 0 && dayDone === namedDaily.length) {
        perfectDays++;
      }

      const mId = state?.moods?.[d];
      if (mId) moodFreq[mId] = (moodFreq[mId] || 0) + 1;
    }

    const totalPossible = namedDaily.length * spanDays;
    const effectiveDenom = Math.max(1, totalPossible - freezeCount);
    const completionPct =
      totalPossible > 0
        ? Math.min(100, Math.round((doneCount / effectiveDenom) * 100))
        : 0;

    let topMoodId = null;
    let topMoodCount = 0;
    Object.entries(moodFreq).forEach(([id, cnt]) => {
      if (cnt > topMoodCount) {
        topMoodCount = cnt;
        topMoodId = id;
      }
    });
    const topMood = MOOD_OPTIONS.find((m) => m.id === topMoodId) || null;

    const weeklyGoalsDone = namedWeekly.filter(
      (w) => getCheckStatus(w.weeks?.[r.weekIdx]) === 'done'
    ).length;

    const hasAnyLog = doneCount > 0 || missedCount > 0 || freezeCount > 0;
    let tag = 'Upcoming';
    if (hasAnyLog) {
      if (completionPct >= 85) tag = 'Peak Week';
      else if (completionPct >= 60) tag = 'Strong';
      else tag = 'Building';
    }

    return {
      ...r,
      daysLabel: r.start === r.end ? `Day ${r.start}` : `Days ${r.start}–${r.end}`,
      doneCount,
      missedCount,
      freezeCount,
      perfectDays,
      completionPct: hasAnyLog ? completionPct : 0,
      hasAnyLog,
      topMood,
      weeklyGoalsDone,
      weeklyGoalsTotal: namedWeekly.length,
      tag,
    };
  });
}
