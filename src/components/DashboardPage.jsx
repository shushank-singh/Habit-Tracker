import React, { useMemo } from 'react';
import {
  ArrowRight,
  Sparkles,
  CheckCircle2,
  ListTodo,
  Timer,
  BarChart2,
  Bot,
  ShieldCheck,
  Cloud,
} from 'lucide-react';
import {
  Reveal,
  FloatingText,
  GradientText,
  Stagger,
  StaggerItem,
  MotionCard,
} from './MotionPrimitives';
import { getPalette } from '../utils/themes';
import { getCheckStatus } from '../utils/habitStatus';
import { computeHabitStreakStats } from '../utils/gamification';
import {
  getTodayParts,
  getTimeGreeting,
  isSheetCurrentMonth,
  getEffectiveDayForSheet,
  getSheetDayDateKey,
} from '../utils/dateTime';

export default function DashboardPage({
  state,
  tasks,
  archive,
  todayDate = new Date(),
  cloudUser = null,
  isOnline = true,
  colorPalette = 'classic',
  onOpenSheet,
  onOpenCoach,
  onOpenTasks,
  onOpenFocus,
  onOpenJournal,
  onOpenStats,
  onOpenArchive,
  onOpenStory,
  onOpenSync,
}) {
  const activePalette = getPalette(colorPalette);
  const accentColor = activePalette.themeColors.tealBanner;
  const goldColor = activePalette.themeColors.goldBanner;
  const todayInfo = useMemo(() => getTodayParts(todayDate), [todayDate]);
  const greeting = useMemo(() => getTimeGreeting(todayDate), [todayDate]);

  const metrics = useMemo(() => {
    const totalDays = state?.monthType || 31;
    const isCurrent = isSheetCurrentMonth(state, todayDate);
    const activeDay = getEffectiveDayForSheet(state, todayDate);
    const namedHabits = (state?.dailyHabits || [])
      .map((h, idx) => (h.name?.trim() ? { ...h, idx } : null))
      .filter(Boolean);

    const todayDone = namedHabits.filter(
      (h) => getCheckStatus(state?.checks?.[`${h.idx}-${activeDay}`]) === 'done'
    ).length;

    const todayPct =
      namedHabits.length > 0 ? Math.round((todayDone / namedHabits.length) * 100) : 0;

    let elapsedDone = 0;
    let bestStreak = 0;
    let bestHabitName = '—';
    let bestHabitPct = -1;
    namedHabits.forEach((h) => {
      const s = computeHabitStreakStats(h.idx, state?.checks, totalDays);
      if (s.bestStreak > bestStreak) bestStreak = s.bestStreak;
      let hDone = 0;
      for (let d = 1; d <= activeDay; d++) {
        if (getCheckStatus(state?.checks?.[`${h.idx}-${d}`]) === 'done') {
          elapsedDone++;
          hDone++;
        }
      }
      const hPct = activeDay > 0 ? Math.round((hDone / activeDay) * 100) : 0;
      if (hPct > bestHabitPct) {
        bestHabitPct = hPct;
        bestHabitName = h.name.trim();
      }
    });

    // Strongest & most-missed day in active sheet
    let strongestDayLabel = '—';
    let strongestDayDone = -1;
    let missedDayLabel = '—';
    let mostMissedCount = 0;
    for (let d = 1; d <= activeDay; d++) {
      let dDone = 0;
      let dMissed = 0;
      namedHabits.forEach((h) => {
        const st = getCheckStatus(state?.checks?.[`${h.idx}-${d}`]);
        if (st === 'done') dDone++;
        else if (st === 'missed') dMissed++;
      });
      if (dDone > strongestDayDone && dDone > 0) {
        strongestDayDone = dDone;
        strongestDayLabel = `Day ${d}`;
      }
      if (dMissed > mostMissedCount) {
        mostMissedCount = dMissed;
        missedDayLabel = `Day ${d}`;
      }
    }

    const pacePct =
      namedHabits.length > 0 && activeDay > 0
        ? Math.round((elapsedDone / (namedHabits.length * activeDay)) * 100)
        : 0;

    const todayKey = getSheetDayDateKey(state, activeDay, todayDate);
    const pendingTasks = (tasks || []).filter(
      (t) => (t.dateKey || todayKey) === todayKey && !t.completed
    ).length;

    // Year consistency heatmap (12 months x up to 31 days for current year)
    const year = Number(state?.year) || todayDate.getFullYear();
    const yearMonths = Array.from({ length: 12 }, (_, mIdx) => {
      const key = `${year}-${String(mIdx + 1).padStart(2, '0')}`;
      const sheet = archive?.sheets?.[key];
      const daysInM = sheet?.monthType || 31;
      const mNamed = (sheet?.dailyHabits || []).filter((h) => h.name?.trim());
      const cells = Array.from({ length: daysInM }, (_, dIdx) => {
        const d = dIdx + 1;
        if (!sheet || mNamed.length === 0) return 0;
        let done = 0;
        (sheet.dailyHabits || []).forEach((h, hIdx) => {
          if (h.name?.trim() && getCheckStatus(sheet.checks?.[`${hIdx}-${d}`]) === 'done') {
            done++;
          }
        });
        const ratio = done / mNamed.length;
        if (ratio === 0) return 0;
        if (ratio < 0.35) return 1;
        if (ratio < 0.7) return 2;
        return 3;
      });
      return {
        key,
        label: new Date(year, mIdx, 1).toLocaleDateString(undefined, { month: 'short' }),
        cells,
      };
    });

    return {
      isCurrent,
      activeDay,
      habitCount: namedHabits.length,
      todayDone,
      todayPct,
      pacePct,
      bestStreak,
      bestHabitName,
      strongestDayLabel,
      missedDayLabel,
      pendingTasks,
      monthsCount: Object.keys(archive?.sheets || {}).length,
      year,
      yearMonths,
    };
  }, [state, tasks, archive, todayDate]);

  // Consolidated 4 calm, spacious feature cards
  const pillars = [
    {
      icon: Sparkles,
      title: 'A3 Circular Wheel & Journal',
      badge: `${metrics.todayDone}/${metrics.habitCount} today`,
      desc: '270° interactive habit wheel with 4-state marks (✓, ✕, ❄️), midnight auto-cross, inner mood medallion, and guided daily reflections.',
      actionLabel: 'Open Sheet',
      onClick: onOpenSheet,
      secondaryLabel: 'Journal',
      onSecondary: onOpenJournal,
      color: accentColor,
    },
    {
      icon: ListTodo,
      title: 'My Day Sub-Tasks & Focus Studio',
      badge: `${metrics.pendingTasks} pending`,
      desc: 'Per-day sub-tasks that lock habit completion until every step finishes, paired with 15–60m Pomodoro sprints that auto-tick on finish.',
      actionLabel: 'Open Tasks',
      onClick: onOpenTasks,
      secondaryLabel: 'Start Focus',
      onSecondary: onOpenFocus,
      color: '#5c7cfa',
    },
    {
      icon: Bot,
      title: 'AI Habit Coach (DocuMind + Offline)',
      badge: isOnline ? 'Live AI' : 'Offline',
      desc: 'Atomic Habits science plans, Today & Month summaries, and 1-click task/habit creation powered by DocuMind Ops with offline analytics fallback.',
      actionLabel: 'Open Coach',
      onClick: onOpenCoach,
      color: '#d97706',
    },
    {
      icon: BarChart2,
      title: 'Analytics, Story Card & Cloud Sync',
      badge: cloudUser ? 'Synced ☁️' : `${metrics.monthsCount} ${metrics.monthsCount === 1 ? 'Month' : 'Months'}`,
      desc: 'Elapsed pace charts, milestone badges, 9:16 Story export, A4 PDF/300 DPI PNG/SVG exports, and optional Google/Email Supabase sync.',
      actionLabel: 'View Stats',
      onClick: onOpenStats,
      secondaryLabel: '9:16 Story',
      onSecondary: onOpenStory,
      color: '#2b8a3e',
    },
  ];

  return (
    <div className="dash-page-wrap">
      <div className="dash-container">
        {/* Hero with One Dominant Serif Metric */}
        <Stagger className="dash-hero">
          <StaggerItem>
            <span className="dash-eyebrow">
              <Sparkles className="w-3.5 h-3.5" style={{ color: accentColor }} />
              <span>
                {greeting} · {todayInfo.shortDateLabel}, {todayInfo.year}
              </span>
            </span>
          </StaggerItem>

          <StaggerItem>
            <div className="dash-hero-metric-wrap">
              <div className="dash-hero-metric" style={{ color: accentColor }}>
                {metrics.todayPct}%
              </div>
              <div className="dash-hero-metric-cap">
                TODAY’S COMPLETION · DAY {metrics.activeDay}
              </div>
            </div>
          </StaggerItem>

          <StaggerItem>
            <h1 className="dash-hero-title">
              Build Habits With{' '}
              <FloatingText amplitude={5} duration={6.5}>
                <GradientText>Quiet Precision.</GradientText>
              </FloatingText>
            </h1>
          </StaggerItem>

          <StaggerItem>
            <p className="dash-hero-sub">
              {metrics.todayDone} of {metrics.habitCount} habits completed today ·{' '}
              {metrics.pacePct}% monthly pace · {metrics.bestStreak}d best streak ·{' '}
              {metrics.pendingTasks} sub-tasks left
            </p>
          </StaggerItem>

          <StaggerItem>
            <div className="dash-hero-ctas">
              <button
                type="button"
                onClick={onOpenSheet}
                className="dash-btn-primary"
                style={{
                  background: `linear-gradient(135deg, ${accentColor} 0%, ${goldColor} 150%)`,
                }}
              >
                <span>Open Tracker Sheet</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onOpenCoach}
                className="dash-btn-secondary"
              >
                <Bot className="w-4 h-4 text-amber-600" />
                <span>AI Habit Coach</span>
              </button>
              <button
                type="button"
                onClick={onOpenSync}
                className="dash-btn-secondary"
              >
                <Cloud className="w-4 h-4" style={{ color: accentColor }} />
                <span>{cloudUser ? 'Synced ☁️' : 'Cloud Sync'}</span>
              </button>
            </div>
          </StaggerItem>
        </Stagger>

        {/* 4 Calm, Spacious Feature Pillars */}
        <Stagger staggerDelay={0.06} className="dash-pillars-grid">
          {pillars.map((item) => {
            const Icon = item.icon;
            return (
              <StaggerItem key={item.title}>
                <MotionCard className="dash-pillar-card" onClick={item.onClick}>
                  <div className="dash-card-top">
                    <span
                      className="dash-card-icon"
                      style={{ backgroundColor: `${item.color}16`, color: item.color }}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="dash-card-badge">{item.badge}</span>
                  </div>
                  <h2 className="dash-pillar-title">{item.title}</h2>
                  <p className="dash-card-desc">{item.desc}</p>
                  <div className="dash-pillar-actions">
                    <span className="dash-card-link" style={{ color: item.color }}>
                      <span>{item.actionLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                    {item.secondaryLabel && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          item.onSecondary?.();
                        }}
                        className="dash-pillar-sec-btn"
                      >
                        {item.secondaryLabel}
                      </button>
                    )}
                  </div>
                </MotionCard>
              </StaggerItem>
            );
          })}
        </Stagger>

        {/* Weekly Insights & Year Heatmap */}
        <Reveal delay={0.08} className="dash-insights-grid">
          <div className="dash-insight-card">
            <div className="dash-offer-eyebrow" style={{ color: accentColor }}>
              <Sparkles className="w-3.5 h-3.5" />
              <span>WEEKLY INSIGHTS</span>
            </div>
            <p className="dash-insight-lead">
              {metrics.bestHabitName !== '—'
                ? `"${metrics.bestHabitName}" is anchoring your rhythm this month.`
                : 'Log your first week to unlock calm habit insights.'}
            </p>
            <div className="dash-insight-stats">
              <div>
                <span className="dash-stat-label">Strongest Day</span>
                <strong className="dash-stat-value">{metrics.strongestDayLabel}</strong>
              </div>
              <div>
                <span className="dash-stat-label">Most Missed</span>
                <strong className="dash-stat-value">{metrics.missedDayLabel}</strong>
              </div>
              <div>
                <span className="dash-stat-label">Best Habit</span>
                <strong className="dash-stat-value truncate">{metrics.bestHabitName}</strong>
              </div>
              <div>
                <span className="dash-stat-label">Best Streak</span>
                <strong className="dash-stat-value">{metrics.bestStreak}d</strong>
              </div>
            </div>
          </div>

          <div className="dash-insight-card">
            <div className="dash-offer-eyebrow" style={{ color: accentColor }}>
              <span>{metrics.year} CONSISTENCY HEATMAP</span>
            </div>
            <div className="dash-heatmap-rows">
              {metrics.yearMonths.map((m) => (
                <div key={m.key} className="dash-heatmap-row">
                  <span className="dash-heatmap-lbl">{m.label}</span>
                  <div className="dash-heatmap-cells">
                    {m.cells.map((lvl, idx) => (
                      <span
                        key={idx}
                        className={`dash-hm-cell lvl-${lvl}`}
                        style={
                          lvl > 0
                            ? {
                                backgroundColor: accentColor,
                                opacity: lvl === 1 ? 0.28 : lvl === 2 ? 0.6 : 0.95,
                              }
                            : undefined
                        }
                        title={`${m.label} ${idx + 1}`}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Reveal>

        {/* Minimal Free vs Cloud & AI Comparison */}
        <Reveal delay={0.1} className="dash-offer-grid">
          <div className="dash-offer-card">
            <div className="dash-offer-eyebrow" style={{ color: accentColor }}>
              <ShieldCheck className="w-4 h-4" />
              <span>OFFLINE STUDIO · FREE FOREVER</span>
            </div>
            <h3 className="dash-offer-title font-serif">Local-First Core</h3>
            <ul className="dash-offer-list">
              <li>
                <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: accentColor }} />
                <span>270° A3 Circular Wheel, Weekly/Monthly Goals &amp; Auto-Cross</span>
              </li>
              <li>
                <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: accentColor }} />
                <span>Per-day Sub-Tasks, Pomodoro Focus, Journal &amp; Analytics</span>
              </li>
              <li>
                <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: accentColor }} />
                <span>A4 PDF, 300 DPI PNG, Vector SVG, 9:16 Story &amp; JSON Backup</span>
              </li>
            </ul>
          </div>

          <div className="dash-offer-card" style={{ borderColor: `${accentColor}40` }}>
            <div className="dash-offer-eyebrow" style={{ color: '#b45309' }}>
              <Timer className="w-4 h-4" />
              <span>CLOUD &amp; AI STUDIO</span>
            </div>
            <h3 className="dash-offer-title font-serif">Connected Everywhere</h3>
            <ul className="dash-offer-list">
              <li>
                <CheckCircle2 className="w-4 h-4 shrink-0 text-amber-600" />
                <span>Laptop ↔ Mobile Sync via Google &amp; Email Supabase Auth</span>
              </li>
              <li>
                <CheckCircle2 className="w-4 h-4 shrink-0 text-amber-600" />
                <span>DocuMind AI Habit Coach with 1-Click Habit &amp; Task Creation</span>
              </li>
              <li>
                <CheckCircle2 className="w-4 h-4 shrink-0 text-amber-600" />
                <span>5 Curated Palettes, 3 Desk Themes, Archive &amp; PWA Reminders</span>
              </li>
            </ul>
            <button
              type="button"
              onClick={onOpenArchive}
              className="dash-offer-btn"
              style={{ borderColor: `${accentColor}55`, color: accentColor }}
            >
              Open Multi-Month Archive →
            </button>
          </div>
        </Reveal>
      </div>
    </div>
  );
}
