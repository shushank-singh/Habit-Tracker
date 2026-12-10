import React, { useState, useMemo } from 'react';
import {
  X,
  Plus,
  BookOpen,
  CheckCircle2,
  Wand2,
  Send,
  Flame,
} from 'lucide-react';
import {
  Reveal,
  FloatingText,
  GradientText,
  Stagger,
  StaggerItem,
  SkeletonLoader,
} from './MotionPrimitives';
import { getPalette } from '../utils/themes';
import { getSheetDayDateKey, getTodayParts } from '../utils/dateTime';
import {
  buildCoachContext,
  generateOfflineCoaching,
  generateOfflineSciencePlan,
  extractHabitTitle,
  askDocuMindCoach,
  askDocuMindSciencePlan,
} from '../utils/aiCoach';

const SCIENCE_PILLS = [
  { emoji: '🧠', label: 'Atomic Habits' },
  { emoji: '📐', label: 'Habit Stacking' },
  { emoji: '🎯', label: 'Implementation Intentions' },
  { emoji: '🪪', label: 'Identity-Based' },
];

const BLOCKER_OPTIONS = [
  { id: 'Fatigue', emoji: '😴', label: 'Fatigue' },
  { id: 'Forgetting', emoji: '🗓️', label: 'Forgetting' },
  { id: 'Distractions', emoji: '📵', label: 'Distractions' },
  { id: 'Motivation crashes', emoji: '💪', label: 'Motivation crashes' },
  { id: 'No time', emoji: '⏰', label: 'No time' },
  { id: 'Perfectionism', emoji: '😨', label: 'Perfectionism' },
  { id: 'Lost momentum', emoji: '🤷', label: 'Lost momentum' },
];

const DURATION_OPTIONS = [
  '5 minutes (2-Min Rule)',
  '10 minutes',
  '15 minutes',
  '30 minutes',
  '45 minutes',
  '60+ minutes',
];

const TIME_OF_DAY_OPTIONS = [
  'Any time',
  'Morning (6 AM – 10 AM)',
  'Afternoon (12 PM – 4 PM)',
  'Evening (5 PM – 8 PM)',
  'Night (9 PM+)',
];

const COACH_TABS = [
  { id: 'plan', label: '🔥 Build Habit Plan' },
  { id: 'today', label: '☀️ Today Summary' },
  { id: 'month', label: '📅 Month Summary' },
  { id: 'tasks', label: '✨ Suggest Tasks' },
];

function renderFormattedLines(text) {
  return String(text || '')
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line, i) => {
      const parts = line.split(/(\*\*[^*]+\*\*)/g);
      return (
        <p key={i} className="coach-msg-line">
          {parts.map((part, j) =>
            part.startsWith('**') && part.endsWith('**') ? (
              <strong key={j}>{part.slice(2, -2)}</strong>
            ) : (
              part
            )
          )}
        </p>
      );
    });
}

export default function AICoachModal({
  isOpen,
  onClose,
  state,
  setState,
  tasks,
  setTasks,
  todayDate = new Date(),
  isOnline = true,
  deskTheme = 'light',
  colorPalette = 'classic',
  onNotify,
}) {
  const [activeTab, setActiveTab] = useState('plan');

  // Build Habit Plan form state
  const [goal, setGoal] = useState('');
  const [dailyTime, setDailyTime] = useState('');
  const [timeOfDay, setTimeOfDay] = useState('Any time');
  const [routine, setRoutine] = useState('');
  const [blockers, setBlockers] = useState([]);
  const [autoApplyPlan, setAutoApplyPlan] = useState(true);
  const [planOutput, setPlanOutput] = useState('');
  const [loadingPlan, setLoadingPlan] = useState(false);

  // Summary & Q&A state
  const [liveAnswer, setLiveAnswer] = useState('');
  const [loadingAnswer, setLoadingAnswer] = useState(false);
  const [question, setQuestion] = useState('');
  const [addedTitles, setAddedTitles] = useState([]);
  const [customTaskTitle, setCustomTaskTitle] = useState('');
  const [customHabitIdx, setCustomHabitIdx] = useState('0');

  const ctx = useMemo(
    () => buildCoachContext(state, tasks, todayDate),
    [state, tasks, todayDate]
  );

  const todayInfo = useMemo(() => getTodayParts(todayDate), [todayDate]);

  const monthOfflineInsight = useMemo(
    () => generateOfflineCoaching(ctx, 'weekly review'),
    [ctx]
  );

  const todayOfflineInsight = useMemo(
    () => generateOfflineCoaching(ctx, 'today focus plan'),
    [ctx]
  );

  const suggestedTasks = useMemo(() => {
    const items = [];
    if (ctx.weakest) {
      items.push({
        title: `15m ${ctx.weakest.name} starter session`,
        habitIdx: ctx.weakest.idx,
        habitName: ctx.weakest.name,
        tag: `Lowest pace (${ctx.weakest.pacePct}%)`,
      });
    }
    ctx.todayHabitsRemaining.slice(0, 3).forEach((h) => {
      if (h.idx !== ctx.weakest?.idx) {
        items.push({
          title: `Complete ${h.name} for Day ${ctx.currentDay}`,
          habitIdx: h.idx,
          habitName: h.name,
          tag: `Due today`,
        });
      }
    });
    return items;
  }, [ctx.weakest, ctx.todayHabitsRemaining, ctx.currentDay]);

  if (!isOpen) return null;

  const activePalette = getPalette(colorPalette);
  const accentColor = activePalette.themeColors.tealBanner;
  const bestStreak = ctx.habitStats.length
    ? Math.max(...ctx.habitStats.map((h) => h.bestStreak), 0)
    : 0;

  const toggleBlocker = (id) => {
    setBlockers((prev) =>
      prev.includes(id) ? prev.filter((b) => b !== id) : [...prev, id]
    );
  };

  const handleAddHabitToSheet = (habitTitle) => {
    const clean = habitTitle.trim();
    if (!clean || !setState) return null;
    const currentHabits = state?.dailyHabits || [];
    const existingIdx = currentHabits.findIndex(
      (h) => h.name?.trim().toLowerCase() === clean.toLowerCase()
    );
    if (existingIdx !== -1) {
      return existingIdx;
    }
    const emptyIdx = currentHabits.findIndex((h) => !h.name?.trim());
    if (emptyIdx === -1) {
      onNotify?.({ text: 'All 10 habit slots are full — added as Today Task instead!' });
      return null;
    }
    const nextHabits = currentHabits.map((h, i) =>
      i === emptyIdx ? { ...h, name: clean } : h
    );
    setState({ ...state, dailyHabits: nextHabits });
    return emptyIdx;
  };

  const handleBuildPlan = async (e) => {
    e.preventDefault();
    if (!goal.trim()) {
      onNotify?.({ text: 'Please enter the habit goal you want to build.' });
      return;
    }

    const durationLabel = dailyTime || '15 minutes';
    let generated = '';

    if (isOnline) {
      setLoadingPlan(true);
      try {
        generated = await askDocuMindSciencePlan({
          ctx,
          goal,
          dailyTime: durationLabel,
          timeOfDay,
          routine,
          blockers,
        });
      } catch {
        generated = generateOfflineSciencePlan({
          goal,
          dailyTime: durationLabel,
          timeOfDay,
          routine,
          blockers,
        });
      } finally {
        setLoadingPlan(false);
      }
    } else {
      generated = generateOfflineSciencePlan({
        goal,
        dailyTime: durationLabel,
        timeOfDay,
        routine,
        blockers,
      });
    }

    setPlanOutput(generated);

    if (autoApplyPlan) {
      const habitTitle = extractHabitTitle(goal);
      const minsShort = durationLabel.split(' ')[0];
      const addedIdx = handleAddHabitToSheet(habitTitle);
      const taskTitle = `${minsShort}m ${habitTitle}`;
      handleAddTaskDirect(taskTitle, addedIdx);
      if (addedIdx !== null) {
        onNotify?.({
          text: `Added Habit "${habitTitle}" (#${addedIdx + 1}) & Today Task ✓`,
        });
      }
    }
  };

  const handleAskDocuMind = async (promptText) => {
    if (!isOnline) {
      setLiveAnswer('');
      onNotify?.({ text: 'Offline mode — showing smart local summary' });
      return;
    }
    setLoadingAnswer(true);
    try {
      const reply = await askDocuMindCoach({ ctx, question: promptText });
      setLiveAnswer(reply);
    } catch {
      setLiveAnswer('');
    } finally {
      setLoadingAnswer(false);
    }
  };

  const handleAddTaskDirect = (title, habitIdx = null) => {
    const clean = title.trim();
    if (!clean || !setTasks) return;
    const dateKey = getSheetDayDateKey(state, ctx.currentDay, todayDate);
    const newTask = {
      id: `tsk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: clean,
      habitIdx: typeof habitIdx === 'number' ? habitIdx : null,
      dateKey,
      day: ctx.currentDay,
      completed: false,
      important: false,
      myDay: true,
      dueDate: '',
      createdAt: new Date().toISOString(),
    };
    setTasks((prev) => [newTask, ...(prev || [])]);
    setAddedTitles((prev) => [...prev, clean]);
    onNotify?.({ text: `Added "${clean}" to Day ${ctx.currentDay} Tasks ✓` });
  };

  const handleSaveToJournal = (textToSave) => {
    if (!setState || !textToSave) return;
    const existing = (state?.dailyNotes?.[ctx.currentDay] || '').trim();
    const nextNote = existing
      ? `${existing}\n\n[AI Habit Coach]\n${textToSave}`
      : `[AI Habit Coach]\n${textToSave}`;
    setState({
      ...state,
      dailyNotes: {
        ...(state?.dailyNotes || {}),
        [ctx.currentDay]: nextNote,
      },
    });
    onNotify?.({ text: `Saved to Day ${ctx.currentDay} Journal 📝` });
  };

  return (
    <div className="no-print archive-backdrop" onClick={onClose}>
      <div
        className={`archive-modal coach-studio-modal ${
          deskTheme === 'dark' ? 'is-dark-coach' : 'is-light-coach'
        }`}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="AI Habit Coach"
      >
        {/* Top Close */}
        <button
          onClick={onClose}
          className="coach-close-x"
          aria-label="Close AI Habit Coach"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="coach-studio-scroll">
          {/* Hero Header Matching Reference */}
          <Stagger className="coach-hero">
            <StaggerItem>
              <FloatingText amplitude={5} duration={5.5} className="coach-flame-orb" aria-hidden="true">
                <Flame className="w-6 h-6 text-amber-400" fill="currentColor" />
              </FloatingText>
            </StaggerItem>
            <StaggerItem>
              <h2 className="coach-hero-title">
                AI{' '}
                <FloatingText amplitude={3} duration={6.5}>
                  <GradientText>Habit Coach</GradientText>
                </FloatingText>
              </h2>
            </StaggerItem>
            <StaggerItem>
              <p className="coach-hero-sub">
                Build habits that actually stick. Science-based plans with implementation
                intentions, identity anchors, and week-by-week progression.
              </p>
            </StaggerItem>
            <StaggerItem>
              <div className="coach-science-pills">
                {SCIENCE_PILLS.map((pill) => (
                  <span key={pill.label} className="coach-science-pill">
                    <span>{pill.emoji}</span>
                    <span>{pill.label}</span>
                  </span>
                ))}
              </div>
            </StaggerItem>
          </Stagger>

          {/* 4 Mode Tabs */}
          <div className="coach-tabs-bar" role="tablist">
            {COACH_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={activeTab === t.id}
                onClick={() => {
                  setActiveTab(t.id);
                  setLiveAnswer('');
                }}
                className={`coach-tab-btn ${activeTab === t.id ? 'is-active' : ''}`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* TAB 1: BUILD HABIT PLAN (Reference Form) */}
          {activeTab === 'plan' && (
            <form onSubmit={handleBuildPlan} className="coach-form-shell">
              <div className="coach-form-card">
                <div className="coach-section-eyebrow">
                  <span>🎯</span>
                  <span>YOUR HABIT GOAL</span>
                </div>

                <label className="coach-field-label" htmlFor="coach-goal-input">
                  What habit do you want to build? *
                </label>
                <textarea
                  id="coach-goal-input"
                  rows={3}
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  placeholder="e.g., I want to exercise consistently. I've tried before but always quit after 2-3 weeks. I want to build a sustainable morning workout routine."
                  className="coach-input coach-textarea"
                />

                <div className="coach-two-col">
                  <div>
                    <label className="coach-field-label" htmlFor="coach-dur-sel">
                      How long can you commit daily?
                    </label>
                    <select
                      id="coach-dur-sel"
                      value={dailyTime}
                      onChange={(e) => setDailyTime(e.target.value)}
                      className="coach-input"
                    >
                      <option value="">Select time</option>
                      {DURATION_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="coach-field-label" htmlFor="coach-tod-sel">
                      Preferred time of day
                    </label>
                    <select
                      id="coach-tod-sel"
                      value={timeOfDay}
                      onChange={(e) => setTimeOfDay(e.target.value)}
                      className="coach-input"
                    >
                      {TIME_OF_DAY_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <label className="coach-field-label" htmlFor="coach-routine-input">
                  Current daily routine (what do you do consistently every day?)
                </label>
                <input
                  id="coach-routine-input"
                  type="text"
                  value={routine}
                  onChange={(e) => setRoutine(e.target.value)}
                  placeholder="e.g., I always make coffee at 8am, walk dog at 7pm, brush teeth before bed"
                  className="coach-input"
                />

                <label className="coach-field-label">
                  What&apos;s stopped you before?
                </label>
                <div className="coach-blockers-wrap">
                  {BLOCKER_OPTIONS.map((b) => {
                    const picked = blockers.includes(b.id);
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => toggleBlocker(b.id)}
                        className={`coach-blocker-pill ${picked ? 'is-picked' : ''}`}
                      >
                        <span>{b.emoji}</span>
                        <span>{b.label}</span>
                      </button>
                    );
                  })}
                </div>

                <label className="focus-autotick-label" style={{ marginTop: 12 }}>
                  <input
                    type="checkbox"
                    checked={autoApplyPlan}
                    onChange={(e) => setAutoApplyPlan(e.target.checked)}
                  />
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-amber-500" />
                  <span>
                    Auto-add this habit to my tracker sheet &amp; create Day {ctx.currentDay} task
                  </span>
                </label>
              </div>

              <button
                type="submit"
                disabled={loadingPlan}
                className="coach-cta-btn"
              >
                {loadingPlan ? (
                  <>
                    <Wand2 className="w-4 h-4 animate-spin" />
                    <span>Building Your Habit Plan...</span>
                  </>
                ) : (
                  <span>🔥 Build My Habit Plan</span>
                )}
              </button>

              {loadingPlan && (
                <div className="coach-result-card">
                  <SkeletonLoader lines={4} />
                </div>
              )}

              {!loadingPlan && planOutput && (
                <Reveal y={10} duration={0.35} className="coach-result-card">
                  <div className="coach-formatted-body">
                    {renderFormattedLines(planOutput)}
                  </div>
                  <div className="coach-card-actions">
                    <button
                      type="button"
                      onClick={() => handleSaveToJournal(planOutput)}
                      className="coach-action-chip"
                    >
                      <BookOpen className="w-3.5 h-3.5" style={{ color: '#f59e0b' }} />
                      <span>Save to Day {ctx.currentDay} Journal</span>
                    </button>
                    {goal.trim() && (
                      <button
                        type="button"
                        onClick={() => {
                          const habitTitle = extractHabitTitle(goal);
                          const idx = handleAddHabitToSheet(habitTitle);
                          handleAddTaskDirect(
                            `${dailyTime ? `${dailyTime.split(' ')[0]}m ` : ''}${habitTitle}`,
                            idx
                          );
                        }}
                        className="coach-action-chip"
                      >
                        <Plus className="w-3.5 h-3.5" style={{ color: '#f59e0b' }} />
                        <span>Add Habit &amp; Task</span>
                      </button>
                    )}
                  </div>
                </Reveal>
              )}
            </form>
          )}

          {/* TAB 2: TODAY SUMMARY */}
          {activeTab === 'today' && (
            <div className="coach-form-shell">
              <div className="coach-kpi-row">
                <div className="coach-kpi-card">
                  <span className="coach-kpi-label">{todayInfo.shortDateLabel}</span>
                  <strong className="coach-kpi-val" style={{ color: '#f59e0b' }}>
                    {ctx.todayHabitsDone.length}/{ctx.habitCount} Habits ✓
                  </strong>
                </div>
                <div className="coach-kpi-card">
                  <span className="coach-kpi-label">My Day Tasks</span>
                  <strong className="coach-kpi-val">
                    {ctx.completedTodayTasks.length}/{ctx.todayTasksTotal} Done
                  </strong>
                </div>
                <div className="coach-kpi-card">
                  <span className="coach-kpi-label">Left Today</span>
                  <strong className="coach-kpi-val">{ctx.pendingTodayCount} pending</strong>
                </div>
              </div>

              <div className="coach-form-card">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="coach-section-eyebrow" style={{ marginBottom: 0 }}>
                    <span>☀️</span>
                    <span>TODAY SUMMARY · DAY {ctx.currentDay}</span>
                  </div>
                  {isOnline && (
                    <button
                      type="button"
                      onClick={() =>
                        handleAskDocuMind(
                          `Give a short encouraging summary of my Day ${ctx.currentDay} progress and what I should finish before sleep.`
                        )
                      }
                      disabled={loadingAnswer}
                      className="coach-action-chip"
                    >
                      <Wand2 className="w-3 h-3 text-amber-500" />
                      <span>{loadingAnswer ? 'Thinking...' : 'AI Insight'}</span>
                    </button>
                  )}
                </div>

                {loadingAnswer ? (
                  <SkeletonLoader lines={3} />
                ) : liveAnswer ? (
                  <div className="coach-formatted-body">
                    {renderFormattedLines(liveAnswer)}
                  </div>
                ) : (
                  <div>
                    <div className="coach-resp-headline" style={{ color: '#f59e0b' }}>
                      {todayOfflineInsight.headline}
                    </div>
                    <p className="coach-resp-summary">{todayOfflineInsight.summary}</p>
                    <ul className="coach-tips-list">
                      {todayOfflineInsight.tips.map((tip, i) => (
                        <li key={i}>
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-amber-500" />
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="coach-card-actions">
                  <button
                    type="button"
                    onClick={() =>
                      handleSaveToJournal(
                        liveAnswer ||
                          `${todayOfflineInsight.headline}\n${todayOfflineInsight.summary}`
                      )
                    }
                    className="coach-action-chip"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-amber-500" />
                    <span>Save Summary to Day {ctx.currentDay} Journal</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: MONTH SUMMARY */}
          {activeTab === 'month' && (
            <div className="coach-form-shell">
              <div className="coach-kpi-row">
                <div className="coach-kpi-card">
                  <span className="coach-kpi-label">{ctx.month} Pace</span>
                  <strong className="coach-kpi-val" style={{ color: '#f59e0b' }}>
                    {ctx.avgPace}%
                  </strong>
                </div>
                <div className="coach-kpi-card">
                  <span className="coach-kpi-label">Strongest</span>
                  <strong className="coach-kpi-val truncate">
                    {ctx.strongest ? `${ctx.strongest.name} (${ctx.strongest.pacePct}%)` : '—'}
                  </strong>
                </div>
                <div className="coach-kpi-card">
                  <span className="coach-kpi-label">Best Streak</span>
                  <strong className="coach-kpi-val">{bestStreak}d 🔥</strong>
                </div>
              </div>

              <div className="coach-form-card">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="coach-section-eyebrow" style={{ marginBottom: 0 }}>
                    <span>📅</span>
                    <span>
                      {ctx.month.toUpperCase()} {ctx.year} REVIEW
                    </span>
                  </div>
                  {isOnline && (
                    <button
                      type="button"
                      onClick={() =>
                        handleAskDocuMind(
                          `Summarize my ${ctx.month} ${ctx.year} habit performance so far, highlight my best habit and how to fix my weakest habit.`
                        )
                      }
                      disabled={loadingAnswer}
                      className="coach-action-chip"
                    >
                      <Wand2 className="w-3 h-3 text-amber-500" />
                      <span>{loadingAnswer ? 'Thinking...' : 'AI Monthly Review'}</span>
                    </button>
                  )}
                </div>

                {loadingAnswer ? (
                  <SkeletonLoader lines={3} />
                ) : liveAnswer ? (
                  <div className="coach-formatted-body">
                    {renderFormattedLines(liveAnswer)}
                  </div>
                ) : (
                  <div>
                    <div className="coach-resp-headline" style={{ color: '#f59e0b' }}>
                      {monthOfflineInsight.headline}
                    </div>
                    <p className="coach-resp-summary">{monthOfflineInsight.summary}</p>
                    <ul className="coach-tips-list">
                      {monthOfflineInsight.tips.map((tip, i) => (
                        <li key={i}>
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-amber-500" />
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!question.trim()) return;
                    handleAskDocuMind(question.trim());
                    setQuestion('');
                  }}
                  className="flex items-center gap-2 mt-3"
                >
                  <input
                    type="text"
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="Ask DocuMind AI about your month..."
                    className="coach-input flex-1"
                  />
                  <button
                    type="submit"
                    disabled={loadingAnswer}
                    className="coach-action-chip"
                    style={{
                      backgroundColor: '#f59e0b',
                      borderColor: '#f59e0b',
                      color: '#111827',
                    }}
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Ask</span>
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* TAB 4: SUGGEST TASKS */}
          {activeTab === 'tasks' && (
            <div className="coach-form-shell">
              <div className="coach-form-card">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="coach-section-eyebrow" style={{ marginBottom: 0 }}>
                    <span>✨</span>
                    <span>SMART TASK SUGGESTIONS FOR DAY {ctx.currentDay}</span>
                  </div>
                  {suggestedTasks.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        suggestedTasks.forEach((item) => {
                          if (!addedTitles.includes(item.title)) {
                            handleAddTaskDirect(item.title, item.habitIdx);
                          }
                        });
                      }}
                      className="coach-action-chip"
                    >
                      <Plus className="w-3 h-3 text-amber-500" />
                      <span>Add All</span>
                    </button>
                  )}
                </div>

                {suggestedTasks.length === 0 ? (
                  <p className="coach-resp-summary">
                    Great job — all your named habits for Day {ctx.currentDay} are completed!
                  </p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {suggestedTasks.map((item) => {
                      const isAdded = addedTitles.includes(item.title);
                      return (
                        <div key={item.title} className="coach-suggest-row">
                          <div className="min-w-0">
                            <div className="text-xs font-semibold truncate">{item.title}</div>
                            <div className="text-[11px] opacity-70">{item.tag}</div>
                          </div>
                          <button
                            type="button"
                            disabled={isAdded}
                            onClick={() => handleAddTaskDirect(item.title, item.habitIdx)}
                            className="coach-add-chip"
                            style={
                              !isAdded
                                ? { color: accentColor, borderColor: `${accentColor}55` }
                                : undefined
                            }
                          >
                            <Plus className="w-3 h-3" />
                            <span>{isAdded ? 'Added ✓' : 'Add'}</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!customTaskTitle.trim()) return;
                    handleAddTaskDirect(
                      customTaskTitle,
                      ctx.habitStats.length > 0 ? Number(customHabitIdx) : null
                    );
                    setCustomTaskTitle('');
                  }}
                  className="flex flex-col gap-2 mt-3 pt-3 border-t border-stone-500/20"
                >
                  <label className="coach-field-label" style={{ marginBottom: 0 }}>
                    Or quickly add a custom task to Day {ctx.currentDay}
                  </label>
                  <div className="flex items-center gap-2 flex-wrap">
                    <input
                      type="text"
                      value={customTaskTitle}
                      onChange={(e) => setCustomTaskTitle(e.target.value)}
                      placeholder="e.g. Solve 2 LeetCode problems..."
                      className="coach-input flex-1"
                    />
                    {ctx.habitStats.length > 0 && (
                      <select
                        value={customHabitIdx}
                        onChange={(e) => setCustomHabitIdx(e.target.value)}
                        className="coach-input"
                        style={{ width: 'auto', maxWidth: 165 }}
                      >
                        {ctx.habitStats.map((h) => (
                          <option key={`chab-${h.idx}`} value={String(h.idx)}>
                            #{h.num} {h.name}
                          </option>
                        ))}
                      </select>
                    )}
                    <button
                      type="submit"
                      className="coach-action-chip"
                      style={{
                        backgroundColor: '#f59e0b',
                        borderColor: '#f59e0b',
                        color: '#111827',
                      }}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Task</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Reference Footer */}
          <p className="coach-footer-note">
            Powered by <strong>DocuMind AI</strong> · Based on Atomic Habits &amp; behavioral science
          </p>
        </div>
      </div>
    </div>
  );
}
