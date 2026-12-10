import React, { useState, useEffect } from 'react';
import {
  X,
  Check,
  Star,
  Plus,
  Trash2,
  Download,
  ListTodo,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { getCheckStatus } from '../utils/habitStatus';
import { getPalette } from '../utils/themes';
import { playPenTickSound, playCelebrationSound } from '../utils/audio';
import { EmptyState, triggerHaptic } from './MotionPrimitives';
import { exportTasksToCSV } from '../utils/tasks';
import {
  isSheetCurrentMonth,
  getEffectiveDayForSheet,
  getTodayParts,
  getSheetDayDateKey,
  formatSheetDayLabel,
  formatRelativeTimestamp,
} from '../utils/dateTime';

const FILTERS = [
  { id: 'myday', label: 'My Day', icon: '☀️' },
  { id: 'important', label: 'Important', icon: '⭐' },
  { id: 'all', label: 'All', icon: '📋' },
  { id: 'completed', label: 'Done', icon: '✅' },
];

export default function TasksDrawer({
  isOpen,
  onClose,
  state,
  setState,
  tasks,
  setTasks,
  soundEnabled = true,
  colorPalette = 'classic',
  todayDate = new Date(),
  onStartFocusForTask,
  onNotify,
}) {
  const totalDays = state?.monthType || 31;
  const isCurrentMonthSheet = isSheetCurrentMonth(state, todayDate);
  const todayDayNum = isCurrentMonthSheet
    ? Math.min(Math.max(1, todayDate.getDate()), totalDays)
    : null;
  const todayInfo = getTodayParts(todayDate);

  const [selectedDay, setSelectedDay] = useState(() =>
    getEffectiveDayForSheet(state, todayDate)
  );
  const [filter, setFilter] = useState('myday');
  const [autoTickHabit, setAutoTickHabit] = useState(true);
  const [newTitle, setNewTitle] = useState('');
  const [newHabitIdx, setNewHabitIdx] = useState('0');
  const [isImportant, setIsImportant] = useState(false);
  const [inlineDrafts, setInlineDrafts] = useState({});

  useEffect(() => {
    setSelectedDay(getEffectiveDayForSheet(state, todayDate));
  }, [state?.month, state?.year, totalDays, todayDayNum]);

  const namedHabits = (state?.dailyHabits || [])
    .map((h, idx) => (h.name?.trim() ? { idx, num: h.num || `${idx + 1}`, name: h.name.trim() } : null))
    .filter(Boolean);

  useEffect(() => {
    if (
      newHabitIdx !== 'general' &&
      namedHabits.length > 0 &&
      !namedHabits.some((h) => String(h.idx) === String(newHabitIdx))
    ) {
      setNewHabitIdx(String(namedHabits[0].idx));
    }
  }, [namedHabits, newHabitIdx]);

  if (!isOpen) return null;

  const activePalette = getPalette(colorPalette);
  const accentColor = activePalette.themeColors.tealBanner;
  const numberBoxColors = activePalette.numberBoxColors;
  const trackColors = activePalette.trackColors;

  const safeTasks = tasks || [];
  const activeDateKey = getSheetDayDateKey(state, selectedDay, todayDate);
  const dayTasks = safeTasks.filter(
    (t) => (t.dateKey || todayInfo.dateKey) === activeDateKey
  );
  const myDayTasks = dayTasks.filter((t) => t.myDay);
  const myDayDone = myDayTasks.filter((t) => t.completed).length;
  const momentumPct =
    myDayTasks.length > 0 ? Math.round((myDayDone / myDayTasks.length) * 100) : 0;

  const counts = {
    myday: dayTasks.filter((t) => t.myDay && !t.completed).length,
    important: dayTasks.filter((t) => t.important && !t.completed).length,
    all: dayTasks.filter((t) => !t.completed).length,
    completed: dayTasks.filter((t) => t.completed).length,
  };

  const matchesFilter = (t) => {
    if (filter === 'myday') return t.myDay;
    if (filter === 'important') return t.important;
    if (filter === 'completed') return t.completed;
    return true;
  };

  const addTask = ({ title, habitIdx, important = false }) => {
    const clean = title.trim();
    if (!clean) return;
    const numericHabitIdx =
      habitIdx === 'general' || habitIdx === null ? null : Number(habitIdx);
    const item = {
      id: `tsk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: clean,
      habitIdx: numericHabitIdx,
      dateKey: activeDateKey,
      day: selectedDay,
      completed: false,
      important,
      myDay: true,
      dueDate: '',
      createdAt: new Date().toISOString(),
    };
    setTasks([item, ...safeTasks]);
    if (typeof numericHabitIdx === 'number') {
      const key = `${numericHabitIdx}-${selectedDay}`;
      const currStatus = getCheckStatus(state?.checks?.[key]);
      const isPastDay = activeDateKey < todayInfo.dateKey;
      if (currStatus === 'done' || (isPastDay && currStatus === null)) {
        setState({
          ...state,
          checks: { ...(state?.checks || {}), [key]: isPastDay ? 'missed' : false },
        });
      }
    }
    playPenTickSound(soundEnabled);
  };

  const handleTopAdd = (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    addTask({
      title: newTitle,
      habitIdx: namedHabits.length > 0 ? newHabitIdx : 'general',
      important: isImportant,
    });
    setNewTitle('');
    setIsImportant(false);
  };

  const handleInlineAdd = (e, habitIdx) => {
    e.preventDefault();
    const draft = inlineDrafts[habitIdx] || '';
    if (!draft.trim()) return;
    addTask({ title: draft, habitIdx });
    setInlineDrafts((prev) => ({ ...prev, [habitIdx]: '' }));
  };

  const markHabitDoneOnWheel = (habitIdx, done = true) => {
    const key = `${habitIdx}-${selectedDay}`;
    const prevVal = state?.checks?.[key];
    if (done && getCheckStatus(prevVal) === 'done') return;

    const nextChecks = { ...(state?.checks || {}), [key]: done ? 'done' : false };
    setState({ ...state, checks: nextChecks });

    if (done) {
      playCelebrationSound(soundEnabled);
      confetti({
        particleCount: 32,
        spread: 50,
        origin: { y: 0.7 },
        colors: numberBoxColors.slice(0, 5),
      });
      const hName = state?.dailyHabits?.[habitIdx]?.name || `Habit ${habitIdx + 1}`;
      onNotify?.({
        text: `All sub-tasks done! Marked "${hName}" ✓ for Day ${selectedDay}`,
        undo: () =>
          setState((curr) => ({
            ...curr,
            checks: { ...(curr?.checks || {}), [key]: prevVal ?? false },
          })),
      });
    }
  };

  const toggleComplete = (task) => {
    const nextDone = !task.completed;
    const nextTasks = safeTasks.map((t) =>
      t.id === task.id ? { ...t, completed: nextDone } : t
    );
    setTasks(nextTasks);
    playPenTickSound(soundEnabled);
    triggerHaptic(true);

    // Keep wheel checkmark strictly in sync with sub-task completion for this day
    if (
      typeof task.habitIdx === 'number' &&
      state?.dailyHabits?.[task.habitIdx]?.name?.trim()
    ) {
      const habitDayTasks = nextTasks.filter(
        (t) =>
          (t.dateKey || todayInfo.dateKey) === activeDateKey &&
          t.habitIdx === task.habitIdx
      );
      if (!nextDone) {
        const key = `${task.habitIdx}-${selectedDay}`;
        const currStatus = getCheckStatus(state?.checks?.[key]);
        const isPastDay = activeDateKey < todayInfo.dateKey;
        if (currStatus === 'done' || (isPastDay && currStatus === null)) {
          setState({
            ...state,
            checks: { ...(state?.checks || {}), [key]: isPastDay ? 'missed' : false },
          });
        }
      } else if (
        autoTickHabit &&
        habitDayTasks.length > 0 &&
        habitDayTasks.every((t) => t.completed)
      ) {
        markHabitDoneOnWheel(task.habitIdx, true);
      }
    }
  };

  const toggleImportant = (id) => {
    setTasks(
      safeTasks.map((t) => (t.id === id ? { ...t, important: !t.important } : t))
    );
  };

  const deleteTask = (id) => {
    const removed = safeTasks.find((t) => t.id === id);
    setTasks(safeTasks.filter((t) => t.id !== id));
    if (removed) {
      onNotify?.({
        text: `Removed "${removed.title}"`,
        undo: () => setTasks((curr) => [removed, ...(curr || [])]),
      });
    }
  };

  const toggleHabitOnWheel = (habitIdx) => {
    const key = `${habitIdx}-${selectedDay}`;
    const isDone = getCheckStatus(state?.checks?.[key]) === 'done';
    if (!isDone) {
      const habitDayTasks = dayTasks.filter((t) => t.habitIdx === habitIdx);
      if (habitDayTasks.length > 0 && !habitDayTasks.every((t) => t.completed)) {
        const doneCnt = habitDayTasks.filter((t) => t.completed).length;
        const hName = state?.dailyHabits?.[habitIdx]?.name?.trim() || `Habit ${habitIdx + 1}`;
        onNotify?.({
          text: `Complete all ${doneCnt}/${habitDayTasks.length} tasks for "${hName}" on Day ${selectedDay} first!`,
        });
        return;
      }
    }
    setState({
      ...state,
      checks: { ...(state?.checks || {}), [key]: isDone ? false : 'done' },
    });
    playPenTickSound(soundEnabled);
  };

  const generalTasks = dayTasks.filter(
    (t) => (t.habitIdx === null || !state?.dailyHabits?.[t.habitIdx]?.name?.trim()) && matchesFilter(t)
  );

  return (
    <div className="no-print stats-backdrop" onClick={onClose}>
      <div
        className="stats-drawer stats-drawer-wide animate-slide-left"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="stats-header">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="stats-header-icon"
              style={{ backgroundColor: `${accentColor}1c` }}
            >
              <ListTodo className="w-4 h-4" style={{ color: accentColor }} />
            </span>
            <div className="min-w-0">
              <h2 className="stats-title font-serif italic">
                My Day & Habit Sub-Tasks
              </h2>
              <p className="azur-subtitle">
                {todayInfo.shortDateLabel}, {todayInfo.year} · {todayInfo.timeShort} ·{' '}
                {namedHabits.length} Daily Habits
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {todayDayNum && selectedDay !== todayDayNum && (
              <button
                type="button"
                onClick={() => setSelectedDay(todayDayNum)}
                className="dt-jump-today-btn"
                style={{ color: accentColor, borderColor: `${accentColor}55` }}
                title={`Jump to Today (Day ${todayDayNum})`}
              >
                Today
              </button>
            )}
            <select
              value={selectedDay}
              onChange={(e) => setSelectedDay(Number(e.target.value))}
              className="vibes-day-select"
              aria-label="Target Day on Habit Wheel"
              title="Day to sync habit checkmarks"
            >
              {Array.from({ length: totalDays }, (_, i) => {
                const d = i + 1;
                const label = formatSheetDayLabel(
                  state,
                  d,
                  { weekday: 'short', month: 'short', day: 'numeric' },
                  todayDate
                );
                return (
                  <option key={`tday-${d}`} value={d}>
                    Day {d}{todayDayNum === d ? ' (Today)' : ''} · {label}
                  </option>
                );
              })}
            </select>
            <button
              onClick={onClose}
              className="stats-close-btn"
              aria-label="Close My Day Tasks"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="stats-body">
          {/* Daily Momentum Bar */}
          <div className="azur-momentum-card" style={{ borderColor: `${accentColor}38` }}>
            <div className="flex items-center justify-between gap-2 mb-2">
              <div>
                <div className="azur-momentum-eyebrow">
                  DAILY MOMENTUM · DAY {selectedDay} ·{' '}
                  {formatSheetDayLabel(
                    state,
                    selectedDay,
                    { weekday: 'short', month: 'short', day: 'numeric' },
                    todayDate
                  ).toUpperCase()}
                  {todayDayNum === selectedDay ? ' · TODAY' : ''}
                </div>
                <div className="azur-momentum-title">
                  {myDayTasks.length === 0
                    ? 'Add study topics or tasks under any habit below'
                    : `${myDayDone} of ${myDayTasks.length} My Day sub-tasks done`}
                </div>
              </div>
              <span
                className="azur-momentum-pill"
                style={{ color: accentColor, backgroundColor: `${accentColor}1a` }}
              >
                {momentumPct}% Done
              </span>
            </div>
            <div className="azur-momentum-track">
              <div
                className="azur-momentum-fill"
                style={{
                  width: `${momentumPct}%`,
                  background: `linear-gradient(90deg, ${accentColor} 0%, ${activePalette.themeColors.goldBanner} 100%)`,
                }}
              />
            </div>
            <label className="focus-autotick-label" style={{ marginTop: 8 }}>
              <input
                type="checkbox"
                checked={autoTickHabit}
                onChange={(e) => setAutoTickHabit(e.target.checked)}
              />
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" style={{ color: accentColor }} />
              <span>Auto-tick Habit ✓ on Day {selectedDay} when all its sub-tasks finish</span>
            </label>
          </div>

          {/* Filter Pills */}
          <div className="azur-filters-row">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`azur-filter-pill ${filter === f.id ? 'is-active' : ''}`}
                style={
                  filter === f.id
                    ? { backgroundColor: accentColor, borderColor: accentColor }
                    : undefined
                }
              >
                <span>{f.icon}</span>
                <span>{f.label}</span>
                <span className="azur-filter-cnt">{counts[f.id]}</span>
              </button>
            ))}
          </div>

          {/* Quick-Add Bar with Habit Picker */}
          <form onSubmit={handleTopAdd} className="azur-add-card">
            <div className="azur-add-row">
              <Plus className="w-4 h-4 shrink-0" style={{ color: accentColor }} />
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Add a specific topic or task (e.g. OS Unit 3, 2 DSA problems)..."
                className="azur-add-input"
              />
              <button
                type="submit"
                className="azur-add-btn"
                style={{ backgroundColor: accentColor }}
              >
                Add
              </button>
            </div>
            <div className="azur-meta-chips">
              <select
                value={namedHabits.length > 0 ? newHabitIdx : 'general'}
                onChange={(e) => setNewHabitIdx(e.target.value)}
                className="azur-small-input"
                aria-label="Assign to habit"
              >
                {namedHabits.map((h) => (
                  <option key={`hopt-${h.idx}`} value={String(h.idx)}>
                    #{h.num} {h.name}
                  </option>
                ))}
                <option value="general">📌 General Task</option>
              </select>
              <button
                type="button"
                onClick={() => setIsImportant((v) => !v)}
                className={`azur-meta-chip ${isImportant ? 'is-active' : ''}`}
                style={
                  isImportant
                    ? { borderColor: '#f59e0b', color: '#b45309', backgroundColor: 'rgba(245, 158, 11, 0.12)' }
                    : undefined
                }
              >
                <Star className="w-3 h-3" fill={isImportant ? '#f59e0b' : 'none'} />
                <span>Important</span>
              </button>
            </div>
          </form>

          {/* 10 Daily Habits — Automatic Sub-Task Buckets */}
          {namedHabits.length === 0 ? (
            <EmptyState
              icon={ListTodo}
              title="No Daily Habits Yet"
              copy="Name your habits on the A3 sheet first — they will appear here as per-day task buckets."
              accentColor={accentColor}
            />
          ) : (
            <div className="habit-task-groups">
              {namedHabits.map((h) => {
                const habitTasks = dayTasks.filter(
                  (t) => t.habitIdx === h.idx && matchesFilter(t)
                );
                const allHabitDay = dayTasks.filter((t) => t.habitIdx === h.idx);
                const doneCount = allHabitDay.filter((t) => t.completed).length;
                const hasPendingTasks = allHabitDay.length > 0 && doneCount < allHabitDay.length;
                const wheelDone =
                  getCheckStatus(state?.checks?.[`${h.idx}-${selectedDay}`]) === 'done';

                return (
                  <div
                    key={`htgroup-${h.idx}`}
                    className="habit-task-card"
                    style={{ borderLeftColor: numberBoxColors[h.idx] }}
                  >
                    {/* Habit Bucket Header */}
                    <div className="habit-task-head">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="stats-num-badge"
                          style={{ backgroundColor: numberBoxColors[h.idx] }}
                        >
                          {h.num}
                        </span>
                        <span className="habit-task-name truncate">{h.name}</span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {allHabitDay.length > 0 && (
                          <span
                            className="habit-task-frac"
                            style={{ backgroundColor: `${trackColors[h.idx]}80` }}
                          >
                            {doneCount}/{allHabitDay.length}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => toggleHabitOnWheel(h.idx)}
                          className={`habit-wheel-tick-btn ${wheelDone ? 'is-done' : ''}`}
                          style={
                            !wheelDone && hasPendingTasks
                              ? { opacity: 0.72 }
                              : undefined
                          }
                          title={
                            !wheelDone && hasPendingTasks
                              ? `Complete all ${doneCount}/${allHabitDay.length} tasks first`
                              : `Toggle Day ${selectedDay} check on Habit Wheel`
                          }
                        >
                          {wheelDone
                            ? `✓ Day ${selectedDay}`
                            : hasPendingTasks
                            ? `🔒 ${doneCount}/${allHabitDay.length}`
                            : `Mark Day ${selectedDay}`}
                        </button>
                      </div>
                    </div>

                    {/* Sub-tasks under this Habit */}
                    {habitTasks.length > 0 && (
                      <div className="habit-subtask-list">
                        {habitTasks.map((t) => (
                          <div
                            key={t.id}
                            className={`azur-task-item habit-subtask-row ${
                              t.completed ? 'is-completed' : ''
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => toggleComplete(t)}
                              className={`azur-check-circle ${t.completed ? 'is-checked' : ''}`}
                              aria-label={`Mark "${t.title}" as ${
                                t.completed ? 'incomplete' : 'complete'
                              }`}
                            >
                              {t.completed && (
                                <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />
                              )}
                            </button>

                            <div className="flex-1 min-w-0">
                              <span className="azur-task-title block truncate">{t.title}</span>
                              {t.createdAt && (
                                <span className="dt-task-time">
                                  {formatRelativeTimestamp(t.createdAt, todayDate)}
                                </span>
                              )}
                            </div>

                            {!t.completed && onStartFocusForTask && (
                              <button
                                type="button"
                                onClick={() => onStartFocusForTask(t, selectedDay)}
                                className="azur-mini-focus-btn"
                                title={`Start Focus Timer on "${t.title}"`}
                              >
                                🍅
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => toggleImportant(t.id)}
                              className={`azur-star-btn ${t.important ? 'is-starred' : ''}`}
                              aria-label="Toggle Important"
                            >
                              <Star
                                className="w-3.5 h-3.5"
                                fill={t.important ? '#f59e0b' : 'none'}
                              />
                            </button>

                            <button
                              type="button"
                              onClick={() => deleteTask(t.id)}
                              className="archive-del-btn"
                              aria-label="Delete sub-task"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Inline Quick Add right inside this Habit */}
                    <form
                      onSubmit={(e) => handleInlineAdd(e, h.idx)}
                      className="habit-inline-add"
                    >
                      <Plus className="w-3.5 h-3.5 shrink-0 text-stone-400" />
                      <input
                        type="text"
                        value={inlineDrafts[h.idx] || ''}
                        onChange={(e) =>
                          setInlineDrafts((prev) => ({
                            ...prev,
                            [h.idx]: e.target.value,
                          }))
                        }
                        placeholder={`Add task inside "${h.name}"...`}
                        className="habit-inline-add-input"
                      />
                      {(inlineDrafts[h.idx] || '').trim() && (
                        <button
                          type="submit"
                          className="habit-inline-add-btn"
                          style={{ color: accentColor }}
                        >
                          Add
                        </button>
                      )}
                    </form>
                  </div>
                );
              })}
            </div>
          )}

          {/* General / Standalone Tasks */}
          {generalTasks.length > 0 && (
            <div className="habit-task-card">
              <div className="habit-task-head">
                <div className="flex items-center gap-2">
                  <span>📌</span>
                  <span className="habit-task-name">General My Day Tasks</span>
                </div>
              </div>
              <div className="habit-subtask-list">
                {generalTasks.map((t) => (
                  <div
                    key={t.id}
                    className={`azur-task-item habit-subtask-row ${
                      t.completed ? 'is-completed' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleComplete(t)}
                      className={`azur-check-circle ${t.completed ? 'is-checked' : ''}`}
                      aria-label={`Toggle "${t.title}"`}
                    >
                      {t.completed && <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />}
                    </button>
                    <div className="flex-1 min-w-0">
                      <span className="azur-task-title block truncate">{t.title}</span>
                      {t.createdAt && (
                        <span className="dt-task-time">
                          {formatRelativeTimestamp(t.createdAt, todayDate)}
                        </span>
                      )}
                    </div>
                    {!t.completed && onStartFocusForTask && (
                      <button
                        type="button"
                        onClick={() => onStartFocusForTask(t, selectedDay)}
                        className="azur-mini-focus-btn"
                        title={`Focus on "${t.title}"`}
                      >
                        🍅
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => toggleImportant(t.id)}
                      className={`azur-star-btn ${t.important ? 'is-starred' : ''}`}
                      aria-label="Toggle Important"
                    >
                      <Star className="w-3.5 h-3.5" fill={t.important ? '#f59e0b' : 'none'} />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteTask(t.id)}
                      className="archive-del-btn"
                      aria-label="Delete task"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Offline Backup CSV Export */}
          {safeTasks.length > 0 && (
            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="vibes-hint">
                <Sparkles className="w-3 h-3 inline mr-1" style={{ color: accentColor }} />
                Saved locally offline
              </span>
              <button
                type="button"
                onClick={() => {
                  exportTasksToCSV(safeTasks, state?.dailyHabits);
                  onNotify?.({ text: `Exported ${safeTasks.length} tasks to CSV` });
                }}
                className="tb-btn"
              >
                <Download className="w-3.5 h-3.5" style={{ color: accentColor }} />
                <span>Export CSV</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
