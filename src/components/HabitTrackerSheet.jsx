import React, { useState, useEffect, useRef } from 'react';
import { playPenTickSound, playCelebrationSound } from '../utils/audio';
import {
  STATUS_COLORS,
  getCheckStatus,
  getNextCheckStatus,
  getNextDailyCheckStatus,
  getNextMonthlyStatus,
} from '../utils/habitStatus';
import {
  COLOR_PALETTES,
  MOOD_OPTIONS,
  STICKER_PACK,
  getDeskTheme,
  getPalette,
  getDisplayInkColor,
  getFontSpec,
} from '../utils/themes';
import confetti from 'canvas-confetti';
import { triggerHaptic } from './MotionPrimitives';
import { getDaysForMonth } from '../utils/archive';
import {
  MONTH_NAMES,
  formatLocalDateKey,
  getSheetDayDateKey,
  isSheetCurrentMonth,
  getEffectiveDayForSheet,
  formatSheetDayLabel,
} from '../utils/dateTime';

// Saturated number square colors (1–10) matching Habit_Tracker_A3.pdf
export const NUMBER_BOX_COLORS = COLOR_PALETTES.classic.numberBoxColors;

// Pastel bar & wheel track colors (1–10) matching Habit_Tracker_A3.pdf
export const TRACK_COLORS = COLOR_PALETTES.classic.trackColors;

// Theme banner & outer wheel colors from Habit_Tracker_A3.pdf
export const THEME_COLORS = {
  goldBanner: COLOR_PALETTES.classic.themeColors.goldBanner,
  tealBanner: COLOR_PALETTES.classic.themeColors.tealBanner,
  wheelRing: COLOR_PALETTES.classic.themeColors.wheelRing,
  inkDefault: '#242424',
  gridStroke: '#222222',
};

const BASE_SAMPLE_CHECKS = {
  '0-1': true, '1-1': true, '2-1': true, '3-1': true, '4-1': true, '5-1': true, '7-1': true, '8-1': true, '9-1': true,
  '0-2': true, '1-2': true, '2-2': true, '3-2': true, '5-2': true, '6-2': true, '7-2': true, '8-2': true,
  '0-3': true, '1-3': true, '2-3': true, '4-3': true, '5-3': true, '6-3': true, '8-3': true, '9-3': true,
  '0-4': true, '1-4': true, '2-4': true, '3-4': true, '4-4': true, '6-4': true, '7-4': true, '8-4': true, '9-4': true,
  '0-5': true, '1-5': true, '2-5': true, '3-5': true, '4-5': true, '5-5': true, '7-5': true, '8-5': true,
  '0-6': true, '1-6': true, '2-6': true, '4-6': true, '5-6': true, '6-6': true, '8-6': true, '9-6': true,
  '0-7': true, '1-7': true, '2-7': true, '3-7': true, '5-7': true, '7-7': true, '8-7': true,
  '0-8': true, '1-8': true, '2-8': true, '3-8': true, '4-8': true,
};

const BASE_SAMPLE_MOODS = {
  1: 'radiant',
  2: 'focused',
  3: 'happy',
  4: 'focused',
  5: 'calm',
  6: 'happy',
  7: 'radiant',
  8: 'focused',
};

const BASE_SAMPLE_NOTES = {
  1: 'Strong start to the month! Morning stretch + deep focus felt effortless.',
  4: 'Finished 20 pages before lunch and stayed hydrated all day.',
  7: 'Great weekend reset — ready to keep the streak going.',
};

/**
 * Builds sample sheet state anchored to the real current month, year, and date.
 */
export function buildSampleInitialState(date = new Date()) {
  const year = date.getFullYear();
  const monthName = MONTH_NAMES[date.getMonth()] || 'January';
  const monthType = getDaysForMonth(monthName, year);
  const sampleMaxDay = Math.max(1, Math.min(date.getDate(), 8, monthType));

  const checks = {};
  Object.entries(BASE_SAMPLE_CHECKS).forEach(([key, val]) => {
    const day = Number(key.split('-')[1]);
    if (day <= sampleMaxDay) checks[key] = val;
  });

  const moods = {};
  Object.entries(BASE_SAMPLE_MOODS).forEach(([dayKey, val]) => {
    if (Number(dayKey) <= sampleMaxDay) moods[dayKey] = val;
  });

  const dailyNotes = {};
  Object.entries(BASE_SAMPLE_NOTES).forEach(([dayKey, val]) => {
    if (Number(dayKey) <= sampleMaxDay) dailyNotes[dayKey] = val;
  });

  return {
    month: monthName,
    year,
    monthType,
    dailyHabits: [
      { id: 1, num: '1', name: 'Morning Stretch / Pilates' },
      { id: 2, num: '2', name: 'Drink 2L Water' },
      { id: 3, num: '3', name: 'Take Vitamins & Probiotics' },
      { id: 4, num: '4', name: 'Read 20 Pages' },
      { id: 5, num: '5', name: '10,000 Steps Walk' },
      { id: 6, num: '6', name: 'Mindful Journaling' },
      { id: 7, num: '7', name: 'No Sugar After Dinner' },
      { id: 8, num: '8', name: 'Deep Focus Session (90m)' },
      { id: 9, num: '9', name: 'Skincare Routine' },
      { id: 10, num: '10', name: 'Sleep Before 11 PM' },
    ],
    weeklyHabits: [
      { id: 1, name: 'Meal prep for the week', weeks: [true, sampleMaxDay >= 8, false, false, false] },
      { id: 2, name: 'Call family & catch up', weeks: [true, false, false, false, false] },
      { id: 3, name: 'Clean & reset workspace', weeks: [true, sampleMaxDay >= 8, false, false, false] },
      { id: 4, name: 'Long outdoor run / hike', weeks: [true, false, false, false, false] },
      { id: 5, name: 'Review weekly budget', weeks: [false, sampleMaxDay >= 8, false, false, false] },
      { id: 6, name: '', weeks: [false, false, false, false, false] },
      { id: 7, name: '', weeks: [false, false, false, false, false] },
      { id: 8, name: '', weeks: [false, false, false, false, false] },
      { id: 9, name: '', weeks: [false, false, false, false, false] },
      { id: 10, name: '', weeks: [false, false, false, false, false] },
    ],
    monthlyHabits: [
      { id: 1, name: 'Finish 2 books this month', status: '✓' },
      { id: 2, name: 'Full digital declutter day', status: '' },
      { id: 3, name: 'Plan next month goals', status: '' },
      { id: 4, name: '', status: '' },
    ],
    checks,
    notes: [
      '',
      'Focus on consistency over perfection.',
      'Keep water bottle on desk all morning.',
      'Sunday evening reset makes Monday effortless.',
      '',
      '',
    ],
    moods,
    stickers: [
      { id: 'sample-stk-1', emoji: '☕', x: 762, y: 144, scale: 1, rotation: 8 },
      { id: 'sample-stk-2', emoji: '✨', x: 1185, y: 842, scale: 1, rotation: -10 },
    ],
    dailyNotes,
    isSample: true,
  };
}

// Sample initial data anchored to the user's current month & date
export const SAMPLE_INITIAL_STATE = buildSampleInitialState();

export const BLANK_INITIAL_STATE = {
  month: MONTH_NAMES[new Date().getMonth()],
  year: new Date().getFullYear(),
  monthType: getDaysForMonth(MONTH_NAMES[new Date().getMonth()], new Date().getFullYear()),
  dailyHabits: Array.from({ length: 10 }, (_, idx) => ({
    id: idx + 1,
    num: `${idx + 1}`,
    name: '',
  })),
  weeklyHabits: Array.from({ length: 10 }, (_, idx) => ({
    id: idx + 1,
    name: '',
    weeks: [false, false, false, false, false],
  })),
  monthlyHabits: Array.from({ length: 4 }, (_, idx) => ({
    id: idx + 1,
    name: '',
    status: '',
  })),
  checks: {},
  notes: ['', '', '', '', '', ''],
  moods: {},
  stickers: [],
  dailyNotes: {},
};

// A3 Landscape SVG coordinate space (420mm x 297mm @ 3px/mm = 1260 x 891)
const SHEET_W = 1260;
const SHEET_H = 891;

// Wheel geometry
const CX = 388;
const CY = 487;
const R_IN = 104;
const TRACK_H = 22;
const NUM_TRACKS = 10;
const R_OUT = R_IN + NUM_TRACKS * TRACK_H; // 324
const RING_H = 22;
const R_HEADER = R_OUT + RING_H; // 346

// Left daily bars geometry
const BAR_X = 39;
const NUM_BOX_W = 25;
const BAR_TEXT_X = BAR_X + NUM_BOX_W; // 64
const BAR_TEXT_W = CX - BAR_TEXT_X; // 324

// Right side geometry
const RIGHT_EDGE = 1214;
const BASE_LEFT_X = 820;
const COL_W = 39.6;
const WEEKLY_GRID_X = RIGHT_EDGE - 5 * COL_W; // 1016
const WEEKLY_TOP_Y = 204.2;
const ROW_H = 24.2;
const WEEKLY_LINE_STARTS = [
  640, // Line 0 (under "Weekly" heading / header bottom)
  680, // Line 1
  716, // Line 2
  748, // Line 3
  776, // Line 4
  820, // Line 5
  820, // Line 6
  820, // Line 7
  820, // Line 8
  820, // Line 9
  820, // Line 10
];

const MONTHLY_TOP_Y = 515;
const MONTHLY_COL_X = RIGHT_EDGE - COL_W; // 1174.4

const NOTES_TOP_Y = 685;
const NOTES_LINE_STARTS = [820, 792, 762, 728, 686, 636];

const DISPLAY_SERIF_FONT =
  "'Lucida Calligraphy', 'Apple Chancery', 'Cormorant Garamond', 'Playfair Display', Georgia, serif";

export default function HabitTrackerSheet({
  state,
  setState,
  tasks = [],
  inkColor = '#1d3557',
  fontStyle = 'handwriting',
  soundEnabled = true,
  hapticsEnabled = true,
  deskTheme = 'light',
  colorPalette = 'classic',
  habitStateMode = 'simple',
  showMoods = true,
  showStickers = true,
  todayDate = new Date(),
  svgRef,
  onCellHover,
  onNotify,
  onOpenJournal,
}) {
  const [activeEdit, setActiveEdit] = useState(null); // { kind, index }
  const [moodDay, setMoodDay] = useState(() => getEffectiveDayForSheet(state, todayDate));
  const [isMoodPickerOpen, setIsMoodPickerOpen] = useState(false);
  const [draggingStickerId, setDraggingStickerId] = useState(null);
  const inputRef = useRef(null);
  const moodPickerRef = useRef(null);
  const dragRef = useRef(null);
  const latestStateRef = useRef(state);
  latestStateRef.current = state;

  const activeDesk = getDeskTheme(deskTheme);
  const activePalette = getPalette(colorPalette);
  const numberBoxColors = activePalette.numberBoxColors;
  const trackColors = activePalette.trackColors;
  const paletteTheme = activePalette.themeColors;
  const paperInkColor = getDisplayInkColor(inkColor, deskTheme, 'paper');
  const barInkColor = getDisplayInkColor(inkColor, deskTheme, 'pastel');
  const fontSpec = getFontSpec(fontStyle);
  const penFontFamily = fontSpec.family;

  const TOTAL_DAYS = state.monthType || 31;
  const DEG_PER_DAY = 270 / TOTAL_DAYS;
  const isCurrentMonthSheet = isSheetCurrentMonth(state, todayDate);
  const todayDayNum = isCurrentMonthSheet
    ? Math.min(Math.max(1, todayDate.getDate()), TOTAL_DAYS)
    : null;

  useEffect(() => {
    setMoodDay(getEffectiveDayForSheet(state, todayDate));
  }, [state.month, state.year, TOTAL_DAYS, todayDayNum]);

  useEffect(() => {
    if (!isMoodPickerOpen) return;
    const handleOutside = (e) => {
      if (moodPickerRef.current && !moodPickerRef.current.contains(e.target)) {
        setIsMoodPickerOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isMoodPickerOpen]);

  useEffect(() => {
    if (!draggingStickerId) return;
    const handlePointerMove = (e) => {
      const drag = dragRef.current;
      const svgEl = svgRef?.current;
      if (!drag || !svgEl) return;
      const rect = svgEl.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dxSvg = ((e.clientX - drag.startClientX) / rect.width) * SHEET_W;
      const dySvg = ((e.clientY - drag.startClientY) / rect.height) * SHEET_H;
      const nextX = Math.max(28, Math.min(SHEET_W - 28, drag.origX + dxSvg));
      const nextY = Math.max(28, Math.min(SHEET_H - 28, drag.origY + dySvg));
      const curr = latestStateRef.current;
      setState({
        ...curr,
        stickers: (curr.stickers || []).map((s) =>
          s.id === drag.id ? { ...s, x: Math.round(nextX), y: Math.round(nextY) } : s
        ),
      });
    };
    const handlePointerUp = () => {
      dragRef.current = null;
      setDraggingStickerId(null);
    };
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [draggingStickerId, setState, svgRef]);

  useEffect(() => {
    if (activeEdit && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [activeEdit]);

  function polarToCartesian(centerX, centerY, radius, angleInDegrees) {
    const angleInRadians = (angleInDegrees * Math.PI) / 180.0;
    return {
      x: centerX + radius * Math.cos(angleInRadians),
      y: centerY + radius * Math.sin(angleInRadians),
    };
  }

  function describeSector(x, y, innerR, outerR, startAngle, endAngle) {
    const startOuter = polarToCartesian(x, y, outerR, startAngle);
    const endOuter = polarToCartesian(x, y, outerR, endAngle);
    const startInner = polarToCartesian(x, y, innerR, startAngle);
    const endInner = polarToCartesian(x, y, innerR, endAngle);

    const arcSweep = endAngle - startAngle <= 180 ? '0' : '1';

    return [
      `M ${startOuter.x} ${startOuter.y}`,
      `A ${outerR} ${outerR} 0 ${arcSweep} 1 ${endOuter.x} ${endOuter.y}`,
      `L ${endInner.x} ${endInner.y}`,
      `A ${innerR} ${innerR} 0 ${arcSweep} 0 ${startInner.x} ${startInner.y}`,
      'Z',
    ].join(' ');
  }

  const handleWheelCellClick = (habitIdx, day) => {
    const key = `${habitIdx}-${day}`;
    const prevStatus = getCheckStatus(state.checks?.[key]);
    const nextVal =
      habitStateMode === 'simple'
        ? prevStatus === 'done'
          ? false
          : 'done'
        : getNextDailyCheckStatus(state.checks?.[key]);

    // Prevent marking habit ✓ if it has incomplete sub-tasks for this day
    if (nextVal === 'done') {
      const dateKey = getSheetDayDateKey(state, day, todayDate);
      const fallbackKey = formatLocalDateKey(todayDate);
      const dayHabitTasks = (tasks || []).filter(
        (t) => (t.dateKey || fallbackKey) === dateKey && t.habitIdx === habitIdx
      );
      if (dayHabitTasks.length > 0 && !dayHabitTasks.every((t) => t.completed)) {
        const doneCount = dayHabitTasks.filter((t) => t.completed).length;
        const habitName = state.dailyHabits?.[habitIdx]?.name?.trim() || `Habit ${habitIdx + 1}`;
        onNotify?.({
          text: `Complete all ${doneCount}/${dayHabitTasks.length} tasks for "${habitName}" on Day ${day} first!`,
        });
        return;
      }
    }

    const nextChecks = { ...state.checks, [key]: nextVal };
    setState({ ...state, checks: nextChecks });
    playPenTickSound(soundEnabled);
    triggerHaptic(hapticsEnabled);

    const activeHabitIndices = state.dailyHabits
      .map((h, i) => (h.name.trim() ? i : null))
      .filter((i) => i !== null);

    if (activeHabitIndices.length > 0 && prevStatus !== 'done' && nextVal === 'done') {
      const allDone = activeHabitIndices.every((i) =>
        i === habitIdx ? true : getCheckStatus(nextChecks[`${i}-${day}`]) === 'done'
      );
      if (allDone) {
        playCelebrationSound(soundEnabled);
        confetti({
          particleCount: 45,
          spread: 60,
          origin: { y: 0.6 },
          colors: numberBoxColors.slice(0, 5),
        });
      }
    }
  };

  const handleWheelCellFreeze = (e, habitIdx, day) => {
    e.preventDefault();
    if (habitStateMode === 'simple') return;
    const key = `${habitIdx}-${day}`;
    const curr = getCheckStatus(state.checks?.[key]);
    const nextVal = curr === 'freeze' ? false : 'freeze';
    setState({
      ...state,
      checks: { ...state.checks, [key]: nextVal },
    });
    playPenTickSound(soundEnabled);
  };

  const handleWeeklyCheckToggle = (habitIdx, weekIdx) => {
    const updated = [...state.weeklyHabits];
    const current = updated[habitIdx] || { id: habitIdx + 1, name: '', weeks: [false, false, false, false, false] };
    const weeks = [...(current.weeks || [false, false, false, false, false])];
    weeks[weekIdx] = getNextCheckStatus(weeks[weekIdx]);
    updated[habitIdx] = { ...current, weeks };
    setState({ ...state, weeklyHabits: updated });
    playPenTickSound(soundEnabled);
  };

  const handleMonthlyStatusToggle = (habitIdx) => {
    const updated = [...state.monthlyHabits];
    const current = updated[habitIdx] || { id: habitIdx + 1, name: '', status: '' };
    const nextStatus = getNextMonthlyStatus(current.status);
    updated[habitIdx] = { ...current, status: nextStatus };
    setState({ ...state, monthlyHabits: updated });
    playPenTickSound(soundEnabled);
  };

  const handleSetMood = (day, moodId) => {
    const nextMoods = { ...(state.moods || {}) };
    if (nextMoods[day] === moodId) {
      delete nextMoods[day];
    } else {
      nextMoods[day] = moodId;
    }
    setState({ ...state, moods: nextMoods });
    playPenTickSound(soundEnabled);
  };

  const handleQuickAddSticker = (emoji) => {
    const existing = state.stickers || [];
    const angle = ((existing.length * 47) % 360) * (Math.PI / 180);
    const x = Math.round(CX + Math.cos(angle) * 145 + 520);
    const y = Math.round(CY + Math.sin(angle) * 145 + 160);
    const clampedX = Math.max(60, Math.min(SHEET_W - 50, x));
    const clampedY = Math.max(60, Math.min(SHEET_H - 50, y));
    const newSticker = {
      id: `stk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      emoji,
      x: clampedX,
      y: clampedY,
      scale: 1,
      rotation: ((existing.length % 5) - 2) * 6,
    };
    setState({ ...state, stickers: [...existing, newSticker] });
    playPenTickSound(soundEnabled);
  };

  const handleRemoveSticker = (id) => {
    const prevStickers = state.stickers || [];
    const removed = prevStickers.find((s) => s.id === id);
    setState({
      ...state,
      stickers: prevStickers.filter((s) => s.id !== id),
    });
    if (removed) {
      onNotify?.({
        text: `Removed ${removed.emoji} sticker`,
        undo: () =>
          setState((curr) => ({
            ...curr,
            stickers: [...(curr.stickers || []), removed],
          })),
      });
    }
  };

  const handleStickerPointerDown = (e, sticker) => {
    e.stopPropagation();
    e.preventDefault();
    dragRef.current = {
      id: sticker.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: sticker.x,
      origY: sticker.y,
    };
    setDraggingStickerId(sticker.id);
  };

  // Helper for computing active overlay input geometry & value
  const getActiveInputSpec = () => {
    if (!activeEdit) return null;
    const { kind, index } = activeEdit;

    if (kind === 'month') {
      return {
        x: 1032,
        y: 52,
        w: 216,
        h: 38,
        value: state.month || '',
        fontSizePx: fontSpec.monthSize,
        fontWeight: Number(fontSpec.monthWeight),
        placeholder: 'Month name...',
        onChange: (val) => setState({ ...state, month: val }),
        onNext: () => setActiveEdit({ kind: 'daily', index: 0 }),
      };
    }

    if (kind === 'daily') {
      const yStart = CY - R_OUT + index * TRACK_H;
      return {
        x: BAR_TEXT_X + 6,
        y: yStart + 1,
        w: BAR_TEXT_W - 12,
        h: TRACK_H - 2,
        value: state.dailyHabits[index]?.name || '',
        fontSizePx: fontSpec.sheetSize,
        fontWeight: Number(fontSpec.sheetWeight),
        placeholder: `Habit ${index + 1}...`,
        onChange: (val) => {
          const updated = [...state.dailyHabits];
          updated[index] = { ...updated[index], name: val };
          setState({ ...state, dailyHabits: updated });
        },
        onNext: () =>
          index < 9
            ? setActiveEdit({ kind: 'daily', index: index + 1 })
            : setActiveEdit({ kind: 'weekly', index: 0 }),
      };
    }

    if (kind === 'weekly') {
      const yBottom = WEEKLY_TOP_Y + (index + 1) * ROW_H;
      const lineX = WEEKLY_LINE_STARTS[index + 1];
      return {
        x: lineX + 4,
        y: yBottom - ROW_H + 2,
        w: WEEKLY_GRID_X - lineX - 10,
        h: ROW_H - 3,
        value: state.weeklyHabits[index]?.name || '',
        fontSizePx: fontSpec.sheetSize,
        fontWeight: Number(fontSpec.sheetWeight),
        placeholder: `Weekly goal ${index + 1}...`,
        onChange: (val) => {
          const updated = [...state.weeklyHabits];
          updated[index] = { ...updated[index], name: val };
          setState({ ...state, weeklyHabits: updated });
        },
        onNext: () =>
          index < 9
            ? setActiveEdit({ kind: 'weekly', index: index + 1 })
            : setActiveEdit({ kind: 'monthly', index: 0 }),
      };
    }

    if (kind === 'monthly') {
      const yTop = MONTHLY_TOP_Y + index * ROW_H;
      return {
        x: BASE_LEFT_X + 4,
        y: yTop + 2,
        w: MONTHLY_COL_X - BASE_LEFT_X - 10,
        h: ROW_H - 3,
        value: state.monthlyHabits[index]?.name || '',
        fontSizePx: fontSpec.sheetSize,
        fontWeight: Number(fontSpec.sheetWeight),
        placeholder: `Monthly goal ${index + 1}...`,
        onChange: (val) => {
          const updated = [...state.monthlyHabits];
          updated[index] = { ...updated[index], name: val };
          setState({ ...state, monthlyHabits: updated });
        },
        onNext: () =>
          index < 3
            ? setActiveEdit({ kind: 'monthly', index: index + 1 })
            : setActiveEdit({ kind: 'note', index: 1 }),
      };
    }

    if (kind === 'note') {
      const lineY = NOTES_TOP_Y + index * ROW_H;
      const startX = index === 0 ? 975 : NOTES_LINE_STARTS[index];
      return {
        x: startX + 4,
        y: lineY - ROW_H + 2,
        w: RIGHT_EDGE - startX - 8,
        h: ROW_H - 3,
        value: state.notes?.[index] || '',
        fontSizePx: fontSpec.sheetSize,
        fontWeight: Number(fontSpec.sheetWeight),
        placeholder: 'Write note...',
        onChange: (val) => {
          const notes = [...(state.notes || ['', '', '', '', '', ''])];
          notes[index] = val;
          setState({ ...state, notes });
        },
        onNext: () =>
          index < 5
            ? setActiveEdit({ kind: 'note', index: index + 1 })
            : setActiveEdit(null),
      };
    }

    return null;
  };

  const activeInput = getActiveInputSpec();

  // 9 o'clock end point of inner circle
  const endAngleWheel = -90 + TOTAL_DAYS * DEG_PER_DAY;
  const innerEndPt = polarToCartesian(CX, CY, R_IN, endAngleWheel);
  const outerEndPt = polarToCartesian(CX, CY, R_HEADER, endAngleWheel);

  return (
    <div
      className="sheet-container relative select-none w-full h-full"
      style={{ containerType: 'inline-size' }}
    >
      <svg
        ref={svgRef}
        viewBox={`0 0 ${SHEET_W} ${SHEET_H}`}
        className="w-full h-full habit-sheet-svg"
        xmlns="http://www.w3.org/2000/svg"
        style={{
          fontFamily: "'Inter', sans-serif",
          shapeRendering: 'geometricPrecision',
          textRendering: 'geometricPrecision',
        }}
      >
        <defs>
          {/* Clip paths for clean text bounds inside bars/rows (for SVG/PNG export) */}
          <clipPath id="clip-month-line">
            <rect x="1030" y="40" width="222" height="52" />
          </clipPath>
          {Array.from({ length: 10 }, (_, i) => {
            const yStart = CY - R_OUT + i * TRACK_H;
            return (
              <clipPath key={`clip-daily-${i}`} id={`clip-daily-${i}`}>
                <rect x={BAR_TEXT_X + 4} y={yStart} width={BAR_TEXT_W - 10} height={TRACK_H} />
              </clipPath>
            );
          })}
          {Array.from({ length: 10 }, (_, i) => {
            const yTop = WEEKLY_TOP_Y + i * ROW_H;
            const lineX = WEEKLY_LINE_STARTS[i + 1];
            return (
              <clipPath key={`clip-weekly-${i}`} id={`clip-weekly-${i}`}>
                <rect x={lineX + 2} y={yTop} width={WEEKLY_GRID_X - lineX - 6} height={ROW_H} />
              </clipPath>
            );
          })}
          {Array.from({ length: 4 }, (_, i) => {
            const yTop = MONTHLY_TOP_Y + i * ROW_H;
            return (
              <clipPath key={`clip-monthly-${i}`} id={`clip-monthly-${i}`}>
                <rect x={BASE_LEFT_X + 2} y={yTop} width={MONTHLY_COL_X - BASE_LEFT_X - 6} height={ROW_H} />
              </clipPath>
            );
          })}
          {Array.from({ length: 6 }, (_, i) => {
            const lineY = NOTES_TOP_Y + i * ROW_H;
            const startX = i === 0 ? 975 : NOTES_LINE_STARTS[i];
            return (
              <clipPath key={`clip-note-${i}`} id={`clip-note-${i}`}>
                <rect x={startX + 2} y={lineY - ROW_H} width={RIGHT_EDGE - startX - 6} height={ROW_H} />
              </clipPath>
            );
          })}
        </defs>

        {/* ============================================================== */}
        {/* 1. A3 PAPER BACKGROUND (Theme-aware)                           */}
        {/* ============================================================== */}
        <rect x="0" y="0" width={SHEET_W} height={SHEET_H} fill={activeDesk.paperBg} />

        {/* ============================================================== */}
        {/* 2. TOP HEADER BANNERS ("Habit Tracker" & "Month")              */}
        {/* ============================================================== */}
        <g id="top-header-banners">
          {/* Left Gold Banner */}
          <polygon
            points="40,24 736,24 818,106 40,106"
            fill={paletteTheme.goldBanner}
          />
          {/* Thin Teal Underline Bar */}
          <rect
            x="40"
            y="112"
            width="732"
            height="8"
            fill={paletteTheme.tealBanner}
          />
          {/* Title: "Habit Tracker" */}
          <text
            x="60"
            y="84"
            fontSize="74"
            fontStyle="italic"
            fontFamily={DISPLAY_SERIF_FONT}
            fill={paletteTheme.bannerInk}
          >
            Habit Tracker
          </text>

          {/* Right Teal Banner (bleeds to right edge) */}
          <polygon
            points={`744,24 ${SHEET_W},24 ${SHEET_W},106 826,106`}
            fill={paletteTheme.tealBanner}
          />
          {/* Thin Gold Underline Bar */}
          <rect
            x="846"
            y="112"
            width={SHEET_W - 846}
            height="8"
            fill={paletteTheme.goldBanner}
          />
          {/* Heading: "Month" */}
          <text
            x="850"
            y="86"
            fontSize="44"
            fontStyle="italic"
            fontFamily={DISPLAY_SERIF_FONT}
            fill={paletteTheme.bannerInk}
          >
            Month
          </text>
          {/* Month Horizontal Rule */}
          <line
            x1="848"
            y1="91"
            x2={SHEET_W}
            y2="91"
            stroke={paletteTheme.bannerInk}
            strokeWidth="1.2"
          />
          {state.year && (
            <text
              x={SHEET_W - 14}
              y="39"
              textAnchor="end"
              fontSize="11.5"
              fontWeight="700"
              letterSpacing="0.06em"
              fill={paletteTheme.bannerInk}
              opacity="0.72"
              className="pointer-events-none select-none"
            >
              {state.year}
            </text>
          )}

          {/* Month Editable Text */}
          {!(activeEdit?.kind === 'month') && (
            <text
              x="1036"
              y="84"
              fontSize={fontSpec.monthSize}
              fontWeight={fontSpec.monthWeight}
              fontFamily={penFontFamily}
              fill={barInkColor}
              clipPath="url(#clip-month-line)"
              className="pointer-events-none select-none"
            >
              {state.month}
            </text>
          )}
          <rect
            x="1028"
            y="42"
            width="226"
            height="48"
            fill="transparent"
            className="editable-zone-hover"
            style={{ cursor: 'text' }}
            onClick={() => setActiveEdit({ kind: 'month', index: 0 })}
          />
        </g>

        {/* ============================================================== */}
        {/* 3. LEFT SIDE: 10 RAINBOW HORIZONTAL BARS + "Daily" HEADING     */}
        {/* ============================================================== */}
        <g id="daily-habit-bars">
          {trackColors.map((pastelColor, i) => {
            const yStart = CY - R_OUT + i * TRACK_H;
            const habit = state.dailyHabits[i] || { id: i + 1, num: `${i + 1}`, name: '' };
            const isEditing = activeEdit?.kind === 'daily' && activeEdit.index === i;

            return (
              <g key={`daily-bar-${i}`}>
                {/* Saturated Number Square (1–10) */}
                <rect
                  x={BAR_X}
                  y={yStart}
                  width={NUM_BOX_W}
                  height={TRACK_H}
                  fill={numberBoxColors[i]}
                />
                <text
                  x={BAR_X + 6}
                  y={yStart + 15.5}
                  fontSize="12.5"
                  fontFamily="'Inter', sans-serif"
                  fontWeight="600"
                  fill="#222222"
                  className="pointer-events-none select-none"
                >
                  {habit.num || i + 1}
                </text>

                {/* Pastel Habit Name Bar */}
                <rect
                  x={BAR_TEXT_X}
                  y={yStart}
                  width={BAR_TEXT_W}
                  height={TRACK_H}
                  fill={pastelColor}
                />

                {/* Habit Name Text (Native SVG for crisp export) */}
                {!isEditing && (
                  <text
                    x={BAR_TEXT_X + 8}
                    y={yStart + fontSpec.yOffset}
                    fontSize={fontSpec.sheetSize}
                    fontWeight={fontSpec.sheetWeight}
                    fontFamily={penFontFamily}
                    fill={barInkColor}
                    clipPath={`url(#clip-daily-${i})`}
                    className="pointer-events-none select-none"
                  >
                    {habit.name}
                  </text>
                )}

                {/* Clickable Edit Hitbox */}
                <rect
                  x={BAR_TEXT_X}
                  y={yStart}
                  width={BAR_TEXT_W}
                  height={TRACK_H}
                  fill="transparent"
                  className="editable-zone-hover"
                  style={{ cursor: 'text' }}
                  onClick={() => setActiveEdit({ kind: 'daily', index: i })}
                />
              </g>
            );
          })}

          {/* Crisp horizontal lines across the 10 pastel bars (matching PDF) */}
          {Array.from({ length: 11 }, (_, idx) => {
            const yLine = CY - R_OUT + idx * TRACK_H;
            return (
              <line
                key={`bar-h-line-${idx}`}
                x1={BAR_TEXT_X}
                y1={yLine}
                x2={CX}
                y2={yLine}
                stroke={activeDesk.gridStroke}
                strokeWidth="0.75"
                className="pointer-events-none"
              />
            );
          })}

          {/* Heading: "Daily" in the open gap below Bar 10 and above Day 31 */}
          <text
            x="48"
            y="464"
            fontSize="44"
            fontStyle="italic"
            fontFamily={DISPLAY_SERIF_FONT}
            fill={activeDesk.inkDefault}
          >
            Daily
          </text>
        </g>

        {/* ============================================================== */}
        {/* 4. 270-DEGREE RAINBOW WHEEL (12 o'clock clockwise to 9 o'clock) */}
        {/* ============================================================== */}
        <g id="circular-tracker-wheel">
          {/* Outer Olive-Gold Ring with Day Numbers (1 to TOTAL_DAYS) */}
          {Array.from({ length: TOTAL_DAYS }, (_, dIdx) => {
            const dayNum = dIdx + 1;
            const startAngle = -90 + dIdx * DEG_PER_DAY;
            const endAngle = -90 + (dIdx + 1) * DEG_PER_DAY;
            const midAngle = (startAngle + endAngle) / 2;
            const rMid = (R_OUT + R_HEADER) / 2;
            const pos = polarToCartesian(CX, CY, rMid, midAngle);
            const pathD = describeSector(CX, CY, R_OUT, R_HEADER, startAngle, endAngle);

            // Angle from 12 o'clock clockwise (0°..270°)
            const clockAngle = midAngle + 90;
            const textRotation = clockAngle > 130 ? clockAngle - 180 : clockAngle;
            const isTodayCol = todayDayNum === dayNum;
            const isMilestoneDay = dayNum === 7 || dayNum === 21 || dayNum === 30;
            const dotPos = isTodayCol
              ? polarToCartesian(CX, CY, R_HEADER + 5.5, midAngle)
              : isMilestoneDay
              ? polarToCartesian(CX, CY, R_HEADER + 4.5, midAngle)
              : null;

            return (
              <g key={`day-header-${dayNum}`}>
                <title>
                  {isTodayCol
                    ? `Today · ${formatSheetDayLabel(state, dayNum, {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      }, todayDate)}`
                    : `${formatSheetDayLabel(state, dayNum, {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                      }, todayDate)}${isMilestoneDay ? ` · ${dayNum}-Day Milestone` : ''}`}
                </title>
                <path
                  d={pathD}
                  fill={isTodayCol ? paletteTheme.tealBanner : paletteTheme.wheelRing}
                  stroke={isMilestoneDay && !isTodayCol ? '#c9a227' : activeDesk.gridStroke}
                  strokeOpacity={isTodayCol || isMilestoneDay ? '0.95' : '0.68'}
                  strokeWidth={isTodayCol ? '1.1' : isMilestoneDay ? '0.95' : '0.55'}
                />
                <text
                  x={pos.x}
                  y={pos.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={isTodayCol ? '12' : '11.5'}
                  fontFamily="'Inter', sans-serif"
                  fontWeight={isTodayCol ? '800' : isMilestoneDay ? '700' : '600'}
                  fill={isTodayCol ? '#ffffff' : paletteTheme.bannerInk}
                  transform={`rotate(${textRotation}, ${pos.x}, ${pos.y})`}
                  className="pointer-events-none select-none"
                >
                  {dayNum}
                </text>
                {dotPos && (
                  <circle
                    cx={dotPos.x}
                    cy={dotPos.y}
                    r={isTodayCol ? '2.7' : '2.1'}
                    fill={isTodayCol ? paletteTheme.tealBanner : '#c9a227'}
                    className={`pointer-events-none ${isTodayCol ? 'wheel-today-glow' : ''}`}
                  />
                )}
              </g>
            );
          })}

          {/* 10 Concentric Inner Habit Tracks */}
          {Array.from({ length: TOTAL_DAYS }, (_, dIdx) => {
            const dayNum = dIdx + 1;
            const startAngle = -90 + dIdx * DEG_PER_DAY;
            const endAngle = -90 + (dIdx + 1) * DEG_PER_DAY;
            const midAngle = (startAngle + endAngle) / 2;
            const clockAngle = midAngle + 90;
            const checkRotation = clockAngle > 130 ? clockAngle - 180 : clockAngle;

            return (
              <g key={`day-col-${dayNum}`}>
                {trackColors.map((color, hIdx) => {
                  // Track 0 (Row 1) is outermost; Track 9 (Row 10) is innermost
                  const innerR = R_IN + (NUM_TRACKS - 1 - hIdx) * TRACK_H;
                  const outerR = innerR + TRACK_H;
                  const rMid = (innerR + outerR) / 2;
                  const pos = polarToCartesian(CX, CY, rMid, midAngle);
                  const pathD = describeSector(CX, CY, innerR, outerR, startAngle, endAngle);
                  const cellStatus = getCheckStatus(state.checks?.[`${hIdx}-${dayNum}`]);
                  const habitTitle = state.dailyHabits[hIdx]?.name?.trim() || `Habit ${hIdx + 1}`;
                  const titleHint =
                    habitStateMode === 'simple'
                      ? cellStatus === 'done'
                        ? ' · Completed ✓ (click to unmark)'
                        : ' (click to mark ✓)'
                      : cellStatus === 'done'
                      ? ' · Completed ✓ (click for ✕ · right-click for ❄️ Shield)'
                      : cellStatus === 'missed'
                      ? ' · Not completed ✕ (click for ❄️ Shield)'
                      : cellStatus === 'freeze'
                      ? ' · Streak Shield ❄️ (click to clear)'
                      : ' (click for ✓ · right-click for ❄️ Shield)';

                  return (
                    <g
                      key={`cell-${hIdx}-${dayNum}`}
                      role="button"
                      tabIndex={0}
                      aria-label={`${formatSheetDayLabel(
                        state,
                        dayNum,
                        { weekday: 'short', month: 'short', day: 'numeric' },
                        todayDate
                      )} · ${habitTitle} · ${cellStatus || 'empty'}`}
                      className="cursor-pointer wheel-cell-group"
                      onClick={() => handleWheelCellClick(hIdx, dayNum)}
                      onContextMenu={(e) => handleWheelCellFreeze(e, hIdx, dayNum)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleWheelCellClick(hIdx, dayNum);
                        } else if (e.key === 's' || e.key === 'S') {
                          e.preventDefault();
                          handleWheelCellFreeze(e, hIdx, dayNum);
                        }
                      }}
                      onMouseEnter={() =>
                        onCellHover?.({
                          day: dayNum,
                          habitNum: hIdx + 1,
                          habitName: habitTitle,
                          status: cellStatus,
                          color: numberBoxColors[hIdx],
                        })
                      }
                      onMouseLeave={() => onCellHover?.(null)}
                    >
                      <title>{`Day ${dayNum} · ${habitTitle}${titleHint}`}</title>
                      <path
                        d={pathD}
                        fill={color}
                        stroke={activeDesk.gridStroke}
                        strokeOpacity="0.62"
                        strokeWidth="0.55"
                        className="wheel-cell-sector"
                      />
                      {cellStatus === 'done' && (
                        <path
                          d={pathD}
                          fill={paletteTheme.tealBanner}
                          fillOpacity="0.14"
                          className="pointer-events-none"
                        />
                      )}
                      {cellStatus === 'done' && (
                        <g
                          key={`wheel-done-${hIdx}-${dayNum}`}
                          transform={`translate(${pos.x}, ${pos.y}) rotate(${checkRotation})`}
                          className="pointer-events-none"
                        >
                          <path
                            d="M -4.5 -0.4 L -1.2 3.8 L 5.2 -4.6"
                            pathLength="1"
                            fill="none"
                            stroke={STATUS_COLORS.done}
                            strokeWidth="2.6"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            style={{ filter: 'drop-shadow(0 0 0.8px rgba(255,255,255,0.8))' }}
                            className="anim-mark-draw anim-mark-pop"
                          />
                        </g>
                      )}
                      {cellStatus === 'missed' && (
                        <g
                          key={`wheel-missed-${hIdx}-${dayNum}`}
                          transform={`translate(${pos.x}, ${pos.y}) rotate(${checkRotation})`}
                          className="pointer-events-none"
                        >
                          <path
                            d="M -3.8 -3.8 L 3.8 3.8 M 3.8 -3.8 L -3.8 3.8"
                            pathLength="1"
                            fill="none"
                            stroke={STATUS_COLORS.missed}
                            strokeWidth="2.4"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            style={{ filter: 'drop-shadow(0 0 0.8px rgba(255,255,255,0.8))' }}
                            className="anim-mark-soft"
                          />
                        </g>
                      )}
                      {cellStatus === 'freeze' && (
                        <g
                          key={`wheel-freeze-${hIdx}-${dayNum}`}
                          transform={`translate(${pos.x}, ${pos.y}) rotate(${checkRotation})`}
                          className="pointer-events-none"
                        >
                          <path
                            d="M 0 -5 L 0 5 M -4.3 -2.5 L 4.3 2.5 M 4.3 -2.5 L -4.3 2.5"
                            pathLength="1"
                            fill="none"
                            stroke={STATUS_COLORS.freeze}
                            strokeWidth="2.0"
                            strokeLinecap="round"
                            style={{ filter: 'drop-shadow(0 0 0.8px rgba(255,255,255,0.85))' }}
                            className="anim-mark-soft"
                          />
                        </g>
                      )}
                    </g>
                  );
                })}
              </g>
            );
          })}

          {/* Today's Radial Highlight Outline across all 10 tracks */}
          {todayDayNum !== null && (() => {
            const startA = -90 + (todayDayNum - 1) * DEG_PER_DAY;
            const endA = -90 + todayDayNum * DEG_PER_DAY;
            const todaySectorPath = describeSector(CX, CY, R_IN, R_HEADER, startA, endA);
            return (
              <path
                d={todaySectorPath}
                fill="none"
                stroke={paletteTheme.tealBanner}
                strokeWidth="1.9"
                className="pointer-events-none wheel-today-glow"
              />
            );
          })()}

          {/* Crisp 9 o'clock end radial line */}
          <line
            x1={innerEndPt.x}
            y1={innerEndPt.y}
            x2={outerEndPt.x}
            y2={outerEndPt.y}
            stroke={activeDesk.gridStroke}
            strokeWidth="0.85"
            className="pointer-events-none"
          />

          {/* Crisp 12 o'clock seam line */}
          <line
            x1={CX}
            y1={CY - R_HEADER}
            x2={CX}
            y2={CY - R_IN}
            stroke={activeDesk.gridStroke}
            strokeWidth="0.85"
            className="pointer-events-none"
          />

          {/* Inner hole arc border */}
          <path
            d={`M ${CX} ${CY - R_IN} A ${R_IN} ${R_IN} 0 1 1 ${innerEndPt.x} ${innerEndPt.y}`}
            fill="none"
            stroke={activeDesk.gridStroke}
            strokeWidth="0.85"
            className="pointer-events-none"
          />

          {/* Daily Mood Dots Ring (aligned with Day 1..TOTAL_DAYS inside R_IN) */}
          {showMoods && (
          <g id="daily-mood-ring">
            {Array.from({ length: TOTAL_DAYS }, (_, dIdx) => {
              const dayNum = dIdx + 1;
              const midAngle = -90 + (dIdx + 0.5) * DEG_PER_DAY;
              const dotPos = polarToCartesian(CX, CY, R_IN - 12, midAngle);
              const moodId = state.moods?.[dayNum];
              const moodObj = MOOD_OPTIONS.find((m) => m.id === moodId);
              const isSelectedDay = moodDay === dayNum && isMoodPickerOpen;

              return (
                <g
                  key={`mood-dot-${dayNum}`}
                  className="cursor-pointer"
                  onClick={() => {
                    setMoodDay(dayNum);
                    setIsMoodPickerOpen(true);
                  }}
                >
                  <title>
                    {moodObj
                      ? `Day ${dayNum} Mood: ${moodObj.emoji} ${moodObj.label} (click to edit)`
                      : `Log Mood for Day ${dayNum}`}
                  </title>
                  <circle
                    cx={dotPos.x}
                    cy={dotPos.y}
                    r={isSelectedDay ? 5.6 : moodObj ? 4.6 : 3.2}
                    fill={moodObj ? moodObj.color : activeDesk.medallionRing}
                    fillOpacity={moodObj ? 1 : 0.6}
                    stroke={isSelectedDay ? activeDesk.inkDefault : activeDesk.paperBg}
                    strokeWidth={isSelectedDay ? 1.5 : 0.9}
                  />
                </g>
              );
            })}
          </g>
          )}

          {/* Center Mood & Journal Vibe Medallion */}
          {showMoods && (() => {
            const activeMoodId = state.moods?.[moodDay];
            const activeMood = MOOD_OPTIONS.find((m) => m.id === activeMoodId);
            const hasDayNote = Boolean(state.dailyNotes?.[moodDay]?.trim());
            const isTodayMedallion = todayDayNum === moodDay;
            const eyebrowText = isTodayMedallion
              ? `DAY ${moodDay} · TODAY${hasDayNote ? ' · 📝' : ''}`
              : `DAY ${moodDay}${hasDayNote ? ' · 📝' : ' · MOOD'}`;

            const namedIndices = (state.dailyHabits || [])
              .map((h, i) => (h.name?.trim() ? i : null))
              .filter((i) => i !== null);
            const dayDone = namedIndices.filter(
              (i) => getCheckStatus(state.checks?.[`${i}-${moodDay}`]) === 'done'
            ).length;
            const dayPct =
              namedIndices.length > 0 ? Math.round((dayDone / namedIndices.length) * 100) : 0;
            const R_PROG = 72;
            const CIRC_PROG = 2 * Math.PI * R_PROG;
            const progDash = (dayPct / 100) * CIRC_PROG;

            return (
              <g
                id="center-mood-medallion"
                role="button"
                tabIndex={0}
                aria-label={`Day ${moodDay} progress ${dayPct}%, open mood and reflection picker`}
                className="cursor-pointer wheel-cell-group"
                onClick={() => setIsMoodPickerOpen((o) => !o)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setIsMoodPickerOpen((o) => !o);
                  }
                }}
              >
                <title>Click to log Daily Mood, Reflection Note, or Stickers</title>
                <circle
                  cx={CX}
                  cy={CY}
                  r={R_PROG}
                  fill={activeDesk.medallionBg}
                  stroke={activeDesk.medallionRing}
                  strokeWidth="1.2"
                />
                {dayPct > 0 && (
                  <circle
                    cx={CX}
                    cy={CY}
                    r={R_PROG}
                    fill="none"
                    stroke={paletteTheme.tealBanner}
                    strokeWidth="2.4"
                    strokeDasharray={`${progDash} ${CIRC_PROG}`}
                    strokeLinecap="round"
                    transform={`rotate(-90 ${CX} ${CY})`}
                  />
                )}
                <circle
                  cx={CX}
                  cy={CY}
                  r={66}
                  fill="none"
                  stroke={activeDesk.medallionRing}
                  strokeWidth="0.7"
                  strokeDasharray="2.5 3"
                />
                <text
                  x={CX}
                  y={CY - 35}
                  textAnchor="middle"
                  fontSize="8.5"
                  fontWeight="700"
                  letterSpacing="0.12em"
                  fill={isTodayMedallion ? paletteTheme.tealBanner : activeDesk.mutedText}
                  className="pointer-events-none select-none"
                >
                  {eyebrowText}
                </text>
                <text
                  x={CX}
                  y={CY - 4}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize="26"
                  fontWeight="700"
                  fontFamily="'Cormorant Garamond', Georgia, serif"
                  fill={activeDesk.inkDefault}
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                  className="pointer-events-none select-none"
                >
                  {`${dayPct}%`}
                </text>
                <text
                  x={CX}
                  y={CY + 25}
                  textAnchor="middle"
                  fontSize="12.5"
                  fontWeight="600"
                  fontFamily="'Cormorant Garamond', Georgia, serif"
                  fontStyle="italic"
                  fill={activeDesk.inkDefault}
                  className="pointer-events-none select-none"
                >
                  {activeMood ? `${activeMood.emoji} ${activeMood.label}` : '😊 Tap to log mood'}
                </text>
                <text
                  x={CX}
                  y={CY + 43}
                  textAnchor="middle"
                  fontSize="8.5"
                  fontWeight="500"
                  fill={activeDesk.mutedText}
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                  className="pointer-events-none select-none"
                >
                  {`${dayDone}/${namedIndices.length} habits today`}
                </text>
              </g>
            );
          })()}
        </g>

        {/* ============================================================== */}
        {/* 5. TOP-RIGHT: "Weekly" + 5-COLUMN GRID (1..5)                  */}
        {/* ============================================================== */}
        <g id="weekly-section">
          <text
            x="644"
            y="196"
            fontSize="44"
            fontStyle="italic"
            fontFamily={DISPLAY_SERIF_FONT}
            fill={activeDesk.inkDefault}
          >
            Weekly
          </text>

          {/* Header row: 1 2 3 4 5 */}
          {[1, 2, 3, 4, 5].map((num, cIdx) => {
            const cellX = WEEKLY_GRID_X + cIdx * COL_W;
            const headerY = WEEKLY_TOP_Y - ROW_H;
            return (
              <g key={`weekly-col-hdr-${num}`}>
                <rect
                  x={cellX}
                  y={headerY}
                  width={COL_W}
                  height={ROW_H}
                  fill={activeDesk.weeklyHeaderBg}
                  stroke={activeDesk.gridStroke}
                  strokeWidth="0.75"
                />
                <text
                  x={cellX + COL_W / 2}
                  y={headerY + ROW_H / 2 + 1}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize="14.5"
                  fontStyle="italic"
                  fontFamily="'Cormorant Garamond', 'Playfair Display', Georgia, serif"
                  fontWeight="600"
                  fill={activeDesk.inkDefault}
                >
                  {num}
                </text>
              </g>
            );
          })}

          {/* Top horizontal line under "Weekly" & header */}
          <line
            x1={WEEKLY_LINE_STARTS[0]}
            y1={WEEKLY_TOP_Y}
            x2={RIGHT_EDGE}
            y2={WEEKLY_TOP_Y}
            stroke={activeDesk.gridStroke}
            strokeWidth="0.75"
          />

          {/* 10 Weekly Data Rows */}
          {Array.from({ length: 10 }, (_, rIdx) => {
            const yTop = WEEKLY_TOP_Y + rIdx * ROW_H;
            const yBottom = yTop + ROW_H;
            const lineStartX = WEEKLY_LINE_STARTS[rIdx + 1];
            const habit = state.weeklyHabits[rIdx] || {
              id: rIdx + 1,
              name: '',
              weeks: [false, false, false, false, false],
            };
            const isEditing = activeEdit?.kind === 'weekly' && activeEdit.index === rIdx;

            return (
              <g key={`weekly-row-${rIdx}`}>
                {/* Ruled horizontal bottom line extending left around the wheel */}
                <line
                  x1={lineStartX}
                  y1={yBottom}
                  x2={RIGHT_EDGE}
                  y2={yBottom}
                  stroke={activeDesk.gridStroke}
                  strokeWidth="0.75"
                />

                {/* Weekly habit text */}
                {!isEditing && (
                  <text
                    x={lineStartX + 6}
                    y={yBottom - 6}
                    fontSize={fontSpec.sheetSize}
                    fontWeight={fontSpec.sheetWeight}
                    fontFamily={penFontFamily}
                    fill={paperInkColor}
                    clipPath={`url(#clip-weekly-${rIdx})`}
                    className="pointer-events-none select-none"
                  >
                    {habit.name}
                  </text>
                )}

                {/* Editable text hitbox */}
                <rect
                  x={lineStartX}
                  y={yTop}
                  width={WEEKLY_GRID_X - lineStartX}
                  height={ROW_H}
                  fill="transparent"
                  className="editable-zone-hover"
                  style={{ cursor: 'text' }}
                  onClick={() => setActiveEdit({ kind: 'weekly', index: rIdx })}
                />

                {/* 5 Weekly Checkbox Cells */}
                {[0, 1, 2, 3, 4].map((wIdx) => {
                  const cellX = WEEKLY_GRID_X + wIdx * COL_W;
                  const weekStatus = getCheckStatus(habit.weeks?.[wIdx]);
                  return (
                    <g
                      key={`weekly-cell-${rIdx}-${wIdx}`}
                      className="cursor-pointer"
                      onClick={() => handleWeeklyCheckToggle(rIdx, wIdx)}
                    >
                      <title>
                        {weekStatus === 'done'
                          ? 'Completed ✓ (click for ✕)'
                          : weekStatus === 'missed'
                          ? 'Not completed ✕ (click to clear)'
                          : 'Click to mark completed ✓'}
                      </title>
                      <rect
                        x={cellX}
                        y={yTop}
                        width={COL_W}
                        height={ROW_H}
                        fill="transparent"
                        stroke={activeDesk.gridStroke}
                        strokeWidth="0.75"
                        className="editable-zone-hover"
                      />
                      {weekStatus === 'done' && (
                        <path
                          key={`weekly-done-${rIdx}-${wIdx}`}
                          d={`M ${cellX + 12.5} ${yTop + 12.5} L ${cellX + 17.5} ${yTop + 17.8} L ${cellX + 27} ${yTop + 6.5}`}
                          pathLength="1"
                          fill="none"
                          stroke={activeDesk.paperStatusDone}
                          strokeWidth="2.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="pointer-events-none anim-mark-draw"
                        />
                      )}
                      {weekStatus === 'missed' && (
                        <path
                          key={`weekly-missed-${rIdx}-${wIdx}`}
                          d={`M ${cellX + 14.5} ${yTop + 7.5} L ${cellX + 25.1} ${yTop + 16.7} M ${cellX + 25.1} ${yTop + 7.5} L ${cellX + 14.5} ${yTop + 16.7}`}
                          pathLength="1"
                          fill="none"
                          stroke={activeDesk.paperStatusMissed}
                          strokeWidth="2.6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="pointer-events-none anim-mark-draw"
                        />
                      )}
                    </g>
                  );
                })}
              </g>
            );
          })}
        </g>

        {/* ============================================================== */}
        {/* 6. MIDDLE-RIGHT: "Monthly" + 4 ROWS & 1 STATUS COLUMN          */}
        {/* ============================================================== */}
        <g id="monthly-section">
          <text
            x="832"
            y="508"
            fontSize="44"
            fontStyle="italic"
            fontFamily={DISPLAY_SERIF_FONT}
            fill={activeDesk.inkDefault}
          >
            Monthly
          </text>

          {/* Top line under "Monthly" */}
          <line
            x1={BASE_LEFT_X}
            y1={MONTHLY_TOP_Y}
            x2={RIGHT_EDGE}
            y2={MONTHLY_TOP_Y}
            stroke={activeDesk.gridStroke}
            strokeWidth="0.75"
          />

          {/* 4 Monthly Rows */}
          {Array.from({ length: 4 }, (_, rIdx) => {
            const yTop = MONTHLY_TOP_Y + rIdx * ROW_H;
            const yBottom = yTop + ROW_H;
            const habit = state.monthlyHabits[rIdx] || { id: rIdx + 1, name: '', status: '' };
            const isEditing = activeEdit?.kind === 'monthly' && activeEdit.index === rIdx;

            return (
              <g key={`monthly-row-${rIdx}`}>
                <line
                  x1={BASE_LEFT_X}
                  y1={yBottom}
                  x2={RIGHT_EDGE}
                  y2={yBottom}
                  stroke={activeDesk.gridStroke}
                  strokeWidth="0.75"
                />

                {/* Monthly habit text */}
                {!isEditing && (
                  <text
                    x={BASE_LEFT_X + 6}
                    y={yBottom - 6}
                    fontSize={fontSpec.sheetSize}
                    fontWeight={fontSpec.sheetWeight}
                    fontFamily={penFontFamily}
                    fill={paperInkColor}
                    clipPath={`url(#clip-monthly-${rIdx})`}
                    className="pointer-events-none select-none"
                  >
                    {habit.name}
                  </text>
                )}

                {/* Editable hitbox */}
                <rect
                  x={BASE_LEFT_X}
                  y={yTop}
                  width={MONTHLY_COL_X - BASE_LEFT_X}
                  height={ROW_H}
                  fill="transparent"
                  className="editable-zone-hover"
                  style={{ cursor: 'text' }}
                  onClick={() => setActiveEdit({ kind: 'monthly', index: rIdx })}
                />

                {/* Right-hand checkbox box */}
                {(() => {
                  const mStatus = getCheckStatus(habit.status);
                  return (
                    <g
                      className="cursor-pointer"
                      onClick={() => handleMonthlyStatusToggle(rIdx)}
                    >
                      <title>
                        {mStatus === 'done'
                          ? 'Completed ✓ (click for ✕)'
                          : mStatus === 'missed'
                          ? 'Not completed ✕ (click to clear)'
                          : 'Click to mark completed ✓'}
                      </title>
                      <rect
                        x={MONTHLY_COL_X}
                        y={yTop}
                        width={COL_W}
                        height={ROW_H}
                        fill="transparent"
                        stroke={activeDesk.gridStroke}
                        strokeWidth="0.75"
                        className="editable-zone-hover"
                      />
                      {mStatus === 'done' && (
                        <path
                          key={`monthly-done-${rIdx}`}
                          d={`M ${MONTHLY_COL_X + 12.5} ${yTop + 12.5} L ${MONTHLY_COL_X + 17.5} ${yTop + 17.8} L ${MONTHLY_COL_X + 27} ${yTop + 6.5}`}
                          pathLength="1"
                          fill="none"
                          stroke={activeDesk.paperStatusDone}
                          strokeWidth="2.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="pointer-events-none anim-mark-draw"
                        />
                      )}
                      {mStatus === 'missed' && (
                        <path
                          key={`monthly-missed-${rIdx}`}
                          d={`M ${MONTHLY_COL_X + 14.5} ${yTop + 7.5} L ${MONTHLY_COL_X + 25.1} ${yTop + 16.7} M ${MONTHLY_COL_X + 25.1} ${yTop + 7.5} L ${MONTHLY_COL_X + 14.5} ${yTop + 16.7}`}
                          pathLength="1"
                          fill="none"
                          stroke={activeDesk.paperStatusMissed}
                          strokeWidth="2.6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="pointer-events-none anim-mark-draw"
                        />
                      )}
                    </g>
                  );
                })()}
              </g>
            );
          })}
        </g>

        {/* ============================================================== */}
        {/* 7. BOTTOM-RIGHT: "Notes" + 6 CURVE-FOLLOWING RULED LINES       */}
        {/* ============================================================== */}
        <g id="notes-section">
          <text
            x="832"
            y="678"
            fontSize="44"
            fontStyle="italic"
            fontFamily={DISPLAY_SERIF_FONT}
            fill={activeDesk.inkDefault}
          >
            Notes
          </text>

          {NOTES_LINE_STARTS.map((startX, idx) => {
            const lineY = NOTES_TOP_Y + idx * ROW_H;
            const editX = idx === 0 ? 975 : startX;
            const isEditing = activeEdit?.kind === 'note' && activeEdit.index === idx;
            const noteVal = state.notes?.[idx] || '';

            return (
              <g key={`notes-line-${idx}`}>
                <line
                  x1={startX}
                  y1={lineY}
                  x2={RIGHT_EDGE}
                  y2={lineY}
                  stroke={activeDesk.gridStroke}
                  strokeWidth="0.75"
                />

                {!isEditing && (
                  <text
                    x={editX + 6}
                    y={lineY - 6}
                    fontSize={fontSpec.sheetSize}
                    fontWeight={fontSpec.sheetWeight}
                    fontFamily={penFontFamily}
                    fill={paperInkColor}
                    clipPath={`url(#clip-note-${idx})`}
                    className="pointer-events-none select-none"
                  >
                    {noteVal}
                  </text>
                )}

                <rect
                  x={editX}
                  y={lineY - ROW_H}
                  width={RIGHT_EDGE - editX}
                  height={ROW_H}
                  fill="transparent"
                  className="editable-zone-hover"
                  style={{ cursor: 'text' }}
                  onClick={() => setActiveEdit({ kind: 'note', index: idx })}
                />
              </g>
            );
          })}
        </g>

        {/* ============================================================== */}
        {/* 8. CUSTOM DRAGGABLE JOURNAL STICKERS LAYER                     */}
        {/* ============================================================== */}
        {showStickers && (
        <g id="journal-stickers">
          {(state.stickers || []).map((stk) => {
            const isDragging = draggingStickerId === stk.id;
            return (
              <g
                key={stk.id}
                transform={`translate(${stk.x}, ${stk.y}) rotate(${stk.rotation || 0}) scale(${stk.scale || 1})`}
                className="sheet-sticker-item"
                style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
                onPointerDown={(e) => handleStickerPointerDown(e, stk)}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  handleRemoveSticker(stk.id);
                }}
              >
                <title>Drag to reposition · Double-click to remove</title>
                <circle
                  cx="0"
                  cy="0"
                  r="22"
                  fill="transparent"
                  className="sheet-sticker-ring"
                />
                <text
                  x="0"
                  y="2"
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize="34"
                  className="select-none"
                >
                  {stk.emoji}
                </text>
              </g>
            );
          })}
        </g>
        )}
      </svg>

      {/* ================================================================ */}
      {/* IN-PLACE MOOD & STICKER POPOVER (Center Wheel Medallion)         */}
      {/* ================================================================ */}
      {isMoodPickerOpen && (
        <div
          ref={moodPickerRef}
          className="no-print sheet-mood-popover"
          style={{
            left: `${(CX / SHEET_W) * 100}%`,
            top: `${(CY / SHEET_H) * 100}%`,
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="sheet-mood-head">
            <button
              onClick={() => setMoodDay((d) => Math.max(1, d - 1))}
              disabled={moodDay <= 1}
              className="sheet-mood-step"
              aria-label="Previous day"
            >
              ‹
            </button>
            <span className="sheet-mood-day">
              Day {moodDay}
              {todayDayNum === moodDay ? ' (Today)' : ''} ·{' '}
              {formatSheetDayLabel(state, moodDay, { month: 'short', day: 'numeric' }, todayDate)}
            </span>
            <button
              onClick={() => setMoodDay((d) => Math.min(TOTAL_DAYS, d + 1))}
              disabled={moodDay >= TOTAL_DAYS}
              className="sheet-mood-step"
              aria-label="Next day"
            >
              ›
            </button>
          </div>
          <div className="sheet-mood-grid">
            {MOOD_OPTIONS.map((m) => {
              const active = state.moods?.[moodDay] === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => handleSetMood(moodDay, m.id)}
                  className={`sheet-mood-choice ${active ? 'is-active' : ''}`}
                  style={active ? { borderColor: m.color, backgroundColor: `${m.color}22` } : undefined}
                  title={m.label}
                >
                  <span>{m.emoji}</span>
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>
          <div className="sheet-mood-reflection">
            <div className="flex items-center justify-between mb-1">
              <span className="sheet-mood-sub" style={{ marginBottom: 0 }}>
                Day {moodDay} Reflection
              </span>
              {onOpenJournal && (
                <button
                  type="button"
                  onClick={() => {
                    setIsMoodPickerOpen(false);
                    onOpenJournal(moodDay);
                  }}
                  className="sheet-mood-journal-link"
                >
                  Full Journal →
                </button>
              )}
            </div>
            <textarea
              rows={2}
              value={state.dailyNotes?.[moodDay] || ''}
              placeholder={`How did Day ${moodDay} go?`}
              onChange={(e) =>
                setState({
                  ...state,
                  dailyNotes: {
                    ...(state.dailyNotes || {}),
                    [moodDay]: e.target.value,
                  },
                })
              }
              className="sheet-mood-textarea"
            />
          </div>
          <div className="sheet-mood-stickers">
            <span className="sheet-mood-sub">Quick Sticker</span>
            <div className="sheet-mood-stk-row">
              {STICKER_PACK.slice(0, 8).map((emoji) => (
                <button
                  key={`quick-stk-${emoji}`}
                  onClick={() => handleQuickAddSticker(emoji)}
                  className="sheet-mood-stk-btn"
                  title={`Drop ${emoji} on sheet`}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* IN-PLACE HTML INPUT OVERLAY (Only mounted during active edit)    */}
      {/* ================================================================ */}
      {activeInput && (
        <input
          ref={inputRef}
          type="text"
          value={activeInput.value}
          placeholder={activeInput.placeholder}
          onChange={(e) => activeInput.onChange(e.target.value)}
          onBlur={() => setActiveEdit(null)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault();
              setActiveEdit(null);
            } else if (e.key === 'Enter' || e.key === 'Tab') {
              e.preventDefault();
              activeInput.onNext();
            }
          }}
          className="no-print absolute bg-transparent border-0 outline-none sheet-inline-input"
          style={{
            left: `${(activeInput.x / SHEET_W) * 100}%`,
            top: `${(activeInput.y / SHEET_H) * 100}%`,
            width: `${(activeInput.w / SHEET_W) * 100}%`,
            height: `${(activeInput.h / SHEET_H) * 100}%`,
            color:
              activeEdit?.kind === 'daily' || activeEdit?.kind === 'month'
                ? barInkColor
                : paperInkColor,
            fontFamily: penFontFamily,
            '--input-cqw': `${(activeInput.fontSizePx / SHEET_W) * 100}cqw`,
            fontSize: `${(activeInput.fontSizePx / SHEET_W) * 100}cqw`,
            fontWeight: activeInput.fontWeight,
            lineHeight: 1.1,
            padding: '0 2px',
            backgroundColor:
              deskTheme === 'dark' && activeEdit?.kind !== 'daily' && activeEdit?.kind !== 'month'
                ? 'rgba(15, 23, 42, 0.55)'
                : 'rgba(255, 255, 255, 0.45)',
            borderRadius: '2px',
            boxShadow: `inset 0 -1.5px 0 ${
              activeEdit?.kind === 'daily' || activeEdit?.kind === 'month'
                ? barInkColor
                : paperInkColor
            }`,
          }}
        />
      )}
    </div>
  );
}
