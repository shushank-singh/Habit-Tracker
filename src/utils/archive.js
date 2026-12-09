import { STORAGE_KEY, getCheckStatus, loadSavedHabitState } from './habitStatus';
import { MOOD_OPTIONS } from './themes';

export const ARCHIVE_STORAGE_KEY = 'habit_tracker_a3_archive_v1';

export const MONTH_LIST = [
  { name: 'January', days: 31 },
  { name: 'February', days: 28 },
  { name: 'March', days: 31 },
  { name: 'April', days: 30 },
  { name: 'May', days: 31 },
  { name: 'June', days: 30 },
  { name: 'July', days: 31 },
  { name: 'August', days: 31 },
  { name: 'September', days: 30 },
  { name: 'October', days: 31 },
  { name: 'November', days: 30 },
  { name: 'December', days: 31 },
];

export function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function getDaysForMonth(monthName, year = new Date().getFullYear()) {
  const idx = MONTH_LIST.findIndex(
    (m) => m.name.toLowerCase() === (monthName || '').trim().toLowerCase()
  );
  if (idx === -1) return 31;
  if (idx === 1) return isLeapYear(year) ? 29 : 28;
  return MONTH_LIST[idx].days;
}

export function parseMonthIndex(monthName) {
  const idx = MONTH_LIST.findIndex(
    (m) => m.name.toLowerCase() === (monthName || '').trim().toLowerCase()
  );
  return idx >= 0 ? idx : new Date().getMonth();
}

export function makeArchiveKey(year, monthIndexZeroBased) {
  const safeYear = Number(year) || new Date().getFullYear();
  const safeMonth = Math.max(0, Math.min(11, Number(monthIndexZeroBased) || 0));
  return `${safeYear}-${String(safeMonth + 1).padStart(2, '0')}`;
}

export function getArchiveKeyForSheet(sheet) {
  const year = Number(sheet?.year) || new Date().getFullYear();
  const mIdx = parseMonthIndex(sheet?.month);
  return makeArchiveKey(year, mIdx);
}

export function sanitizeSheetState(raw, fallbackState) {
  if (!raw || typeof raw !== 'object') return { ...fallbackState };

  const dailyHabits =
    Array.isArray(raw.dailyHabits) && raw.dailyHabits.length > 0
      ? raw.dailyHabits
      : fallbackState.dailyHabits;

  const weeklyHabits =
    Array.isArray(raw.weeklyHabits) && raw.weeklyHabits.length > 0
      ? raw.weeklyHabits
      : fallbackState.weeklyHabits;

  const monthlyHabits =
    Array.isArray(raw.monthlyHabits) && raw.monthlyHabits.length > 0
      ? raw.monthlyHabits
      : fallbackState.monthlyHabits;

  const notes = Array.isArray(raw.notes) ? raw.notes : fallbackState.notes;
  const moods =
    raw.moods && typeof raw.moods === 'object' && !Array.isArray(raw.moods)
      ? raw.moods
      : {};
  const stickers = Array.isArray(raw.stickers) ? raw.stickers : [];
  const dailyNotes =
    raw.dailyNotes && typeof raw.dailyNotes === 'object' && !Array.isArray(raw.dailyNotes)
      ? raw.dailyNotes
      : {};

  return {
    ...fallbackState,
    ...raw,
    year: Number(raw.year) || fallbackState.year || new Date().getFullYear(),
    dailyHabits,
    weeklyHabits,
    monthlyHabits,
    checks: raw.checks && typeof raw.checks === 'object' ? raw.checks : {},
    notes,
    moods,
    stickers,
    dailyNotes,
  };
}

export function loadArchiveStore(fallbackState) {
  try {
    const raw = localStorage.getItem(ARCHIVE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && parsed.sheets && typeof parsed.sheets === 'object') {
        const cleanSheets = {};
        Object.entries(parsed.sheets).forEach(([key, sheet]) => {
          if (sheet && typeof sheet === 'object') {
            cleanSheets[key] = sanitizeSheetState(sheet, fallbackState);
          }
        });
        const keys = Object.keys(cleanSheets);
        if (keys.length > 0) {
          const activeKey = cleanSheets[parsed.activeKey] ? parsed.activeKey : keys[0];
          return { activeKey, sheets: cleanSheets };
        }
      }
    }
  } catch (err) {
    console.warn('Failed to load archive store:', err);
  }

  // First-time migration from legacy single-sheet STORAGE_KEY
  const migrated = loadSavedHabitState(fallbackState);
  const year = Number(migrated.year) || new Date().getFullYear();
  const activeKey = makeArchiveKey(year, parseMonthIndex(migrated.month));
  const initialSheet = sanitizeSheetState(
    { ...migrated, year, updatedAt: Date.now() },
    fallbackState
  );

  return {
    activeKey,
    sheets: {
      [activeKey]: initialSheet,
    },
  };
}

export function saveArchiveStore(store) {
  try {
    localStorage.setItem(ARCHIVE_STORAGE_KEY, JSON.stringify(store));
    const activeSheet = store.sheets?.[store.activeKey];
    if (activeSheet) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(activeSheet));
    }
  } catch (err) {
    console.warn('Failed to save archive store:', err);
  }
}

export function createMonthSheet({
  monthName,
  year,
  monthType,
  carryOverFrom = null,
  blankTemplate,
}) {
  const safeYear = Number(year) || new Date().getFullYear();
  const days = monthType || getDaysForMonth(monthName, safeYear);

  if (carryOverFrom) {
    return {
      ...blankTemplate,
      month: monthName,
      year: safeYear,
      monthType: days,
      dailyHabits: (carryOverFrom.dailyHabits || blankTemplate.dailyHabits).map((h, i) => ({
        id: h.id || i + 1,
        num: h.num || `${i + 1}`,
        name: h.name || '',
      })),
      weeklyHabits: (carryOverFrom.weeklyHabits || blankTemplate.weeklyHabits).map((w, i) => ({
        id: w.id || i + 1,
        name: w.name || '',
        weeks: [false, false, false, false, false],
      })),
      monthlyHabits: (carryOverFrom.monthlyHabits || blankTemplate.monthlyHabits).map((m, i) => ({
        id: m.id || i + 1,
        name: m.name || '',
        status: '',
      })),
      checks: {},
      notes: ['', '', '', '', '', ''],
      moods: {},
      stickers: [],
      dailyNotes: {},
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
  }

  return {
    ...blankTemplate,
    month: monthName,
    year: safeYear,
    monthType: days,
    checks: {},
    notes: ['', '', '', '', '', ''],
    moods: {},
    stickers: [],
    dailyNotes: {},
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

export function computeSheetSummary(sheet) {
  const totalDays = sheet?.monthType || 31;
  const activeHabits = (sheet?.dailyHabits || []).filter((h) => h.name?.trim());
  const totalPossible = activeHabits.length * totalDays;
  let totalDone = 0;
  const loggedDaySet = new Set();

  (sheet?.dailyHabits || []).forEach((h, idx) => {
    if (!h.name?.trim()) return;
    for (let d = 1; d <= totalDays; d++) {
      const status = getCheckStatus(sheet?.checks?.[`${idx}-${d}`]);
      if (status === 'done') {
        totalDone++;
        loggedDaySet.add(d);
      } else if (status === 'missed') {
        loggedDaySet.add(d);
      }
    }
  });

  const completionPct = totalPossible > 0 ? Math.round((totalDone / totalPossible) * 100) : 0;

  // Dominant mood
  const moodFreq = {};
  Object.entries(sheet?.moods || {}).forEach(([dayKey, moodId]) => {
    if (Number(dayKey) <= totalDays && moodId) {
      moodFreq[moodId] = (moodFreq[moodId] || 0) + 1;
    }
  });
  let topMoodId = null;
  let maxMoodCount = 0;
  Object.entries(moodFreq).forEach(([id, count]) => {
    if (count > maxMoodCount) {
      maxMoodCount = count;
      topMoodId = id;
    }
  });
  const topMood = MOOD_OPTIONS.find((m) => m.id === topMoodId) || null;

  return {
    completionPct,
    totalDone,
    totalPossible,
    activeHabitsCount: activeHabits.length,
    loggedDays: loggedDaySet.size,
    moodCount: Object.keys(sheet?.moods || {}).length,
    topMood,
  };
}

export function getSortedArchiveEntries(sheets) {
  return Object.entries(sheets || {})
    .map(([key, sheet]) => ({
      key,
      sheet,
      summary: computeSheetSummary(sheet),
    }))
    .sort((a, b) => b.key.localeCompare(a.key));
}
