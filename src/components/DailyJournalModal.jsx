import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Trash2,
  CheckCircle2,
} from 'lucide-react';
import { getCheckStatus } from '../utils/habitStatus';
import { EmptyState } from './MotionPrimitives';
import { MOOD_OPTIONS, getPalette, getDisplayInkColor, getFontSpec } from '../utils/themes';
import {
  isSheetCurrentMonth,
  getEffectiveDayForSheet,
  getTodayParts,
  formatSheetDayLabel,
} from '../utils/dateTime';

const REFLECTION_PROMPTS = [
  'What went well today?',
  'One win I am proud of:',
  'What blocked me today & how to fix it:',
  'Tomorrow’s #1 focus:',
];

export default function DailyJournalModal({
  isOpen,
  onClose,
  initialDay = 1,
  state,
  setState,
  inkColor = '#1d3557',
  fontStyle = 'handwriting',
  deskTheme = 'light',
  colorPalette = 'classic',
  todayDate = new Date(),
}) {
  const totalDays = state.monthType || 31;
  const isCurrentMonthSheet = isSheetCurrentMonth(state, todayDate);
  const todayDayNum = isCurrentMonthSheet
    ? Math.min(Math.max(1, todayDate.getDate()), totalDays)
    : null;
  const todayInfo = getTodayParts(todayDate);

  const [selectedDay, setSelectedDay] = useState(() =>
    Math.min(Math.max(1, initialDay || getEffectiveDayForSheet(state, todayDate)), totalDays)
  );
  const stripRef = useRef(null);

  useEffect(() => {
    if (isOpen && initialDay) {
      setSelectedDay(Math.min(Math.max(1, initialDay), totalDays));
    }
  }, [isOpen, initialDay, totalDays]);

  useEffect(() => {
    if (selectedDay > totalDays) setSelectedDay(totalDays);
  }, [totalDays, selectedDay]);

  useEffect(() => {
    if (!isOpen) return;
    const container = stripRef.current;
    if (!container) return;
    const el = container.querySelector(`[data-jday="${selectedDay}"]`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [isOpen, selectedDay]);

  if (!isOpen) return null;

  const activePalette = getPalette(colorPalette);
  const accentColor = activePalette.themeColors.tealBanner;
  const paperInk = getDisplayInkColor(inkColor, deskTheme, 'paper');
  const fontSpec = getFontSpec(fontStyle);
  const penFont = fontSpec.family;

  const namedHabits = (state.dailyHabits || [])
    .map((h, idx) => (h.name?.trim() ? { ...h, idx } : null))
    .filter(Boolean);

  const dayDoneCount = namedHabits.filter(
    (h) => getCheckStatus(state.checks?.[`${h.idx}-${selectedDay}`]) === 'done'
  ).length;

  const dayNote = state.dailyNotes?.[selectedDay] || '';
  const dayMoodId = state.moods?.[selectedDay];

  const updateDayNote = (text) => {
    const nextNotes = { ...(state.dailyNotes || {}) };
    if (text === '') {
      delete nextNotes[selectedDay];
    } else {
      nextNotes[selectedDay] = text;
    }
    setState({ ...state, dailyNotes: nextNotes });
  };

  const toggleDayMood = (moodId) => {
    const nextMoods = { ...(state.moods || {}) };
    if (nextMoods[selectedDay] === moodId) {
      delete nextMoods[selectedDay];
    } else {
      nextMoods[selectedDay] = moodId;
    }
    setState({ ...state, moods: nextMoods });
  };

  const insertPrompt = (promptText) => {
    const trimmed = dayNote.trim();
    const nextText = trimmed ? `${trimmed}\n${promptText} ` : `${promptText} `;
    updateDayNote(nextText);
  };

  const writtenEntries = Array.from({ length: totalDays }, (_, i) => i + 1)
    .map((d) => ({
      day: d,
      text: (state.dailyNotes?.[d] || '').trim(),
      mood: MOOD_OPTIONS.find((m) => m.id === state.moods?.[d]) || null,
    }))
    .filter((entry) => entry.text.length > 0);

  return (
    <div className="no-print archive-backdrop" onClick={onClose}>
      <div
        className="archive-modal journal-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Daily Journal & Reflections"
      >
        {/* Header */}
        <div className="archive-header">
          <div className="flex items-center gap-2">
            <span
              className="stats-header-icon"
              style={{ backgroundColor: `${accentColor}1c` }}
            >
              <BookOpen className="w-4 h-4" style={{ color: accentColor }} />
            </span>
            <div>
              <h2 className="archive-title font-serif italic">
                {state.month || 'Monthly'} Daily Journal
              </h2>
              <p className="archive-subtitle">
                Today: {todayInfo.shortDateLabel}, {todayInfo.year} · {todayInfo.timeShort}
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
              >
                Today (Day {todayDayNum})
              </button>
            )}
            <span className="archive-count-pill">
              {writtenEntries.length} {writtenEntries.length === 1 ? 'Entry' : 'Entries'}
            </span>
            <button
              onClick={onClose}
              className="stats-close-btn"
              aria-label="Close Daily Journal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="archive-body">
          {/* Day Strip */}
          <div className="journal-day-bar">
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedDay((d) => Math.max(1, d - 1))}
                  disabled={selectedDay <= 1}
                  className="mob-nav-arrow"
                  aria-label="Previous Day"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="font-serif italic journal-day-heading">
                  Day {selectedDay}
                  {todayDayNum === selectedDay ? ' (Today)' : ''} ·{' '}
                  {formatSheetDayLabel(
                    state,
                    selectedDay,
                    { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' },
                    todayDate
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedDay((d) => Math.min(totalDays, d + 1))}
                  disabled={selectedDay >= totalDays}
                  className="mob-nav-arrow"
                  aria-label="Next Day"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
              <span className="journal-habit-badge">
                <CheckCircle2 className="w-3.5 h-3.5" style={{ color: accentColor }} />
                <span>
                  {dayDoneCount}/{namedHabits.length} habits
                </span>
              </span>
            </div>

            <div ref={stripRef} className="mob-day-strip" style={{ marginTop: 0 }}>
              {Array.from({ length: totalDays }, (_, i) => {
                const d = i + 1;
                const isActive = d === selectedDay;
                const isTodayPill = d === todayDayNum;
                const hasNote = Boolean(state.dailyNotes?.[d]?.trim());
                const hasMood = Boolean(state.moods?.[d]);
                return (
                  <button
                    key={`jstrip-${d}`}
                    data-jday={d}
                    type="button"
                    onClick={() => setSelectedDay(d)}
                    title={
                      formatSheetDayLabel(
                        state,
                        d,
                        { weekday: 'short', month: 'short', day: 'numeric' },
                        todayDate
                      ) + (isTodayPill ? ' (Today)' : '')
                    }
                    className={`mob-day-pill ${isActive ? 'is-active' : ''} ${
                      isTodayPill ? 'is-today-pill' : ''
                    } ${hasNote ? 'has-checks' : hasMood ? 'has-missed' : ''}`}
                    style={
                      isActive
                        ? { backgroundColor: accentColor, borderColor: accentColor }
                        : isTodayPill
                        ? { borderColor: accentColor }
                        : undefined
                    }
                  >
                    <span>{d}</span>
                    <span className="mob-day-dot" />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Reflection Editor Card */}
          <div className="journal-editor-card">
            <div className="journal-mood-row">
              <span className="vibes-label">Day {selectedDay} Mood</span>
              <div className="mob-mood-pills">
                {MOOD_OPTIONS.map((m) => {
                  const picked = dayMoodId === m.id;
                  return (
                    <button
                      key={`jmood-${m.id}`}
                      type="button"
                      onClick={() => toggleDayMood(m.id)}
                      className={`mob-mood-btn ${picked ? 'is-selected' : ''}`}
                      style={
                        picked
                          ? { borderColor: m.color, backgroundColor: `${m.color}22` }
                          : undefined
                      }
                      title={m.label}
                    >
                      <span>{m.emoji}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="journal-prompts-row">
              {REFLECTION_PROMPTS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => insertPrompt(p)}
                  className="journal-prompt-chip"
                >
                  + {p}
                </button>
              ))}
            </div>

            <textarea
              rows={4}
              value={dayNote}
              onChange={(e) => updateDayNote(e.target.value)}
              placeholder={`Write your reflection or highlight for Day ${selectedDay}...`}
              className="journal-textarea"
              style={{
                color: paperInk,
                fontFamily: penFont,
                fontSize: fontSpec.journalSize,
                fontWeight: Number(fontSpec.sheetWeight),
              }}
            />

            <div className="journal-editor-foot">
              <span className="vibes-hint">
                <Sparkles className="w-3 h-3 inline mr-1" style={{ color: accentColor }} />
                Auto-saved locally for {state.month || 'this month'}
              </span>
              {dayNote.trim().length > 0 && (
                <button
                  type="button"
                  onClick={() => updateDayNote('')}
                  className="vibes-clear-btn"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Clear note</span>
                </button>
              )}
            </div>
          </div>

          {/* Written Entries Timeline */}
          <div className="archive-list-head">
            <span className="archive-list-title">
              Reflections This Month ({writtenEntries.length})
            </span>
            <span className="archive-list-hint">Click to jump to day</span>
          </div>

          {writtenEntries.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title={`Day ${selectedDay} is Fresh`}
              copy="Pick a reflection prompt above or jot down one win from today."
              accentColor={accentColor}
            />
          ) : (
            <div className="journal-entries-list">
              {writtenEntries.map((entry) => (
                <button
                  key={`jentry-${entry.day}`}
                  type="button"
                  onClick={() => setSelectedDay(entry.day)}
                  className={`journal-entry-item ${
                    entry.day === selectedDay ? 'is-selected' : ''
                  }`}
                  style={
                    entry.day === selectedDay ? { borderColor: accentColor } : undefined
                  }
                >
                  <div className="journal-entry-head">
                    <span className="journal-entry-day">
                      Day {entry.day}
                      {todayDayNum === entry.day ? ' (Today)' : ''} ·{' '}
                      {formatSheetDayLabel(
                        state,
                        entry.day,
                        { weekday: 'short', month: 'short', day: 'numeric' },
                        todayDate
                      )}
                    </span>
                    {entry.mood && (
                      <span className="journal-entry-mood">
                        {entry.mood.emoji} {entry.mood.label}
                      </span>
                    )}
                  </div>
                  <p
                    className="journal-entry-text"
                    style={{
                      fontFamily: penFont,
                      fontSize: fontSpec.journalSize,
                    }}
                  >
                    {entry.text}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
