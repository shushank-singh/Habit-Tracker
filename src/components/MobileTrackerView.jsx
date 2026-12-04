import React, { useState, useRef, useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Check,
  X,
  Plus,
  Sparkles,
  History,
  BookOpen,
  Snowflake,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { playPenTickSound, playCelebrationSound } from '../utils/audio';
import {
  STATUS_COLORS,
  getCheckStatus,
  getNextCheckStatus,
  getNextDailyCheckStatus,
  getNextMonthlyStatus,
} from '../utils/habitStatus';
import {
  MOOD_OPTIONS,
  getPalette,
  getDisplayInkColor,
} from '../utils/themes';

export default function MobileTrackerView({
  state,
  setState,
  inkColor,
  fontStyle,
  soundEnabled,
  deskTheme = 'light',
  colorPalette = 'classic',
  archiveCount = 1,
  onOpenArchive,
  onOpenJournal,
  onOpenControls,
}) {
  const totalDays = state.monthType || 31;
  const [selectedDay, setSelectedDay] = useState(1);
  const [showAllWeekly, setShowAllWeekly] = useState(false);
  const dayStripRef = useRef(null);

  const activePalette = getPalette(colorPalette);
  const numberBoxColors = activePalette.numberBoxColors;
  const trackColors = activePalette.trackColors;
  const paletteTheme = activePalette.themeColors;
  const paperInkColor = getDisplayInkColor(inkColor, deskTheme, 'paper');
  const barInkColor = getDisplayInkColor(inkColor, deskTheme, 'pastel');

  useEffect(() => {
    if (selectedDay > totalDays) {
      setSelectedDay(totalDays);
    }
  }, [totalDays, selectedDay]);

  useEffect(() => {
    const container = dayStripRef.current;
    if (!container) return;
    const activeEl = container.querySelector(`[data-day="${selectedDay}"]`);
    if (activeEl) {
      activeEl.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [selectedDay]);

  const penFontFamily =
    fontStyle === 'handwriting' ? "'Caveat', cursive" : "'Inter', sans-serif";

  const namedDailyIndices = (state.dailyHabits || [])
    .map((h, i) => (h.name?.trim() ? i : null))
    .filter((i) => i !== null);

  const dayCheckedCount = namedDailyIndices.filter(
    (i) => getCheckStatus(state.checks?.[`${i}-${selectedDay}`]) === 'done'
  ).length;

  const toggleDailyCheck = (habitIdx) => {
    const key = `${habitIdx}-${selectedDay}`;
    const prevStatus = getCheckStatus(state.checks?.[key]);
    const nextVal = getNextDailyCheckStatus(state.checks?.[key]);
    const nextChecks = { ...state.checks, [key]: nextVal };
    setState({ ...state, checks: nextChecks });
    playPenTickSound(soundEnabled);

    if (namedDailyIndices.length > 0 && prevStatus !== 'done' && nextVal === 'done') {
      const allDone = namedDailyIndices.every((i) =>
        i === habitIdx ? true : getCheckStatus(nextChecks[`${i}-${selectedDay}`]) === 'done'
      );
      if (allDone) {
        playCelebrationSound(soundEnabled);
        confetti({
          particleCount: 40,
          spread: 55,
          origin: { y: 0.7 },
          colors: numberBoxColors.slice(0, 5),
        });
      }
    }
  };

  const toggleDailyFreeze = (habitIdx) => {
    const key = `${habitIdx}-${selectedDay}`;
    const curr = getCheckStatus(state.checks?.[key]);
    const nextVal = curr === 'freeze' ? false : 'freeze';
    setState({
      ...state,
      checks: { ...state.checks, [key]: nextVal },
    });
    playPenTickSound(soundEnabled);
  };

  const updateDailyName = (idx, name) => {
    const updated = [...state.dailyHabits];
    updated[idx] = { ...updated[idx], name };
    setState({ ...state, dailyHabits: updated });
  };

  const updateWeeklyName = (idx, name) => {
    const updated = [...state.weeklyHabits];
    updated[idx] = { ...updated[idx], name };
    setState({ ...state, weeklyHabits: updated });
  };

  const toggleWeeklyWeek = (habitIdx, weekIdx) => {
    const updated = [...state.weeklyHabits];
    const current = updated[habitIdx] || {
      id: habitIdx + 1,
      name: '',
      weeks: [false, false, false, false, false],
    };
    const weeks = [...(current.weeks || [false, false, false, false, false])];
    weeks[weekIdx] = getNextCheckStatus(weeks[weekIdx]);
    updated[habitIdx] = { ...current, weeks };
    setState({ ...state, weeklyHabits: updated });
    playPenTickSound(soundEnabled);
  };

  const updateMonthlyName = (idx, name) => {
    const updated = [...state.monthlyHabits];
    updated[idx] = { ...updated[idx], name };
    setState({ ...state, monthlyHabits: updated });
  };

  const toggleMonthlyStatus = (idx) => {
    const updated = [...state.monthlyHabits];
    const current = updated[idx] || { id: idx + 1, name: '', status: '' };
    updated[idx] = { ...current, status: getNextMonthlyStatus(current.status) };
    setState({ ...state, monthlyHabits: updated });
    playPenTickSound(soundEnabled);
  };

  const updateNote = (idx, val) => {
    const notes = [...(state.notes || ['', '', '', '', '', ''])];
    notes[idx] = val;
    setState({ ...state, notes });
  };

  const handleSetDayMood = (moodId) => {
    const nextMoods = { ...(state.moods || {}) };
    if (nextMoods[selectedDay] === moodId) {
      delete nextMoods[selectedDay];
    } else {
      nextMoods[selectedDay] = moodId;
    }
    setState({ ...state, moods: nextMoods });
    playPenTickSound(soundEnabled);
  };

  const weeklyRows = state.weeklyHabits || [];
  const lastFilledWeeklyIdx = weeklyRows.reduce(
    (acc, w, i) =>
      w.name?.trim() || (w.weeks || []).some((v) => getCheckStatus(v) !== null) ? i : acc,
    -1
  );
  const visibleWeeklyCount = showAllWeekly
    ? 10
    : Math.min(10, Math.max(3, lastFilledWeeklyIdx + 2));

  return (
    <div className="mob-container">
      {/* Month Hero & Day Stepper */}
      <section
        className="mob-card mob-day-hero"
        style={{ borderTopColor: paletteTheme.goldBanner }}
      >
        <div className="mob-hero-top">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <button onClick={onOpenControls} className="mob-month-chip">
                <span className="font-serif italic mob-month-name">
                  {state.month || 'Select Month'} {state.year || ''}
                </span>
                <span
                  className="mob-month-days"
                  style={{
                    color: paletteTheme.tealBanner,
                    backgroundColor: `${paletteTheme.tealBanner}18`,
                  }}
                >
                  {totalDays}d
                </span>
              </button>
              {onOpenArchive && (
                <button
                  onClick={onOpenArchive}
                  className="mob-archive-pill"
                  title="Open Multi-Month Archive"
                >
                  <History className="w-3 h-3" style={{ color: paletteTheme.tealBanner }} />
                  <span>{archiveCount > 1 ? `${archiveCount}m` : 'History'}</span>
                </button>
              )}
            </div>
            <p className="mob-day-subtitle">
              {namedDailyIndices.length > 0
                ? `${dayCheckedCount} of ${namedDailyIndices.length} completed on Day ${selectedDay}`
                : `Tap to mark ✓ done or ✕ missed on Day ${selectedDay}`}
            </p>
          </div>
          <div className="mob-day-nav">
            <button
              onClick={() => setSelectedDay((d) => Math.max(1, d - 1))}
              disabled={selectedDay <= 1}
              className="mob-nav-arrow"
              aria-label="Previous day"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="mob-day-badge">Day {selectedDay}</span>
            <button
              onClick={() => setSelectedDay((d) => Math.min(totalDays, d + 1))}
              disabled={selectedDay >= totalDays}
              className="mob-nav-arrow"
              aria-label="Next day"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Day Strip (1..totalDays) */}
        <div ref={dayStripRef} className="mob-day-strip">
          {Array.from({ length: totalDays }, (_, i) => {
            const d = i + 1;
            const isActive = d === selectedDay;
            const anyDone = (state.dailyHabits || []).some(
              (_, hIdx) => getCheckStatus(state.checks?.[`${hIdx}-${d}`]) === 'done'
            );
            const anyMissed =
              !anyDone &&
              (state.dailyHabits || []).some(
                (_, hIdx) => getCheckStatus(state.checks?.[`${hIdx}-${d}`]) === 'missed'
              );
            return (
              <button
                key={`mob-day-${d}`}
                data-day={d}
                onClick={() => setSelectedDay(d)}
                className={`mob-day-pill ${isActive ? 'is-active' : ''} ${
                  anyDone ? 'has-checks' : anyMissed ? 'has-missed' : ''
                }`}
              >
                <span>{d}</span>
                <span className="mob-day-dot" />
              </button>
            );
          })}
        </div>

        {/* Daily Mood Quick-Tap Bar */}
        <div className="mob-mood-bar">
          <span className="mob-mood-label">Mood:</span>
          <div className="mob-mood-pills">
            {MOOD_OPTIONS.map((m) => {
              const isSelected = state.moods?.[selectedDay] === m.id;
              return (
                <button
                  key={`mob-mood-${m.id}`}
                  onClick={() => handleSetDayMood(m.id)}
                  className={`mob-mood-btn ${isSelected ? 'is-selected' : ''}`}
                  style={
                    isSelected
                      ? { borderColor: m.color, backgroundColor: `${m.color}22` }
                      : undefined
                  }
                  title={`Day ${selectedDay}: ${m.label}`}
                  aria-label={`Mood ${m.label}`}
                >
                  <span>{m.emoji}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Daily Reflection Quick Line */}
        <div className="mob-reflection-row">
          <input
            type="text"
            value={state.dailyNotes?.[selectedDay] || ''}
            placeholder={`Day ${selectedDay} reflection or win...`}
            onChange={(e) => {
              const nextNotes = { ...(state.dailyNotes || {}) };
              if (e.target.value === '') delete nextNotes[selectedDay];
              else nextNotes[selectedDay] = e.target.value;
              setState({ ...state, dailyNotes: nextNotes });
            }}
            className="mob-inline-input"
            style={{
              color: paperInkColor,
              fontFamily: penFontFamily,
              fontSize: fontStyle === 'handwriting' ? '18px' : '13px',
              fontWeight: fontStyle === 'handwriting' ? 600 : 400,
            }}
          />
          {onOpenJournal && (
            <button
              type="button"
              onClick={() => onOpenJournal(selectedDay)}
              className="mob-archive-pill"
              title="Open Full Daily Journal"
            >
              <BookOpen className="w-3 h-3" style={{ color: paletteTheme.tealBanner }} />
              <span>Journal</span>
            </button>
          )}
        </div>
      </section>

      {/* Daily Habits (1–10 Rainbow Cards) */}
      <section className="mob-section">
        <div className="mob-section-head">
          <h2 className="mob-section-title font-serif italic">Daily Habits</h2>
          <span className="mob-section-meta">Tap: ✓ Done · ✕ Missed · ❄️ Shield</span>
        </div>

        <div className="mob-habit-list">
          {trackColors.map((pastel, idx) => {
            const habit = state.dailyHabits[idx] || { id: idx + 1, num: `${idx + 1}`, name: '' };
            const status = getCheckStatus(state.checks?.[`${idx}-${selectedDay}`]);

            return (
              <div
                key={`mob-daily-${idx}`}
                className={`mob-habit-row ${status ? `is-${status}` : ''}`}
                style={{
                  backgroundColor:
                    status === 'done'
                      ? pastel
                      : status === 'missed'
                      ? deskTheme === 'dark'
                        ? 'rgba(185, 28, 28, 0.22)'
                        : '#fef2f2'
                      : status === 'freeze'
                      ? deskTheme === 'dark'
                        ? 'rgba(2, 132, 199, 0.22)'
                        : '#e0f2fe'
                      : undefined,
                  borderColor:
                    status === 'done'
                      ? numberBoxColors[idx]
                      : status === 'missed'
                      ? '#fca5a5'
                      : status === 'freeze'
                      ? '#38bdf8'
                      : undefined,
                }}
              >
                <span
                  className="mob-num-badge"
                  style={{ backgroundColor: numberBoxColors[idx] }}
                >
                  {habit.num || idx + 1}
                </span>

                <input
                  type="text"
                  value={habit.name}
                  placeholder={`Add habit ${idx + 1}...`}
                  onChange={(e) => updateDailyName(idx, e.target.value)}
                  className="mob-inline-input"
                  style={{
                    color: status === 'done' ? barInkColor : paperInkColor,
                    fontFamily: penFontFamily,
                    fontSize: fontStyle === 'handwriting' ? '20px' : '14px',
                    fontWeight: fontStyle === 'handwriting' ? 600 : 500,
                  }}
                />

                <button
                  type="button"
                  onClick={() => toggleDailyFreeze(idx)}
                  aria-label={`Streak shield for ${habit.name || `Habit ${idx + 1}`}`}
                  title="Rest Day / Streak Shield ❄️"
                  className={`mob-shield-btn ${status === 'freeze' ? 'is-active' : ''}`}
                >
                  <Snowflake className="w-3.5 h-3.5" />
                </button>

                <button
                  onClick={() => toggleDailyCheck(idx)}
                  aria-label={`Toggle ${habit.name || `Habit ${idx + 1}`} for Day ${selectedDay}`}
                  className={`mob-check-btn ${status ? `is-${status}` : ''}`}
                  style={
                    status === 'done'
                      ? { backgroundColor: STATUS_COLORS.done, borderColor: STATUS_COLORS.done }
                      : status === 'missed'
                      ? { backgroundColor: STATUS_COLORS.missed, borderColor: STATUS_COLORS.missed }
                      : status === 'freeze'
                      ? { backgroundColor: STATUS_COLORS.freeze, borderColor: STATUS_COLORS.freeze }
                      : undefined
                  }
                >
                  {status === 'done' && (
                    <Check
                      key={`mob-done-${idx}-${selectedDay}`}
                      className="w-4 h-4 text-white anim-pop-icon"
                      strokeWidth={3}
                    />
                  )}
                  {status === 'missed' && (
                    <X
                      key={`mob-missed-${idx}-${selectedDay}`}
                      className="w-4 h-4 text-white anim-pop-icon"
                      strokeWidth={3}
                    />
                  )}
                  {status === 'freeze' && (
                    <Snowflake
                      key={`mob-freeze-${idx}-${selectedDay}`}
                      className="w-4 h-4 text-white anim-pop-icon"
                      strokeWidth={2.5}
                    />
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Weekly Goals (1..5 pills) */}
      <section className="mob-section">
        <div className="mob-section-head">
          <h2 className="mob-section-title font-serif italic">Weekly</h2>
          {!showAllWeekly && visibleWeeklyCount < 10 && (
            <button
              onClick={() => setShowAllWeekly(true)}
              className="mob-text-link"
            >
              <Plus className="w-3 h-3" /> Show all 10
            </button>
          )}
        </div>

        <div className="mob-card mob-stack-card">
          {weeklyRows.slice(0, visibleWeeklyCount).map((w, rIdx) => (
            <div key={`mob-weekly-${rIdx}`} className="mob-weekly-item">
              <input
                type="text"
                value={w.name}
                placeholder={`Weekly goal ${rIdx + 1}...`}
                onChange={(e) => updateWeeklyName(rIdx, e.target.value)}
                className="mob-inline-input"
                style={{
                  color: paperInkColor,
                  fontFamily: penFontFamily,
                  fontSize: fontStyle === 'handwriting' ? '19px' : '13.5px',
                  fontWeight: fontStyle === 'handwriting' ? 600 : 500,
                }}
              />
              <div className="mob-week-pills">
                {[0, 1, 2, 3, 4].map((wIdx) => {
                  const wStatus = getCheckStatus(w.weeks?.[wIdx]);
                  return (
                    <button
                      key={`mob-w-${rIdx}-${wIdx}`}
                      onClick={() => toggleWeeklyWeek(rIdx, wIdx)}
                      className={`mob-week-pill ${wStatus ? `is-${wStatus}` : ''}`}
                      style={
                        wStatus === 'done'
                          ? { backgroundColor: STATUS_COLORS.done, borderColor: STATUS_COLORS.done, color: '#fff' }
                          : wStatus === 'missed'
                          ? { backgroundColor: STATUS_COLORS.missed, borderColor: STATUS_COLORS.missed, color: '#fff' }
                          : undefined
                      }
                      aria-label={`Week ${wIdx + 1}`}
                    >
                      {wStatus === 'done' ? (
                        <span key={`wp-done-${rIdx}-${wIdx}`} className="anim-pop-icon inline-flex">✓</span>
                      ) : wStatus === 'missed' ? (
                        <span key={`wp-miss-${rIdx}-${wIdx}`} className="anim-pop-icon inline-flex">✕</span>
                      ) : (
                        `W${wIdx + 1}`
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Monthly Goals */}
      <section className="mob-section">
        <div className="mob-section-head">
          <h2 className="mob-section-title font-serif italic">Monthly</h2>
        </div>

        <div className="mob-card mob-stack-card">
          {(state.monthlyHabits || []).map((m, rIdx) => {
            const mStatus = getCheckStatus(m.status);
            return (
              <div key={`mob-monthly-${rIdx}`} className="mob-monthly-item">
                <input
                  type="text"
                  value={m.name}
                  placeholder={`Monthly goal ${rIdx + 1}...`}
                  onChange={(e) => updateMonthlyName(rIdx, e.target.value)}
                  className="mob-inline-input"
                  style={{
                    color: inkColor,
                    fontFamily: penFontFamily,
                    fontSize: fontStyle === 'handwriting' ? '19px' : '13.5px',
                    fontWeight: fontStyle === 'handwriting' ? 600 : 500,
                  }}
                />
                <button
                  onClick={() => toggleMonthlyStatus(rIdx)}
                  className={`mob-check-btn ${mStatus ? `is-${mStatus}` : ''}`}
                  style={
                    mStatus === 'done'
                      ? { backgroundColor: STATUS_COLORS.done, borderColor: STATUS_COLORS.done }
                      : mStatus === 'missed'
                      ? { backgroundColor: STATUS_COLORS.missed, borderColor: STATUS_COLORS.missed }
                      : undefined
                  }
                  aria-label={`Toggle monthly goal ${rIdx + 1}`}
                >
                  {mStatus === 'done' && (
                    <Check
                      key={`mob-m-done-${rIdx}`}
                      className="w-4 h-4 text-white anim-pop-icon"
                      strokeWidth={3}
                    />
                  )}
                  {mStatus === 'missed' && (
                    <X
                      key={`mob-m-miss-${rIdx}`}
                      className="w-4 h-4 text-white anim-pop-icon"
                      strokeWidth={3}
                    />
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Notes */}
      <section className="mob-section">
        <div className="mob-section-head">
          <h2 className="mob-section-title font-serif italic">Notes</h2>
          <span className="mob-section-meta">
            <Sparkles className="w-3 h-3" style={{ color: '#1D9589' }} /> Auto-saved
          </span>
        </div>

        <div className="mob-card mob-notes-card">
          {[1, 2, 3, 4, 5, 0].map((noteIdx, displayIdx) => (
            <div key={`mob-note-${noteIdx}`} className="mob-note-line">
              <input
                type="text"
                value={state.notes?.[noteIdx] || ''}
                placeholder={displayIdx === 0 ? 'Write a monthly reflection or reminder...' : ''}
                onChange={(e) => updateNote(noteIdx, e.target.value)}
                className="mob-inline-input"
                style={{
                  color: paperInkColor,
                  fontFamily: penFontFamily,
                  fontSize: fontStyle === 'handwriting' ? '19px' : '13.5px',
                  fontWeight: fontStyle === 'handwriting' ? 600 : 500,
                }}
              />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
