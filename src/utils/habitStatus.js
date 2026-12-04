// Shared 4-state status helpers & safe localStorage persistence
// States: 'done' (completed -> green tick), 'missed' (not completed -> red cross),
//         'freeze' (rest day / streak shield -> icy blue snowflake), null (empty)

export const STORAGE_KEY = 'habit_tracker_a3_state_v1';
export const PREFS_KEY = 'habit_tracker_a3_prefs_v1';

export const STATUS_COLORS = {
  done: '#054a29',   // Deep thick forest green — high contrast over all pastel rainbow tracks
  missed: '#b91c1c', // Deep crimson red — high contrast over all pastel tracks
  freeze: '#0284c7', // Crisp icy sky blue — streak shield / rest day
};

export function getCheckStatus(value) {
  if (value === true || value === 'done' || value === '✓' || value === 'Yes') {
    return 'done';
  }
  if (value === 'missed' || value === '✕') {
    return 'missed';
  }
  if (value === 'freeze' || value === '❄️') {
    return 'freeze';
  }
  return null;
}

export function getNextCheckStatus(value) {
  const curr = getCheckStatus(value);
  if (curr === null) return 'done';
  if (curr === 'done') return 'missed';
  return false;
}

export function getNextDailyCheckStatus(value) {
  const curr = getCheckStatus(value);
  if (curr === null) return 'done';
  if (curr === 'done') return 'missed';
  if (curr === 'missed') return 'freeze';
  return false;
}

export function getNextMonthlyStatus(value) {
  const curr = getCheckStatus(value);
  if (curr === null) return '✓';
  if (curr === 'done') return '✕';
  return '';
}

/**
 * Safely load persisted habit tracker state without ever deleting or
 * overwriting user-saved habits when new features or fields are introduced.
 */
export function loadSavedHabitState(fallbackState) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallbackState;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return fallbackState;

    const dailyHabits =
      Array.isArray(parsed.dailyHabits) && parsed.dailyHabits.length > 0
        ? parsed.dailyHabits
        : fallbackState.dailyHabits;

    const weeklyHabits =
      Array.isArray(parsed.weeklyHabits) && parsed.weeklyHabits.length > 0
        ? parsed.weeklyHabits
        : fallbackState.weeklyHabits;

    const monthlyHabits =
      Array.isArray(parsed.monthlyHabits) && parsed.monthlyHabits.length > 0
        ? parsed.monthlyHabits
        : fallbackState.monthlyHabits;

    const notes = Array.isArray(parsed.notes) ? parsed.notes : fallbackState.notes;
    const moods =
      parsed.moods && typeof parsed.moods === 'object' && !Array.isArray(parsed.moods)
        ? parsed.moods
        : fallbackState.moods || {};
    const stickers = Array.isArray(parsed.stickers)
      ? parsed.stickers
      : fallbackState.stickers || [];
    const dailyNotes =
      parsed.dailyNotes && typeof parsed.dailyNotes === 'object' && !Array.isArray(parsed.dailyNotes)
        ? parsed.dailyNotes
        : fallbackState.dailyNotes || {};

    return {
      ...fallbackState,
      ...parsed,
      dailyHabits,
      weeklyHabits,
      monthlyHabits,
      checks: parsed.checks && typeof parsed.checks === 'object' ? parsed.checks : {},
      notes,
      moods,
      stickers,
      dailyNotes,
    };
  } catch (err) {
    console.warn('Failed to parse saved state, preserving fallback:', err);
    return fallbackState;
  }
}
