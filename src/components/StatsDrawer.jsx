import React, { useState } from 'react';
import {
  X,
  Award,
  Flame,
  CheckCircle,
  Calendar,
  Trophy,
  Sparkles,
  Target,
  Zap,
  RefreshCw,
  History,
} from 'lucide-react';
import { STATUS_COLORS, getCheckStatus } from '../utils/habitStatus';
import { MOOD_OPTIONS, getPalette } from '../utils/themes';
import { getSortedArchiveEntries } from '../utils/archive';
import {
  isSheetCurrentMonth,
  getTodayParts,
  getTimeGreeting,
} from '../utils/dateTime';
import {
  computeHabitStreakStats,
  evaluateMilestoneBadges,
  computeWeeklySummaries,
} from '../utils/gamification';

const STUDY_QUOTES = [
  {
    quote: 'Success is the sum of small efforts, repeated day in and day out.',
    author: 'Robert Collier',
  },
  {
    quote: 'Discipline is choosing between what you want now and what you want most.',
    author: 'Abraham Lincoln',
  },
  {
    quote: 'The secret of getting ahead is getting started — one focused block at a time.',
    author: 'Mark Twain',
  },
  {
    quote: 'Don’t watch the clock; do what it does. Keep going.',
    author: 'Sam Levenson',
  },
  {
    quote: 'Consistency beats intensity. Twenty minutes every day builds mastery.',
    author: 'Study Principle',
  },
  {
    quote: 'A little progress each day adds up to extraordinary results on exam day.',
    author: 'Study Principle',
  },
];

function getStudyRank(rate, totalCompleted) {
  if (totalCompleted === 0) return { label: 'Ready to Begin', bg: '#f3f1ec', color: '#57534e' };
  if (rate >= 85) return { label: 'Top Scholar', bg: 'rgba(5, 74, 41, 0.14)', color: '#054a29' };
  if (rate >= 65) return { label: 'Honor Momentum', bg: 'rgba(29, 149, 137, 0.14)', color: '#0f766e' };
  if (rate >= 40) return { label: 'Steady Builder', bg: 'rgba(212, 196, 103, 0.25)', color: '#785a0a' };
  return { label: 'Warming Up', bg: '#fef3c7', color: '#92400e' };
}

function getMotivationalNudge(rate, topStreak, perfectDays, totalMissed) {
  if (rate >= 80) {
    return `Outstanding discipline! You have ${perfectDays} perfect study day${perfectDays === 1 ? '' : 's'} and a ${topStreak}-day best streak.`;
  }
  if (topStreak >= 5) {
    return `Your ${topStreak}-day streak proves you can stay locked in. Protect the chain today!`;
  }
  if (totalMissed > 0) {
    return `You showed up ${rate}% so far — remember the "never miss twice" rule and bounce back stronger today.`;
  }
  return 'Every green tick builds momentum. Focus on completing just today’s core study habits!';
}

export default function StatsDrawer({
  isOpen,
  onClose,
  state,
  archive,
  todayDate = new Date(),
  onSelectMonthKey,
  onOpenStory,
  deskTheme = 'light',
  colorPalette = 'classic',
}) {
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [hoveredDay, setHoveredDay] = useState(null);

  if (!isOpen) return null;

  const todayInfo = getTodayParts(todayDate);
  const greeting = getTimeGreeting(todayDate);
  const isCurrentMonthSheet = isSheetCurrentMonth(state, todayDate);
  const activePalette = getPalette(colorPalette);
  const numberBoxColors = activePalette.numberBoxColors;
  const trackColors = activePalette.trackColors;
  const totalDays = state.monthType || 31;
  const todayDayNum = isCurrentMonthSheet
    ? Math.min(Math.max(1, todayDate.getDate()), totalDays)
    : null;

  // Per-habit breakdown (with Streak Shield freeze support)
  const habitStats = (state.dailyHabits || [])
    .map((habit, idx) => {
      if (!habit.name?.trim()) return null;

      const streakData = computeHabitStreakStats(idx, state.checks, totalDays);
      const percent = Math.round((streakData.completedDays / totalDays) * 100);

      return {
        id: habit.id,
        idx,
        num: habit.num || `${idx + 1}`,
        name: habit.name,
        badgeColor: numberBoxColors[idx],
        trackColor: trackColors[idx],
        ...streakData,
        totalDays,
        percent,
      };
    })
    .filter(Boolean);

  const activeCount = habitStats.length;
  const totalPossible = activeCount * totalDays;
  const totalCompleted = habitStats.reduce((sum, h) => sum + h.completedDays, 0);
  const totalMissed = habitStats.reduce((sum, h) => sum + h.missedDays, 0);
  const totalFrozen = habitStats.reduce((sum, h) => sum + h.frozenDays, 0);
  const totalRemaining = Math.max(0, totalPossible - totalCompleted - totalMissed - totalFrozen);
  const overallRate = totalPossible > 0 ? Math.round((totalCompleted / totalPossible) * 100) : 0;
  let elapsedDone = 0;
  if (todayDayNum && activeCount > 0) {
    habitStats.forEach((h) => {
      for (let i = 0; i < todayDayNum; i++) {
        if (h.dayStatuses[i]?.status === 'done') elapsedDone++;
      }
    });
  }
  const paceTotal = todayDayNum ? activeCount * todayDayNum : 0;
  const paceRate = paceTotal > 0 ? Math.round((elapsedDone / paceTotal) * 100) : overallRate;
  const topStreak = habitStats.reduce((max, h) => Math.max(max, h.bestStreak), 0);
  const topCurrentStreak = habitStats.reduce((max, h) => Math.max(max, h.currentStreak), 0);

  const milestoneBadges = evaluateMilestoneBadges(state);
  const unlockedBadgesCount = milestoneBadges.filter((b) => b.unlocked).length;
  const weeklySummaries = computeWeeklySummaries(state);

  // Daily series (Day 1..totalDays) for the Momentum Area Chart
  const dailySeries = Array.from({ length: totalDays }, (_, i) => {
    const day = i + 1;
    let done = 0;
    let missed = 0;
    habitStats.forEach((h) => {
      const s = h.dayStatuses[i]?.status;
      if (s === 'done') done++;
      else if (s === 'missed') missed++;
    });
    const pct = activeCount > 0 ? Math.round((done / activeCount) * 100) : 0;
    return { day, done, missed, pct, isPerfect: activeCount > 0 && done === activeCount };
  });

  const perfectDays = dailySeries.filter((d) => d.isPerfect).length;
  const activeLoggedDays = dailySeries.filter((d) => d.done > 0 || d.missed > 0).length;

  // Weekly goals series (W1..W5)
  const namedWeekly = (state.weeklyHabits || []).filter((w) => w.name?.trim());
  const weeklyBarData = [0, 1, 2, 3, 4].map((wIdx) => {
    const done = namedWeekly.filter((w) => getCheckStatus(w.weeks?.[wIdx]) === 'done').length;
    const missed = namedWeekly.filter((w) => getCheckStatus(w.weeks?.[wIdx]) === 'missed').length;
    const total = namedWeekly.length;
    return {
      label: `W${wIdx + 1}`,
      done,
      missed,
      pct: total > 0 ? Math.round((done / total) * 100) : 0,
    };
  });

  // Donut Ring SVG math (radius 34, circumference 213.63)
  const R_DONUT = 34;
  const CIRC = 2 * Math.PI * R_DONUT;
  const doneFrac = totalPossible > 0 ? totalCompleted / totalPossible : 0;
  const missedFrac = totalPossible > 0 ? totalMissed / totalPossible : 0;
  const doneLen = doneFrac * CIRC;
  const missedLen = missedFrac * CIRC;

  // Area chart SVG geometry
  const CHART_W = 460;
  const CHART_H = 135;
  const PAD_L = 28;
  const PAD_R = 12;
  const PAD_T = 14;
  const PAD_B = 22;
  const PLOT_W = CHART_W - PAD_L - PAD_R;
  const PLOT_H = CHART_H - PAD_T - PAD_B;

  const chartPoints = dailySeries.map((pt, idx) => {
    const x =
      totalDays > 1
        ? PAD_L + (idx / (totalDays - 1)) * PLOT_W
        : PAD_L + PLOT_W / 2;
    const y = PAD_T + PLOT_H - (pt.pct / 100) * PLOT_H;
    return { ...pt, x, y };
  });

  const linePath = chartPoints
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    chartPoints.length > 0
      ? `${linePath} L ${chartPoints[chartPoints.length - 1].x.toFixed(1)} ${(PAD_T + PLOT_H).toFixed(1)} L ${chartPoints[0].x.toFixed(1)} ${(PAD_T + PLOT_H).toFixed(1)} Z`
      : '';

  const rank = getStudyRank(overallRate, totalCompleted);
  const quoteObj = STUDY_QUOTES[quoteIdx % STUDY_QUOTES.length];
  const nudge = getMotivationalNudge(overallRate, topStreak, perfectDays, totalMissed);

  const moodCounts = MOOD_OPTIONS.map((m) => ({
    ...m,
    count: Object.entries(state.moods || {}).filter(
      ([dayKey, val]) => Number(dayKey) <= totalDays && val === m.id
    ).length,
  }));
  const totalLoggedMoods = moodCounts.reduce((sum, m) => sum + m.count, 0);

  const archiveTimeline = getSortedArchiveEntries(archive?.sheets).reverse();
  const activeHoverDay = hoveredDay ? dailySeries[hoveredDay - 1] : null;

  return (
    <div className="no-print stats-backdrop" onClick={onClose}>
      <div
        className="stats-drawer stats-drawer-wide animate-slide-left"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="stats-header">
          <div className="flex items-center gap-2">
            <span className="stats-header-icon">
              <Award className="w-4 h-4" style={{ color: '#1D9589' }} />
            </span>
            <div>
              <h2 className="stats-title font-serif italic">
                {state.month || 'Monthly'} {state.year || ''} Study Analytics
              </h2>
              <p className="archive-subtitle">
                {greeting} · {todayInfo.shortDateLabel}, {todayInfo.year} · {todayInfo.timeShort}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span
              className="stats-rank-badge"
              style={{ backgroundColor: rank.bg, color: rank.color }}
            >
              {rank.label}
            </span>
            <button
              onClick={onClose}
              className="stats-close-btn"
              aria-label="Close Stats"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="stats-body">
          {/* Student Motivation Card */}
          <div className="stats-quote-card">
            <div className="flex items-center justify-between gap-2">
              <span className="stats-quote-tag">
                <Sparkles className="w-3 h-3" style={{ color: '#b48a14' }} />
                Study Motivation
              </span>
              <button
                onClick={() => setQuoteIdx((i) => (i + 1) % STUDY_QUOTES.length)}
                className="stats-quote-next"
                title="Next study quote"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Inspire</span>
              </button>
            </div>
            <p className="stats-quote-text">“{quoteObj.quote}”</p>
            <p className="stats-quote-nudge">{nudge}</p>
          </div>

          {/* Hero Consistency Donut + 4 KPI Cards */}
          <div className="stats-hero-card">
            <div className="stats-hero-flex">
              <div className="stats-donut-wrap">
                <svg width="88" height="88" viewBox="0 0 88 88" aria-label={`Overall completion ${overallRate}%`}>
                  <circle
                    cx="44"
                    cy="44"
                    r={R_DONUT}
                    fill="none"
                    stroke="#ebe7de"
                    strokeWidth="9"
                  />
                  {missedLen > 0 && (
                    <circle
                      cx="44"
                      cy="44"
                      r={R_DONUT}
                      fill="none"
                      stroke={STATUS_COLORS.missed}
                      strokeWidth="9"
                      strokeDasharray={`${missedLen} ${CIRC}`}
                      strokeDashoffset={-doneLen}
                      transform="rotate(-90 44 44)"
                      strokeLinecap="butt"
                    />
                  )}
                  {doneLen > 0 && (
                    <circle
                      cx="44"
                      cy="44"
                      r={R_DONUT}
                      fill="none"
                      stroke={STATUS_COLORS.done}
                      strokeWidth="9"
                      strokeDasharray={`${doneLen} ${CIRC}`}
                      transform="rotate(-90 44 44)"
                      strokeLinecap="round"
                    />
                  )}
                </svg>
                <div className="stats-donut-center">
                  <span className="stats-donut-pct">{overallRate}%</span>
                </div>
              </div>

              <div className="stats-kpi-grid">
                <div className="stats-kpi-box">
                  <span className="stats-kpi-val" style={{ color: STATUS_COLORS.done }}>
                    {totalCompleted}
                  </span>
                  <span className="stats-kpi-lbl">Done ✓</span>
                </div>
                <div className="stats-kpi-box">
                  <span className="stats-kpi-val" style={{ color: STATUS_COLORS.missed }}>
                    {totalMissed}
                  </span>
                  <span className="stats-kpi-lbl">Missed ✕</span>
                </div>
                <div className="stats-kpi-box">
                  <span className="stats-kpi-val" style={{ color: '#b45309' }}>
                    {topStreak}d
                  </span>
                  <span className="stats-kpi-lbl">Best Streak</span>
                </div>
                <div className="stats-kpi-box">
                  <span className="stats-kpi-val" style={{ color: '#1D9589' }}>
                    {perfectDays}
                  </span>
                  <span className="stats-kpi-lbl">Perfect Days</span>
                </div>
              </div>
            </div>

            <div className="stats-legend-row">
              <span><i style={{ background: STATUS_COLORS.done }} /> Completed ({totalCompleted})</span>
              <span><i style={{ background: STATUS_COLORS.missed }} /> Missed ({totalMissed})</span>
              <span><i style={{ background: '#e2ddd3' }} /> Remaining ({totalRemaining})</span>
              {todayDayNum && (
                <span>
                  <strong style={{ color: '#1D9589' }}>Pace (Days 1–{todayDayNum}): {paceRate}%</strong>
                </span>
              )}
            </div>
          </div>

          {/* Graph 1: Daily Study Momentum Line & Area Chart */}
          <div className="stats-chart-card">
            <div className="stats-chart-head">
              <div>
                <h3 className="stats-section-title" style={{ marginBottom: 2 }}>
                  <Zap className="w-3.5 h-3.5" style={{ color: '#1D9589' }} />
                  <span>Daily Study Momentum ({activeLoggedDays}/{totalDays} days logged)</span>
                </h3>
              </div>
              {activeHoverDay ? (
                <span className="stats-hover-chip">
                  Day {activeHoverDay.day}: {activeHoverDay.done}/{activeCount} ({activeHoverDay.pct}%)
                </span>
              ) : (
                <span className="stats-hover-chip is-muted">Target: 80%</span>
              )}
            </div>

            {activeCount === 0 ? (
              <p className="stats-empty">Name at least 1 daily habit to view your daily progress graph.</p>
            ) : (
              <svg
                viewBox={`0 0 ${CHART_W} ${CHART_H}`}
                className="stats-svg-chart"
                onMouseLeave={() => setHoveredDay(null)}
              >
                <defs>
                  <linearGradient id="momentumFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#1D9589" stopOpacity="0.32" />
                    <stop offset="100%" stopColor="#D4C467" stopOpacity="0.04" />
                  </linearGradient>
                </defs>

                {/* Horizontal Guide Lines (0%, 50%, 80%, 100%) */}
                {[0, 50, 80, 100].map((val) => {
                  const yPos = PAD_T + PLOT_H - (val / 100) * PLOT_H;
                  return (
                    <g key={`grid-${val}`}>
                      <line
                        x1={PAD_L}
                        y1={yPos}
                        x2={CHART_W - PAD_R}
                        y2={yPos}
                        stroke={val === 80 ? '#D4C467' : '#ece8e0'}
                        strokeWidth={val === 80 ? '1.1' : '0.8'}
                        strokeDasharray={val === 80 ? '4 3' : undefined}
                      />
                      <text
                        x={PAD_L - 5}
                        y={yPos + 3}
                        textAnchor="end"
                        fontSize="8.5"
                        fill={val === 80 ? '#927810' : '#a8a29e'}
                      >
                        {val}%
                      </text>
                    </g>
                  );
                })}

                {/* Area & Line */}
                <path d={areaPath} fill="url(#momentumFill)" />
                <path
                  d={linePath}
                  fill="none"
                  stroke="#1D9589"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />

                {/* Interactive Points & X-axis Labels */}
                {chartPoints.map((pt) => {
                  const isTodayPt = todayDayNum === pt.day;
                  const showLabel =
                    pt.day === 1 || pt.day === totalDays || pt.day % 5 === 0 || isTodayPt;
                  const isHov = hoveredDay === pt.day;
                  return (
                    <g
                      key={`pt-${pt.day}`}
                      onMouseEnter={() => setHoveredDay(pt.day)}
                      className="cursor-pointer"
                    >
                      <rect
                        x={pt.x - PLOT_W / Math.max(1, totalDays) / 2}
                        y={PAD_T}
                        width={PLOT_W / Math.max(1, totalDays)}
                        height={PLOT_H + PAD_B}
                        fill="transparent"
                      />
                      {isTodayPt && (
                        <line
                          x1={pt.x}
                          y1={PAD_T}
                          x2={pt.x}
                          y2={PAD_T + PLOT_H}
                          stroke="#1D9589"
                          strokeWidth="1"
                          strokeDasharray="3 2"
                          opacity="0.65"
                        />
                      )}
                      {(pt.done > 0 || pt.missed > 0 || isHov || isTodayPt) && (
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={isHov ? 4.4 : isTodayPt ? 4 : pt.isPerfect ? 3.4 : 2.5}
                          fill={
                            isTodayPt
                              ? '#1D9589'
                              : pt.isPerfect
                              ? STATUS_COLORS.done
                              : pt.missed > 0 && pt.done === 0
                              ? STATUS_COLORS.missed
                              : '#1D9589'
                          }
                          stroke="#ffffff"
                          strokeWidth="1.2"
                        />
                      )}
                      {showLabel && (
                        <text
                          x={pt.x}
                          y={CHART_H - 5}
                          textAnchor="middle"
                          fontSize="8.5"
                          fill={isTodayPt ? '#1D9589' : isHov ? '#1c1917' : '#78716c'}
                          fontWeight={isTodayPt || isHov ? '700' : '500'}
                        >
                          {isTodayPt ? `${pt.day}*` : pt.day}
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>
            )}
          </div>

          {/* Graph 2: Habit Performance + Mini 31-Day Chain Heatmap */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="stats-section-title" style={{ marginBottom: 0 }}>
                <Flame className="w-3.5 h-3.5" style={{ color: '#d97706' }} />
                <span>Habit Chains & Consistency ({activeCount})</span>
              </h3>
              <span className="stats-chain-hint">
                Current Best: <strong>{topCurrentStreak}d</strong>
              </span>
            </div>

            {habitStats.length === 0 ? (
              <p className="stats-empty">
                No daily habits named yet. Click any colored bar on the sheet to name a habit!
              </p>
            ) : (
              <div className="space-y-2">
                {habitStats.map((h) => (
                  <div key={`stat-habit-${h.id}`} className="stats-habit-card">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 truncate">
                        <span
                          className="stats-num-badge"
                          style={{ backgroundColor: h.badgeColor }}
                        >
                          {h.num}
                        </span>
                        <span className="stats-habit-name truncate">
                          {h.name}
                        </span>
                      </div>
                      <span className="stats-habit-pct">
                        {h.percent}%{' '}
                        <span className="stats-habit-frac">
                          ({h.completedDays}/{h.totalDays})
                        </span>
                      </span>
                    </div>

                    {/* Horizontal Bar */}
                    <div className="stats-mini-track">
                      <div
                        className="stats-mini-fill"
                        style={{
                          width: `${h.percent}%`,
                          backgroundColor: h.badgeColor,
                        }}
                      />
                    </div>

                    {/* 28–31 Day Mini Heatmap Chain */}
                    <div className="stats-chain-grid" aria-label={`${h.name} daily chain`}>
                      {h.dayStatuses.map((ds) => (
                        <span
                          key={`chain-${h.id}-${ds.day}`}
                          title={`Day ${ds.day}: ${
                            ds.status === 'done'
                              ? 'Completed ✓'
                              : ds.status === 'missed'
                              ? 'Missed ✕'
                              : ds.status === 'freeze'
                              ? 'Streak Shield ❄️'
                              : 'Not logged'
                          }`}
                          className="stats-chain-cell"
                          style={{
                            backgroundColor:
                              ds.status === 'done'
                                ? STATUS_COLORS.done
                                : ds.status === 'missed'
                                ? STATUS_COLORS.missed
                                : ds.status === 'freeze'
                                ? STATUS_COLORS.freeze
                                : '#ebe7de',
                          }}
                        />
                      ))}
                    </div>

                    <div className="stats-streak-row">
                      <span className="stats-streak-pill is-current">
                        <Flame className="w-3 h-3" />
                        Current: {h.currentStreak}d
                      </span>
                      {h.frozenDays > 0 && (
                        <span className="stats-streak-pill is-shield">
                          ❄️ Shield: {h.frozenDays}d
                        </span>
                      )}
                      {h.missedDays > 0 && (
                        <span className="stats-streak-pill is-missed">
                          Missed: {h.missedDays}
                        </span>
                      )}
                      <span className="stats-streak-pill is-best">
                        <Trophy className="w-3 h-3" />
                        Best: {h.bestStreak}d
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Milestone Badges Trophy Case */}
          <div className="stats-chart-card">
            <div className="flex items-center justify-between mb-2">
              <h3 className="stats-section-title" style={{ marginBottom: 0 }}>
                <Trophy className="w-3.5 h-3.5" style={{ color: '#d97706' }} />
                <span>Milestone Badges</span>
              </h3>
              <span className="stats-chain-hint">
                <strong>{unlockedBadgesCount}/{milestoneBadges.length}</strong> unlocked
              </span>
            </div>
            <div className="stats-badges-grid">
              {milestoneBadges.map((b) => (
                <div
                  key={`badge-${b.id}`}
                  className={`stats-badge-card ${b.unlocked ? 'is-unlocked' : 'is-locked'}`}
                  style={
                    b.unlocked
                      ? { borderColor: b.color, backgroundColor: `${b.color}12` }
                      : undefined
                  }
                  title={b.desc}
                >
                  <span className="stats-badge-icon">{b.icon}</span>
                  <div className="stats-badge-title">{b.title}</div>
                  <div className="stats-badge-prog">{b.progressText}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Weekly Summary Breakdown (W1–W5) */}
          <div className="stats-chart-card">
            <div className="flex items-center justify-between mb-2">
              <h3 className="stats-section-title" style={{ marginBottom: 0 }}>
                <Zap className="w-3.5 h-3.5" style={{ color: activePalette.themeColors.tealBanner }} />
                <span>Weekly Summary Breakdown</span>
              </h3>
              <span className="stats-chain-hint">Daily + Weekly + Mood</span>
            </div>
            <div className="stats-wsum-list">
              {weeklySummaries.map((ws) => (
                <div key={`wsum-${ws.short}`} className="stats-wsum-card">
                  <div className="stats-wsum-top">
                    <div className="flex items-center gap-2">
                      <span
                        className="stats-wsum-badge"
                        style={{
                          backgroundColor: ws.hasAnyLog
                            ? activePalette.themeColors.tealBanner
                            : undefined,
                        }}
                      >
                        {ws.short}
                      </span>
                      <div>
                        <div className="stats-wsum-title">
                          {ws.label}{' '}
                          <span className="stats-wsum-days">({ws.daysLabel})</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {ws.topMood && (
                        <span title={`Top mood: ${ws.topMood.label}`}>
                          {ws.topMood.emoji}
                        </span>
                      )}
                      <span className={`stats-wsum-tag ${ws.hasAnyLog ? 'is-active' : ''}`}>
                        {ws.tag}
                      </span>
                      <span className="stats-wsum-pct">{ws.completionPct}%</span>
                    </div>
                  </div>
                  <div className="stats-mini-track" style={{ marginTop: 6, marginBottom: 6 }}>
                    <div
                      className="stats-mini-fill"
                      style={{
                        width: `${ws.completionPct}%`,
                        backgroundColor: activePalette.themeColors.tealBanner,
                      }}
                    />
                  </div>
                  <div className="stats-wsum-meta">
                    <span>✓ {ws.doneCount} done</span>
                    {ws.freezeCount > 0 && <span>❄️ {ws.freezeCount} shield</span>}
                    {ws.perfectDays > 0 && <span>🌟 {ws.perfectDays} perfect</span>}
                    {ws.weeklyGoalsTotal > 0 && (
                      <span>🎯 {ws.weeklyGoalsDone}/{ws.weeklyGoalsTotal} goals</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Graph 3: Weekly Goals Bar Chart */}
          <div className="stats-chart-card">
            <h3 className="stats-section-title">
              <Calendar className="w-3.5 h-3.5" style={{ color: '#1D9589' }} />
              <span>Weekly Goals Progress (W1–W5)</span>
            </h3>
            {namedWeekly.length === 0 ? (
              <p className="stats-empty">No weekly goals entered yet.</p>
            ) : (
              <>
                <div className="stats-weekly-bars">
                  {weeklyBarData.map((wk) => (
                    <div key={`wbar-${wk.label}`} className="stats-wbar-col">
                      <span className="stats-wbar-val">{wk.pct}%</span>
                      <div className="stats-wbar-track">
                        <div
                          className="stats-wbar-fill"
                          style={{ height: `${wk.pct}%` }}
                        />
                      </div>
                      <span className="stats-wbar-lbl">{wk.label}</span>
                    </div>
                  ))}
                </div>
                <div className="space-y-2 mt-2">
                  {namedWeekly.map((w, idx) => {
                    const doneWeeks = (w.weeks || []).filter(
                      (val) => getCheckStatus(val) === 'done'
                    ).length;
                    return (
                      <div key={`weekly-summary-${idx}`} className="stats-goal-row">
                        <span className="stats-goal-name truncate">{w.name}</span>
                        <span className="stats-goal-meta">{doneWeeks}/5 weeks</span>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          {/* Multi-Month History & Comparison */}
          {archiveTimeline.length > 0 && (
            <div className="stats-chart-card">
              <div className="flex items-center justify-between mb-2">
                <h3 className="stats-section-title" style={{ marginBottom: 0 }}>
                  <History className="w-3.5 h-3.5" style={{ color: activePalette.themeColors.tealBanner }} />
                  <span>Multi-Month History ({archiveTimeline.length})</span>
                </h3>
                <span className="stats-chain-hint">Click to switch</span>
              </div>
              <div className="stats-history-list">
                {archiveTimeline.map(({ key, sheet, summary }) => {
                  const isCurrent = key === archive?.activeKey;
                  const shortMonth = (sheet.month || 'Custom').slice(0, 3);
                  return (
                    <button
                      key={`stat-hist-${key}`}
                      type="button"
                      onClick={() => {
                        onSelectMonthKey?.(key);
                        onClose();
                      }}
                      className={`stats-history-row ${isCurrent ? 'is-current' : ''}`}
                      style={
                        isCurrent
                          ? { borderColor: activePalette.themeColors.tealBanner }
                          : undefined
                      }
                    >
                      <span className="stats-history-label">
                        {shortMonth} {String(sheet.year || '').slice(-2)}
                      </span>
                      <div className="stats-history-track">
                        <div
                          className="stats-history-fill"
                          style={{
                            width: `${summary.completionPct}%`,
                            backgroundColor: isCurrent
                              ? activePalette.themeColors.tealBanner
                              : activePalette.themeColors.goldBanner,
                          }}
                        />
                      </div>
                      <span className="stats-history-pct">
                        {summary.topMood ? `${summary.topMood.emoji} ` : ''}
                        {summary.completionPct}%
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Mood Vibe Check Summary */}
          <div className="stats-chart-card">
            <div className="flex items-center justify-between mb-2">
              <h3 className="stats-section-title" style={{ marginBottom: 0 }}>
                <Sparkles className="w-3.5 h-3.5" style={{ color: activePalette.themeColors.tealBanner }} />
                <span>Monthly Mood Check</span>
              </h3>
              <span className="stats-chain-hint">
                Logged: <strong>{totalLoggedMoods}/{totalDays}d</strong>
              </span>
            </div>
            <div className="stats-mood-grid">
              {moodCounts.map((m) => (
                <div
                  key={`stat-mood-${m.id}`}
                  className={`stats-mood-pill ${m.count > 0 ? 'has-count' : ''}`}
                  style={
                    m.count > 0
                      ? { borderColor: m.color, backgroundColor: `${m.color}16` }
                      : undefined
                  }
                >
                  <span className="text-base leading-none">{m.emoji}</span>
                  <div className="min-w-0">
                    <div className="stats-mood-lbl">{m.label}</div>
                    <div className="stats-mood-cnt">{m.count}d</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Monthly Goals Summary */}
          <div>
            <h3 className="stats-section-title">
              <Target className="w-3.5 h-3.5" style={{ color: STATUS_COLORS.done }} />
              <span>Monthly Milestones</span>
            </h3>
            <div className="space-y-2">
              {(state.monthlyHabits || [])
                .filter((m) => m.name?.trim())
                .map((m, idx) => {
                  const mStatus = getCheckStatus(m.status);
                  return (
                    <div key={`monthly-summary-${idx}`} className="stats-goal-row">
                      <span className="stats-goal-name truncate">{m.name}</span>
                      <span
                        className={`stats-status-pill ${
                          mStatus === 'done'
                            ? 'is-done'
                            : mStatus === 'missed'
                            ? 'is-missed'
                            : ''
                        }`}
                      >
                        {mStatus === 'done'
                          ? 'Done ✓'
                          : mStatus === 'missed'
                          ? 'Missed ✕'
                          : 'Pending'}
                      </span>
                    </div>
                  );
                })}
              {(state.monthlyHabits || []).filter((m) => m.name?.trim()).length === 0 && (
                <p className="stats-empty">No monthly goals entered yet.</p>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="stats-footer stats-footer-split">
          {onOpenStory && (
            <button
              type="button"
              onClick={onOpenStory}
              className="stats-story-btn"
              style={{ borderColor: activePalette.themeColors.tealBanner, color: activePalette.themeColors.tealBanner }}
            >
              <span>📸</span>
              <span>9:16 Story Recap</span>
            </button>
          )}
          <button onClick={onClose} className="stats-done-btn">
            Back to Habit Tracker
          </button>
        </div>
      </div>
    </div>
  );
}
