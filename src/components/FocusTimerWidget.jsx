import React, { useState, useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  X,
  Minimize2,
  Maximize2,
  CheckCircle2,
  Timer,
  Coffee,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { playPenTickSound, playCelebrationSound } from '../utils/audio';
import { getPalette } from '../utils/themes';
import {
  isSheetCurrentMonth,
  getEffectiveDayForSheet,
} from '../utils/dateTime';

const MODES = {
  focus: { id: 'focus', label: 'Focus', defaultMins: 25 },
  short: { id: 'short', label: 'Short Break', defaultMins: 5 },
  long: { id: 'long', label: 'Long Break', defaultMins: 15 },
};

const FOCUS_PRESETS = [15, 25, 45, 60];

function formatMMSS(totalSec) {
  const mins = Math.floor(Math.max(0, totalSec) / 60);
  const secs = Math.max(0, totalSec) % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function FocusTimerWidget({
  isOpen,
  onClose,
  state,
  setState,
  soundEnabled = true,
  colorPalette = 'classic',
  todayDate = new Date(),
  activeFocusTask = null,
  onClearFocusTask,
  onCompleteFocusTask,
  onNotify,
  onTimerStatusChange,
}) {
  const totalDays = state.monthType || 31;
  const namedHabits = (state.dailyHabits || [])
    .map((h, idx) => (h.name?.trim() ? { idx, name: h.name.trim(), num: h.num || idx + 1 } : null))
    .filter(Boolean);

  const [mode, setMode] = useState('focus');
  const [focusMinutes, setFocusMinutes] = useState(25);
  const [totalSeconds, setTotalSeconds] = useState(25 * 60);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [sessionsDone, setSessionsDone] = useState(0);
  const [autoTick, setAutoTick] = useState(true);
  const isCurrentMonthSheet = isSheetCurrentMonth(state, todayDate);
  const todayDayNum = isCurrentMonthSheet
    ? Math.min(Math.max(1, todayDate.getDate()), totalDays)
    : null;
  const [selectedDay, setSelectedDay] = useState(() =>
    getEffectiveDayForSheet(state, todayDate)
  );
  const [selectedHabitIdx, setSelectedHabitIdx] = useState(() => {
    const studyHabit = namedHabits.find((h) =>
      /focus|study|read|deep|work|learn/i.test(h.name)
    );
    return studyHabit ? studyHabit.idx : namedHabits[0]?.idx ?? 0;
  });

  const latestStateRef = useRef(state);
  latestStateRef.current = state;
  const soundRef = useRef(soundEnabled);
  soundRef.current = soundEnabled;

  const activePalette = getPalette(colorPalette);
  const accentColor =
    mode === 'focus'
      ? activePalette.themeColors.tealBanner
      : activePalette.themeColors.goldBanner;

  useEffect(() => {
    setSelectedDay(getEffectiveDayForSheet(state, todayDate));
  }, [state?.month, state?.year, totalDays, todayDayNum]);

  // Sync linked habit & day when user launches Focus from a My Day sub-task
  useEffect(() => {
    if (!activeFocusTask) return;
    setIsMinimized(false);
    if (typeof activeFocusTask.habitIdx === 'number') {
      setSelectedHabitIdx(activeFocusTask.habitIdx);
    }
    if (typeof activeFocusTask.day === 'number') {
      setSelectedDay(Math.min(Math.max(1, activeFocusTask.day), totalDays));
    }
  }, [activeFocusTask, totalDays]);

  useEffect(() => {
    if (
      namedHabits.length > 0 &&
      !namedHabits.some((h) => h.idx === selectedHabitIdx)
    ) {
      setSelectedHabitIdx(namedHabits[0].idx);
    }
  }, [namedHabits, selectedHabitIdx]);

  // Report live running countdown to parent (Toolbar pill) & document.title
  useEffect(() => {
    onTimerStatusChange?.({
      isRunning,
      secondsLeft,
      mode,
      formatted: formatMMSS(secondsLeft),
    });
    if (isRunning) {
      document.title = `${formatMMSS(secondsLeft)} · ${MODES[mode].label} — Habit Tracker`;
    } else {
      document.title = 'Habit Tracker — Interactive A3 Sheet';
    }
  }, [isRunning, secondsLeft, mode, onTimerStatusChange]);

  useEffect(() => {
    return () => {
      document.title = 'Habit Tracker — Interactive A3 Sheet';
    };
  }, []);

  // Countdown tick
  useEffect(() => {
    if (!isRunning) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [isRunning]);

  // Handle timer completion when secondsLeft hits 0 while running
  useEffect(() => {
    if (!isRunning || secondsLeft !== 0) return;

    setIsRunning(false);
    playCelebrationSound(soundRef.current);

    if (mode === 'focus') {
      setSessionsDone((c) => c + 1);
      confetti({
        particleCount: 45,
        spread: 60,
        origin: { y: 0.7 },
        colors: activePalette.numberBoxColors.slice(0, 5),
      });

      const currState = latestStateRef.current;
      const targetHabit = currState.dailyHabits?.[selectedHabitIdx];
      if (autoTick && activeFocusTask?.id) {
        onCompleteFocusTask?.(activeFocusTask.id);
      }
      if (autoTick && targetHabit?.name?.trim()) {
        const key = `${selectedHabitIdx}-${selectedDay}`;
        const prevVal = currState.checks?.[key];
        setState({
          ...currState,
          checks: {
            ...(currState.checks || {}),
            [key]: 'done',
          },
        });
        onNotify?.({
          text: activeFocusTask
            ? `Focus complete! Marked "${activeFocusTask.title}" & "${targetHabit.name}" ✓`
            : `Focus complete! Marked "${targetHabit.name}" ✓ for Day ${selectedDay}`,
          undo: () =>
            setState((latest) => ({
              ...latest,
              checks: {
                ...(latest.checks || {}),
                [key]: prevVal ?? false,
              },
            })),
        });
      } else if (activeFocusTask?.title) {
        onNotify?.({ text: `Focus complete on "${activeFocusTask.title}"!` });
      } else {
        onNotify?.({ text: 'Focus session complete! Time for a short break.' });
      }
    } else {
      onNotify?.({ text: `${MODES[mode].label} finished! Ready for next focus block.` });
    }
  }, [
    isRunning,
    secondsLeft,
    mode,
    autoTick,
    selectedHabitIdx,
    selectedDay,
    activeFocusTask,
    activePalette,
    setState,
    onCompleteFocusTask,
    onNotify,
  ]);

  const switchMode = (nextMode) => {
    setIsRunning(false);
    setMode(nextMode);
    const mins = nextMode === 'focus' ? focusMinutes : MODES[nextMode].defaultMins;
    setTotalSeconds(mins * 60);
    setSecondsLeft(mins * 60);
  };

  const selectFocusPreset = (mins) => {
    setIsRunning(false);
    setMode('focus');
    setFocusMinutes(mins);
    setTotalSeconds(mins * 60);
    setSecondsLeft(mins * 60);
  };

  const handleReset = () => {
    setIsRunning(false);
    setSecondsLeft(totalSeconds);
  };

  const handleTogglePlay = () => {
    if (secondsLeft === 0) {
      setSecondsLeft(totalSeconds);
    }
    playPenTickSound(soundEnabled);
    setIsRunning((r) => !r);
  };

  const hasProgress = isRunning || secondsLeft < totalSeconds;

  if (!isOpen && !hasProgress) return null;

  const showMinimizedPill = (!isOpen && hasProgress) || (isOpen && isMinimized);

  if (showMinimizedPill) {
    const linkedName =
      activeFocusTask?.title || state.dailyHabits?.[selectedHabitIdx]?.name?.trim();
    return (
      <div className="no-print focus-mini-pill" role="status">
        <span
          className="focus-mini-dot"
          style={{
            backgroundColor: accentColor,
            opacity: isRunning ? 1 : 0.45,
          }}
        />
        <span className="focus-mini-time">{formatMMSS(secondsLeft)}</span>
        {linkedName && (
          <span className="focus-mini-habit truncate">{linkedName}</span>
        )}
        <button
          type="button"
          onClick={handleTogglePlay}
          className="zoom-btn"
          title={isRunning ? 'Pause Timer' : 'Resume Timer'}
          aria-label={isRunning ? 'Pause Timer' : 'Resume Timer'}
        >
          {isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
        </button>
        <button
          type="button"
          onClick={() => {
            setIsMinimized(false);
            if (!isOpen) onTimerStatusChange?.({ requestOpen: true });
          }}
          className="zoom-btn"
          title="Expand Focus Timer"
          aria-label="Expand Focus Timer"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  // Circular SVG ring math
  const R = 44;
  const CIRC = 2 * Math.PI * R;
  const progressFrac = totalSeconds > 0 ? (totalSeconds - secondsLeft) / totalSeconds : 0;
  const dashOffset = CIRC * (1 - progressFrac);

  return (
    <div className="no-print focus-card" role="dialog" aria-label="Pomodoro Focus Timer">
      {/* Header */}
      <div className="focus-card-head">
        <div className="flex items-center gap-1.5">
          {mode === 'focus' ? (
            <Timer className="w-4 h-4" style={{ color: accentColor }} />
          ) : (
            <Coffee className="w-4 h-4" style={{ color: accentColor }} />
          )}
          <span className="font-serif italic focus-card-title">Focus Studio</span>
          {sessionsDone > 0 && (
            <span
              className="focus-session-pill"
              style={{ color: accentColor, backgroundColor: `${accentColor}1c` }}
            >
              🍅 ×{sessionsDone}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setIsMinimized(true)}
            className="stats-close-btn"
            title="Minimize to floating pill"
            aria-label="Minimize Timer"
          >
            <Minimize2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="stats-close-btn"
            title="Hide Focus Panel"
            aria-label="Close Timer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Linked Sub-Task Banner (when launched from My Day Tasks) */}
      {activeFocusTask && (
        <div className="focus-task-banner">
          <span className="focus-task-banner-text truncate" title={activeFocusTask.title}>
            🎯 {activeFocusTask.title}
          </span>
          <button
            type="button"
            onClick={onClearFocusTask}
            className="stats-close-btn"
            style={{ padding: 2 }}
            title="Unlink task"
            aria-label="Unlink task"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Mode Switcher */}
      <div className="focus-mode-tabs">
        {Object.values(MODES).map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => switchMode(m.id)}
            className={`focus-mode-tab ${mode === m.id ? 'is-active' : ''}`}
            style={
              mode === m.id
                ? { backgroundColor: accentColor, color: '#ffffff' }
                : undefined
            }
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* Circular Ring + Countdown */}
      <div className="focus-ring-wrap">
        <svg width="112" height="112" viewBox="0 0 112 112">
          <circle
            cx="56"
            cy="56"
            r={R}
            fill="none"
            stroke="currentColor"
            className="focus-ring-track"
            strokeWidth="3.5"
          />
          <circle
            cx="56"
            cy="56"
            r={R}
            fill="none"
            stroke={accentColor}
            strokeWidth="3.5"
            strokeDasharray={CIRC}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
            transform="rotate(-90 56 56)"
            style={{ transition: 'stroke-dashoffset 0.35s linear' }}
          />
        </svg>
        <div className="focus-ring-center">
          <span className="focus-time-readout">{formatMMSS(secondsLeft)}</span>
          <span className="focus-mode-sub">
            {secondsLeft > 0
              ? `Ends ${new Date(todayDate.getTime() + secondsLeft * 1000).toLocaleTimeString(undefined, {
                  hour: 'numeric',
                  minute: '2-digit',
                })}`
              : MODES[mode].label}
          </span>
        </div>
      </div>

      {/* Duration Presets (Focus Mode) */}
      {mode === 'focus' && (
        <div className="focus-presets-row">
          {FOCUS_PRESETS.map((mins) => (
            <button
              key={`preset-${mins}`}
              type="button"
              onClick={() => selectFocusPreset(mins)}
              className={`focus-preset-btn ${
                focusMinutes === mins && totalSeconds === mins * 60 ? 'is-active' : ''
              }`}
              style={
                focusMinutes === mins && totalSeconds === mins * 60
                  ? { borderColor: accentColor, color: accentColor }
                  : undefined
              }
            >
              {mins}m
            </button>
          ))}
        </div>
      )}

      {/* Play / Reset Controls */}
      <div className="focus-controls-row">
        <button
          type="button"
          onClick={handleTogglePlay}
          className="focus-play-btn"
          style={{ backgroundColor: accentColor }}
        >
          {isRunning ? (
            <>
              <Pause className="w-4 h-4" />
              <span>Pause</span>
            </>
          ) : (
            <>
              <Play className="w-4 h-4" />
              <span>{secondsLeft < totalSeconds && secondsLeft > 0 ? 'Resume' : 'Start Focus'}</span>
            </>
          )}
        </button>
        <button
          type="button"
          onClick={handleReset}
          className="focus-reset-btn"
          title="Reset Timer"
          aria-label="Reset Timer"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>

      {/* Link to Daily Habit + Auto-Tick */}
      <div className="focus-link-box">
        <div className="focus-link-row">
          <select
            value={selectedHabitIdx}
            onChange={(e) => setSelectedHabitIdx(Number(e.target.value))}
            className="focus-select"
            aria-label="Link focus session to habit"
            disabled={namedHabits.length === 0}
          >
            {namedHabits.length === 0 ? (
              <option value={0}>No named daily habits yet</option>
            ) : (
              namedHabits.map((h) => (
                <option key={`fhab-${h.idx}`} value={h.idx}>
                  #{h.num} {h.name}
                </option>
              ))
            )}
          </select>
          <select
            value={selectedDay}
            onChange={(e) => setSelectedDay(Number(e.target.value))}
            className="focus-select focus-day-sel"
            aria-label="Day to mark complete"
          >
            {Array.from({ length: totalDays }, (_, i) => {
              const d = i + 1;
              return (
                <option key={`fday-${d}`} value={d}>
                  Day {d}{todayDayNum === d ? ' (Today)' : ''}
                </option>
              );
            })}
          </select>
        </div>

        <label className="focus-autotick-label">
          <input
            type="checkbox"
            checked={autoTick}
            onChange={(e) => setAutoTick(e.target.checked)}
          />
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" style={{ color: accentColor }} />
          <span>
            {activeFocusTask ? 'Auto-tick task & habit ✓ on finish' : 'Auto-tick habit ✓ when timer finishes'}
          </span>
        </label>
      </div>
    </div>
  );
}
